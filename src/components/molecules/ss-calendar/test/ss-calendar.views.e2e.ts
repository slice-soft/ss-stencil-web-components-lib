import type { E2EPage } from '@stencil/core/testing';
import { axNodeByRole, emulateFocus, newTestPage, useTokens } from '../../../../test/utils';

const BASE = 'today="2026-12-01" locale="es-CO" first-day-of-week="1"';

async function calendar(attrs = '') {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8"><ss-calendar ${BASE} ${attrs}></ss-calendar>`);
  await useTokens(page);
  await emulateFocus(page);
  await page.waitForChanges();
  return page;
}

const root = `document.querySelector('ss-calendar').shadowRoot`;
const run = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const headings = (page: E2EPage) => run<string[]>(page, `[...${root}.querySelectorAll('.ss-calendar__heading')].map(h => h.textContent.trim())`);
const cells = (page: E2EPage) => run<string[]>(page, `[...${root}.querySelectorAll('.ss-calendar__pick')].map(c => c.textContent.trim())`);
const focused = (page: E2EPage) => run<string | null>(page, `${root}.activeElement?.getAttribute('data-date') ?? ${root}.activeElement?.getAttribute('data-pick') ?? null`);
const selectedPick = (page: E2EPage) => run<string[]>(page, `[...${root}.querySelectorAll('.ss-calendar__pick[aria-selected="true"]')].map(c => c.getAttribute('data-pick'))`);

async function press(page: E2EPage, ...keys: string[]) {
  for (const key of keys) await page.keyboard.press(key as Parameters<E2EPage['keyboard']['press']>[0]);
  await page.waitForChanges();
}

async function click(page: E2EPage, selector: string) {
  await (await page.find(`ss-calendar >>> ${selector}`)).click();
  await page.waitForChanges();
}

describe('ss-calendar month and year views', () => {
  it('opens the months of the shown year from the heading, the shown month chosen', async () => {
    const page = await calendar();
    await click(page, '.ss-calendar__heading');
    expect(await headings(page)).toEqual(['2026']);
    expect((await cells(page)).length).toBe(12);
    expect(await selectedPick(page)).toEqual(['2026-12']);
    expect(await focused(page)).toBe('2026-12');
    expect((await axNodeByRole(page, 'grid')).name).toBe('2026');
  });

  it('goes back to the days of the month it is given', async () => {
    const page = await calendar();
    const months = await page.spyOnEvent('ssMonthChange');
    await click(page, '.ss-calendar__heading');
    await click(page, '[data-pick="2026-03"]');
    expect(await headings(page)).toEqual(['marzo de 2026']);
    expect(months).toHaveReceivedEventDetail({ month: '2026-03' });
    expect(await focused(page)).toMatch(/^2026-03-/);
  });

  it('opens a dozen years from the months heading, and steps a dozen at a time', async () => {
    const page = await calendar();
    await click(page, '.ss-calendar__heading');
    await click(page, '.ss-calendar__heading');
    expect(await headings(page)).toEqual(['2016 – 2027']);
    expect(await selectedPick(page)).toEqual(['2026']);
    await click(page, '.ss-calendar__nav--next');
    expect(await headings(page)).toEqual(['2028 – 2039']);
    await click(page, '[data-pick="2030"]');
    expect(await headings(page)).toEqual(['2030']);
    await click(page, '[data-pick="2030-06"]');
    expect(await headings(page)).toEqual(['junio de 2030']);
  });

  it('moves through months with the arrows and chooses with Enter', async () => {
    const page = await calendar();
    await click(page, '.ss-calendar__heading');
    await press(page, 'ArrowLeft', 'ArrowUp');
    expect(await focused(page)).toBe('2026-08');
    await press(page, 'Enter');
    expect(await headings(page)).toEqual(['agosto de 2026']);
  });

  it('goes back to the days with Escape, keeping the Escape to itself', async () => {
    const page = await calendar();
    await page.evaluate(`window.escaped = 0; document.addEventListener('keydown', e => e.key === 'Escape' && window.escaped++)`);
    await click(page, '.ss-calendar__heading');
    await press(page, 'Escape');
    expect(await headings(page)).toEqual(['diciembre de 2026']);
    expect(await run(page, 'window.escaped')).toBe(0);
    expect(await focused(page)).toBe('2026-12-01');
  });

  it('disables months outside min and max', async () => {
    const page = await calendar('min="2026-03-15" max="2026-10-02"');
    await click(page, '.ss-calendar__heading');
    expect(await run(page, `[...${root}.querySelectorAll('.ss-calendar__pick[aria-disabled="true"]')].map(c => c.getAttribute('data-pick'))`)).toEqual([
      '2026-01',
      '2026-02',
      '2026-11',
      '2026-12',
    ]);
  });
});

describe('ss-calendar two months', () => {
  it('shows the month and the next one, each a grid named by its month', async () => {
    const page = await calendar('months="2"');
    expect(await headings(page)).toEqual(['diciembre de 2026', 'enero de 2027']);
    expect(await run(page, `${root}.querySelectorAll('[role=grid]').length`)).toBe(2);
    expect(await run(page, `[...${root}.querySelectorAll('.ss-calendar__nav')].map(n => n.className.includes('previous') ? 'previous' : 'next')`)).toEqual(['previous', 'next']);
  });

  it('keeps one tab stop across both months', async () => {
    const page = await calendar('months="2"');
    expect(await run(page, `${root}.querySelectorAll('[data-date][tabindex="0"]').length`)).toBe(1);
  });

  it('moves into the second month without moving the months', async () => {
    const page = await calendar('months="2"');
    await page.evaluate(`document.querySelector('ss-calendar').focusDate('2026-12-31')`);
    await page.waitForChanges();
    await press(page, 'ArrowRight');
    expect(await focused(page)).toBe('2027-01-01');
    expect(await headings(page)).toEqual(['diciembre de 2026', 'enero de 2027']);
  });

  it('moves the months by one when focus leaves the last shown', async () => {
    const page = await calendar('months="2"');
    await page.evaluate(`document.querySelector('ss-calendar').focusDate('2027-01-31')`);
    await page.waitForChanges();
    await press(page, 'ArrowRight');
    expect(await focused(page)).toBe('2027-02-01');
    expect(await headings(page)).toEqual(['enero de 2027', 'febrero de 2027']);
  });

  it('previews a range across both months', async () => {
    const page = await calendar('months="2" mode="range"');
    await click(page, '[data-date="2026-12-28"]');
    await (await page.find('ss-calendar >>> [data-date="2027-01-03"]')).hover();
    await page.waitForChanges();
    expect(await run(page, `${root}.querySelectorAll('.ss-calendar__day--preview').length`)).toBe(6);
  });
});
