from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
import os
import tempfile
from unittest.mock import patch
import dev

for name in ['src/../evil', '.github/x', 'docs/specs/a.md', '/tmp/x']:
    try:
        dev.validate({name:'x'}, None)
    except ValueError:
        continue
    raise AssertionError(name)

def fake(*args):
    if args[:2] == ('issue','create'):
        return 'https://github.com/a/b/issues/2'
    return '{"state":"OPEN"}' if args[:2] == ('issue','view') else ''

with tempfile.TemporaryDirectory() as d, patch.object(dev,'gh',side_effect=fake) as gh, patch.object(dev,'run') as run, patch.object(dev,'ask_markdown',return_value='# spec\n'), patch.object(dev,'ask',return_value=dict(reply='ok',body='ok',files={'src/a.py':'ok'},review='ok',summary='ok',findings=[],title='ok')):
    os.chdir(d)
    os.environ['GITHUB_REPOSITORY']='a/b'
    e=dict(repository=dict(default_branch='main'),issue=dict(number=1,state='open'))
    run.return_value='diff'
    dev.main(e,'issues')
    assert gh.call_args.args[:2]==('issue','comment')
    e['comment']=dict(body='/spec')
    dev.main(e,'issue_comment')
    assert gh.call_args.args[:2]==('pr','create')
    e['pull_request']=dict(head=dict(ref='ai/spec-1',repo=dict(full_name='a/b')),base=dict(ref='main'),merged=False)
    dev.main(e,'pull_request')
    assert not Path('src/a.py').exists()
    e['pull_request']['merged']=True
    dev.main(e,'pull_request')
    assert Path('src/a.py').exists() and gh.call_args.args[:2]==('pr','create')
    Path('PRODUCT.md').write_text('brief')
    # Issue 關閉後自動提出下一項，並在新 Issue 上直接回覆規劃。
    closed = dict(repository=e['repository'],action='closed',issue=dict(number=1,state='closed'))
    gh.reset_mock()
    dev.main(closed,'issues')
    calls = [c.args[:3] for c in gh.call_args_list]
    assert ('issue','create','--title') in calls and gh.call_args.args[:3]==('issue','comment','2')
    gh.reset_mock()
    dev.main(e,'schedule')
    assert not any(c.args[:2]==('issue','create') for c in gh.call_args_list), 'schedule no longer plans'
print('Checks passed')

# Claude 回傳的 JSON 字串內含未跳脫的換行或 Tab 時，ask() 仍須能解析。
with patch.dict(os.environ, CLAUDE_CODE_OAUTH_TOKEN='x'), patch.object(dev,'run',return_value='{"files":{"src/a.ts":"a\tb\nc"}}'):
    assert dev.ask('task', {})['files']['src/a.ts'] == 'a\tb\nc'
# 解析失敗時重問一次；第二次仍失敗才中止。容忍圍欄與前後說明文字。
with patch.dict(os.environ, CLAUDE_CODE_OAUTH_TOKEN='x'), patch.object(dev,'run',side_effect=['{"body":"截斷','說明：\n```json\n{"body":"ok"}\n```']) as run:
    assert dev.ask('task', {}) == {'body':'ok'}
    assert run.call_count == 2 and '無法解析' in run.call_args.kwargs['input']
with patch.dict(os.environ, CLAUDE_CODE_OAUTH_TOKEN='x'), patch.object(dev,'run',return_value='{"body":"x'):
    try:
        dev.ask('task', {})
    except ValueError as exc:
        assert 'not valid JSON' in str(exc)
    else:
        raise AssertionError('must stop after retries')
with patch.dict(os.environ, CLAUDE_CODE_OAUTH_TOKEN='x'), patch.object(dev,'run',return_value='```markdown\n# 規格\n內容 "引號" \\ 反斜線\n```'):
    assert dev.ask_markdown('task', {}) == '# 規格\n內容 "引號" \\ 反斜線\n'
with patch.dict(os.environ, CLAUDE_CODE_OAUTH_TOKEN='x'), patch.object(dev,'run',return_value='好的，以下是規格'):
    try:
        dev.ask_markdown('task', {})
    except ValueError:
        pass
    else:
        raise AssertionError('spec must start with heading')
print('Lenient JSON checks passed')

# Restore the checkout after the temporary directory used by the smoke test.
os.chdir(ROOT)
for name in ['.github/dev.py', '.github/check.py', '.github/workflows/dev.yml', '.github/../x']:
    try:
        dev.validate({name:'x'}, None)
    except ValueError:
        continue
    raise AssertionError(name)

from subprocess import CalledProcessError
ok = dict(summary='ok',findings=[])
bad = dict(summary='blocked',findings=['bug'])
fix = dict(files={'src/a.py':'fixed'})
with patch.object(dev,'stage'), patch.object(dev,'run',return_value='diff') as run, patch.object(dev,'ask') as ask:
    ask.side_effect = [bad,fix,ok]
    assert '修正 1 輪' in dev.checked_build('task','spec',fix['files'])
    assert sum(c.args[0]=='bash' for c in run.call_args_list)==2
    ask.side_effect = [bad,fix]*3 + [bad]
    try:
        dev.checked_build('task','spec',fix['files'])
    except RuntimeError as exc:
        assert 'Repair limit' in str(exc)
    else:
        raise AssertionError('must block failed review')
    ask.side_effect = [fix,ok]
    run.side_effect = ['',CalledProcessError(1,'test',output='failure'),'','','diff']
    assert '修正 1 輪' in dev.checked_build('task','spec',fix['files'])
    ask.side_effect = [dict(summary='ok',findings='')]
    try:
        dev.review('spec','diff')
    except ValueError:
        pass
    else:
        raise AssertionError('malformed approval')

pr = '{"state":"OPEN","headRefName":"feature","headRefOid":"abc","isCrossRepository":false,"baseRefName":"main"}'
with patch.object(dev,'gh',side_effect=[pr,'diff',pr,'']) as gh, patch.object(dev,'ask',return_value=bad):
    event = dict(repository=e['repository'],issue=dict(number=4,pull_request={}),comment=dict(body='/review'))
    dev.main(event,'issue_comment')
    assert gh.call_args.args[:3]==('pr','comment','4') and 'bug' in gh.call_args.args[-1]
print('Independent review checks passed')

with patch.object(dev,'ask',return_value=ok) as ask:
    dev.review('spec','diff')
    ctx = ask.call_args.args[1]['trusted_context']
    assert 'run-name:' in ctx['.github/workflows/dev.yml']
    assert 'next' in ctx['package.json'] and 'recharts' in ctx['package.json']
    assert 'Text to Chart' in ctx['PRODUCT.md']

with patch.object(dev,'gh',return_value=pr), patch.object(dev,'fix_pr') as repair:
    event['comment']['body']='/fix'
    try:
        dev.main(event,'issue_comment')
    except ValueError as exc:
        assert 'ai/code-N' in str(exc)
    else:
        raise AssertionError('restricted branch')
    repair.assert_not_called()

with patch.object(dev,'stage'), patch.object(dev,'run',return_value='diff'), patch.object(dev,'ask') as ask:
    ask.side_effect = [bad,dict(files={'src/other.py':'extra'})]
    try:
        dev.checked_build('task','spec',fix['files'],allowed={'src/a.py'})
    except ValueError as exc:
        assert 'scope' in str(exc)
    else:
        raise AssertionError('repair must stay inside original PR')
print('Context and repair checks passed')

# A stale PR base must not block a repair on a current checkout.
stale = dict(headRefOid='code', headRefName='ai/code-1', baseRefOid='old')
with patch.object(dev,'gh'), patch.object(dev,'run',side_effect=[
        'current', 'current\trefs/heads/main', '', 'code', 'old', '', 'src/a.py', '',
        '100644 blob abc\tsrc/a.py', 'tree', 'advanced\trefs/heads/main']) as run, \
        patch.object(dev.subprocess,'check_output',return_value=b'x'), \
        patch.object(dev,'checked_build',return_value='ok') as build:
    try:
        dev.fix_pr('4','main',stale,'spec',lambda: stale)
    except ValueError as exc:
        assert 'Default branch changed' in str(exc)
    else:
        raise AssertionError('must stop if main advances during review')
    build.assert_called_once()
    assert not any(c.args[:2]==('git','push') for c in run.call_args_list)
print('Live base checks passed')

for name in ['.github/status.py','.github/proposal_scope.py','package.json','docs/specs/9.md']:
    try:
        dev.validate({name:'x'},None)
    except ValueError:
        continue
    raise AssertionError(name)
dev.validate({'src/app/page.tsx':'demo','tests/state.test.ts':'demo'},None)
try:
    dev.validate({f'src/f{i}.ts':'x' for i in range(dev.MAX_FILES+1)},None)
except ValueError:
    pass
else:
    raise AssertionError('too many files')
print('Path permissions passed')
