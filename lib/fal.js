// fal.ai queue API (https://queue.fal.run). We keep the status/response URLs fal returns, so subpath models work too.
import { EFFECTS, PHOTO_MODEL_DEFAULT, VIDEO_MODEL_DEFAULT, PORTRAIT, PORTRAIT_MODEL_DEFAULT } from './effects.js';

const auth = (env) => ({ authorization: 'Key ' + env.FAL_KEY, 'content-type': 'application/json' });

export async function submit(env, model, input) {
  const r = await fetch('https://queue.fal.run/' + model, { method: 'POST', headers: auth(env), body: JSON.stringify(input) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.status_url || !j.response_url) throw new Error('fal submit ' + r.status + ': ' + JSON.stringify(j).slice(0, 300));
  return { status_url: j.status_url, response_url: j.response_url };
}

// → 'running' | 'completed'
export async function status(env, statusUrl) {
  const r = await fetch(statusUrl, { headers: auth(env) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('fal status ' + r.status);
  return j.status === 'COMPLETED' ? 'completed' : 'running';
}

// → { url } or { error }
export async function result(env, responseUrl) {
  const r = await fetch(responseUrl, { headers: auth(env) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { error: (j.detail && JSON.stringify(j.detail).slice(0, 300)) || 'model error ' + r.status };
  const url = (j.images && j.images[0] && j.images[0].url) || (j.image && j.image.url) || (j.video && j.video.url);
  return url ? { url } : { error: 'no output (the safety filter may have blocked it)' };
}

export function photoInput(effectId, imageUrl, prompt) {
  if (effectId === 'portrait') return { prompt: prompt || PORTRAIT.stills, num_images: 1, aspect_ratio: '3:4', output_format: 'png' };
  const e = EFFECTS[effectId];
  return { prompt: e.stills, image_urls: [imageUrl], num_images: 1, aspect_ratio: e.kind === 'video' ? '9:16' : e.aspect || 'auto', output_format: 'png' };
}
export function videoInput(effectId, frameUrl) {
  const e = EFFECTS[effectId];
  return { image_url: frameUrl, prompt: e.motion, duration: e.duration || '5', generate_audio: Boolean(e.audio) };
}
export const photoModel = (env, effectId) => (effectId === 'portrait' ? env.FAL_PORTRAIT_MODEL || PORTRAIT_MODEL_DEFAULT : env.FAL_PHOTO_MODEL || PHOTO_MODEL_DEFAULT);
export const videoModel = (env) => env.FAL_VIDEO_MODEL || VIDEO_MODEL_DEFAULT;
