/**
 * Google Apps Script 免費寄信端點（無須購買網域即可使用 Gmail 寄發確認信）
 * 使用方式：
 * 1. 前往 https://script.google.com/ 建立新專案，貼上此程式碼
 * 2. 修改下方的 WEBHOOK_SECRET
 * 3. 點選「部署」->「新增部署作業」->「網頁應用程式」
 *    - 執行身分：我（你的 Google 帳號）
 *    - 誰可以存取：所有人
 * 4. 複製產生的 Web App URL，填入 Cloudflare Pages 環境變數 EMAIL_WEBHOOK_URL
 */

const WEBHOOK_SECRET = '請換成與 Cloudflare EMAIL_WEBHOOK_SECRET 相同的密碼';

function doPost(e) {
  const body = JSON.parse(e.postData.contents || '{}');

  if (WEBHOOK_SECRET && body.secret !== WEBHOOK_SECRET) {
    return ContentService.createTextOutput(JSON.stringify({ error: 'Unauthorized' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const isEn = body.locale === 'en';
  const subject = isEn
    ? `[Confirmed] ${body.eventTitle} (${body.orderCode})`
    : `【報名完成】${body.eventTitle}（${body.orderCode}）`;

  const ticketLines = (body.tickets || [])
    .map((t) => `<li><strong>${t.name}</strong> — ${t.schedule_label}</li>`)
    .join('');

  const htmlBody = isEn
    ? `
      <p>Hi ${body.name},</p>
      <p>Your payment of <strong>NT$ ${body.totalAmount}</strong> has been confirmed!</p>
      <p><strong>Order Code:</strong> ${body.orderCode} (${body.role})</p>
      <p><strong>Venue:</strong> ${body.venue}</p>
      <ul>${ticketLines}</ul>
      <p>See you on the dance floor!</p>
    `
    : `
      <p>${body.name} 您好，</p>
      <p>我們已收到您的款項 <strong>NT$ ${body.totalAmount}</strong>，您的報名已確認完成！</p>
      <p><strong>訂單編號：</strong>${body.orderCode}（${body.role === 'leader' ? 'Leader' : 'Follower'}）</p>
      <p><strong>活動地點：</strong>${body.venue}</p>
      <ul>${ticketLines}</ul>
      <p>現場報到時提供姓名或手機末四碼即可快速簽到，期待與您相見！</p>
    `;

  GmailApp.sendEmail(body.to, subject, '', { htmlBody });

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
