import { newSpecPage } from '@stencil/core/testing';
import { SsFooterGroup } from '../ss-footer-group';
import { getRoot, getShadowRoot } from '../../../../test/utils';

describe('ss-footer-group', () => {
  it('is a group named by its label', async () => {
    const page = await newSpecPage({ components: [SsFooterGroup], html: `<ss-footer-group label="Product"></ss-footer-group>` });
    const shadow = getShadowRoot(getRoot(page));
    const group = shadow.querySelector('[role="group"]');
    expect(group.getAttribute('aria-labelledby')).toBe('label');
    expect(shadow.querySelector('#label').textContent).toBe('Product');
  });

  it('draws no label and names nothing without one', async () => {
    const page = await newSpecPage({ components: [SsFooterGroup], html: `<ss-footer-group></ss-footer-group>` });
    const shadow = getShadowRoot(getRoot(page));
    expect(shadow.querySelector('#label')).toBeNull();
    expect(shadow.querySelector('[role="group"]').hasAttribute('aria-labelledby')).toBe(false);
  });

  it('gives its links the muted color and small size unless they chose their own', async () => {
    const page = await newSpecPage({
      components: [SsFooterGroup],
      html: `<ss-footer-group label="Product"><ss-link href="/a">A</ss-link><ss-link href="/b" color="primary" size="md">B</ss-link></ss-footer-group>`,
    });
    const [a, b] = Array.from(page.body.querySelectorAll('ss-link'));
    expect([a.getAttribute('color'), a.getAttribute('size')]).toEqual(['muted', 'sm']);
    expect([b.getAttribute('color'), b.getAttribute('size')]).toEqual(['primary', 'md']);
  });
});
