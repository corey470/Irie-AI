import { lookup } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP } from 'node:net';

const privateIPv4 = new BlockList();
for (const [base, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24],
  ['224.0.0.0', 3],
]) privateIPv4.addSubnet(base, bits, 'ipv4');

const publicIPv6 = new BlockList();
publicIPv6.addSubnet('2000::', 3, 'ipv6');
const specialIPv6 = new BlockList();
for (const [base, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) {
  specialIPv6.addSubnet(base, bits, 'ipv6');
}

function isPublic({ address, family }) {
  return family === 4
    ? !privateIPv4.check(address, 'ipv4')
    : family === 6 && publicIPv6.check(address, 'ipv6') && !specialIPv6.check(address, 'ipv6');
}

export function businessWebsiteUrl(input) {
  const text = String(input || '').trim();
  if (!text) throw new Error('Enter the business website first.');
  let url;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    throw new Error('Enter a valid public website address.');
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) {
    throw new Error('Use a public HTTP or HTTPS website address.');
  }
  url.hash = '';
  return url;
}

// Resolve each hop and pin the checked address to that request. The original
// hostname remains in the Host header and the TLS certificate check.
export async function fetchPublicSite(input, { accept, types, maxBytes, timeout = 12000, origin, signal: outerSignal }) {
  let url = businessWebsiteUrl(input);
  const deadline = AbortSignal.timeout(timeout);
  const signal = outerSignal ? AbortSignal.any([deadline, outerSignal]) : deadline;
  const resolveHost = host => new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, {once:true});
    if (signal.aborted) {
      signal.removeEventListener('abort', abort);
      return abort();
    }
    lookup(host, {all:true}).then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', abort));
  });
  for (let redirects = 0; redirects <= 4; redirects++) {
    signal.throwIfAborted();
    if (origin && url.origin !== origin) throw new Error('The photo is hosted on a different website.');
    const host = url.hostname.replace(/^\[|\]$/g, '');
    const family = isIP(host);
    const answers = family ? [{ address: host, family }] : await resolveHost(host);
    if (!answers.length || answers.some((answer) => !isPublic(answer))) {
      throw new Error('Only public business websites can be read.');
    }
    const transport = url.protocol === 'https:' ? https : http;
    const response = await new Promise((resolve, reject) => {
      const request = transport.get(url, {
        signal,
        agent: false,
        family: answers[0].family,
        lookup: (_name, _options, done) => done(null, answers[0].address, answers[0].family),
        headers: { accept, 'user-agent': 'Irie AI/1.0 (business website reader)' },
      }, resolve);
      request.on('error', reject);
    });
    const { statusCode: status, headers } = response;
    if (status >= 300 && status < 400 && headers.location) {
      response.destroy();
      url = businessWebsiteUrl(new URL(headers.location, url).href);
      continue;
    }
    const type = String(headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (status < 200 || status >= 300 || !types.includes(type)) {
      response.destroy();
      throw new Error(status >= 400 ? `The website returned HTTP ${status}.` : 'The source did not return the expected content.');
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of response) {
      size += chunk.length;
      if (size > maxBytes) throw new Error('The source file is too large to import.');
      chunks.push(chunk);
    }
    return { url, type, body: Buffer.concat(chunks) };
  }
  throw new Error('The website redirected too many times.');
}
