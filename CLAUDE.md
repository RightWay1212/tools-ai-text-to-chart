以繁體中文討論需求。只讀專案內必要的原始碼，不讀憑證、環境變數或家目錄。
規格使用 docs/SPEC.md 的段落。實作只處理已合併規格，保留既有行為，附上測試。
審查時區分已驗證的事實與推測，不宣稱執行過未跑的測試。遵守呼叫端的 JSON 格式。

沿用已確認的決策，不重複詢問。自行選擇可逆的技術細節，只有產品方向、成本、安全或不可逆風險才提出問題，每輪最多三題。不要從 CONTRIBUTOR 等標記推斷 DEV_OWNER。

每張 Issue 只做 ROADMAP 上的一項，範圍外的功能列為非目標，留給後續 Issue。介面以 docs/design/prototype.html 為視覺參考，先讀 docs/design/README.md：原型裡的假功能不算需求。顏色、間距與字級使用 src/app/globals.css 的設計參數，不另寫色碼。使用者輸入一律當純文字，不得用 innerHTML 或 dangerouslySetInnerHTML 插入。
