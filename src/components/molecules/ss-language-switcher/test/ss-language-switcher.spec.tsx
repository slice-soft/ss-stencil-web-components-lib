import { newSpecPage } from '@stencil/core/testing';
import { SsLanguageSwitcher } from '../ss-language-switcher';

const LANGUAGES = [
  { code: 'en', label: 'EN', href: '/en/' },
  { code: 'es', label: 'ES', href: '/es/' },
];

async function render(html: string, languages?: unknown) {
  const page = await newSpecPage({ components: [SsLanguageSwitcher], html });
  if (languages !== undefined) {
    (page.root as unknown as { languages: unknown }).languages = languages;
    await page.waitForChanges();
  }
  return { page, shadow: page.root!.shadowRoot! };
}

const links = (shadow: ShadowRoot) => Array.from(shadow.querySelectorAll('a'));

describe('ss-language-switcher', () => {
  it('renders a named nav with one real link per language, in a list', async () => {
    const { shadow } = await render(`<ss-language-switcher current="es"></ss-language-switcher>`, LANGUAGES);
    const nav = shadow.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Language');
    expect(shadow.querySelectorAll('ul > li > a').length).toBe(2);
    expect(shadow.querySelector('button')).toBeNull();
    expect(links(shadow).map(a => [a.getAttribute('href'), a.getAttribute('hreflang'), a.getAttribute('lang'), a.textContent])).toEqual([
      ['/en/', 'en', 'en', 'EN'],
      ['/es/', 'es', 'es', 'ES'],
    ]);
  });

  it('marks only the current language, with aria-current="true"', async () => {
    const { shadow } = await render(`<ss-language-switcher current="ES"></ss-language-switcher>`, LANGUAGES);
    expect(links(shadow).map(a => a.getAttribute('aria-current'))).toEqual([null, 'true']);
    expect(links(shadow)[1].classList.contains('ss-language-switcher__item--current')).toBe(true);
  });

  it('marks nothing current when current is not one of the languages', async () => {
    const { shadow } = await render(`<ss-language-switcher current="fr"></ss-language-switcher>`, LANGUAGES);
    expect(links(shadow).filter(a => a.hasAttribute('aria-current'))).toEqual([]);
  });

  it('reads the languages from a JSON attribute', async () => {
    const json = JSON.stringify(LANGUAGES).replace(/"/g, '&quot;');
    const { shadow } = await render(`<ss-language-switcher languages="${json}" current="en"></ss-language-switcher>`);
    expect(links(shadow).map(a => a.textContent)).toEqual(['EN', 'ES']);
    expect(links(shadow)[0].getAttribute('aria-current')).toBe('true');
  });

  it('takes its own accessible name and id', async () => {
    const { shadow } = await render(`<ss-language-switcher accessibility-label="Idioma" x-id="lang"></ss-language-switcher>`, LANGUAGES);
    const nav = shadow.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Idioma');
    expect(nav.id).toBe('lang');
  });

  it('renders no nav at all with no languages, or none valid', async () => {
    expect((await render(`<ss-language-switcher></ss-language-switcher>`)).shadow.querySelector('nav')).toBeNull();
    expect((await render(`<ss-language-switcher languages="[{"></ss-language-switcher>`)).shadow.querySelector('nav')).toBeNull();
    expect((await render(`<ss-language-switcher></ss-language-switcher>`, [{ code: 'en', label: 'EN', href: '' }])).shadow.querySelector('nav')).toBeNull();
  });
});
