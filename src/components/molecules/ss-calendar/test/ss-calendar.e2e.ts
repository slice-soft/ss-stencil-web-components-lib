import { axNodeByRole, axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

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

describe('ss-calendar range by hand', () => {
  const RANGE = 'mode="range"';

  it('previews the days between the start and the day under the pointer', async () => {
    const page = await calendar(RANGE);
    await (await page.find('ss-calendar >>> [data-date="2026-12-03"]')).click();
    await (await page.find('ss-calendar >>> [data-date="2026-12-06"]')).hover();
    await page.waitForChanges();
    expect(
      await page.evaluate(`[...document.querySelector('ss-calendar').shadowRoot.querySelectorAll('.ss-calendar__day--preview')].map(c => c.getAttribute('data-date'))`),
    ).toEqual(['2026-12-04', '2026-12-05', '2026-12-06']);
  });

  it('previews up to the focused day from the keyboard', async () => {
    const page = await from('2026-12-03', RANGE);
    await press(page, 'Enter', 'ArrowRight', 'ArrowRight');
    expect(
      await page.evaluate(`[...document.querySelector('ss-calendar').shadowRoot.querySelectorAll('.ss-calendar__day--preview')].map(c => c.getAttribute('data-date'))`),
    ).toEqual(['2026-12-04', '2026-12-05']);
  });

  it('cancels a pending start with Escape and keeps the Escape to itself', async () => {
    const page = await from('2026-12-03', RANGE);
    await page.evaluate(`window.escapes = 0; document.addEventListener('keydown', e => { if (e.key === 'Escape') window.escapes++; })`);
    await press(page, 'Enter', 'Escape');
    expect(await page.evaluate(`window.escapes`)).toBe(0);
    expect(await page.evaluate(`document.querySelector('ss-calendar').shadowRoot.querySelectorAll('[aria-selected="true"]').length`)).toBe(0);
    await press(page, 'Escape');
    expect(await page.evaluate(`window.escapes`)).toBe(1);
  });
});

describe('ss-calendar colors', () => {
  const dayStyle = (page: Awaited<ReturnType<typeof calendar>>, iso: string, property: string) =>
    page.evaluate(`getComputedStyle(document.querySelector('ss-calendar').shadowRoot.querySelector('[data-date="${iso}"]')).${property}`);

  it('tints a range so it never looks like a hovered day', async () => {
    const page = await calendar('mode="range" value="2026-12-03/2026-12-07"');
    await useTokens(page);
    await page.waitForChanges();
    const inRange = await dayStyle(page, '2026-12-05', 'backgroundColor');
    await (await page.find('ss-calendar >>> [data-date="2026-12-20"]')).hover();
    const hovered = await dayStyle(page, '2026-12-20', 'backgroundColor');
    const background = await page.evaluate(
      `(() => { const probe = document.createElement('i'); probe.style.color = 'var(--ss-color-background)'; document.body.append(probe); return getComputedStyle(probe).color; })()`,
    );
    expect(inRange).not.toBe(hovered);
    expect(inRange).not.toBe(background);
    expect(inRange).not.toBe('rgba(0, 0, 0, 0)');
  });

  it('keeps the ring of today inside the fill when today is chosen', async () => {
    const page = await calendar('value="2026-12-01"');
    await useTokens(page);
    await page.waitForChanges();
    const ring = await dayStyle(page, '2026-12-01', 'boxShadow');
    const foreground = await page.evaluate(
      `(() => { const probe = document.createElement('i'); probe.style.color = 'var(--ss-calendar-today-selected-ring-color)'; document.body.append(probe); return getComputedStyle(probe).color; })()`,
    );
    expect(ring).toContain(foreground);
  });
});
