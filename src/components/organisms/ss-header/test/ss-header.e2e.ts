import type { E2EPage } from '@stencil/core/testing';
import { axNodeByRole, axNodeNamed, emulateFocus, newTestPage, useTokens } from '../../../../test/utils';

const HEADER = `
  <ss-header sticky solid="scroll">
    <a slot="brand" href="#">SliceSoft</a>
    <ss-nav accessibility-label="Sections">
      <ss-nav-item href="#features" label="Features"></ss-nav-item>
      <ss-nav-item href="#pricing" label="Pricing"></ss-nav-item>
    </ss-nav>
    <ss-button slot="actions" href="#start" label="Start"></ss-button>
  </ss-header>
  <main style="height: 3000px"><p id="features">Features</p></main>`;

async function setup(width: number, content = HEADER): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setViewport({ width, height: 800 });
  await page.setContent(content);
  await useTokens(page);
  await emulateFocus(page);
  await page.waitForChanges();
  return page;
}

// The accessible name of what has focus, through shadow roots.
const deepestActiveText = (page: E2EPage) =>
  page.evaluate(`(() => {
    let a = document.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    return (a.getAttribute('aria-label') || a.textContent || '').trim();
  })()`) as Promise<string>;
const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const shadow = `document.querySelector('ss-header').shadowRoot`;
const menuButton = (page: E2EPage) => page.find('ss-header >>> .ss-header__menu-button');
const drawerOpen = (page: E2EPage) => js<boolean>(page, `!!${shadow}.querySelector('ss-drawer')?.open`);

describe('ss-header', () => {
  it('is the page banner, with the navigation in the bar on a wide screen', async () => {
    const page = await setup(1280);
    expect(await axNodeByRole(page, 'banner', () => true)).not.toBeNull();
    expect(await axNodeNamed(page, 'link', 'Pricing')).not.toBeNull();
    expect(await menuButton(page)).toBeNull();
  });

  it('moves the navigation behind a menu button on a phone', async () => {
    const page = await setup(375);
    const button = await axNodeNamed(page, 'button', 'Menu');
    expect(button?.expanded).toBe(false);
    expect(button?.haspopup).toBe('dialog');
    expect(await axNodeNamed(page, 'link', 'Pricing')).toBeNull();
    expect(await axNodeNamed(page, 'link', 'Start')).not.toBeNull();
  });

  it('opens the drawer with the links, vertical, and keeps focus inside it', async () => {
    const page = await setup(375);
    await (await menuButton(page)).click();
    await page.waitForChanges();
    expect(await drawerOpen(page)).toBe(true);
    expect((await axNodeNamed(page, 'button', 'Menu'))?.expanded).toBe(true);
    expect(await axNodeNamed(page, 'link', 'Pricing')).not.toBeNull();
    expect(await js(page, `document.querySelector('ss-nav').orientation`)).toBe('vertical');

    // Tab cycles through the drawer: its close button and the two links.
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      seen.push(await deepestActiveText(page));
    }
    expect(seen).toContain('Features');
    expect(seen).toContain('Pricing');
    expect(seen).not.toContain('Start');
  });

  it('closes on Escape and gives focus back to the menu button', async () => {
    const page = await setup(375);
    await (await menuButton(page)).click();
    await page.waitForChanges();
    await page.keyboard.press('Escape');
    await page.waitForChanges();
    expect(await drawerOpen(page)).toBe(false);
    expect(await js(page, `${shadow}.activeElement?.classList.contains('ss-header__menu-button')`)).toBe(true);
  });

  it('closes when a link in it is followed', async () => {
    const page = await setup(375);
    await (await menuButton(page)).click();
    await page.waitForChanges();
    await (await page.find('ss-nav-item[label="Features"] a')).click();
    await page.waitForChanges();
    expect(await drawerOpen(page)).toBe(false);
  });

  it('puts the navigation back in the bar, horizontal, when the screen widens', async () => {
    const page = await setup(375);
    await (await menuButton(page)).click();
    await page.waitForChanges();
    await page.setViewport({ width: 1280, height: 800 });
    await page.waitForChanges();
    expect(await menuButton(page)).toBeNull();
    expect(await js(page, `document.querySelector('ss-nav').orientation`)).toBe('horizontal');
    expect(await axNodeNamed(page, 'link', 'Pricing')).not.toBeNull();
  });

  it('stays open when something inside the menu opens or closes', async () => {
    const page = await setup(375);
    await (await menuButton(page)).click();
    await page.waitForChanges();
    // A dropdown or accordion in the menu bubbles the same event the drawer sends.
    await js(page, `document.querySelector('ss-nav').dispatchEvent(new CustomEvent('ssOpenChange', { bubbles: true, composed: true, detail: { open: false } }))`);
    await page.waitForChanges();
    expect(await drawerOpen(page)).toBe(true);
  });

  it('turns a nav added while the menu is open', async () => {
    const page = await setup(375);
    await (await menuButton(page)).click();
    await page.waitForChanges();
    await js(page, `(() => { const nav = document.createElement('ss-nav'); nav.id = 'late'; document.querySelector('ss-header').appendChild(nav); })()`);
    await page.waitForChanges();
    expect(await js(page, `document.querySelector('#late').orientation`)).toBe('vertical');
  });

  it('turns its nav when the header itself sits in a named slot', async () => {
    const page = await setup(375, `<div slot="top">${HEADER}</div>`);
    await (await menuButton(page)).click();
    await page.waitForChanges();
    expect(await js(page, `document.querySelector('ss-nav').orientation`)).toBe('vertical');
  });

  it('still follows the width and the scroll after it is moved', async () => {
    const page = await setup(1280);
    await js(page, `(() => { const h = document.querySelector('ss-header'); h.remove(); document.body.prepend(h); })()`);
    await page.waitForChanges();
    await page.setViewport({ width: 375, height: 800 });
    await page.waitForChanges();
    expect(await menuButton(page)).not.toBeNull();
    await js(page, `window.scrollTo(0, 400)`);
    await page.waitForChanges();
    expect(await js(page, `${shadow}.querySelector('header').classList.contains('ss-header--solid')`)).toBe(true);
  });

  it('draws its surface only once the page has scrolled, and stays at the top', async () => {
    const page = await setup(1280);
    const surface = () => js<string>(page, `getComputedStyle(${shadow}.querySelector('header')).backgroundColor`);
    expect(await surface()).toBe('rgba(0, 0, 0, 0)');
    await page.evaluate(`window.scrollTo(0, 600)`);
    await page.waitForChanges();
    await page.evaluate(`new Promise(r => setTimeout(r, 50))`);
    expect(await surface()).not.toBe('rgba(0, 0, 0, 0)');
    expect(await js<number>(page, `Math.round(document.querySelector('ss-header').getBoundingClientRect().top)`)).toBe(0);
  });

  it('never filters the bar itself, so the drawer is placed against the viewport', async () => {
    const page = await setup(375);
    await page.evaluate(`window.scrollTo(0, 600)`);
    await (await menuButton(page)).click();
    await page.waitForChanges();
    const header = await js<{ filter: string; backdrop: string }>(
      page,
      `(() => { const s = getComputedStyle(${shadow}.querySelector('header')); return { filter: s.filter, backdrop: s.backdropFilter }; })()`,
    );
    expect(header).toEqual({ filter: 'none', backdrop: 'none' });
    const height = await js<number>(page, `Math.round(document.querySelector('ss-header').shadowRoot.querySelector('ss-drawer .ss-drawer__panel').getBoundingClientRect().height)`);
    expect(height).toBe(800);
  });

  describe('while transparent', () => {
    // The color a token resolves to, read the way the item's own color is.
    const token = (page: E2EPage, name: string, property = 'color') =>
      js<string>(
        page,
        `(() => { const probe = document.createElement('div'); probe.style.${property} = 'var(${name})'; document.body.append(probe); const value = getComputedStyle(probe).${property}; probe.remove(); return value; })()`,
      );
    const item = (page: E2EPage, href: string, property = 'color') => js<string>(page, `getComputedStyle(document.querySelector('ss-nav-item[href="${href}"] a')).${property}`);
    const CURRENT = HEADER.replace('<ss-nav accessibility-label="Sections">', '<ss-nav accessibility-label="Sections" value="#pricing">');

    it('colors the bar and its nav items with the header transparent tokens before the page scrolls', async () => {
      const page = await setup(1280, CURRENT);
      expect(await js<string>(page, `getComputedStyle(${shadow}.querySelector('header')).color`)).toBe(await token(page, '--ss-header-transparent-foreground'));
      expect(await item(page, '#features')).toBe(await token(page, '--ss-header-transparent-item-foreground'));
      expect(await item(page, '#pricing')).toBe(await token(page, '--ss-header-transparent-item-current-foreground'));
      expect(await item(page, '#pricing', 'backgroundColor')).toBe(await token(page, '--ss-header-transparent-item-current-background', 'backgroundColor'));
    });

    it('gives the nav items their own colors back once the page has scrolled', async () => {
      const page = await setup(1280, CURRENT);
      await page.evaluate(`window.scrollTo(0, 600)`);
      await page.waitForChanges();
      expect(await js<string>(page, `getComputedStyle(${shadow}.querySelector('header')).color`)).toBe(await token(page, '--ss-header-foreground'));
      expect(await item(page, '#features')).toBe(await token(page, '--ss-nav-item-foreground'));
      expect(await item(page, '#pricing')).toBe(await token(page, '--ss-nav-item-current-foreground'));
      expect(await item(page, '#pricing', 'backgroundColor')).toBe(await token(page, '--ss-nav-item-current-background', 'backgroundColor'));
    });

    it('takes the transparent hover background on a hovered item', async () => {
      const page = await setup(1280);
      await (await page.find('ss-nav-item[href="#features"] a')).hover();
      expect(await item(page, '#features', 'backgroundColor')).toBe(await token(page, '--ss-header-transparent-item-hover-background', 'backgroundColor'));
      expect(await item(page, '#features')).toBe(await token(page, '--ss-header-transparent-foreground'));
    });

    it('draws the focus ring of an item in the transparent foreground', async () => {
      const page = await setup(1280);
      await page.keyboard.press('Tab'); // the brand link
      await page.keyboard.press('Tab'); // the first item
      expect(await item(page, '#features', 'outlineStyle')).toBe('solid');
      expect(await item(page, '#features', 'outlineColor')).toBe(await token(page, '--ss-header-transparent-foreground'));
    });

    it('keeps the nav items in the menu drawer in their own colors while the bar is transparent', async () => {
      const page = await setup(375);
      await (await menuButton(page)).click();
      await page.waitForChanges();
      expect(await js<boolean>(page, `${shadow}.querySelector('header').classList.contains('ss-header--transparent')`)).toBe(true);
      expect(await js<boolean>(page, `!!document.querySelector('ss-header > ss-nav').assignedSlot?.closest('ss-drawer')`)).toBe(true);
      expect(await item(page, '#features')).toBe(await token(page, '--ss-nav-item-foreground'));
      expect(await item(page, '#features')).not.toBe(await token(page, '--ss-header-transparent-item-foreground'));
    });
  });

  describe('width', () => {
    // The inner box against its host, and the token it should stop at.
    const measure = (page: E2EPage) =>
      page.evaluate(`(() => {
        const host = document.querySelector('ss-header');
        const inner = host.shadowRoot.querySelector('.ss-header__inner');
        const probe = document.createElement('div');
        probe.style.width = 'var(--ss-header-max-width)';
        probe.style.paddingLeft = 'var(--ss-header-padding-x)';
        document.body.append(probe);
        const token = getComputedStyle(probe);
        const result = {
          host: Math.round(host.getBoundingClientRect().width),
          inner: Math.round(inner.getBoundingClientRect().width),
          padding: getComputedStyle(inner).paddingLeft,
          maxWidth: Math.round(parseFloat(token.width)),
          paddingToken: token.paddingLeft,
        };
        probe.remove();
        return result;
      })()`) as Promise<{ host: number; inner: number; padding: string; maxWidth: number; paddingToken: string }>;

    it('centers the content at the container max width by default', async () => {
      const page = await setup(2400);
      const box = await measure(page);
      expect(box.maxWidth).toBeLessThan(box.host);
      expect(box.inner).toBe(box.maxWidth);
      expect(box.padding).toBe(box.paddingToken);
    });

    it('runs edge to edge with width="full", keeping the side padding', async () => {
      const page = await setup(2400, HEADER.replace('<ss-header sticky', '<ss-header width="full" sticky'));
      const box = await measure(page);
      expect(box.inner).toBe(box.host);
      expect(box.padding).toBe(box.paddingToken);
    });
  });
});
