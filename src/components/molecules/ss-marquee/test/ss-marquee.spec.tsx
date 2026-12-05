import { newSpecPage } from '@stencil/core/testing';
import { SsMarquee } from '../ss-marquee';

describe('ss-marquee', () => {
  it('renders the items in one group and a slot for the copies in another, hidden from assistive technology', async () => {
    const page = await newSpecPage({ components: [SsMarquee], html: `<ss-marquee><span>a</span></ss-marquee>` });
    const shadow = page.root!.shadowRoot!;
    const groups = shadow.querySelectorAll('.ss-marquee__group');
    expect(groups.length).toBe(2);
    expect(groups[0].querySelector('slot:not([name])')).not.toBeNull();
    expect(groups[1].getAttribute('aria-hidden')).toBe('true');
    expect(groups[1].querySelector('slot[name="clone"]')).not.toBeNull();
  });

  it('reflects direction, paused and pause-on-hover in its classes', async () => {
    const page = await newSpecPage({ components: [SsMarquee], html: `<ss-marquee direction="right" paused pause-on-hover="false"></ss-marquee>` });
    const root = page.root!.shadowRoot!.querySelector('.ss-marquee')!;
    expect(root.classList.contains('ss-marquee--right')).toBe(true);
    expect(root.classList.contains('ss-marquee--paused')).toBe(true);
    expect(root.classList.contains('ss-marquee--pause-on-hover')).toBe(false);
  });

  it('does not run before it has measured anything', async () => {
    const page = await newSpecPage({ components: [SsMarquee], html: `<ss-marquee><span>a</span></ss-marquee>` });
    expect(page.root!.shadowRoot!.querySelector('.ss-marquee')!.classList.contains('ss-marquee--running')).toBe(false);
  });
});
