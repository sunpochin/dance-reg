import { describe, expect, test } from 'bun:test';
import { calculateOrderPricing, type PricingConfig, type TicketTypeDTO } from './pricing';

const DEMO_TICKETS: TicketTypeDTO[] = [
  { id: 'w1', event_id: 'e1', name: '身體律動', category: 'workshop', schedule_label: '1/16', early_bird_price: 650, regular_price: 750, capacity_leader: 15, capacity_follower: 15, sort_order: 1 },
  { id: 'w2', event_id: 'e1', name: '轉圈技巧', category: 'workshop', schedule_label: '1/16', early_bird_price: 650, regular_price: 750, capacity_leader: 15, capacity_follower: 15, sort_order: 2 },
  { id: 'w3', event_id: 'e1', name: '雙人組合', category: 'workshop', schedule_label: '1/16', early_bird_price: 700, regular_price: 800, capacity_leader: 12, capacity_follower: 12, sort_order: 3 },
  { id: 'w4', event_id: 'e1', name: '音樂性', category: 'workshop', schedule_label: '1/17', early_bird_price: 650, regular_price: 750, capacity_leader: 15, capacity_follower: 15, sort_order: 4 },
  { id: 'w5', event_id: 'e1', name: '個人舞步', category: 'workshop', schedule_label: '1/17', early_bird_price: 650, regular_price: 750, capacity_leader: 15, capacity_follower: 15, sort_order: 5 },
  { id: 'w6', event_id: 'e1', name: '帶領與跟隨', category: 'workshop', schedule_label: '1/17', early_bird_price: 700, regular_price: 800, capacity_leader: 12, capacity_follower: 12, sort_order: 6 },
  { id: 'p1', event_id: 'e1', name: '週日舞會', category: 'party', schedule_label: '1/17', early_bird_price: 350, regular_price: 400, capacity_leader: 40, capacity_follower: 40, sort_order: 7 },
];

const CONFIG: PricingConfig = {
  earlyBirdWorkshopBundles: { '2': 1250, '3': 1800, '4': 2300, '5': 2750 },
  regularWorkshopBundles: { '2': 1450, '3': 2100, '4': 2650, '5': 3150 },
  earlyBirdFullPassPrice: 3250,
  regularFullPassPrice: 3650,
};

describe('calculateOrderPricing', () => {
  test('早鳥期間選 3 堂工作坊＋週日舞會應套用組合價 NT$ 2,150 並顯示升級全套差額', () => {
    const res = calculateOrderPricing({
      tickets: DEMO_TICKETS,
      selectedTicketIds: ['w1', 'w2', 'w3', 'p1'],
      earlyBirdUntil: '2027-01-10T23:59:59+08:00',
      pricingConfig: CONFIG,
      now: new Date('2026-12-21T12:00:00+08:00'),
    });

    expect(res.isEarlyBird).toBe(true);
    expect(res.isFullPass).toBe(false);
    expect(res.workshopSubtotal).toBe(1800);
    expect(res.partySubtotal).toBe(350);
    expect(res.totalAmount).toBe(2150);
    expect(res.savedAmount).toBe(200);
    expect(res.upsell?.additionalAmount).toBe(1100);
    expect(res.upsell?.missingTickets.map((t) => t.id)).toEqual(['w4', 'w5', 'w6']);
  });

  test('超過早鳥期限應自動切換為原價與原價組合', () => {
    const res = calculateOrderPricing({
      tickets: DEMO_TICKETS,
      selectedTicketIds: ['w1', 'w2', 'w3', 'p1'],
      earlyBirdUntil: '2026-12-01T23:59:59+08:00',
      pricingConfig: CONFIG,
      now: new Date('2026-12-21T12:00:00+08:00'),
    });

    expect(res.isEarlyBird).toBe(false);
    expect(res.workshopSubtotal).toBe(2100);
    expect(res.partySubtotal).toBe(400);
    expect(res.totalAmount).toBe(2500);
  });

  test('全選應套用全套價格且不顯示升級提示', () => {
    const res = calculateOrderPricing({
      tickets: DEMO_TICKETS,
      selectedTicketIds: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'p1'],
      earlyBirdUntil: '2027-01-10T23:59:59+08:00',
      pricingConfig: CONFIG,
      now: new Date('2026-12-21T12:00:00+08:00'),
    });

    expect(res.isFullPass).toBe(true);
    expect(res.totalAmount).toBe(3250);
    expect(res.upsell).toBeNull();
  });

  test('重複傳入相同票種 ID 不應重複計價', () => {
    const res = calculateOrderPricing({
      tickets: DEMO_TICKETS,
      selectedTicketIds: ['w1', 'w1', 'p1'],
      earlyBirdUntil: '2027-01-10T23:59:59+08:00',
      pricingConfig: CONFIG,
      now: new Date('2026-12-21T12:00:00+08:00'),
    });

    expect(res.selectedCount).toBe(2);
    expect(res.totalAmount).toBe(1000);
  });
});
