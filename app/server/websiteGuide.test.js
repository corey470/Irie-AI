import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateWebsiteGuide } from './websiteGuide.js';
import { importGuide, mapGuide } from '../src/lib/importGuide.js';

const url = new URL('https://reference.example/home?private=value');
const html = `<head>
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="https://other.example/other.css">
  <style>@import "https://other.example/read.css"; h1 { letter-spacing:-.04em }</style>
  <script>private source text</script>
</head>`;
const css = `
  :root { --canvas:#fff; --ink:rgb(14 31 42); --accent:#0f5c66; --radius-md:.5rem }
  h1 { font-family: Georgia, serif; font-weight: 500 }
  section { padding-block: 6rem }
  @media (prefers-color-scheme:dark) { :root { --canvas:#000; } }
`;

test('measures the public stylesheet and the generated file round trips through import', async () => {
  const requested = [];
  const result = await generateWebsiteGuide(url, async (source, options) => {
    requested.push([new URL(source).pathname, options.origin]);
    return {url,body:Buffer.from(new URL(source).pathname === '/home' ? html : css)};
  });
  assert.deepEqual(requested, [['/home',undefined],['/styles.css',url.origin]]);
  assert.equal(result.source, 'https://reference.example/home');
  assert.deepEqual(result.defaults, []);
  assert.equal(result.guide.face,'serif');
  assert.equal(result.guide.radius,8);
  assert.equal(result.guide.gap,96);
  assert.equal(result.guide.paper,'#ffffff');
  assert(!result.markdown.includes('private'));
  assert.deepEqual(mapGuide(await importGuide(new File([result.markdown],'DESIGN.md'))),result.guide);
});

test('reports defaulted settings and declines an unsupported page', async () => {
  const result = await generateWebsiteGuide(url, async () => ({
    url,
    body:Buffer.from('<style>body{background:white;color:black} button{background:#abc}</style>'),
  }));
  assert.equal(result.guide.accent,'#aabbcc');
  assert(result.defaults.includes('section spacing'));
  await assert.rejects(generateWebsiteGuide(url, async () => ({url,body:Buffer.from('<h1>Nothing to measure</h1>')})),/identify background/);
});
