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
