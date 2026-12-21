import { isAuthorizedAdmin, jsonResponse, type Env } from '../../lib/env';

interface ConfirmedOrderRow {
  id: string;
  order_code: string;
  name: string;
  phone: string;
  role: 'leader' | 'follower';
}

interface CheckinItemRow {
  id: string;
  order_id: string;
  ticket_type_id: string;
  ticket_name: string;
  schedule_label: string;
  checked_in_at: string | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!isAuthorizedAdmin(request, env)) {
    return jsonResponse({ error: '未授權的存取' }, 401);
  }

  const url = new URL(request.url);
  const ticketIdFilter = (url.searchParams.get('ticketId') || 'all').trim();
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();

  const ordersRes = await env.DB.prepare(
    `SELECT o.id, o.order_code, o.name, o.phone, o.role
     FROM orders o
     JOIN events e ON e.id = o.event_id
     WHERE e.is_active = 1 AND o.status = 'confirmed'
     ORDER BY o.name ASC`
  ).all<ConfirmedOrderRow>();

  const itemsRes = await env.DB.prepare(
    `SELECT oi.id, oi.order_id, oi.ticket_type_id, tt.name AS ticket_name,
            tt.schedule_label, oi.checked_in_at
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN events e ON e.id = o.event_id
     JOIN ticket_types tt ON tt.id = oi.ticket_type_id
     WHERE e.is_active = 1 AND o.status = 'confirmed'
     ORDER BY tt.sort_order ASC`
  ).all<CheckinItemRow>();

  const ticketsRes = await env.DB.prepare(
    `SELECT tt.id, tt.name, tt.schedule_label
     FROM ticket_types tt
     JOIN events e ON e.id = tt.event_id
     WHERE e.is_active = 1
     ORDER BY tt.sort_order ASC`
  ).all<{ id: string; name: string; schedule_label: string }>();

  const itemsByOrder = new Map<string, CheckinItemRow[]>();
  for (const item of itemsRes.results) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }

  // 統計邏輯：任一票種簽到過就算 1 人已到（或若篩選特定場次，則依該場次有無簽到統計）
  const attendeesAll = ordersRes.results
    .map((o) => {
      const items = itemsByOrder.get(o.id) ?? [];
      const hasTicket =
        ticketIdFilter === 'all' || items.some((it) => it.ticket_type_id === ticketIdFilter);
      return {
        ...o,
        phone_last4: o.phone.slice(-4),
        items,
        hasTicket,
      };
    })
    .filter((a) => a.hasTicket);

  const leaderCount = attendeesAll.filter((a) => a.role === 'leader').length;
  const followerCount = attendeesAll.filter((a) => a.role === 'follower').length;
  const checkedInCount = attendeesAll.filter((a) => {
    const relevantItems =
      ticketIdFilter === 'all'
        ? a.items
        : a.items.filter((it) => it.ticket_type_id === ticketIdFilter);
    return relevantItems.some((it) => Boolean(it.checked_in_at));
  }).length;

  const filteredAttendees = attendeesAll.filter((a) => {
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.phone.toLowerCase().includes(q) ||
      a.order_code.toLowerCase().includes(q)
    );
  });

  return jsonResponse({
    tickets: ticketsRes.results,
    summary: {
      totalRegistered: attendeesAll.length,
      checkedInCount,
      leaderCount,
      followerCount,
    },
    attendees: filteredAttendees,
  });
};
