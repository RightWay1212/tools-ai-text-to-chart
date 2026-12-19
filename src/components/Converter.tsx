'use client'

import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { STEPS, chartLabel } from '@/lib/catalog'
import { analyzeText, type AnalysisResult, type Segment, type Suggestion } from '@/lib/analysis'
import { MAX_TEXT_LENGTH, SAMPLE_TEXT, canAnalyze, countChars } from '@/lib/text'
import { defaultSettings, type VisualSettings } from '@/lib/settings'
import { selectedSuggestions } from '@/lib/suggestions'
import SettingsStep from '@/components/SettingsStep'
import ResultStep from '@/components/ResultStep'
import SuggestionSwitcher from '@/components/SuggestionSwitcher'

type StepNo = 1 | 2 | 3 | 4

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary'
const primaryBtn =
  'rounded-full bg-gradient-to-r from-light-primary to-blue-grad-start px-gutter-lg py-gutter-sm text-label-lg text-light-on-primary disabled:cursor-not-allowed disabled:opacity-50 ' +
  focusRing
const secondaryBtn =
  'rounded-full grad-border-white px-gutter-lg py-gutter-sm text-label-lg text-light-on-surface hover:bg-aqua-tint ' +
  focusRing

// 依標記範圍切段，以 React 文字節點渲染（不插入 HTML）。
function renderMarked(seg: Segment): ReactNode[] {
  const nodes: ReactNode[] = []
  let cursor = 0
  const sorted = [...seg.numbers].sort((a, b) => a.start - b.start)
  for (const n of sorted) {
    if (n.start > cursor) nodes.push(seg.text.slice(cursor, n.start))
    nodes.push(
      <mark key={n.start} className='rounded bg-aqua-tint px-1.5 py-0.5 font-semibold text-light-on-primary-container'>
        {seg.text.slice(n.start, n.end)}
      </mark>,
    )
    cursor = n.end
  }
  if (cursor < seg.text.length) nodes.push(seg.text.slice(cursor))
  return nodes
}

// 依 result.segments 的出現順序，找出第一個已選建議。
function findFirstSelected(result: AnalysisResult, selected: Set<string>): Suggestion | null {
  return selectedSuggestions(result, selected)[0] ?? null
}

export default function Converter() {
  const [step, setStep] = useState<StepNo>(1)
  const [text, setText] = useState(SAMPLE_TEXT)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [switchId, setSwitchId] = useState<string | null>(null)
  const [settings, setSettings] = useState<VisualSettings | null>(null)
  // 設定是依哪個建議產生的；第一個已選建議換了就重設（#67）。
  const [settingsFor, setSettingsFor] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const textRef = useRef<HTMLTextAreaElement>(null)

  const count = countChars(text)
  const over = count > MAX_TEXT_LENGTH
  const analyzable = canAnalyze(text)

  async function handleAnalyze() {
    if (!analyzable || pending) return
    setPending(true)
    setError(null)
    try {
      const r = await analyzeText(text)
      setResult(r)
      setActiveId(r.segments[0].id)
      setSelected(new Set())
      setSwitchId(null)
      setSettings(null)
      setSettingsFor(null)
      setNotice(null)
      setStep(2)
    } catch {
      setError('分析失敗，請稍後再試')
    } finally {
      setPending(false)
    }
  }

  function handleClear() {
    setText('')
    textRef.current?.focus()
  }

  function toggle(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function goStep(n: number) {
    if (n === 1 || (n === 2 && result)) {
      setNotice(null)
      setStep(n)
      return
    }
    if (n === 3 && result && selected.size > 0) {
      const first = findFirstSelected(result, selected)
      if (!first) {
        setNotice('找不到所選建議，請回上一步重選')
        return
      }
      if (settings === null || settingsFor !== first.id) {
        setSettings(defaultSettings(first))
        setSettingsFor(first.id)
      }
      setNotice(null)
      setStep(3)
      return
    }
    if (n === 4 && result && selected.size > 0 && settings) {
      const first = findFirstSelected(result, selected)
      if (!first) {
        setNotice('找不到所選建議，請回上一步重選')
        return
      }
      setNotice(null)
      setSwitchId(null)
      setStep(4)
    }
  }

  const activeSeg = result ? (result.segments.find(s => s.id === activeId) ?? result.segments[0]) : null
  const previewSuggestion = result ? findFirstSelected(result, selected) : null
  const chosen = result ? selectedSuggestions(result, selected) : []
  const currentSuggestion = chosen.find(s => s.id === switchId) ?? chosen[0] ?? null

  return (
    <div className='mx-auto flex w-full max-w-[1440px] flex-col gap-gutter-xl px-gutter-md py-gutter-lg sm:px-gutter-xl'>
      <header className='flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md'>
        <div className='flex items-center gap-gutter-md'>
          <div aria-hidden='true' className='h-11 w-11 rounded-full bg-gradient-to-br from-aqua-bright to-mint-bright' />
          <h1 className='font-headline text-headline-md text-light-on-surface sm:text-headline-lg'>AI 視覺化轉換模組</h1>
        </div>
        <nav aria-label='轉換步驟' className='max-w-full rounded-3xl bg-gradient-to-r from-aqua-bright to-mint-bright p-0.5'>
          <ol className='flex flex-wrap items-center gap-gutter-xs rounded-3xl bg-light-surface-container-lowest p-gutter-xs'>
            {STEPS.map((label, i) => {
              const n = i + 1
              const enabled =
                n === 1 ||
                (n === 2 && result !== null) ||
                (n === 3 && result !== null && selected.size > 0) ||
                (n === 4 && result !== null && selected.size > 0 && settings !== null)
              const current = n === step
              return (
                <li key={label}>
                  <button
                    type='button'
                    disabled={!enabled}
                    aria-current={current ? 'step' : undefined}
                    onClick={() => goStep(n)}
                    className={
                      'rounded-full px-gutter-md py-gutter-xs text-label-sm disabled:cursor-not-allowed ' +
                      focusRing + ' ' +
                      (current
                        ? 'bg-gradient-to-r from-aqua-soft to-mint-soft text-light-on-surface'
                        : enabled
                          ? 'text-light-on-surface hover:bg-aqua-tint'
                          : 'text-light-outline opacity-60')
                    }
                  >
                    {n}. {label}
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>
      </header>

      {step === 1 && (
        <main className='grad-border-white flex min-w-0 flex-col gap-gutter-md rounded-xl p-gutter-md sm:p-gutter-xl'>
          <h2 className='font-headline text-headline-md text-light-on-surface'>貼上含有數據的文字</h2>
          <textarea
            ref={textRef}
            rows={11}
            value={text}
            onChange={e => setText(e.target.value)}
            aria-label='文字輸入與貼上'
            aria-invalid={over}
            aria-describedby={over ? 'char-count length-alert' : 'char-count'}
            placeholder='貼上含有數據的文字內容'
            className={'w-full resize-y rounded-xl border border-light-outline-variant bg-light-surface p-gutter-md text-title-md leading-relaxed text-light-on-surface placeholder:text-light-on-surface-variant ' + focusRing}
          />
          <div className='flex flex-wrap items-center justify-between gap-gutter-sm'>
            <span
              id='char-count'
              className={'text-label-sm ' + (over ? 'font-semibold text-light-error' : 'text-light-on-surface-variant')}
            >
              {count} 字
            </span>
            <button type='button' onClick={handleClear} className={secondaryBtn}>
              清除
            </button>
          </div>
          {over && (
            <p id='length-alert' role='alert' className='rounded-md bg-light-error-container px-gutter-md py-gutter-sm text-label-sm text-light-on-error-container'>
              已超過 {MAX_TEXT_LENGTH} 字，請刪減後再分析
            </p>
          )}
          {error && (
            <p role='alert' className='rounded-md bg-light-error-container px-gutter-md py-gutter-sm text-label-sm text-light-on-error-container'>
              {error}
            </p>
          )}
          <div className='flex justify-end'>
            <button type='button' disabled={!analyzable || pending} onClick={handleAnalyze} className={primaryBtn}>
              AI 分析
            </button>
          </div>
        </main>
      )}

      {step === 2 && result && activeSeg && (
        <main className='flex min-w-0 flex-col gap-gutter-lg'>
          <div className='flex flex-wrap items-center justify-between gap-gutter-sm'>
            <h2 className='font-headline text-headline-md text-light-on-surface'>AI 建議</h2>
            <p className='rounded-full bg-mint-tint px-gutter-md py-gutter-xs text-label-sm text-light-on-secondary-container'>
              示範資料，尚未分析你的文字
            </p>
          </div>
          <p className='text-label-sm text-light-on-surface-variant'>共 {result.segments.length} 段可視覺化內容</p>

          <div className='grid grid-cols-1 gap-gutter-lg lg:grid-cols-12'>
            <section aria-label='原文段落' className='grad-border-white flex min-w-0 flex-col gap-gutter-md rounded-xl p-gutter-md sm:p-gutter-xl lg:col-span-7'>
              <span className='text-label-sm text-light-on-surface-variant'>原文內容</span>
              {result.segments.map((seg, i) => {
                const active = seg.id === activeSeg.id
                return (
                  <button
                    key={seg.id}
                    type='button'
                    aria-pressed={active}
                    onClick={() => setActiveId(seg.id)}
                    className={
                      'flex w-full items-start gap-gutter-md rounded-xl p-gutter-md text-left hover:bg-light-surface-container-low ' +
                      focusRing + ' ' +
                      (active ? 'bg-light-surface-container-low' : '')
                    }
                  >
                    <span
                      aria-hidden='true'
                      className={
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-mono-md tabular-nums ' +
                        (active
                          ? 'bg-gradient-to-r from-aqua-soft to-mint-soft text-light-on-surface'
                          : 'bg-light-surface-container-low text-light-on-surface-variant')
                      }
                    >
                      {i + 1}
                    </span>
                    <span className='min-w-0 flex-1 break-words text-title-md leading-relaxed text-light-on-surface'>
                      <span className='sr-only'>段落 {i + 1}：</span>
                      {renderMarked(seg)}
                    </span>
                  </button>
                )
              })}
            </section>

            <section aria-label='圖表建議選項' className='flex min-w-0 flex-col gap-gutter-md lg:col-span-5'>
              <fieldset className='flex min-w-0 flex-col gap-gutter-md'>
                <legend className='mb-gutter-md text-title-md text-light-on-surface'>
                  圖表建議方向（段落 {result.segments.indexOf(activeSeg) + 1}）
                </legend>
                {activeSeg.suggestions.map(s => {
                  const checked = selected.has(s.id)
                  return (
                    <label
                      key={s.id}
                      className={
                        'flex cursor-pointer items-center gap-gutter-md rounded-xl p-gutter-lg hover:bg-aqua-tint ' +
                        (checked ? 'bg-gradient-to-r from-aqua-soft to-mint-soft' : 'bg-light-surface-container-low')
                      }
                    >
                      <input
                        type='checkbox'
                        checked={checked}
                        onChange={() => toggle(s.id)}
                        className={'h-5 w-5 shrink-0 ' + focusRing}
                      />
                      <span className='flex min-w-0 flex-1 flex-col gap-gutter-xs'>
                        <span className='flex flex-wrap items-center justify-between gap-gutter-sm'>
                          <span className='break-words text-title-md text-light-on-surface'>{s.title}</span>
                          <span className='rounded-full bg-light-surface-container-lowest px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface'>
                            {chartLabel(s.chartType)}
                          </span>
                        </span>
                        <span className='text-body-md text-light-on-surface-variant'>{s.reason}</span>
                      </span>
                    </label>
                  )
                })}
              </fieldset>
            </section>
          </div>

          <div className='flex flex-wrap items-center justify-between gap-gutter-md'>
            <button type='button' onClick={() => goStep(1)} className={secondaryBtn}>
              上一步
            </button>
            <div className='flex flex-wrap items-center gap-gutter-md'>
              <span className='text-label-lg text-light-on-surface'>已選 {selected.size} 項</span>
              <button
                type='button'
                disabled={selected.size === 0}
                onClick={() => goStep(3)}
                className={primaryBtn}
              >
                視覺化設定
              </button>
            </div>
          </div>
          {notice && (
            <p role='status' className='rounded-md bg-light-primary-container px-gutter-md py-gutter-sm text-label-sm text-light-on-primary-container'>
              {notice}
            </p>
          )}
        </main>
      )}

      {step === 3 && result && settings && previewSuggestion && (
        <>
          <SettingsStep
            suggestion={previewSuggestion}
            settings={settings}
            onChange={setSettings}
            onBack={() => goStep(2)}
            onNext={() => goStep(4)}
          />
          {notice && (
            <p role='status' className='rounded-md bg-light-primary-container px-gutter-md py-gutter-sm text-label-sm text-light-on-primary-container'>
              {notice}
            </p>
          )}
        </>
      )}

      {step === 4 && result && settings && currentSuggestion && (
        <>
          {chosen.length > 1 && (
            <SuggestionSwitcher
              items={chosen}
              currentId={currentSuggestion.id}
              onSelect={setSwitchId}
            />
          )}
          <ResultStep
            key={currentSuggestion.id}
            suggestion={currentSuggestion}
            settings={settings}
            onBack={() => goStep(3)}
          />
        </>
      )}
    </div>
  )
}
