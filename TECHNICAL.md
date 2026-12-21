# 技術架構文件 (TECHNICAL.md)

## 1. 技術選型與架構決策
本專案採用 **Cloudflare 全家桶（Pages + Pages Functions + D1）** 建置舞蹈工作坊／舞會報名與現場簽到系統。

### 為什麼選 Cloudflare Pages + D1 而非 Supabase Free？
1. **免費不休眠**：Supabase Free 連續 7 天無流量會自動暫停（Pause），且單一組織僅限 2 個 Active 專案；Cloudflare D1（SQLite）免費提供 5GB 儲存、每日 500 萬次讀取，且不會自動休眠。
2. **單一平台部署**：前端（React + Vite + Tailwind）、後端 API（Pages Functions）與資料庫（D1）全部集中於同一個 Repo，免買網域即可使用 `.pages.dev` 上線。

### 為什麼使用 Google Apps Script 寄信而非 Resend？
* Resend 免費版若無自訂網域（DNS SPF/DKIM 驗證），僅能寄信給註冊者本人信箱；在未購買網域的情況下，改用綁定個人 Gmail 的 Google Apps Script Web App (`docs/gas-mailer.js`) 作為寄信 Webhook，即可免費寄送確認信給所有學員。

## 2. 安全與資料一致性設計
* **前後端共用計價引擎 (`shared/pricing.ts`)**：早鳥期限切換、工作坊階梯組合價、全套升級差額皆由同一份純函式計算；`POST /api/orders` 會於伺服器端重算總金額，不信任前端傳入金額。
* **免登入訂單隔離 (`order_token`)**：學員查詢與補填匯款末五碼使用隨機產生的 `order_token`，避免流水號被枚舉窺探個資。
* **名額與退單釋放**：剩餘名額以 `order_items` 關聯 `orders` 即時計算（排除 `cancelled` 與 `refund_pending`），確保取消訂單後名額自動釋放。
* **分堂簽到 (`order_items.checked_in_at`)**：每張票獨立記錄簽到時間，支援同一學員跨場次分別報到，並依「任一票種簽到即計入 1 人」計算總到場人數。

## 3. Cloudflare 部署步驟
```bash
# 1. 建立 D1 資料庫並將輸出的 database_id 填入 wrangler.toml
npx wrangler d1 create dance-reg-db

# 2. 套用資料表與示範活動資料到遠端 D1
npx wrangler d1 migrations apply dance-reg-db --remote

# 3. 建置並部署到 Cloudflare Pages（自動取得 *.pages.dev 網址）
npm run build
npx wrangler pages deploy dist --project-name dance-reg
```
最後於 Cloudflare Dashboard → Pages → `dance-reg` → Settings → Environment variables 設定 `ADMIN_PASSCODE`（以及選填 `EMAIL_WEBHOOK_URL`、`EMAIL_WEBHOOK_SECRET`）即可。
