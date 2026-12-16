const imageAsset = /^\/api\/fal\/assets\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/;
const sceneAsset = /^\/api\/fal\/assets\/[0-9a-f-]{36}\.glb$/;
const videoAsset = /^\/api\/fal\/assets\/[0-9a-f-]{36}\.(mp4|webm)$/;

export function heroPhoto(value) {
  if (typeof value !== 'string') return '';
  if (['/templates/open-road/open-road.webp','/templates/open-road/north-cabin.webp',
    '/showcase/farline-launch-hero.webp','/showcase/tonys-treatment-room.webp'].includes(value)) return value;
  if (imageAsset.test(value) || /^data:image\/(jpeg|png|webp|gif|avif);base64,[a-z0-9+/]+=*$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Missing or invalid business photo. */ }
  return '';
}

export function heroVideo(value) {
  if (typeof value !== 'string') return '';
  return videoAsset.test(value) || /^data:video\/(mp4|webm);base64,[a-z0-9+/]+=*$/i.test(value) ? value : '';
}

export function heroScene(value) {
  if (typeof value !== 'string') return '';
  return sceneAsset.test(value) || /^data:model\/gltf-binary;base64,[a-z0-9+/]+=*$/i.test(value) ? value : '';
}

export function playHeroVideo(video) {
  if (video && !matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {});
}

export const heroVideoScript = `document.querySelectorAll('[data-hero-background]').forEach(${playHeroVideo.toString()});`;
