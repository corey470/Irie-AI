// Operator only. Run inside the application container. No user records leave the process.
import {existsSync} from 'node:fs';
import {previewCounts} from './freePreview.js';
const date=process.argv[2];
const since=Date.parse(date+'T00:00:00Z');
if (!Number.isFinite(since) || new Date(since).toISOString().slice(0,10)!==date)
  throw Error('Supply the first signup date in UTC, YYYY-MM-DD');
if (!existsSync('data/db.json')) throw Error('Run inside the app with its mounted data directory');
const {db_}=await import('./store.js');
console.log(JSON.stringify({since:date,...previewCounts(db_(),since)},null,2));
