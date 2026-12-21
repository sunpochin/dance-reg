// Cloudflare Pages Functions 共用環境型別與安全驗證工具

export interface Env {
  DB: D1Database;
  ADMIN_PASSCODE?: string;
  EMAIL_WEBHOOK_URL?: string;
  EMAIL_WEBHOOK_SECRET?: string;
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

// 使用固定時間比對驗證管理者通行碼，避免時序攻擊並防止未設定環境變數時意外暴露預設密碼
function timingSafeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

export function getAdminPasscode(env: Env): string {
  // 本地開發若未建立 .dev.vars 則回退為示範密碼；正式環境請務必於 Cloudflare 設定 ADMIN_PASSCODE
  return env.ADMIN_PASSCODE && env.ADMIN_PASSCODE.trim().length > 0
    ? env.ADMIN_PASSCODE.trim()
    : 'salsa2026';
}

export function isAuthorizedAdmin(request: Request, env: Env): boolean {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice('Bearer '.length).trim();
  if (!token) return false;
  return timingSafeEqual(token, getAdminPasscode(env));
}

export function generateSecretToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateOrderCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return `RT-${suffix}`;
}

export function formatTaipeiTimestamp(date: Date = new Date()): string {
  // 轉為台北時間 (UTC+8) 精簡格式，供現場簽到按鈕顯示（如 12/21 14:45）
  const utc8 = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const month = utc8.getUTCMonth() + 1;
  const day = utc8.getUTCDate();
  const hh = String(utc8.getUTCHours()).padStart(2, '0');
  const mm = String(utc8.getUTCMinutes()).padStart(2, '0');
  return `${month}/${day} ${hh}:${mm}`;
}
