// GET /api/samples → { effectId: 'photo' | 'video', ... } for effects that have a public sample.
import { json } from '../../lib/util.js';

export async function onRequestGet({ env }) {
  if (!env.SAMPLES) return json({});
  const out = {};
  const list = await env.SAMPLES.list({ prefix: 'sample:' });
  for (const k of list.keys) out[k.name.slice(7)] = (k.metadata && k.metadata.kind) || 'photo';
  return json(out, 200, { 'cache-control': 'public, max-age=300' });
}
