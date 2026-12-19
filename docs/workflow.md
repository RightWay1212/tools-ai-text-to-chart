# 開發流程

團隊以 Issue 驅動開發。功能可以由開發者實作，也可以交給 GitHub Actions 上的 AI 開發代理（Claude）自動實作；兩者都要經規格、PR 審查與產品負責人合併。角色與 PR 規則見 [CONTRIBUTING.md](../CONTRIBUTING.md)。流程沿用 ai-auto-dev-dashboard，兩邊各自維護，不會自動同步。

## 一張 Issue 的流程（AI 實作）

1. **開 Issue**：依 [ROADMAP](../ROADMAP.md) 順序，一次只開一張。開 Issue 會觸發 Claude 回覆可行性、預估大小與待確認問題。
2. **討論**：在 Issue 留言，Claude 會回覆。產品方向、成本、安全或不可逆的問題由產品負責人決定；技術細節由 Claude 用預設值。
3. **`/spec`**：產品負責人單獨留言 `/spec`，產生規格 PR（`ai/spec-N`，新增 `docs/specs/N.md`，格式依 [SPEC.md](SPEC.md)）。
4. **合併規格 PR**：合併後自動開始實作，產生實作 PR（`ai/code-N`）。
5. **檢查**：實作 PR 發布前會跑離線檢查（測試、型別、建置）與獨立審查，最多修正三輪。PR 內文會寫明結果。
6. **審查與合併實作 PR**：審查者確認後由產品負責人合併，自動關閉 Issue。

可用的留言指令：

| 指令 | 位置 | 作用 |
|---|---|---|
| `/spec` | Issue | 產生規格 PR |
| `/build` | Issue | 重試實作（規格已合併時） |
| `/review` | 實作 PR | 重新審查 |
| `/fix` | 實作 PR | 依審查意見修正 |

只有 `DEV_OWNER`（產品負責人）的留言會觸發指令，其他成員的留言只參與討論。

## 開發者實作

開發者認領 Issue 時，同樣先讓規格合併（可留言 `/spec` 由 AI 產生草稿再修改，或自行開規格 PR），再從 `feat/<issue>-<簡述>` 分支開實作 PR，依 [CONTRIBUTING.md](../CONTRIBUTING.md) 的檢查清單審查後合併。開發者正在處理的 Issue 不要留言 `/build`，以免 AI 同時實作。

## 自動提案

Actions 變數 `AUTO_PLAN` 為 `true` 時，每關閉一張 Issue 就依 ROADMAP 開下一張並回覆規劃。以下情況不提案：還有開著的 Issue 或 PR、輪到〔需維護者〕項目、ROADMAP 完成。沒有定時排程，可在 Actions → Development → Run workflow 手動觸發。**目前 `AUTO_PLAN` 是 `false`（暫停中）。**

## 範圍與大小

- 一張 Issue 只做 ROADMAP 的一項或其中一步。
- 預估最多約 8 個檔案、400 行（測試另計），程式上限 15 個檔案，避免逾時中斷。超過時把多出的部分寫在規格的「後續拆分」。

## 誰能改什麼

| 範圍 | 自動化 | 維護者 |
|---|---|---|
| `src/`、`tests/`、`public/`、`docs/`（不含已合併的規格）、`README.md` | 可以 | 可以 |
| `.github/`、`package.json`、`package-lock.json`、`CLAUDE.md`、`AGENTS.md`、`PRODUCT.md`、`ROADMAP.md`、`CHANGELOG.md`、設定檔 | 不行 | 另開維護者 PR |

需要新套件、改流程或改規則時，由維護者開 PR（分支名 `chore/…` 或 `docs/…`）。ROADMAP 打勾也由維護者做，附上 Issue 編號。

## Actions 設定

| 名稱 | 類型 | 值 |
|---|---|---|
| `DEV_OWNER` | 變數 | 產品負責人的 GitHub 帳號 |
| `AUTO_PLAN` | 變數 | `true` 或 `false` |
| `CLAUDE_CODE_OAUTH_TOKEN` | Secret | 由維護者在 GitHub 設定，不貼在任何地方 |

另需在 Settings → Actions 允許 GitHub Actions 建立 PR。

**自動化只在私有倉庫執行**：`dev.yml` 的 `develop` 工作要求 `github.event.repository.private`，倉庫公開後 AI 回覆、`/spec`、自動實作與自動提案都不會執行；推到 `main` 的離線檢查照常執行。這是刻意的保護，避免公開倉庫被外部留言觸發而消耗額度。要在公開倉庫恢復自動化，需由維護者評估後修改工作流程。

## 發版

1. 在 [CHANGELOG.md](../CHANGELOG.md) 把「未發布」的內容移到新版本，寫上日期。
2. 更新 `package.json` 的 `version`。
3. 合併後在 main 打標籤：`git tag v0.x.y && git push origin v0.x.y`。
4. 1.0.0 之前，完成一個 ROADMAP 大項目就升次版本號（0.2.0、0.3.0…）。

## 本機開發

```bash
npm install
npm run dev          # http://localhost:3100
npm test && npm run typecheck && npm run build
```

`next dev` 會改寫 `AGENTS.md` 末尾的 Next.js 區塊，這是預期行為；有變動時一起提交。
