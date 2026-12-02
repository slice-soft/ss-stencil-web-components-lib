import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

/** Columns with a render function can only be built in the page. */
const SETUP = `
  window.badge = (value) => { const el = document.createElement('ss-badge'); el.label = value; el.color = value === 'Ops' ? 'warning' : 'primary'; return el; };
  const table = document.querySelector('ss-table');
  table.rowKey = 'id';
  table.columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'role', label: 'Role', render: value => window.badge(value) },
    { key: 'tasks', label: 'Tasks', sortable: true, render: value => value + ' open' },
  ];
  table.rows = [
    { id: 'a', name: 'Ada', role: 'Design', tasks: 3 },
    { id: 'g', name: 'Grace', role: 'Code', tasks: 12 },
    { id: 'l', name: 'Linus', role: 'Ops', tasks: 7 },
  ];
`;

async function setup(attrs = '') {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8"><ss-table caption="Team" ${attrs}></ss-table>`);
  await useTokens(page);
  await page.evaluate(SETUP);
  await page.waitForChanges();
  return page;
}

const run = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const column = (page: E2EPage, index: number) =>
  run<string[]>(page, `[...document.querySelectorAll('ss-table tbody tr')].map(r => r.querySelectorAll('td')[${index}].textContent.trim())`);

describe('ss-table rich cells', () => {
  it('puts the element a column renders into its cell', async () => {
    const page = await setup();
    expect(await run(page, `[...document.querySelectorAll('ss-table tbody td ss-badge')].map(b => b.label)`)).toEqual(['Design', 'Code', 'Ops']);
  });

  it('shows text a column renders as text', async () => {
    const page = await setup();
    expect(await column(page, 2)).toEqual(['3 open', '12 open', '7 open']);
  });

  it('keeps each rendered element across a sort, so its state survives', async () => {
    const page = await setup();
    await page.evaluate(`window.ada = document.querySelector('ss-table tbody tr ss-badge')`);
    await (await page.find('ss-table th button')).click();
    await (await page.find('ss-table th button')).click();
    await page.waitForChanges();
    expect(await column(page, 0)).toEqual(['Linus', 'Grace', 'Ada']);
    expect(await run(page, `[...document.querySelectorAll('ss-table tbody ss-badge')].includes(window.ada) && window.ada.isConnected`)).toBe(true);
  });

  it('renders again when the value changes', async () => {
    const page = await setup();
    await page.evaluate(`document.querySelector('ss-table').rows = document.querySelector('ss-table').rows.map(r => r.id === 'a' ? { ...r, role: 'Research' } : r)`);
    await page.waitForChanges();
    expect(await run(page, `document.querySelector('ss-table tbody tr ss-badge').label`)).toBe('Research');
  });

  it('sorts by the value, not by what is rendered', async () => {
    const page = await setup();
    await (await page.findAll('ss-table th button'))[1].click();
    await page.waitForChanges();
    expect(await column(page, 2)).toEqual(['3 open', '7 open', '12 open']);
  });
});

describe('ss-table row selection', () => {
  const checked = (page: E2EPage) => run<boolean[]>(page, `[...document.querySelectorAll('ss-table tbody ss-checkbox')].map(c => c.checked)`);
  const all = (page: E2EPage) =>
    run<[boolean, boolean]>(page, `(() => { const c = document.querySelector('ss-table thead ss-checkbox'); return [c.checked, c.indeterminate]; })()`);

  it('adds a checkbox to each row, named after the row', async () => {
    const page = await setup('selectable');
    expect(await checked(page)).toEqual([false, false, false]);
    expect(await axNodeNamed(page, 'checkbox', 'Select Grace')).not.toBeNull();
    expect(await axNodeNamed(page, 'checkbox', 'Select all rows')).not.toBeNull();
  });

  it('reports the selected row keys', async () => {
    const page = await setup('selectable');
    const changes = await page.spyOnEvent('ssSelectionChange');
    await (await page.findAll('ss-table tbody ss-checkbox input'))[1].click();
    await page.waitForChanges();
    expect(changes).toHaveReceivedEventDetail({ selected: ['g'] });
    expect(await all(page)).toEqual([false, true]);
    expect(await run(page, `document.querySelectorAll('ss-table tbody tr')[1].classList.contains('ss-table__row--selected')`)).toBe(true);
  });

  it('selects every row from the header, and clears them again', async () => {
    const page = await setup('selectable');
    await (await page.find('ss-table thead ss-checkbox input')).click();
    await page.waitForChanges();
    expect(await checked(page)).toEqual([true, true, true]);
    expect(await all(page)).toEqual([true, false]);
    await (await page.find('ss-table thead ss-checkbox input')).click();
    await page.waitForChanges();
    expect(await checked(page)).toEqual([false, false, false]);
  });

  it('takes the selection from its property', async () => {
    const page = await setup('selectable');
    await page.evaluate(`document.querySelector('ss-table').selected = ['l']`);
    await page.waitForChanges();
    expect(await checked(page)).toEqual([false, false, true]);
  });

  it('translates the checkbox names', async () => {
    const page = await setup('selectable select-row-label="Elegir" select-all-label="Elegir todas"');
    expect(await axNodeNamed(page, 'checkbox', 'Elegir Ada')).not.toBeNull();
    expect(await axNodeNamed(page, 'checkbox', 'Elegir todas')).not.toBeNull();
  });
});
