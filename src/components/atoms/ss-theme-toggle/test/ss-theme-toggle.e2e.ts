import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage } from '../../../../test/utils';

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const theme = (page: E2EPage) => js<string | null>(page, `document.documentElement.getAttribute('data-theme')`);

async function setup(html = `<ss-theme-toggle></ss-theme-toggle>`, before?: (page: E2EPage) => Promise<void>): Promise<E2EPage> {
  const page = await newTestPage();
  if (before) await before(page);
  // Every test page shares one origin, and so one localStorage. The sizes are
  // set by hand: useTokens would set data-theme itself, which is under test.
  await page.setContent(`<script>localStorage.clear()</script><style>:root { --ss-theme-toggle-size: 40px; --ss-theme-toggle-icon-size: 20px; }</style>${html}`);
  await page.waitForChanges();
  return page;
}

describe('ss-theme-toggle', () => {
  it('follows the system preference when nothing is stored', async () => {
    const page = await setup(undefined, p => p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]));
    expect(await theme(page)).toBe('dark');
    expect((await axNodeNamed(page, 'button', 'Dark theme'))?.pressed).toBe(true);
  });

  it('keeps following the system until someone chooses', async () => {
    const page = await setup();
    expect(await theme(page)).toBe('light');
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await page.waitForChanges();
    expect(await theme(page)).toBe('dark');
  });

  it('keeps the theme the page set when nothing is stored', async () => {
    const page = await setup(`<script>document.documentElement.setAttribute('data-theme', 'dark')</script><ss-theme-toggle></ss-theme-toggle>`);
    expect(await theme(page)).toBe('dark');
  });

  it('switches on click and remembers the choice under its key', async () => {
    const page = await setup(`<ss-theme-toggle storage-key="site-theme"></ss-theme-toggle>`);
    await (await page.find('ss-theme-toggle >>> button')).click();
    await page.waitForChanges();
    expect(await theme(page)).toBe('dark');
    expect(await js(page, `localStorage.getItem('site-theme')`)).toBe('dark');
    expect((await axNodeNamed(page, 'button', 'Dark theme'))?.pressed).toBe(true);
  });

  it('a stored choice wins over the system preference', async () => {
    const page = await setup(`<script>localStorage.setItem('ss-theme', 'light')</script><ss-theme-toggle></ss-theme-toggle>`, p =>
      p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]),
    );
    expect(await theme(page)).toBe('light');
  });

  it('keeps several toggles in step', async () => {
    const page = await setup(`<ss-theme-toggle id="a"></ss-theme-toggle><ss-theme-toggle id="b"></ss-theme-toggle>`);
    await (await page.find('#a >>> button')).click();
    await page.waitForChanges();
    expect(await js(page, `document.querySelector('#b').shadowRoot.querySelector('button').getAttribute('aria-pressed')`)).toBe('true');
  });

  it('is reached and pressed with the keyboard', async () => {
    const page = await setup(`<button id="before">x</button><ss-theme-toggle></ss-theme-toggle>`);
    await page.focus('#before');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForChanges();
    expect(await theme(page)).toBe('dark');
  });
});
