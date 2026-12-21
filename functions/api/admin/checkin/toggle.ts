import { formatTaipeiTimestamp, isAuthorizedAdmin, jsonResponse, type Env } from '../../../lib/env';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!isAuthorizedAdmin(request, env)) {
    return jsonResponse({ error: '未授權的存取' }, 401);
  }

  let body: { orderItemId?: string };
  try {
    body = (await request.json()) as { orderItemId?: string };
  } catch {
    return jsonResponse({ error: '請求格式錯誤' }, 400);
  }

  const orderItemId = (body.orderItemId || '').trim();
  if (!orderItemId) {
    return jsonResponse({ error: '缺少票券明細 ID' }, 400);
  }

  const item = await env.DB.prepare(
    `SELECT id, checked_in_at FROM order_items WHERE id = ? LIMIT 1`
  )
    .bind(orderItemId)
    .first<{ id: string; checked_in_at: string | null }>();

  if (!item) {
    return jsonResponse({ error: '找不到此票券明細' }, 404);
  }

  const nextValue = item.checked_in_at ? null : formatTaipeiTimestamp();
  await env.DB.prepare(`UPDATE order_items SET checked_in_at = ? WHERE id = ?`)
    .bind(nextValue, orderItemId)
    .run();

  return jsonResponse({
    ok: true,
    orderItemId,
    checkedInAt: nextValue,
  });
};
