import { axNodeByRole, axNodeNamed, newTestPage } from '../../../../test/utils';

const BASE = 'today="2026-12-01" locale="es-CO" first-day-of-week="1"';

async function calendar(attrs = '', base = BASE) {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8"><ss-calendar ${base} ${attrs}></ss-calendar>`);
  await page.waitForChanges();
  return page;
}

describe('ss-calendar accessibility', () => {
  it('is a grid named by its month', async () => {
    const page = await calendar();
    expect((await axNodeByRole(page, 'grid')).name).toBe('diciembre de 2026');
  });

  it('names each day with its full date and reports the selected one', async () => {
    const page = await calendar('value="2026-12-10"');
    const day = await axNodeNamed(page, 'gridcell', 'jueves, 10 de diciembre de 2026');
    expect(day?.selected).toBe(true);
    const other = await axNodeNamed(page, 'gridcell', 'viernes, 11 de diciembre de 2026');
    expect(other?.selected).toBe(false);
  });

  it('reports a day that cannot be chosen as disabled', async () => {
    const page = await calendar('min="2026-12-05"');
    expect((await axNodeNamed(page, 'gridcell', 'viernes, 4 de diciembre de 2026'))?.disabled).toBe(true);
  });
});

const focused = (page: Awaited<ReturnType<typeof calendar>>) => page.evaluate(`document.querySelector('ss-calendar').shadowRoot.activeElement?.getAttribute('data-date') ?? null`);
const heading = (page: Awaited<ReturnType<typeof calendar>>) =>
  page.evaluate(`document.querySelector('ss-calendar').shadowRoot.querySelector('.ss-calendar__heading').textContent`);

async function from(iso: string, attrs = '', base = BASE) {
  const page = await calendar(attrs, base);
  await page.evaluate(`document.querySelector('ss-calendar').focusDate('${iso}')`);
  await page.waitForChanges();
  return page;
}

async function press(page: Awaited<ReturnType<typeof calendar>>, ...keys: string[]) {
  for (const key of keys) {
    const [modifier, name] = key.includes('+') ? key.split('+') : [null, key];
    if (modifier) await page.keyboard.down(modifier as 'Shift');
    await page.keyboard.press(name as 'Enter');
    if (modifier) await page.keyboard.up(modifier as 'Shift');
  }
  await page.waitForChanges();
}

describe('ss-calendar keyboard', () => {
  it('focuses the day it is asked to', async () => {
    expect(await focused(await from('2026-12-10'))).toBe('2026-12-10');
  });

  it('moves by day and by week', async () => {
    const page = await from('2026-12-10');
    await press(page, 'ArrowRight');
    expect(await focused(page)).toBe('2026-12-11');
    await press(page, 'ArrowDown');
    expect(await focused(page)).toBe('2026-12-18');
    await press(page, 'ArrowUp', 'ArrowUp', 'ArrowLeft');
    expect(await focused(page)).toBe('2026-12-03');
  });

  it('crosses into the next month and shows it', async () => {
    const page = await from('2026-12-31');
    const months = await page.spyOnEvent('ssMonthChange');
    await press(page, 'ArrowRight');
    expect(await focused(page)).toBe('2027-01-01');
    expect(await heading(page)).toBe('enero de 2027');
    expect(months).toHaveReceivedEventDetail({ month: '2027-01' });
  });

  it('moves by month and by year, keeping the day inside the month', async () => {
    const page = await from('2026-03-31');
    await press(page, 'PageUp');
    expect(await focused(page)).toBe('2026-02-28');
    const leap = await from('2024-02-29');
    await press(leap, 'Shift+PageDown');
    expect(await focused(leap)).toBe('2025-02-28');
  });

  it('goes to the start and end of the week where the week starts', async () => {
    const monday = await from('2026-12-10');
    await press(monday, 'Home');
    expect(await focused(monday)).toBe('2026-12-07');
    await press(monday, 'End');
    expect(await focused(monday)).toBe('2026-12-13');
    const sunday = await from('2026-12-10', 'first-day-of-week="0"', 'today="2026-12-01" locale="es-CO"');
    await press(sunday, 'Home');
    expect(await focused(sunday)).toBe('2026-12-06');
  });

  it('never leaves min and max', async () => {
    const page = await from('2026-12-31', 'max="2026-12-31" min="2026-12-05"');
    await press(page, 'ArrowRight', 'PageDown');
    expect(await focused(page)).toBe('2026-12-31');
    await press(page, 'PageUp');
    expect(await focused(page)).toBe('2026-12-05');
  });

  it('chooses the focused day with Enter or Space', async () => {
    const page = await from('2026-12-10');
    const changes = await page.spyOnEvent('ssChange');
    await press(page, 'Enter');
    expect(changes).toHaveReceivedEventDetail({ value: '2026-12-10' });
    await press(page, 'ArrowRight', 'Space');
    expect(await page.evaluate(`document.querySelector('ss-calendar').value`)).toBe('2026-12-11');
  });

  it('keeps a single day in the tab order as focus moves', async () => {
    const page = await from('2026-12-10');
    await press(page, 'ArrowRight', 'ArrowDown');
    expect(await page.evaluate(`[...document.querySelector('ss-calendar').shadowRoot.querySelectorAll('[tabindex="0"]')].map(c => c.getAttribute('data-date'))`)).toEqual([
      '2026-12-18',
    ]);
  });
});
