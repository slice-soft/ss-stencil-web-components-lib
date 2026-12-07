import { newSpecPage } from '@stencil/core/testing';
import { SsSectionHeader } from '../ss-section-header';
import { getRoot, getShadowRoot } from '../../../../test/utils';

async function header(html: string) {
  const page = await newSpecPage({ components: [SsSectionHeader], html });
  return getShadowRoot(getRoot(page));
}

describe('ss-section-header', () => {
  it('renders the title as a level 2 heading by default', async () => {
    const shadow = await header(`<ss-section-header>Features</ss-section-header>`);
    expect(shadow.querySelector('h2.ss-section-header__heading')).not.toBeNull();
  });

  it('renders the title at the given level', async () => {
    const shadow = await header(`<ss-section-header level="3">Features</ss-section-header>`);
    expect(shadow.querySelector('h3')).not.toBeNull();
  });

  it('falls back to level 2 for a level out of range', async () => {
    const shadow = await header(`<ss-section-header level="9">Features</ss-section-header>`);
    expect(shadow.querySelector('h2')).not.toBeNull();
  });

  it('uses the heading prop when nothing is slotted', async () => {
    const shadow = await header(`<ss-section-header heading="Pricing"></ss-section-header>`);
    expect(shadow.querySelector('h2 slot')?.textContent).toBe('Pricing');
  });

  it('hides the eyebrow and description when empty', async () => {
    const shadow = await header(`<ss-section-header>Features</ss-section-header>`);
    expect(shadow.querySelector('.ss-section-header__eyebrow').classList.contains('ss-section-header__part--empty')).toBe(true);
    expect(shadow.querySelector('.ss-section-header__description').classList.contains('ss-section-header__part--empty')).toBe(true);
  });

  it('shows the eyebrow from the prop and the description from the slot', async () => {
    const shadow = await header(`<ss-section-header eyebrow="Why"><span>Features</span><p slot="description">Text.</p></ss-section-header>`);
    expect(shadow.querySelector('.ss-section-header__eyebrow').classList.contains('ss-section-header__part--empty')).toBe(false);
    expect(shadow.querySelector('.ss-section-header__description').classList.contains('ss-section-header__part--empty')).toBe(false);
  });

  it('shows a slotted eyebrow', async () => {
    const shadow = await header(`<ss-section-header><span slot="eyebrow">01</span>Features</ss-section-header>`);
    expect(shadow.querySelector('.ss-section-header__eyebrow').classList.contains('ss-section-header__part--empty')).toBe(false);
  });

  it('applies align and size modifiers', async () => {
    const shadow = await header(`<ss-section-header align="center" size="lg">Features</ss-section-header>`);
    const root = shadow.querySelector('.ss-section-header');
    expect(root.classList.contains('ss-section-header--center')).toBe(true);
    expect(root.classList.contains('ss-section-header--lg')).toBe(true);
  });
});
