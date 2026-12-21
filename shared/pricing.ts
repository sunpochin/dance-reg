// 前後端共用的計價引擎：確保前端顯示的金額與後端寫入資料庫的金額 100% 一致

export type TicketCategory = 'workshop' | 'party';

export interface TicketTypeDTO {
  id: string;
  event_id: string;
  name: string;
  category: TicketCategory;
  schedule_label: string;
  early_bird_price: number;
  regular_price: number;
  capacity_leader: number;
  capacity_follower: number;
  remaining_leader?: number;
  remaining_follower?: number;
  sort_order: number;
}

export interface PricingConfig {
  // 依工作坊堂數對應組合總價，例如 { "2": 1250, "3": 1800 }
  earlyBirdWorkshopBundles: Record<string, number>;
  regularWorkshopBundles: Record<string, number>;
  earlyBirdFullPassPrice: number;
  regularFullPassPrice: number;
}

export interface PricingInput {
  tickets: TicketTypeDTO[];
  selectedTicketIds: string[];
  earlyBirdUntil: string | null;
  pricingConfig: PricingConfig;
  now?: Date;
}

export interface FullPassUpsell {
  additionalAmount: number;
  missingTickets: TicketTypeDTO[];
  fullPassPrice: number;
}

export interface PricingResult {
  isEarlyBird: boolean;
  isFullPass: boolean;
  selectedCount: number;
  workshopCount: number;
  partyCount: number;
  workshopSubtotal: number;
  partySubtotal: number;
  originalSubtotal: number;
  totalAmount: number;
  savedAmount: number;
  upsell: FullPassUpsell | null;
}

export function isEarlyBirdActive(earlyBirdUntil: string | null, now: Date = new Date()): boolean {
  if (!earlyBirdUntil) return false;
  const deadline = new Date(earlyBirdUntil);
  if (Number.isNaN(deadline.getTime())) return false;
  return now.getTime() <= deadline.getTime();
}

export function getTicketUnitPrice(ticket: TicketTypeDTO, earlyBird: boolean): number {
  return earlyBird ? ticket.early_bird_price : ticket.regular_price;
}

export function calculateOrderPricing(input: PricingInput): PricingResult {
  const { tickets, selectedTicketIds, earlyBirdUntil, pricingConfig, now = new Date() } = input;
  const earlyBird = isEarlyBirdActive(earlyBirdUntil, now);

  // 使用 Set 去重，防止重複傳入相同票種 ID 造成計價異常
  const selectedSet = new Set(selectedTicketIds);
  const selectedTickets = tickets.filter((t) => selectedSet.has(t.id));
  const selectedWorkshops = selectedTickets.filter((t) => t.category === 'workshop');
  const selectedParties = selectedTickets.filter((t) => t.category === 'party');

  const originalSubtotal = selectedTickets.reduce(
    (sum, t) => sum + getTicketUnitPrice(t, earlyBird),
    0
  );

  // 判斷是否全選活動所有票種（全套）
  const isFullPass = tickets.length > 0 && selectedTickets.length === tickets.length;
  const fullPassPrice = earlyBird
    ? pricingConfig.earlyBirdFullPassPrice
    : pricingConfig.regularFullPassPrice;

  const partySubtotal = selectedParties.reduce(
    (sum, t) => sum + getTicketUnitPrice(t, earlyBird),
    0
  );

  let workshopSubtotal = selectedWorkshops.reduce(
    (sum, t) => sum + getTicketUnitPrice(t, earlyBird),
    0
  );

  const bundleTable = earlyBird
    ? pricingConfig.earlyBirdWorkshopBundles
    : pricingConfig.regularWorkshopBundles;

  const bundleOverride = bundleTable[String(selectedWorkshops.length)];
  if (typeof bundleOverride === 'number' && bundleOverride < workshopSubtotal) {
    workshopSubtotal = bundleOverride;
  }

  let totalAmount = workshopSubtotal + partySubtotal;

  // 若已選滿全套且全套價更優惠，套用全套價格
  if (isFullPass && fullPassPrice > 0 && fullPassPrice <= totalAmount) {
    totalAmount = fullPassPrice;
    workshopSubtotal = Math.max(0, fullPassPrice - partySubtotal);
  }

  const savedAmount = Math.max(0, originalSubtotal - totalAmount);

  // 計算「再加多少升級全套」提示（僅在未全選且全套比較划算或有缺票種時顯示）
  let upsell: FullPassUpsell | null = null;
  if (!isFullPass && tickets.length > 0 && selectedTickets.length > 0 && fullPassPrice > totalAmount) {
    const missingTickets = tickets.filter((t) => !selectedSet.has(t.id));
    upsell = {
      additionalAmount: fullPassPrice - totalAmount,
      missingTickets,
      fullPassPrice,
    };
  }

  return {
    isEarlyBird: earlyBird,
    isFullPass,
    selectedCount: selectedTickets.length,
    workshopCount: selectedWorkshops.length,
    partyCount: selectedParties.length,
    workshopSubtotal,
    partySubtotal,
    originalSubtotal,
    totalAmount,
    savedAmount,
    upsell,
  };
}
