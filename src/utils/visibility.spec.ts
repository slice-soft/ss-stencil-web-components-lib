import { observeVisibility, observedCount } from './visibility';

interface FakeObserver {
  callback: IntersectionObserverCallback;
  observed: Set<Element>;
  disconnected: boolean;
}

describe('utils/visibility', () => {
  const scope = globalThis as unknown as { IntersectionObserver?: unknown };
  const original = scope.IntersectionObserver;
  let instances: FakeObserver[];

  beforeEach(() => {
    instances = [];
    scope.IntersectionObserver = class implements FakeObserver {
      observed = new Set<Element>();
      disconnected = false;
      constructor(public callback: IntersectionObserverCallback) {
        instances.push(this);
      }
      observe(el: Element) {
        this.observed.add(el);
      }
      unobserve(el: Element) {
        this.observed.delete(el);
      }
      disconnect() {
        this.disconnected = true;
      }
    };
  });

  afterEach(() => {
    scope.IntersectionObserver = original;
  });

  it('shares one observer between elements with the same threshold', () => {
    const a = document.createElement('div');
    const b = document.createElement('div');
    const stopA = observeVisibility(a, () => undefined, 0.2);
    const stopB = observeVisibility(b, () => undefined, 0.2);
    expect(instances).toHaveLength(1);
    expect(observedCount(0.2)).toBe(2);
    stopA();
    stopB();
    expect(instances[0].disconnected).toBe(true);
    expect(observedCount(0.2)).toBe(0);
  });

  it('calls back for the element that changed', () => {
    const a = document.createElement('div');
    const seen: boolean[] = [];
    const stop = observeVisibility(a, visible => seen.push(visible), 0.3);
    const entry = { target: a, isIntersecting: true } as unknown as IntersectionObserverEntry;
    instances[0].callback([entry], {} as IntersectionObserver);
    expect(seen).toEqual([true]);
    stop();
  });

  it('counts an element as visible without IntersectionObserver', () => {
    scope.IntersectionObserver = undefined;
    const seen: boolean[] = [];
    observeVisibility(document.createElement('div'), visible => seen.push(visible));
    expect(seen).toEqual([true]);
  });
});
