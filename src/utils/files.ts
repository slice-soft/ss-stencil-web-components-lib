export type RejectReason = 'type' | 'count';

interface FileLike {
  name: string;
  type: string;
}

/**
 * Whether a file matches an `accept` string, with the syntax of
 * `<input accept>`: extensions (`.pdf`), MIME types (`application/pdf`) and
 * wildcards (`image/*`), comma-separated. Matching ignores case. A file with no
 * type matches only by extension. No `accept` matches everything.
 *
 * Needed because only the file picker filters: a drop brings any file, and the
 * picker's "all files" option does too.
 */
export function matchesAccept(file: FileLike, accept?: string): boolean {
  const entries = (accept ?? '')
    .split(',')
    .map(entry => entry.trim().toLowerCase())
    .filter(Boolean);
  if (!entries.length) return true;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return entries.some(entry => {
    if (entry.startsWith('.')) return name.endsWith(entry);
    if (!type) return false;
    if (entry.endsWith('/*')) return type.startsWith(entry.slice(0, -1));
    return type === entry;
  });
}

/**
 * Splits what the person gave into the files to report and the ones refused,
 * each with why, in the order given: a type `accept` does not allow, or — when
 * only one file is wanted — every accepted file after the first. Nothing is
 * dropped silently.
 */
export function sortFiles<F extends FileLike>(given: F[], accept: string | undefined, multiple: boolean): { files: F[]; rejected: { file: F; reason: RejectReason }[] } {
  const files: F[] = [];
  const rejected: { file: F; reason: RejectReason }[] = [];
  for (const file of given) {
    if (!matchesAccept(file, accept)) rejected.push({ file, reason: 'type' });
    else if (!multiple && files.length) rejected.push({ file, reason: 'count' });
    else files.push(file);
  }
  return { files, rejected };
}
