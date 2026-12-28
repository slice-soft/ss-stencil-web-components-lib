import { newSpecPage } from '@stencil/core/testing';
import { SsFooter } from '../ss-footer';
import { getRoot, getShadowRoot } from '../../../../test/utils';

async function footer(html: string) {
  const page = await newSpecPage({ components: [SsFooter], html });
  return getShadowRoot(getRoot(page));
}

const empty = (shadow: ShadowRoot, part: string) => shadow.querySelector(`.ss-footer__${part}`).classList.contains('ss-footer__part--empty');

describe('ss-footer', () => {
  it('renders a footer element named by accessibility-label', async () => {
    const shadow = await footer(`<ss-footer accessibility-label="Site"></ss-footer>`);
    expect(shadow.querySelector('footer').getAttribute('aria-label')).toBe('Site');
  });

  it('hides the brand and the bottom line when nothing fills them', async () => {
    const shadow = await footer(`<ss-footer><div>Groups</div></ss-footer>`);
    expect(empty(shadow, 'brand')).toBe(true);
    expect(empty(shadow, 'bottom')).toBe(true);
  });

  it('shows the brand and the bottom line when slotted', async () => {
    const shadow = await footer(`<ss-footer><a slot="brand" href="/">Logo</a><small slot="bottom">© 2026</small></ss-footer>`);
    expect(empty(shadow, 'brand')).toBe(false);
    expect(empty(shadow, 'bottom')).toBe(false);
  });

  it('is contained by default, and full with width="full"', async () => {
    expect((await footer(`<ss-footer></ss-footer>`)).querySelector('.ss-footer__inner').classList.contains('ss-footer__inner--full')).toBe(false);
    expect((await footer(`<ss-footer width="full"></ss-footer>`)).querySelector('.ss-footer__inner').classList.contains('ss-footer__inner--full')).toBe(true);
  });
});
