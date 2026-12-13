import { ensureSchema, getAllowSubmit, setAllowSubmit, json } from '../../../src/store.js';
import { verifyToken, bearer } from '../../../src/auth.js';

export async function onRequestGet({ request, env }) {
  if (!(await verifyToken(env, bearer(request)))) {
    return json({ error: '未授权。' }, 401);
  }
  try {
    await ensureSchema(env);
    return json({ ok: true, allow_submit: await getAllowSubmit(env) });
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await verifyToken(env, bearer(request)))) {
    return json({ error: '未授权。' }, 401);
  }
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: '无效的请求。' }, 400);
  }
  if (typeof body.allow_submit !== 'boolean') {
    return json({ error: '参数错误。' }, 400);
  }
  try {
    await setAllowSubmit(env, body.allow_submit);
    return json({ ok: true, allow_submit: body.allow_submit });
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 500);
  }
}
