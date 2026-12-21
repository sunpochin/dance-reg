-- 活動主表：支援早鳥截止時間與 JSON 組合計價設定
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  venue TEXT NOT NULL DEFAULT '',
  bank_info TEXT NOT NULL,
  early_bird_until TEXT,
  pricing_config_json TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 票種表：區分工作坊 (workshop) 與舞會 (party)，並分開控管 Leader / Follower 名額
CREATE TABLE IF NOT EXISTS ticket_types (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('workshop', 'party')),
  schedule_label TEXT NOT NULL,
  early_bird_price INTEGER NOT NULL,
  regular_price INTEGER NOT NULL,
  capacity_leader INTEGER NOT NULL DEFAULT 20,
  capacity_follower INTEGER NOT NULL DEFAULT 20,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 訂單主表：使用隨機 order_token 供學生免登入查詢與補填末五碼，避免流水號被枚舉
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  order_token TEXT UNIQUE NOT NULL,
  order_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('leader', 'follower')),
  locale TEXT NOT NULL DEFAULT 'zh-TW' CHECK (locale IN ('zh-TW', 'en')),
  total_amount INTEGER NOT NULL,
  pricing_snapshot_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (
    status IN ('pending_payment', 'pending_verification', 'confirmed', 'refund_pending', 'cancelled')
  ),
  payment_last5 TEXT,
  payment_note TEXT,
  payment_reported_at TEXT,
  confirmed_at TEXT,
  email_sent_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 訂單明細表：每張票獨立記錄 checked_in_at，支援現場分堂簽到
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  ticket_type_id TEXT NOT NULL REFERENCES ticket_types(id) ON DELETE RESTRICT,
  unit_price INTEGER NOT NULL,
  checked_in_at TEXT,
  UNIQUE(order_id, ticket_type_id)
);

CREATE INDEX IF NOT EXISTS idx_ticket_types_event ON ticket_types(event_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_orders_event_status ON orders(event_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_token ON orders(order_token);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_ticket ON order_items(ticket_type_id);
