# Date picker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `utils/date`, `ss-calendar` and `ss-date-picker`, themed by new
ss-design-system tokens.

**Architecture:** Pure plain-date helpers (no local-time `Date`). The
calendar renders an APG grid in shadow DOM. The picker follows
`ss-search-select`: a shadow field with `delegatesFocus` + `formAssociated`,
and a popup placed with `anchorTo`/`onResize` and closed by `onDismiss`.
Tokens land first in ss-design-system on a branch. The library tests
against a local DS build (`npm run tokens:sync`).

**Tech Stack:** Stencil 4, Jest spec + Puppeteer e2e, Style Dictionary
(ss-design-system), `Intl`.

**Spec:** `docs/superpowers/specs/2026-12-01-date-picker-design.md`

## Global Constraints

- A component reads only `--ss-<component>-*`, enforced by `npm run lint:tokens`.
- Every test passes a fixed `today`. No test depends on the machine's clock or time zone.
- Locale-dependent tests pin `locale` explicitly: `en-US`, `es-CO`, `de-DE`, `ja-JP`.
- Labels default to English, like every other component.
- No existing `.snap` changes. The new snapshot is `src/test/phase-5.styles.e2e.ts`.
- e2e uses `newTestPage` and asserts against the accessibility tree (`axNodeByRole`, `AxNode`).
- DS branch `feat/date-picker` in `../ss-design-system`. Its PR merges and releases before the library PR.

## Review Focus

1. **The time zone.** A run under `TZ=America/Bogota` and under `TZ=Asia/Tokyo` must give the same ISO strings. Task 1 runs the date spec under both.
2. **Month ends and leap years** when moving with PageUp/PageDown from the 31st, and on 29 Feb. Task 1 covers this in the utils, and Task 4 does through the keyboard.
3. **min/max at a month boundary.** The previous and next buttons are disabled, and keyboard focus is clamped. Task 4.
4. **Typed input in month-first vs day-first locales.** `03/04/2026` is 4 March in `en-US` and 3 April in `es-CO`. Task 1 (parse) and Task 6 (field).
5. **Leaving the picker halfway through a range.** Tab or a click outside closes the popup and drops the pending start, and the value stays the old complete range. Task 7.

---

### Task 1: `utils/date`

**Files:** Create `src/utils/date.ts`, `src/utils/date.spec.ts`.

**Interfaces (produces):**
```ts
export type PlainDate = { year: number; month: number; day: number };
export function parseIso(text: string | undefined | null): PlainDate | null;      // strict YYYY-MM-DD, real dates only
export function toIso(date: PlainDate): string;
export function parseIsoMonth(text: string | undefined | null): { year: number; month: number } | null; // YYYY-MM
export function toIsoMonth(date: { year: number; month: number }): string;
export function compare(a: PlainDate, b: PlainDate): number;                     // <0, 0, >0
export function addDays(date: PlainDate, days: number): PlainDate;
export function addMonths(date: PlainDate, months: number): PlainDate;           // clamps day
export function daysInMonth(year: number, month: number): number;
export function weekday(date: PlainDate): number;                                // 0 = Sunday
export function monthGrid(year: number, month: number, firstDay: number): (PlainDate | null)[][]; // 6 × 7, null outside the month
export function todayLocal(): PlainDate;
export function firstDayOfWeek(locale: string | undefined): number;              // 0–6, fallback 1
export function resolveLocale(host: Element, explicit?: string): string | undefined;
export function formatDate(date: PlainDate, locale: string | undefined, options: Intl.DateTimeFormatOptions): string; // via UTC
export function numericOrder(locale: string | undefined): ('day' | 'month' | 'year')[];
export function parseTyped(text: string, locale: string | undefined): PlainDate | null;
export function formatNumeric(date: PlainDate, locale: string | undefined): string;   // day/month 2-digit, year numeric
export function placeholderFor(locale: string | undefined): string;              // e.g. "DD/MM/YYYY", from formatToParts with literals kept
export function parseRange(text: string | undefined | null): { start: PlainDate | null; end: PlainDate | null }; // "a/b"
export function clamp(date: PlainDate, min: PlainDate | null, max: PlainDate | null): PlainDate;
```

- [ ] **Step 1: Write the spec tests.**
  - `parseIso`: `'2024-02-29'` is valid; `'2026-02-29'`, `'2026-13-01'`, `'2026-1-01'` and `''` are null.
  - `addMonths({2026,1,31},1)` → `2026-02-28`; `addMonths({2024,1,31},1)` → `2024-02-29`; `addMonths({2026,3,31},-1)` → `2026-02-28`; `addMonths({2026,12,15},1)` → `2027-01-15`.
  - `addDays({2026,12,31},1)` → `2027-01-01`; `addDays({2026,3,1},-1)` → `2026-02-28`.
  - `weekday({2026,12,1})` → 2 (Tuesday).
  - `monthGrid(2026,12,1)` has 6 rows, row 0 is `[null, 1, 2, 3, 4, 5, 6]` (days), and `monthGrid(2026,12,0)` row 0 is `[null, null, 1, …]`.
  - `firstDayOfWeek('en-US')` → 0; `'de-DE'` → 1.
  - `numericOrder('en-US')` → `['month','day','year']`; `'es-CO'` → `['day','month','year']`; `'ja-JP'` → `['year','month','day']`.
  - `parseTyped('03/04/2026','en-US')` → `2026-03-04`; `parseTyped('03/04/2026','es-CO')` → `2026-04-03`; `'3.4.26'` in `de-DE` → `2026-04-03`; `'31/02/2026'` in `es-CO` → null; `'hello'` → null.
  - `formatNumeric({2026,4,3},'es-CO')` → `'03/04/2026'`.
  - `placeholderFor('en-US')` → `'MM/DD/YYYY'`.
  - `formatDate({2026,12,1},'es-CO',{dateStyle:'full'})` contains `'1 de diciembre de 2026'`.
  - `parseRange('2026-12-01/2026-12-05')` gives both; `parseRange('2026-12-01/')` gives only the start.
- [ ] **Step 2: Run** `npx stencil test --spec -- src/utils/date.spec.ts`. Expected: FAIL (the module does not exist).
- [ ] **Step 3: Implement.** Every `Date` is built with `Date.UTC` and formatted with `timeZone: 'UTC'`. `firstDayOfWeek` reads `getWeekInfo?.()` or `weekInfo` (`firstDay` 1–7, where 7 = Sunday) and maps it to 0–6.
- [ ] **Step 4: Run** the spec again, then the same file under `TZ=Asia/Tokyo` and under `TZ=America/Bogota`. Expected: PASS all three times.
- [ ] **Step 5: Commit** `feat(date): plain-date helpers`.

### Task 2: Design-system tokens

**Files (ss-design-system):** Create `tokens/components/calendar.json` and `tokens/components/date-picker.json`. Modify `test/component-tokens.test.mjs`, `test/contrast-pairs.json`, `test/motion.test.mjs` (date-picker enter motion, like dropdown), `test/fixtures/library-contract.json` (filled in Task 8 from the compiled lib CSS), and `docs/web.md`.

**Interfaces (produces):**
- `--ss-calendar-*`: `font-family`, `font-size`, `foreground`, `muted-foreground` (weekday header), `gap`, `cell-size`, `cell-radius`, `cell-hover-background`, `selected-background`, `selected-foreground`, `range-background`, `range-foreground`, `today-ring-color`, `today-ring-width`, `focus-ring-color`, `focus-ring-width`, `disabled-opacity`, `heading-font-size`, `heading-font-weight`, `nav-size`, `transition-duration`, `transition-easing`.
- `--ss-date-picker-*`: the field set from search-select (`font-family` … `shadow`, `invalid-border-color`), plus `popup-background`, `popup-foreground`, `popup-border-color`, `popup-border-width`, `popup-radius`, `popup-shadow`, `popup-padding`, `popup-offset`, `popup-z-index`, `popup-backdrop-filter`, `enter-duration`, `enter-easing`, `enter-scale`, `separator-color`.
- Mappings: selected → `color.primary` / `color.primary-foreground`; range → `color.muted` / `color.foreground`; today ring → `color.primary-text`; cell size → `control.size.md.height`; radius → `shape.radius.control`; popup → the same roles as search-select's `list-*`; enter → `motion.duration.menu`, `motion.easing.enter`, `motion.scale.menu`.

- [ ] **Step 1: Write the failing test.** Add a component-tokens test, `date picker and calendar read system roles`, asserting the mappings above, and add contrast pairs `calendar.selected-foreground` / `calendar.selected-background` and `calendar.range-foreground` / `calendar.range-background` (4.5). Run `npm test`. Expected: FAIL.
- [ ] **Step 2: Add the two JSON files.** Run `npm test` (all pass) and `npm run build`.
- [ ] **Step 3: Commit** on `feat/date-picker` (DS): `feat(tokens): calendar and date picker`. In the library, run `npm run tokens:sync` and commit `test(tokens): sync design system with calendar and date picker`.

### Task 3: `ss-calendar`: grid, names, selection (single)

**Files:** Create `src/components/molecules/ss-calendar/{ss-calendar.tsx,ss-calendar.scss,test/ss-calendar.spec.tsx,test/ss-calendar.e2e.ts}`.

**Interfaces (produces):**
```ts
export type CalendarMode = 'single' | 'range';
export type SsCalendarChangeEvent = { xId?: string; value: string; start?: string; end?: string };
export type SsCalendarMonthEvent = { xId?: string; month: string };
@Prop({ mutable: true, reflect: true }) value?: string;
@Prop() mode: CalendarMode = 'single';
@Prop() min?: string; @Prop() max?: string;
@Prop() isDateDisabled?: (iso: string) => boolean;
@Prop() firstDayOfWeek?: number; @Prop() locale?: string;
@Prop({ mutable: true }) month?: string; @Prop() today?: string;
@Prop() previousMonthLabel = 'Previous month'; @Prop() nextMonthLabel = 'Next month';
@Prop() xId?: string;
@Event() ssChange: EventEmitter<SsCalendarChangeEvent>;
@Event() ssMonthChange: EventEmitter<SsCalendarMonthEvent>;
@Method() async focusDate(iso?: string): Promise<void>; // focuses that day, else the selected one, else today, else the first selectable
```
Cells: `<td role="gridcell" tabindex={0|-1} aria-selected aria-disabled aria-current="date" aria-label={full date} data-date={iso}>`, with the day number in a `span`. A `table role="grid" aria-labelledby={headingId}`.

- [ ] **Step 1: Spec tests.**
  - `today="2026-12-01" locale="es-CO" first-day-of-week="1"` → the heading text is `diciembre de 2026`, the first weekday header is `lun` (or whatever `Intl` gives for `es-CO` `short`; take the expected value from `Intl` in the test), there are 42 cells and 31 with `data-date`.
  - `value="2026-12-10"` → only that cell has `aria-selected="true"`.
  - Today's cell has `aria-current="date"`.
  - `min="2026-12-05"` → the cell for the 4th has `aria-disabled="true"`, and so does a date `isDateDisabled` rejects.
  - Clicking the cell for the 12th emits `ssChange` `{ value: '2026-12-12' }` and sets `value`.
  - Clicking a disabled cell emits nothing.
  - The previous/next buttons change the heading and emit `ssMonthChange` `{ month: '2026-11' }`; at `min` in the shown month, previous is disabled.
- [ ] **Step 2: Run** and see FAIL. **Step 3: Implement.** Tokens are read in the SCSS only through `--ss-calendar-*`. **Step 4: Run**: PASS, plus `npm run lint`.
- [ ] **Step 5: e2e.** `axNodeByRole(page,'grid')` is named `diciembre de 2026`. Each gridcell's name is the full date, and the selected one reports `selected: true`. **Commit** `feat(calendar): month grid with single selection`.

### Task 4: `ss-calendar`: keyboard and month changes

- [ ] **Step 1: e2e tests** (keyboard needs a browser), each starting with focus on `2026-12-31`:
  - `ArrowRight` → `2027-01-01` is focused, the heading reads January 2027, and `ssMonthChange` fires.
  - `PageUp` from `2026-03-31` → `2026-02-28`.
  - `Shift+PageDown` from `2024-02-29` → `2025-02-28`.
  - `Home`/`End` go to the first and last day of the week for `first-day-of-week` 1 and 0.
  - With `max="2026-12-31"`, `ArrowRight` stays on the 31st and next is disabled.
  - `Enter` on a focused day selects it, and so does `Space`.
  - The live region text changes with the month.
  - Only one cell has `tabindex="0"`.
- [ ] **Step 2: Run** FAIL → **implement** (`onKeyDown` on the table; focus the new cell after render in `componentDidRender`) → **run** PASS. **Commit** `feat(calendar): keyboard navigation`.

### Task 5: `ss-calendar`: range mode

- [ ] **Step 1: Tests.**
  - spec: `mode="range"`; a click on the 3rd then the 7th emits one `ssChange` `{ value: '2026-12-03/2026-12-07', start: '2026-12-03', end: '2026-12-07' }`. A click on the 7th then the 3rd makes the 3rd a pending start, with no event. A click on the 5th then the 5th gives `'2026-12-05/2026-12-05'`. `value="2026-12-03/2026-12-07"` gives `aria-selected` on the 5 days, with `--range-start`/`--range-end` classes on the ends.
  - e2e: with a start pending, `Escape` clears it and `stopPropagation` is called (a parent listener receives nothing). Without one, `Escape` reaches the parent. Hovering the 6th with a start on the 3rd previews the 4th to the 6th (class `--range-preview`).
- [ ] **Step 2: FAIL → implement → PASS. Commit** `feat(calendar): range selection`.

### Task 6: `ss-date-picker`: field, typing, form

**Files:** Create `src/components/organisms/ss-date-picker/{ss-date-picker.tsx,ss-date-picker.scss,test/ss-date-picker.spec.tsx,test/ss-date-picker.e2e.ts}`.

**Interfaces (produces):** the props in the spec. `@AttachInternals() internals`, `formAssociated: true`, `shadow: { delegatesFocus: true }`. `ssChange` reuses `SsCalendarChangeEvent`. Inputs carry `part`-free classes `ss-date-picker__input` (with `--start`/`--end` in range mode).

- [ ] **Step 1: Tests.**
  - spec: `value="2026-04-03" locale="es-CO"` shows `03/04/2026`. The placeholder is `DD/MM/YYYY` (from `placeholderFor`).
  - Range mode renders two inputs named by `start-label`/`end-label`.
  - e2e:
    - Typing `04/03/2026` in `en-US` and blurring emits `ssChange` `{ value: '2026-04-03' }` and shows `04/03/2026`.
    - Typing `31/02/2026` sets `badInput` (`el.internals`, read through `form.checkValidity()` false), and the input has `aria-invalid="true"`.
    - In a `<form>`, the `FormData` for single mode is `[['d','2026-04-03']]`, and for range mode two entries.
    - `required` and empty gives `valueMissing`.
    - `min` gives `rangeUnderflow`.
    - Reset restores the initial value.
- [ ] **Step 2: FAIL → implement** (copy search-select's form and validity probe approach) **→ PASS. Commit** `feat(date-picker): typed field and form`.

### Task 7: `ss-date-picker`: popup

- [ ] **Step 1: e2e tests.**
  - The calendar button has `aria-haspopup="dialog"` and `aria-expanded`. Clicking it opens a `dialog` with a `grid` inside, and focus is on the selected day (or today).
  - Choosing a day closes the popup, sets the field text, emits `ssChange` once, and puts focus back on the input.
  - `Escape` closes and puts focus back on the button.
  - In range mode, the popup stays open after the first day, closes after the second, and fills both inputs.
  - Tab out or a click outside with a start pending closes it and keeps the old value (Review Focus 5).
  - Opening near the bottom of the viewport flips the popup above, through `anchorTo`.
- [ ] **Step 2: FAIL → implement → PASS. Commit** `feat(date-picker): calendar popup`.

### Task 8: Snapshot, contract, docs, release

- [ ] **Step 1: Snapshot.** Write `src/test/phase-5.styles.e2e.ts` with cases for the calendar at rest, selected, today, disabled and range, the picker field in each appearance and size, and the open popup, in both themes. It records nothing that depends on the font (see conventions).
- [ ] **Step 2: Contract.** Copy the `--ss-calendar-*` and `--ss-date-picker-*` names the compiled lib CSS reads into the DS `test/fixtures/library-contract.json`, then run the DS `npm test`. Expected: PASS.
- [ ] **Step 3: Docs.** Update `docs/status.md` (row 23; remove the date picker from the phase 5 candidates and record the non-goals as next candidates), `docs/conventions.md` (any trap found), and the local `src/playground.html` example.
- [ ] **Step 4: Gate.** Run `npm run lint && npm run build && npm test` in the lib and `npm test` in the DS. Both must be green, with no existing `.snap` changed.
- [ ] **Step 5: Open the PRs.** DS PR `feat(tokens): calendar and date picker` (→ 2.19.0). Lib PR `feat: calendar and date picker`, which merges after the DS release. Then set `test/tokens.config.json` to 2.19.0.
