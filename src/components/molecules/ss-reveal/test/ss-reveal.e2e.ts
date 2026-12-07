import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const opacity = (page: E2EPage, selector: string) => js<string>(page, `getComputedStyle(document.querySelector('${selector}').shadowRoot.querySelector('.ss-reveal')).opacity`);
const settle = (page: E2EPage, ms = 100) => page.evaluate(`new Promise(resolve => setTimeout(resolve, ${ms}))`);

// Far below the first screen, so it starts out of view.
const SPACER = `<div style="height: 3000px"></div>`;

async function setup(html: string, reducedMotion = false): Promise<E2EPage> {
  const page = await newTestPage();
  if (reducedMotion) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setContent(html);
  await useTokens(page);
  // Instant motion, so the state is read rather than a frame of it.
  await page.addStyleTag({ content: ':root { --ss-reveal-duration: 0ms; }' });
  await page.waitForChanges();
  await settle(page);
  return page;
}

describe('ss-reveal', () => {
  it('keeps content out of view hidden, and shows it once scrolled to', async () => {
    const page = await setup(`${SPACER}<ss-reveal id="late"><p>Later</p></ss-reveal>`);
    expect(await opacity(page, '#late')).toBe('0');
    await page.evaluate(`document.querySelector('#late').scrollIntoView()`);
    await settle(page);
    expect(await opacity(page, '#late')).toBe('1');
  });

  it('shows content already in view', async () => {
    const page = await setup(`<ss-reveal id="now"><p>Now</p></ss-reveal>`);
    expect(await opacity(page, '#now')).toBe('1');
  });

  it('stays shown after leaving the view, unless once is off', async () => {
    const page = await setup(`<ss-reveal id="a"><p>A</p></ss-reveal><ss-reveal id="b" once="false"><p>B</p></ss-reveal>${SPACER}<p id="end">End</p>`);
    await page.evaluate(`document.querySelector('#end').scrollIntoView()`);
    await settle(page);
    expect(await opacity(page, '#a')).toBe('1');
    expect(await opacity(page, '#b')).toBe('0');
  });

  it('ends at no transform, so a fixed panel inside is placed against the viewport', async () => {
    const page = await setup(`<ss-reveal id="now"><p>Now</p></ss-reveal>`);
    const translate = await js<string>(page, `getComputedStyle(document.querySelector('#now').shadowRoot.querySelector('.ss-reveal')).translate`);
    expect(translate).toBe('none');
  });

  it('hides nothing and moves nothing under reduced motion', async () => {
    const page = await setup(`${SPACER}<ss-reveal id="late" effect="words"><h2>Ship faster</h2></ss-reveal>`, true);
    expect(await opacity(page, '#late')).toBe('1');
    expect(await js<number>(page, `document.querySelectorAll('[data-ss-word]').length`)).toBe(0);
  });

  it('lifts the words one after another, and the heading keeps its name', async () => {
    const page = await setup(`${SPACER}<ss-reveal id="title" effect="words" stagger="80" delay="100"><h2>Ship <em>much</em> faster</h2></ss-reveal>`);
    const hidden = await js<string[]>(page, `[...document.querySelectorAll('[data-ss-word]')].map(w => getComputedStyle(w).opacity)`);
    expect(hidden).toEqual(['0', '0', '0']);
    const delays = await js<string[]>(page, `[...document.querySelectorAll('[data-ss-word]')].map(w => getComputedStyle(w).transitionDelay.split(',')[0].trim())`);
    expect(delays).toEqual(['0.1s', '0.18s', '0.26s']);
    await page.evaluate(`document.querySelector('#title').scrollIntoView()`);
    await settle(page, 500);
    const shown = await js<string[]>(page, `[...document.querySelectorAll('[data-ss-word]')].map(w => getComputedStyle(w).opacity)`);
    expect(shown).toEqual(['1', '1', '1']);
    expect(await axNodeNamed(page, 'heading', 'Ship much faster')).not.toBeNull();
  });
});
