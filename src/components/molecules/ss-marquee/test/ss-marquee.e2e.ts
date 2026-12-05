import type { E2EPage } from '@stencil/core/testing';
import { newTestPage, useTokens } from '../../../../test/utils';

const ITEMS = '<span id="a" style="display:inline-block;width:100px">Alpha</span><span style="display:inline-block;width:100px">Beta</span>';

async function setup(html: string, width = 1000): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setViewport({ width: 1200, height: 800 });
  await page.setContent(`<meta charset="utf-8"><div id="box" style="width:${width}px">${html}</div>`);
  await useTokens(page);
  await page.waitForChanges();
  await page.waitForFunction(`document.querySelector('ss-marquee').shadowRoot.querySelector('.ss-marquee--running') !== null`);
  return page;
}

const ROOT = `document.querySelector('ss-marquee').shadowRoot.querySelector('.ss-marquee')`;
const TRACK = `document.querySelector('ss-marquee').shadowRoot.querySelector('.ss-marquee__track')`;
const HOLDER = `document.querySelector('ss-marquee > [data-ss-marquee-clone]')`;
const offset = (page: E2EPage) => page.evaluate(`${TRACK}.getBoundingClientRect().left`) as Promise<number>;
const playState = (page: E2EPage) => page.evaluate(`getComputedStyle(${TRACK}).animationPlayState`) as Promise<string>;

describe('ss-marquee', () => {
  it('moves', async () => {
    const page = await setup(`<ss-marquee speed="200">${ITEMS}</ss-marquee>`);
    const before = await offset(page);
    await new Promise(resolve => setTimeout(resolve, 300));
    expect(await offset(page)).toBeLessThan(before);
  });

  it('loops by one run of the items and the gap after it, at speed px/s', async () => {
    const page = await setup(`<ss-marquee speed="50">${ITEMS}</ss-marquee>`);
    const { distance, duration, group, gap } = (await page.evaluate(
      `(() => { const r = ${ROOT}; const g = r.querySelector('.ss-marquee__group'); return { distance: parseFloat(r.style.getPropertyValue('--_distance')), duration: parseFloat(getComputedStyle(${TRACK}).animationDuration), group: g.getBoundingClientRect().width, gap: parseFloat(getComputedStyle(${TRACK}).columnGap) }; })()`,
    )) as { distance: number; duration: number; group: number; gap: number };
    expect(gap).toBeGreaterThan(0);
    expect(distance).toBeCloseTo(group + gap, 1);
    expect(duration).toBeCloseTo(distance / 50, 2);
  });

  it('copies the items enough times to cover the strip, hidden, inert and without ids', async () => {
    const page = await setup(`<ss-marquee>${ITEMS}</ss-marquee>`);
    const h = (await page.evaluate(
      `(() => { const h = ${HOLDER}; return { hidden: h.getAttribute('aria-hidden'), inert: h.inert, ids: h.querySelectorAll('[id]').length, copies: h.children.length, track: ${TRACK}.getBoundingClientRect().width, host: document.querySelector('ss-marquee').getBoundingClientRect().width, distance: parseFloat(${ROOT}.style.getPropertyValue('--_distance')) }; })()`,
    )) as { hidden: string; inert: boolean; ids: number; copies: number; track: number; host: number; distance: number };
    expect(h.hidden).toBe('true');
    expect(h.inert).toBe(true);
    expect(h.ids).toBe(0);
    expect(h.copies % 2).toBe(0);
    // Seamless: one loop later, the strip is still covered.
    expect(h.track).toBeGreaterThanOrEqual(h.host + h.distance);
  });

  it('reads and focuses the items once', async () => {
    const page = await setup(`<ss-marquee><a href="#x">Alpha</a><a href="#y">Beta</a></ss-marquee>`);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(`document.activeElement === document.body || !document.activeElement.closest('[data-ss-marquee-clone]')`);
    expect(focused).toBe(true);
    type Node = { role: string; name?: string; children?: Node[] };
    const links = (node: Node | null): Node[] => (node ? [...(node.role === 'link' ? [node] : []), ...(node.children ?? []).flatMap(links)] : []);
    const named = links((await page.accessibility.snapshot()) as Node).map(link => link.name);
    expect(named).toEqual(['Alpha', 'Beta']);
  });

  it('stops while hovered, and on focus', async () => {
    const page = await setup(`<button id="before">b</button><ss-marquee><a href="#x">Alpha</a></ss-marquee>`);
    expect(await playState(page)).toBe('running');
    await page.hover('ss-marquee');
    expect(await playState(page)).toBe('paused');
    await page.mouse.move(0, 700);
    expect(await playState(page)).toBe('running');
    await page.focus('#before');
    await page.keyboard.press('Tab');
    expect(await playState(page)).toBe('paused');
  });

  it('pause-on-hover="false" keeps running under the pointer', async () => {
    const page = await setup(`<ss-marquee pause-on-hover="false">${ITEMS}</ss-marquee>`);
    await page.hover('ss-marquee');
    expect(await playState(page)).toBe('running');
  });

  it('paused stops it', async () => {
    const page = await setup(`<ss-marquee paused>${ITEMS}</ss-marquee>`);
    expect(await playState(page)).toBe('paused');
  });

  it('right runs the other way', async () => {
    const page = await setup(`<ss-marquee direction="right">${ITEMS}</ss-marquee>`);
    expect(await page.evaluate(`getComputedStyle(${TRACK}).animationDirection`)).toBe('reverse');
  });

  it('stops while off screen', async () => {
    const page = await setup(`<div style="height:3000px"></div><ss-marquee>${ITEMS}</ss-marquee>`);
    await page.waitForFunction(`getComputedStyle(${TRACK}).animationPlayState === 'paused'`);
    await page.evaluate(`document.querySelector('ss-marquee').scrollIntoView()`);
    await page.waitForFunction(`getComputedStyle(${TRACK}).animationPlayState === 'running'`);
  });

  it('under reduced motion, stands still, drops the copies and scrolls by hand', async () => {
    const page = await setup(`<ss-marquee>${ITEMS}${ITEMS}${ITEMS}${ITEMS}${ITEMS}${ITEMS}</ss-marquee>`, 400);
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    const s = (await page.evaluate(
      `(() => { const clone = document.querySelector('ss-marquee').shadowRoot.querySelector('.ss-marquee__group--clone'); return { animation: getComputedStyle(${TRACK}).animationName, clone: getComputedStyle(clone).display, overflow: getComputedStyle(${ROOT}).overflowX, scrolls: ${ROOT}.scrollWidth > ${ROOT}.clientWidth }; })()`,
    )) as { animation: string; clone: string; overflow: string; scrolls: boolean };
    expect(s).toEqual({ animation: 'none', clone: 'none', overflow: 'auto', scrolls: true });
  });

  it('copies again when the items change', async () => {
    const page = await setup(`<ss-marquee>${ITEMS}</ss-marquee>`);
    await page.evaluate(`(() => { const s = document.createElement('span'); s.textContent = 'Gamma'; document.querySelector('ss-marquee').insertBefore(s, ${HOLDER}); })()`);
    await page.waitForFunction(`${HOLDER}.textContent.includes('Gamma')`);
    await page.evaluate(`document.getElementById('a').textContent = 'Omega'`);
    await page.waitForFunction(`${HOLDER}.textContent.includes('Omega') && !${HOLDER}.textContent.includes('Alpha')`);
  });

  it('follows its own tokens', async () => {
    const page = await setup(`<ss-marquee>${ITEMS}</ss-marquee>`);
    await page.addStyleTag({ content: ':root { --ss-marquee-gap: 17px; }' });
    expect(await page.evaluate(`getComputedStyle(${TRACK}).columnGap`)).toBe('17px');
  });
});
