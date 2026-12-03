import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';
import { contrast } from '../../../../test/contrast';

const ROWS = [
  { id: 'a', name: 'Ada', role: 'Design', tasks: 3 },
  { id: 'g', name: 'Grace', role: 'Code', tasks: 12 },
];

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'role', label: 'Role' },
  { key: 'tasks', label: 'Tasks', resizable: false },
];

async function setup(columns: unknown[], attrs = '') {
  const page = await newTestPage();
  await page.setContent(`<div style="width: 600px"><ss-table caption="Team" row-key="id" ${attrs}></ss-table></div>`);
  await useTokens(page);
  await page.$eval('ss-table', (el, cols, rows) => Object.assign(el, { columns: cols, rows }), columns, ROWS);
  await page.waitForChanges();
  return page;
}

/** Width of the n-th header cell, in whole pixels. */
const widthOf = (page: E2EPage, index: number) => page.$eval('ss-table', (el, i) => Math.round(el.querySelectorAll('thead th')[i as number].getBoundingClientRect().width), index);
const handle = async (page: E2EPage, index: number) => (await page.$$('ss-table .ss-table__resize'))[index];

describe('ss-table resizable columns', () => {
  it('gives each resizable column a named separator, and none to a column that opts out', async () => {
    const page = await setup(COLUMNS, 'resizable-columns');
    expect(await page.$$eval('ss-table .ss-table__resize', all => all.length)).toBe(2);
    expect(await axNodeNamed(page, 'separator', 'Resize column Name')).not.toBeNull();
    // A focusable separator states where it stands, before anything is resized.
    const edge = await page.$eval('ss-table .ss-table__resize', el => [el.getAttribute('aria-valuenow'), el.getAttribute('aria-valuemin')]);
    expect(edge).toEqual([String(await widthOf(page, 0)), '48']);
  });

  it('draws no separator without resizable-columns', async () => {
    const page = await setup(COLUMNS);
    expect(await page.$$eval('ss-table .ss-table__resize', all => all.length)).toBe(0);
  });

  it('starts a column at its width', async () => {
    const page = await setup([{ key: 'name', label: 'Name', width: 220 }, ...COLUMNS.slice(1)], 'resizable-columns');
    expect(await widthOf(page, 0)).toBe(220);
  });

  it('widens and narrows a column from the keyboard, never below the minimum, and reports it', async () => {
    const page = await setup(COLUMNS, 'resizable-columns');
    const resized = await page.spyOnEvent('ssColumnResize');
    const before = await widthOf(page, 0);
    await (await handle(page, 0)).focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForChanges();
    expect(await widthOf(page, 0)).toBe(before + 16);
    expect(resized).toHaveReceivedEventDetail({ key: 'name', width: before + 16 });
    expect(await page.$eval('ss-table .ss-table__resize', el => el.getAttribute('aria-valuenow'))).toBe(String(before + 16));
    for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft');
    await page.waitForChanges();
    expect(await widthOf(page, 0)).toBe(48);
  });

  it('follows the pointer while dragged, and reports once on release', async () => {
    const page = await setup(COLUMNS, 'resizable-columns');
    const resized = await page.spyOnEvent('ssColumnResize');
    const before = await widthOf(page, 1);
    const box = await (await handle(page, 1)).boundingBox();
    const x = box!.x + box!.width / 2;
    const y = box!.y + box!.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 20, y);
    await page.mouse.move(x + 40, y);
    await page.waitForChanges();
    expect(await widthOf(page, 1)).toBe(before + 40);
    expect(resized).not.toHaveReceivedEvent();
    await page.mouse.up();
    await page.waitForChanges();
    expect(resized).toHaveReceivedEventTimes(1);
    expect(resized).toHaveReceivedEventDetail({ key: 'role', width: before + 40 });
  });

  it('keeps the other columns where they were when one is resized', async () => {
    const page = await setup(COLUMNS, 'resizable-columns');
    const others = [await widthOf(page, 1), await widthOf(page, 2)];
    await (await handle(page, 0)).focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForChanges();
    expect([await widthOf(page, 1), await widthOf(page, 2)]).toEqual(others);
  });
});

describe('ss-table selected rows', () => {
  it('tints a selected row, and its text stays legible', async () => {
    const page = await setup(COLUMNS, 'selectable');
    await page.$eval('ss-table', el => Object.assign(el, { selected: ['g'] }));
    await page.waitForChanges();
    // Each color as the pixel it paints over white (the row's tint is translucent).
    const colors = (await page.evaluate(`(() => {
      const context = document.createElement('canvas').getContext('2d');
      const rgb = color => {
        context.fillStyle = 'white';
        context.fillRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
        return 'rgb(' + r + ', ' + g + ', ' + b + ')';
      };
      return [...document.querySelectorAll('ss-table tbody tr')].map(row => ({
        bg: rgb(getComputedStyle(row).backgroundColor),
        fg: rgb(getComputedStyle(row.querySelectorAll('td')[1]).color),
      }));
    })()`)) as { bg: string; fg: string }[];
    const [plain, selected] = colors;
    expect(selected.bg).not.toBe(plain.bg);
    expect(contrast(selected.fg, selected.bg)).toBeGreaterThanOrEqual(4.5);
  });
});
