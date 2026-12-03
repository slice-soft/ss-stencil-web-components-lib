import { niceScale } from './scale';

describe('niceScale', () => {
  it('rounds the ends out to a step of 1, 2, 2.5 or 5 times a power of ten', () => {
    expect(niceScale(0, 87)).toEqual({ min: 0, max: 100, step: 20, ticks: [0, 20, 40, 60, 80, 100] });
    expect(niceScale(3, 12).ticks).toEqual([2, 4, 6, 8, 10, 12]);
    expect(niceScale(0, 1).ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  });

  it('spans negative and positive values', () => {
    expect(niceScale(-35, 42).ticks).toEqual([-40, -20, 0, 20, 40, 60]);
  });

  it('gives a flat series a band around its value', () => {
    const scale = niceScale(5, 5);
    expect(scale.min).toBeLessThan(5);
    expect(scale.max).toBeGreaterThan(5);
  });

  it('keeps ticks free of floating point dust', () => {
    expect(niceScale(0, 0.3).ticks).toEqual([0, 0.1, 0.2, 0.3]);
    expect(niceScale(0, 0.7).ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });
});
