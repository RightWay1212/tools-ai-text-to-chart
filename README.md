# AI Text to Chart

貼上含有數據的文字，轉成可編輯、可下載的圖表。產品方向見 [PRODUCT.md](PRODUCT.md)，開發順序見 [ROADMAP.md](ROADMAP.md)，視覺參考見 [docs/design](docs/design/README.md)。第一版全部使用假資料，不需要登入。

## 開發

使用 Node.js 22，執行 npm install，再執行 npm run dev，開啟 http://localhost:3100（避開常用的 3000）。npm test、npm run typecheck、npm run build 分別測試。樣式用 Tailwind CSS v4，設計參數在 src/app/globals.css；圖表用 Recharts。

## 自動化

流程沿用 ai-auto-dev-dashboard，兩邊各自維護，不會自動同步。使用私有倉庫及 main。Actions 需要 DEV_OWNER（個人 GitHub 名稱）、AUTO_PLAN（初期 false）、CLAUDE_CODE_OAUTH_TOKEN（Repository Secret），以及允許 GitHub Actions 建立 PR 的設定。

負責人在 Issue 留言討論，單獨留言 /spec 產生規格 PR。由負責人合併規格後自動開發，/build 可重試。實作發布前執行檢查和獨立審查，最多修正三輪。PR 支援 /review 和 /fix，最終由人合併。只允許生成 src、tests、public、docs 下的一般檔案與 README.md，禁止自動修改工作流程、規格及套件清單。需要新套件或改流程時，由維護者另開 PR。

一次只開一張 Issue，依 ROADMAP 順序。開 Issue 會觸發 Claude 回覆，同時開多張會一起消耗額度。

AUTO_PLAN 設為 true 時，每關閉一張 Issue（實作 PR 合併會自動關閉）就依 ROADMAP 開下一張，並直接回覆規劃；仍需負責人留言 /spec 與合併兩次 PR。有開放的 Issue 或 PR、輪到〔需維護者〕項目或 ROADMAP 完成時不提案。沒有定時排程，可在 Actions → Development → Run workflow 手動觸發。每次變更以完整功能為準，上限約 12 個檔案、800 行，程式上限 15 個檔案，避免逾時中斷。

## 測試

執行 python3 -B .github/check.py 驗證流程，bash .github/offline.sh 以 Docker 離線跑完整檢查。容器以 package.json 的版本範圍安裝，尚未鎖版。
