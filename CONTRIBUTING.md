# 參與開發

本專案以 Issue 驅動開發。團隊成員與 AI 開發代理走同一套流程：先在 Issue 討論，規格合併後才實作，所有變更都經 PR 審查後合併到 `main`。流程細節見 [docs/workflow.md](docs/workflow.md)。

## 團隊角色

| 角色 | 職責 |
|---|---|
| 產品負責人 | 決定產品方向與 ROADMAP 優先順序；在 Issue 確認範圍並留言 `/spec`；合併規格 PR 與實作 PR。對應 Actions 變數 `DEV_OWNER`。 |
| 維護者 | 負責 `.github/`、套件、規則文件（CLAUDE.md、AGENTS.md）與發版；處理〔需維護者〕的 ROADMAP 項目；在 ROADMAP 打勾。 |
| 開發者 | 認領 Issue 實作，或接手 AI 實作 PR 的修正；撰寫測試與文件。 |
| 審查者 | 審查 PR 的規格符合度、資料安全、回歸風險與測試缺口（重點見 AGENTS.md）。 |
| AI 開發代理 | GitHub Actions 上的 Claude：回覆 Issue、產生規格、實作、自我審查。只能改 `src/`、`tests/`、`public/`、`docs/` 與 `README.md`。 |

同一人可以兼任多個角色，但**作者不能核准自己的 PR**。

## 開始之前

1. 讀 [PRODUCT.md](PRODUCT.md)、[ROADMAP.md](ROADMAP.md)、[docs/architecture.md](docs/architecture.md) 與 [CLAUDE.md](CLAUDE.md) 的程式規則。
2. 環境：Node.js 22，`npm install`，`npm run dev`（http://localhost:3100）。
3. 本機需要真實 AI 時，把設定放在 `.env.local`（見 [docs/config.md](docs/config.md)）。不要把金鑰寫進任何檔案或留言。

## Issue

- 新功能先確認在 ROADMAP 上；不在 ROADMAP 的想法先開「功能提案」讓產品負責人決定。
- 錯誤用「錯誤回報」範本，附重現步驟、預期與實際結果、瀏覽器與畫面寬度。
- 認領 Issue 時留言說明，避免重工。同一時間只處理一張 ROADMAP Issue。

## 分支與提交

- 分支：`feat/<issue>-<簡述>`、`fix/<issue>-<簡述>`、`docs/<簡述>`、`chore/<簡述>`。AI 代理使用 `ai/spec-<issue>` 與 `ai/code-<issue>`。
- 不直接推到 `main`。
- 提交訊息用繁體中文，第一行說明做了什麼（50 字以內），空一行後寫原因與細節，並附 Issue 編號，例如 `（#41）`。

## Pull Request

PR 範本會列出檢查清單。合併前必須：

- [ ] 對應的規格已合併（`docs/specs/<issue>.md`），變更符合規格的範圍與非目標。
- [ ] `npm test`、`npm run typecheck`、`npm run build` 在本機通過，並在 PR 內文寫明結果。目前 PR 沒有自動 CI，合併到 `main` 後才會跑 Docker 離線檢查。
- [ ] 新邏輯放在 `src/lib` 的純函式並在 `tests/` 附測試。
- [ ] 沒有 `innerHTML` 等插入 HTML 的寫法，沒有新增依賴（需要時另開維護者 PR）。
- [ ] 有畫面變更時，附 375px 與 1440px 的截圖或手動驗證結果。
- [ ] 使用者看得到的變更已加到 [CHANGELOG.md](CHANGELOG.md) 的「未發布」（由維護者在發版時整理也可以）。
- [ ] 至少一位審查者核准。

產品負責人可以在 PR 留言 `/review` 要求 AI 重新審查，`/fix` 要求 AI 依審查意見修正（限 `ai/code-*` 分支）。

## 程式風格

- TypeScript strict，不用 `any`；共用型別放在對應的 `src/lib` 模組。
- 顏色、間距、字級用 `src/app/globals.css` 的設計參數，不另寫色碼；圖示用內嵌 SVG。
- 長度以 code point 計算（emoji 算一個字）。
- 程式註解用繁體中文，說明「為什麼」，不重述程式在做什麼。

## 決策與文件

- 影響產品方向、成本、安全或不可逆的決定，記在 [docs/decisions.md](docs/decisions.md)。
- 架構有變動時更新 [docs/architecture.md](docs/architecture.md)。
