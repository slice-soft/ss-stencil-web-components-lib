import { readFileSync } from 'fs';
import { join } from 'path';
import { newE2EPage } from '@stencil/core/testing';
import type { E2EPage, SpecPage } from '@stencil/core/testing';
import { brandOverrides, designSystemBrandCss, designSystemCss } from './tokens';
import type { AnyBrand } from './tokens';

export function getRoot(page: SpecPage): HTMLElement {
  expect(page.root).toBeDefined();
  return page.root!;
}

export function getElement<T extends Element>(root: Element | ShadowRoot, selector: string): T {
  const element = root.querySelector<T>(selector);
  expect(element).not.toBeNull();
  return element!;
}

export function getShadowRoot(element: Element): ShadowRoot {
  expect(element.shadowRoot).not.toBeNull();
  return element.shadowRoot!;
}

/**
 * Reads a node from the browser's accessibility tree by role.
 *
 * `waitForChanges()` drains Stencil's render queue, but the accessibility tree
 * is recomputed by the browser on its own schedule, so a snapshot taken right
 * after a render can still describe the previous state — rarely on an idle
 * machine, and often enough to flake when the suite saturates the CPU. This
 * re-reads the tree until the node settles.
 *
 * The pause runs here rather than in the page: `requestAnimationFrame` does not
 * fire dependably in the headless shell this project tests against, so waiting
 * on a frame inside the browser hangs instead of yielding.
 *
 * `settled` decides what "ready" means for the assertion at hand; it defaults
 * to the node simply having an accessible name.
 */
export async function axNodeByRole(page: E2EPage, role: string, settled: (node: AxNode) => boolean = node => !!node.name): Promise<AxNode> {
  return (await findAxNode(page, candidate => candidate.role === role, settled)) ?? { name: null, description: null };
}

/**
 * The node with a given role and accessible name, for a page holding several
 * of the same role — a trigger among other buttons, one tab of many.
 * {@link axNodeByRole} takes the first node of the role, which on such a page
 * is whichever happens to come first. Returns `null` when no node matches.
 */
export async function axNodeNamed(page: E2EPage, role: string, name: string, settled: (node: AxNode) => boolean = () => true): Promise<AxNode | null> {
  return findAxNode(page, candidate => candidate.role === role && candidate.name === name, settled);
}

/** Re-reads the accessibility tree until a matching node settles. See {@link axNodeByRole}. */
async function findAxNode(page: E2EPage, match: (candidate: AxSnapshotNode) => boolean, settled: (node: AxNode) => boolean): Promise<AxNode | null> {
  let node: AxNode | null = null;

  for (let attempt = 0; attempt < 10; attempt++) {
    await page.waitForChanges();
    if (attempt > 0) await new Promise(resolve => setTimeout(resolve, 25));

    const snapshot = await (page as unknown as AccessibilityPage).accessibility.snapshot({ interestingOnly: false });
    const flat: AxSnapshotNode[] = [];
    const walk = (candidate: AxSnapshotNode) => {
      flat.push(candidate);
      (candidate.children ?? []).forEach(walk);
    };
    if (snapshot) walk(snapshot);

    const found = flat.find(match);
    if (found) {
      node = {
        name: found.name ?? null,
        description: found.description ?? null,
        expanded: found.expanded,
        haspopup: found.haspopup,
        selected: found.selected,
        value: found.value,
        valuemin: found.valuemin,
        valuemax: found.valuemax,
        valuetext: found.valuetext,
        modal: found.modal,
        level: found.level,
        disabled: found.disabled,
        pressed: found.pressed,
      };
      if (settled(node)) return node;
    }
  }

  return node;
}

export interface AxNode {
  name: string | null;
  description: string | null;
  /** Present only on nodes that expand something: a disclosure, a menu button. */
  expanded?: boolean;
  /** What a trigger announces it opens. */
  haspopup?: string;
  /** Present on selectable nodes, such as tabs. */
  selected?: boolean;
  /** A range's current value (a progressbar's `aria-valuenow`); absent when indeterminate. */
  value?: string | number;
  valuemin?: number;
  valuemax?: number;
  valuetext?: string;
  /** Present on dialogs that take over the page. */
  modal?: boolean;
  /** A heading's level. */
  level?: number;
  /** Present on nodes that are disabled, through `disabled` or `aria-disabled`. */
  disabled?: boolean;
  /** A toggle button's state, from `aria-pressed`. */
  pressed?: boolean | 'mixed';
}

/** The slice of a Puppeteer accessibility snapshot this helper reads. */
interface AxSnapshotNode {
  role?: string;
  name?: string;
  description?: string;
  expanded?: boolean;
  haspopup?: string;
  selected?: boolean;
  value?: string | number;
  valuemin?: number;
  valuemax?: number;
  valuetext?: string;
  modal?: boolean;
  level?: number;
  disabled?: boolean;
  pressed?: boolean | 'mixed';
  children?: AxSnapshotNode[];
}

/** Puppeteer's accessibility API, which Stencil's E2EPage type does not expose. */
interface AccessibilityPage {
  accessibility: { snapshot(options?: { interestingOnly?: boolean }): Promise<AxSnapshotNode | null> };
}

/**
 * An e2e page whose `setContent` waits longer for the app to load.
 *
 * Stencil hard-codes a 30 second app-load timeout. That is generous for one
 * page and tight for a suite that starts a browser per worker: when several
 * launch at once, a browser can still be getting to the first paint when the
 * clock runs out, and the run fails with "App did not load" on `setContent`
 * rather than on anything the component did. The work still completes — the
 * same file passes on its own — so the timeout is the wrong length, not the
 * verdict. Raising it lets a loaded machine finish instead of giving up, and a
 * genuinely broken page still fails, just later.
 *
 * The ceiling is jest's own per-test timeout. Stencil sets it to 45s — its
 * default e2e wait times 1.5 — and this comment used to say that could not be
 * changed. It can: `src/test/jest-setup.ts` runs after Stencil's setup file and
 * raises it to 90s. The wait stays under that, so a page that never loads
 * still fails with "App did not load" rather than jest's generic timeout.
 *
 * This is the smaller half of the fix. The larger half is `--max-workers` in
 * the test script: one browser per core leaves each too little to start in
 * time. Neither alone is enough — capping workers still flaked about one run in
 * three on the default wait, and this headroom alone left three failures a run
 * — and together they were clean at 56 files. At 74 they were not: most full
 * runs lost the first page of some file to a 40s wait, so the wait is now 80s.
 */
export async function newTestPage(...args: Parameters<typeof newE2EPage>): Promise<E2EPage> {
  const page = await newE2EPage(...args);
  const setContent = page.setContent.bind(page);

  page.setContent = (html: string, options?: Parameters<E2EPage['setContent']>[1]) => setContent(html, { timeout: APP_LOAD_TIMEOUT, ...options });

  return page;
}

const APP_LOAD_TIMEOUT = 80_000;

/**
 * Loads the design tokens (ss-design-system at the pinned version, see
 * ./tokens.ts) into an e2e page.
 *
 * Every length in the component stylesheets is a `--ss-*` variable, and an e2e
 * page loads the components but not the tokens, so without this each one
 * resolves to nothing and `inset`, `max-width` and `padding` fall back to their
 * initial values. A layout assertion made that way tests a page nobody will
 * ever see, and misses bugs that only exist with real values — the modal's
 * centring transform was itself invalid without tokens, so the harm it did to
 * fixed descendants could not show up.
 */
export async function useTokens(page: E2EPage, theme: 'light' | 'dark' = 'light', brand: AnyBrand = 'test-base'): Promise<void> {
  // A design-system brand is the design system's whole build for that brand,
  // in place of test-base: see DESIGN_SYSTEM_BRANDS.
  const brandCss =
    typeof brand === 'object'
      ? [designSystemBrandCss(brand.designSystem, '_variables.css'), designSystemBrandCss(brand.designSystem, '_dark.css')]
      : [brandOverrides(brand, '_variables.css'), brandOverrides(brand, '_dark.css')];
  const css = [
    await designSystemCss('_variables.css'),
    await designSystemCss('_dark.css'),
    ...brandCss,
    // Inert until an element sets data-style: see useStyle.
    await designSystemCss('_styles.css'),
    NO_TRANSITIONS,
  ];
  await page.addStyleTag({ content: css.join('\n') });
  // Dark only applies from <html>: component tokens resolve on :root. A string,
  // not a function: --coverage instruments functions passed to evaluate, and
  // the counters it adds do not exist in the page.
  await page.evaluate(`document.documentElement.setAttribute('data-theme', '${theme}')`);
  await page.waitForChanges();
}

/**
 * Loading tokens into a page that has already rendered changes every length at
 * once, and a component with a transition on padding animates to its new value
 * — so the first measurement catches a control mid-animation: `ss-button` was
 * measured at 35px on its way to 42. Zeroing the durations makes every change
 * immediate. It is done through the tokens because custom properties inherit
 * into shadow roots, where a `transition: none` rule in the document would
 * never reach.
 */
/**
 * Makes the page behave as though its window had focus.
 *
 * Under the full suite a test's page is often not the active tab, and a page
 * without window focus still moves `document.activeElement` on `focus()` but
 * fires no `focusin` or `focusout` — so a component listening for them never
 * hears focus arrive or leave. The page was measured with `document.hasFocus()`
 * false, and `ss-toast`'s focus test failed with its pause never engaging,
 * while passing alone. Focus emulation is Chrome's own switch for this, set
 * through the DevTools protocol. Call it after `setContent`.
 */
export async function emulateFocus(page: E2EPage): Promise<void> {
  const session = await (page as unknown as { createCDPSession(): Promise<{ send(method: string, params?: object): Promise<unknown> }> }).createCDPSession();
  await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
}

/**
 * Every transition duration of the design system, zeroed — read from the token
 * copy, so a duration added there (an overlay's entrance) is zeroed too. Spin
 * stays: it is a looping animation, not a transition, and the spinner's
 * snapshot records it.
 */
const NO_TRANSITIONS = `:root { ${[
  ...new Set(readFileSync(join(process.cwd(), 'test/tokens/design-system/_variables.css'), 'utf8').match(/--ss-transitions-durations-[\w-]+(?=:)/g) ?? []),
]
  .filter(name => name !== '--ss-transitions-durations-spin')
  .map(name => `${name}: 0s;`)
  .join(' ')} }`;

/**
 * Inserts markup into an already rendered component the way a framework adds a
 * child after mount: parsed in the page and inserted with DOM calls, after the
 * component finished loading. `where` is the end, the start, or before a
 * selector inside `parent`. Text without tags becomes a text node.
 *
 * Strings, not functions, go to `evaluate`: see {@link useTokens}.
 */
export async function addLate(page: E2EPage, parent: string, html: string, where: 'end' | 'start' | { before: string } = 'end'): Promise<void> {
  const args = JSON.stringify({ parent, html, where });
  await page.evaluate(`(async () => {
    const { parent, html, where } = ${args};
    const el = document.querySelector(parent);
    if (el.componentOnReady) await el.componentOnReady();
    const template = document.createElement('template');
    template.innerHTML = html;
    const nodes = Array.from(template.content.childNodes);
    const reference = where === 'end' ? null : where === 'start' ? el.firstChild : el.querySelector(where.before);
    for (const node of nodes) el.insertBefore(node, reference);
  })()`);
  await page.waitForChanges();
}

/**
 * Whether two slotted nodes ended up in the same place: the same assigned slot
 * under shadow DOM, the same parent under a scoped component (which relocates
 * slotted nodes into its own markup).
 */
export async function sameSlot(page: E2EPage, early: string, late: string): Promise<boolean> {
  const args = JSON.stringify({ early, late });
  return page.evaluate(`(() => {
    const { early, late } = ${args};
    const x = document.querySelector(early);
    const y = document.querySelector(late);
    if (!x || !y) return false;
    if (x.assignedSlot || y.assignedSlot) return x.assignedSlot === y.assignedSlot;
    return x.parentElement === y.parentElement;
  })()`) as Promise<boolean>;
}
