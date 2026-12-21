import { isAuthorizedAdmin, jsonResponse, type Env } from '../../lib/env';

interface AdminOrderRow {
  id: string;
  order_token: string;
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
  email_sent_at: string | null;
  created_at: string;
}

interface OrderItemRow {
  order_id: string;
  ticket_name: string;
  schedule_label: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!isAuthorizedAdmin(request, env)) {
    return jsonResponse({ error: '未授權的存取，請先輸入管理者通行碼' }, 401);
  }

  const url = new URL(request.url);
  const statusFilter = (url.searchParams.get('status') || 'all').trim();
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();

  // 一次撈出目前活動所有訂單與各狀態計數，避免多次往返 D1
  const ordersRes = await env.DB.prepare(
    `SELECT o.id, o.order_token, o.order_code, o.name, o.email, o.phone, o.role, o.locale,
            o.total_amount, o.status, o.payment_last5, o.payment_note,
            o.payment_reported_at, o.confirmed_at, o.email_sent_at, o.created_at
     FROM orders o
     JOIN events e ON e.id = o.event_id
     WHERE e.is_active = 1
     ORDER BY o.created_at DESC`
  ).all<AdminOrderRow>();

  const itemsRes = await env.DB.prepare(
    `SELECT oi.order_id, tt.name AS ticket_name, tt.schedule_label
     FROM order_items oi
     JOIN ticket_types tt ON tt.id = oi.ticket_type_id
     ORDER BY tt.sort_order ASC`
  ).all<OrderItemRow>();

  const itemsByOrder = new Map<string, string[]>();
  for (const row of itemsRes.results) {
    const list = itemsByOrder.get(row.order_id) ?? [];
    list.push(row.ticket_name);
    itemsByOrder.set(row.order_id, list);
  }

  const counts = {
    all: ordersRes.results.length,
    pending_payment: 0,
    pending_verification: 0,
    confirmed: 0,
    cancelled: 0,
    refund_pending: 0,
  };

  for (const o of ordersRes.results) {
    if (o.status in counts) {
      counts[o.status as keyof typeof counts] += 1;
    }
  }

  const filtered = ordersRes.results
    .filter((o) => (statusFilter === 'all' ? true : o.status === statusFilter))
    .filter((o) => {
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.order_code.toLowerCase().includes(q) ||
        (o.payment_last5 || '').includes(q)
      );
    })
    .map((o) => ({
      ...o,
      ticketNames: itemsByOrder.get(o.id) ?? [],
    }));

  return jsonResponse({
    counts,
    orders: filtered,
  });
};
