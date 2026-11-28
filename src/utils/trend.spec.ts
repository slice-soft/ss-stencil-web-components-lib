import { toneOf } from './trend';

describe('toneOf', () => {
  it.each([
    ['up', false, 'positive'],
    ['down', false, 'negative'],
    ['up', true, 'negative'],
    ['down', true, 'positive'],
    ['neutral', true, 'neutral'],
    [undefined, false, 'neutral'],
  ] as const)('%s, invert %s → %s', (trend, invert, tone) => {
    expect(toneOf(trend, invert)).toBe(tone);
  });
});
