import fs from 'node:fs';
import path from 'node:path';

const maximumBytes = 2 * 1024 * 1024;

export function privateDraftPreview(project, read = false) {
  if (project.status !== 'draft' || !project.site || !/^prj_[\w-]{12}$/.test(project.id)) return null;
  const file = path.resolve('data', 'private-draft-previews', project.id + '.html');
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    const info = fs.fstatSync(fd);
    if (!info.isFile() || !info.size || info.size > maximumBytes) return null;
    return read ? fs.readFileSync(fd) : true;
  } catch (error) {
    if (!['ENOENT', 'ELOOP', 'ENOTDIR'].includes(error.code)) throw error;
    return null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

export function sendPrivateDraftPreview(project, res) {
  const html = privateDraftPreview(project, true);
  if (!html) return res.sendStatus(404);
  res.set({
    'Cache-Control': 'private, no-store',
    'Content-Security-Policy': "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'; sandbox allow-scripts allow-forms",
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  return res.type('html').send(html);
}
