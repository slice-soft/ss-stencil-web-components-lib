import { observeChildren } from './children';

// Stencil's mock DOM has no working MutationObserver, so what the observer
// does is tested in a browser: src/test/late-children.e2e.ts. Here, only that
// it is safe where there is none.
describe('observeChildren', () => {
  it('returns a stop function that does nothing harmful without a working observer', () => {
    const host = document.createElement('div');
    const onChange = jest.fn();
    const stop = observeChildren(host, onChange);
    host.appendChild(document.createElement('span'));
    expect(() => stop()).not.toThrow();
    expect(onChange).not.toHaveBeenCalled();
  });
});
