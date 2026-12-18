迷你倉庫儀表板

## 借址登記資料

公開展示使用虛擬資料。正式部署可在受保護的站台 head 加入
`<meta name="address-api" content="/api/address">`，從同源讀取 GET /api/address?branch=tucheng。
伺服器應驗證登入及據點權限，僅回傳登記或簽約據點符合授權範圍的合約。all 僅供有全店權限的人員使用。
請勿將正式客戶資料或 ERP 金鑰提交至 GitHub。

回應範例（日期依台灣時間，費用為新台幣年費，id 為跨店唯一合約編號，closed 為實際退租日，未退租為 null）

```json
{
  "asOf": "2026-12-16",
  "capacity": {"tucheng": 25},
  "contracts": [
    {"id":"QR001","site":"tucheng","signedAt":"banqiao","manager":"吳品蓁",
     "company":"沐禾設計顧問有限公司","phone":"0923-783-125",
     "start":"2026-12-02","end":"2027-12-01","fee":12000,"closed":null}
  ]
}
```

site 為登記店，signedAt 為簽約店，使用現有據點代碼。capacity 為各登記店的總名額。
月新增依起租日統計，月退租依實際退租日統計。即將到期含當天，可選未來 7、15、30、60 天，預設 30 天。

借址詳情另讀取合約的 taxId（八位字串）、address（公司地址）、principal（負責人）、contact（聯繫人）、history（過往租約陣列，每筆含 start、end、fee）及 mail。
信件處理及備註由同一 API 接收 PATCH JSON，內容含 id、site 與 mail。mail 包含 method（自取或轉寄）及 note，轉寄另有 address、recipient、phone。切換自取時移除舊轉寄欄位。伺服器需驗證使用者對該合約的寫入權限，成功後回傳 2xx。展示環境只在瀏覽器本機儲存。

## 快存櫃退款資料

公開展示僅使用虛擬資料。在受保護的部署中設定 `<meta name="locker-refund-api" content="/api/locker-refund">`。開啟有押金的訂單時以 GET 查詢，參數 order 可重複，包含同次連續承租的各期訂單編號。後端須驗證登入、據點與訂單存取權，再從非公開 Google 表單回覆試算表比對訂單。找不到回覆請回傳 JSON null，權限或讀取錯誤請回傳非 2xx。找到時回傳 JSON 物件，欄位為 orderId、submittedAt、accountName、bankCode、branchName、accountNo、note、bankImage。帳號及銀行代碼使用字串，帳戶影本為受權限保護的同源圖片路徑（以 / 開頭），缺少時留空。資料及圖片回應應使用 Cache-Control: no-store。不得將 Google 憑證或客戶資料存入公開網站。此介面唯讀，退租與押金標記仍為瀏覽器本機紀錄。

## 客服轉介

公開版使用虛擬詢問與同瀏覽器 localStorage。正式部署需使用有身分驗證的同源服務，在 head 加入 `<meta name="referrals-api" content="/api/referrals">`。啟用後每 30 秒讀取一次，讀取失敗不切回虛擬資料。請勿在公開網站填入真實個資。

- 官網送出表單時由後端以表單唯一編號去重，依參觀據點代碼指派。無法辨識的據點由客服核對，不可預設至其他店。GET 回傳已授權的 JSON 陣列。branch 使用站內據點代碼，如 tucheng。若只有 visitSite，前端以完整店名精確比對。
- POST 新增 0800 或 LINE@ 詢問，PUT 更新指派、狀態與紀錄。回傳單筆完整 JSON。後端應核對使用者權限及 version，拒絕未授權或過期寫入。
- 欄位包含 id、version、source（官網／0800／LINE@）、branch、type（迷你倉庫／辦公室／共同工作空間／會議室／借址登記）、name、phone、at（台灣時間 YYYY/MM/DD HH:mm）、status（0 待聯繫、1 追蹤中、2 已完成）、logs（含 at 和 text 的物件陣列）。選填 email、line、city、visitSite、visit、size、budget、extra、items、when、note。
