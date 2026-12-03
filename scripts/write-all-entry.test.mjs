import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeAllEntry } from './write-all-entry.mjs';

// A dist-custom-elements output: one module (and one .d.ts) per component,
// plus shared chunks (ss-button2.js, p-*.js) that have no declarations.
function output() {
  const dir = mkdtempSync(join(tmpdir(), 'ss-components-'));
  for (const name of ['ss-button', 'ss-tabs', 'index']) {
    writeFileSync(join(dir, `${name}.js`), '');
    writeFileSync(join(dir, `${name}.d.ts`), '');
  }
  writeFileSync(join(dir, 'ss-button2.js'), '');
  writeFileSync(join(dir, 'p-abc.js'), '');
  return dir;
}

test('imports every component module, which defines itself', () => {
  const dir = output();
  writeAllEntry(dir);
  const js = readFileSync(join(dir, 'all.js'), 'utf8');
  assert.deepEqual(
    js.split('\n').filter(line => line.startsWith('import')),
    ["import './ss-button.js';", "import './ss-tabs.js';"],
  );
});

test('declares a module with nothing to import', () => {
  const dir = output();
  writeAllEntry(dir);
  assert.match(readFileSync(join(dir, 'all.d.ts'), 'utf8'), /export \{\};/);
});
