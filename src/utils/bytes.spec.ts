import { formatBytes } from './bytes';

describe('formatBytes', () => {
  it('formats in decimal units', () => {
    expect(formatBytes(0, 'en')).toMatch(/^0\s?(B|byte)/);
    expect(formatBytes(999, 'en')).toMatch(/^999\s?(B|byte)/);
    expect(formatBytes(1200, 'en')).toBe('1.2 kB');
    expect(formatBytes(1_200_000, 'en')).toBe('1.2 MB');
    expect(formatBytes(1e13, 'en')).toMatch(/TB$/);
  });

  it('follows the language', () => {
    expect(formatBytes(1_200_000, 'es')).toContain('1,2');
  });

  it('gives nothing for a size that is not one', () => {
    expect(formatBytes(-1, 'en')).toBeUndefined();
    expect(formatBytes(NaN, 'en')).toBeUndefined();
    expect(formatBytes('x', 'en')).toBeUndefined();
    expect(formatBytes(undefined, 'en')).toBeUndefined();
  });
});
