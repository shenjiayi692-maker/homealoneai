// Single source of truth for every effect: used by the page build (labels, credits) and by the API (prompts, models, cost).
// Prompts describe a 1990s holiday-movie LOOK only. They never name the film's characters or actors, and never ask
// the model to copy real film frames: the user's own face goes into an original scene.
// Optional 'aspect' sets a photo effect's output ratio (default 'auto' = like the upload).
// Credits: photo effects cost 2, video effects 10 (a video = one photo step + one 5 s video step).

export const PHOTO_MODEL_DEFAULT = 'fal-ai/nano-banana-2/edit';
export const VIDEO_MODEL_DEFAULT = 'fal-ai/kling-video/o3/standard/image-to-video';

const KEEP_FACE = 'Keep the person\'s face, identity, age, skin tone and hairstyle exactly the same as in the uploaded photo. Photorealistic, not a cartoon. No readable text, store signs, logos or brand names anywhere in the image.';
const LOOK_90S = 'Shot on 35mm film in 1990, warm tungsten light, soft film grain, slightly faded colours, early-90s family Christmas comedy look.';

export const EFFECTS = {
  'scream-video': {
    kind: 'video', credits: 10, label: 'Aftershave Scream Video',
    short: 'You at the bathroom mirror: aftershave slap, hands on cheeks, the scream.',
    stills: `Place the person from the photo in a small 1990 American suburban bathroom, standing at the sink facing a wall mirror, both palms pressed flat on their cheeks, eyes wide, mouth wide open mid-scream. Waist-up, front view as if the camera is the mirror. Christmas-time, a towel on the rack, a bottle of aftershave on the counter. ${LOOK_90S} ${KEEP_FACE}`,
    motion: 'The person pats aftershave onto both cheeks, freezes for a beat, then slaps their palms onto their cheeks and screams with eyes wide and mouth open, holding the pose. The camera stays still like a bathroom mirror. Comedic, 1990 film look, film grain.',
    audio: true, duration: '5',
  },
  'scream-photo': {
    kind: 'photo', credits: 2, label: 'Scream Photo',
    short: 'The hands-on-cheeks scream as a 1990 movie still.',
    stills: `Turn this into a still frame from a 1990 family Christmas comedy: the person from the photo at a bathroom mirror, both palms pressed flat on their cheeks, eyes wide, mouth wide open in a scream. Waist-up, front view. ${LOOK_90S} ${KEEP_FACE}`,
  },
  'christmas-still': {
    kind: 'photo', credits: 2, label: '90s Christmas Movie Still',
    short: 'You in a cozy 1990 Chicago-suburb house at Christmas, movie-poster mood.',
    stills: `Turn this into a still from a 1990 family Christmas comedy: the person from the photo in the grand front hall of a big red-brick suburban house at night, a tall decorated Christmas tree with big coloured bulbs, garlands on the staircase banister, presents on the floor. The person looks into the camera with a mischievous grin, hands on hips. ${LOOK_90S} ${KEEP_FACE}`,
  },
  'family-portrait': {
    kind: 'photo', credits: 2, label: '90s Christmas Family Portrait',
    short: 'You (and everyone in your photo) in matching sweaters at a 1990 portrait studio.',
    aspect: '4:5',
    stills: `Turn this into a 1990 department-store photo-studio Christmas portrait. Use exactly the people who are in the uploaded photo and no one else: if there is one person, they pose alone; if there are several, keep all of them. Never add extra people and never invent new faces. Pose them close together, heads slightly tilted toward each other, with stiff, slightly cheesy posed smiles, in front of a mottled blue-grey studio backdrop (or a fake brick fireplace set with stockings and a garland), a small decorated Christmas tree and a few wrapped presents at the side. Everyone wears matching chunky knit holiday sweaters with a simple snowflake and reindeer pattern. Soft frontal studio flash with a faint shadow on the backdrop, gentle soft-focus glow, waist-up framing, looks like a glossy 1990 portrait print. Keep each person's face, identity, age, skin tone and hairstyle exactly as in the uploaded photo. ${LOOK_90S} ${KEEP_FACE}`,
  },
  'movie-poster': {
    kind: 'photo', credits: 2, label: 'Retro Christmas Movie Poster',
    short: 'You as the star of an original early-90s Christmas comedy poster. Text-free, add your own title.',
    aspect: '2:3',
    stills: `Turn this into the artwork of an original early-90s family Christmas comedy movie poster with the person from the photo as the only star. Vertical one-sheet composition: the person large in the foreground, waist-up, arms crossed or one eyebrow raised, with a big comedic expression of mock outrage, lit dramatically by warm light from below; behind and below them a big two-storey suburban house at night in deep snow, every window glowing, coloured Christmas lights along the roof, a dark-blue starry sky, light snowfall, a soft spotlight glow around the person. Glossy painted-photo look of a 1990 cinema poster, rich saturated colours, airbrushed highlights. Leave plain empty sky at the top and plain snow at the bottom. Absolutely no title, credits, tagline, words, letters, numbers or logos anywhere. No other people. ${LOOK_90S} ${KEEP_FACE}`,
  },
  'trap-photo': {
    kind: 'photo', credits: 2, label: 'Booby-Trap Defender',
    short: 'Defending the house: paint cans, toy cars on the stairs, a battle plan.',
    stills: `Turn this into a still from a 1990 family Christmas comedy: the person from the photo kneeling on a carpeted staircase at night, laying out toy cars and marbles on the steps, a hand-drawn battle plan pinned to the wall, paint cans on ropes hanging over the stairwell, Christmas lights in the window. Determined, comedic expression. ${LOOK_90S} ${KEEP_FACE}`,
  },
  'trap-video': {
    kind: 'video', credits: 10, label: 'Booby-Trap Video',
    short: 'A 5-second clip of you rigging the house on Christmas Eve.',
    stills: `Place the person from the photo in the front hall of a 1990 suburban house on Christmas Eve, crouched at the top of a carpeted staircase holding a paint can on a rope, toy cars on the steps below, Christmas lights in the window. ${LOOK_90S} ${KEEP_FACE}`,
    motion: 'The person lets the paint can on the rope swing down the stairwell, then looks into the camera and grins mischievously. Slow push-in. Comedic, 1990 film look, film grain.',
    audio: true, duration: '5',
  },
  'nyc-video': {
    kind: 'video', credits: 10, label: '1992 New York Christmas Video',
    short: 'You on a snowy 1992 Manhattan street at Christmas, lost and loving it.',
    stills: `Place the person from the photo on a snowy Manhattan sidewalk at Christmas in 1992: yellow cabs, a huge lit Christmas tree and twinkling shop windows behind, light snowfall, the person in a winter coat and scarf holding a camcorder bag. ${LOOK_90S} ${KEEP_FACE}`,
    motion: 'The person spins around taking in the city, then grins into the camera as snow falls and cabs pass behind. Gentle handheld camera. 1992 Christmas film look, film grain.',
    audio: true, duration: '5',
  },
};

// Admin-only: a fictional person (text to image) to make the public sample results with, so no real face is published.
export const PORTRAIT = {
  kind: 'photo', credits: 2, label: 'Fictional portrait', admin: true, t2i: true,
  stills: 'Photorealistic waist-up smartphone selfie of a fictional, non-existent person: an American man around 30 with short brown hair and a friendly face, looking straight at the camera, plain light-coloured wall behind him, soft natural window light, sharp focus on the face, no text.',
};
export const PORTRAIT_MODEL_DEFAULT = 'fal-ai/nano-banana-2';
export const isAdmin = (env, user) => Boolean(user && String(env.ADMIN_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean).includes(user.email));
export const effectById = (id) => (id === 'portrait' ? PORTRAIT : EFFECTS[id]);

// once: true = one-time payment (Creem one-time product), no subscription and nothing to cancel.
export const PLANS = {
  starter: { label: 'Starter', price: '$9.90', credits: 100, envProduct: 'CREEM_PRODUCT_STARTER' },
  pro: { label: 'Pro', price: '$19.90', credits: 220, envProduct: 'CREEM_PRODUCT_PRO' },
  pack: { label: 'Holiday pack', price: '$4.99', credits: 30, envProduct: 'CREEM_PRODUCT_PACK', once: true },
};
export const SUBSCRIPTIONS = Object.keys(PLANS).filter((k) => !PLANS[k].once);

// How many of each effect a plan's credits buy (for the pricing table).
export const perPlan = (plan, kind) => Math.floor(PLANS[plan].credits / (kind === 'video' ? 10 : 2));
