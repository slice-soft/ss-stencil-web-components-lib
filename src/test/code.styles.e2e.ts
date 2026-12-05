import { newTestPage, useTokens } from './utils';
import { computedParts } from './style-snapshot';

/**
 * What ss-code looks like with the test-base brand: with a header, numbered
 * and highlighted, plain, and slotted markup. A change here is a change in how
 * code blocks are drawn; review it as one.
 */
const HTML =
  '<meta charset="utf-8"><div style="width:600px">' +
  '<ss-code data-case="header" filename="main.gd" line-numbers highlight-lines="2" code="a&#10;b&#10;c"></ss-code>' +
  '<ss-code data-case="plain" code="a"></ss-code>' +
  '<ss-code data-case="markup" line-numbers highlight-lines="1"><span>a</span></ss-code>' +
  '</div>';

const PARTS = {
  root: '.ss-code',
  header: '.ss-code__header',
  title: '.ss-code__title',
  copy: '.ss-code__copy',
  floating: '.ss-code__floating',
  lines: '.ss-code__lines',
  line: '.ss-code__line:not(.ss-code__line--highlighted)',
  highlighted: '.ss-code__line--highlighted',
  number: '.ss-code__number',
  gutter: '.ss-code__gutter',
  band: '.ss-code__band',
};

for (const theme of ['light', 'dark'] as const) {
  describe(`ss-code computed styles (test-base ${theme})`, () => {
    it('match the snapshot', async () => {
      const page = await newTestPage();
      await page.setContent(HTML);
      await useTokens(page, theme);
      await page.waitForChanges();
      const styles = await computedParts(page, PARTS, undefined, { extra: ['line-height', 'opacity', 'white-space'], skip: ['height'] });
      expect(styles['header/highlighted']['background-color']).not.toBe(styles['header/line']['background-color']);
      expect(styles).toMatchSnapshot();
    }, 120_000);
  });
}
