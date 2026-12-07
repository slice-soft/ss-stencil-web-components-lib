import { newSpecPage } from '@stencil/core/testing';
import { SsThemeToggle } from '../ss-theme-toggle';
import { getRoot, getShadowRoot } from '../../../../test/utils';

async function toggle(html = `<ss-theme-toggle></ss-theme-toggle>`) {
  const page = await newSpecPage({ components: [SsThemeToggle], html });
  return { page, button: getShadowRoot(getRoot(page)).querySelector('button') };
}

describe('ss-theme-toggle', () => {
  beforeEach(() => window.localStorage?.clear());

  it('is a named toggle button, not pressed in the light theme', async () => {
    const { button } = await toggle();
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Dark theme');
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('switches to dark on click, stores the choice and announces it', async () => {
    const { page, button } = await toggle(`<ss-theme-toggle storage-key="site-theme" x-id="t"></ss-theme-toggle>`);
    const changed = jest.fn();
    page.body.addEventListener('ssThemeChange', (event: CustomEvent) => changed(event.detail));
    button.click();
    await page.waitForChanges();
    expect(page.doc.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(page.win.localStorage.getItem('site-theme')).toBe('dark');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(changed).toHaveBeenCalledWith({ theme: 'dark', xId: 't' });
  });

  it('takes the accessible name from accessibility-label', async () => {
    const { button } = await toggle(`<ss-theme-toggle accessibility-label="Tema oscuro"></ss-theme-toggle>`);
    expect(button.getAttribute('aria-label')).toBe('Tema oscuro');
  });
});
