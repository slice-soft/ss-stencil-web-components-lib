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

async function setup(width: number): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setViewport({ width, height: 800 });
  await page.setContent(HEADER);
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
});
