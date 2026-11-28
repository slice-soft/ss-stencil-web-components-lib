import type { E2EPage } from '@stencil/core/testing';
import { newTestPage, useTokens } from '../../../../test/utils';

async function setup(html: string): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${html}`);
  await useTokens(page);
  return page;
}

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const inStat = (selector: string) => `document.querySelector('ss-stat').shadowRoot.querySelector('${selector}')`;
const tokenColor = (page: E2EPage, token: string) =>
  js<string>(
    page,
    `(() => { const s = document.createElement('span'); s.style.color = 'var(${token})'; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; })()`,
  );

/** The text a screen reader reads, in order, from the accessibility tree under the stat. */
async function readOut(page: E2EPage): Promise<string[]> {
  const host = await page.$('ss-stat');
  const tree = await page.accessibility.snapshot({ root: host!, interestingOnly: false });
  const out: string[] = [];
  const walk = (node: { role?: string; name?: string; children?: unknown[] }) => {
    if (node.role === 'StaticText' && node.name?.trim()) out.push(node.name.trim());
    (node.children as (typeof node)[] | undefined)?.forEach(walk);
  };
  if (tree) walk(tree);
  return out;
}

describe('ss-stat', () => {
  it('reads label, value, trend in words and change, in order', async () => {
    const page = await setup(`<ss-stat label="Ventas" value="$12.400" change="+12 %" trend="up"><span slot="caption">vs. mes pasado</span></ss-stat>`);
    expect(await readOut(page)).toEqual(['Ventas', '$12.400', 'Increase', '+12 %', 'vs. mes pasado']);
  });

  it('colors the change by tone, and invert swaps it', async () => {
    const page = await setup(`<ss-stat label="Ventas" value="1" change="+1" trend="up"></ss-stat>`);
    expect(await js(page, `getComputedStyle(${inStat('.ss-stat__change')}).color`)).toBe(await tokenColor(page, '--ss-stat-positive-color'));
    await js(page, `document.querySelector('ss-stat').invert = true`);
    await page.waitForChanges();
    expect(await js(page, `getComputedStyle(${inStat('.ss-stat__change')}).color`)).toBe(await tokenColor(page, '--ss-stat-negative-color'));
  });

  it('the arrow points the real direction under invert', async () => {
    const page = await setup(`<ss-stat label="Costos" value="1" change="-3" trend="down" invert></ss-stat>`);
    expect(await js(page, `${inStat('.ss-stat__arrow')}.classList.contains('ss-stat__arrow--down')`)).toBe(true);
    expect(await js(page, `getComputedStyle(${inStat('.ss-stat__change')}).color`)).toBe(await tokenColor(page, '--ss-stat-positive-color'));
  });

  it('without a trend the change is neutral in color and says no direction', async () => {
    const page = await setup(`<ss-stat label="Ventas" value="1" change="+12 %"></ss-stat>`);
    expect(await readOut(page)).toEqual(['Ventas', '1', '+12 %']);
    expect(await js(page, `getComputedStyle(${inStat('.ss-stat__change')}).color`)).toBe(await tokenColor(page, '--ss-stat-neutral-color'));
  });

  it('a neutral trend says so in words', async () => {
    const page = await setup(`<ss-stat label="Ventas" value="1" change="0" trend="neutral"></ss-stat>`);
    expect(await readOut(page)).toEqual(['Ventas', '1', 'No change', '0']);
  });

  it('a slotted sparkline takes the trend color unless it has its own', async () => {
    const page = await setup(`
      <ss-stat label="Ventas" value="1" change="+1" trend="up">
        <ss-sparkline id="plain" slot="chart" values="[1,2,3]"></ss-sparkline>
        <ss-sparkline id="own" slot="chart" values="[1,2,3]" color="info"></ss-sparkline>
      </ss-stat>`);
    const stroke = (id: string) => js<string>(page, `getComputedStyle(document.querySelector('#${id}').shadowRoot.querySelector('polyline')).stroke`);
    expect(await stroke('plain')).toBe(await tokenColor(page, '--ss-stat-chart-positive-color'));
    expect(await stroke('own')).toBe(await tokenColor(page, '--ss-sparkline-info-color'));

    await js(page, `document.querySelector('ss-stat').trend = 'down'`);
    await page.waitForChanges();
    expect(await stroke('plain')).toBe(await tokenColor(page, '--ss-stat-chart-negative-color'));
    expect(await stroke('own')).toBe(await tokenColor(page, '--ss-sparkline-info-color'));
  });

  it('a sparkline added after render takes the trend color', async () => {
    const page = await setup(`<ss-stat label="Ventas" value="1" change="+1" trend="down"></ss-stat>`);
    await js(page, `(() => { const s = document.createElement('ss-sparkline'); s.slot = 'chart'; s.values = [1, 2]; document.querySelector('ss-stat').append(s); })()`);
    await page.waitForChanges();
    expect(await js(page, `getComputedStyle(document.querySelector('ss-sparkline').shadowRoot.querySelector('polyline')).stroke`)).toBe(
      await tokenColor(page, '--ss-stat-chart-negative-color'),
    );
  });

  it('fills an ss-card inside an ss-bento-item', async () => {
    const page = await setup(`
      <ss-bento style="width: 600px"><ss-bento-item row-span="2"><ss-card><ss-stat label="Ventas" value="1"></ss-stat></ss-card></ss-bento-item><ss-bento-item>x</ss-bento-item></ss-bento>`);
    expect(await js(page, `document.querySelector('ss-card').getBoundingClientRect().height`)).toBe(
      await js(page, `document.querySelector('ss-bento-item').getBoundingClientRect().height`),
    );
  });
});
