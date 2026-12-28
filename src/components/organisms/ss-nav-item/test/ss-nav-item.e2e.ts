import type { E2EPage } from '@stencil/core/testing';
import { newTestPage, useTokens } from '../../../../test/utils';

async function setup() {
  const page = await newTestPage();
  // No transition, so a computed color is read at its end value.
  await page.setContent(`
    <style>:root { --ss-nav-item-transition-duration: 0s; }</style>
    <ss-nav-item href="#a" current>Overview</ss-nav-item>
    <ss-nav-item href="#b">Team</ss-nav-item>
  `);
  await useTokens(page);
  // test-base gives hover and current the same foreground; tell them apart.
  await page.addStyleTag({
    content: `:root {
      --ss-nav-item-current-background: rgb(1, 2, 3);
      --ss-nav-item-current-foreground: rgb(4, 5, 6);
      --ss-nav-item-hover-background: rgb(7, 8, 9);
      --ss-nav-item-hover-foreground: rgb(10, 11, 12);
    }`,
  });
  await page.waitForChanges();
  return page;
}

const hoverColors = async (page: E2EPage, href: string) => {
  await page.hover(`a[href="${href}"]`);
  return page.$eval(`a[href="${href}"]`, link => {
    const style = getComputedStyle(link);
    return { hovered: link.matches(':hover'), background: style.backgroundColor, color: style.color };
  });
};

describe('ss-nav-item under the pointer', () => {
  it('keeps the current style on the current item', async () => {
    const page = await setup();

    expect(await hoverColors(page, '#a')).toEqual({ hovered: true, background: 'rgb(1, 2, 3)', color: 'rgb(4, 5, 6)' });
  });

  it('takes the hover style on any other item', async () => {
    const page = await setup();

    expect(await hoverColors(page, '#b')).toEqual({ hovered: true, background: 'rgb(7, 8, 9)', color: 'rgb(10, 11, 12)' });
  });
});
