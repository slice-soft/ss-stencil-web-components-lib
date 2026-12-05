import { newTestPage, useTokens } from '../../../../test/utils';

const cap = (selector: string) =>
  `(() => { const k = document.querySelector(${JSON.stringify(selector)}).shadowRoot.querySelector('.ss-kbd__key'); const s = getComputedStyle(k); const r = k.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height, edge: s.borderBottomWidth, side: s.borderTopWidth, font: s.fontFamily, size: s.fontSize, bg: s.backgroundColor, transform: s.transform }; })()`;
type Cap = { top: number; bottom: number; height: number; edge: string; side: string; font: string; size: string; bg: string; transform: string };

describe('ss-kbd', () => {
  it('reads as its keys and separator', async () => {
    const page = await newTestPage();
    await page.setContent('<p id="p">Press <ss-kbd keys="Ctrl+K"></ss-kbd> to search</p>');
    const text = await page.evaluate(`document.querySelector('ss-kbd').shadowRoot.querySelector('.ss-kbd').innerText.replace(/\\s+/g, '')`);
    expect(text).toBe('Ctrl+K');
  });

  it('draws a cap deeper at the bottom, in the mono family', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-kbd id="a">A</ss-kbd>');
    await useTokens(page);
    const a = (await page.evaluate(cap('#a'))) as Cap;
    expect(parseFloat(a.edge)).toBeGreaterThan(parseFloat(a.side));
    expect(a.font).toMatch(/mono/i);
  });

  it('pressed drops the cap to its base, without a transform', async () => {
    const page = await newTestPage();
    await page.setContent('<div style="display:flex;align-items:flex-start"><ss-kbd id="up">A</ss-kbd><ss-kbd id="down" pressed>A</ss-kbd></div>');
    await useTokens(page);
    const up = (await page.evaluate(cap('#up'))) as Cap;
    const down = (await page.evaluate(cap('#down'))) as Cap;
    expect(down.edge).toBe(down.side);
    expect(down.top).toBeGreaterThan(up.top);
    expect(down.bottom).toBe(up.bottom);
    expect(down.bg).not.toBe(up.bg);
    expect(down.transform).toBe('none');
  });

  it('sizes grow from sm to lg', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-kbd id="sm" size="sm">A</ss-kbd><ss-kbd id="md">A</ss-kbd><ss-kbd id="lg" size="lg">A</ss-kbd>');
    await useTokens(page);
    const [sm, md, lg] = (await Promise.all(['#sm', '#md', '#lg'].map(s => page.evaluate(cap(s))))) as Cap[];
    expect(parseFloat(sm.size)).toBeLessThan(parseFloat(md.size));
    expect(parseFloat(md.size)).toBeLessThan(parseFloat(lg.size));
    expect(sm.height).toBeLessThan(lg.height);
  });

  it('follows its own tokens', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-kbd id="a">A</ss-kbd>');
    await useTokens(page);
    await page.addStyleTag({ content: ':root { --ss-kbd-background: rgb(1, 2, 3); }' });
    expect(((await page.evaluate(cap('#a'))) as Cap).bg).toBe('rgb(1, 2, 3)');
  });
});
