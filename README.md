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
