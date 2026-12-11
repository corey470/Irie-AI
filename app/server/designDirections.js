import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const ids = ['portfolio', 'editorial', 'service', 'studio'];
const hex = /^#[0-9a-f]{6}$/i;
const size = /^\d+(?:\.\d+)?(?:rem|vw)$/;
const tracking = /^-?0\.\d+em$/;

export function readDesignDirection(id, markdown) {
  const frontmatter = markdown.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n/);
  if (!frontmatter) throw new Error(`Missing DESIGN.md frontmatter for ${id}`);
  const { name, description, colors, typography, rounded, spacing } = parse(frontmatter[1], { maxAliasCount: 0 });
  const { fontFamily, fontWeight, letterSpacing } = typography?.display || {};
  if (typeof name !== 'string' || typeof description !== 'string' ||
      !['background', 'text', 'accent', 'surface'].every(role => hex.test(colors?.[role])) ||
      !['system', 'Georgia'].includes(fontFamily) || !Number.isInteger(fontWeight) || fontWeight < 350 || fontWeight > 800 ||
      !tracking.test(letterSpacing) || !size.test(rounded?.small) || !size.test(spacing?.section)) {
    throw new Error(`Invalid DESIGN.md tokens for ${id}`);
  }
  return {
    id, name, description, markdown,
    tokens: { paper: colors.background, ink: colors.text, accent: colors.accent, surface: colors.surface,
      fontFamily, fontWeight, letterSpacing, radius: rounded.small, sectionSpacing: spacing.section },
  };
}

export const visualDirections = ids.map(id => readDesignDirection(id,
  readFileSync(new URL(`../design-directions/${id}/DESIGN.md`, import.meta.url), 'utf8')));

export function selectVisualDirection(requested, { portfolio, venue, booking }) {
  const available = visualDirections.filter(direction =>
    (direction.id !== 'portfolio' || portfolio) && (direction.id !== 'editorial' || venue));
  return available.find(direction => direction.id === requested)
    || available.find(direction => direction.id === (portfolio ? 'portfolio' : venue ? 'editorial' : booking ? 'service' : 'studio'));
}
