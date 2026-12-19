# AI Text to Chart

貼上一段含有數據的中文文字，轉成可編輯、可下載的圖表。

**狀態：開發中（0.1.0，MVP 完成，使用示範資料）**。真實 AI 分析已開始準備（ROADMAP 第 7 項），目前暫停。原始碼公開，但**未授權**使用（見[授權](#授權)）。

## 功能（0.1.0）

- 四步驟流程：文字輸入 → AI 建議 → 視覺化設定 → 成果與編輯。
- 六種圖表：長條、橫條、折線、面積、圓餅、環圈；三種風格、四組配色。
- 編輯標題、單位與數據列；勾選多個建議時可切換。
- 匯出 CSV、SVG、PNG，複製圖片到剪貼簿（含漸層風格）。
- **AI 分析目前是固定的示範結果**，與輸入無關，畫面會標示「示範資料」。

## 快速開始

需要 Node.js 22。

```bash
npm install
npm run dev          # http://localhost:3100（避開常用的 3000）
```

| 指令 | 用途 |
|---|---|
| `npm test` | Vitest 單元測試（tests/*.test.ts） |
| `npm run typecheck` | TypeScript 型別檢查 |
| `npm run build` | 正式建置 |
| `python3 -B .github/check.py` | 自動化流程的自我測試 |
| `bash .github/offline.sh` | 以 Docker 離線跑完整檢查（CI 用） |

真實 AI 的伺服器設定（金鑰、輸出上限、花費上限等）見 [docs/config.md](docs/config.md)。本機放在 `.env.local`，已被 git 忽略。目前程式還沒有用到這些設定。

## 專案結構

```
src/app/          Next.js App Router 頁面與全域樣式（設計參數在 globals.css）
src/components/   畫面元件（四個步驟、圖表、編輯器）
src/lib/          純函式：分析結果格式與驗證、統計、匯出、設定讀取
tests/            Vitest 測試（只執行這裡）
docs/             產品以外的所有文件，見下表
.github/          自動化開發流程（維護者專用）
```

## 文件

| 文件 | 內容 |
|---|---|
| [PRODUCT.md](PRODUCT.md) | 產品目標、對象、範圍與已確認的決策 |
| [ROADMAP.md](ROADMAP.md) | 開發順序與完成狀態 |
| [CHANGELOG.md](CHANGELOG.md) | 各版本的變更 |
| [docs/architecture.md](docs/architecture.md) | 技術架構、資料流、測試策略 |
| [docs/workflow.md](docs/workflow.md) | 開發流程：Issue、規格、自動實作、合併與發版 |
| [docs/decisions.md](docs/decisions.md) | 決策紀錄（為什麼這樣做） |
| [docs/config.md](docs/config.md) | 伺服器設定與真實 AI 的規則 |
| [docs/specs/](docs/specs/README.md) | 每張 Issue 的規格 |
| [docs/design/](docs/design/README.md) | 視覺參考與原型說明 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 團隊角色、分支、提交與 PR 規則 |
| [SECURITY.md](SECURITY.md) | 安全規則與金鑰處理 |
| [CLAUDE.md](CLAUDE.md)、[AGENTS.md](AGENTS.md) | 給 AI 開發與審查的規則 |

## 參與開發

先讀 [CONTRIBUTING.md](CONTRIBUTING.md)。功能依 ROADMAP 開 Issue，規格合併後實作，所有變更經 PR 審查後合併。

## 授權

版權所有，保留一切權利。原始碼公開僅供瀏覽與參考，未經書面同意不得使用、複製、修改或散布，詳見 [LICENSE](LICENSE)。歡迎開 Issue 討論，提交 PR 即表示同意貢獻內容依本專案的授權處理。
