import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { promisify } from 'node:util';

const root = new URL('../', import.meta.url);
const check = promisify(execFile);

test('all browser scripts and api/chat.js pass node --check', async () => {
  const scripts = readdirSync(new URL('js/', root), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
    .map((entry) => 'js/' + entry.name)
    .sort();
  scripts.push('api/chat.js');

  const results = await Promise.allSettled(scripts.map((script) =>
    check(process.execPath, ['--check', script], { cwd: root })));
  const failures = results.flatMap((result, i) => result.status === 'rejected'
    ? [scripts[i] + '\n' + (result.reason.stderr || result.reason.message).trim()]
    : []);
  assert.equal(failures.join('\n\n'), '');
});

test('every local script referenced by index.html exists', () => {
  const html = readFileSync(new URL('index.html', root), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const references = new Set();
  for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const src = attributes.match(/\s+src\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    if (src) references.add(src[1] ?? src[2] ?? src[3]);
    // The module bootstrap lists dynamically appended scripts as quoted paths.
    for (const [, path] of body.matchAll(/["']((?:\.{0,2}\/|js\/)[^"'\\\s]+\.(?:m?js)(?:[?#][^"'\\\s]*)?)["']/g)) {
      references.add(path);
    }
  }
  const page = new URL('http://localhost/index.html');
  const missing = [];
  for (const reference of references) {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(reference)) continue;
    const url = new URL(reference, page);
    const file = new URL(url.pathname.slice(1), root);
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) missing.push(reference);
  }
  assert.deepEqual(missing, []);
});
