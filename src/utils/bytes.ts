const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

/**
 * A file size for people: `1.2 MB`, `1,2 MB` in Spanish. Decimal units (1 kB
 * is 1000 bytes), as file managers on macOS and phones show them. Returns
 * `undefined` for anything that is not a size, so the caller shows nothing
 * rather than "NaN B".
 */
export function formatBytes(bytes: unknown, locale?: string): string | undefined {
  const value = typeof bytes === 'string' && bytes.trim() !== '' ? Number(bytes) : bytes;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return undefined;

  let unit = 0;
  let amount = value;
  while (amount >= 1000 && unit < UNITS.length - 1) {
    amount /= 1000;
    unit += 1;
  }

  try {
    return new Intl.NumberFormat(locale || undefined, { style: 'unit', unit: UNITS[unit], unitDisplay: 'short', maximumFractionDigits: unit === 0 ? 0 : 1 }).format(amount);
  } catch {
    return new Intl.NumberFormat(undefined, { style: 'unit', unit: UNITS[unit], unitDisplay: 'short', maximumFractionDigits: unit === 0 ? 0 : 1 }).format(amount);
  }
}
