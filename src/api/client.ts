import type { PricingConfig, TicketTypeDTO } from '../../shared/pricing';

export interface EventDTO {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  venue: string;
  bank_info: string;
  early_bird_until: string | null;
  pricingConfig: PricingConfig;
}

export interface EventResponse {
  event: EventDTO;
  tickets: TicketTypeDTO[];
}

export interface OrderDetailResponse {
  order: {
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
  };
  items: Array<{
    id: string;
    name: string;
    category: string;
    schedule_label: string;
    unit_price: number;
    checked_in_at: string | null;
  }>;
}

export interface AdminOrderDTO {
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
  ticketNames: string[];
}

export interface AdminOrdersResponse {
  counts: Record<string, number>;
  orders: AdminOrderDTO[];
}

export interface CheckinResponse {
  tickets: Array<{ id: string; name: string; schedule_label: string }>;
  summary: {
    totalRegistered: number;
    checkedInCount: number;
    leaderCount: number;
    followerCount: number;
  };
  attendees: Array<{
    id: string;
    order_code: string;
    name: string;
    phone: string;
    phone_last4: string;
    role: 'leader' | 'follower';
    items: Array<{
      id: string;
      order_id: string;
      ticket_type_id: string;
      ticket_name: string;
      schedule_label: string;
      checked_in_at: string | null;
    }>;
  }>;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `請求失敗 (${res.status})`);
  }
  return data;
}

export function fetchActiveEvent(): Promise<EventResponse> {
  return requestJson<EventResponse>('/api/event');
}

export function createOrder(payload: {
  eventId: string;
  name: string;
  email: string;
  phone: string;
  role: 'leader' | 'follower';
  locale: 'zh-TW' | 'en';
  ticketIds: string[];
  paymentLast5?: string;
  paymentNote?: string;
}): Promise<{ orderToken: string; orderCode: string; totalAmount: number; status: string }> {
  return requestJson('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchOrderByToken(token: string): Promise<OrderDetailResponse> {
  return requestJson(`/api/orders/${encodeURIComponent(token)}`);
}

export function reportOrderPayment(
  token: string,
  payload: { paymentLast5: string; paymentNote?: string }
): Promise<{ ok: boolean; status: string; paymentLast5: string }> {
  return requestJson(`/api/orders/${encodeURIComponent(token)}/payment`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function verifyAdminPasscode(passcode: string): Promise<{ ok: boolean }> {
  return requestJson('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
}

export function fetchAdminOrders(
  passcode: string,
  status: string,
  q: string
): Promise<AdminOrdersResponse> {
  const params = new URLSearchParams({ status, q });
  return requestJson(`/api/admin/orders?${params.toString()}`, {
    headers: { Authorization: `Bearer ${passcode}` },
  });
}

export function confirmAdminOrder(
  passcode: string,
  orderId: string
): Promise<{ ok: boolean; emailStatus: string; emailMessage: string }> {
  return requestJson(`/api/admin/orders/${encodeURIComponent(orderId)}/confirm`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${passcode}` },
  });
}

export function updateAdminOrderStatus(
  passcode: string,
  orderId: string,
  status: string
): Promise<{ ok: boolean }> {
  return requestJson(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passcode}`,
    },
    body: JSON.stringify({ status }),
  });
}

export function fetchCheckinData(
  passcode: string,
  ticketId: string,
  q: string
): Promise<CheckinResponse> {
  const params = new URLSearchParams({ ticketId, q });
  return requestJson(`/api/admin/checkin?${params.toString()}`, {
    headers: { Authorization: `Bearer ${passcode}` },
  });
}

export function toggleCheckinItem(
  passcode: string,
  orderItemId: string
): Promise<{ ok: boolean; orderItemId: string; checkedInAt: string | null }> {
  return requestJson('/api/admin/checkin/toggle', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passcode}`,
    },
    body: JSON.stringify({ orderItemId }),
  });
}
