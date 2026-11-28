export type Trend = 'up' | 'down' | 'neutral';
export type StatTone = 'positive' | 'negative' | 'neutral';

/**
 * Whether a change is good news: up is positive and down negative, swapped by
 * `invert` for measures where going down is good (costs, errors). No trend, or
 * a neutral one, is neutral either way.
 */
export function toneOf(trend: Trend | undefined, invert: boolean): StatTone {
  if (trend !== 'up' && trend !== 'down') return 'neutral';
  return (trend === 'up') !== invert ? 'positive' : 'negative';
}
