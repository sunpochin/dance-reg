-- 示範活動資料：Salsa 週末工作坊＋週日舞會（可直接用於本地測試與展示）
INSERT OR IGNORE INTO events (
  id,
  slug,
  title,
  subtitle,
  venue,
  bank_info,
  early_bird_until,
  pricing_config_json,
  is_active
) VALUES (
  'evt_ritmo_2026_spring',
  'ritmo-spring-weekend',
  'Dance otherwise we are lost 課程報名',
  '6 堂主題工作坊 + 週日夜晚 Social Party，早鳥與組合套票優惠同步計算',
  '捷運地下街',
  '銀行代碼：822（中國信託）\n帳號：1234-5678-9012\n戶名：Dance otherwise we are lost\n（亦可於現場/LINE Pay 轉帳後回填末五碼）',
  '2027-01-10T23:59:59+08:00',
  '{"earlyBirdWorkshopBundles":{"2":1250,"3":1800,"4":2300,"5":2750},"regularWorkshopBundles":{"2":1450,"3":2100,"4":2650,"5":3150},"earlyBirdFullPassPrice":3250,"regularFullPassPrice":3650}',
  1
);

-- 工作坊與舞會票種
INSERT OR IGNORE INTO ticket_types (id, event_id, name, category, schedule_label, early_bird_price, regular_price, capacity_leader, capacity_follower, sort_order) VALUES
  ('tkt_body_movement', 'evt_ritmo_2026_spring', '身體律動', 'workshop', '1/16 (六) 16:30–17:30', 650, 750, 15, 15, 1),
  ('tkt_spin_tech', 'evt_ritmo_2026_spring', '轉圈技巧', 'workshop', '1/16 (六) 17:40–18:40', 650, 750, 15, 15, 2),
  ('tkt_partnerwork', 'evt_ritmo_2026_spring', '雙人組合', 'workshop', '1/16 (六) 18:50–19:50', 700, 800, 12, 12, 3),
  ('tkt_musicality', 'evt_ritmo_2026_spring', '音樂性', 'workshop', '1/17 (日) 13:00–14:00', 650, 750, 15, 15, 4),
  ('tkt_shines', 'evt_ritmo_2026_spring', '個人舞步', 'workshop', '1/17 (日) 14:10–15:10', 650, 750, 15, 15, 5),
  ('tkt_lead_follow', 'evt_ritmo_2026_spring', '帶領與跟隨', 'workshop', '1/17 (日) 15:20–16:20', 700, 800, 12, 12, 6),
  ('tkt_sunday_party', 'evt_ritmo_2026_spring', '週日舞會', 'party', '1/17 (日) 20:00–23:30', 350, 400, 40, 40, 7);

-- 示範訂單（方便一打開後台與簽到頁就有資料可操作）
INSERT OR IGNORE INTO orders (
  id, event_id, order_token, order_code, name, email, phone, role, locale,
  total_amount, pricing_snapshot_json, status, payment_last5, payment_reported_at, confirmed_at
) VALUES
  (
    'ord_demo_01', 'evt_ritmo_2026_spring', 'demo-token-lin-yujie-24680', 'RT-246801',
    '林雨潔', 'yu.lin@example.com', '0912344321', 'follower', 'zh-TW',
    2150, '{"isEarlyBird":true,"isFullPass":false,"workshopCount":3,"workshopSubtotal":1800,"partySubtotal":350,"totalAmount":2150}',
    'confirmed', '24680', '2026-12-14T09:12:00Z', '2026-12-14T10:00:00Z'
  ),
  (
    'ord_demo_02', 'evt_ritmo_2026_spring', 'demo-token-david-13579', 'RT-135792',
    '張大衛', 'david.chang@example.com', '0922335579', 'leader', 'zh-TW',
    1800, '{"isEarlyBird":true,"isFullPass":false,"workshopCount":3,"workshopSubtotal":1800,"partySubtotal":0,"totalAmount":1800}',
    'pending_verification', '13579', '2026-12-14T09:40:00Z', NULL
  ),
  (
    'ord_demo_03', 'evt_ritmo_2026_spring', 'demo-token-anan-00000', 'RT-889903',
    '李安安', 'anan.lee@example.com', '0933889900', 'follower', 'zh-TW',
    3250, '{"isEarlyBird":true,"isFullPass":true,"workshopCount":6,"workshopSubtotal":2900,"partySubtotal":350,"totalAmount":3250}',
    'pending_payment', NULL, NULL, NULL
  );

INSERT OR IGNORE INTO order_items (id, order_id, ticket_type_id, unit_price, checked_in_at) VALUES
  ('oi_demo_01_1', 'ord_demo_01', 'tkt_body_movement', 600, '2026-12-14 18:08'),
  ('oi_demo_01_2', 'ord_demo_01', 'tkt_spin_tech', 600, NULL),
  ('oi_demo_01_3', 'ord_demo_01', 'tkt_partnerwork', 600, NULL),
  ('oi_demo_01_4', 'ord_demo_01', 'tkt_sunday_party', 350, NULL),
  ('oi_demo_02_1', 'ord_demo_02', 'tkt_body_movement', 600, NULL),
  ('oi_demo_02_2', 'ord_demo_02', 'tkt_spin_tech', 600, NULL),
  ('oi_demo_02_3', 'ord_demo_02', 'tkt_partnerwork', 600, NULL),
  ('oi_demo_03_1', 'ord_demo_03', 'tkt_body_movement', 484, NULL),
  ('oi_demo_03_2', 'ord_demo_03', 'tkt_spin_tech', 484, NULL),
  ('oi_demo_03_3', 'ord_demo_03', 'tkt_partnerwork', 483, NULL),
  ('oi_demo_03_4', 'ord_demo_03', 'tkt_musicality', 483, NULL),
  ('oi_demo_03_5', 'ord_demo_03', 'tkt_shines', 483, NULL),
  ('oi_demo_03_6', 'ord_demo_03', 'tkt_lead_follow', 483, NULL),
  ('oi_demo_03_7', 'ord_demo_03', 'tkt_sunday_party', 350, NULL);
