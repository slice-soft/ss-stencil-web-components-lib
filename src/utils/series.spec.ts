import { parseSeries, seriesPath } from './series';

describe('parseSeries', () => {
  it.each([
    [
      [1, 2, 3],
      [1, 2, 3],
    ],
    ['[1,2,3]', [1, 2, 3]],
    ['1, x, 3', [1, 3]],
    ['[5]', [5]],
    ['[]', []],
    [
      [1, NaN, Infinity, 2],
      [1, 2],
    ],
    [undefined, []],
    [null, []],
    ['', []],
    ['[1,null,3]', [1, 3]],
    [
      [1, null, true, 3],
      [1, 3],
    ],
  ])('%p → %p', (input, expected) => {
    expect(parseSeries(input as never)).toEqual(expected);
  });
});

describe('seriesPath', () => {
  const ys = (points: string) => points.split(' ').map(point => Number(point.split(',')[1]));

  it('draws nothing for no values', () => {
    expect(seriesPath([])).toBeNull();
  });

  it('draws a middle line for one value', () => {
    expect(seriesPath([5])!.line).toBe('0,50 100,50');
  });

  it('draws a flat series in the middle', () => {
    expect(ys(seriesPath([2, 2, 2])!.line)).toEqual([50, 50, 50]);
  });

  it('maps the lowest value to the bottom and the highest to the top', () => {
    expect(seriesPath([0, 10])!.line).toBe('0,100 100,0');
    expect(seriesPath([-5, 5])!.line).toBe('0,100 100,0');
  });

  it('spreads x evenly', () => {
    expect(
      seriesPath([1, 2, 3])!
        .line.split(' ')
        .map(point => Number(point.split(',')[0])),
    ).toEqual([0, 50, 100]);
  });

  it('takes a fixed scale and clamps values outside it', () => {
    expect(ys(seriesPath([0, 5], 0, 10)!.line)).toEqual([100, 50]);
    expect(ys(seriesPath([0, 20], 0, 10)!.line)).toEqual([100, 0]);
  });

  it('closes the area along the bottom', () => {
    expect(seriesPath([0, 10])!.area).toBe('0,100 0,100 100,0 100,100');
  });

  it('never writes NaN', () => {
    for (const [values, min, max] of [
      [[1], NaN, NaN],
      [[3, 3], 3, 3],
      [[1, 2], 5, 1],
    ] as [number[], number, number][]) {
      const path = seriesPath(values, min, max)!;
      expect(path.line + path.area).not.toContain('NaN');
    }
  });
});
