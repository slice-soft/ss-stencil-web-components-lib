import { applyTheme, isTheme, pageTheme, readStoredTheme, resolveTheme, storeTheme } from './theme';

describe('utils/theme', () => {
  const root = () => document.documentElement;

  beforeEach(() => {
    window.localStorage.clear();
    root().removeAttribute('data-theme');
  });

  it('recognises only light and dark', () => {
    expect(isTheme('light')).toBe(true);
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('sepia')).toBe(false);
    expect(isTheme(null)).toBe(false);
  });

  it('ignores a stored value that is not a theme', () => {
    window.localStorage.setItem('k', 'sepia');
    expect(readStoredTheme('k')).toBeNull();
  });

  it('round-trips a stored theme under its key', () => {
    storeTheme('k', 'dark');
    expect(readStoredTheme('k')).toBe('dark');
    expect(readStoredTheme('other')).toBeNull();
  });

  it('prefers the stored theme over the page attribute', () => {
    applyTheme('light');
    storeTheme('k', 'dark');
    expect(resolveTheme('k')).toBe('dark');
  });

  it('falls back to the page attribute when nothing is stored', () => {
    applyTheme('dark');
    expect(pageTheme()).toBe('dark');
    expect(resolveTheme('k')).toBe('dark');
  });

  it('falls back to the system, light without a dark preference', () => {
    expect(resolveTheme('k')).toBe('light');
  });

  it('survives storage that throws', () => {
    const getItem = window.localStorage.getItem;
    window.localStorage.getItem = () => {
      throw new Error('denied');
    };
    try {
      expect(readStoredTheme('k')).toBeNull();
    } finally {
      window.localStorage.getItem = getItem;
    }
  });
});
