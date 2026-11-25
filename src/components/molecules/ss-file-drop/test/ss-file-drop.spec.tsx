import { newSpecPage } from '@stencil/core/testing';
import { SsFileDrop } from '../ss-file-drop';

describe('ss-file-drop', () => {
  it('passes accept and multiple to its input', async () => {
    const page = await newSpecPage({ components: [SsFileDrop], html: `<ss-file-drop accept=".pdf" multiple></ss-file-drop>` });
    const input = page.root!.shadowRoot!.querySelector('input')!;
    expect([input.getAttribute('type'), input.getAttribute('accept'), input.hasAttribute('multiple')]).toEqual(['file', '.pdf', true]);
  });

  it('hides the icon region when no icon is slotted', async () => {
    const page = await newSpecPage({ components: [SsFileDrop], html: `<ss-file-drop></ss-file-drop>` });
    expect(page.root!.shadowRoot!.querySelector('.ss-file-drop__icon')!.classList.contains('ss-file-drop__icon--empty')).toBe(true);
  });
});
