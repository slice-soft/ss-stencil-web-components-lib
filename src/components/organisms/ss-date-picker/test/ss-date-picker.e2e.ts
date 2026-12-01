import { E2EPage } from '@stencil/core/testing';
import { newTestPage } from '../../../../test/utils';

async function picker(attrs: string, wrap = (html: string) => html) {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${wrap(`<ss-date-picker today="2026-12-01" ${attrs}></ss-date-picker>`)}`);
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
  await page.keyboard.down('Control');
  await page.keyboard.press('a');
  await page.keyboard.up('Control');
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
