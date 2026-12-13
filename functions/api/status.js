import { ensureSchema, getAllowSubmit, json } from '../../src/store.js';

export async function onRequestGet({ env }) {
  try {
    await ensureSchema(env);
    const allowed = await getAllowSubmit(env);
    return json({ allow_submit: allowed });
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 500);
  }
}
