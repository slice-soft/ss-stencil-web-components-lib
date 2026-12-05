import { newSpecPage } from '@stencil/core/testing';
import { SsCode } from '../ss-code';
import { normalizeCode, parseLineRanges } from '../../../../utils/code';

describe('normalizeCode', () => {
  it('drops surrounding blank lines and the shared indentation', () => {
    expect(normalizeCode('\n    func a():\n      pass\n\n    b()\n  ')).toBe('func a():\n  pass\n\nb()');
  });

  it('keeps code that is already flush, and handles CRLF and nothing', () => {
    expect(normalizeCode('a\r\n  b')).toBe('a\n  b');
    expect(normalizeCode('')).toBe('');
    expect(normalizeCode(undefined)).toBe('');
  });
});

describe('parseLineRanges', () => {
  it('reads single lines and ranges', () => {
    expect([...parseLineRanges('2,4-5')]).toEqual([2, 4, 5]);
    expect([...parseLineRanges(' 3 , 1 ')].sort()).toEqual([1, 3]);
    expect([...parseLineRanges('5-4')]).toEqual([4, 5]);
  });

  it('skips what is not a line', () => {
    expect([...parseLineRanges('a, 0, -2, 1-x')]).toEqual([]);
    expect([...parseLineRanges(undefined)]).toEqual([]);
    expect(parseLineRanges('1-999999').size).toBe(0);
  });
});

describe('ss-code', () => {
  const shadow = (page: { root?: HTMLElement }) => page.root!.shadowRoot!;
  const lines = (page: { root?: HTMLElement }) => Array.from(shadow(page).querySelectorAll('.ss-code__text')).map(l => l.textContent);

  it('draws the code prop one line at a time, normalized', async () => {
    const page = await newSpecPage({ components: [SsCode], html: `<ss-code></ss-code>` });
    page.root!.code = '\n  a\n    b\n';
    await page.waitForChanges();
    expect(lines(page)).toEqual(['a', '  b']);
  });

  it('draws plain slotted text the same way, and keeps the slot out of view', async () => {
    const page = await newSpecPage({ components: [SsCode], html: `<ss-code>\n  x = 1\n  y = 2\n</ss-code>` });
    expect(lines(page)).toEqual(['x = 1', 'y = 2']);
    expect(shadow(page).querySelector('.ss-code__source')!.hasAttribute('hidden')).toBe(true);
  });

  it('shows slotted markup as given, inside the code element', async () => {
    const page = await newSpecPage({ components: [SsCode], html: `<ss-code><span class="kw">var</span> a</ss-code>` });
    expect(shadow(page).querySelector('.ss-code__code > slot')).not.toBeNull();
    expect(shadow(page).querySelector('.ss-code')!.classList.contains('ss-code--markup')).toBe(true);
  });

  it('the header shows the file name over the language', async () => {
    const page = await newSpecPage({ components: [SsCode], html: `<ss-code language="cfg" filename="addonkit.cfg" code="a"></ss-code>` });
    expect(shadow(page).querySelector('.ss-code__title')!.textContent).toBe('addonkit.cfg');
    expect(shadow(page).querySelector('.ss-code__scroll')!.getAttribute('aria-label')).toBe('addonkit.cfg');
  });

  it('with neither, there is no header and the copy button floats', async () => {
    const page = await newSpecPage({ components: [SsCode], html: `<ss-code code="a"></ss-code>` });
    expect(shadow(page).querySelector('.ss-code__header')).toBeNull();
    expect(shadow(page).querySelector('.ss-code__floating .ss-code__copy')).not.toBeNull();
    expect(shadow(page).querySelector('.ss-code__scroll')!.getAttribute('aria-label')).toBe('Code');
  });

  it('copyable="false" draws no button', async () => {
    const page = await newSpecPage({ components: [SsCode], html: `<ss-code code="a" language="sh" copyable="false"></ss-code>` });
    expect(shadow(page).querySelector('.ss-code__copy')).toBeNull();
  });

  it('marks highlighted lines and numbers them', async () => {
    const page = await newSpecPage({ components: [SsCode], html: `<ss-code code="a&#10;b&#10;c" highlight-lines="2" line-numbers></ss-code>` });
    const marked = shadow(page).querySelectorAll('mark.ss-code__text');
    expect(marked.length).toBe(1);
    expect(marked[0].textContent).toBe('b');
    expect(Array.from(shadow(page).querySelectorAll('.ss-code__number')).map(n => n.textContent)).toEqual(['1', '2', '3']);
  });

  it('the scroll region takes focus unless it wraps', async () => {
    const page = await newSpecPage({ components: [SsCode], html: `<ss-code code="a"></ss-code><ss-code code="a" wrap></ss-code>` });
    const [scrolls, wraps] = Array.from(page.body.querySelectorAll('ss-code')).map(c => c.shadowRoot!.querySelector('.ss-code__scroll')!);
    expect(scrolls.getAttribute('tabindex')).toBe('0');
    expect(wraps.getAttribute('tabindex')).toBeNull();
  });
});
