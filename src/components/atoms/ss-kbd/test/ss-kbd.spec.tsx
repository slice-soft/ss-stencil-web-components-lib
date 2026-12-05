import { newSpecPage } from '@stencil/core/testing';
import { SsKbd } from '../ss-kbd';
import { parseKeys } from '../../../../utils/keys';

describe('parseKeys', () => {
  it.each([
    ['Ctrl+K', ['Ctrl', 'K']],
    ['Ctrl + Shift + P', ['Ctrl', 'Shift', 'P']],
    ['Ctrl++', ['Ctrl', '+']],
    ['+', ['+']],
    ['Space', ['Space']],
    ['', []],
    [undefined, []],
  ])('%p', (keys, expected) => {
    expect(parseKeys(keys as string | undefined)).toEqual(expected);
  });
});

describe('ss-kbd', () => {
  const keysOf = (page: { root?: HTMLElement }) => Array.from(page.root!.shadowRoot!.querySelectorAll('.ss-kbd__key')).map(k => k.textContent);

  it('draws one cap per key, with the separator between them, inside one <kbd>', async () => {
    const page = await newSpecPage({ components: [SsKbd], html: `<ss-kbd keys="Ctrl+K"></ss-kbd>` });
    const root = page.root!.shadowRoot!.querySelector('.ss-kbd')!;
    expect(root.tagName).toBe('KBD');
    expect(keysOf(page)).toEqual(['Ctrl', 'K']);
    expect(root.textContent).toBe('Ctrl+K');
    expect(root.querySelectorAll('kbd.ss-kbd__key').length).toBe(2);
  });

  it('takes a custom separator', async () => {
    const page = await newSpecPage({ components: [SsKbd], html: `<ss-kbd keys="Ctrl+K" separator=" then "></ss-kbd>` });
    expect(page.root!.shadowRoot!.querySelector('.ss-kbd')!.textContent).toBe('Ctrl then K');
  });

  it('draws slotted text as one cap when keys is not set', async () => {
    const page = await newSpecPage({ components: [SsKbd], html: `<ss-kbd>Space</ss-kbd>` });
    const caps = page.root!.shadowRoot!.querySelectorAll('.ss-kbd__key');
    expect(caps.length).toBe(1);
    expect(caps[0].querySelector('slot')).not.toBeNull();
    expect(page.root!.textContent).toBe('Space');
  });

  it('reflects size and pressed in its classes', async () => {
    const page = await newSpecPage({ components: [SsKbd], html: `<ss-kbd keys="A" size="lg" pressed></ss-kbd>` });
    const root = page.root!.shadowRoot!.querySelector('.ss-kbd')!;
    expect(root.classList.contains('ss-kbd--lg')).toBe(true);
    expect(root.classList.contains('ss-kbd--pressed')).toBe(true);
  });
});
