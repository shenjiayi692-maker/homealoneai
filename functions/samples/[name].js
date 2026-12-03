// GET /samples/<effect> — public sample image/video for an effect, stored in KV by /api/admin/keep.
import { EFFECTS } from '../../lib/effects.js';

export async function onRequestGet({ params, env }) {
  const name = String(params.name || '');
  if (!EFFECTS[name] || !env.SAMPLES) return new Response('Not found', { status: 404 });
  const { value, metadata } = await env.SAMPLES.getWithMetadata('sample:' + name, { type: 'arrayBuffer' });
  if (!value) return new Response('Not found', { status: 404 });
  return new Response(value, { headers: { 'content-type': (metadata && metadata.type) || 'application/octet-stream', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
