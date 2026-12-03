import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

async function setup(html: string) {
  const page = await newTestPage();
  await page.setContent('<meta charset="utf-8">' + html);
  await useTokens(page);
  await page.waitForChanges();
  return page;
}

async function press(page: E2EPage, ...keys: string[]) {
  for (const key of keys) await page.keyboard.press(key as Parameters<E2EPage['keyboard']['press']>[0]);
  await page.waitForChanges();
}

async function typeIn(page: E2EPage, text: string) {
  await page.focus('ss-search-select');
  await page.keyboard.type(text);
  await page.waitForChanges();
}

const root = `document.querySelector('ss-search-select').shadowRoot`;
const shown = (page: E2EPage) =>
  page.evaluate(
    `[...${root}.querySelectorAll('[role=option]')].filter(o => !o.closest('[hidden]')).map(o => o.querySelector('.ss-search-select__option-label').textContent.trim())`,
  ) as Promise<string[]>;
const headings = (page: E2EPage) =>
  page.evaluate(`[...${root}.querySelectorAll('[role=listbox] [role=group]')].map(g => ${root}.getElementById(g.getAttribute('aria-labelledby')).textContent.trim())`) as Promise<
    string[]
  >;
const active = (page: E2EPage) =>
  page.evaluate(
    `(() => { const id = ${root}.querySelector('input').getAttribute('aria-activedescendant'); return id ? ${root}.getElementById(id).querySelector('.ss-search-select__option-label').textContent.trim() : null; })()`,
  );
const fieldText = (page: E2EPage) => page.evaluate(`${root}.querySelector('input').value`);

const GROUPED = `
  <ss-search-select accessibility-label="City">
    <ss-option value="bog" group="Colombia">Bogotá</ss-option>
    <ss-option value="lim" group="Perú" description="Capital">Lima</ss-option>
    <ss-option value="med" group="Colombia">Medellín</ss-option>
    <ss-option value="cus" group="Perú">Cusco</ss-option>
  </ss-search-select>`;

describe('ss-search-select groups', () => {
  it('gathers options under their group, in the order each group first appears', async () => {
    const page = await setup(GROUPED);
    await press(page, 'Tab', 'ArrowDown');
    expect(await headings(page)).toEqual(['Colombia', 'Perú']);
    expect(await shown(page)).toEqual(['Bogotá', 'Medellín', 'Lima', 'Cusco']);
  });

  it('names each group by its heading in the accessibility tree', async () => {
    const page = await setup(GROUPED);
    await press(page, 'Tab', 'ArrowDown');
    expect(await axNodeNamed(page, 'group', 'Perú')).not.toBeNull();
  });

  it('moves across groups with the arrows', async () => {
    const page = await setup(GROUPED);
    await press(page, 'Tab', 'ArrowDown', 'ArrowDown', 'ArrowDown');
    expect(await active(page)).toBe('Lima');
  });

  it('shows only the groups that still have a match', async () => {
    const page = await setup(GROUPED);
    await typeIn(page, 'cus');
    expect(await headings(page)).toEqual(['Perú']);
    expect(await shown(page)).toEqual(['Cusco']);
  });

  it('takes groups from data too', async () => {
    const page = await setup(`<ss-search-select accessibility-label="City"></ss-search-select>`);
    await page.evaluate(
      `document.querySelector('ss-search-select').options = [{ value: 'a', label: 'A', group: 'G1' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C', group: 'G1' }]`,
    );
    await page.waitForChanges();
    await press(page, 'Tab', 'ArrowDown');
    expect(await shown(page)).toEqual(['A', 'C', 'B']);
    expect(await headings(page)).toEqual(['G1']);
  });
});

describe('ss-search-select descriptions', () => {
  it('describes an option with its second line, keeping the label as its name', async () => {
    const page = await setup(GROUPED);
    await press(page, 'Tab', 'ArrowDown');
    const lima = await axNodeNamed(page, 'option', 'Lima');
    expect(lima?.description).toBe('Capital');
  });
});

describe('ss-search-select creatable', () => {
  const CREATABLE = (attrs = '') => `
    <ss-search-select accessibility-label="Tag" creatable ${attrs}>
      <ss-option value="pe">Perú</ss-option>
      <ss-option value="co">Colombia</ss-option>
    </ss-search-select>`;

  it('offers to create what was typed when nothing matches it exactly', async () => {
    const page = await setup(CREATABLE());
    await typeIn(page, 'Ecu');
    expect(await shown(page)).toEqual(['Create “Ecu”']);
  });

  it('does not offer it for a label already there, ignoring case and accents', async () => {
    const page = await setup(CREATABLE());
    await typeIn(page, 'peru');
    expect(await shown(page)).toEqual(['Perú']);
  });

  it('does not offer it for blank text', async () => {
    const page = await setup(CREATABLE());
    await typeIn(page, '   ');
    expect(await shown(page)).toEqual(['Perú', 'Colombia']);
  });

  it('creates and selects the typed text, and reports it', async () => {
    const page = await setup(CREATABLE('name="tag"'));
    const created = await page.spyOnEvent('ssCreate');
    const changes = await page.spyOnEvent('ssChange');
    await typeIn(page, ' Ecuador ');
    await press(page, 'ArrowDown', 'Enter');
    expect(created).toHaveReceivedEventDetail({ value: 'Ecuador', label: 'Ecuador' });
    expect(changes).toHaveReceivedEventDetail({ value: 'Ecuador' });
    expect(await fieldText(page)).toBe('Ecuador');
  });

  it('adds a chip for what it creates with multiple', async () => {
    const page = await setup(CREATABLE('multiple'));
    await typeIn(page, 'Ecuador');
    await press(page, 'ArrowDown', 'Enter');
    expect(await page.evaluate(`[...${root}.querySelectorAll('.ss-search-select__chip-label')].map(c => c.textContent)`)).toEqual(['Ecuador']);
  });

  it('translates the create label', async () => {
    const page = await setup(CREATABLE('create-label="Crear"'));
    await typeIn(page, 'Ecu');
    expect(await shown(page)).toEqual(['Crear “Ecu”']);
  });
});
