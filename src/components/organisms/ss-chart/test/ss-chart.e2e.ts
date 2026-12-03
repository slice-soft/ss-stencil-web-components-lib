import type { E2EPage } from '@stencil/core/testing';
import { axNodeByRole, emulateFocus, newTestPage, useTokens } from '../../../../test/utils';

const DATA = `{
  labels: ['Jan', 'Feb', 'Mar', 'Apr'],
  series: [
    { name: 'Sales', values: [1200, 1800, 1500, 2100] },
    { name: 'Costs', values: [800, 900, null, 1000] },
  ],
}`;

async function setup(attrs = '', data = DATA, width = 480) {
  const page = await newTestPage();
  await page.setContent(
    `<meta charset="utf-8"><div lang="en" style="width:${width}px"><ss-chart label="Sales and costs" ${attrs}></ss-chart></div><button id="after">after</button>`,
  );
  await useTokens(page);
  await emulateFocus(page);
  await page.evaluate(`Object.assign(document.querySelector('ss-chart'), ${data})`);
  await page.waitForChanges();
  await new Promise(resolve => setTimeout(resolve, 50));
  await page.waitForChanges();
  return page;
}

const root = `document.querySelector('ss-chart').shadowRoot`;
const run = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const tooltip = (page: E2EPage) =>
  run<string | null>(
    page,
    `(() => { const t = ${root}.querySelector('.ss-chart__tooltip'); return t && !t.hidden ? [...t.querySelectorAll('[data-text]')].map(e => e.textContent.trim()).join(' ') : null; })()`,
  );

describe('ss-chart drawing', () => {
  it('draws a line per series, broken where a value is missing', async () => {
    const page = await setup();
    const paths = await run<string[]>(page, `[...${root}.querySelectorAll('.ss-chart__line')].map(p => p.getAttribute('d'))`);
    expect(paths.length).toBe(2);
    expect((paths[1].match(/M/g) ?? []).length).toBe(2);
  });

  it('draws a bar per value with type="bar", skipping missing ones', async () => {
    const page = await setup('type="bar"');
    expect(await run(page, `${root}.querySelectorAll('.ss-chart__bar').length`)).toBe(7);
  });

  it('labels the value axis with round numbers in the page language', async () => {
    const page = await setup();
    const ticks = await run<string[]>(page, `[...${root}.querySelectorAll('.ss-chart__tick-label')].map(t => t.textContent)`);
    expect(ticks[0]).toBe('0');
    expect(ticks[ticks.length - 1]).toBe('2,500');
  });

  it('names each category under the plot', async () => {
    const page = await setup();
    expect(await run(page, `[...${root}.querySelectorAll('.ss-chart__category')].map(t => t.textContent)`)).toEqual(['Jan', 'Feb', 'Mar', 'Apr']);
  });

  it('fills the width it is given, and follows it', async () => {
    const page = await setup();
    expect(await run(page, `Math.round(${root}.querySelector('svg').getBoundingClientRect().width)`)).toBe(480);
    await page.evaluate(`document.querySelector('div').style.width = '320px'`);
    await new Promise(resolve => setTimeout(resolve, 100));
    await page.waitForChanges();
    expect(await run(page, `Math.round(${root}.querySelector('svg').getBoundingClientRect().width)`)).toBe(320);
    expect(await run(page, `${root}.querySelector('svg').getAttribute('viewBox')`)).toMatch(/^0 0 320 /);
  });

  it('shows a legend for several series only', async () => {
    const page = await setup();
    expect(await run(page, `[...${root}.querySelectorAll('.ss-chart__legend-item')].map(i => i.textContent.trim())`)).toEqual(['Sales', 'Costs']);
    const single = await setup('', `{ labels: ['a', 'b'], series: [{ name: 'Only', values: [1, 2] }] }`);
    expect(await run(single, `${root}.querySelectorAll('.ss-chart__legend-item').length`)).toBe(0);
  });
});

describe('ss-chart reading', () => {
  it('is an image named by its label, with the data in a table for assistive technology', async () => {
    const page = await setup();
    expect((await axNodeByRole(page, 'image')).name).toBe('Sales and costs');
    expect(await run(page, `[...${root}.querySelectorAll('.ss-chart__table tbody tr')].map(r => [...r.cells].map(c => c.textContent.trim()).join(' '))`)).toEqual([
      'Jan 1,200 800',
      'Feb 1,800 900',
      'Mar 1,500 –',
      'Apr 2,100 1,000',
    ]);
  });

  it('shows the values of a category under the pointer', async () => {
    const page = await setup();
    const box = await run<{ x: number; y: number; width: number; height: number }>(
      page,
      `(() => { const r = ${root}.querySelector('.ss-chart__plot').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
    );
    await page.mouse.move(box.x + box.width * 0.375, box.y + box.height / 2);
    await page.waitForChanges();
    expect(await tooltip(page)).toBe('Feb Sales 1,800 Costs 900');
    await page.mouse.move(box.x + box.width + 50, box.y - 50);
    await page.waitForChanges();
    expect(await tooltip(page)).toBeNull();
  });

  it('steps through categories with the arrow keys and says each', async () => {
    const page = await setup();
    await page.focus('ss-chart');
    await page.keyboard.press('ArrowRight');
    await page.waitForChanges();
    expect(await tooltip(page)).toBe('Jan Sales 1,200 Costs 800');
    await page.keyboard.press('End');
    await page.waitForChanges();
    expect(await tooltip(page)).toBe('Apr Sales 2,100 Costs 1,000');
    expect(await run(page, `${root}.querySelector('[role=status]').textContent.trim()`)).toBe('Apr: Sales 2,100, Costs 1,000');
    await page.keyboard.press('ArrowLeft');
    await page.waitForChanges();
    expect(await tooltip(page)).toBe('Mar Sales 1,500 Costs –');
    await page.focus('#after');
    await page.waitForChanges();
    expect(await tooltip(page)).toBeNull();
  });

  it('formats values with the function it is given', async () => {
    const page = await setup();
    await page.evaluate(`document.querySelector('ss-chart').formatValue = v => '$' + v`);
    await page.waitForChanges();
    expect(await run(page, `${root}.querySelector('.ss-chart__table tbody tr td').textContent`)).toBe('$1200');
  });
});

describe('ss-chart lone values', () => {
  it('marks a value with no neighbour, which a line alone would not show', async () => {
    const page = await setup('', `{ labels: ['a', 'b', 'c', 'd'], series: [{ name: 'S', values: [1, null, 3, null] }] }`);
    expect(await run(page, `${root}.querySelectorAll('.ss-chart__point--lone').length`)).toBe(2);
  });
});
