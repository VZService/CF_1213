import { json } from '../../../src/store.js';
import { signToken } from '../../../src/auth.js';

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: '无效的请求。' }, 400);
  }
  const password = String(body.password || '');
  const expected = env.ADMIN_PASSWORD || 'pwd';
  if (password !== expected) {
    return json({ ok: false, error: '密码错误。' }, 401);
  }
  const token = await signToken(env, 86400);
  return json({ ok: true, token });
}
