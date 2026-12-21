import { generateOrderCode, generateSecretToken, jsonResponse, type Env } from '../lib/env';
import {
  calculateOrderPricing,
  getTicketUnitPrice,
  type PricingConfig,
  type TicketTypeDTO,
} from '../../shared/pricing';

interface CreateOrderBody {
  eventId?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: 'leader' | 'follower';
  locale?: 'zh-TW' | 'en';
  ticketIds?: string[];
  paymentLast5?: string;
  paymentNote?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: CreateOrderBody;
  try {
    body = (await request.json()) as CreateOrderBody;
  } catch {
    return jsonResponse({ error: '請求格式錯誤' }, 400);
  }

  const name = (body.name || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const phone = (body.phone || '').trim();
  const role = body.role;
  const locale = body.locale === 'en' ? 'en' : 'zh-TW';
  const uniqueTicketIds = Array.from(new Set(body.ticketIds || []));
  const paymentLast5 = (body.paymentLast5 || '').trim();
  const paymentNote = (body.paymentNote || '').trim();

  if (!name || !email || !phone || (role !== 'leader' && role !== 'follower')) {
    return jsonResponse({ error: '請完整填寫姓名、Email、電話與角色（Leader / Follower）' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ error: 'Email 格式不正確' }, 400);
  }
  if (uniqueTicketIds.length === 0) {
    return jsonResponse({ error: '請至少選擇一個票種' }, 400);
  }
  if (paymentLast5 && !/^\d{5}$/.test(paymentLast5)) {
    return jsonResponse({ error: '匯款末五碼須為 5 位數字' }, 400);
  }

  const event = await env.DB.prepare(
    `SELECT id, early_bird_until, pricing_config_json
     FROM events WHERE is_active = 1 ${body.eventId ? 'AND id = ?' : ''} LIMIT 1`
  )
    .bind(...(body.eventId ? [body.eventId] : []))
    .first<{ id: string; early_bird_until: string | null; pricing_config_json: string }>();

  if (!event) {
    return jsonResponse({ error: '找不到開放報名的活動' }, 404);
  }

  const ticketsRes = await env.DB.prepare(
    `SELECT id, event_id, name, category, schedule_label, early_bird_price, regular_price,
            capacity_leader, capacity_follower, sort_order
     FROM ticket_types WHERE event_id = ? ORDER BY sort_order ASC`
  )
    .bind(event.id)
    .all<TicketTypeDTO>();

  const ticketMap = new Map(ticketsRes.results.map((t) => [t.id, t]));
  const selectedTickets: TicketTypeDTO[] = [];
  for (const tid of uniqueTicketIds) {
    const found = ticketMap.get(tid);
    if (!found) {
      return jsonResponse({ error: `無效的票種：${tid}` }, 400);
    }
    selectedTickets.push(found);
  }

  // 檢查所選票種在該角色（Leader / Follower）是否仍有剩餘名額
  const countRows = await env.DB.prepare(
    `SELECT oi.ticket_type_id, COUNT(*) AS cnt
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE o.event_id = ? AND o.role = ? AND o.status NOT IN ('cancelled', 'refund_pending')
     GROUP BY oi.ticket_type_id`
  )
    .bind(event.id, role)
    .all<{ ticket_type_id: string; cnt: number }>();

  const usedMap = new Map(countRows.results.map((r) => [r.ticket_type_id, Number(r.cnt)]));
  for (const t of selectedTickets) {
    const cap = role === 'leader' ? t.capacity_leader : t.capacity_follower;
    const used = usedMap.get(t.id) ?? 0;
    if (used >= cap) {
      const roleLabel = role === 'leader' ? 'Leader' : 'Follower';
      return jsonResponse({ error: `「${t.name}」的 ${roleLabel} 名額已額滿` }, 409);
    }
  }

  // 後端獨立重算金額，絕不信任前端傳入的總價
  const pricingConfig = JSON.parse(event.pricing_config_json) as PricingConfig;
  const pricing = calculateOrderPricing({
    tickets: ticketsRes.results,
    selectedTicketIds: uniqueTicketIds,
    earlyBirdUntil: event.early_bird_until,
    pricingConfig,
  });

  const orderId = `ord_${crypto.randomUUID()}`;
  const orderToken = generateSecretToken();
  const orderCode = generateOrderCode();
  const initialStatus = paymentLast5 ? 'pending_verification' : 'pending_payment';
  const reportedAt = paymentLast5 ? new Date().toISOString() : null;

  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO orders (
        id, event_id, order_token, order_code, name, email, phone, role, locale,
        total_amount, pricing_snapshot_json, status, payment_last5, payment_note, payment_reported_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      orderId,
      event.id,
      orderToken,
      orderCode,
      name,
      email,
      phone,
      role,
      locale,
      pricing.totalAmount,
      JSON.stringify(pricing),
      initialStatus,
      paymentLast5 || null,
      paymentNote || null,
      reportedAt
    ),
  ];

  for (const t of selectedTickets) {
    const unitPrice = getTicketUnitPrice(t, pricing.isEarlyBird);
    statements.push(
      env.DB.prepare(
        `INSERT INTO order_items (id, order_id, ticket_type_id, unit_price) VALUES (?, ?, ?, ?)`
      ).bind(`oi_${crypto.randomUUID()}`, orderId, t.id, unitPrice)
    );
  }

  await env.DB.batch(statements);

  return jsonResponse(
    {
      orderToken,
      orderCode,
      totalAmount: pricing.totalAmount,
      status: initialStatus,
    },
    201
  );
};
