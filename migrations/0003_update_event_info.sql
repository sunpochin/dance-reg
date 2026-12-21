-- 更新已上線活動名稱與地點為 Dance otherwise we are lost 課程報名 / 捷運地下街
UPDATE events
SET
  title = 'Dance otherwise we are lost 課程報名',
  venue = '捷運地下街',
  bank_info = '銀行代碼：822（中國信託）' || char(10) || '帳號：1234-5678-9012' || char(10) || '戶名：Dance otherwise we are lost' || char(10) || '（亦可於現場/LINE Pay 轉帳後回填末五碼）'
WHERE id = 'evt_ritmo_2026_spring';
