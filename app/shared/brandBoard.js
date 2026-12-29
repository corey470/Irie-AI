export const emptyBrandBoard = {primary:'',secondary:'',direction:''};

export function brandColor(value) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : '';
}

export function cleanBrandBoard(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Check the brand board.');
  const board = {...emptyBrandBoard};
  for (const key of ['primary','secondary']) {
    if (value[key] === undefined || value[key] === '') continue;
    if (!brandColor(value[key])) throw Error('Use a six-digit hex color, such as #A52132.');
    board[key] = brandColor(value[key]);
  }
  if (value.direction !== undefined) {
    if (typeof value.direction !== 'string' || value.direction.length > 450) throw Error('Keep the visual brief to 450 characters.');
    board.direction = value.direction.trim();
  }
  return board;
}

function legibleInk(color) {
  const channels = color.slice(1).match(/../g).map(hex => {
    const value = Number.parseInt(hex,16) / 255;
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });
  const luminance = .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
  return luminance > .179 ? '#000000' : '#ffffff';
}

export function brandBoardCss(board) {
  const primary = brandColor(board?.primary);
  const secondary = brandColor(board?.secondary);
  const page = ':is(.designed-site,.plan-site,.cine-site,body[data-template])';
  const buttons = ':is(.designed-hero .designed-cta:not(.ic-second),.plan-hero .plan-button,.cine-hero .cine-button,.intro .hero-action,.hero .btn)';
  return [
    primary && `.designed-site[data-template][data-edition][data-brand-board]{--accent:${primary}!important;--accent-ink:${legibleInk(primary)}!important}`,
    primary && `${page} ${buttons}{background:${primary}!important;color:${legibleInk(primary)}!important}`,
    primary && `.designed-site[data-template="bistro"] .designed-hero{background:${primary}!important;color:${legibleInk(primary)}!important}
.designed-site[data-template="bistro"] .designed-hero .designed-cta:not(.ic-second){background:${legibleInk(primary)}!important;color:${primary}!important}`,
    secondary && `${page} main section[id="services"]{border-inline-start:4px solid ${secondary}!important;padding-inline-start:clamp(.75rem,2vw,1.5rem)}`,
  ].filter(Boolean).join('\n');
}
