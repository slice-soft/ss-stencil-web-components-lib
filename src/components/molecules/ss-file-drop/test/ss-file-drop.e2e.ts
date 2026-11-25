import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import type { E2EPage } from '@stencil/core/testing';
import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

async function setup(attrs = ''): Promise<E2EPage> {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8"><ss-file-drop ${attrs}>Suelta archivos aquí</ss-file-drop>`);
  await useTokens(page);
  await page.evaluate(`window.events = []; document.querySelector('ss-file-drop').addEventListener('ssFilesSelected', e => window.events.push({
    files: e.detail.files.map(f => f.name),
    rejected: e.detail.rejected.map(r => ({ name: r.file.name, reason: r.reason })),
  }))`);
  return page;
}

const js = <T>(page: E2EPage, expression: string) => page.evaluate(expression) as Promise<T>;
const events = (page: E2EPage) => js<{ files: string[]; rejected: { name: string; reason: string }[] }[]>(page, 'window.events');
const zone = `document.querySelector('ss-file-drop').shadowRoot.querySelector('.ss-file-drop')`;
const button = `document.querySelector('ss-file-drop').shadowRoot.querySelector('ss-button').shadowRoot.querySelector('button')`;

/** Dispatches a drag event on the zone carrying files `[name, type]`; returns whether it was prevented. */
function drag(page: E2EPage, type: string, files: [string, string][] = [], target = zone) {
  return js<boolean>(
    page,
    `(() => {
      const data = new DataTransfer();
      for (const [name, type] of ${JSON.stringify(files)}) data.items.add(new File(['x'], name, { type }));
      const event = new DragEvent('${type}', { bubbles: true, composed: true, cancelable: true, dataTransfer: data });
      ${target}.dispatchEvent(event);
      return event.defaultPrevented;
    })()`,
  );
}

const fixture = (name: string) => {
  const dir = mkdtempSync(join(tmpdir(), 'ss-file-drop-'));
  const path = join(dir, name);
  writeFileSync(path, 'x');
  return path;
};

describe('ss-file-drop', () => {
  it('the button is the keyboard path to the picker', async () => {
    const page = await setup();
    expect(await axNodeNamed(page, 'button', 'Choose files')).not.toBeNull();
    const chooser = page.waitForFileChooser();
    await js(page, `${button}.focus()`);
    await page.keyboard.press('Enter');
    expect(await chooser).toBeTruthy();
  });

  it('picking files emits them', async () => {
    const page = await setup('multiple');
    const [chooser] = await Promise.all([page.waitForFileChooser(), js(page, `${button}.click()`)]);
    await chooser.accept([fixture('a.txt')]);
    await page.waitForChanges();
    expect(await events(page)).toEqual([{ files: ['a.txt'], rejected: [] }]);
  });

  it('clears its input after a pick, so picking the same file again reports it again', async () => {
    // Opening a second picker right after the first is refused by the test
    // browser while the first is still closing; what makes a repeat pick fire
    // `change` again is the emptied input, which this checks.
    const page = await setup();
    const [chooser] = await Promise.all([page.waitForFileChooser(), (await page.find('ss-file-drop >>> ss-button >>> button')).click()]);
    await chooser.accept([fixture('a.txt')]);
    await page.waitForChanges();
    expect((await events(page)).length).toBe(1);
    expect(await js(page, `document.querySelector('ss-file-drop').shadowRoot.querySelector('input').value`)).toBe('');
  });

  it('a press on the zone opens the picker too', async () => {
    const page = await setup();
    const chooser = page.waitForFileChooser();
    await js(page, `${zone}.click()`);
    expect(await chooser).toBeTruthy();
  });

  it('a drop emits accepted and rejected files', async () => {
    const page = await setup('accept=".pdf" multiple');
    await drag(page, 'drop', [
      ['a.pdf', 'application/pdf'],
      ['b.exe', 'application/octet-stream'],
    ]);
    expect(await events(page)).toEqual([{ files: ['a.pdf'], rejected: [{ name: 'b.exe', reason: 'type' }] }]);
  });

  it('single mode rejects extra files by count', async () => {
    const page = await setup();
    await drag(page, 'drop', [
      ['a.txt', 'text/plain'],
      ['b.txt', 'text/plain'],
    ]);
    expect(await events(page)).toEqual([{ files: ['a.txt'], rejected: [{ name: 'b.txt', reason: 'count' }] }]);
  });

  it('a drop on the zone does not navigate away', async () => {
    const page = await setup();
    expect(await drag(page, 'dragover')).toBe(true);
    expect(await drag(page, 'drop', [['a.txt', 'text/plain']])).toBe(true);
  });

  it('dragging over shows the drag state until the files leave', async () => {
    const page = await setup();
    await drag(page, 'dragenter');
    await page.waitForChanges();
    expect(await js(page, `${zone}.classList.contains('ss-file-drop--dragging')`)).toBe(true);
    await js(page, `${zone}.dispatchEvent(new DragEvent('dragleave', { bubbles: true, composed: true, relatedTarget: document.body }))`);
    await page.waitForChanges();
    expect(await js(page, `${zone}.classList.contains('ss-file-drop--dragging')`)).toBe(false);
  });

  it('the drag state ends on drop', async () => {
    const page = await setup();
    await drag(page, 'dragenter');
    await drag(page, 'drop', [['a.txt', 'text/plain']]);
    await page.waitForChanges();
    expect(await js(page, `${zone}.classList.contains('ss-file-drop--dragging')`)).toBe(false);
  });

  it('disabled ignores drops and picks', async () => {
    const page = await setup('disabled');
    await drag(page, 'dragenter');
    await drag(page, 'drop', [['a.txt', 'text/plain']]);
    await page.waitForChanges();
    expect(await events(page)).toEqual([]);
    expect(await js(page, `${zone}.classList.contains('ss-file-drop--dragging')`)).toBe(false);
    expect(await js(page, `${button}.disabled`)).toBe(true);
  });
});
