import { isAuthorizedAdmin, jsonResponse, type Env } from '../../../../lib/env';

interface OrderConfirmRow {
  id: string;
  order_code: string;
  order_token: string;
  name: string;
  email: string;
  role: 'leader' | 'follower';
  locale: 'zh-TW' | 'en';
  total_amount: number;
  status: string;
  event_title: string;
  venue: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  if (!isAuthorizedAdmin(request, env)) {
    return jsonResponse({ error: '未授權的存取' }, 401);
  }

  const orderId = String(params.id || '').trim();
  if (!orderId) {
    return jsonResponse({ error: '缺少訂單 ID' }, 400);
  }

  const order = await env.DB.prepare(
    `SELECT o.id, o.order_code, o.order_token, o.name, o.email, o.role, o.locale,
            o.total_amount, o.status, e.title AS event_title, e.venue
     FROM orders o
     JOIN events e ON e.id = o.event_id
     WHERE o.id = ? LIMIT 1`
  )
    .bind(orderId)
    .first<OrderConfirmRow>();

  if (!order) {
    return jsonResponse({ error: '找不到該筆訂單' }, 404);
  }

  const itemsRes = await env.DB.prepare(
    `SELECT tt.name, tt.schedule_label
     FROM order_items oi
     JOIN ticket_types tt ON tt.id = oi.ticket_type_id
     WHERE oi.order_id = ?
     ORDER BY tt.sort_order ASC`
  )
    .bind(order.id)
    .all<{ name: string; schedule_label: string }>();

  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    `UPDATE orders SET status = 'confirmed', confirmed_at = ? WHERE id = ?`
  )
    .bind(nowIso, order.id)
    .run();

  // 若有設定 Google Apps Script Webhook，則自動透過你的 Gmail 寄發報名完成通知信
  let emailStatus: 'sent' | 'skipped' | 'failed' = 'skipped';
  let emailMessage = '尚未設定 EMAIL_WEBHOOK_URL，已標記為確認收款（略過寄信）';

  if (env.EMAIL_WEBHOOK_URL && env.EMAIL_WEBHOOK_URL.trim().length > 0) {
    try {
      const resp = await fetch(env.EMAIL_WEBHOOK_URL.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: env.EMAIL_WEBHOOK_SECRET || '',
          to: order.email,
          locale: order.locale,
          orderCode: order.order_code,
          name: order.name,
          role: order.role,
          eventTitle: order.event_title,
          venue: order.venue,
          totalAmount: order.total_amount,
          tickets: itemsRes.results,
        }),
      });
      if (resp.ok) {
        emailStatus = 'sent';
        emailMessage = `已寄出確認信至 ${order.email}`;
        await env.DB.prepare(`UPDATE orders SET email_sent_at = ? WHERE id = ?`)
          .bind(nowIso, order.id)
          .run();
      } else {
        emailStatus = 'failed';
        emailMessage = `收款已確認，但寄信服務回應異常 (${resp.status})`;
      }
    } catch {
      emailStatus = 'failed';
      emailMessage = '收款已確認，但呼叫寄信 Webhook 失敗';
    }
  }

  return jsonResponse({
    ok: true,
    status: 'confirmed',
    confirmedAt: nowIso,
    emailStatus,
    emailMessage,
  });
};
