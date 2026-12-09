#!/usr/bin/env node
// Generate the codegraph.
//
// Reads the real source — imports, routes, exports — and writes
// docs/CODEGRAPH.md. Run it after changing the shape of the app:
//
//   node tools/codegraph.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const app = path.join(root, 'app');

const walk = (dir, out = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      walk(full, out);
    } else if (/\.(js|jsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
};

const files = [...walk(path.join(app, 'src')), ...walk(path.join(app, 'server')), ...walk(path.join(app, 'shared'))];

const rel = (p) => path.relative(app, p);

const layers = {
  'src/pages': 'Pages',
  'src/components': 'Components',
  'src/lib': 'Client utilities',
  'src/styles': 'Styles',
  'server': 'API',
  'shared': 'Shared',
};

const layerOf = (p) => {
  const r = rel(p);
  for (const [prefix, name] of Object.entries(layers)) {
    if (r.startsWith(prefix)) return name;
  }
  return 'Other';
};

// --- imports ---------------------------------------------------------------
const importGraph = new Map();
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const imports = [];
  const pattern = /from\s+['"]([^'"]+)['"]/g;
  let m;
  while ((m = pattern.exec(source))) {
    const spec = m[1];
    let target = null;
    if (spec.startsWith('.')) {
      const base = path.resolve(path.dirname(file), spec);
      for (const candidate of [base, `${base}.js`, `${base}.jsx`, path.join(base, 'index.js')]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          target = candidate;
          break;
        }
      }
    } else if (spec.startsWith('shared/') || spec.startsWith('app/')) {
      const candidate = path.join(app, spec.replace(/^app\//, ''));
      if (fs.existsSync(candidate)) target = candidate;
    } else {
      target = spec; // an external package
    }
    if (target) imports.push(target);
  }
  importGraph.set(file, imports);
}

// --- routes ----------------------------------------------------------------
const serverFile = path.join(app, 'server', 'index.js');
const serverSource = fs.readFileSync(serverFile, 'utf8');
const routes = [];
const routePattern = /app\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/g;
let rm;
while ((rm = routePattern.exec(serverSource))) {
  const [, method, route] = rm;
  const auth = /auth,\s*async|auth,\s*\(/.test(
    serverSource.slice(Math.max(0, rm.index - 40), rm.index + 40)
  );
  routes.push({ method: method.toUpperCase(), route, auth });
}

// --- exports ---------------------------------------------------------------
const exportsOf = (file) => {
  const source = fs.readFileSync(file, 'utf8');
  const names = new Set();
  for (const m of source.matchAll(/export\s+(?:async\s+)?function\s+(\w+)/g)) names.add(m[1]);
  for (const m of source.matchAll(/export\s+const\s+(\w+)/g)) names.add(m[1]);
  for (const m of source.matchAll(/export\s+\{([^}]+)\}/g)) {
    for (const part of m[1].split(',')) {
      const name = part.split(' as ').pop().trim();
      if (name) names.add(name);
    }
  }
  return [...names];
};

// --- build the graph -------------------------------------------------------
const nodes = files.map((f) => ({
  file: f,
  rel: rel(f),
  layer: layerOf(f),
  lines: fs.readFileSync(f, 'utf8').split('\n').length,
  exports: exportsOf(f),
}));

const byLayer = new Map();
for (const n of nodes) {
  if (!byLayer.has(n.layer)) byLayer.set(n.layer, []);
  byLayer.get(n.layer).push(n);
}

// A mermaid graph of the shared/API spine, with the pages hanging off it.
const spine = ['server/index.js', 'server/llm.js', 'server/calendar.js', 'server/tts.js', 'server/research.js', 'server/templateDesign.js', 'server/store.js', 'server/chat.js', 'shared/generate.js', 'shared/siteMotion.js', 'shared/templateSchema.js', 'shared/templates.js', 'shared/exportSite.js', 'shared/industries.js', 'shared/agentConfig.js', 'shared/calendarConfig.js', 'shared/products.js'];

const mermaid = [];
mermaid.push('```mermaid');
mermaid.push('graph TD');
mermaid.push('  subgraph Client["Client — React 19 + Vite"]');
const pageNodes = nodes.filter(
  (n) =>
    n.rel.startsWith('src/pages/') ||
    ['src/components/SiteRenderer.jsx', 'src/components/AgentInvitation.jsx', 'src/components/Ui.jsx'].includes(n.rel)
);
for (const n of pageNodes) {
  const id = 'p' + n.rel.replace(/[^a-z0-9]/gi, '');
  mermaid.push(`    ${id}["${path.basename(n.rel, path.extname(n.rel))}<br/><small>${n.rel}</small>"]`);
}
mermaid.push('  end');
mermaid.push('  subgraph Server["Server — Express 4"]');
for (const n of nodes.filter((x) => x.layer === 'API')) {
  const id = 's' + n.rel.replace(/[^a-z0-9]/gi, '');
  mermaid.push(`    ${id}["${path.basename(n.rel, path.extname(n.rel))}"]`);
}
mermaid.push('  end');
mermaid.push('  subgraph Shared["Shared — used by both"]');
for (const n of nodes.filter((x) => x.layer === 'Shared')) {
  const id = 'h' + n.rel.replace(/[^a-z0-9]/gi, '');
  mermaid.push(`    ${id}["${path.basename(n.rel, path.extname(n.rel))}"]`);
}
mermaid.push('  end');
mermaid.push('  subgraph External["External services"]');
mermaid.push('    E1["Ollama / OpenRouter<br/>OpenAI / Anthropic"]');
mermaid.push('    E2["Cal.com"]');
mermaid.push('    E3["ElevenLabs or a local<br/>OpenAI-compatible server"]');
mermaid.push('    E4["Retell AI"]');
mermaid.push('  end');

const edge = (from, to, label) => mermaid.push(`  ${from} -->${label ? `|${label}|` : ''} ${to}`);

// Pages call the API.
for (const n of pageNodes) {
  const id = 'p' + n.rel.replace(/[^a-z0-9]/gi, '');
  edge(id, 'sserverindexjs', 'fetch');
}
// The published site is rendered by the same generator as the preview.
edge('psrcpagessitePublishedSitejsx', 'psrccomponentsSiteRendererjsx', 'renders');
edge('psrccomponentsSiteRendererjsx', 'hsharedsiteMotionjs', 'motion');
// The API reaches the shared generators.
edge('sserverindexjs', 'hsharedgeneratejs', 'builds');
edge('sserverindexjs', 'hsharedexportsitejs', 'exports');
edge('sserverindexjs', 'hsharedtemplatesjs', '');
edge('sserverindexjs', 'hsharedtemplateSchemajs', '');
edge('sserverindexjs', 'hsharedagentConfigjs', '');
edge('sserverindexjs', 'hsharedcalendarConfigjs', '');
edge('sserverindexjs', 'hsharedindustriesjs', '');
edge('sserverindexjs', 'hsharedproductsjs', '');
edge('sserverindexjs', 'sserverstorejs', 'persists');
edge('sserverindexjs', 'sserverllmjs', 'talks to');
edge('sserverindexjs', 'sservercalendarjs', '');
edge('sserverindexjs', 'sserverttsjs', '');
edge('sserverindexjs', 'sserverresearchjs', '');
edge('sserverindexjs', 'sservertemplateDesignjs', '');
edge('sserverindexjs', 'sserverchatjs', '');
edge('sserverllmjs', 'E1');
edge('sservercalendarjs', 'E2');
edge('sserverttsjs', 'E3');
edge('sserverretelljs', 'E4');
edge('sserverresearchjs', 'sserverllmjs', 'extracts with');
edge('sservertemplateDesignjs', 'sserverllm.js', 'designs with');
edge('hsharedgeneratejs', 'hsharedsiteMotionjs', 'motion');
edge('hsharedexportsitejs', 'hsharedsiteMotionjs', 'inlines');
edge('hsharedtemplatesjs', 'hsharedtemplateSchemajs', '');
mermaid.push('```');

// --- write -----------------------------------------------------------------
const out = [];
out.push('# Codegraph');
out.push('');
out.push('<!-- Generated by `node tools/codegraph.mjs`. Do not edit by hand. -->');
out.push('');
out.push(`**${nodes.length} modules · ${nodes.reduce((n, x) => n + x.lines, 0).toLocaleString()} lines · ${routes.length} API routes · ${nodes.reduce((n, x) => n + x.exports.length, 0)} exports**`);
out.push('');
out.push('## Architecture');
out.push('');
out.push(...mermaid);
out.push('');
out.push('## The shape of it');
out.push('');
out.push('```');
out.push('Browser');
out.push('  ├─ React app (Vite)          src/pages, src/components');
out.push('  │    └─ api()                src/lib/api.js  — one fetch wrapper');
out.push('  └─ Published site            /s/:slug  → SiteRenderer');
out.push('       └─ motion runtime       shared/siteMotion.js');
out.push('');
out.push('Express API                    server/index.js');
out.push('  ├─ store.js                  JSON persistence (app/data/db.json)');
out.push('  ├─ llm.js                    provider layer + streaming + tool calls');
out.push('  ├─ calendar.js               test calendar + Cal.com');
out.push('  ├─ tts.js                    local speech server / ElevenLabs');
out.push('  ├─ research.js               fetch a business, propose facts');
out.push('  ├─ templateDesign.js         a brief → a validated template');
out.push('  └─ chat.js                   the guided builder state machine');
out.push('');
out.push('Shared                         shared/');
out.push('  ├─ generate.js               buildSite() / buildAgent()');
out.push('  ├─ templates.js              17 templates, 15 hero layouts');
out.push('  ├─ templateSchema.js         the editable shape of a template');
out.push('  ├─ siteMotion.js             the motion system + runtime');
out.push('  ├─ exportSite.js             a site → one self-contained HTML file');
out.push('  ├─ agentConfig.js            persona, outcome, capability allowlist');
out.push('  ├─ calendarConfig.js         calendar tools + providers');
out.push('  ├─ industries.js             11 industry packs');
out.push('  └─ products.js               the product family');
out.push('```');
out.push('');
out.push('## API routes');
out.push('');
out.push('| Method | Route | Auth |');
out.push('| --- | --- | --- |');
for (const r of routes.sort((a, b) => a.route.localeCompare(b.route) || a.method.localeCompare(b.method))) {
  out.push(`| \`${r.method}\` | \`${r.route}\` | ${r.auth ? 'yes' : 'no'} |`);
}
out.push('');
out.push('## Modules');
out.push('');
out.push('| Module | Layer | Lines | Exports |');
out.push('| --- | --- | ---: | --- |');
for (const layer of [...byLayer.keys()].sort()) {
  for (const n of byLayer.get(layer).sort((a, b) => a.rel.localeCompare(b.rel))) {
    out.push(`| [\`${n.rel}\`](../../${n.rel}) | ${n.layer} | ${n.lines} | ${n.exports.map((e) => `\`${e}\``).join(', ') || '—'} |`);
  }
}
out.push('');
out.push('## Import graph');
out.push('');
out.push('```mermaid');
out.push('graph LR');
for (const n of nodes) {
  const id = 'n' + n.rel.replace(/[^a-z0-9]/gi, '');
  const targets = (importGraph.get(n.file) || []).filter((t) => typeof t === 'string' && t.startsWith('.'));
  if (!targets.length) continue;
  mermaidOut(id, targets, n);
}
out.push('```');

function mermaidOut(id, targets, n) {
  const label = path.basename(n.rel, path.extname(n.rel));
  out.push(`  ${id}["${label}"]`);
  for (const t of targets) {
    const target = files.find((f) => f === t);
    if (!target) continue;
    out.push(`  ${id} --> ${'n' + rel(target).replace(/[^a-z0-9]/gi, '')}`);
  }
}

fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs', 'CODEGRAPH.md'), out.join('\n'));
console.log(`docs/CODEGRAPH.md — ${nodes.length} modules, ${routes.length} routes`);
