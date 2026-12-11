export const GETDESIGN_CATALOG = 'https://getdesign.md/website-templates';

export const GETDESIGN_TEMPLATES = [
  { label: 'Cleaning Service', slug: 'cleaning-service-website-template' },
  { label: 'Therapy Practice', slug: 'therapy-practice-website-template' },
  { label: 'Consulting Firm', slug: 'consulting-firm-website-template' },
  { label: 'Construction Company', slug: 'construction-company-website-template' },
  { label: 'AI Agency', slug: 'ai-agency-website-template' },
].map(({ label, slug }) => ({ label, url: `${GETDESIGN_CATALOG}/${slug}` }));

export function getDesignTemplateUrl(value) {
  if (typeof value !== 'string' || value.length > 400) return '';
  try {
    const url = new URL(value.trim());
    const path = url.pathname.replace(/\/$/, '');
    if (url.origin !== 'https://getdesign.md' || url.username || url.password
      || !/^\/website-templates\/[a-z\d]+(?:-[a-z\d]+)*$/.test(path)) return '';
    return url.origin + path;
  } catch { return ''; }
}
