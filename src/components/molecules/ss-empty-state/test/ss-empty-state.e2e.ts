import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

async function setup(html: string): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${html}`);
  await useTokens(page);
  return page;
}

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const shown = (page: E2EPage, part: string) =>
  js<boolean>(
    page,
    `(() => { const el = document.querySelector('ss-empty-state').shadowRoot.querySelector('.ss-empty-state__${part}'); return !!el && getComputedStyle(el).display !== 'none'; })()`,
  );

describe('ss-empty-state', () => {
  it('the title is a heading at the given level', async () => {
    const page = await setup(`<ss-empty-state heading="Sin proyectos" heading-level="3">Crea el primero.</ss-empty-state>`);
    const node = await axNodeNamed(page, 'heading', 'Sin proyectos');
    expect(node?.level).toBe(3);
  });

  it('the heading slot overrides the prop', async () => {
    const page = await setup(`<ss-empty-state heading="Prop"><span slot="heading">Slot</span></ss-empty-state>`);
    expect(await axNodeNamed(page, 'heading', 'Slot')).not.toBeNull();
  });

  it('actions are reachable by Tab', async () => {
    const page = await setup(`<button id="before">x</button><ss-empty-state heading="Nada"><ss-button slot="actions" label="Nuevo proyecto"></ss-button></ss-empty-state>`);
    await page.focus('#before');
    await page.keyboard.press('Tab');
    expect(
      await js(
        page,
        `(() => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; return a.textContent.trim(); })()`,
      ),
    ).toBe('Nuevo proyecto');
  });

  it('size changes the icon size', async () => {
    const page = await setup(`
      <ss-empty-state id="sm" size="sm" heading="a"><span slot="icon" style="display:block;width:100%;height:100%"></span></ss-empty-state>
      <ss-empty-state id="lg" size="lg" heading="a"><span slot="icon" style="display:block;width:100%;height:100%"></span></ss-empty-state>
      <div id="ref-sm" style="width: var(--ss-empty-state-size-sm-icon-size)"></div>
      <div id="ref-lg" style="width: var(--ss-empty-state-size-lg-icon-size)"></div>`);
    const icon = (id: string) => js<number>(page, `document.querySelector('#${id}').shadowRoot.querySelector('.ss-empty-state__icon').getBoundingClientRect().width`);
    const ref = (id: string) => js<number>(page, `document.querySelector('#${id}').getBoundingClientRect().width`);
    expect(await icon('sm')).toBe(await ref('ref-sm'));
    expect(await icon('lg')).toBe(await ref('ref-lg'));
  });

  it('parts left out leave no gap', async () => {
    const page = await setup(`<ss-empty-state heading="Nada"></ss-empty-state>`);
    expect(await shown(page, 'heading')).toBe(true);
    expect(await shown(page, 'icon')).toBe(false);
    expect(await shown(page, 'description')).toBe(false);
    expect(await shown(page, 'actions')).toBe(false);
  });

  it('a description added after render shows', async () => {
    const page = await setup(`<ss-empty-state heading="Nada"></ss-empty-state>`);
    await js(page, `document.querySelector('ss-empty-state').append('Crea el primero.')`);
    await page.waitForChanges();
    expect(await shown(page, 'description')).toBe(true);
  });
});
