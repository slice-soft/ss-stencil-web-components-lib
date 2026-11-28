import type { E2EPage } from '@stencil/core/testing';
import { axNodeByRole, axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

async function setup(html: string): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${html}`);
  await useTokens(page);
  return page;
}

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const shadow = (selector: string) => `document.querySelector('ss-sparkline').shadowRoot.querySelector('${selector}')`;

describe('ss-sparkline', () => {
  it('with a label it is an image named by it', async () => {
    const page = await setup(`<ss-sparkline values="[1,3,2]" label="Ventas"></ss-sparkline>`);
    expect(await axNodeNamed(page, 'image', 'Ventas')).not.toBeNull();
  });

  it('without a label it is hidden from assistive technology', async () => {
    const page = await setup(`<button>x</button><ss-sparkline values="[1,3,2]"></ss-sparkline>`);
    expect((await axNodeByRole(page, 'image', () => true)).name).toBeNull();
    expect(await js(page, `document.querySelector('ss-sparkline').getAttribute('aria-hidden')`)).toBe('true');
  });

  it("fills its container's width", async () => {
    const page = await setup(`<div style="width: 300px"><ss-sparkline values="[1,3,2]"></ss-sparkline></div>`);
    expect(await js(page, `${shadow('svg')}.getBoundingClientRect().width`)).toBe(300);
  });

  it('takes its height from the size', async () => {
    const page = await setup(`<ss-sparkline values="[1,3,2]" size="lg"></ss-sparkline><div id="ref" style="height: var(--ss-sparkline-size-lg-height)"></div>`);
    expect(await js(page, `${shadow('svg')}.getBoundingClientRect().height`)).toBe(await js(page, `document.querySelector('#ref').getBoundingClientRect().height`));
  });

  it('fill draws the area', async () => {
    const page = await setup(`<ss-sparkline values="[1,3,2]"></ss-sparkline>`);
    expect(await js(page, `!!${shadow('polygon')}`)).toBe(false);
    await js(page, `document.querySelector('ss-sparkline').fill = true`);
    await page.waitForChanges();
    expect(await js(page, `!!${shadow('polygon')}`)).toBe(true);
  });

  it('color sets the stroke', async () => {
    const page = await setup(`<ss-sparkline values="[1,3,2]" color="success"></ss-sparkline><span id="ref" style="color: var(--ss-sparkline-success-color)"></span>`);
    expect(await js(page, `getComputedStyle(${shadow('polyline')}).stroke`)).toBe(await js(page, `getComputedStyle(document.querySelector('#ref')).color`));
  });

  it('without color it is primary', async () => {
    const page = await setup(`<ss-sparkline values="[1,3,2]"></ss-sparkline><span id="ref" style="color: var(--ss-sparkline-primary-color)"></span>`);
    expect(await js(page, `getComputedStyle(${shadow('polyline')}).stroke`)).toBe(await js(page, `getComputedStyle(document.querySelector('#ref')).color`));
  });

  it('values set as a property redraw it', async () => {
    const page = await setup(`<ss-sparkline values="[1,2]"></ss-sparkline>`);
    await js(page, `document.querySelector('ss-sparkline').values = [1, 5, 2]`);
    await page.waitForChanges();
    expect(await js(page, `${shadow('polyline')}.getAttribute('points').split(' ').length`)).toBe(3);
  });

  it('bad values draw nothing broken', async () => {
    const page = await setup(`<ss-sparkline values="1, x, 3"></ss-sparkline>`);
    expect(await js(page, `${shadow('polyline')}.getAttribute('points')`)).toBe('0,100 100,0');
    await js(page, `document.querySelector('ss-sparkline').values = '[]'`);
    await page.waitForChanges();
    expect(await js(page, `!!${shadow('polyline')}`)).toBe(false);
  });

  it('the stroke keeps its width when stretched', async () => {
    const page = await setup(`<ss-sparkline values="[1,3,2]"></ss-sparkline>`);
    expect(await js(page, `getComputedStyle(${shadow('polyline')}).vectorEffect`)).toBe('non-scaling-stroke');
  });
});
