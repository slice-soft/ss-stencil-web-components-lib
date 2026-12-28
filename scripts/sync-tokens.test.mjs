import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_SOURCE, syncTokens } from './sync-tokens.mjs';

const CSS = ':root {\n  --ss-color-primary: #c2410c;\n}\n';

const repo = () => mkdtempSync(join(tmpdir(), 'ss-sync-'));
const vendored = (root, file) => join(root, 'test/tokens/design-system', file);

function build(variables = CSS, dark = CSS.replace(':root', '[data-theme="dark"]'), styles = CSS.replace(':root', '[data-style="brutal"]')) {
  // dist/css, as a design-system build lays it out: brands sit beside it.
  const dist = join(mkdtempSync(join(tmpdir(), 'ss-dist-')), 'css');
  mkdirSync(dist);
  writeFileSync(join(dist, '_variables.css'), variables);
  writeFileSync(join(dist, '_dark.css'), dark);
  writeFileSync(join(dist, '_styles.css'), styles);
  return dist;
}

test('reads the sibling ss-design-system checkout by default', () => {
  assert.equal(DEFAULT_SOURCE, '../ss-design-system/dist/css');
});

test('copies the stylesheets of a design-system build', () => {
  const root = repo();
  syncTokens({ root, from: build() });
  assert.equal(readFileSync(vendored(root, '_variables.css'), 'utf8'), CSS);
  assert.match(readFileSync(vendored(root, '_dark.css'), 'utf8'), /data-theme="dark"/);
  assert.match(readFileSync(vendored(root, '_styles.css'), 'utf8'), /data-style="brutal"/);
});

test('resolves the default source from the repository root', () => {
  const workspace = repo();
  const root = join(workspace, 'lib');
  mkdirSync(root);
  const dist = join(workspace, 'ss-design-system/dist/css');
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, '_variables.css'), CSS);
  writeFileSync(join(dist, '_dark.css'), CSS);
  writeFileSync(join(dist, '_styles.css'), CSS);
  syncTokens({ root });
  assert.equal(readFileSync(vendored(root, '_variables.css'), 'utf8'), CSS);
});

test('names the missing build and writes nothing', () => {
  const root = repo();
  assert.throws(() => syncTokens({ root, from: join(root, 'nope') }), /nope\/_variables\.css.*npm run build/s);
  assert.equal(existsSync(vendored(root, '_variables.css')), false);
});

test('refuses something that is not a token stylesheet, and writes nothing', () => {
  const root = repo();
  assert.throws(() => syncTokens({ root, from: build(CSS, 'body { color: red }') }), /_dark\.css is not a design-token stylesheet/);
  assert.equal(existsSync(vendored(root, '_variables.css')), false);
});

test('copies the configured design-system brands from the same build', () => {
  const root = repo();
  mkdirSync(join(root, 'test'), { recursive: true });
  writeFileSync(join(root, 'test/tokens.config.json'), JSON.stringify({ designSystem: '0.0.0', brands: ['acme'] }));
  const dist = build();
  const brand = join(dist, '../brands/acme/css');
  mkdirSync(brand, { recursive: true });
  writeFileSync(join(brand, '_variables.css'), CSS.replace('#c2410c', '#123456'));
  writeFileSync(join(brand, '_dark.css'), CSS.replace(':root', '[data-theme="dark"]'));
  syncTokens({ root, from: dist });
  assert.match(readFileSync(vendored(root, 'brands/acme/_variables.css'), 'utf8'), /#123456/);
  assert.match(readFileSync(vendored(root, 'brands/acme/_dark.css'), 'utf8'), /data-theme="dark"/);
});

test('a configured brand missing from the build writes nothing', () => {
  const root = repo();
  assert.throws(() => syncTokens({ root, from: build(), brands: ['acme'] }), /brands\/acme\/css\/_variables\.css does not exist/);
  assert.equal(existsSync(vendored(root, '_variables.css')), false);
});
