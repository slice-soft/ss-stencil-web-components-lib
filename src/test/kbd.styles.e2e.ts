import { newTestPage, useTokens } from './utils';
import { computedParts } from './style-snapshot';

/**
 * What ss-kbd looks like with the test-base brand: a key and a shortcut in each
 * size, at rest and pressed. A change here is a change in how keys are drawn;
 * review it as one.
 */
const HTML =
  '<meta charset="utf-8">' +
  ['sm', 'md', 'lg'].map(s => `<ss-kbd data-case="key-${s}" size="${s}">K</ss-kbd><ss-kbd data-case="combo-${s}" size="${s}" keys="Ctrl+K"></ss-kbd>`).join('') +
  '<ss-kbd data-case="pressed" pressed>K</ss-kbd>';

const PARTS = { root: '.ss-kbd', key: '.ss-kbd__key', separator: '.ss-kbd__separator' };

for (const theme of ['light', 'dark'] as const) {
  describe(`ss-kbd computed styles (test-base ${theme})`, () => {
    it('match the snapshot', async () => {
      const page = await newTestPage();
      await page.setContent(HTML);
      await useTokens(page, theme);
      const styles = await computedParts(page, PARTS, undefined, { extra: ['top', 'box-shadow'] });
      expect(styles['pressed/key']['background-color']).not.toBe(styles['key-md/key']['background-color']);
      expect(styles).toMatchSnapshot();
    }, 120_000);
  });
}
