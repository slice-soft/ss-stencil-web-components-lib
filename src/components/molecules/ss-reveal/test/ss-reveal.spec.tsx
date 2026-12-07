import { newSpecPage } from '@stencil/core/testing';
import { SsReveal } from '../ss-reveal';
import { getRoot, getShadowRoot } from '../../../../test/utils';

async function reveal(html: string) {
  const page = await newSpecPage({ components: [SsReveal], html });
  await page.waitForChanges();
  return { page, root: getShadowRoot(getRoot(page)).querySelector('.ss-reveal') as HTMLElement };
}

describe('ss-reveal', () => {
  it('slots its content and takes the effect as a class', async () => {
    const { root } = await reveal(`<ss-reveal effect="fade"><p>Hi</p></ss-reveal>`);
    expect(root.querySelector('slot')).not.toBeNull();
    expect(root.classList.contains('ss-reveal--fade')).toBe(true);
  });

  it('shows the content at once where nothing can observe it', async () => {
    // mock-doc has no IntersectionObserver: the content counts as in view.
    const { root } = await reveal(`<ss-reveal><p>Hi</p></ss-reveal>`);
    expect(root.classList.contains('ss-reveal--shown')).toBe(true);
  });

  it('carries the delay to the transition', async () => {
    const { root } = await reveal(`<ss-reveal delay="200"><p>Hi</p></ss-reveal>`);
    expect(root.style.transitionDelay).toBe('200ms');
  });

  it('splits the words of the text for the words effect', async () => {
    const { page } = await reveal(`<ss-reveal effect="words"><h2>Ship <em>faster</em></h2></ss-reveal>`);
    const words = Array.from(page.body.querySelectorAll('[data-ss-word]')).map(word => word.textContent);
    expect(words).toEqual(['Ship', 'faster']);
  });
});
