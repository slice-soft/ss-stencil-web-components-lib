import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

const inner = (page: any, selector = '.ss-button') =>
  page.evaluate(`(() => {
  const el = document.querySelector('ss-button').shadowRoot.querySelector('${selector}');
  return el && { tag: el.tagName, href: el.getAttribute('href'), target: el.getAttribute('target'), rel: el.getAttribute('rel'), download: el.getAttribute('download'), tabindex: el.getAttribute('tabindex'), ariaDisabled: el.getAttribute('aria-disabled'), type: el.getAttribute('type') };
})()`);
const clickInner = (page: any) => page.evaluate(`document.querySelector('ss-button').shadowRoot.querySelector('.ss-button').click()`);

describe('ss-button with href', () => {
  it('renders a link with the link attributes', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-button label="Docs" href="/docs" target="_blank" download="guide.pdf"></ss-button>');
    expect(await inner(page)).toEqual({
      tag: 'A',
      href: '/docs',
      target: '_blank',
      rel: 'noopener noreferrer',
      download: 'guide.pdf',
      tabindex: null,
      ariaDisabled: null,
      type: null,
    });
    expect(await axNodeNamed(page, 'link', 'Docs')).not.toBeNull();
    expect(await axNodeNamed(page, 'button', 'Docs')).toBeNull();
  });

  it('keeps a rel the author sets', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-button label="GitHub" href="https://github.com" target="_blank" rel="me"></ss-button>');
    expect((await inner(page)).rel).toBe('me');
  });

  it('emits ssClick on every click: a link is never disabled after one', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-button label="Section" href="#tools" x-id="cta"></ss-button><div id="tools"></div>');
    const spy = await page.spyOnEvent('ssClick');
    await clickInner(page);
    await page.waitForChanges();
    await clickInner(page);
    expect(spy).toHaveReceivedEventTimes(2);
    expect(spy).toHaveReceivedEventDetail({ xId: 'cta' });
    expect((await inner(page)).href).toBe('#tools');
  });

  it('drops the href when disabled, and stays a link to assistive technology', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-button label="Soon" href="/soon" disabled></ss-button>');
    const spy = await page.spyOnEvent('ssClick');
    const state = await inner(page);
    expect(state.href).toBeNull();
    expect(state.ariaDisabled).toBe('true');
    expect(state.tabindex).toBe('-1');
    await clickInner(page);
    expect(spy).not.toHaveReceivedEvent();
    expect(await axNodeNamed(page, 'link', 'Soon')).not.toBeNull();
    expect(await page.evaluate('location.pathname')).not.toBe('/soon');
  });

  it('looks like the button: no underline, the button colors, dimmed when disabled', async () => {
    const page = await newTestPage();
    await page.setContent(
      '<ss-button label="A" href="/a"></ss-button><ss-button label="B"></ss-button><ss-button label="C" href="/c" disabled></ss-button><ss-button label="D" disabled></ss-button>',
    );
    await useTokens(page);
    const styles = await page.evaluate(`[...document.querySelectorAll('ss-button')].map(host => {
      const s = getComputedStyle(host.shadowRoot.querySelector('.ss-button'));
      const r = host.shadowRoot.querySelector('.ss-button').getBoundingClientRect();
      return { decoration: s.textDecorationLine, color: s.color, background: s.backgroundColor, opacity: s.opacity, cursor: s.cursor, display: s.display, lineHeight: s.lineHeight, font: s.font, height: r.height, padding: s.padding, boxSizing: s.boxSizing };
    })`);
    const [link, button, disabledLink, disabledButton] = styles as any[];
    expect(link).toEqual(button);
    expect(disabledLink).toEqual(disabledButton);
  });
});
