import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * The design tokens the library is tested with. Two layers, neither of them a
 * real brand's values:
 *
 * - test/tokens/design-system/: ss-design-system's stylesheets, committed, for
 *   the structure (every variable, the system roles, the component tokens).
 *   `npm run tokens:sync` copies them from a local design-system build
 *   (../ss-design-system/dist/css, or `-- --from <dist/css>`); the version
 *   they come from is recorded in test/tokens.config.json. Tests and CI never
 *   touch the network.
 * - test/brands/test-base/: a generic test brand that replaces every
 *   brand-level value (color, brand, division), so no value of the design
 *   system's own brand reaches a test. brands.spec.ts enforces it.
 *
 * The other test brands are variations loaded on top of test-base.
 *
 * Brands the design system itself ships (`brands` in test/tokens.config.json)
 * are checked too, for contrast: their stylesheets are part of the same copy
 * (test/tokens/design-system/brands/<brand>/), synced from the build and never
 * edited here, so a real brand's values reach a test only as the design
 * system's own output.
 */
export type TokenFile = '_variables.css' | '_dark.css' | '_styles.css';

const config = JSON.parse(readFileSync(join(process.cwd(), 'test/tokens.config.json'), 'utf8')) as { designSystem: string; brands?: string[] };

/** The design-system version the copy comes from, and the minimum consumers need. */
export const DESIGN_SYSTEM_VERSION: string = config.designSystem;

export async function designSystemCss(file: TokenFile): Promise<string> {
  return readFileSync(join(process.cwd(), 'test/tokens/design-system', file), 'utf8');
}

export const TEST_BRANDS = ['test-base', 'neon-purple', 'organic-emerald'] as const;
export type TestBrand = (typeof TEST_BRANDS)[number];

/** Brands the pinned design system ships, synced with it. */
export const DESIGN_SYSTEM_BRANDS: readonly string[] = config.brands ?? [];

/** A test brand by name, or a design-system brand as `{ designSystem: name }`. */
export type AnyBrand = TestBrand | { designSystem: string };

/** Every brand the contrast checks run in, test brands first. */
export const ALL_BRANDS: readonly AnyBrand[] = [...TEST_BRANDS, ...DESIGN_SYSTEM_BRANDS.map(designSystem => ({ designSystem }))];

export const brandName = (brand: AnyBrand): string => (typeof brand === 'object' ? brand.designSystem : brand);

/** A design-system brand's own stylesheet: a full build, not overrides. */
export function designSystemBrandCss(brand: string, file: '_variables.css' | '_dark.css'): string {
  if (!DESIGN_SYSTEM_BRANDS.includes(brand)) throw new Error(`${brand} is not a design-system brand in test/tokens.config.json`);
  return readFileSync(join(process.cwd(), 'test/tokens/design-system/brands', brand, file), 'utf8');
}

const brandFile = (brand: TestBrand, file: TokenFile) => readFileSync(join(process.cwd(), 'test/brands', brand, file), 'utf8');

/** test-base's overrides, then the variation's own when `brand` is one. */
export function brandOverrides(brand: TestBrand, file: TokenFile): string {
  const base = brandFile('test-base', file);
  return brand === 'test-base' ? base : `${base}\n${brandFile(brand, file)}`;
}
