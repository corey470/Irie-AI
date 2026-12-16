import {checkStorage} from './protectedData.js';

const [mode, action, ...extra] = process.argv.slice(2);
if (!['verify','migrate','rotate'].includes(mode) || (action && action !== '--apply') || extra.length) {
  throw Error('Expected verify, migrate or rotate, optionally followed by --apply.');
}
console.log(checkStorage({legacy:mode==='migrate', rotate:mode==='rotate', apply:action==='--apply'}));
