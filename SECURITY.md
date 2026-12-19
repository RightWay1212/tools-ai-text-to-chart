# 安全規則

這是公開倉庫。發現安全問題請用 GitHub 的 Security → Report a vulnerability 私下回報，不要開公開的 Issue，也不要在 Issue 或 PR 貼出金鑰或可利用的細節。維護者確認後會開 Issue 追蹤修正，修正合併前不揭露細節。

## 金鑰與機密

- 不把任何金鑰、Token、Cookie 寫進 repo、Issue、PR 或對話紀錄。
- `ANTHROPIC_API_KEY` 只放伺服器環境變數或本機 `.env.local`（`.env*` 已被 git 忽略），不放進 GitHub Actions，不傳到瀏覽器。
- GitHub Actions 只有 `CLAUDE_CODE_OAUTH_TOKEN` 一個 Secret，只有維護者能在 GitHub 介面設定。
- 金鑰外洩時：立刻在 Anthropic Console 停用並換新，檢查用量，再更新伺服器設定。

## 程式

- 使用者輸入一律當純文字，不得用 `innerHTML`、`outerHTML`、`insertAdjacentHTML` 或 `dangerouslySetInnerHTML`。審查與合併前都會檢查。
- AI 回傳的內容一律先通過 `validateAnalysisResult` 才使用。
- `@anthropic-ai/sdk` 只在伺服器端引入；測試一律模擬，不連網。
- CSV 匯出會替以 `= + - @` 開頭的儲存格加前綴，避免公式注入。

## 公開前必須完成

網站不用登入，任何人都能呼叫分析 API。公開前要有：每個 IP 的速率限制、伺服器端每日花費上限、輸入與輸出長度上限，以及 Anthropic Console 的花費上限。細節見 [docs/config.md](docs/config.md)。

## 自動化的權限邊界

自動實作只能修改 `src/`、`tests/`、`public/`、`docs/` 與 `README.md`。工作流程、套件清單、規則文件與已合併的規格只能由維護者修改。見 [docs/workflow.md](docs/workflow.md)。
