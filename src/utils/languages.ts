/** One language a page is available in. */
export interface Language {
  /** BCP 47 tag of the language (`en`, `es`, `pt-BR`): the link's `hreflang` and `lang`. */
  code: string;
  /** Text of the link, as the reader of that language would write it (`EN`, `Español`). */
  label: string;
  /** Where the page is in that language. */
  href: string;
}

const isLanguage = (entry: unknown): entry is Language => {
  if (!entry || typeof entry !== 'object') return false;
  const { code, label, href } = entry as Record<string, unknown>;
  return typeof code === 'string' && code.trim() !== '' && typeof label === 'string' && typeof href === 'string' && href.trim() !== '';
};

/**
 * The languages of a switcher, from a property (an array) or an attribute (a
 * JSON array). Entries without a code, a label or a non-empty href are dropped, as is
 * a code already listed.
 */
export function parseLanguages(input: Language[] | string | null | undefined): Language[] {
  let raw: unknown = input;
  if (typeof input === 'string') {
    try {
      raw = JSON.parse(input);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw.filter(isLanguage).filter(({ code }) => {
    const key = code.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Whether `code` names the same language as `current`: tags are case-insensitive. */
export const sameLanguage = (code: string, current?: string): boolean => !!current && code.toLowerCase() === current.toLowerCase();
