/**
 * The numbers of a series, from a property (an array) or an attribute (a JSON
 * array, or numbers separated by commas). Entries that are not finite numbers
 * are dropped, so the line joins their neighbours.
 */
export function parseSeries(input: number[] | string | null | undefined): number[] {
  if (input == null) return [];
  let raw: unknown[] = [];
  if (Array.isArray(input)) {
    raw = input;
  } else if (typeof input === 'string') {
    const text = input.trim();
    if (text.startsWith('[')) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) raw = parsed;
      } catch {
        raw = text.slice(1, -1).split(',');
      }
    } else if (text) {
      raw = text.split(',');
    }
  }
  // Only numbers and numeric text: `Number(null)` is 0 and `Number(true)` is 1,
  // and a missing day sent as `null` must leave a gap, not plot a drop to 0.
  return raw.map(entry => (typeof entry === 'number' ? entry : typeof entry === 'string' && entry.trim() !== '' ? Number(entry) : NaN)).filter(Number.isFinite);
}

/**
 * The polyline points of a series in a `0 0 100 100` viewBox, y pointing down,
 * and the same line closed along the bottom for the area under it. `min` and
 * `max` fix the scale when finite (values outside are clamped); otherwise the
 * series' own extremes are used. A scale with no height draws a middle line.
 * Returns `null` when there is nothing to draw.
 */
export function seriesPath(values: number[], min?: number, max?: number): { line: string; area: string } | null {
  if (!values.length) return null;

  const lo = Number.isFinite(min) ? (min as number) : Math.min(...values);
  const hi = Number.isFinite(max) ? (max as number) : Math.max(...values);
  const y = (value: number) => (hi > lo ? round(100 - ((Math.min(Math.max(value, lo), hi) - lo) / (hi - lo)) * 100) : 50);

  const points = values.length === 1 ? [`0,${y(values[0])}`, `100,${y(values[0])}`] : values.map((value, index) => `${round((index / (values.length - 1)) * 100)},${y(value)}`);
  const line = points.join(' ');

  return { line, area: `0,100 ${line} 100,100` };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
