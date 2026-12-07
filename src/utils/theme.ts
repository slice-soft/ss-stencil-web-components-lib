/**
 * The light/dark theme of a page: the `data-theme` attribute on `<html>`,
 * which the design system's `_dark.css` reads, remembered in localStorage.
 *
 * The same rule runs twice: in the inline script a page puts in its `<head>`
 * (see `ss-theme-toggle`), so the first paint has the right theme, and in the
 * toggle once it loads. A stored choice wins; with none, the page's own
 * attribute; with neither, the system's preference.
 */
export type Theme = 'light' | 'dark';

export const THEME_ATTRIBUTE = 'data-theme';
export const DEFAULT_THEME_KEY = 'ss-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

/** The stored theme, or null when none is stored or storage is unavailable (private mode, a sandboxed frame). */
export function readStoredTheme(key: string): Theme | null {
  try {
    const value = window.localStorage.getItem(key);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

export function storeTheme(key: string, theme: Theme): void {
  try {
    window.localStorage.setItem(key, theme);
  } catch {
    // The choice holds for this page; it just will not be remembered.
  }
}

export function systemQuery(): MediaQueryList | null {
  return typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null;
}

export function systemTheme(): Theme {
  return systemQuery()?.matches ? 'dark' : 'light';
}

export function pageTheme(root: Element = document.documentElement): Theme | null {
  const value = root.getAttribute(THEME_ATTRIBUTE);
  return isTheme(value) ? value : null;
}

export function applyTheme(theme: Theme, root: Element = document.documentElement): void {
  if (root.getAttribute(THEME_ATTRIBUTE) !== theme) root.setAttribute(THEME_ATTRIBUTE, theme);
}

/** The theme a page should show: stored, else the page's own, else the system's. */
export function resolveTheme(key: string, root: Element = document.documentElement): Theme {
  return readStoredTheme(key) ?? pageTheme(root) ?? systemTheme();
}
