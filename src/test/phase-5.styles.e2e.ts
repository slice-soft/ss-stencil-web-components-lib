import { newTestPage, useTokens } from './utils';
import { computedParts } from './style-snapshot';

/**
 * What the phase 5 components look like with the test-base brand: a calendar
 * with today, a selection, a disabled day and a range, and the date picker
 * field in each appearance and size, closed and open. A change here is a
 * change in how they are drawn; review it as one.
 */
const CAL = 'today="2026-12-01" locale="en-US" first-day-of-week="1"';
const HTML =
  '<meta charset="utf-8">' +
  `<ss-calendar data-case="cal" ${CAL} value="2026-12-10" min="2026-12-04"></ss-calendar>` +
  `<ss-calendar data-case="cal-range" ${CAL} mode="range" value="2026-12-14/2026-12-18"></ss-calendar>` +
  ['solid', 'outline', 'underline'].map(a => `<ss-date-picker data-case="dp-${a}" appearance="${a}" ${CAL} value="2026-12-10"></ss-date-picker>`).join('') +
  ['sm', 'lg'].map(s => `<ss-date-picker data-case="dp-${s}" size="${s}" ${CAL}></ss-date-picker>`).join('') +
  `<ss-date-picker data-case="dp-range" mode="range" ${CAL} value="2026-12-14/2026-12-18"></ss-date-picker>` +
  `<ss-date-picker data-case="dp-disabled" disabled ${CAL}></ss-date-picker>` +
  `<ss-date-picker data-case="dp-invalid" invalid ${CAL}></ss-date-picker>` +
  `<ss-date-picker data-case="dp-open" ${CAL}></ss-date-picker>`;

const PARTS = {
  heading: '.ss-calendar__heading',
  nav: '.ss-calendar__nav--next',
  navDisabled: '.ss-calendar__nav--previous[disabled]',
  weekday: '.ss-calendar__weekday',
  day: '.ss-calendar__day:not([aria-current]):not([aria-selected="true"]):not([aria-disabled])',
  today: '.ss-calendar__day--today',
  selected: '.ss-calendar__day--selected',
  disabled: '.ss-calendar__day--disabled',
  rangeStart: '.ss-calendar__day--range-start',
  inRange: '.ss-calendar__day--in-range',
  field: '.ss-date-picker__field',
  input: '.ss-date-picker__input',
  separator: '.ss-date-picker__separator',
  toggle: '.ss-date-picker__toggle',
  popup: '.ss-date-picker__popup:not([hidden])',
};

// No widths, and no heights that follow text: CI has no Sora.
const PAINT = ['display', 'opacity', 'box-shadow', 'stroke', 'stroke-width', 'cursor', 'text-align', 'font-variant-numeric', 'z-index'];

for (const theme of ['light', 'dark'] as const) {
  describe(`phase 5 components computed styles (test-base ${theme})`, () => {
    it('match the snapshot', async () => {
      const page = await newTestPage();
      await page.setViewport({ width: 1200, height: 1400 });
      await page.setContent(HTML);
      await useTokens(page, theme);
      await (await page.find('[data-case="dp-open"] >>> .ss-date-picker__toggle')).click();
      await page.waitForChanges();
      const styles = await computedParts(page, PARTS, undefined, { extra: PAINT, skip: ['height', 'top', 'left', 'transform', 'opacity'] });
      expect(styles['cal/selected']['background-color']).not.toBe(styles['cal/day']['background-color']);
      expect(styles['cal-range/inRange']['background-color']).not.toBe(styles['cal-range/rangeStart']['background-color']);
      expect(styles['dp-open/popup']).toBeDefined();
      expect(styles).toMatchSnapshot();
    }, 300_000);
  });
}
