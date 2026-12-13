import { ensureSchema, json } from '../../../src/store.js';
import { verifyToken, bearer } from '../../../src/auth.js';

export async function onRequestGet({ request, env }) {
  if (!(await verifyToken(env, bearer(request)))) {
    return json({ error: '未授权。' }, 401);
  }
  try {
    await ensureSchema(env);
    const url = new URL(request.url);
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '200', 10) || 200, 1), 1000);
    const offset = Math.max(parseInt(url.searchParams.get('offset') || '0', 10) || 0, 0);
    const [rows, countRow] = await Promise.all([
      env.DB.prepare('SELECT id, ip, content, created_at FROM messages ORDER BY id DESC LIMIT ? OFFSET ?').bind(limit, offset).all(),
      env.DB.prepare('SELECT COUNT(*) AS total FROM messages').first()
    ]);
    return json({ ok: true, total: countRow ? countRow.total : 0, messages: rows.results || [] });
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 500);
  }
}
