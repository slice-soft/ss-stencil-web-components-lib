import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

async function setup(html: string): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(html);
  await useTokens(page);
  return page;
}

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;

describe('ss-section-header', () => {
  it('the title is a heading at the given level, named by its text', async () => {
    const page = await setup(`<ss-section-header eyebrow="Why us" level="3">Ship <em>faster</em></ss-section-header>`);
    const node = await axNodeNamed(page, 'heading', 'Ship faster');
    expect(node?.level).toBe(3);
  });

  it('the eyebrow is not part of the heading', async () => {
    const page = await setup(`<ss-section-header eyebrow="Why us">Features</ss-section-header>`);
    expect(await axNodeNamed(page, 'heading', 'Features')).not.toBeNull();
    expect(await axNodeNamed(page, 'heading', 'Why us Features')).toBeNull();
  });

  it('draws the accent in its own color, upright', async () => {
    const page = await setup(`<ss-section-header>Ship <em>faster</em></ss-section-header>`);
    const styles = await js<{ accent: string; heading: string; fontStyle: string }>(
      page,
      `(() => {
        const em = getComputedStyle(document.querySelector('em'));
        const heading = getComputedStyle(document.querySelector('ss-section-header').shadowRoot.querySelector('h2'));
        return { accent: em.color, heading: heading.color, fontStyle: em.fontStyle };
      })()`,
    );
    expect(styles.accent).not.toBe(styles.heading);
    expect(styles.fontStyle).toBe('normal');
  });

  it('keeps the description to a readable measure and centers when asked', async () => {
    const page = await setup(`
      <div style="width: 2000px">
        <ss-section-header align="center">Features<p slot="description">${'word '.repeat(80)}</p></ss-section-header>
      </div>`);
    const box = await js<{ width: number; header: number; align: string }>(
      page,
      `(() => {
        const root = document.querySelector('ss-section-header').shadowRoot;
        const description = root.querySelector('.ss-section-header__description');
        return { width: description.getBoundingClientRect().width, header: root.querySelector('.ss-section-header').getBoundingClientRect().width, align: getComputedStyle(description).textAlign };
      })()`,
    );
    expect(box.width).toBeLessThan(box.header / 2);
    expect(box.align).toBe('center');
  });

  it('shows a description slotted after load', async () => {
    const page = await setup(`<ss-section-header>Features</ss-section-header>`);
    await page.evaluate(
      `(() => { const p = document.createElement('p'); p.slot = 'description'; p.textContent = 'Late'; document.querySelector('ss-section-header').append(p); })()`,
    );
    await page.waitForChanges();
    const shown = await js<boolean>(
      page,
      `getComputedStyle(document.querySelector('ss-section-header').shadowRoot.querySelector('.ss-section-header__description')).display !== 'none'`,
    );
    expect(shown).toBe(true);
  });
});
