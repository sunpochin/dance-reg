import { getAdminPasscode, jsonResponse, type Env } from '../../lib/env';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: { passcode?: string };
  try {
    body = (await request.json()) as { passcode?: string };
  } catch {
    return jsonResponse({ error: '請求格式錯誤' }, 400);
  }

  const passcode = (body.passcode || '').trim();
  if (!passcode || passcode !== getAdminPasscode(env)) {
    return jsonResponse({ error: '管理者通行碼錯誤' }, 401);
  }

  return jsonResponse({ ok: true });
};
