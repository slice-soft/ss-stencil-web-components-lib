import { newSpecPage } from '@stencil/core/testing';
import { SsCalendar } from '../ss-calendar';

const BASE = 'today="2026-12-01" locale="es-CO" first-day-of-week="1"';

async function calendar(attrs: string, setup?: (el: HTMLElement) => void) {
  const page = await newSpecPage({ components: [SsCalendar], html: `<ss-calendar ${attrs}></ss-calendar>` });
  if (setup) {
    setup(page.root as HTMLElement);
    await page.waitForChanges();
  }
  const shadow = page.root!.shadowRoot!;
  const cell = (iso: string) => shadow.querySelector<HTMLElement>(`[data-date="${iso}"]`)!;
  return { page, root: page.root as HTMLElement & { value?: string; month?: string }, shadow, cell };
}

describe('ss-calendar month', () => {
  it('names the month and the weekdays in the locale', async () => {
    const { shadow } = await calendar(BASE);
    expect(shadow.querySelector('.ss-calendar__heading')!.textContent).toBe('diciembre de 2026');
    const first = shadow.querySelector('th')!;
    const monday = new Intl.DateTimeFormat('es-CO', { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 11, 7)));
    expect(first.textContent).toBe(monday);
    expect(first.getAttribute('abbr')).toBe('lunes');
  });

  it('always draws six weeks, with only the days of the month', async () => {
    const { shadow } = await calendar(BASE);
    expect(shadow.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
    expect(shadow.querySelectorAll('[data-date]')).toHaveLength(31);
  });

  it('starts the week where the locale does when nobody says', async () => {
    const { shadow } = await calendar('today="2026-12-01" locale="de-DE"');
    expect(shadow.querySelector('th')!.getAttribute('abbr')).toBe('Montag');
  });

  it('names every day with its full date', async () => {
    const { cell } = await calendar(BASE);
    expect(cell('2026-12-01').getAttribute('aria-label')).toBe('martes, 1 de diciembre de 2026');
  });

  it('shows the month of the value before the month of today', async () => {
    const { shadow } = await calendar(`${BASE} value="2027-03-10"`);
    expect(shadow.querySelector('.ss-calendar__heading')!.textContent).toBe('marzo de 2027');
  });

  it('shows the month it is told to', async () => {
    const { shadow } = await calendar(`${BASE} month="2026-06"`);
    expect(shadow.querySelector('.ss-calendar__heading')!.textContent).toBe('junio de 2026');
  });
});

describe('ss-calendar state', () => {
  it('marks today and the selected day', async () => {
    const { cell, shadow } = await calendar(`${BASE} value="2026-12-10"`);
    expect(cell('2026-12-01').getAttribute('aria-current')).toBe('date');
    expect(cell('2026-12-10').getAttribute('aria-selected')).toBe('true');
    expect(shadow.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
  });

  it('treats an unreadable value as empty', async () => {
    const { shadow } = await calendar(`${BASE} value="2026-02-30"`);
    expect(shadow.querySelectorAll('[aria-selected="true"]')).toHaveLength(0);
  });

  it('disables days outside min and max and the ones the shell rejects', async () => {
    const { cell } = await calendar(`${BASE} min="2026-12-05" max="2026-12-20"`, el => {
      (el as unknown as { isDateDisabled: (iso: string) => boolean }).isDateDisabled = iso => iso === '2026-12-10';
    });
    expect(cell('2026-12-04').getAttribute('aria-disabled')).toBe('true');
    expect(cell('2026-12-21').getAttribute('aria-disabled')).toBe('true');
    expect(cell('2026-12-10').getAttribute('aria-disabled')).toBe('true');
    expect(cell('2026-12-11').getAttribute('aria-disabled')).toBeNull();
  });

  it('has exactly one day in the tab order: the selected one', async () => {
    const { cell, shadow } = await calendar(`${BASE} value="2026-12-10"`);
    expect(shadow.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(cell('2026-12-10').getAttribute('tabindex')).toBe('0');
  });

  it('puts today in the tab order when nothing is selected', async () => {
    const { cell } = await calendar(BASE);
    expect(cell('2026-12-01').getAttribute('tabindex')).toBe('0');
  });
});

describe('ss-calendar choosing', () => {
  it('chooses a day on click and reports it', async () => {
    const { root, cell, page } = await calendar(`${BASE} x-id="due"`);
    const spy = jest.fn();
    root.addEventListener('ssChange', spy);
    cell('2026-12-12').click();
    await page.waitForChanges();
    expect(spy.mock.calls[0][0].detail).toEqual({ xId: 'due', value: '2026-12-12' });
    expect(root.value).toBe('2026-12-12');
    expect(cell('2026-12-12').getAttribute('aria-selected')).toBe('true');
  });

  it('ignores a click on a disabled day', async () => {
    const { root, cell, page } = await calendar(`${BASE} min="2026-12-05"`);
    const spy = jest.fn();
    root.addEventListener('ssChange', spy);
    cell('2026-12-04').click();
    await page.waitForChanges();
    expect(spy).not.toHaveBeenCalled();
    expect(root.value).toBeUndefined();
  });
});

describe('ss-calendar months', () => {
  it('moves a month back and forth and reports it', async () => {
    const { root, shadow, page } = await calendar(BASE);
    const spy = jest.fn();
    root.addEventListener('ssMonthChange', spy);
    shadow.querySelector<HTMLButtonElement>('.ss-calendar__nav--previous')!.click();
    await page.waitForChanges();
    expect(shadow.querySelector('.ss-calendar__heading')!.textContent).toBe('noviembre de 2026');
    expect(spy.mock.calls[0][0].detail).toEqual({ xId: undefined, month: '2026-11' });
    shadow.querySelector<HTMLButtonElement>('.ss-calendar__nav--next')!.click();
    shadow.querySelector<HTMLButtonElement>('.ss-calendar__nav--next')!.click();
    await page.waitForChanges();
    expect(root.month).toBe('2027-01');
  });

  it('names the month buttons with their labels', async () => {
    const { shadow } = await calendar(`${BASE} previous-month-label="Mes anterior"`);
    expect(shadow.querySelector('.ss-calendar__nav--previous')!.getAttribute('aria-label')).toBe('Mes anterior');
    expect(shadow.querySelector('.ss-calendar__nav--next')!.getAttribute('aria-label')).toBe('Next month');
  });

  it('cannot move past min or max', async () => {
    const { shadow } = await calendar(`${BASE} min="2026-12-05" max="2026-12-31"`);
    expect(shadow.querySelector('.ss-calendar__nav--previous')!.hasAttribute('disabled')).toBe(true);
    expect(shadow.querySelector('.ss-calendar__nav--next')!.hasAttribute('disabled')).toBe(true);
  });

  it('labels the grid by its heading', async () => {
    const { shadow } = await calendar(BASE);
    const grid = shadow.querySelector('[role="grid"]')!;
    expect(shadow.getElementById(grid.getAttribute('aria-labelledby')!)!.textContent).toBe('diciembre de 2026');
  });
});

describe('ss-calendar range', () => {
  const RANGE = `${BASE} mode="range"`;

  it('completes a range with the second choice and reports both ends', async () => {
    const { root, cell, page } = await calendar(RANGE);
    const spy = jest.fn();
    root.addEventListener('ssChange', spy);
    cell('2026-12-03').click();
    await page.waitForChanges();
    expect(spy).not.toHaveBeenCalled();
    cell('2026-12-07').click();
    await page.waitForChanges();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0].detail).toEqual({ xId: undefined, value: '2026-12-03/2026-12-07', start: '2026-12-03', end: '2026-12-07' });
    expect(root.value).toBe('2026-12-03/2026-12-07');
  });

  it('takes an earlier second choice as a new start', async () => {
    const { root, cell, page } = await calendar(RANGE);
    const spy = jest.fn();
    root.addEventListener('ssChange', spy);
    cell('2026-12-07').click();
    await page.waitForChanges();
    cell('2026-12-03').click();
    await page.waitForChanges();
    expect(spy).not.toHaveBeenCalled();
    cell('2026-12-04').click();
    await page.waitForChanges();
    expect(spy.mock.calls[0][0].detail.value).toBe('2026-12-03/2026-12-04');
  });

  it('makes a one-day range from the same day twice', async () => {
    const { root, cell, page } = await calendar(RANGE);
    cell('2026-12-05').click();
    await page.waitForChanges();
    cell('2026-12-05').click();
    await page.waitForChanges();
    expect(root.value).toBe('2026-12-05/2026-12-05');
  });

  it('selects every day of the range and marks its ends', async () => {
    const { shadow, cell } = await calendar(`${RANGE} value="2026-12-03/2026-12-07"`);
    expect(Array.from(shadow.querySelectorAll('[aria-selected="true"]')).map(c => c.getAttribute('data-date'))).toEqual([
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
    ]);
    expect(cell('2026-12-03').classList.contains('ss-calendar__day--range-start')).toBe(true);
    expect(cell('2026-12-07').classList.contains('ss-calendar__day--range-end')).toBe(true);
    expect(cell('2026-12-05').classList.contains('ss-calendar__day--in-range')).toBe(true);
  });

  it('shows the month where the range starts', async () => {
    const { shadow } = await calendar(`${RANGE} value="2027-02-27/2027-03-02"`);
    expect(shadow.querySelector('.ss-calendar__heading')!.textContent).toBe('febrero de 2027');
  });

  it('shows the pending start alone while the end is chosen', async () => {
    const { shadow, cell, page } = await calendar(`${RANGE} value="2026-12-03/2026-12-07"`);
    cell('2026-12-10').click();
    await page.waitForChanges();
    expect(Array.from(shadow.querySelectorAll('[aria-selected="true"]')).map(c => c.getAttribute('data-date'))).toEqual(['2026-12-10']);
  });
});
