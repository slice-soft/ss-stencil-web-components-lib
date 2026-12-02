/** One choice in a list the person picks from. */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  selected?: boolean;
  /** Heading of the group the option is listed under. */
  group?: string;
  /** A second line under the label, read as the option's description. */
  description?: string;
}

/** Lower case, without accents or other combining marks: "Perú" → "peru". */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Whether a label contains the query, ignoring case and accents. A blank query matches every label. */
export function matches(label: string, query: string): boolean {
  const needle = fold(query.trim());
  return !needle || fold(label).includes(needle);
}

/**
 * The options written as `ss-option` children of the host — direct children
 * only, so a nested list belongs to its own owner. The label is the trimmed
 * text; the value falls back to it.
 */
export function readOptions(host: HTMLElement): SelectOption[] {
  return Array.from(host.children)
    .filter(child => child.tagName === 'SS-OPTION')
    .map(option => {
      const label = (option.textContent ?? '').trim();
      return {
        value: option.getAttribute('value') ?? label,
        label,
        disabled: option.hasAttribute('disabled'),
        selected: option.hasAttribute('selected'),
        group: option.getAttribute('group') || undefined,
        description: option.getAttribute('description') || undefined,
      };
    });
}

/** Whether two labels are the same, ignoring case, accents and surrounding space. */
export function sameLabel(a: string, b: string): boolean {
  return fold(a.trim()) === fold(b.trim());
}

/**
 * The options gathered by group, each group where it first appears, keeping
 * their order inside it. Options with no group are a bucket of their own.
 */
export function groupOptions<T extends SelectOption>(options: T[]): T[] {
  const buckets = new Map<string, T[]>();
  options.forEach(option => {
    const key = option.group ?? '';
    buckets.set(key, [...(buckets.get(key) ?? []), option]);
  });
  return Array.from(buckets.values()).flat();
}
