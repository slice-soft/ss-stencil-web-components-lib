import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

const ICON = (fill: string) => `<svg slot="icon" viewBox="0 0 16 16" data-flag="${fill}"><title>${fill} flag</title><rect width="16" height="16" fill="${fill}" /></svg>`;

async function setup(html: string) {
  const page = await newTestPage();
  await page.setContent('<meta charset="utf-8">' + html);
  await useTokens(page);
  await page.waitForChanges();
  return page;
}

const root = `document.querySelector('ss-search-select').shadowRoot`;
const open = async (page: E2EPage) => {
  await page.focus('ss-search-select');
  await page.keyboard.press('ArrowDown');
  await page.waitForChanges();
};
/** Each option's icon flag (or null) and label. */
const options = (page: E2EPage) =>
  page.evaluate(
    `[...${root}.querySelectorAll('[role=option]')].map(o => [o.querySelector('.ss-search-select__option-icon svg')?.getAttribute('data-flag') ?? null, o.querySelector('.ss-search-select__option-label').textContent.trim()])`,
  ) as Promise<[string | null, string][]>;

const HTML = `
  <ss-search-select accessibility-label="Country">
    <ss-option value="co">${ICON('yellow')}Colombia</ss-option>
    <ss-option value="pe">${ICON('red')}Perú</ss-option>
    <ss-option value="xx">Nowhere</ss-option>
  </ss-search-select>`;

describe('ss-search-select option icons', () => {
  it('draws each option icon before its label, from the slot="icon" child', async () => {
    const page = await setup(HTML);
    await open(page);
    expect(await options(page)).toEqual([
      ['yellow', 'Colombia'],
      ['red', 'Perú'],
      [null, 'Nowhere'],
    ]);
  });

  it('hides the icon from assistive technology: the label alone names the option', async () => {
    const page = await setup(HTML);
    await open(page);
    const hidden = await page.evaluate(`${root}.querySelector('.ss-search-select__option-icon').getAttribute('aria-hidden')`);
    expect(hidden).toBe('true');
    // The svg's <title> ("red flag") stays out of the name.
    expect(await axNodeNamed(page, 'option', 'Perú')).not.toBeNull();
  });

  it('matches the query against the label only', async () => {
    const page = await setup(HTML);
    await page.focus('ss-search-select');
    await page.keyboard.type('flag');
    await page.waitForChanges();
    expect(await options(page)).toEqual([]);
  });

  it('shows the chosen option icon in the field, and drops it while typing', async () => {
    const page = await setup(HTML);
    await open(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForChanges();
    const fieldIcon = () => page.evaluate(`${root}.querySelector('.ss-search-select__field-icon svg')?.getAttribute('data-flag') ?? null`);
    expect(await fieldIcon()).toBe('red');
    await page.keyboard.press('Backspace');
    await page.waitForChanges();
    expect(await fieldIcon()).toBeNull();
  });

  it('takes icons from data options as nodes, drawing a copy so the caller keeps the node', async () => {
    const page = await setup('<ss-search-select accessibility-label="Country" multiple></ss-search-select>');
    await page.evaluate(`(() => {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('data-flag', 'blue');
      window.icon = icon;
      Object.assign(document.querySelector('ss-search-select'), { options: [{ value: 'ar', label: 'Argentina', icon }], value: ['ar'] });
    })()`);
    await page.waitForChanges();
    await open(page);
    expect(await options(page)).toEqual([['blue', 'Argentina']]);
    expect(await page.evaluate(`${root}.querySelector('.ss-search-select__chip .ss-search-select__chip-icon svg')?.getAttribute('data-flag')`)).toBe('blue');
    expect(await page.evaluate(`window.icon.isConnected`)).toBe(false);
  });
});
