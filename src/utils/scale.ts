/** A numeric axis: its ends, the distance between ticks, and the ticks. */
export type Scale = { min: number; max: number; step: number; ticks: number[] };

const STEPS = [1, 2, 2.5, 5, 10];

/**
 * An axis a person reads at a glance: about five intervals, each 1, 2, 2.5 or
 * 5 times a power of ten, with the ends rounded out to whole steps. A range
 * with no height gets a band of one either side, so a flat series sits in the
 * middle rather than on an edge.
 */
export function niceScale(low: number, high: number, intervals = 5): Scale {
  let lo = Math.min(low, high);
  let hi = Math.max(low, high);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const raw = (hi - lo) / intervals;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = (STEPS.find(candidate => candidate * magnitude >= raw) ?? 10) * magnitude;
  const decimals = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  const clean = (value: number) => Number(value.toFixed(decimals));
  const min = clean(Math.floor(lo / step) * step);
  const max = clean(Math.ceil(hi / step) * step);
  const count = Math.round((max - min) / step);
  return { min, max, step: clean(step), ticks: Array.from({ length: count + 1 }, (_, i) => clean(min + i * step)) };
}
