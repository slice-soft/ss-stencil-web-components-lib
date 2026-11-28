/**
 * Calls `onChange` when the caller's children of a scoped component change —
 * what a framework does when it renders a child after the component mounted,
 * or removes one. Several changes in one task call back once.
 *
 * Scoped components need it: Stencil relocates slotted nodes into the
 * component's markup when it renders, and a node that arrives after that stays
 * where it was put (outside the label, outside the styled tag) until the
 * component renders again. Calling `forceUpdate(this.el)` from `onChange` is
 * that render; parents that register their children on `componentDidUpdate`
 * re-register them in the same pass.
 *
 * Where the caller's nodes live: directly under the host until relocated, then
 * inside the element that holds the slot, which Stencil marks with the class
 * `sc-<tag>-s`. Only changes there count, so the component's own rendering —
 * which changes its other elements, and inserts `slot-fb` fallback wrappers
 * and comment markers — does not call back. A relocation removes the node from
 * the host and adds it to the slot holder, which calls back once more, finds
 * nothing left to move, and settles.
 *
 * Returns a function that stops watching.
 */
export function observeChildren(host: HTMLElement, onChange: () => void): () => void {
  if (typeof MutationObserver === 'undefined') return () => {};

  const slotHolder = `sc-${host.tagName.toLowerCase()}-s`;
  const counts = (record: MutationRecord) => {
    const target = record.target as Element;
    if (target !== host && !target.classList?.contains(slotHolder)) return false;
    return [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)].some(node => node.nodeType !== Node.COMMENT_NODE && node.nodeName !== 'SLOT-FB');
  };

  let scheduled = false;
  let stopped = false;
  const observer = new MutationObserver(records => {
    if (scheduled || !records.some(counts)) return;
    scheduled = true;
    // Named so a test can count the re-renders it schedules.
    queueMicrotask(function settleChildren() {
      scheduled = false;
      if (!stopped) onChange();
    });
  });
  observer.observe(host, { childList: true, subtree: true });

  return () => {
    stopped = true;
    observer.disconnect();
  };
}
