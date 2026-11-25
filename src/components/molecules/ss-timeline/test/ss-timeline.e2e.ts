import type { E2EPage } from '@stencil/core/testing';
import { addLate, axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

const HTML = `
  <ss-timeline>
    <ss-timeline-item id="a" time="10:42" color="success">Pago recibido</ss-timeline-item>
    <ss-timeline-item id="b" time="09:15" status-label="Warning" color="warning">Factura vencida</ss-timeline-item>
    <ss-timeline-item id="c" time="Ayer">Cliente creado</ss-timeline-item>
  </ss-timeline>`;

async function setup(html = HTML): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${html}`);
  await useTokens(page);
  return page;
}

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const connected = (page: E2EPage, id: string) => js<boolean>(page, `!!document.querySelector('#${id}').shadowRoot.querySelector('.ss-timeline-item__connector')`);

/** Every name under the timeline's list, in order. */
async function names(page: E2EPage): Promise<{ role?: string; name?: string }[]> {
  const host = await page.$('ss-timeline');
  const tree = await (page as unknown as { accessibility: { snapshot(o: object): Promise<{ role?: string; name?: string; children?: unknown[] }> } }).accessibility.snapshot({
    root: host,
    interestingOnly: false,
  });
  const out: { role?: string; name?: string }[] = [];
  const walk = (node: { role?: string; name?: string; children?: unknown[] }) => {
    out.push({ role: node.role, name: node.name });
    (node.children as (typeof node)[] | undefined)?.forEach(walk);
  };
  walk(tree);
  return out;
}

describe('ss-timeline', () => {
  it('is a named list of items', async () => {
    const page = await setup();
    expect(await axNodeNamed(page, 'list', 'Activity')).not.toBeNull();
    expect((await names(page)).filter(node => node.role === 'listitem').length).toBe(3);
  });

  it('status-label is read with the item', async () => {
    const page = await setup();
    expect((await names(page)).map(node => node.name)).toContain('Warning');
  });

  it('the marker takes the color', async () => {
    const page = await setup(`${HTML}<span id="ref" style="color: var(--ss-timeline-item-success-marker-color)"></span>`);
    expect(await js(page, `getComputedStyle(document.querySelector('#a').shadowRoot.querySelector('.ss-timeline-item__dot')).backgroundColor`)).toBe(
      await js(page, `getComputedStyle(document.querySelector('#ref')).color`),
    );
  });

  it('only the last item has no connector', async () => {
    const page = await setup();
    expect([await connected(page, 'a'), await connected(page, 'b'), await connected(page, 'c')]).toEqual([true, true, false]);
  });

  it('items added or removed after render move the last connector', async () => {
    const page = await setup();
    await addLate(page, 'ss-timeline', '<ss-timeline-item id="d" time="Lunes">Cuenta abierta</ss-timeline-item>');
    expect([await connected(page, 'c'), await connected(page, 'd')]).toEqual([true, false]);
    await js(page, `document.querySelector('#d').remove()`);
    await page.waitForChanges();
    expect(await connected(page, 'c')).toBe(false);
  });

  it('a slotted marker replaces the dot', async () => {
    const page = await setup(`<ss-timeline><ss-timeline-item id="a"><span slot="marker">★</span>Hito</ss-timeline-item></ss-timeline>`);
    expect(await js(page, `!!document.querySelector('#a').shadowRoot.querySelector('.ss-timeline-item__dot')`)).toBe(false);
  });

  it('accessibility-label names the list', async () => {
    const page = await setup(`<ss-timeline accessibility-label="Actividad"><ss-timeline-item>x</ss-timeline-item></ss-timeline>`);
    expect(await axNodeNamed(page, 'list', 'Actividad')).not.toBeNull();
  });
});
