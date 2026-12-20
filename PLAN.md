# Plan

團隊進行中與排定的程式工作。[Impact Map](https://github.com/NYCU-AI-in-the-loop/Final-Project-group4) 的 Plan 分頁從 `main` 上的這個檔案畫出時間軸。任務狀態（未開始、進行中、已完成）由 git 判斷，不寫在這裡。

每個任務一段。Owner（GitHub 帳號）、Start、End 必填；Branch、After、Files、Issue 選填。Files 用反引號包住、以逗號分隔。產品方向與優先順序仍以 ROADMAP.md 為準。

## T1 — 速率限制與每日花費上限（ROADMAP 7b）
**Owner:** chang-vv
**Start:** 2026-12-18
**End:** 2026-12-21
**Branch:** feat/7b-rate-limit
**Files:** `src/lib/config.ts`, `src/lib/rateLimit.ts`, `tests/rateLimit.test.ts`

## T2 — 分析 API：POST /api/analyze（ROADMAP 7c）
**Owner:** vv-chang
**Start:** 2026-12-19
**End:** 2026-12-23
**Branch:** feat/7c-analyze-api
**After:** T1
**Files:** `src/app/api/analyze/route.ts`, `src/lib/config.ts`, `src/lib/analysis.ts`, `tests/config.test.ts`, `docs/config.md`

## T3 — 前端接上分析 API（ROADMAP 7d）
**Owner:** chang-vv
**Start:** 2026-12-22
**End:** 2026-12-26
**Branch:** feat/7d-frontend-api
**After:** T2
**Files:** `src/components/Converter.tsx`, `src/lib/analysis.ts`

## T4 — 修正：改選建議後第 3 步沿用舊圖表類型
**Owner:** vv-chang
**Start:** 2026-12-19
**End:** 2026-12-20
**Branch:** fix/67-settings-reset
**Issue:** #67
**Files:** `src/components/Converter.tsx`, `src/lib/settings.ts`
**Closed:** 2026-12-20

## T5 — 切換建議時保留各自的編輯與設定（ROADMAP 16）
**Owner:** chang-vv
**Start:** 2026-12-21
**End:** 2026-12-24
**Branch:** feat/keep-edits-per-suggestion
**Files:** `src/components/Converter.tsx`, `src/components/ResultStep.tsx`, `src/components/SuggestionSwitcher.tsx`

## T6 — 修正：負值匯出與畫面不一致
**Owner:** vv-chang
**Start:** 2026-12-21
**End:** 2026-12-23
**Branch:** fix/68-negative-export
**Issue:** #68
**Files:** `src/lib/exportSvg.ts`, `src/lib/exportSvgHbar.ts`, `src/lib/exportSvgLine.ts`, `src/lib/svgCommon.ts`

## T7 — 修正：統計值四捨五入誤差
**Owner:** chang-vv
**Start:** 2026-12-23
**End:** 2026-12-24
**Branch:** fix/70-rounding
**Issue:** #70
**Files:** `src/lib/stats.ts`, `src/lib/svgCommon.ts`, `tests/stats.test.ts`

## #69 — 錯誤：數值欄不接受千分位（1,240）與全形數字
**Owner:** kiki0518
**Start:** 2026-12-20
**Files:** `src/lib/rows.ts`, `tests/rows.test.ts`

## #75 — 功能：環境變數格式錯誤或超出範圍時，啟動時提出警告
**Owner:** kiki0518
**Start:** 2026-12-20
**After:** T1, T2
**Files:** `src/lib/config.ts`, `tests/config.test.ts`
**Closed:** 2026-12-20

## T8 — 瀏覽器本地保存分析、編輯與視覺化設定
**Owner:** kiki0518
**Start:** 2026-12-20
**End:** 2026-12-23
**Branch:** feat/add-local-save
**After:** T3, T4, T5
**Files:** `src/components/Converter.tsx`, `docs/architecture.md`, `docs/decisions.md`, `src/components/ResultStep.tsx`

> 未登入的使用者可將目前的分析、編輯與視覺化設定儲存在瀏覽器中，並能列出、開啟與刪除這些已儲存的設定。

## #73 — 功能：數據列按 Enter 移到下一格，最後一列按 Enter 新增一列
**Owner:** hansliao2015
**Start:** 2026-12-20
**Files:** `src/components/RowsEditor.tsx`

## T9 — 數據列支援從試算表貼上多列資料
**Owner:** kiki0518
**Start:** 2026-12-24
**End:** 2026-12-25
**Branch:** t9
**After:** #69, #73
**Files:** `src/components/RowsEditor.tsx`, `src/lib/rows.ts`, `tests/rows.test.ts`

> 讓數據列可以從試算表一次貼上兩欄多列的資料,貼上後自動拆成多列。
