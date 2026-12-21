import { jsonResponse, type Env } from '../../lib/env';

interface OrderDetailRow {
  id: string;
  order_code: string;
  name: string;
  email: string;
  phone: string;
  role: 'leader' | 'follower';
  locale: 'zh-TW' | 'en';
  total_amount: number;
  status: string;
  payment_last5: string | null;
  payment_note: string | null;
  payment_reported_at: string | null;
  confirmed_at: string | null;
  created_at: string;
  event_title: string;
  venue: string;
  bank_info: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const token = String(params.token || '').trim();
  if (!token) {
    return jsonResponse({ error: '缺少訂單查詢碼' }, 400);
  }

  const order = await env.DB.prepare(
    `SELECT o.id, o.order_code, o.name, o.email, o.phone, o.role, o.locale,
            o.total_amount, o.status, o.payment_last5, o.payment_note,
            o.payment_reported_at, o.confirmed_at, o.created_at,
            e.title AS event_title, e.venue, e.bank_info
     FROM orders o
     JOIN events e ON e.id = o.event_id
     WHERE o.order_token = ? LIMIT 1`
  )
    .bind(token)
    .first<OrderDetailRow>();

  if (!order) {
    return jsonResponse({ error: '找不到此筆報名訂單，請確認網址是否正確' }, 404);
  }

  const items = await env.DB.prepare(
    `SELECT oi.id, tt.name, tt.category, tt.schedule_label, oi.unit_price, oi.checked_in_at
     FROM order_items oi
     JOIN ticket_types tt ON tt.id = oi.ticket_type_id
     WHERE oi.order_id = ?
     ORDER BY tt.sort_order ASC`
  )
    .bind(order.id)
    .all();

  return jsonResponse({
    order,
    items: items.results,
  });
};
