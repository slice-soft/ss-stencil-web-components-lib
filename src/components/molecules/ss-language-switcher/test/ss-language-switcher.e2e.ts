import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

const LANGUAGES = JSON.stringify([
  { code: 'en', label: 'EN', href: '#en' },
  { code: 'es', label: 'ES', href: '#es' },
  { code: 'pt-BR', label: 'PT', href: '#pt' },
]).replace(/"/g, '&quot;');

async function setup(): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(`<ss-language-switcher languages="${LANGUAGES}" current="es"></ss-language-switcher>`);
  await useTokens(page);
  return page;
}

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const item = (page: E2EPage, hreflang: string, property: string) =>
  js<string>(page, `getComputedStyle(document.querySelector('ss-language-switcher').shadowRoot.querySelector('a[hreflang="${hreflang}"]')).${property}`);
// What a token resolves to, read through the same property.
const token = (page: E2EPage, name: string, property: string) =>
  js<string>(
    page,
    `(() => { const probe = document.createElement('div'); probe.style.${property} = 'var(${name})'; document.body.append(probe); const value = getComputedStyle(probe).${property}; probe.remove(); return value; })()`,
  );

describe('ss-language-switcher', () => {
  it('is a navigation of links, the current one announced as current', async () => {
    const page = await setup();
    expect(await axNodeNamed(page, 'navigation', 'Language')).not.toBeNull();
    expect(await axNodeNamed(page, 'link', 'EN')).not.toBeNull();
    expect(await axNodeNamed(page, 'button', 'EN')).toBeNull();
    const current = await js<string[]>(page, `[...document.querySelector('ss-language-switcher').shadowRoot.querySelectorAll('a[aria-current="true"]')].map(a => a.textContent)`);
    expect(current).toEqual(['ES']);
  });

  it('follows the link of a language', async () => {
    const page = await setup();
    await (await page.find('ss-language-switcher >>> a[hreflang="pt-BR"]')).click();
    expect(await js<string>(page, 'location.hash')).toBe('#pt');
  });

  it('draws the items from its own tokens: current filled, the rest muted, hover tinted', async () => {
    const page = await setup();
    expect(await item(page, 'es', 'backgroundColor')).toBe(await token(page, '--ss-language-switcher-item-current-background', 'backgroundColor'));
    expect(await item(page, 'es', 'color')).toBe(await token(page, '--ss-language-switcher-item-current-foreground', 'color'));
    expect(await item(page, 'en', 'color')).toBe(await token(page, '--ss-language-switcher-item-foreground', 'color'));
    expect(await item(page, 'en', 'fontFamily')).toBe(await token(page, '--ss-language-switcher-item-font-family', 'fontFamily'));
    await (await page.find('ss-language-switcher >>> a[hreflang="en"]')).hover();
    expect(await item(page, 'en', 'backgroundColor')).toBe(await token(page, '--ss-language-switcher-item-hover-background', 'backgroundColor'));
    expect(await item(page, 'en', 'color')).toBe(await token(page, '--ss-language-switcher-item-hover-foreground', 'color'));
  });

  it('shows a focus ring on the link reached with Tab', async () => {
    const page = await setup();
    await page.keyboard.press('Tab');
    expect(await item(page, 'en', 'outlineStyle')).toBe('solid');
    expect(await item(page, 'en', 'outlineColor')).toBe(await token(page, '--ss-language-switcher-focus-ring-color', 'color'));
  });
});
