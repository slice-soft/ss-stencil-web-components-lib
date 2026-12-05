/**
 * Code text as a page writes it, made ready to show: the blank lines that
 * markup or a template literal puts before and after it are dropped, and the
 * indentation every line shares is removed, so
 *
 *     <ss-code>
 *       const a = 1;
 *     </ss-code>
 *
 * shows `const a = 1;` flush left. Indentation inside the code is kept.
 */
export function normalizeCode(text: string | undefined | null): string {
  const lines = (text ?? '').replace(/\r\n?/g, '\n').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const indents = lines.filter(line => line.trim()).map(line => line.match(/^[ \t]*/)![0].length);
  const common = indents.length ? Math.min(...indents) : 0;
  return lines.map(line => line.slice(common).replace(/[ \t]+$/, '')).join('\n');
}

/**
 * Line numbers from a list such as `2,4-5`: single lines and inclusive
 * ranges, separated by commas or spaces. Anything else is skipped; a range
 * written backwards (`5-4`) counts as the same range.
 */
export function parseLineRanges(ranges: string | undefined | null): Set<number> {
  const lines = new Set<number>();
  for (const part of (ranges ?? '').split(/[\s,]+/)) {
    const match = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!match) continue;
    const a = Number(match[1]);
    const b = match[2] ? Number(match[2]) : a;
    // A range longer than any code block is a typo, not ten thousand lines.
    if (Math.abs(b - a) > 10_000) continue;
    for (let n = Math.min(a, b); n <= Math.max(a, b); n++) if (n > 0) lines.add(n);
  }
  return lines;
}
