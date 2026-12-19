# 技術架構

## 技術棧

| 項目 | 選擇 | 備註 |
|---|---|---|
| 框架 | Next.js 16 App Router、React 19 | `next build --webpack` |
| 語言 | TypeScript 5.9 | 路徑別名 `@/*` → `src/*` |
| 樣式 | Tailwind CSS v4 | 設計參數（顏色、圓角、間距、字級）在 `src/app/globals.css` 的 `@theme`，由原型轉換 |
| 圖表 | Recharts 3 | 畫面上的圖；匯出用自己產生的 SVG |
| 測試 | Vitest 4 | 只執行 `tests/*.test.ts` |
| AI | `@anthropic-ai/sdk`（預設 Claude Opus 5.5） | 只在伺服器端；目前尚未接上 |
| 字型、圖示 | 系統字型、內嵌 SVG | 不載入 CDN 或字型套件 |

選擇的理由見 [decisions.md](decisions.md)。

## 畫面與狀態

整個應用是單頁，`src/app/page.tsx` 只放 `Converter`。所有狀態都在 `Converter` 的 React state（步驟、輸入文字、分析結果、已選建議、視覺化設定），沒有全域狀態管理，也沒有後端儲存，重新整理就清空。

| 步驟 | 元件 | 內容 |
|---|---|---|
| 1 文字輸入 | `Converter` | 文字框、字數、5000 字上限（`src/lib/text.ts`） |
| 2 AI 建議 | `Converter` | 段落與標記的數字、建議清單、勾選 |
| 3 視覺化設定 | `SettingsStep` | 圖表類型、風格、配色，SVG 示意預覽 |
| 4 成果與編輯 | `ResultStep`、`ResultChart`、`RowsEditor`、`SuggestionSwitcher` | Recharts 圖、統計、編輯、匯出 |

## 資料流

```
輸入文字 ──analyzeText()──▶ AnalysisResult ──validateAnalysisResult()──▶ 第 2 步
                                                     │
                            已選的 Suggestion ◀────────┘
                                   │ 第 3 步設定（類型、風格、配色）
                                   ▼
                    第 4 步：編輯後的 { title, unit, rows } ──▶ Recharts 顯示
                                                              ──▶ 匯出 CSV / SVG → PNG / 剪貼簿
```

### 分析結果格式（`src/lib/analysis.ts`）

這是示範資料與真實 AI 共用的契約，畫面只依賴這個格式：

- `AnalysisResult = { segments: Segment[] }`
- `Segment = { id, text, numbers: MarkedNumber[], suggestions: Suggestion[] }`
- `MarkedNumber = { text, start, end }`，範圍是 `[start, end)` 的 UTF-16 索引
- `Suggestion = { id, title, chartType, reason, data: { label, value }[], unit? }`

`validateAnalysisResult` 檢查欄位、圖表類型、數值、範圍與長度，回傳 `{ ok, value }` 或 `{ ok: false, errors }`。`analyzeText` 目前回傳固定示範結果；接上真實 AI 時只換這個函式背後的來源（改呼叫伺服器 API），畫面不用改。

### 匯出

匯出不擷取畫面，而是由純函式從資料重新產生：

- CSV：`exportCsv.ts`，UTF-8 BOM、CRLF，防公式注入。
- SVG：`exportSvg.ts` 依類型分派到長條、`exportSvgHbar.ts`、`exportSvgLine.ts`、`exportSvgPie.ts`；共用色值與格式在 `svgCommon.ts`（獨立 SVG 不能用 CSS 變數，所以複製設計參數）。
- PNG：`rasterizeSvg.ts` 把 SVG 畫到白底 canvas；`exportPng.ts` 算尺寸上限。
- 複製圖片：`copyImage.ts` 先檢查安全環境與剪貼簿支援，失敗時回傳錯誤碼給畫面顯示。

## 伺服器設定

`src/lib/config.ts` 讀環境變數並套用預設與範圍，規則見 [config.md](config.md)。目前沒有 API Route，也沒有地方使用這些設定。

## 測試策略

- **單元測試**：所有邏輯放在 `src/lib` 的純函式，在 `tests/` 測試。元件不做自動測試，靠可驗收條件中的手動步驟。
- **每次 PR 的檢查**：`npm test`、`npm run typecheck`、`npm run build`，在 Docker 中離線執行（`.github/offline.sh`），另有 AI 獨立審查。
- **手動驗收**：每份規格的「測試步驟與預期結果」，至少檢查 375px 與 1440px 寬度、鍵盤操作、純文字顯示。
- **外部服務**：測試一律模擬，不連網。

## 已知限制

- 沒有元件測試與端對端測試。
- 依賴以 `package.json` 的版本範圍安裝，CI 的 Docker 環境沒有使用 `package-lock.json` 鎖版。
- 第 3 步的預覽是自畫的 SVG，與第 4 步的 Recharts 不完全一致（ROADMAP 第 15 項）。
- 沒有部署設定（ROADMAP 第 14 項）。
- PR 沒有自動 CI，只有合併到 `main` 後跑 Docker 離線檢查；開發者的 PR 要在本機自行跑測試、型別與建置。
