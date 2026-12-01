import { newTestPage } from './utils';

/**
 * Text set through `textContent` on a scoped host stays text. With
 * experimentalSlotFixes Stencil replaces the setter; in 4.32 the replacement
 * called insertAdjacentHTML, so a page passing a person's text to a toast
 * built markup from it — an injection. Every scoped component that slots
 * content is checked, since each gets the same patched setter.
 */
const SCOPED = ['ss-toast', 'ss-modal', 'ss-drawer', 'ss-popover', 'ss-dropdown-item', 'ss-accordion-item', 'ss-nav-item', 'ss-tab'];

describe('textContent on scoped hosts', () => {
  it('stays text and runs nothing', async () => {
    const page = await newTestPage();
    await page.setContent(`<meta charset="utf-8">${SCOPED.map(tag => `<${tag}>a</${tag}>`).join('')}`);
    await page.waitForChanges();
    const parsed = await page.evaluate(`(() => {
      window.ran = 0;
      return ${JSON.stringify(SCOPED)}.filter(tag => {
        const el = document.querySelector(tag);
        el.textContent = '<img src="x" onerror="window.ran++"><b>x</b>';
        return !!el.querySelector('b, img');
      });
    })()`);
    await new Promise(resolve => setTimeout(resolve, 200));
    expect(parsed).toEqual([]);
    expect(await page.evaluate('window.ran')).toBe(0);
  });
});
