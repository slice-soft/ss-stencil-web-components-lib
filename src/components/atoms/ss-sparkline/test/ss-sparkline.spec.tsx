import { newSpecPage } from '@stencil/core/testing';
import { SsSparkline } from '../ss-sparkline';

describe('ss-sparkline', () => {
  it('renders a polyline for its values', async () => {
    const page = await newSpecPage({ components: [SsSparkline], html: `<ss-sparkline values="[1,2,3]"></ss-sparkline>` });
    expect(page.root!.shadowRoot!.querySelector('polyline')!.getAttribute('points')).toBe('0,100 50,50 100,0');
  });

  it('a label makes it an image', async () => {
    const page = await newSpecPage({ components: [SsSparkline], html: `<ss-sparkline values="[1,2]" label="Ventas"></ss-sparkline>` });
    const svg = page.root!.shadowRoot!.querySelector('svg')!;
    expect([svg.getAttribute('role'), svg.getAttribute('aria-label')]).toEqual(['img', 'Ventas']);
  });
});
