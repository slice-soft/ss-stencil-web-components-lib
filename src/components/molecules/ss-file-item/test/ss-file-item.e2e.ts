import type { E2EPage } from '@stencil/core/testing';
import { axNodeByRole, axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

async function setup(html: string): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${html}`);
  await useTokens(page);
  return page;
}

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const part = (selector: string) => `document.querySelector('ss-file-item').shadowRoot.querySelector('${selector}')`;
const text = (page: E2EPage, selector: string) => js<string | null>(page, `(() => { const el = ${part(selector)}; return el ? el.textContent.trim() : null; })()`);

describe('ss-file-item', () => {
  it('shows the name and the formatted size', async () => {
    const page = await setup(`<div lang="en"><ss-file-item name="report.pdf" size="1200000"></ss-file-item></div>`);
    expect(await text(page, '.ss-file-item__name')).toBe('report.pdf');
    expect(await text(page, '.ss-file-item__size')).toBe('1.2 MB');
  });

  it('formats the size in the language of the page', async () => {
    const page = await setup(`<div lang="es"><ss-file-item name="a" size="1200000"></ss-file-item></div>`);
    expect(await text(page, '.ss-file-item__size')).toContain('1,2');
  });

  it('a bad size shows no size', async () => {
    const page = await setup(`<ss-file-item name="a" size="-1"></ss-file-item>`);
    expect(await text(page, '.ss-file-item__size')).toBeNull();
  });

  it('uploading shows a progress bar named by the file', async () => {
    const page = await setup(`<ss-file-item name="report.pdf" status="uploading" progress="40"></ss-file-item>`);
    const node = await axNodeNamed(page, 'progressbar', 'report.pdf');
    expect(node?.value).toBe(40);
  });

  it('uploading without progress is indeterminate', async () => {
    const page = await setup(`<ss-file-item name="report.pdf" status="uploading"></ss-file-item>`);
    const node = await axNodeByRole(page, 'progressbar');
    expect(node.value).toBeUndefined();
  });

  it('no progress bar unless uploading', async () => {
    const page = await setup(`<ss-file-item name="report.pdf" status="done" progress="100"></ss-file-item>`);
    expect(await js(page, `!!${part('ss-progress')}`)).toBe(false);
  });

  it('the remove button is named with the file and only reports', async () => {
    const page = await setup(`<ss-file-item name="report.pdf" removable></ss-file-item>`);
    await js(page, `window.removed = 0; document.querySelector('ss-file-item').addEventListener('ssRemove', () => window.removed++)`);
    expect(await axNodeNamed(page, 'button', 'Remove report.pdf')).not.toBeNull();
    await (await page.find('ss-file-item >>> ss-button >>> button')).click();
    await page.waitForChanges();
    expect(await js(page, `window.removed`)).toBe(1);
    expect(await js(page, `!!document.querySelector('ss-file-item')`)).toBe(true);
  });

  it('no remove button unless removable', async () => {
    const page = await setup(`<ss-file-item name="report.pdf"></ss-file-item>`);
    expect(await js(page, `!!${part('ss-button')}`)).toBe(false);
  });

  it('an error shows the message in the error color and announces it', async () => {
    const page = await setup(`<ss-file-item name="report.pdf" status="uploading"></ss-file-item><span id="ref" style="color: var(--ss-file-item-error-color)"></span>`);
    expect(await text(page, '.ss-file-item__live')).toBe('');
    await js(page, `Object.assign(document.querySelector('ss-file-item'), { status: 'error', message: 'Too large' })`);
    await page.waitForChanges();
    expect(await text(page, '.ss-file-item__live')).toBe('Failed: report.pdf. Too large');
    expect(await js(page, `${part('.ss-file-item__live')}.getAttribute('aria-live')`)).toBe('polite');
    expect(await js(page, `getComputedStyle(${part('.ss-file-item__message')}).color`)).toBe(await js(page, `getComputedStyle(document.querySelector('#ref')).color`));
  });

  it('done is announced and said in words, not only color', async () => {
    const page = await setup(`<ss-file-item name="report.pdf" status="uploading"></ss-file-item>`);
    await js(page, `document.querySelector('ss-file-item').status = 'done'`);
    await page.waitForChanges();
    expect(await text(page, '.ss-file-item__live')).toBe('Uploaded: report.pdf');
    expect(await text(page, '.ss-file-item__status')).toBe('Uploaded');
  });

  it('the first render announces nothing', async () => {
    const page = await setup(`<ss-file-item name="report.pdf" status="error" message="Too large"></ss-file-item>`);
    expect(await text(page, '.ss-file-item__live')).toBe('');
    expect(await text(page, '.ss-file-item__message')).toBe('Too large');
  });

  it('a queued file says so to assistive technology', async () => {
    const page = await setup(`<ss-file-item name="report.pdf"></ss-file-item>`);
    const host = await page.$('ss-file-item');
    const tree = await (page as unknown as { accessibility: { snapshot(o: object): Promise<{ name?: string; children?: unknown[] }> } }).accessibility.snapshot({
      root: host,
      interestingOnly: false,
    });
    const names: string[] = [];
    const walk = (node: { name?: string; children?: unknown[] }) => {
      if (node.name) names.push(node.name);
      (node.children as (typeof node)[] | undefined)?.forEach(walk);
    };
    walk(tree);
    expect(names).toContain('Queued');
  });
});

describe('ss-file-item preview', () => {
  // A 2×1 red PNG: wider than tall, so fitting it shows the background around it.
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR42mP8z8DwnwEIGAAZBgICnN3hcQAAAABJRU5ErkJggg==';
  const loaded = (page: E2EPage) => js<boolean>(page, `(() => { const img = ${part('.ss-file-item__preview')}; return !!img && img.complete && img.naturalWidth > 0; })()`);

  it('shows a picture in place of the icon, hidden from the accessibility tree', async () => {
    const page = await setup(`<ss-file-item name="photo.png" preview="${PNG}"></ss-file-item>`);
    await page.waitForChanges();
    await page.waitForFunction(`(() => { const img = ${part('.ss-file-item__preview')}; return img && img.complete; })()`);
    expect(await loaded(page)).toBe(true);
    expect(await js(page, `${part('.ss-file-item__preview')}.getAttribute('alt')`)).toBe('');
    expect(await js(page, `!!${part('.ss-file-item__file')}`)).toBe(false);
    const size = await js<number[]>(page, `(() => { const r = ${part('.ss-file-item__preview')}.getBoundingClientRect(); return [r.width, r.height]; })()`);
    expect(size[0]).toBe(size[1]);
    expect(size[0]).toBeGreaterThan(24);
    expect((await axNodeByRole(page, 'img', () => true)).name).toBeNull();
  });

  it('falls back to the file icon when the picture cannot load', async () => {
    const page = await setup(`<ss-file-item name="photo.png" preview="data:image/png;base64,broken"></ss-file-item>`);
    await page.waitForFunction(`!!${part('.ss-file-item__file')}`);
    expect(await js(page, `!!${part('.ss-file-item__preview')}`)).toBe(false);
  });

  it('tries again when the preview changes after a failure', async () => {
    const page = await setup(`<ss-file-item name="photo.png" preview="data:image/png;base64,broken"></ss-file-item>`);
    await page.waitForFunction(`!!${part('.ss-file-item__file')}`);
    await page.evaluate(`document.querySelector('ss-file-item').preview = '${PNG}'`);
    await page.waitForChanges();
    await page.waitForFunction(`(() => { const img = ${part('.ss-file-item__preview')}; return img && img.complete; })()`);
    expect(await loaded(page)).toBe(true);
  });
});
