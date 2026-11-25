import { newSpecPage } from '@stencil/core/testing';
import { SsEmptyState } from '../ss-empty-state';

describe('ss-empty-state', () => {
  it('heading-level 3 renders an h3', async () => {
    const page = await newSpecPage({ components: [SsEmptyState], html: `<ss-empty-state heading="Sin proyectos" heading-level="3"></ss-empty-state>` });
    expect(page.root!.shadowRoot!.querySelector('h3')!.textContent).toBe('Sin proyectos');
  });

  it('an out-of-range level falls back to h2', async () => {
    const page = await newSpecPage({ components: [SsEmptyState], html: `<ss-empty-state heading="Nada" heading-level="9"></ss-empty-state>` });
    expect(page.root!.shadowRoot!.querySelector('h2')).not.toBeNull();
  });
});
