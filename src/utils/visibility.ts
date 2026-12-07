/**
 * One IntersectionObserver per threshold, shared by every element that asks:
 * a page with forty revealed sections keeps one observer, not forty.
 */
type Callback = (visible: boolean) => void;

const observers = new Map<number, { observer: IntersectionObserver; callbacks: Map<Element, Callback> }>();

/**
 * Calls back with whether `element` is in view, every time that changes, and
 * returns the function that stops watching it. Without IntersectionObserver
 * (an old engine, a test DOM) the element counts as visible at once.
 */
export function observeVisibility(element: Element, callback: Callback, threshold = 0): () => void {
  if (typeof IntersectionObserver !== 'function') {
    callback(true);
    return () => undefined;
  }

  let entry = observers.get(threshold);
  if (!entry) {
    const callbacks = new Map<Element, Callback>();
    const observer = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => callbacks.get(target)?.(isIntersecting)), { threshold });
    entry = { observer, callbacks };
    observers.set(threshold, entry);
  }

  const { observer, callbacks } = entry;
  callbacks.set(element, callback);
  observer.observe(element);

  return () => {
    if (callbacks.get(element) !== callback) return;
    callbacks.delete(element);
    observer.unobserve(element);
    if (callbacks.size === 0) {
      observer.disconnect();
      observers.delete(threshold);
    }
  };
}

/** How many elements an observer for this threshold is watching; for tests. */
export function observedCount(threshold = 0): number {
  return observers.get(threshold)?.callbacks.size ?? 0;
}
