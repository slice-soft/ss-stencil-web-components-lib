# Phase 5 — date picker — design

Date: 2026-12-01. Library 0.8.0, ss-design-system 2.18.1.

## Intent

The date picker was ranked first among the phase 5 candidates in
`docs/status.md`. It is the largest component the library is still
missing: a calendar grid, keyboard navigation, the page's language, and
ranges. The user asked to build it on Claude's judgment, without a
consumer scenario. Every call below is Claude's, made against the
library's existing rules and against the user's standing goal: **as
versatile as possible**. One component should serve every use it
applies to, such as a birth date, a due date, a booking range, or a
report filter.

Rules carried over from earlier phases:

- **The component only shows.** It displays what it is given and reports
  what the person did. Availability, business rules and servers belong to
  the shell. The shell can disable dates, and it hears when the visible
  month changes so it can load them.
- **No prop depends on `data-style`.** The look comes from component tokens
  mapped to system roles. A component reads only `--ss-<component>-*`, which
  `lint:tokens` enforces.
- Accessible by WAI-ARIA, by keyboard and by screen reader, asserted
  against the accessibility tree.

## What gets built

Three pieces, in two waves, shipped together in one ss-design-system PR and
one library PR. This follows phase 4.

1. **`utils/date`.** Pure functions over a calendar date with no time and no
   time zone.
2. **`ss-calendar`** (wave 1). A month grid, inline, for single dates or
   ranges. It is usable alone: on a booking page, in a dashboard filter
   panel, or inside a drawer.
3. **`ss-date-picker`** (wave 2). A form field. You type the date, or open
   an `ss-calendar` in a popup. It is form-associated.

### `utils/date`

- **The model is `PlainDate { year, month (1–12), day }`.** Strings are ISO
  8601 (`YYYY-MM-DD`). **No `Date` object ever carries a local time.**
  Formatting builds `new Date(Date.UTC(…))` and formats it with
  `timeZone: 'UTC'`. "Today" is read once from the local clock as
  year/month/day. This rules out the classic off-by-one day near midnight
  and around daylight-saving changes.
- **Functions:**
  - parsing and printing ISO, where an impossible date (`2026-02-30`) is
    invalid, not rolled over
  - compare, plus `addDays`
  - `addMonths`, which clamps the day (31 Jan + 1 month → 28/29 Feb)
  - the month grid: always 6 weeks × 7 days, starting on the first day of
    the week
  - the first day of the week for a locale: `Intl.Locale#getWeekInfo()` or
    `weekInfo`, else Monday
  - localized month, year and weekday names through `Intl.DateTimeFormat`
  - **parsing what a person typed in their locale's numeric order.** The
    order of day, month and year comes from
    `formatToParts({ day: 'numeric', month: 'numeric', year: 'numeric' })`.
    Any run of non-digits separates the parts. A two-digit year means
    2000 + n. Anything that is not a real date is rejected.
- **The locale** is the `locale` prop, else the nearest `[lang]` ancestor,
  else `<html lang>`, else the browser's. `ss-file-item` already resolves it
  this way.

### `ss-calendar`

- **Shadow DOM.** It renders everything itself and slots nothing.
- **Props:**
  - `value`: in single mode, `YYYY-MM-DD`; in range mode, `YYYY-MM-DD/YYYY-MM-DD`
    (an ISO 8601 interval). An unparsable value is treated as empty.
  - `mode`: `single` | `range`, default `single`.
  - `min` and `max`, both ISO.
  - `isDateDisabled`: an optional property, `(iso: string) => boolean`.
  - `firstDayOfWeek`: 0–6 with 0 = Sunday, the same convention as
    `Date#getDay`. If it is not set, the locale decides.
  - `locale`.
  - `month`: the month shown, `YYYY-MM`. By default it is the month of the
    value, else of today.
  - `today`: ISO, to override the clock for tests and for a shell whose
    "today" lives in another time zone.
  - Labels, with English defaults like every other component:
    `previous-month-label`, `next-month-label`.
- **Layout:**

  ```
  ‹  diciembre de 2026  ›
  lu ma mi ju vi sá do
      1  2  3  4  5  6
   7  8  9 10 11 12 13
  …                     (always 6 rows; days outside the month are empty cells)
  ```

  The heading is `Intl` month + year. A polite live region announces each
  month change. Weekday headers use the short name, with the full name as
  `abbr`. Always rendering six rows keeps the height from jumping between
  months.
- **Accessibility:** this is the WAI-ARIA APG date-picker grid.
  - `role="grid"`, labelled by the heading.
  - Day cells are `gridcell` with a single roving `tabindex`.
  - The selected date has `aria-selected="true"`. In range mode, every day
    in the range has it.
  - Today has `aria-current="date"`.
  - A disabled date stays focusable, with `aria-disabled="true"`, and cannot
    be chosen.
  - Each cell's accessible name is the full date ("martes, 1 de diciembre
    de 2026").
- **Keyboard:**
  - arrows: ±1 day / ±1 week
  - `Home` / `End`: start / end of the week
  - `PageUp` / `PageDown`: ±1 month, with the day clamped
  - `Shift+PageUp` / `Shift+PageDown`: ±1 year
  - `Enter` / `Space`: choose the focused date
  - Moving focus outside the shown month shows that month. Focus never goes
    before `min` or after `max`. The previous and next buttons are disabled
    at those edges.
- **Range mode:**
  - The first choice is a pending start. The second choice completes the
    range.
  - A second choice earlier than the start becomes the new start. Choosing
    the same day twice gives a one-day range.
  - While a start is pending, the days between it and the focused or
    hovered day are previewed.
  - `Escape` with a start pending cancels it and stops the event. Without
    one, `Escape` is left alone so a popup can close.
  - An ordered range whose span contains a disabled date is still allowed.
    The shell judges business rules such as "no blackout dates inside a
    stay".
- **Events:**
  - `ssChange` `{ xId, value, start?, end? }`: for a single date, `value`
    is the ISO date. For a range, it fires only when the range is complete,
    with `value` = `start/end`.
  - `ssMonthChange` `{ xId, month: 'YYYY-MM' }`: fires whenever the shown
    month changes, so the shell can fetch availability.
- **A choice updates `value` at once**, the way a native control does, so
  the calendar works with no wiring. A shell that wants to veto a choice
  sets `value` back after `ssChange`. Its only other internal state is the
  pending range start.

### `ss-date-picker`

- **Shadow DOM** with `delegatesFocus` and `formAssociated`, following
  `ss-search-select`, which already solved a field with a popup.
- **The field:**
  - Single mode is one text input.
  - Range mode is two inputs, start and end, inside one field border.
    Typing a range into one box has no locale-safe syntax.
  - Each input sits next to a calendar button (an icon `ss-button` with
    `open-label`, default "Choose date"), which opens the popup.
  - Typed text is parsed on blur and on `Enter` (see `utils/date`). A valid
    result is shown back in the locale's numeric format.
  - `placeholder` is built from the locale's part order, for example
    `DD/MM/YYYY` or `MM/DD/YYYY`. It can be overridden.
- **The popup:**
  - A non-modal dialog holding an `ss-calendar`, positioned with `anchorTo`
    and `onResize`, and closed through `onDismiss`, as in search-select.
  - On open, focus goes to the selected date, else today, else the first
    selectable day.
  - Choosing a date (or completing a range) closes the popup and returns
    focus to the field.
  - `Escape` and a click outside also close it.
  - It enters and exits with the component's `enter-*` motion tokens.
- **Props:**
  - These pass through to the calendar: `value`, `mode`, `min`, `max`,
    `isDateDisabled`, `firstDayOfWeek`, `locale`, `today`, and the calendar
    labels.
  - Field props: `name`, `required`, `disabled`, `readonly`, `placeholder`,
    `size`, `color`, `appearance` (`solid` | `outline` | `underline`, as on
    the input), `labelled-by` and `described-by` for `ss-field`, and
    `start-label` / `end-label` (the names of the two inputs in range mode).
- **Form:**
  - Single mode submits one entry, `name=YYYY-MM-DD`, the same as
    `<input type="date">`.
  - Range mode submits two entries under `name`, start then end. This is
    how `ss-search-select multiple` submits one entry per value.
  - Reset restores the initial value.
  - Validity goes through `ElementInternals`:
    - `valueMissing`
    - `badInput` (typed text that is not a date)
    - `rangeUnderflow` / `rangeOverflow` (outside `min` / `max`)
    - `customError` for an incomplete range, or a date the shell disabled
  - Messages come from a hidden native probe where one exists, which is
    the search-select technique, else from label props.
- **Events:** `ssChange` has the same detail as the calendar. It fires on a
  choice in the calendar and on a committed typed value that changed.

## Goals

- `utils/date` is correct across leap years, month ends, every first day of
  the week, and locales with day-first, month-first and year-first order.
  Spec tests cover each of these.
- Both components are accessible and keyboard-complete as above. e2e
  asserts against the accessibility tree.
- Both are themed only by their own tokens and are correct under every
  `data-style` and both themes. A new computed-style snapshot
  (`phase-5.styles.e2e.ts`) records them. No existing snapshot changes.
- Nothing is time-zone dependent. Every test passes a fixed `today`.

## Non-goals

- **Times** (hours, minutes) and date-time pickers.
- **A month or year grid view** (clicking the heading to jump). A birth
  date is typed. Year jumps are `Shift+PageUp`. A later phase can add it.
- **Two months side by side** for ranges. A later phase can add it, as a
  `months` prop.
- Non-Gregorian calendars, week numbers, and presets ("last 7 days"). The
  shell can put preset buttons next to the picker.
- Typing a range into one box.

## Anti-goals

- A date that shifts by a day in some time zone.
- A grid that a screen reader announces as a table of numbers without the
  month and day names.
- Height that jumps between months, or a popup that closes while the person
  is still choosing the end of a range.

## Approaches

The user handed the "how" to Claude, so these are Claude's calls.

- **A. Native `<input type="date">` wrapped and styled.** Rejected. Its
  popup cannot be styled or themed, it has no ranges, and browsers differ
  on locale and keyboard.
- **B. A third-party date library (date-fns, Temporal polyfill).** Rejected.
  `Intl` covers names, order and the first day of the week. The arithmetic
  on a plain date is small, and the library has no runtime dependencies
  today.
- **C. Our own `utils/date` + `ss-calendar` + `ss-date-picker`. Chosen.**
  The calendar is a separate component because it has inline uses of its
  own (booking pages, filter panels), and because it keeps the picker as
  thin as search-select.

## Design system

New `tokens/components/calendar.json` and `date-picker.json` in
ss-design-system, mapped to existing system roles:

- **cell size:** `control.size.*`
- **radius:** `shape.radius.control`
- **selected:** `color.primary` / `primary-foreground`
- **in range:** a subtle tint, the same one a selected option uses in
  search-select
- **today:** a ring or outline in `color.primary-text`
- **disabled:** `control.disabled-opacity`
- **popup:** `material.surface`, `elevation.*`, `layout.layer.*` and the
  `enter-*` motion, as the dropdown has

They are added to the contrast pairs where text sits on a fill.

## Left to the builder

- Exact token names and values, following the closest existing component
  (search-select for the picker, tabs and table for the grid).
- Whether the grid cell is a `td` with `tabindex` or a `button` inside a
  `gridcell`, as long as the accessibility tree reads as specified.
- Internal BEM names, file layout, and which existing utils get reused.
