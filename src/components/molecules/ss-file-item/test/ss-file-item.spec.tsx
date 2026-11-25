import { newSpecPage } from '@stencil/core/testing';
import { SsFileItem } from '../ss-file-item';

describe('ss-file-item', () => {
  it('keeps the full name available when it is cut', async () => {
    const page = await newSpecPage({ components: [SsFileItem], html: `<ss-file-item name="a-very-long-name.pdf"></ss-file-item>` });
    expect(page.root!.shadowRoot!.querySelector('.ss-file-item__name')!.getAttribute('title')).toBe('a-very-long-name.pdf');
  });
});
