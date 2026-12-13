const TABLE_SQL = [
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`
];

const SEED_SQL = `INSERT OR IGNORE INTO settings (key, value) VALUES ('allow_submit', '1')`;

let schemaReady = false;

export async function ensureSchema(env) {
  if (schemaReady) return;
  for (const sql of TABLE_SQL) {
    const r = await env.DB.prepare(sql).run();
    if (!r.success) throw new Error('create table failed: ' + sql);
  }
  await env.DB.prepare(SEED_SQL).run();
  schemaReady = true;
}

export async function getAllowSubmit(env) {
  await ensureSchema(env);
  const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind('allow_submit').first();
  return row ? String(row.value) === '1' : true;
}

export async function setAllowSubmit(env, value) {
  await ensureSchema(env);
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind('allow_submit', value ? '1' : '0').run();
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

export function clientIP(request) {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown';
}
