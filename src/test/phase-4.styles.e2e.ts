import { newTestPage, useTokens } from './utils';
import { computedParts } from './style-snapshot';

/**
 * What the phase 4 components look like with the test-base brand: empty
 * states at two sizes, stats with each tone and a sparkline, a file drop at
 * rest, dragged over and disabled, a file item in every status, and a
 * timeline in its colors. A change here is a change in how they are drawn;
 * review it as one.
 */
const HTML =
  '<meta charset="utf-8">' +
  '<ss-empty-state data-case="empty-sm" size="sm" heading="E"><span slot="icon">◌</span>Body<ss-button slot="actions" label="A"></ss-button></ss-empty-state>' +
  '<ss-empty-state data-case="empty-lg" size="lg" heading="E">Body</ss-empty-state>' +
  '<ss-stat data-case="stat-up" label="L" value="1" change="+1" trend="up"><ss-sparkline data-case="spark-up" slot="chart" values="[1,3,2,4]" fill></ss-sparkline><span slot="caption">C</span></ss-stat>' +
  '<ss-stat data-case="stat-down" size="sm" label="L" value="1" change="-1" trend="down"></ss-stat>' +
  '<ss-stat data-case="stat-invert" size="lg" label="L" value="1" change="-1" trend="down" invert></ss-stat>' +
  '<ss-sparkline data-case="spark-info" color="info" size="sm" values="[1,2]"></ss-sparkline>' +
  '<ss-file-drop data-case="drop">Drop</ss-file-drop>' +
  '<ss-file-drop data-case="drop-dragging">Drop</ss-file-drop>' +
  '<ss-file-drop data-case="drop-disabled" disabled>Drop</ss-file-drop>' +
  '<ss-file-item data-case="item-queued" name="a.pdf" size="1000"></ss-file-item>' +
  '<ss-file-item data-case="item-uploading" name="a.pdf" status="uploading" progress="40" removable></ss-file-item>' +
  '<ss-file-item data-case="item-done" name="a.pdf" status="done"></ss-file-item>' +
  '<ss-file-item data-case="item-error" name="a.pdf" status="error" message="M"></ss-file-item>' +
  '<ss-timeline>' +
  ['neutral', 'primary', 'success', 'warning', 'error', 'info'].map(color => `<ss-timeline-item data-case="tl-${color}" color="${color}" time="T">X</ss-timeline-item>`).join('') +
  '</ss-timeline>';

const PARTS = {
  empty: '.ss-empty-state',
  emptyIcon: '.ss-empty-state__icon',
  emptyHeading: '.ss-empty-state__heading',
  emptyDescription: '.ss-empty-state__description',
  statLabel: '.ss-stat__label',
  statValue: '.ss-stat__value',
  statChange: '.ss-stat__change',
  statCaption: '.ss-stat__caption',
  sparkline: '.ss-sparkline',
  sparkLine: '.ss-sparkline__line',
  sparkArea: '.ss-sparkline__area',
  drop: '.ss-file-drop',
  item: '.ss-file-item',
  itemName: '.ss-file-item__name',
  itemMessage: '.ss-file-item__message',
  itemState: '.ss-file-item__state',
  tlDot: '.ss-timeline-item__dot',
  tlConnector: '.ss-timeline-item__connector',
  tlTime: '.ss-timeline-item__time',
};

// No widths, and no heights that follow text: CI has no Sora.
const PAINT = ['display', 'flex-direction', 'column-gap', 'row-gap', 'opacity', 'stroke', 'stroke-width', 'fill', 'fill-opacity', 'border-top-style'];

for (const theme of ['light', 'dark'] as const) {
  describe(`phase 4 components computed styles (test-base ${theme})`, () => {
    it('match the snapshot', async () => {
      const page = await newTestPage();
      await page.setViewport({ width: 1200, height: 900 });
      await page.setContent(HTML);
      await useTokens(page, theme);
      await page.evaluate(`document.querySelector('[data-case="drop-dragging"]').shadowRoot.querySelector('.ss-file-drop')
        .dispatchEvent(new DragEvent('dragenter', { bubbles: true, composed: true, cancelable: true, dataTransfer: new DataTransfer() }))`);
      await page.waitForChanges();
      const styles = await computedParts(page, PARTS, undefined, { extra: PAINT, skip: ['height'] });
      expect(styles['stat-up/statChange']).toBeDefined();
      expect(styles['drop-dragging/drop']['border-top-color']).not.toBe(styles['drop/drop']['border-top-color']);
      expect(styles).toMatchSnapshot();
    }, 300_000);
  });
}
