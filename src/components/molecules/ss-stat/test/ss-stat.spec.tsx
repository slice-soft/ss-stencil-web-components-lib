import { newSpecPage } from '@stencil/core/testing';
import { SsStat } from '../ss-stat';

describe('ss-stat', () => {
  it('draws no change without a change', async () => {
    const page = await newSpecPage({ components: [SsStat], html: `<ss-stat label="Ventas" value="$12.400" trend="up"></ss-stat>` });
    expect(page.root!.shadowRoot!.querySelector('.ss-stat__change')).toBeNull();
  });

  it('draws the change with its trend', async () => {
    const page = await newSpecPage({ components: [SsStat], html: `<ss-stat label="Ventas" value="$12.400" change="+12 %" trend="up"></ss-stat>` });
    expect(page.root!.shadowRoot!.querySelector('.ss-stat__change')!.classList.contains('ss-stat__change--positive')).toBe(true);
  });
});
