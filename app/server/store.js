import {readProtected, writeProtected} from './protectedData.js';
import {activePlan, accrue, publishedWithinLimit} from './entitlements.js';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const empty = { users: [], sessions: [], projects: [], events: [], userTemplates: [], operatorBusinesses: [] };

function load() {
  return { ...structuredClone(empty), ...readProtected(DB_PATH, {}) };
}

let db = load();
let flushTimer = null;
let beforeSnapshot;
export function observeDraftSaves(listener) { beforeSnapshot=listener; }

export function persistNow() {
  clearTimeout(flushTimer);
  flushTimer = null;
  // The audio job and the changes it describes are durable in one snapshot.
  beforeSnapshot?.();
  writeProtected(DB_PATH, db);
}

export function persist() {
  if (!flushTimer) flushTimer=setTimeout(persistNow,30);
}

export const db_ = () => db;

export const id = (prefix) => `${prefix}_${crypto.randomBytes(9).toString('base64url')}`;

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored = '') {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
}

export function createUser({ email, password, name }) {
  const user = {
    id: id('usr'),
    email: String(email).toLowerCase().trim(),
    name: name || String(email).split('@')[0],
    password: hashPassword(password),
    plan: 'free',
    credits: 50,
    favoriteModels: [],
    onboarding: true,
    theme: 'light',
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  persist();
  return user;
}

export function findUserByEmail(email) {
  return db.users.find((u) => u.email === String(email).toLowerCase().trim()) || null;
}

export function findUser(id_) {
  return db.users.find((u) => u.id === id_) || null;
}

export const sessionLifetime = 30 * 24 * 60 * 60 * 1000;

export function createSession(userId) {
  db.sessions = db.sessions.filter(s => s.createdAt > Date.now() - sessionLifetime);
  const token = crypto.randomBytes(32).toString('base64url');
  db.sessions.push({ token, userId, createdAt: Date.now() });
  persist();
  return token;
}

export function sessionUser(token) {
  if (!token) return null;
  const s = db.sessions.find((x) => x.token === token);
  if (!s || !(s.createdAt > Date.now() - sessionLifetime)) return null;
  const user=findUser(s.userId);
  return user?.access?.suspended?null:user;
}

export function destroySession(token) {
  db.sessions = db.sessions.filter((s) => s.token !== token);
  persist();
}

/* ---------------------------------------------------------------- */
/* User templates                                                    */
/* ---------------------------------------------------------------- */

export function templatesFor(userId) {
  return (db.userTemplates || []).filter((t) => t.userId === userId);
}

export function templateById(userId, id) {
  return templatesFor(userId).find((t) => t.id === id) || null;
}

export function saveUserTemplate(userId, template) {
  db.userTemplates = db.userTemplates || [];
  const existing = db.userTemplates.find((t) => t.id === template.id && t.userId === userId);
  if (existing) {
    Object.assign(existing, template, { updatedAt: new Date().toISOString() });
    persist();
    return existing;
  }
  db.userTemplates.push({ ...template, userId, createdAt: new Date().toISOString() });
  persist();
  return db.userTemplates[db.userTemplates.length - 1];
}

export function deleteUserTemplate(userId, id) {
  const before = (db.userTemplates || []).length;
  db.userTemplates = (db.userTemplates || []).filter((t) => !(t.id === id && t.userId === userId));
  persist();
  return db.userTemplates.length < before;
}

export function addEvent(userId, kind, detail = {}) {
  db.events.push({ id: id('evt'), userId, kind, detail, at: new Date().toISOString() });
  persist();
}

export function publicUser(u) {
  if (!u) return null;
  accrue(u,addEvent);
  const {access,password,billing,aiBudget,included,purchases,returnedToProjects,workspaceActivity,resetToken,resetHash,resetExpires,...rest} = u;
  return {...rest,plan:activePlan(u)};
}

export function spendCredits(user, amount, reason, category, operationId) {
  if (user.access?.suspended) return false;
  if (operationId) {
    const debit=db.events.find(e=>e.userId===user.id && e.kind==='credits' && e.detail?.operationId===operationId);
    if (debit) return debit.detail.reason===reason && debit.detail.amount===-amount;
  }
  accrue(user,addEvent);
  if (user.credits < amount) return false;
  let extra=amount;
  if (user.included) {
    const included = Math.min(user.included.remaining,amount);
    user.included.remaining-=included;
    user.included.used+=included;
    extra-=included;
  }
  // Consume paid packs in order after the monthly allowance. Preserve unrelated balances on refunds.
  if (extra && user.billing?.orders) {
    for (const order of Object.values(user.billing.orders)) {
      if (!extra) break;
      if (order.plan!=='credits' || !order.remaining) continue;
      const used=Math.min(order.remaining,extra);
      order.remaining-=used;
      extra-=used;
    }
  }
  user.credits -= amount;
  addEvent(user.id, 'credits', { amount: -amount, reason, category, ...(operationId?{operationId}:{}) });
  persist();
  return true;
}

export function projectsFor(userId) {
  return db.projects.filter((p) => p.userId === userId).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export function projectById(pid) {
  return db.projects.find((p) => p.id === pid) || null;
}

export function createProject(userId, data) {
  const project = {
    id: id('prj'),
    userId,
    kind: data.kind || 'agent',
    name: data.name || 'Untitled project',
    templateId: data.templateId || null,
    industry: data.industry || null,
    business: data.business || {},
    tone: data.tone || 'warm',
    status: 'draft',
    slug: null,
    site: null,
    agent: null,
    chat: data.chat || [],
    step: data.step || 'start',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.projects.push(project);
  persist();
  return project;
}

export function siteBySlug(slug) {
  const project=db.projects.find(p=>p.slug===slug && p.status==='published');
  const user=project && findUser(project.userId);
  return user && !user.access?.suspended && publishedWithinLimit(user,db.projects).includes(project) ? project : null;
}

export function uniqueSlug(base) {
  let slug = base;
  let n = 1;
  while (db.projects.some((p) => p.slug === slug)) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
}
