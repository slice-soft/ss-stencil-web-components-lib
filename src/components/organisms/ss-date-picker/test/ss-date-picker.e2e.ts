import { E2EPage } from '@stencil/core/testing';
import { axNodeByRole, emulateFocus, newTestPage, useTokens } from '../../../../test/utils';

async function picker(attrs: string, wrap = (html: string) => html) {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${wrap(`<ss-date-picker today="2026-12-01" ${attrs}></ss-date-picker>`)}`);
  await useTokens(page);
  await emulateFocus(page);
  await page.waitForChanges();
  return page;
}

const inForm = (html: string) => `<form>${html}<button type="reset">Reset</button></form>`;
const text = (page: E2EPage, index = 0) => page.evaluate(`document.querySelector('ss-date-picker').shadowRoot.querySelectorAll('.ss-date-picker__input')[${index}].value`);
const formData = (page: E2EPage) => page.evaluate(`[...new FormData(document.querySelector('form')).entries()]`);
const valid = (page: E2EPage) => page.evaluate(`document.querySelector('form').checkValidity()`);
const FLAGS = ['valueMissing', 'badInput', 'rangeUnderflow', 'rangeOverflow', 'customError'];
const flags = (page: E2EPage) => page.evaluate(`document.querySelector('ss-date-picker').getValidity().then(v => ${JSON.stringify(FLAGS)}.filter(k => v[k]))`);

async function type(page: E2EPage, value: string, index = 0) {
  const input = (await page.findAll('ss-date-picker >>> .ss-date-picker__input'))[index];
  await input.focus();
  // Select the text in place, not with Ctrl+A: on macOS that moves the caret,
  // and Backspace would erase one character instead of the whole text.
  await page.evaluate(`document.querySelector('ss-date-picker').shadowRoot.querySelectorAll('.ss-date-picker__input')[${index}].select()`);
  await page.keyboard.press('Backspace');
  await input.type(value);
  await page.keyboard.press('Tab');
  await page.waitForChanges();
}

describe('ss-date-picker typing', () => {
  it('reads what is typed in the locale order and shows it back', async () => {
    const page = await picker('locale="en-US"');
    const changes = await page.spyOnEvent('ssChange');
    await type(page, '4/3/2026');
    expect(changes).toHaveReceivedEventDetail({ value: '2026-04-03' });
    expect(await text(page)).toBe('04/03/2026');
    expect(await page.evaluate(`document.querySelector('ss-date-picker').value`)).toBe('2026-04-03');
  });

  it('keeps text that is not a date, marks it and refuses the form', async () => {
    const page = await picker('locale="es-CO" name="d"', inForm);
    await type(page, '31/02/2026');
    expect(await text(page)).toBe('31/02/2026');
    expect(await page.evaluate(`document.querySelector('ss-date-picker').shadowRoot.querySelector('.ss-date-picker__input').getAttribute('aria-invalid')`)).toBe('true');
    expect(await valid(page)).toBe(false);
    expect(await flags(page)).toEqual(['badInput']);
  });

  it('clears the value when the text is erased', async () => {
    const page = await picker('locale="es-CO" value="2026-04-03"');
    const changes = await page.spyOnEvent('ssChange');
    await type(page, '');
    expect(changes).toHaveReceivedEventDetail({ value: '' });
  });
});

describe('ss-date-picker form', () => {
  it('submits one ISO date', async () => {
    const page = await picker('name="d" value="2026-04-03"', inForm);
    expect(await formData(page)).toEqual([['d', '2026-04-03']]);
  });

  it('submits a range as two entries under its name', async () => {
    const page = await picker('name="stay" mode="range" value="2026-12-03/2026-12-07"', inForm);
    expect(await formData(page)).toEqual([
      ['stay', '2026-12-03'],
      ['stay', '2026-12-07'],
    ]);
  });

  it('reports a missing required date', async () => {
    const page = await picker('name="d" required', inForm);
    expect(await valid(page)).toBe(false);
    expect(await flags(page)).toEqual(['valueMissing']);
  });

  it('reports a date before min or after max', async () => {
    const early = await picker('name="d" min="2026-12-05" value="2026-12-01"', inForm);
    expect(await flags(early)).toEqual(['rangeUnderflow']);
    const late = await picker('name="d" max="2026-12-05" value="2026-12-09"', inForm);
    expect(await flags(late)).toEqual(['rangeOverflow']);
  });

  it('reports a range with only one end', async () => {
    const page = await picker('name="d" mode="range" locale="es-CO"', inForm);
    await type(page, '03/12/2026');
    expect(await flags(page)).toEqual(['customError']);
  });

  it('goes back to its first value on reset', async () => {
    const page = await picker('name="d" locale="es-CO" value="2026-04-03"', inForm);
    await type(page, '05/04/2026');
    await (await page.find('button[type="reset"]')).click();
    await page.waitForChanges();
    expect(await text(page)).toBe('03/04/2026');
    expect(await formData(page)).toEqual([['d', '2026-04-03']]);
  });
});

const shadowEval = (page: E2EPage, expression: string) => page.evaluate(`(() => { const root = document.querySelector('ss-date-picker').shadowRoot; return ${expression}; })()`);
const isOpen = (page: E2EPage) => shadowEval(page, `!root.querySelector('.ss-date-picker__popup').hidden`);
const focusedDay = (page: E2EPage) => shadowEval(page, `root.querySelector('ss-calendar')?.shadowRoot.activeElement?.getAttribute('data-date') ?? null`);
const focusedPart = (page: E2EPage) => shadowEval(page, `root.activeElement?.className ?? null`);

async function openCalendar(page: E2EPage) {
  await (await page.find('ss-date-picker >>> .ss-date-picker__toggle')).click();
  await page.waitForChanges();
  await new Promise(resolve => setTimeout(resolve, 50));
}

async function pick(page: E2EPage, iso: string) {
  await (await page.find(`ss-date-picker >>> ss-calendar >>> [data-date="${iso}"]`)).click();
  await page.waitForChanges();
}

describe('ss-date-picker calendar popup', () => {
  it('opens a dialog with the calendar and focuses the selected day', async () => {
    const page = await picker('locale="es-CO" value="2026-12-10"');
    await openCalendar(page);
    expect(await isOpen(page)).toBe(true);
    expect(await shadowEval(page, `root.querySelector('.ss-date-picker__toggle').getAttribute('aria-expanded')`)).toBe('true');
    expect((await axNodeByRole(page, 'dialog')).name).toBe('Choose date');
    expect(await focusedDay(page)).toBe('2026-12-10');
  });

  it('focuses today when nothing is chosen', async () => {
    const page = await picker('locale="es-CO"');
    await openCalendar(page);
    expect(await focusedDay(page)).toBe('2026-12-01');
  });

  it('closes on a choice, shows it and gives focus back to the input', async () => {
    const page = await picker('locale="es-CO"');
    const changes = await page.spyOnEvent('ssChange');
    await openCalendar(page);
    await pick(page, '2026-12-12');
    expect(await isOpen(page)).toBe(false);
    expect(await text(page)).toBe('12/12/2026');
    expect(changes).toHaveReceivedEventTimes(1);
    expect(changes).toHaveReceivedEventDetail({ value: '2026-12-12' });
    expect(await focusedPart(page)).toContain('ss-date-picker__input');
  });

  it('closes on Escape and gives focus back to the button', async () => {
    const page = await picker('locale="es-CO"');
    await openCalendar(page);
    await page.keyboard.press('Escape');
    await page.waitForChanges();
    expect(await isOpen(page)).toBe(false);
    expect(await focusedPart(page)).toContain('ss-date-picker__toggle');
  });

  it('stays open for the end of a range and fills both inputs', async () => {
    const page = await picker('locale="es-CO" mode="range"');
    const changes = await page.spyOnEvent('ssChange');
    await openCalendar(page);
    await pick(page, '2026-12-03');
    expect(await isOpen(page)).toBe(true);
    await pick(page, '2026-12-07');
    expect(await isOpen(page)).toBe(false);
    expect([await text(page, 0), await text(page, 1)]).toEqual(['03/12/2026', '07/12/2026']);
    expect(changes).toHaveReceivedEventTimes(1);
    expect(changes).toHaveReceivedEventDetail({ value: '2026-12-03/2026-12-07', start: '2026-12-03', end: '2026-12-07' });
  });

  it('drops an unfinished range when the person clicks away', async () => {
    const page = await picker('locale="es-CO" mode="range" value="2026-12-03/2026-12-07"', html => `${html}<p id="away">away</p>`);
    await openCalendar(page);
    await pick(page, '2026-12-20');
    await (await page.find('#away')).click();
    await page.waitForChanges();
    expect(await isOpen(page)).toBe(false);
    expect(await page.evaluate(`document.querySelector('ss-date-picker').value`)).toBe('2026-12-03/2026-12-07');
    await openCalendar(page);
    expect(await shadowEval(page, `[...root.querySelector('ss-calendar').shadowRoot.querySelectorAll('[aria-selected="true"]')].length`)).toBe(5);
  });

  it('closes when focus leaves it by Tab', async () => {
    const page = await picker('locale="es-CO"', html => `${html}<button id="next">next</button>`);
    await openCalendar(page);
    // Focus starts on a day, the last stop inside the calendar.
    await page.keyboard.press('Tab');
    await page.waitForChanges();
    expect(await page.evaluate(`document.activeElement.id`)).toBe('next');
    expect(await isOpen(page)).toBe(false);
  });

  it('opens from the input with Alt+ArrowDown', async () => {
    const page = await picker('locale="es-CO"');
    await (await page.find('ss-date-picker >>> .ss-date-picker__input')).focus();
    await page.keyboard.down('Alt');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.up('Alt');
    await page.waitForChanges();
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(await isOpen(page)).toBe(true);
    expect(await focusedDay(page)).toBe('2026-12-01');
  });

  it('opens above the field when there is no room below', async () => {
    const page = await picker('locale="es-CO"', html => `<div style="height: calc(100vh - 60px)"></div>${html}`);
    await openCalendar(page);
    const [popup, field] = (await shadowEval(
      page,
      `[root.querySelector('.ss-date-picker__popup').getBoundingClientRect().bottom, root.querySelector('.ss-date-picker__field').getBoundingClientRect().top]`,
    )) as number[];
    expect(popup).toBeLessThanOrEqual(field);
  });
});

describe('ss-date-picker review fixes', () => {
  it('cancels a pending range start on Escape and stays open', async () => {
    const page = await picker('locale="es-CO" mode="range"');
    await openCalendar(page);
    await pick(page, '2026-12-03');
    await page.keyboard.press('Escape');
    await page.waitForChanges();
    expect(await isOpen(page)).toBe(true);
    expect(await shadowEval(page, `root.querySelector('ss-calendar').shadowRoot.querySelectorAll('[aria-selected="true"]').length`)).toBe(0);
    await page.keyboard.press('Escape');
    await page.waitForChanges();
    expect(await isOpen(page)).toBe(false);
  });

  it('reports a range that lost an end', async () => {
    const page = await picker('locale="es-CO" mode="range" value="2026-12-03/2026-12-07"');
    const changes = await page.spyOnEvent('ssChange');
    await type(page, '', 1);
    expect(changes).toHaveReceivedEventDetail({ value: '2026-12-03/', start: '2026-12-03' });
  });

  it('keeps what was typed in one input when the other is committed', async () => {
    const page = await picker('locale="es-CO" mode="range" value="2026-12-03/2026-12-07"');
    await type(page, 'xx', 1);
    await type(page, '04/12/2026', 0);
    expect(await text(page, 1)).toBe('xx');
    expect(await flags(page)).toEqual(['badInput']);
  });

  it('empties the value when the text is not a date, as a native date input does', async () => {
    const page = await picker('locale="es-CO" value="2026-04-03" name="d"', inForm);
    const changes = await page.spyOnEvent('ssChange');
    await type(page, 'xx');
    expect(changes).toHaveReceivedEventDetail({ value: '' });
    expect(await page.evaluate(`document.querySelector('ss-date-picker').value ?? null`)).toBeNull();
    expect(await text(page)).toBe('xx');
    expect(await flags(page)).toEqual(['badInput']);
  });
});

describe('ss-date-picker unfinished work', () => {
  const marked = (page: E2EPage) => shadowEval(page, `root.querySelector('.ss-date-picker').classList.contains('ss-date-picker--invalid')`);

  it('waits for focus to leave before marking a range without an end', async () => {
    const page = await picker('locale="es-CO" mode="range" name="d"', html => `${inForm(html)}<button id="after">after</button>`);
    await type(page, '03/12/2026');
    expect(await flags(page)).toEqual(['customError']);
    expect(await marked(page)).toBe(false);
    await (await page.find('#after')).focus();
    await page.waitForChanges();
    expect(await marked(page)).toBe(true);
  });

  it('stays open and keeps the month to itself when a key moves to another month', async () => {
    const page = await picker('locale="es-CO"');
    const months = await page.spyOnEvent('ssMonthChange');
    await openCalendar(page);
    await page.keyboard.press('PageDown');
    await page.waitForChanges();
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(await isOpen(page)).toBe(true);
    expect(await focusedDay(page)).toBe('2027-01-01');
    expect(months).not.toHaveReceivedEvent();
  });

  it('closes the calendar when its fieldset is disabled', async () => {
    const page = await picker('locale="es-CO"', html => `<form><fieldset>${html}</fieldset></form>`);
    await openCalendar(page);
    await page.evaluate(`document.querySelector('fieldset').disabled = true`);
    await page.waitForChanges();
    expect(await isOpen(page)).toBe(false);
  });

  it('opens on the nearest day that can be chosen when today cannot', async () => {
    const page = await picker('locale="es-CO"');
    await page.evaluate(`document.querySelector('ss-date-picker').isDateDisabled = iso => iso <= '2026-12-02'`);
    await page.waitForChanges();
    await openCalendar(page);
    expect(await focusedDay(page)).toBe('2026-12-03');
  });

  it('reads a date typed in ISO form whatever the locale', async () => {
    const page = await picker('locale="en-US"');
    const changes = await page.spyOnEvent('ssChange');
    await type(page, '2026-12-24');
    expect(changes).toHaveReceivedEventDetail({ value: '2026-12-24' });
    expect(await text(page)).toBe('12/24/2026');
  });
});

describe('ss-date-picker calendar views', () => {
  const headings = (page: E2EPage) =>
    shadowEval(page, `[...root.querySelector('ss-calendar').shadowRoot.querySelectorAll('.ss-calendar__heading')].map(h => h.textContent.trim())`);

  it('shows two months when asked', async () => {
    const page = await picker('locale="es-CO" mode="range" months="2"');
    await openCalendar(page);
    expect(await headings(page)).toEqual(['diciembre de 2026', 'enero de 2027']);
  });

  it('stays open when Escape leaves the months grid', async () => {
    const page = await picker('locale="es-CO"');
    await openCalendar(page);
    await (await page.find('ss-date-picker >>> ss-calendar >>> .ss-calendar__heading')).click();
    await page.waitForChanges();
    expect(await headings(page)).toEqual(['2026']);
    await page.keyboard.press('Escape');
    await page.waitForChanges();
    expect(await isOpen(page)).toBe(true);
    expect(await headings(page)).toEqual(['diciembre de 2026']);
  });

  it('passes its labels for the grids on', async () => {
    const page = await picker('locale="es-CO" choose-month-label="Elegir mes"');
    await openCalendar(page);
    expect(await shadowEval(page, `root.querySelector('ss-calendar').shadowRoot.querySelector('.ss-calendar__heading').getAttribute('aria-label')`)).toBe(
      'diciembre de 2026, Elegir mes',
    );
  });
});
