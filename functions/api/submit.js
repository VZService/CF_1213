import { ensureSchema, getAllowSubmit, json, clientIP } from '../../src/store.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureSchema(env);
    if (!(await getAllowSubmit(env))) {
      return json({ ok: false, error: '当前暂不接受留言，请稍后再来。' }, 403);
    }
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: '无效的请求。' }, 400);
    }
    const content = String(body.content || '').trim();
    if (!content) return json({ ok: false, error: '留言内容不能为空。' }, 400);
    if (content.length > 1000) return json({ ok: false, error: '留言不能超过 1000 字。' }, 400);

    const ip = clientIP(request);
    const createdAt = new Date().toISOString();
    const r = await env.DB.prepare('INSERT INTO messages (ip, content, created_at) VALUES (?, ?, ?)')
      .bind(ip, content, createdAt).run();
    if (!r.success) return json({ ok: false, error: '保存失败，请稍后重试。' }, 500);
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: String(e && e.message || e) }, 500);
  }
}
