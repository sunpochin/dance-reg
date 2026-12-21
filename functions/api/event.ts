import { jsonResponse, type Env } from '../lib/env';
import type { PricingConfig, TicketTypeDTO } from '../../shared/pricing';

interface EventRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  venue: string;
  bank_info: string;
  early_bird_until: string | null;
  pricing_config_json: string;
}

interface CountRow {
  ticket_type_id: string;
  role: 'leader' | 'follower';
  cnt: number;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const event = await env.DB.prepare(
    `SELECT id, slug, title, subtitle, venue, bank_info, early_bird_until, pricing_config_json
     FROM events WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1`
  ).first<EventRow>();

  if (!event) {
    return jsonResponse({ error: '目前沒有開放報名的活動' }, 404);
  }

  const ticketsRes = await env.DB.prepare(
    `SELECT id, event_id, name, category, schedule_label, early_bird_price, regular_price,
            capacity_leader, capacity_follower, sort_order
     FROM ticket_types WHERE event_id = ? ORDER BY sort_order ASC`
  )
    .bind(event.id)
    .all<TicketTypeDTO>();

  // 只計算未取消且未進入退款的訂單，確保已取消名額能即時釋放
  const countsRes = await env.DB.prepare(
    `SELECT oi.ticket_type_id, o.role, COUNT(*) AS cnt
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE o.event_id = ? AND o.status NOT IN ('cancelled', 'refund_pending')
     GROUP BY oi.ticket_type_id, o.role`
  )
    .bind(event.id)
    .all<CountRow>();

  const usedMap = new Map<string, { leader: number; follower: number }>();
  for (const row of countsRes.results) {
    const entry = usedMap.get(row.ticket_type_id) ?? { leader: 0, follower: 0 };
    entry[row.role] = Number(row.cnt);
    usedMap.set(row.ticket_type_id, entry);
  }

  const tickets: TicketTypeDTO[] = ticketsRes.results.map((t) => {
    const used = usedMap.get(t.id) ?? { leader: 0, follower: 0 };
    return {
      ...t,
      remaining_leader: Math.max(0, t.capacity_leader - used.leader),
      remaining_follower: Math.max(0, t.capacity_follower - used.follower),
    };
  });

  const pricingConfig = JSON.parse(event.pricing_config_json) as PricingConfig;

  return jsonResponse({
    event: {
      id: event.id,
      slug: event.slug,
      title: event.title,
      subtitle: event.subtitle,
      venue: event.venue,
      bank_info: event.bank_info,
      early_bird_until: event.early_bird_until,
      pricingConfig,
    },
    tickets,
  });
};
