import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

async function setup(html: string, width = 600): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8"><div id="box" style="width:${width}px">${html}</div>`);
  await useTokens(page);
  await page.waitForChanges();
  return page;
}

/** Replaces the clipboard with a recorder, since a test page may not write the real one. */
const STUB_CLIPBOARD = `(() => { window.copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.copied.push(t); return Promise.resolve(); } } }); })()`;

const inShadow = (selector: string, host = 'ss-code') => `document.querySelector('${host}').shadowRoot.querySelector('${selector}')`;

describe('ss-code', () => {
  it('copies the code as shown, without line numbers, and says so', async () => {
    const page = await setup('<ss-code language="sh" line-numbers>\n  npm i\n  npm test\n</ss-code>');
    await page.evaluate(STUB_CLIPBOARD);
    const copy = await page.spyOnEvent('ssCopy');
    await (await page.find('ss-code >>> .ss-code__copy')).click();
    await page.waitForChanges();
    expect(await page.evaluate('window.copied')).toEqual(['npm i\nnpm test']);
    expect(copy).toHaveReceivedEventDetail({ text: 'npm i\nnpm test' });
    expect(await page.evaluate(`${inShadow('.ss-code__copy')}.textContent`)).toBe('Copied');
    expect(await page.evaluate(`${inShadow('.ss-code__status')}.textContent`)).toBe('Copied');
  });

  it('goes back to the copy label after two seconds', async () => {
    const page = await setup('<ss-code code="a" copy-label="Copiar" copied-label="Copiado"></ss-code>');
    await page.evaluate(STUB_CLIPBOARD);
    await (await page.find('ss-code >>> .ss-code__copy')).click();
    await page.waitForChanges();
    expect(await page.evaluate(`${inShadow('.ss-code__copy')}.textContent`)).toBe('Copiado');
    await page.waitForFunction(`${inShadow('.ss-code__copy')}.textContent === 'Copiar'`, { timeout: 4000 });
  });

  it('a long line scrolls inside the block instead of widening it', async () => {
    const page = await setup(`<ss-code code="${'x'.repeat(200)}"></ss-code>`, 300);
    const [host, scroll] = (await page.evaluate(
      `[document.querySelector('ss-code'), ${inShadow('.ss-code__scroll')}].map(e => ({ width: e.getBoundingClientRect().width, scroll: e.scrollWidth, client: e.clientWidth }))`,
    )) as { width: number; scroll: number; client: number }[];
    expect(host.width).toBe(300);
    expect(scroll.scroll).toBeGreaterThan(scroll.client);
  });

  it('wrap breaks the line instead, and the number stays on its first row', async () => {
    const page = await setup(`<ss-code wrap line-numbers code="${'x '.repeat(200)}&#10;b"></ss-code>`, 300);
    const scroll = (await page.evaluate(`(() => { const s = ${inShadow('.ss-code__scroll')}; return { scroll: s.scrollWidth, client: s.clientWidth }; })()`)) as {
      scroll: number;
      client: number;
    };
    expect(scroll.scroll).toBe(scroll.client);
    const [first, second] = (await page.evaluate(
      `Array.from(document.querySelector('ss-code').shadowRoot.querySelectorAll('.ss-code__line')).map(l => ({ top: l.getBoundingClientRect().top, num: l.querySelector('.ss-code__number').getBoundingClientRect().top, height: l.getBoundingClientRect().height }))`,
    )) as { top: number; num: number; height: number }[];
    expect(first.num).toBe(first.top);
    expect(first.height).toBeGreaterThan(second.height * 2);
  });

  it('a highlighted line is tinted across the whole scrolled width', async () => {
    const page = await setup(`<ss-code code="a&#10;${'y'.repeat(200)}" highlight-lines="1"></ss-code>`, 300);
    const [line, lines] = (await page.evaluate(
      `[${inShadow('.ss-code__line--highlighted')}, ${inShadow('.ss-code__lines')}].map(e => ({ width: e.getBoundingClientRect().width, bg: getComputedStyle(e).backgroundColor }))`,
    )) as { width: number; bg: string }[];
    expect(line.width).toBe(lines.width);
    expect(lines.width).toBeGreaterThan(300);
    expect(line.bg).not.toBe('rgba(0, 0, 0, 0)');
  });

  it('slotted markup keeps its own nodes, so the page styles it, and lines up numbers and tints', async () => {
    const page = await setup(
      '<style>.kw { color: rgb(200, 0, 0); }</style><ss-code line-numbers highlight-lines="2"><span class="kw">func</span> a():\n\t<span class="kw">pass</span></ss-code>',
    );
    expect(await page.evaluate(`getComputedStyle(document.querySelector('.kw')).color`)).toBe('rgb(200, 0, 0)');
    const g = (await page.evaluate(
      `(() => { const r = document.querySelector('ss-code').shadowRoot; const kws = document.querySelectorAll('.kw'); const band = r.querySelector('.ss-code__band').getBoundingClientRect(); const gutter = r.querySelector('.ss-code__gutter'); return { gutter: gutter.textContent, gutterTop: gutter.getBoundingClientRect().top, band: band.top, bandHeight: band.height, second: kws[1].getBoundingClientRect().top, first: kws[0].getBoundingClientRect().top }; })()`,
    )) as { gutter: string; gutterTop: number; band: number; bandHeight: number; second: number; first: number };
    expect(g.gutter).toBe('1\n2');
    // The band sits one line height below the first line, where the second is.
    expect(Math.abs(g.band - (g.gutterTop + g.bandHeight))).toBeLessThanOrEqual(1);
    expect(g.second).toBeGreaterThanOrEqual(g.band);
    expect(g.second).toBeLessThan(g.band + g.bandHeight);
    expect(g.second).toBeGreaterThan(g.first);
  });

  it('follows the page rewriting its text', async () => {
    const page = await setup('<ss-code>old</ss-code>');
    await page.evaluate(`document.querySelector('ss-code').firstChild.data = 'new'`);
    await page.waitForChanges();
    expect(await page.evaluate(`${inShadow('.ss-code__text')}.textContent`)).toBe('new');
  });

  it('is a focusable region named by its file name', async () => {
    const page = await setup('<ss-code filename="main.gd" code="a"></ss-code>');
    expect(await axNodeNamed(page, 'region', 'main.gd')).not.toBeNull();
    expect(await axNodeNamed(page, 'button', 'Copy')).not.toBeNull();
  });

  it('follows its own tokens', async () => {
    const page = await setup('<ss-code code="a"></ss-code>');
    await page.addStyleTag({ content: ':root { --ss-code-background: rgb(1, 2, 3); }' });
    expect(await page.evaluate(`getComputedStyle(${inShadow('.ss-code')}).backgroundColor`)).toBe('rgb(1, 2, 3)');
  });

  it('with no header, the copy button shows on a device that cannot hover', async () => {
    // The test browser reports (hover: none) and puppeteer cannot emulate
    // hover (see docs/conventions.md), so this is the case it can check: the
    // button is never hidden where a pointer could not reveal it.
    const page = await setup('<ss-code code="a"></ss-code>');
    expect(await page.evaluate(`matchMedia('(hover: none)').matches`)).toBe(true);
    expect(await page.evaluate(`getComputedStyle(${inShadow('.ss-code__floating')}).opacity`)).toBe('1');
  });
});
