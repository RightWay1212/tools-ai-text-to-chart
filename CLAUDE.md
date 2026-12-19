以繁體中文討論需求。只讀專案內必要的原始碼，不讀憑證、環境變數或家目錄。
規格使用 docs/SPEC.md 的段落與填寫規則。實作只處理已合併規格，保留既有行為，附上測試。
審查時區分已驗證的事實與推測，不宣稱執行過未跑的測試。遵守呼叫端的 JSON 格式。

沿用已確認的決策，不重複詢問。自行選擇可逆的技術細節，只有產品方向、成本、安全或不可逆風險才提出問題，每輪最多三題。不要從 CONTRIBUTOR 等標記推斷 DEV_OWNER。

## 範圍與大小

- 每張 Issue 只做 ROADMAP 上的一項。範圍外的功能列為非目標，留給後續 Issue。
- 範圍以能一次驗收的完整功能為準，不要切得太細；上限是預估 12 個檔案、約 800 行（測試另計），避免逾時或超過輪數而中斷。超過就縮小本次範圍，把其餘部分列在規格的「後續拆分」，不要硬做完。
- 標示〔需維護者〕的 ROADMAP 項目需要改套件、工作流程或伺服器設定，自動化做不到，輪到它時不要提案。
- 一個 ROADMAP 項目只有在「已打勾」，或「相關 Issue 都已關閉，且這些 Issue 規格（docs/specs/*.md）裡的後續拆分也都已有關閉的 Issue」時才算完成。只關閉其中一步不算完成：先從同一項規格的「後續拆分」挑下一步，再進到下一項。已打勾的項目就算完成，不再從它的後續拆分提案。〔低優先〕項目排在其他項目之後。ROADMAP.md 由維護者打勾，自動化不修改。

## 程式與測試

- 技術棧固定：Next.js App Router、TypeScript、Tailwind CSS v4、Recharts、Vitest、@anthropic-ai/sdk（只在伺服器端）。不新增依賴；需要時在規格寫明，交給維護者另開 PR。
- 測試一律放在 tests/*.test.ts（vitest.config.ts 只執行這裡）。放在其他位置的測試不會被執行。
- 共用邏輯放 src/lib 的純函式並寫測試；畫面放 src/app 與 src/components。

## 介面與安全

- 介面以 docs/design/prototype.html 為視覺參考，先讀 docs/design/README.md：原型裡的假功能不算需求。
- 顏色、間距與字級使用 src/app/globals.css 的設計參數，不另寫色碼。圖示用內嵌 SVG，不載入 CDN。
- 使用者輸入一律當純文字，不得用 innerHTML 或 dangerouslySetInnerHTML 插入。
- MVP 全部使用假資料，畫面要標示「示範資料」。
- 真實 AI 分析依 docs/config.md：設定集中在 src/lib/config.ts；`@anthropic-ai/sdk` 只在伺服器端使用；沒有金鑰、超過每日花費或被限流時回到示範模式並標示原因；AI 回傳先通過 validateAnalysisResult。測試一律模擬 SDK，不得真的呼叫 API。
