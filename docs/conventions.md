# Conventions, and the traps behind them

Rules specific to this codebase, each with the reason it exists. Most were found
the expensive way; the point of writing them down is that nobody finds them
twice. Add to this file when you learn something the next person would otherwise
have to discover.

## Encapsulation: `scoped` or `shadow`

The rule is in `docs/atoms.md`: use `scoped` when native light-DOM behaviour
matters, `shadow` when encapsulation matters and no cross-element behaviour is
needed. Three consequences are not obvious:

- **A `scoped` component cannot style its slotted children.** Stencil applies its
  scope class only to what the component renders itself, never to what the caller
  slots in, so `.my-thing > ss-avatar { … }` matches nothing. Styling the
  caller's children requires `shadow` and `::slotted`.
- **A `shadow` component can render `scoped` atoms safely.** Their styles are
  adopted into the enclosing shadow root, so an atom does not lose its look by
  being rendered inside one. (Verified: two adopted stylesheets on the host.)
- **Hiding a slotted custom element needs `!important`.** `reset.css` sets
  `:defined { display: revert }` at document level, and for a slotted element the
  document is its own tree, which outranks a `::slotted` rule from the shadow
  tree. Only an important declaration inverts that order. Other properties —
  margin, box-shadow — apply normally.

## Children added after render

A framework adds and removes children after a component mounted (a list that
grows, a tab behind a condition). Measured on every scoped component that
slots content (`src/test/late-children.e2e.ts`): 22 of 29 cases failed before
the fix. Two separate gaps, two fixes:

- **Relocation.** A scoped component has no real `<slot>`; Stencil moves the
  caller's nodes into its markup when it renders. A node added later stayed
  where it was put — outside the label, outside the styled tag, outside the
  focus trap. `extras.experimentalSlotFixes` in `stencil.config.ts` patches the
  host's DOM methods so a node added through them goes where the slot is. It
  fixed placement for the parents with existing children (accordion, dropdown,
  nav, modal, drawer, popover, tooltip, toast, checkbox group); the full suite
  and every snapshot stayed green with it on.
- **An empty slot, or one showing its fallback.** When nothing was slotted at
  first render (`<ss-checkbox label="x">` then a text child; an empty
  `ss-typography` filled later), the patches do not relocate the late node. A
  render does. `utils/children` `observeChildren` watches the host and the
  element holding the slot (Stencil marks it `sc-<tag>-s`) and calls
  `forceUpdate(this.el)`; that same render runs `componentDidUpdate`, where the
  parents (breadcrumb, radio group, field) register their children — so a late
  breadcrumb step becomes the current page, a late radio joins the group's
  `name`, a late control takes the field's label. It filters out the
  component's own rendering (`slot-fb` wrappers, comment markers), so it does
  not loop. Wired into `ss-checkbox`, `ss-radio`, `ss-switch`, `ss-label`,
  `ss-typography`, `ss-breadcrumb`, `ss-breadcrumb-item`, `ss-nav-item`,
  `ss-radio-group`, `ss-field`.

No component moved to shadow: each kept its reason to be scoped, and the two
fixes were enough. A new scoped component that slots content gets a row in
the late-children test, and `observeChildren` if the row fails.

Removal in the test is `child.remove()` on the relocated node, which the host
never hears through its own methods — the harder case; the observer sees it
because it watches the slot holder.

## Coordinate children through props

No component exposes `::part`, so nothing outside a component can reach a border
radius, a colour or a state inside its shadow root. A wrapper that needs a child
to render differently **sets a prop on it**.

`join` is the worked example: `ss-input-group` cannot flatten the corner where an
addon meets the field, so `ss-input` takes `join="start" | "end" | "both"` and the
group sets it. `ss-button-group attached` does the same for a segmented row.

When the values belong to the wrapper, a token can carry them instead:
`ss-header` gives its slotted nav items its `transparent-item-*` colors by
declaring `--ss-nav-item-foreground: var(--ss-header-transparent-item-foreground)`
(and the rest) on the wrapper of its slot, which the items inherit through the
flat tree. The token lint checks only what a stylesheet reads with `var()`, so
this passes it. Declare on an element inside the wrapper's shadow root, never
on `:root` or the host's ancestors, so it reaches only its own children.

Forward only what the wrapper was actually given, and clear only what it set
itself — `ss-field` tracks this so it never silently re-enables a control the
caller disabled.

- **A wrapper that re-emits a child's event stops the child's.** Stencil
  events are `composed`, so an `ss-calendar` inside `ss-date-picker`'s shadow
  root fires its `ssChange` out of the picker's host too, and a listener on the
  picker would hear two changes, one of them in the calendar's shape. The
  picker calls `stopPropagation()` on the calendar's `ssChange` and emits its
  own. It stops `ssMonthChange` too: the month is the calendar's business, and
  a picker event nobody documented is API nobody meant to keep.
- **A focused node that is redrawn away fires `focusout` with no
  `relatedTarget`.** When a key moves `ss-calendar` to another month, the day
  holding focus leaves the DOM and the calendar focuses the new one in
  `componentDidRender`. A wrapper that closes on `focusout` toward nowhere
  closed the picker on every PageDown. `ss-date-picker` closes at once only
  when focus went somewhere outside it; with no `relatedTarget` it checks
  `:focus-within` a task later. Setting state in that `focusout` also trips
  Stencil's "changed during rendering" warning, which the deferral avoids.

- **Text a component builds goes in as a text node.** `ss-toaster.show()`
  appends `document.createTextNode(message)` rather than setting
  `textContent`: until Stencil 4.45 a scoped host's patched setter parsed
  markup (see "Stencil 4.32 → 4.45.6" under Tests and tooling), and a text node
  is text under any version.

## Accessibility

- **Assert against the accessibility tree, not attributes.** An `aria-*`
  attribute pointing at an element in another tree looks correct and associates
  nothing: the control comes back with an empty name or description while the
  markup reads fine. `axNodeByRole` in `src/test/utils.ts` reads what the browser
  actually exposes. Puppeteer normalises role names — `role="img"` arrives as
  `image` — and a live region (`role="alert"`) has no name; it is announced by
  its content.
- **IDREFs do not cross a shadow boundary, in either direction.** `for` moves
  focus into a form-associated host but does not *name* the control inside it.
  `utils/a11y` assigns element references instead, which do cross.
- **Put the relationship on the element that takes focus**, not on a wrapper
  around it. A wrapper is never reached by assistive technology.

## Overlays

The shared pieces live in `utils/`: `position` (the geometry, plus `anchorTo`
for the DOM side), `focus`, `dismiss`, `popup` (the trigger) and `roving` (arrow
keys). `ss-popover` is the smallest complete example; `ss-dropdown` adds roving
focus on top of it.

- **Open after the render, close before it.** A panel hidden with `hidden` can
  neither take focus nor be measured, and `@Watch` runs before the render that
  shows it — activating there traps focus on nothing. That was `ss-modal`'s bug
  for any dialog opened after load. Closing is the reverse: once the render has
  hidden the panel, focus inside it is already lost to the page, so the watcher
  is the place to rescue it.
- **Give focus back to what really had it.** `document.activeElement` stops at a
  shadow host, and `focus()` on an `ss-button` host moves focus nowhere. Save
  `deepestActive()`, and hand focus back with `focusInto()`.
- **No `transform` on anything that may hold a floating element.** A transformed
  ancestor becomes the containing block for `position: fixed` descendants, so a
  panel measured in viewport coordinates lands offset by wherever that ancestor
  sits. `ss-modal` centres with `inset` and auto margins for this reason.
- **A slot inside a dialog needs the flat tree.** A shadow component that
  renders its `<slot>` inside an `ss-drawer` (the header's menu) shows the
  caller's links in the panel, but in the DOM they are children of its host:
  `contains` says they are outside, a `querySelectorAll` walk never meets them,
  and `offsetParent` is null for them, since their positioned ancestor is in a
  shadow root. `getTabbable` follows slots, `composedContains` follows the flat
  tree, and visibility is `checkVisibility()`. A slotted node must then be
  skipped where the walk meets it as its host's light child, or it is counted
  twice and the trap wraps on the copy at the end. Walk with
  `querySelectorAll`, never `children`: `experimentalSlotFixes` patches
  `children` on a `scoped` host to list only its slotted content, hiding what
  the component renders (the `<a>` of an `ss-nav-item`).
- **A parent hears its children's events.** `ssOpenChange` bubbles and is
  composed, so a wrapper listening on its own drawer also hears a dropdown
  opened inside it. Check `event.target === event.currentTarget`.
- **One layer hears a dismissal.** `onDismiss` keeps a stack, and only the top
  layer receives Escape or an outside press. A top layer that refuses one — a
  dialog that must be answered — blocks the layers beneath rather than passing
  it down.
- **A trigger must not disable itself after a click.** `ss-button` normally
  disables itself briefly after a press, to stop a double submit. Focus handed
  back to it on close would land on a disabled control and be lost, so it skips
  that when `popup` or `expanded` is set. `markTrigger` sets both.
- **Let the browser move focus on Tab.** A menu closes on Tab without
  preventing it: closing sends focus to the trigger, and the browser's own Tab
  then continues from there, past the menu. Computing the destination by hand
  gets Shift+Tab, iframes and shadow roots wrong in ways the default does not.

## The spec DOM is not a browser

`newSpecPage` runs on mock-doc. These are missing, and each one silently makes a
test pass without testing anything:

| Missing | Consequence | Where to test instead |
| --------- | ------------- | ----------------------- |
| `ElementInternals` | Form association does nothing | e2e |
| `stopImmediatePropagation` | Behaves as `stopPropagation`, so it cannot show that a listener on the same element is skipped | e2e |
| `slotchange` | Never fires. Read slots from the light DOM before rendering if the behaviour is core | either |
| `classList.toggle(name, force)` | The force argument is ignored, so the class flips on every call | use `add`/`remove` |
| focus tracking | `focus()` does not move `document.activeElement` | e2e |
| `disabled` on form controls | `button.disabled` is `undefined` whatever the attribute says, so a check on the property fails on a control that is plainly disabled | assert `hasAttribute('disabled')` |
| the query's own element as an ancestor | `el.querySelectorAll('a b')` does not let `el` itself be the `a`. A browser matches the selector against the whole document; mock-doc only inside `el`. Checked: `section.querySelectorAll('section p')` is 1 in a browser, 0 here. A nested-component test written the obvious way comes back empty | query from the inner element itself |
| inserting a `DocumentFragment` | `replaceChild(fragment, node)` throws inside mock-doc (`Cannot read properties of undefined (reading 'remove')`) | insert node by node with `insertBefore`, then remove the old node (`utils/words`) |
| a re-render after `autoApplyChanges: true` | With that option `newSpecPage` renders on its own schedule, and `waitForChanges()` after a click or a prop set can return before the new render: the calendar's spec saw stale `aria-selected`/`aria-disabled` until it was dropped | leave it off and `await page.waitForChanges()` |

Checking a capability by reading a property off mock-doc's `ElementInternals`
stand-in logs a console error for every access. Use `'setFormValue' in internals`
instead — the `has` trap is not instrumented.

## Rendering

- **Scoped rendering relocates slotted content** into the rendered tree, so
  `this.el.children` after the first render holds what the component drew, not
  what the caller passed. Search the subtree, and use
  `el.closest('<tag>') === this.el` so a nested instance does not claim it.
- **A scoped wrapper can fill a shadow child's slots.** Relocation moves the
  caller's nodes into the child element with their `slot` attributes intact,
  so the child slots them itself. `ss-toast` hands its content to `ss-alert`
  this way, `title` included — which the alert detects by querying its own
  light DOM, and finds.
- **A scoped component only moves children into its slots when it renders.**
  A child appended later stays a direct child of the host, outside everything
  the component drew. `ss-toaster` was scoped, and every toast the playground
  created landed in the page flow instead of the fixed corner — while every
  e2e passed, because they wrote the toasts into the initial markup. It is
  shadow now, which slots a child the moment it is added. Test any slotting
  component with a child added after load. Stencil's
  `extras.experimentalSlotFixes` is meant to patch this for scoped components
  library-wide; not enabled — see `docs/status.md`.
- **Measure-then-position stays out of the render cycle.** Writing coordinates to
  the element directly avoids a re-render per scroll frame; ask for a render only
  when something that appears in the markup changes, such as the resolved side.

## Component tokens

- **A component reads only `--ss-<component>-*`.** Every component, with no
  list of exceptions: `npm run lint` fails on any other `--ss-*`, semantic
  colors included. A new component starts by adding its tokens to
  ss-design-system. CSS keywords that are not design
  decisions (`0`, `100%`, `transparent`, `currentColor`) are written literally.
  Write rules with `t($component, name)` from `src/global/styles/_control.scss`.
- **A token name must not read as another component's.** `ss-footer` had
  `footer.group-min-width`, which is `--ss-footer-group-min-width`: to the
  token lint that is `ss-footer-group`'s, and to the design system's contract
  test too. Pick a name that cannot be split at a component boundary
  (`footer.column-min-width`).
- **A `@starting-style` rule needs one class more than the rule it starts.**
  Stencil scopes a scoped component's rules by adding a class, but leaves the
  ones inside `@starting-style` alone, so the component's own rule wins and
  the entrance starts from the end value: `ss-modal`'s backdrop never faded in.
  Repeat the class (`.a.a`) or add the parent (`.ss-modal > .a`). Put the
  starting style last.
- **Motion comes from the component's `enter-*` tokens** (duration, curve,
  starting scale), which read `motion.*`, so a visual style brings its own
  movement. `enter-scale` in `_control.scss` grows an overlay in and back out
  on `[hidden]` (`display` waits through `allow-discrete`); with reduced motion
  only the fade remains. Tests zero every duration (`NO_TRANSITIONS` in
  `src/test/utils.ts`, read from the token copy); `motion.e2e.ts` stretches
  them to 2s to watch an entrance run.
- **A visual style never needs a prop or a class.** `data-style` changes
  system roles, and a component follows through its own tokens. A component
  that draws a surface reads `<c>-backdrop-filter` through `backdrop-layer`
  (never on the surface itself: a filter makes it the containing block of its
  fixed descendants), and a control reads `<c>-shadow` at rest.
- **Migrating a component**: snapshot its computed styles first (see
  `src/test/style-snapshot.ts`); add its tokens to ss-design-system, each
  pointing at a system role or semantic color with the value the stylesheet
  reads today, and its variables to that repo's
  `test/fixtures/library-contract.json`; then rewrite the stylesheet until the
  snapshot passes untouched. Build the design-system branch (`npm run build`
  there), run `npm run tokens:sync` here (it copies
  `../ss-design-system/dist/css`), and set the version it will be released
  as in `test/tokens.config.json`.
- **A style snapshot records nothing the installed font decides.** CI has no
  Sora, so text sets in a fallback font: `height`, the `width` of anything
  wrapping text, and a grid track sized to its content (`grid-template-columns`
  on `ss-field`), and the `auto` vertical margins that centre `ss-modal`'s
  dialog (as tall as its content) each came out a few pixels apart and failed
  only in CI.
  Padding, font size and the declared tokens already pin a component; record
  `width` only for parts the stylesheet sizes (`sized` in `computedParts`).
- **A native control with no `color` keeps the browser's, which is per
  platform.** `<input type="range">` with no `color` drew Chrome's built-in
  `#9d968e` on Linux and black on macOS, and its border and outline followed
  as `currentColor`: the slider snapshot, written on Linux, failed only on a
  Mac (#101). Give every native control the stylesheet renders a `color` (a
  token, or `inherit` from a root that reads one).
- **A snapshot records only what one run decides.** Several open modals on one
  page each pull focus into themselves, so which one holds it — and draws the
  browser's focus outline — changes from run to run; `wave-5.styles.e2e.ts`
  leaves `outline-*` out of the modal's parts. Hover and focus a named element
  (`target`), not a whole host: the centre of a nav or a tab list lands on
  whichever item the installed font puts there.
- **A test that injects its own tokens must name the component's.** The input
  group's seam test set `--ss-radius-base`; the migrated input reads
  `--ss-input-size-md-radius`, and the corner silently went to 0.

## Tests and tooling

- **e2e runs on puppeteer's pinned chrome-headless-shell, not the machine's
  Chrome.** Stencil's default `browserChannel` is the installed Google Chrome,
  so local and CI ran whatever each had — and Chrome 158 (GitHub's runner image
  of 2026-11-22) writes a computed `flex-end` as `flow-end`, same layout,
  which broke the modal snapshot on every branch. `stencil.config.ts` sets
  `testing.browserExecutablePath` to that binary, which `npm test`'s `pretest`
  installs into `node_modules/.cache/puppeteer` (`.puppeteerrc.cjs`). It has to
  be inside node_modules: CI's test job restores node_modules from a cache and
  never runs `npm ci`, so a binary in `~/.cache/puppeteer` is not there. A new
  Chrome comes with a puppeteer update, and its snapshot changes are reviewed
  then.
- **Pass strings to `page.evaluate`, not functions.** `--coverage` instruments
  every function it sees, including the ones a test sends to the browser,
  where the counter (`cov_…`) does not exist: the test passes alone and fails
  under `npm test` with `ReferenceError: cov_… is not defined`.
- **`npx tsc --noEmit` catches what eslint and the build do not.** A required
  `@Prop` breaks `ss-typography`'s dynamic tag, which resolves against every
  generated custom-element type; a private method named `valueOf` breaks the
  decorators. It runs as part of `npm run lint`.
- **`testing.maxWorkers` in `stencil.config.ts` does nothing.** Stencil reads the
  CLI flag. Confirm with `grep 'jest args'` in the output — it prints the workers
  actually used. The `test` script passes `--max-workers` for this reason.
- **The app-load wait is 30s, hard-coded, per call.** The suite outgrew it, so
  `newTestPage` raises it — to 80s since the suite reached 74 files. Its
  ceiling is jest's per-test timeout, which Stencil sets to 45s from its own
  setup file. That was recorded here as unchangeable, and it is not: Stencil
  puts its setup file first in `setupFilesAfterEnv`, so
  `src/test/jest-setup.ts`, listed in `stencil.config.ts`, runs after it and
  raises the timeout to 90s. Checked both ways with a test that waits 50s: it
  fails at 45s without the file and passes with it.
- **"App did not load" was hidden pages, not slow ones — e2e runs one
  worker.** Every worker opens its pages in the one Chrome Stencil launches,
  and a page opened by one worker can leave another worker's page hidden. A
  hidden page gets no `requestAnimationFrame`, so Stencil never finishes its
  first render, `window.stencilAppLoaded` stays false, and Stencil's own wait
  (which also polls on animation frames) gives up. Instrumented on a failure:
  `visibilityState` hidden, `stencilAppLoaded` false, every element already
  defined, rAF not firing, four pages open. Measured on the full e2e suite: 3
  workers created 9 of 239 pages hidden and failed one test; 1 worker created
  none, failed none, and took 237s against 194s. Raising the load wait only
  hid this (a hidden page can stay hidden past any wait); `bringToFront()` did
  not help, since the next page another worker opens takes the front again.
  `scripts/test-config.test.mjs` keeps the script at one worker.
- **Pass `page.evaluate` a string in shared helpers.** `npm test` runs with
  `--coverage`, which instruments every function in `src/`, including one
  handed to `page.evaluate`; in the page its counters do not exist and it
  throws `ReferenceError: cov_… is not defined`. A test run alone without
  coverage passes, so the break shows only in the full run. `useTokens` sets
  `data-theme` with a string expression for this reason.
- **Tests never touch the network, nor a real brand's values.** `useTokens`
  loads the committed ss-design-system copy in `test/tokens/design-system/`
  (structure; refresh with `npm run tokens:sync`, never by hand), then the
  generic `test/brands/test-base/`, which overrides every brand-level value.
  Expected colors in tests are test-base's. See `test/brands/README.md`.
  The one exception is the brands the design system ships (`brands` in
  `test/tokens.config.json`): synced with the copy into
  `test/tokens/design-system/brands/`, loaded only by the contrast e2e.
- **A component module exports only its class and its own type
  declarations.** `export type { X } from '…'` in a component file passes
  spec, e2e and lint, and fails `npm run build` (Stencil's bundling rule).
- **Every e2e page shares one localStorage.** Test pages are served from one
  origin, so a value one test stores is there in the next, and the order of
  tests decides the result. Clear it from the page (`<script>localStorage.clear()</script>`
  ahead of the markup in `setContent`): before `setContent` the page is
  `about:blank`, where reading `localStorage` throws a SecurityError.
- **`setContent` declares no charset.** Non-ASCII in test markup arrives
  mis-decoded; write it as an HTML entity.
- **Measure the box the reader sees, not the host.** A component's host is a
  wrapper; what is drawn is inside its shadow root. The toast test measured the
  `ss-toast` host — right size, right corner — and passed while the alert
  inside ran 36px past it and off the screen. Assert on the rendered element
  when the claim is about layout.
- **An e2e page is not always the visible tab.** Under the full suite a test's
  page was measured starting hidden and flipping between hidden and visible
  about every half second for the whole test; run alone, it stays visible.
  Anything that honours `document.visibilityState` sees that. `ss-toast` holds
  its clock while the page is hidden, which made its hover and focus tests fail
  most full runs while passing alone. Its e2e pins visibility (`pinVisible`)
  and tests the hidden pause with events it sends itself. The same page also
  lacks window focus (`document.hasFocus()` measured false): `focus()` still
  moves `activeElement`, so tests asserting on that pass, but no `focusin` or
  `focusout` fires, so a component listening for them hears nothing. Call
  `emulateFocus(page)` from `src/test/utils.ts` in any test that depends on
  those events.
- **Jest does not type-check e2e files; the build does.** `E2EPage` has no
  `viewport()` and `E2EElement` no `hasAttribute()` in Stencil's types, though
  both exist at runtime — so a test that uses them passes `npm test` and then
  fails `npm run build`. Read the viewport with `page.evaluate`, test an
  attribute with `getAttribute(...) !== null`, and run `npm run lint` before
  committing.
- **An e2e page has no design tokens.** Every length in the stylesheets is a
  `--ss-*` variable, and the page loads the components but not the tokens, so
  `inset`, `max-width` and `padding` all resolve to nothing. A layout assertion
  made that way passes or fails on a page nobody will see — the modal's
  centring transform was itself invalid without tokens, so the damage it did to
  fixed descendants never showed. Call `useTokens(page)` before measuring.
- **The test browser cannot hover, as media queries see it.**
  chrome-headless-shell matches `(hover: none)` and not `(hover: hover)` or
  `(any-hover: hover)`, and `emulateMediaFeatures` rejects `hover`
  ("Unsupported media feature"). `page.hover()` still sets `:hover`. A rule
  gated on a hover-capable device is never exercised in e2e: test the
  `(hover: none)` branch, and keep the hover-only branch small enough to read.
- **A module with `@Component` exports only the class.** Stencil refuses to
  build a component file with any other value export ("modules using
  @Component() can only have a single export"); types are fine. A helper the
  spec also tests goes in `utils/` (`utils/keys`, `utils/code`).
- **`axNodeByRole` takes the first node with the role.** On a page with several
  buttons that is whichever comes first, not the one under test. Use
  `axNodeNamed` to pick by accessible name.
- **Stencil 4.32 → 4.45.6, and what to check after any Stencil update.**
  4.32's `experimentalSlotFixes` replaced a scoped host's `textContent` setter
  with `insertAdjacentHTML`, so text a page set on a toast became markup — an
  injection; 4.45 builds a text node. `src/test/text-content.e2e.ts` checks
  every scoped host that slots content: rerun it, `late-children.e2e.ts` and
  the snapshots. 4.4x also adopts `globalStyle` (reset.css included) into every
  shadow root, after the component's sheet, where equal-specificity reset rules
  win (muted text turned foreground, inputs took the page font):
  `extras.addGlobalStyleToComponents: false` keeps components styled by their
  own sheets. And its puppeteer launch ignores `browserExecutablePath` when
  puppeteer answers, falling back to an unawaited Promise:
  `stencil.config.ts` sets `PUPPETEER_EXECUTABLE_PATH` to the pinned browser.
