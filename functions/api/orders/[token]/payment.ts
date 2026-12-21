import { jsonResponse, type Env } from '../../../lib/env';

interface ReportPaymentBody {
  paymentLast5?: string;
  paymentNote?: string;
}

export const onRequestPatch: PagesFunction<Env> = async ({ params, request, env }) => {
  const token = String(params.token || '').trim();
  if (!token) {
    return jsonResponse({ error: '缺少訂單查詢碼' }, 400);
  }

  let body: ReportPaymentBody;
  try {
    body = (await request.json()) as ReportPaymentBody;
  } catch {
    return jsonResponse({ error: '請求格式錯誤' }, 400);
  }

  const paymentLast5 = (body.paymentLast5 || '').trim();
  const paymentNote = (body.paymentNote || '').trim();

  if (!/^\d{5}$/.test(paymentLast5)) {
    return jsonResponse({ error: '請輸入正確的 5 位數字帳號末五碼' }, 400);
  }

  const existing = await env.DB.prepare(
    `SELECT id, status FROM orders WHERE order_token = ? LIMIT 1`
  )
    .bind(token)
    .first<{ id: string; status: string }>();

  if (!existing) {
    return jsonResponse({ error: '找不到此筆訂單' }, 404);
  }

  if (existing.status === 'confirmed') {
    return jsonResponse({ error: '此筆訂單已完成收款確認，無須重複回報' }, 409);
  }
  if (existing.status === 'cancelled' || existing.status === 'refund_pending') {
    return jsonResponse({ error: '此筆訂單已取消或退款中，無法回報匯款' }, 409);
  }

  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    `UPDATE orders
     SET payment_last5 = ?, payment_note = ?, payment_reported_at = ?, status = 'pending_verification'
     WHERE id = ?`
  )
    .bind(paymentLast5, paymentNote || null, nowIso, existing.id)
    .run();

  return jsonResponse({
    ok: true,
    status: 'pending_verification',
    paymentLast5,
    paymentReportedAt: nowIso,
  });
};
