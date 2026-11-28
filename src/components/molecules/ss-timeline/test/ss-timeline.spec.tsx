import { newSpecPage } from '@stencil/core/testing';
import { SsTimelineItem } from '../../ss-timeline-item/ss-timeline-item';

describe('ss-timeline-item', () => {
  it('the last item gets no connector', async () => {
    const page = await newSpecPage({ components: [SsTimelineItem], html: `<ss-timeline-item></ss-timeline-item>` });
    expect(page.root!.shadowRoot!.querySelector('.ss-timeline-item__connector')).not.toBeNull();
    (page.root as unknown as { last: boolean }).last = true;
    await page.waitForChanges();
    expect(page.root!.shadowRoot!.querySelector('.ss-timeline-item__connector')).toBeNull();
  });

  it('datetime renders a time element', async () => {
    const page = await newSpecPage({ components: [SsTimelineItem], html: `<ss-timeline-item time="Ayer" datetime="2026-11-24"></ss-timeline-item>` });
    const time = page.root!.shadowRoot!.querySelector('time')!;
    expect([time.getAttribute('datetime'), time.textContent]).toEqual(['2026-11-24', 'Ayer']);
  });
});
