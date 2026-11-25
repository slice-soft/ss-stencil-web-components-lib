# Phase 4 — slot audit and new components — design

## Intent

Phase 4 of "improve the components" (phase 3 shipped `ss-progress`,
`ss-drawer`, `ss-stepper`, `ss-bento`: ss-design-system 2.17.0, lib 0.7.5).
It does two things:

1. **Fixes a known bug before adding more components.** Scoped components do
   not slot children a framework adds after they render (`docs/status.md`,
   found on `ss-toaster`). Apps built with React, Vue or Angular add children
   after mount all the time. The phase audits every scoped component that
   slots content and fixes the ones that fail. Three minors left from phase 3
   on `ss-drawer` and the measuring probes ride along.
2. **Adds seven components** the library does not have:
   - `ss-empty-state` — what a list, table or page shows when there is nothing.
   - `ss-stat` — a metric tile: label, value, change, trend.
   - `ss-sparkline` — a small line chart of a series, alone or inside a stat.
   - `ss-file-drop` — a zone to drop or pick files.
   - `ss-file-item` — one file in a list: name, size, progress, status.
   - `ss-timeline` + `ss-timeline-item` — an activity or history feed.

The user's goal for the library, in their words: **as versatile as possible**,
each component serving its purpose in every situation it applies to — one or
many. A sparkline must work inside a stat, in a table cell and in a card; a
file drop must work for a multi-file attachment form and for changing one
avatar.

The user's rules, carried over:

- **The component only shows** (single responsibility). It displays what it is
  given and reports what the person did. Data, validation, uploads, servers
  and errors belong to the shell.
- **No prop depends on `data-style`.** Every look comes from component tokens
  mapped to system roles, so the five styles and both themes apply unchanged.

Also already on the branch: `fix(ss-typography)`, quoting `black`/`white` in
the color map so Sass stops warning on every build (the emitted classes are
unchanged).

## Goals

- Every scoped component that slots content shows, styles and registers a
  child added after it rendered, the same as one present from the start.
- The seven components, accessible (WAI-ARIA, keyboard, screen readers),
  themed by component tokens (`--ss-<component>-*`, read only by that
  component, enforced by `lint:tokens`), correct under every `data-style` and
  both themes, motion through `motion.*` with reduced motion respected.
- Nothing that exists changes how it looks: the existing computed-style
  snapshots stay as they are.

## Non-goals

- A date picker (its own phase).
- Uploading, size limits, quotas, retries, image previews, paste from
  clipboard. The shell owns the files once they are reported.
- Submitting files through a `<form>`: `ss-file-drop` is not form-associated.
- Axes, tooltips, multiple series or hover on the sparkline. A chart
  component is a different thing.
- Computing a stat's change: the shell passes the text ("+12 %").
- Timeline grouping by day, loading more, or collapsing items.

## Anti-goals

- An audit that changes how a component looks or what it announces when no
  child is added late. The fix must not move a snapshot.
- Status shown by color alone, anywhere (file status, trend, timeline color):
  there is always text, visible or visually hidden.
- A file drop that silently drops files: every file the person gave comes back
  in the event, accepted or rejected with a reason.
- Any prop whose meaning depends on the visual style.

## Approaches considered (chosen by the user)

**Stat trend chart.** (A) no chart: value, label, change and trend color —
rejected: less versatile. (B) a separate `ss-sparkline` the stat takes in a
slot — **chosen**: the sparkline is usable on its own (tables, cards), and the
stat stays a layout.

**File upload.** (A) two independent pieces, `ss-file-drop` and
`ss-file-item`, the shell rendering one item per file — **chosen**: each piece
works alone (an avatar picker needs only the drop; an attachment list needs
only the items), and the shell keeps its own file state. (B) one
`ss-file-upload` that takes a `files` array and renders the list — rejected:
less versatile, and the shell must translate its state into the component's
shape. A thin wrapper that only stacks the drop above the items was not added:
that is a `div` in the shell. *Call made by the designer.*

**Delivery.** (A) one PR pair (DS + lib) for the whole phase, in three waves —
**chosen by the user**. (B) the audit as its own patch release first —
rejected by the user.

## Delivery

One branch, `feat/phase-4`, in the lib; one in the DS for the tokens. Three
waves inside the branch, in this order:

1. **Slot audit** + drawer minors + probe fix (lib only, no tokens).
2. `ss-empty-state`, `ss-stat`, `ss-sparkline`.
3. `ss-file-drop`, `ss-file-item`, `ss-timeline` + `ss-timeline-item`.

Release flow as in phase 3: DS PR → DS release → `npm run tokens:sync` +
`test/tokens.config.json` in the lib → lib PR → release-please.

## Encapsulation (builder's reference)

All seven new components are **shadow**. Parents read their children through
`slotchange`, so late children are picked up from the start. `ss-file-drop`
keeps its `<input type="file">` in its own shadow root; it is not
form-associated (see non-goals).

## 1. Slot audit (wave 1)

**Which components:** every scoped component that renders a `<slot>`:
`ss-breadcrumb`, `ss-breadcrumb-item`, `ss-accordion`, `ss-accordion-item`,
`ss-dropdown`, `ss-dropdown-item`, `ss-nav`, `ss-nav-item`, `ss-tabs`,
`ss-tab`, `ss-select`, `ss-combobox`, `ss-radio-group`, `ss-checkbox-group`,
`ss-field`, `ss-modal`, `ss-drawer`, `ss-popover`, `ss-tooltip`, `ss-toast`,
`ss-table`, and the atoms `ss-checkbox`, `ss-radio`, `ss-switch`, `ss-label`,
`ss-typography`. (`ss-pagination` renders no slot.)

**The test, per component:** an e2e that renders the component, waits for it
to load, then appends a child the way a framework does (`appendChild` of a new
element, and for text-slotting atoms, a text node), and checks:

- the child lands where a child present at first render lands (same slot,
  same position in the rendered tree);
- it gets the same styles (computed style of a known property);
- a parent that registers its children (tabs, accordion, dropdown, nav,
  breadcrumb, select/combobox options, radio/checkbox group) registers the late
  one: it is navigable by keyboard and named in the accessibility tree like the
  others.

Also one test per parent that **removes** a child after render and checks the
parent stops counting it.

**The fix:** only for the components whose test fails. In order of
preference, the builder picks what fixes the failures with the smallest change:

1. Stencil's `extras.experimentalSlotFixes` in `stencil.config.ts`, if it
   fixes the failures and the **full suite and every snapshot** stay green.
   One switch instead of many edits; the reason it was not turned on before
   was that it had not been run against the suite.
2. Per component: move to **shadow** + `::slotted`, as `ss-toaster` did, when
   the component has no reason to be scoped. The reasons that keep a component
   scoped are recorded (`ss-select`/`ss-combobox`: the native `<select>` and
   `<datalist>` need real child `<option>`s; `ss-label`: `for` points at an
   external id; `ss-radio`: native grouping by `name` is per tree;
   `ss-checkbox`/`ss-switch`: form submission and external
   `aria-describedby`; `ss-typography`: slotted text must inherit from the
   inner tag; `ss-modal`/`ss-drawer`: `trapFocus` must see the caller's
   controls).
3. For a component that must stay scoped: watch its children
   (`MutationObserver`) and re-run what the first render did.

What the builder chose and why, per component, goes in `docs/conventions.md`;
the `docs/status.md` entry about the gap is removed or narrowed to what is
left.

**Drawer minors (from phase 3):**

- Changing `close-on-escape` or `close-on-backdrop` while the drawer is open
  takes effect at once (today: on the next open).
- A `header` slot added after render names the dialog
  (`aria-labelledby`), as one present from the start does; removing it falls
  back to `heading` or `accessibility-label`.
- The measuring probes in `ss-stepper` and `ss-bento` get `overflow: clip` so
  they never paint or affect layout, whatever their content height.

## 2. `ss-empty-state` (molecule)

Props:

- `heading?: string` — the title; slot `heading` overrides it.
- `heading-level: 1 | 2 | 3 | 4 | 5 | 6 = 2` — the tag the title renders as,
  so it fits the page's outline (a table's empty state may want `h3`).
- `size: 'sm' | 'md' | 'lg' = 'md'` — `sm` for a table body or a card, `lg`
  for a whole page: icon size, gaps, title size.
- `xId`, `inlineStyles`.

Slots: `icon` (an `ss-icon` or an illustration), `heading`, default
(description text), `actions` (buttons or links).

Behaviour: a centred column — icon, title, description, actions — each part
absent leaves no gap. No role beyond what its content has (the heading is a
heading). No events.

Tokens (`empty-state.json`): foreground and muted colors, icon size and color
per size, title and description typography per size, gaps per size, max
inline size of the description, padding per size.

## 3. `ss-sparkline` (atom)

Props:

- `values: number[]` — the series, in order. Settable as a property, or as an
  attribute holding a JSON array or comma-separated numbers. Non-finite
  entries are skipped (the line joins their neighbours). Fewer than two finite
  values: a flat line for one, nothing drawn for none.
- `min?: number`, `max?: number` — fix the vertical scale (several sparklines
  in a table compared on one scale). Absent: the series' own min and max. A
  flat series draws a line in the middle.
- `color?` — same set as `ss-progress` (`Variant | 'foreground' | 'muted'`).
  Absent means `'primary'`, except inside an `ss-stat` (see there); it has no
  declared default so the stat can tell "not set" from "set to primary".
- `fill: boolean = false` — a soft area under the line, same color.
- `size: 'sm' | 'md' | 'lg' = 'md'` — the height, from tokens. The width is
  the container's (100 % of its inline size).
- `label?: string` — the accessible text. Present: `role="img"` with that
  name; the shell writes the summary ("Sales, last 7 days: up from 120 to
  180"). Absent: the sparkline is decorative and hidden from assistive
  technology (inside a stat whose text already says it).
- `xId`, `inlineStyles`.

Behaviour: an inline SVG, its viewBox mapped from the data, stretched to the
box; the stroke keeps its width when stretched. No animation on value change
(a chart that moves on every update is noise); no events.

Tokens (`sparkline.json`): stroke width, line color per color, fill opacity
(or a fill color per color mapped to a soft role), height per size.

## 4. `ss-stat` (molecule)

Props:

- `label: string` — what is measured ("Sales").
- `value: string` — the formatted value ("$12.400"); the shell formats it.
- `change?: string` — the formatted change ("+12 %", "−3"), shown next to the
  value with the trend arrow.
- `trend?: 'up' | 'down' | 'neutral'` — the direction; draws the arrow and
  colors the change. Absent with a `change`: neutral.
- `invert: boolean = false` — when going down is good (costs, errors): `down`
  shows the positive color and `up` the negative one. The arrow still points
  the real direction.
- `trend-up-label = 'Increase'`, `trend-down-label = 'Decrease'`,
  `trend-neutral-label = 'No change'` — visually hidden text read before the
  change (translate them).
- `size: 'sm' | 'md' | 'lg' = 'md'` — value font size and gaps.
- `xId`, `inlineStyles`.

Slots: `icon` (beside the label), `chart` (an `ss-sparkline`, below the
value), `caption` (secondary text below, "vs last month"), `label` and `value`
(override the props for rich content).

Behaviour:

- Reading order for assistive technology: label, value, trend text and
  change, caption. The arrow is decorative.
- A slotted `ss-sparkline` without its own `color` takes the stat's trend
  color (positive, negative or neutral after `invert`). The stat sets it as a
  property on the child (coordinate through props); an explicit `color` on the
  sparkline wins.
- No surface of its own: inside an `ss-card` or an `ss-bento-item` it fills
  the cell. No events.

Tokens (`stat.json`): label typography and color, value typography per size,
change typography, positive / negative / neutral colors (mapped to success,
error and muted roles), arrow size, gaps per size.

## 5. `ss-file-drop` (molecule)

Props:

- `accept?: string` — same syntax as `<input accept>`: MIME types, wildcards
  (`image/*`), extensions (`.pdf`).
- `multiple: boolean = false`.
- `disabled: boolean = false`.
- `button-label = 'Choose files'` (`'Choose file'` reads better when single;
  the shell translates either).
- `xId`, `inlineStyles`.

Slots: `icon`, default (the instructions: "Drop files here or…"). The button
is the component's own.

Event: `ssFilesSelected: { xId?: string; files: File[]; rejected: { file:
File; reason: 'type' | 'count' }[] }`. Emitted once per drop or pick.
`rejected` holds files that do not match `accept` (`'type'`: a drop bypasses
the browser's filter, and a picker's "all files" option does too) and, when
not `multiple`, every file after the first accepted one (`'count'`). Every
file the person gave is in one list or the other. No event when both lists
would be empty.

Behaviour:

- A bordered zone (dashed in the base style; the border is a token) with the
  icon, the instructions and a real `<button>` that opens the file picker. The
  button is the keyboard path; the zone also opens the picker on click.
- While files are dragged over it, the zone shows a drag-over state (border
  and background from tokens). It accepts the drop anywhere in the zone; a
  drop outside does not navigate the page away (prevented inside the zone
  only).
- Disabled: no picker, no drop, the drag-over state does not show, the button
  is disabled.
- The input is reset after each pick, so picking the same file twice reports
  it twice.
- It keeps no list of files: after the event, it is empty again.

Tokens (`file-drop.json`): border width, style and color (rest, drag-over,
disabled), background (rest, drag-over), radius, padding, gaps, icon size and
color, text typography, focus ring.

## 6. `ss-file-item` (molecule)

Props:

- `name: string` — the file name; long names truncate in the middle or end
  (builder's choice) with the full name available to assistive technology.
- `size?: number` — bytes. Formatted by the component with `Intl`
  (`1,2 MB`), in the document's language.
- `status: 'queued' | 'uploading' | 'done' | 'error' = 'queued'`.
- `progress?: number` — 0–100, shown through an `ss-progress` bar while
  `uploading`; absent while uploading: an indeterminate bar.
- `message?: string` — shown under the name; in `error` it is the error text
  (shown in the error color) and is announced.
- `removable: boolean = false` — draws a remove button.
- `remove-label = 'Remove'`, and status labels `queued-label = 'Queued'`,
  `uploading-label = 'Uploading'`, `done-label = 'Uploaded'`,
  `error-label = 'Failed'` — read with the name (translate them).
- `xId`, `inlineStyles`.

Slots: `icon` (a file type icon; default a generic file icon).

Event: `ssRemove: { xId?: string }` — the remove button was pressed. The
component does not remove itself; the shell does.

Behaviour:

- One row: icon, name and size, status (text or icon with hidden text),
  remove button; the progress bar and the message below the name.
- The remove button's accessible name includes the file name ("Remove
  report.pdf").
- A status change to `error` or `done` is announced politely (a live region in
  the item); progress values are not announced (the bar's own value is
  readable on demand).
- Rendered inside a list by the shell (`<ul>`/`<li>` or `role="list"`); the
  item does not impose one. *Call made by the designer:* a wrapper only for
  list semantics was not worth a component.

Tokens (`file-item.json`): background, border, radius, padding, gaps, name
and size typography, status colors per status, icon size and color, message
color per status, remove button size.

## 7. `ss-timeline` + `ss-timeline-item` (molecule)

`ss-timeline` props: `accessibility-label = 'Activity'`, `xId`,
`inlineStyles`. It renders a list (`role="list"`, named) and tells each item
whether it is last.

`ss-timeline-item` props:

- `time?: string` — the displayed time ("10:42", "Yesterday").
- `datetime?: string` — machine-readable value; when given, the time renders
  as `<time datetime>`.
- `color: 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info' =
  'neutral'` — the marker color.
- `status-label?: string` — visually hidden text for what the color means
  ("Payment failed" already says it; "Warning" when the content does not), so
  the color is never the only carrier.
- `xId`, `inlineStyles`.

Slots: `marker` (an `ss-icon` or avatar replacing the dot), `time` (overrides
the prop), default (the content: title, text, anything).

Behaviour:

- Each item: marker, the connector line down to the next item (none on the
  last), time and content beside it. `role="listitem"`.
- Read-only: no current item, no navigation, no events.
- The visual idea follows the vertical `ss-stepper` (marker and connector),
  in its own components and tokens.
- Order is DOM order; newest first or oldest first is the shell's.

Tokens (`timeline.json`, `timeline-item.json`): marker size, marker color per
color, connector thickness and color, gaps, time typography and color.

## Testing (builder's reference: same practices as phase 3)

- e2e per component through `newTestPage` + `useTokens`; accessibility
  asserted on the accessibility tree (`axNodeByRole` / `axNodeNamed`);
  `setContent` with `<meta charset="utf-8">`; suite on `--max-workers=1`.
- The slot audit's tests live with each component's e2e.
- File drop: drag and drop simulated with a `DataTransfer` in the page;
  picking through the input with Puppeteer's file chooser.
- A computed-style snapshot per new component; no text-dependent widths or
  heights (CI has no Sora).
- `styles.e2e` cases so every new component is checked under the five styles;
  `motion.e2e` for the drag-over transition and the progress inside a file
  item if it animates.
- DS: the component JSON files, the contract fixture regenerated, contrast
  pairs for new foreground/background roles (trend colors on surfaces, error
  message color).

## Docs

`docs/status.md` rows per wave (and the slot-gap entry updated),
`docs/conventions.md` for what the audit taught, DS `docs/web.md`, playground
examples (git ignored). At the end, the remaining gaps ranked for the user.

## Left to the builder

Internal structure; exact token names and values (mapped to existing system
roles; new system tokens only where none fits, in `layout.*` for literals the
native outputs cannot take); how the audit fixes each failing component within
the order above; how `ss-stat` finds its slotted sparkline; middle or end
truncation of file names; the sparkline's path shape (straight segments are
enough).
