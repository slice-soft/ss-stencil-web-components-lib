import type { E2EPage } from '@stencil/core/testing';
import { axNodeByRole, axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

const FOOTER = `
  <ss-footer>
    <div slot="brand"><a href="/">SliceSoft</a><p>Software that fits.</p></div>
    <ss-footer-group label="Product"><ss-link href="/a">Docs</ss-link><ss-link href="/b">Pricing</ss-link></ss-footer-group>
    <ss-footer-group label="Company"><ss-link href="/c">About</ss-link></ss-footer-group>
    <ss-footer-group label="Legal"><ss-link href="/d">Privacy</ss-link></ss-footer-group>
    <small slot="bottom">&copy; 2026 SliceSoft</small>
  </ss-footer>`;

async function setup(width: number, content = FOOTER): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setViewport({ width, height: 900 });
  await page.setContent(content);
  await useTokens(page);
  await page.waitForChanges();
  return page;
}

const columns = (page: E2EPage) =>
  page.evaluate(`(() => {
    const lefts = [...document.querySelectorAll('ss-footer-group')].map(g => Math.round(g.getBoundingClientRect().left));
    return new Set(lefts).size;
  })()`) as Promise<number>;

describe('ss-footer', () => {
  it('is the page contentinfo landmark', async () => {
    const page = await setup(1280);
    expect(await axNodeByRole(page, 'contentinfo', () => true)).not.toBeNull();
  });

  it('names each column by its label', async () => {
    const page = await setup(1280);
    expect(await axNodeNamed(page, 'group', 'Product')).not.toBeNull();
    expect(await axNodeNamed(page, 'link', 'Pricing')).not.toBeNull();
  });

  it('lays the columns side by side on a wide screen and stacks them on a phone', async () => {
    expect(await columns(await setup(1280))).toBe(3);
    expect(await columns(await setup(360))).toBe(1);
  });

  it('draws the links in the muted text color', async () => {
    const page = await setup(1280);
    const [link, muted] = (await page.evaluate(`(() => {
      const link = getComputedStyle(document.querySelector('ss-link').shadowRoot.querySelector('a')).color;
      const probe = document.createElement('span');
      probe.style.color = 'var(--ss-color-muted-foreground)';
      document.body.append(probe);
      return [link, getComputedStyle(probe).color];
    })()`)) as string[];
    expect(link).toBe(muted);
  });

  it('keeps every part within the screen on a phone', async () => {
    const page = await setup(320);
    const overflow = await page.evaluate(`document.documentElement.scrollWidth > document.documentElement.clientWidth`);
    expect(overflow).toBe(false);
  });

  describe('width', () => {
    // The inner box against its host, and the token it should stop at.
    const measure = (page: E2EPage) =>
      page.evaluate(`(() => {
        const host = document.querySelector('ss-footer');
        const inner = host.shadowRoot.querySelector('.ss-footer__inner');
        const probe = document.createElement('div');
        probe.style.width = 'var(--ss-footer-max-width)';
        probe.style.paddingLeft = 'var(--ss-footer-padding-x)';
        document.body.append(probe);
        const token = getComputedStyle(probe);
        const result = {
          host: Math.round(host.getBoundingClientRect().width),
          inner: Math.round(inner.getBoundingClientRect().width),
          padding: getComputedStyle(inner).paddingLeft,
          maxWidth: Math.round(parseFloat(token.width)),
          paddingToken: token.paddingLeft,
        };
        probe.remove();
        return result;
      })()`) as Promise<{ host: number; inner: number; padding: string; maxWidth: number; paddingToken: string }>;

    it('centers the content at the container max width by default', async () => {
      const page = await setup(2400);
      const box = await measure(page);
      expect(box.maxWidth).toBeLessThan(box.host);
      expect(box.inner).toBe(box.maxWidth);
      expect(box.padding).toBe(box.paddingToken);
    });

    it('runs edge to edge with width="full", keeping the side padding', async () => {
      const page = await setup(2400, FOOTER.replace('<ss-footer>', '<ss-footer width="full">'));
      const box = await measure(page);
      expect(box.inner).toBe(box.host);
      expect(box.padding).toBe(box.paddingToken);
    });
  });
});
