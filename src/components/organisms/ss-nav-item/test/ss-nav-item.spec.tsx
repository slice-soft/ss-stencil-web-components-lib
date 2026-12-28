import { h } from '@stencil/core';
import { newSpecPage } from '@stencil/core/testing';
import { getElement, getRoot } from '../../../../test/utils';
import { SsNavItem } from '../ss-nav-item';

async function link(props: { href?: string; target?: string; rel?: string; disabled?: boolean }) {
  const page = await newSpecPage({ components: [SsNavItem], template: () => <ss-nav-item label="Docs" {...props}></ss-nav-item> });
  return getElement<HTMLAnchorElement>(getRoot(page), 'a');
}

const attributes = (a: HTMLAnchorElement) => [a.getAttribute('target'), a.getAttribute('rel')];

describe('ss-nav-item target and rel', () => {
  it('adds neither to a plain link', async () => {
    expect(attributes(await link({ href: '/docs' }))).toEqual([null, null]);
  });

  it('defaults rel when the link opens in a new tab', async () => {
    expect(attributes(await link({ href: '/docs', target: '_blank' }))).toEqual(['_blank', 'noopener noreferrer']);
  });

  it('keeps a rel that was given', async () => {
    expect(attributes(await link({ href: '/docs', target: '_blank', rel: 'me' }))).toEqual(['_blank', 'me']);
    expect(attributes(await link({ href: '/docs', rel: 'external' }))).toEqual([null, 'external']);
  });

  it('adds neither without a link to follow', async () => {
    expect(attributes(await link({ target: '_blank', rel: 'me' }))).toEqual([null, null]);
    expect(attributes(await link({ href: '/docs', target: '_blank', disabled: true }))).toEqual([null, null]);
  });
});
