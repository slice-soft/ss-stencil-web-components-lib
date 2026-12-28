#!/usr/bin/env node
// Refreshes the design-system copy the library is tested with:
// test/tokens/design-system/_variables.css, _dark.css and _styles.css (the
// visual styles), committed, so tests
// and CI never touch the network. It copies them from a local ss-design-system
// build; there is nothing to download.
//
//   npm run tokens:sync                  # ../ss-design-system/dist/css (the sibling checkout)
//   npm run tokens:sync -- --from <dir>  # any other build's dist/css
//
// Build the design system first (`npm run build` there), on the commit or
// release the library should be tested against, and set that version in
// test/tokens.config.json.
//
// The brands the design system ships and the library is checked against
// (`brands` in test/tokens.config.json) come from the same build:
// <dist>/brands/<brand>/css/_variables.css and _dark.css, copied to
// test/tokens/design-system/brands/<brand>/. They are the design system's
// output, never edited here — the only way a real brand's values reach a test.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const FILES = ['_variables.css', '_dark.css', '_styles.css'];
const BRAND_FILES = ['_variables.css', '_dark.css'];

export const DEFAULT_SOURCE = '../ss-design-system/dist/css';

function read(path) {
  if (!existsSync(path)) throw new Error(`${path} does not exist. Run \`npm run build\` in ss-design-system, or pass --from <dist/css>.`);
  const css = readFileSync(path, 'utf8');
  if (!css.includes('--ss-')) throw new Error(`${path} is not a design-token stylesheet`);
  return css;
}

/** The design-system brands listed in test/tokens.config.json, if any. */
export function configuredBrands(root = process.cwd()) {
  const path = join(root, 'test/tokens.config.json');
  if (!existsSync(path)) return [];
  return JSON.parse(readFileSync(path, 'utf8')).brands ?? [];
}

export function syncTokens({ root = process.cwd(), from = DEFAULT_SOURCE, brands = configuredBrands(root) } = {}) {
  const source = resolve(root, from);
  const target = join(root, 'test/tokens/design-system');
  // Read everything before writing anything: a failure leaves the copy as it was.
  const sheets = FILES.map(file => [join(target, file), join(source, file)]);
  for (const brand of brands) {
    for (const file of BRAND_FILES) sheets.push([join(target, 'brands', brand, file), join(source, '..', 'brands', brand, 'css', file)]);
  }
  const contents = sheets.map(([to, path]) => [to, read(path), path]);
  for (const [to, css, path] of contents) {
    mkdirSync(join(to, '..'), { recursive: true });
    writeFileSync(to, css);
    console.log(`${to.slice(target.length + 1)} ← ${path}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const at = process.argv.indexOf('--from');
  try {
    syncTokens({ from: at > -1 ? process.argv[at + 1] : undefined });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
