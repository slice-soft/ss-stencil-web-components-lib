import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, emulateFocus, newTestPage, useTokens } from '../../../../test/utils';

async function picker(attrs: string) {
  const page = await newTestPage();
  await page.setContent(
    `<meta charset="utf-8"><form><ss-date-picker today="2026-12-01" locale="es-CO" name="at" time ${attrs}></ss-date-picker></form><button id="after">after</button>`,
  );
  await useTokens(page);
  await emulateFocus(page);
  await page.waitForChanges();
  return page;
}

const root = `document.querySelector('ss-date-picker').shadowRoot`;
const run = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const value = (page: E2EPage) => run<string | null>(page, `document.querySelector('ss-date-picker').value ?? null`);
const formData = (page: E2EPage) => run<string[][]>(page, `[...new FormData(document.querySelector('form')).entries()]`);
const flags = (page: E2EPage) =>
  run<string[]>(page, `document.querySelector('ss-date-picker').getValidity().then(v => ['valueMissing', 'badInput', 'customError'].filter(k => v[k]))`);
const timeText = (page: E2EPage) => run<string>(page, `${root}.querySelector('.ss-date-picker__time').value`);
const dateText = (page: E2EPage) => run<string>(page, `${root}.querySelector('.ss-date-picker__input').value`);

/** Types a date the way a person does: select the text, type, leave. */
async function typeDate(page: E2EPage, text: string) {
  const input = await page.find('ss-date-picker >>> .ss-date-picker__input');
  await input.focus();
  await page.evaluate(`${root}.querySelector('.ss-date-picker__input').select()`);
  await page.keyboard.press('Backspace');
  await input.type(text);
  await page.keyboard.press('Tab');
  await page.waitForChanges();
}

/** A time input's segments depend on the locale's clock: set it as the browser does after typing. */
async function setTime(page: E2EPage, time: string) {
  await page.evaluate(`(() => {
    const input = ${root}.querySelector('.ss-date-picker__time');
    input.value = '${time}';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await page.waitForChanges();
}

describe('ss-date-picker with time', () => {
  it('adds a time input, named, next to the date', async () => {
    const page = await picker('');
    expect(await run<string>(page, `${root}.querySelector('.ss-date-picker__time').type`)).toBe('time');
    // Chrome's role for a time input; its segments are spinbuttons inside it.
    expect(await axNodeNamed(page, 'InputTime', 'Time')).not.toBeNull();
  });

  it('takes a date and a time as one value, YYYY-MM-DDTHH:mm, and submits it', async () => {
    const page = await picker('');
    const changes = await page.spyOnEvent('ssChange');
    await typeDate(page, '03/04/2026');
    await setTime(page, '09:30');
    expect(await value(page)).toBe('2026-04-03T09:30');
    expect(await formData(page)).toEqual([['at', '2026-04-03T09:30']]);
    expect(changes).toHaveReceivedEventDetail({ value: '2026-04-03T09:30' });
  });

  it('has no value until both are there, keeps the date typed, and calls it unfinished', async () => {
    const page = await picker('');
    await typeDate(page, '03/04/2026');
    expect(await value(page)).toBeNull();
    expect(await dateText(page)).toBe('03/04/2026');
    expect(await flags(page)).toEqual(['customError']);
    await setTime(page, '18:05');
    expect(await value(page)).toBe('2026-04-03T18:05');
    expect(await flags(page)).toEqual([]);
  });

  it('shows a value it is given in both inputs', async () => {
    const page = await picker('value="2026-04-03T09:30"');
    expect(await dateText(page)).toBe('03/04/2026');
    expect(await timeText(page)).toBe('09:30');
    expect(await formData(page)).toEqual([['at', '2026-04-03T09:30']]);
  });

  it('keeps the time when the date is chosen in the calendar, and gives the calendar the date alone', async () => {
    const page = await picker('value="2026-12-10T07:15"');
    expect(await run<string>(page, `(() => { ${root}.querySelector('.ss-date-picker__toggle').click(); return 'ok'; })()`)).toBe('ok');
    await page.waitForChanges();
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(await run<string>(page, `${root}.querySelector('ss-calendar').value`)).toBe('2026-12-10');
    await (await page.find('ss-date-picker >>> ss-calendar >>> [data-date="2026-12-12"]')).click();
    await page.waitForChanges();
    expect(await value(page)).toBe('2026-12-12T07:15');
  });

  it('moves to the time once a date is chosen with no time yet', async () => {
    const page = await picker('');
    await run(page, `${root}.querySelector('.ss-date-picker__toggle').click()`);
    await page.waitForChanges();
    await new Promise(resolve => setTimeout(resolve, 50));
    await (await page.find('ss-date-picker >>> ss-calendar >>> [data-date="2026-12-12"]')).click();
    await page.waitForChanges();
    expect(await run<string>(page, `${root}.activeElement?.className ?? ''`)).toContain('ss-date-picker__time');
  });

  it('is missing, not unfinished, when required and both are empty', async () => {
    const page = await picker('required');
    expect(await flags(page)).toEqual(['valueMissing']);
  });
});
