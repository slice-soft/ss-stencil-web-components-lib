/**
 * Splits a shortcut such as `Ctrl+K` into its keys. A `+` key is written as
 * the last part (`Ctrl++`, `+`), and spaces around a separator are ignored.
 */
export function parseKeys(keys: string | undefined): string[] {
  const parts = (keys ?? '').split('+').map(part => part.trim());
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (parts[i]) {
      out.push(parts[i]);
      continue;
    }
    // Two empty parts in a row are a `+` key: `Ctrl++` splits as Ctrl, '', ''.
    if (i + 1 < parts.length && !parts[i + 1]) {
      out.push('+');
      i++;
    }
  }
  return out;
}
