import type { E2EPage } from '@stencil/core/testing';
import { newTestPage, useTokens } from '../../../../test/utils';

async function setup(attrs: string, data: string) {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8"><div lang="en" style="width:480px"><ss-chart label="Chart" ${attrs}></ss-chart></div>`);
  await useTokens(page);
  await page.evaluate(`Object.assign(document.querySelector('ss-chart'), ${data})`);
  await page.waitForChanges();
  await new Promise(resolve => setTimeout(resolve, 50));
  await page.waitForChanges();
  return page;
}

const root = `document.querySelector('ss-chart').shadowRoot`;
const run = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
type Box = { x: number; y: number; width: number; height: number };
/** Each series' bars, as numbers. */
const bars = (page: E2EPage) =>
  run<Box[][]>(
    page,
    `[...${root}.querySelectorAll('.ss-chart__series')].map(g => [...g.querySelectorAll('.ss-chart__bar')].map(r => ({ x: +r.getAttribute('x'), y: +r.getAttribute('y'), width: +r.getAttribute('width'), height: +r.getAttribute('height') })))`,
  );
const ticks = (page: E2EPage, selector: string) => run<string[]>(page, `[...${root}.querySelectorAll('${selector}')].map(t => t.textContent.trim())`);

describe('ss-chart stacked bars', () => {
  const DATA = `{ labels: ['Q1', 'Q2'], series: [{ name: 'Web', values: [1000, 1500] }, { name: 'Store', values: [2000, 500] }] }`;

  it('puts each series on top of the one before, in one bar per category', async () => {
    const page = await setup('type="bar" stacked', DATA);
    const [web, store] = await bars(page);
    for (const index of [0, 1]) {
      expect(store[index].x).toBe(web[index].x);
      expect(store[index].width).toBe(web[index].width);
      // The second sits on the first: its bottom edge is the first's top edge.
      expect(store[index].y + store[index].height).toBeCloseTo(web[index].y, 0);
    }
  });

  it('rounds the axis to the totals, not to the largest value', async () => {
    const page = await setup('type="bar" stacked', DATA);
    const labels = await ticks(page, '.ss-chart__tick-label');
    expect(Number(labels[labels.length - 1].replace(/,/g, ''))).toBeGreaterThanOrEqual(3000);
  });

  it('stacks values below zero downward from zero', async () => {
    const page = await setup('type="bar" stacked', `{ labels: ['Q1'], series: [{ name: 'In', values: [-100] }, { name: 'Out', values: [-200] }] }`);
    const [first, second] = await bars(page);
    expect(second[0].y).toBeCloseTo(first[0].y + first[0].height, 0);
  });
});

describe('ss-chart second axis', () => {
  const DATA = `{
    labels: ['Jan', 'Feb', 'Mar'],
    series: [
      { name: 'Revenue', values: [12000, 18000, 15000] },
      { name: 'Margin', values: [12, 30, 22], axis: 'end', type: 'line' },
    ],
    formatEndValue: value => value + '%',
  }`;

  it('reads a series on the end axis against its own scale, labelled on the right', async () => {
    const page = await setup('type="bar"', DATA);
    const start = await ticks(page, '.ss-chart__tick-label:not(.ss-chart__tick-label--end)');
    const end = await ticks(page, '.ss-chart__tick-label--end');
    expect(Number(start[start.length - 1].replace(/,/g, ''))).toBeGreaterThanOrEqual(18000);
    expect(end[end.length - 1]).toMatch(/^\d+%$/);
    expect(Number(end[end.length - 1].replace('%', ''))).toBeLessThanOrEqual(50);
    const sides = await run<{ end: number; plot: number }>(
      page,
      `({ end: Math.min(...[...${root}.querySelectorAll('.ss-chart__tick-label--end')].map(t => +t.getAttribute('x'))), plot: (() => { const p = ${root}.querySelector('.ss-chart__plot'); return +p.getAttribute('x') + +p.getAttribute('width'); })() })`,
    );
    expect(sides.end).toBeGreaterThan(sides.plot);
  });

  it('draws a series as a line in a bar chart when the series asks', async () => {
    const page = await setup('type="bar"', DATA);
    expect(await run<number>(page, `${root}.querySelectorAll('.ss-chart__line').length`)).toBe(1);
    expect((await bars(page))[0].length).toBe(3);
  });

  it('writes the end axis values with formatEndValue in the hidden table', async () => {
    const page = await setup('type="bar"', DATA);
    const cells = await run<string[]>(page, `[...${root}.querySelectorAll('.ss-chart__table tbody tr:first-child td')].map(td => td.textContent)`);
    expect(cells).toEqual(['12,000', '12%']);
  });
});
