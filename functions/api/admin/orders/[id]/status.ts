import { isAuthorizedAdmin, jsonResponse, type Env } from '../../../../lib/env';

const ALLOWED_STATUSES = new Set([
  'pending_payment',
  'pending_verification',
  'confirmed',
  'refund_pending',
  'cancelled',
]);

export const onRequestPatch: PagesFunction<Env> = async ({ params, request, env }) => {
  if (!isAuthorizedAdmin(request, env)) {
    return jsonResponse({ error: '未授權的存取' }, 401);
  }

  const orderId = String(params.id || '').trim();
  let body: { status?: string };
  try {
    body = (await request.json()) as { status?: string };
  } catch {
    return jsonResponse({ error: '請求格式錯誤' }, 400);
  }

  const nextStatus = (body.status || '').trim();
  if (!ALLOWED_STATUSES.has(nextStatus)) {
    return jsonResponse({ error: '無效的訂單狀態' }, 400);
  }

  const res = await env.DB.prepare(`UPDATE orders SET status = ? WHERE id = ?`)
    .bind(nextStatus, orderId)
    .run();

  if (res.meta.changes === 0) {
    return jsonResponse({ error: '找不到該筆訂單' }, 404);
  }

  return jsonResponse({ ok: true, status: nextStatus });
};
