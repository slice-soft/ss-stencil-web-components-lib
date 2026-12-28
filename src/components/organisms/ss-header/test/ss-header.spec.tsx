import { newSpecPage } from '@stencil/core/testing';
import { SsHeader } from '../ss-header';
import { getRoot, getShadowRoot } from '../../../../test/utils';

async function header(html: string) {
  const page = await newSpecPage({ components: [SsHeader], html });
  return getShadowRoot(getRoot(page));
}

describe('ss-header', () => {
  it('renders a header with the brand, navigation and actions regions', async () => {
    const shadow = await header(`<ss-header accessibility-label="Site"><a slot="brand" href="/">Logo</a><nav>Links</nav></ss-header>`);
    expect(shadow.querySelector('header').getAttribute('aria-label')).toBe('Site');
    expect(shadow.querySelector('.ss-header__brand slot[name="brand"]')).not.toBeNull();
    expect(shadow.querySelector('.ss-header__nav slot:not([name])')).not.toBeNull();
    expect(shadow.querySelector('.ss-header__actions slot[name="actions"]')).not.toBeNull();
  });

  it('is solid by default, and not before a scroll with solid="scroll"', async () => {
    expect((await header(`<ss-header></ss-header>`)).querySelector('header').classList.contains('ss-header--solid')).toBe(true);
    expect((await header(`<ss-header solid="scroll"></ss-header>`)).querySelector('header').classList.contains('ss-header--solid')).toBe(false);
  });

  it('is transparent only before a scroll with solid="scroll"', async () => {
    expect((await header(`<ss-header></ss-header>`)).querySelector('header').classList.contains('ss-header--transparent')).toBe(false);
    expect((await header(`<ss-header solid="scroll"></ss-header>`)).querySelector('header').classList.contains('ss-header--transparent')).toBe(true);
  });

  it('has no menu button while the navigation fits', async () => {
    const shadow = await header(`<ss-header></ss-header>`);
    expect(shadow.querySelector('.ss-header__menu-button')).toBeNull();
    expect(shadow.querySelector('ss-drawer')).toBeNull();
  });

  it('is contained by default, and full with width="full"', async () => {
    expect((await header(`<ss-header></ss-header>`)).querySelector('.ss-header__inner').classList.contains('ss-header__inner--full')).toBe(false);
    expect((await header(`<ss-header width="full"></ss-header>`)).querySelector('.ss-header__inner').classList.contains('ss-header__inner--full')).toBe(true);
  });
});
