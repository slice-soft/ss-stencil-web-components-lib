/** Elements that can take focus, before the state of each one is considered. */
const FOCUSABLE = ['a[href]', 'area[href]', 'button', 'input', 'select', 'textarea', 'iframe', 'audio[controls]', 'video[controls]', '[contenteditable]', '[tabindex]'].join(',');

/**
 * Collects what the browser would move focus through inside a container, in
 * tab order.
 *
 * The walk descends into shadow roots. Without that, a dialog holding an
 * `ss-button` would look empty: the button that actually takes focus is inside
 * the atom's shadow root, and a light-DOM query never sees it.
 *
 * It also follows a `<slot>` to the nodes assigned to it, where the browser
 * draws them: a shadow component that puts its slot inside a dialog (the
 * header's menu drawer) shows the caller's links there, though in the DOM they
 * are children of its host.
 *
 * A slotted node is visited once, through its slot, and skipped where the walk
 * meets it as a light child of its host: visited there as well, it lands a
 * second time at the end of the list, where a focus trap would wrap on it and
 * skip whatever came after. The walk uses `querySelectorAll` rather than
 * `children`, which Stencil patches on `scoped` hosts to list only their
 * slotted content and so hides what the component renders.
 */
export function getTabbable(container: ParentNode): HTMLElement[] {
  const found: HTMLElement[] = [];

  const visitElement = (element: HTMLElement) => {
    if (element.tagName === 'SLOT') {
      for (const assigned of assignedTo(element as HTMLSlotElement)) {
        visitElement(assigned);
        visit(assigned);
      }
      return;
    }
    if (isTabbable(element)) found.push(element);
    if (element.shadowRoot) visit(element.shadowRoot);
  };

  const visit = (root: ParentNode) => {
    for (const element of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
      if (!reachedThroughSlot(element, root)) visitElement(element);
    }
  };

  // Reached through a slot: a node slotted into a host's shadow root, or the
  // fallback content inside a `<slot>`, which `assignedTo` returns when nothing
  // is assigned. A slotted child of the container itself stays: the
  // container's own shadow root is not walked, so its slots are never met.
  const reachedThroughSlot = (element: HTMLElement, root: ParentNode) => {
    for (let node: HTMLElement | null = element; node && node !== root; node = node.parentElement) {
      if (node !== element && node.tagName === 'SLOT') return true;
      if (node.parentNode !== container && isSlotted(node)) return true;
    }
    return false;
  };

  visit(container);
  return found;
}

/** Whether a light child is drawn by a slot of its host's shadow root. */
function isSlotted(element: HTMLElement): boolean {
  const assigned = (element as { assignedSlot?: HTMLSlotElement | null }).assignedSlot;
  if (assigned !== undefined) return !!assigned;
  const shadowRoot = element.parentElement?.shadowRoot;
  if (!shadowRoot) return false;
  const name = element.getAttribute('slot') ?? '';
  return Array.from(shadowRoot.querySelectorAll('slot')).some((slot: Element) => (slot.getAttribute('name') ?? '') === name);
}

/**
 * The elements a slot draws: those assigned to it or, with none, its fallback
 * content. Where `assignedElements` is missing (mock-doc), the host's light
 * children whose `slot` names this one.
 */
function assignedTo(slot: HTMLSlotElement): HTMLElement[] {
  if (typeof slot.assignedElements === 'function') return slot.assignedElements({ flatten: true }) as HTMLElement[];
  const host = (slot.getRootNode() as ShadowRoot).host;
  const name = slot.getAttribute('name') ?? '';
  const assigned = host ? (Array.from(host.children) as HTMLElement[]).filter(child => (child.getAttribute('slot') ?? '') === name) : [];
  return assigned.length ? assigned : (Array.from(slot.children) as HTMLElement[]);
}

/**
 * Whether `node` is drawn inside `container`, following the flat tree: up
 * through the slot a node is assigned to and out of shadow roots to their
 * hosts. `contains` answers for the DOM tree only, where a node slotted into a
 * dialog is not inside it.
 */
export function composedContains(container: Node, node: Node | null): boolean {
  let current: Node | null = node;
  while (current) {
    if (current === container) return true;
    current = (current as Element).assignedSlot ?? current.parentNode ?? (current as ShadowRoot).host ?? null;
  }
  return false;
}

function isTabbable(element: HTMLElement): boolean {
  if (!element.matches(FOCUSABLE)) return false;
  if (element.hasAttribute('disabled') || element.getAttribute('aria-hidden') === 'true') return false;
  if (Number(element.getAttribute('tabindex')) < 0) return false;

  // An element with no box takes no focus. `checkVisibility` answers that
  // directly. `offsetParent`, the fallback where it is missing (mock-doc), is
  // null for a fixed element, and also for a slotted element whose positioned
  // ancestor is inside a shadow root (a link slotted into a drawer's panel),
  // which is plainly visible.
  if (typeof element.checkVisibility === 'function') return element.checkVisibility();
  const hidden = element.offsetParent === null && getComputedStyle(element).position !== 'fixed';
  return !hidden;
}

/**
 * Keeps Tab inside a container until released.
 *
 * A dialog that lets Tab walk out puts a keyboard user behind a layer they
 * cannot see, still typing into a page they cannot reach — the reason a trap
 * exists at all. Focus is moved to the first element inside, unless something
 * inside already has it.
 *
 * Returns a function that stops the trap and, unless told otherwise, gives
 * focus back to whatever held it before.
 */
export function trapFocus(container: HTMLElement, options: { restore?: boolean } = {}): () => void {
  // The element that really had focus, not the shadow host `activeElement`
  // stops at. Focusing an `ss-button` host moves focus nowhere, so a dialog
  // opened from one used to hand focus back to the page instead of the button.
  const previous = deepestActive();

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return;

    const tabbable = getTabbable(container);
    if (!tabbable.length) {
      // Nothing to land on, so the container itself holds focus rather than
      // letting Tab escape to the page behind.
      event.preventDefault();
      container.focus();
      return;
    }

    const first = tabbable[0];
    const last = tabbable[tabbable.length - 1];
    const active = deepestActive();

    if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    }
  };

  document.addEventListener('keydown', handleKeyDown, true);

  if (!composedContains(container, deepestActive())) {
    const [first] = getTabbable(container);
    (first ?? container).focus();
  }

  return () => {
    document.removeEventListener('keydown', handleKeyDown, true);
    if (options.restore !== false) previous?.focus?.();
  };
}

/**
 * The element that really has focus. `document.activeElement` stops at a shadow
 * host, so the search continues inside it.
 */
export function deepestActive(): HTMLElement | null {
  let active = document.activeElement as HTMLElement | null;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement as HTMLElement;
  return active;
}

/**
 * Moves focus to an element or, when it cannot take focus itself, to the first
 * thing inside it that can.
 *
 * A custom element such as `ss-button` is a host with the real control inside
 * its shadow root, and `focus()` on the host does nothing — which is how focus
 * silently ends up on the page when a menu closes and hands it back to its
 * trigger. The search looks in the element's own shadow root first.
 *
 * Returns whether focus actually landed.
 */
export function focusInto(element: HTMLElement | null | undefined): boolean {
  if (!element) return false;

  const inside = [...(element.shadowRoot ? getTabbable(element.shadowRoot) : []), ...getTabbable(element)];
  const target = element.matches(FOCUSABLE) ? element : inside[0];

  target?.focus();
  return !!target && deepestActive() === target;
}
