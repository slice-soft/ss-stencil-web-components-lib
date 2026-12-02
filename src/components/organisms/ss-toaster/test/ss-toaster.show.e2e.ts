import { E2EPage } from '@stencil/core/testing';
import { emulateFocus, newTestPage, useTokens } from '../../../../test/utils';

async function toaster(html = '<ss-toaster></ss-toaster>') {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${html}`);
  await page.waitForChanges();
  return page;
}

/** Calls show() and keeps the handle on window under `name`. */
const show = (page: E2EPage, name: string, options: object) =>
  page.evaluate(`document.querySelector('ss-toaster').show(${JSON.stringify(options)}).then(h => { window.${name} = h; return h.id; })`);
const closed = (page: E2EPage, name: string) => page.evaluate(`window.${name}.closed`);
const count = (page: E2EPage) => page.evaluate(`document.querySelectorAll('ss-toaster > ss-toast').length`);
const settle = (ms = 600) => new Promise(resolve => setTimeout(resolve, ms));

describe('ss-toaster show()', () => {
  it('shows a toast with its options', async () => {
    const page = await toaster();
    await show(page, 'a', { color: 'success', heading: 'H', message: 'M', duration: 0 });
    await page.waitForChanges();
    expect(await page.evaluate(`(() => { const t = document.querySelector('ss-toaster > ss-toast'); return [t.open, t.color, t.heading, t.textContent]; })()`)).toEqual([
      true,
      'success',
      'H',
      'M',
    ]);
  });

  it('shows markup in the message as text', async () => {
    const page = await toaster();
    await show(page, 'a', { message: '<b>x</b>', duration: 0 });
    await page.waitForChanges();
    expect(
      await page.evaluate(
        `(() => { const t = document.querySelector('ss-toaster > ss-toast'); return [t.querySelector('b') === null, t.innerHTML.includes('&lt;b&gt;x&lt;/b&gt;')]; })()`,
      ),
    ).toEqual([true, true]);
  });

  it('closes on its clock and leaves the DOM', async () => {
    const page = await toaster();
    await show(page, 'a', { message: 'M', duration: 300 });
    expect(await closed(page, 'a')).toBe('timeout');
    await settle();
    expect(await count(page)).toBe(0);
  });

  it('dismiss closes it from code', async () => {
    const page = await toaster();
    await show(page, 'a', { message: 'M', duration: 0 });
    await page.evaluate(`window.a.dismiss()`);
    expect(await closed(page, 'a')).toBe('dismiss');
    await settle();
    expect(await count(page)).toBe(0);
  });

  it('dismiss is idempotent', async () => {
    const page = await toaster();
    await show(page, 'a', { message: 'M', duration: 0 });
    await page.evaluate(`window.a.dismiss(); window.a.dismiss()`);
    expect(await closed(page, 'a')).toBe('dismiss');
    await page.evaluate(`window.a.dismiss()`);
    expect(await closed(page, 'a')).toBe('dismiss');
  });

  it('the action button closes it with action', async () => {
    const page = await toaster();
    await show(page, 'a', { message: 'M', duration: 0, action: 'Undo' });
    await page.waitForChanges();
    expect(await page.evaluate(`(() => { const b = document.querySelector('ss-toaster > ss-toast ss-button'); return [b.slot, b.label]; })()`)).toEqual(['actions', 'Undo']);
    await (await page.find('ss-toaster > ss-toast ss-button >>> button')).click();
    expect(await closed(page, 'a')).toBe('action');
  });

  it('the close button reports dismiss', async () => {
    const page = await toaster();
    await show(page, 'a', { message: 'M', duration: 0 });
    await page.waitForChanges();
    await (await page.find('ss-toaster > ss-toast ss-alert >>> .ss-alert__dismiss')).click();
    expect(await closed(page, 'a')).toBe('dismiss');
  });

  it('max closes the oldest with overflow', async () => {
    const page = await toaster('<ss-toaster max="2"></ss-toaster>');
    for (const name of ['a', 'b', 'c']) await show(page, name, { message: name, duration: 0 });
    expect(await closed(page, 'a')).toBe('overflow');
    await settle();
    expect(await count(page)).toBe(2);
  });

  it('max below 1 means no limit', async () => {
    const page = await toaster('<ss-toaster max="0"></ss-toaster>');
    for (const name of ['a', 'b', 'c', 'd', 'e', 'f']) await show(page, name, { message: name, duration: 0 });
    expect(await count(page)).toBe(6);
  });

  it('leaves toasts written in HTML alone', async () => {
    const page = await toaster('<ss-toaster max="1"><ss-toast open id="html" duration="0">X</ss-toast></ss-toaster>');
    await show(page, 'a', { message: 'a', duration: 0 });
    await show(page, 'b', { message: 'b', duration: 0 });
    await settle();
    expect(await page.evaluate(`document.getElementById('html')?.open ?? null`)).toBe(true);
  });

  it('resolves when the toast is removed from outside', async () => {
    const page = await toaster();
    await show(page, 'a', { message: 'M', duration: 0 });
    await page.evaluate(`document.querySelector('ss-toaster > ss-toast').remove()`);
    expect(await closed(page, 'a')).toBe('dismiss');
  });

  it('works right after the toaster is added', async () => {
    const page = await newTestPage();
    await page.setContent('<meta charset="utf-8">');
    const id = await page.evaluate(
      `(() => { const t = document.createElement('ss-toaster'); document.body.append(t); return t.show({ message: 'M', duration: 0 }).then(h => h.id); })()`,
    );
    expect(typeof id).toBe('string');
  });
});

/** useTokens zeroes durations; stretch them, as motion.e2e does, so an exit is surely still running when read. */
const SLOW =
  ':root { --ss-transitions-durations-brief: 2s; --ss-transitions-durations-moderate: 2s; --ss-transitions-durations-deliberate: 2s; --ss-transitions-durations-leisurely: 2s; --ss-transitions-durations-ambient: 2s; --ss-transitions-durations-medium: 2s; }';

async function slowToaster() {
  const page = await toaster();
  await useTokens(page);
  await page.addStyleTag({ content: SLOW });
  await page.waitForChanges();
  return page;
}

describe('ss-toaster show() exit', () => {
  it('plays the exit before the toast leaves the DOM', async () => {
    const page = await slowToaster();
    await show(page, 'a', { message: 'M', duration: 0 });
    await settle(2300);
    await page.evaluate(`window.a.dismiss()`);
    await settle(300);
    const [connected, opacity] = (await page.evaluate(
      `(() => { const t = document.querySelector('ss-toaster > ss-toast'); return [!!t?.isConnected, t ? Number(getComputedStyle(t).opacity) : -1]; })()`,
    )) as [boolean, number];
    expect(connected).toBe(true);
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
    await settle(2600);
    expect(await count(page)).toBe(0);
  }, 60_000);

  it('leaves the DOM after its action, without a busy spinner on the button', async () => {
    const page = await slowToaster();
    await show(page, 'a', { message: 'M', duration: 0, action: 'Undo' });
    await settle(2300);
    await (await page.find('ss-toaster > ss-toast ss-button >>> button')).click();
    expect(await closed(page, 'a')).toBe('action');
    await settle(100);
    expect(
      await page.evaluate(
        `document.querySelector('ss-toaster > ss-toast ss-button')?.shadowRoot.querySelector('button').classList.contains('ss-button--status-loading') ?? 'gone'`,
      ),
    ).toBe(false);
    await settle(3500);
    expect(await count(page)).toBe(0);
  }, 60_000);
});

describe('ss-toaster show() loose ends', () => {
  it('settles its toasts when the toaster leaves the page', async () => {
    const page = await toaster();
    await show(page, 'a', { message: 'M', duration: 0 });
    await page.evaluate(`document.querySelector('ss-toaster').remove()`);
    expect(await closed(page, 'a')).toBe('dismiss');
  });

  it('keeps its toasts when the toaster is only moved', async () => {
    const page = await toaster('<div id="a"><ss-toaster></ss-toaster></div><div id="b"></div>');
    await show(page, 'a', { message: 'M', duration: 0 });
    await page.evaluate(`document.getElementById('b').append(document.querySelector('ss-toaster'))`);
    await settle(100);
    expect(await page.evaluate(`Promise.race([window.a.closed, new Promise(r => setTimeout(() => r('open'), 100))])`)).toBe('open');
  });

  it('reports every close with ssToastClose, whoever closed it', async () => {
    const page = await toaster('<ss-toaster max="1"></ss-toaster>');
    const closes = await page.spyOnEvent('ssToastClose');
    const a = await show(page, 'a', { message: 'a', duration: 0 });
    const b = await show(page, 'b', { message: 'b', duration: 0 });
    await page.evaluate(`window.b.dismiss()`);
    await page.waitForChanges();
    expect(closes.events.map(event => event.detail)).toEqual([
      { id: a, reason: 'overflow' },
      { id: b, reason: 'dismiss' },
    ]);
  });

  it('closes the oldest at once when max is lowered', async () => {
    const page = await toaster();
    for (const name of ['a', 'b', 'c']) await show(page, name, { message: name, duration: 0 });
    await page.evaluate(`document.querySelector('ss-toaster').max = 1`);
    expect(await closed(page, 'a')).toBe('overflow');
    expect(await closed(page, 'b')).toBe('overflow');
  });

  it('gives focus back to where it came from when the toast holding it closes', async () => {
    const page = await toaster('<button id="before">before</button><ss-toaster></ss-toaster>');
    await emulateFocus(page);
    await show(page, 'a', { message: 'M', duration: 0, action: 'Undo' });
    await page.waitForChanges();
    await page.focus('#before');
    await page.keyboard.press('Tab');
    await page.waitForChanges();
    await page.keyboard.press('Enter');
    expect(await closed(page, 'a')).toBe('action');
    await settle();
    expect(await page.evaluate(`document.activeElement?.id`)).toBe('before');
  });
});
