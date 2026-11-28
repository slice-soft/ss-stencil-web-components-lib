import type { E2EPage } from '@stencil/core/testing';
import { addLate, axNodeNamed, newTestPage, sameSlot, useTokens } from './utils';

/**
 * Children a framework adds after a component rendered (React, Vue and Angular
 * all do: a list that grows, a tab behind a condition) must behave like the
 * children present at first render — same slot, same styles, registered by
 * their parent. Scoped components relocate slotted nodes themselves, and a node
 * that arrives later is not relocated unless Stencil's slot fixes or the
 * component handle it. See docs/conventions.md, "Children added after render".
 */

async function setup(html: string) {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8">${html}`);
  await useTokens(page);
  return page;
}

/** Runs an expression in the page. Strings, not functions: --coverage instruments functions passed to evaluate. */
function js<T>(page: E2EPage, expression: string): Promise<T> {
  return page.evaluate(expression) as Promise<T>;
}

function texts(page: E2EPage, selector: string) {
  return js<string[]>(page, `Array.from(document.querySelectorAll('${selector}')).map(el => el.textContent.trim())`);
}

function visible(page: E2EPage, selector: string) {
  return js<boolean>(page, `(() => { const el = document.querySelector('${selector}'); return !!el && el.getBoundingClientRect().height > 0; })()`);
}

function has(page: E2EPage, selector: string) {
  return js<boolean>(page, `!!document.querySelector('${selector}')`);
}

async function set(page: E2EPage, selector: string, assignment: string) {
  await js(page, `document.querySelector('${selector}').${assignment}`);
  await page.waitForChanges();
}

describe('children added after render', () => {
  describe('ss-breadcrumb', () => {
    const HTML = `<ss-breadcrumb><ss-breadcrumb-item id="a" href="#">Inicio</ss-breadcrumb-item><ss-breadcrumb-item id="b" href="#">Proyectos</ss-breadcrumb-item></ss-breadcrumb>`;

    it('takes an item added at the end and makes it the current page', async () => {
      const page = await setup(HTML);
      await addLate(page, 'ss-breadcrumb', '<ss-breadcrumb-item id="n" href="#">Nuevo</ss-breadcrumb-item>');
      expect(await sameSlot(page, '#a', '#n')).toBe(true);
      expect(await has(page, '#n [aria-current="page"]')).toBe(true);
      expect(await has(page, '#b [aria-current="page"]')).toBe(false);
      expect(await axNodeNamed(page, 'link', 'Proyectos')).not.toBeNull();
    });

    it('keeps DOM order for an item inserted between others', async () => {
      const page = await setup(HTML);
      await addLate(page, 'ss-breadcrumb', '<ss-breadcrumb-item id="n" href="#">Nuevo</ss-breadcrumb-item>', { before: '#b' });
      const lefts = await js<number[]>(page, `['#a', '#n', '#b'].map(s => document.querySelector(s).getBoundingClientRect().left)`);
      expect(lefts[0]).toBeLessThan(lefts[1]);
      expect(lefts[1]).toBeLessThan(lefts[2]);
    });

    it('drops an item removed after render', async () => {
      const page = await setup(HTML);
      await set(page, '#b', 'remove()');
      expect(await has(page, '#a [aria-current="page"]')).toBe(true);
    });
  });

  it('ss-breadcrumb-item takes text added after render', async () => {
    const page = await setup(
      `<ss-breadcrumb><ss-breadcrumb-item href="#">Inicio</ss-breadcrumb-item><ss-breadcrumb-item id="b" href="#"></ss-breadcrumb-item><ss-breadcrumb-item href="#">Fin</ss-breadcrumb-item></ss-breadcrumb>`,
    );
    await addLate(page, '#b', 'Proyectos');
    expect(await axNodeNamed(page, 'link', 'Proyectos')).not.toBeNull();
  });

  describe('ss-accordion', () => {
    const HTML = `<ss-accordion><ss-accordion-item id="a" heading="Uno" open>Uno</ss-accordion-item></ss-accordion>`;

    it('takes an item added after render and keeps single-open', async () => {
      const page = await setup(HTML);
      await addLate(page, 'ss-accordion', '<ss-accordion-item id="n" heading="Nuevo">Contenido nuevo</ss-accordion-item>');
      expect(await sameSlot(page, '#a', '#n')).toBe(true);
      expect(await axNodeNamed(page, 'button', 'Nuevo')).not.toBeNull();
      await page.click('#n button');
      await page.waitForChanges();
      expect(await js(page, `[document.querySelector('#a').open, document.querySelector('#n').open]`)).toEqual([false, true]);
    });

    it('ss-accordion-item takes body content added after render', async () => {
      const page = await setup(`<ss-accordion-item id="i" heading="Uno" open><p id="e">Antes</p></ss-accordion-item>`);
      await addLate(page, '#i', '<p id="l">Después</p>');
      expect(await sameSlot(page, '#e', '#l')).toBe(true);
      expect(await visible(page, '#l')).toBe(true);
    });
  });

  describe('ss-dropdown', () => {
    const HTML = `<ss-dropdown id="d"><ss-button slot="trigger">Menú</ss-button><ss-dropdown-item id="a">Editar</ss-dropdown-item></ss-dropdown>`;

    it('takes an item added after render', async () => {
      const page = await setup(HTML);
      await addLate(page, '#d', '<ss-dropdown-item id="n">Nuevo</ss-dropdown-item>');
      await set(page, '#d', 'open = true');
      expect(await sameSlot(page, '#a', '#n')).toBe(true);
      expect(await axNodeNamed(page, 'menuitem', 'Nuevo')).not.toBeNull();
    });

    it('ss-dropdown-item takes text added after render', async () => {
      const page = await setup(`<ss-dropdown id="d" open><ss-button slot="trigger">Menú</ss-button><ss-dropdown-item id="i"></ss-dropdown-item></ss-dropdown>`);
      await addLate(page, '#i', 'Nuevo');
      expect(await axNodeNamed(page, 'menuitem', 'Nuevo')).not.toBeNull();
    });
  });

  describe('ss-nav', () => {
    it('takes an item added after render', async () => {
      const page = await setup(`<ss-nav><ss-nav-item id="a" href="#">Inicio</ss-nav-item></ss-nav>`);
      await addLate(page, 'ss-nav', '<ss-nav-item id="n" href="#">Nuevo</ss-nav-item>');
      expect(await sameSlot(page, '#a', '#n')).toBe(true);
      expect(await axNodeNamed(page, 'link', 'Nuevo')).not.toBeNull();
    });

    it('ss-nav-item takes text added after render', async () => {
      const page = await setup(`<ss-nav><ss-nav-item id="i" href="#"></ss-nav-item></ss-nav>`);
      await addLate(page, '#i', 'Nuevo');
      expect(await axNodeNamed(page, 'link', 'Nuevo')).not.toBeNull();
    });
  });

  describe('ss-tabs', () => {
    const HTML = `<ss-tabs accessibility-label="Ajustes"><ss-tab id="a" value="a" label="Cuenta">Cuenta</ss-tab><ss-tab id="b" value="b" label="Clave">Clave</ss-tab></ss-tabs>`;

    it('takes a tab added at the end', async () => {
      const page = await setup(HTML);
      await addLate(page, 'ss-tabs', '<ss-tab id="n" value="n" label="Nuevo">Panel nuevo</ss-tab>');
      expect(await sameSlot(page, '#a', '#n')).toBe(true);
      expect(await axNodeNamed(page, 'tab', 'Nuevo')).not.toBeNull();
      await page.focus('.ss-tabs__tab');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await page.waitForChanges();
      expect(await js(page, `document.activeElement.textContent.trim()`)).toBe('Nuevo');
    });

    it('keeps DOM order for a tab inserted before the first', async () => {
      const page = await setup(HTML);
      await addLate(page, 'ss-tabs', '<ss-tab id="n" value="n" label="Nuevo">Panel nuevo</ss-tab>', { before: '#a' });
      expect(await texts(page, '.ss-tabs__tab')).toEqual(['Nuevo', 'Cuenta', 'Clave']);
    });

    it('drops a tab removed after render', async () => {
      const page = await setup(HTML);
      await set(page, '#b', 'remove()');
      expect(await texts(page, '.ss-tabs__tab')).toEqual(['Cuenta']);
    });
  });

  it('ss-select takes an option added after render', async () => {
    const page = await setup(`<ss-select id="s"><option value="a">Uno</option></ss-select>`);
    await addLate(page, '#s', '<option value="n">Nuevo</option>');
    await set(page, '#s', "value = 'n'");
    expect(await js(page, `(() => { const el = document.querySelector('#s select'); return [el.options.length, el.value]; })()`)).toEqual([2, 'n']);
  });

  it('ss-combobox takes an option added after render', async () => {
    const page = await setup(`<ss-combobox id="c"><option value="Uno"></option></ss-combobox>`);
    await addLate(page, '#c', '<option value="Nuevo"></option>');
    expect(await js(page, `Array.from(document.querySelector('#c datalist').options).map(o => o.value)`)).toEqual(['Uno', 'Nuevo']);
  });

  it('ss-radio-group takes a radio added after render', async () => {
    const page = await setup(`<ss-radio-group id="g" label="Plan" name="plan"><ss-radio id="a" value="a" label="Uno"></ss-radio></ss-radio-group>`);
    await addLate(page, '#g', '<ss-radio id="n" value="n" label="Nuevo"></ss-radio>');
    expect(await sameSlot(page, '#a', '#n')).toBe(true);
    expect(await js(page, `[document.querySelector('#a input').name, document.querySelector('#n input').name]`)).toEqual(['plan', 'plan']);
  });

  it('ss-checkbox-group takes a checkbox added after render', async () => {
    const page = await setup(`<ss-checkbox-group id="g" label="Avisos"><ss-checkbox id="a" value="a" label="Uno"></ss-checkbox></ss-checkbox-group>`);
    await addLate(page, '#g', '<ss-checkbox id="n" value="n" label="Nuevo"></ss-checkbox>');
    expect(await sameSlot(page, '#a', '#n')).toBe(true);
  });

  it('ss-field names a control added after render', async () => {
    const page = await setup(`<ss-field id="f" label="Correo"></ss-field>`);
    await addLate(page, '#f', '<ss-input id="n"></ss-input>');
    expect(await axNodeNamed(page, 'textbox', 'Correo')).not.toBeNull();
  });

  it('ss-modal traps a control added while open', async () => {
    const page = await setup(`<ss-modal id="m" heading="Hola" open><button id="a">Uno</button></ss-modal>`);
    await addLate(page, '#m', '<button id="n">Nuevo</button>');
    expect(await sameSlot(page, '#a', '#n')).toBe(true);
    await page.focus('#a');
    await page.keyboard.press('Tab');
    await page.waitForChanges();
    expect(await js(page, `document.activeElement.id`)).toBe('n');
  });

  it('ss-drawer traps a control added while open', async () => {
    const page = await setup(`<ss-drawer id="d" heading="Hola" open><button id="a">Uno</button></ss-drawer>`);
    await addLate(page, '#d', '<button id="n">Nuevo</button>');
    expect(await sameSlot(page, '#a', '#n')).toBe(true);
    await page.focus('#a');
    await page.keyboard.press('Tab');
    await page.waitForChanges();
    expect(await js(page, `document.activeElement.id`)).toBe('n');
  });

  it('ss-popover shows content added after render', async () => {
    const page = await setup(`<ss-popover id="p" heading="Info" open><ss-button slot="trigger">Abrir</ss-button><p id="e">Uno</p></ss-popover>`);
    await addLate(page, '#p', '<p id="l">Nuevo</p>');
    expect(await sameSlot(page, '#e', '#l')).toBe(true);
    expect(await visible(page, '#l')).toBe(true);
  });

  it('ss-tooltip shows content added after render', async () => {
    const page = await setup(`<ss-tooltip id="t" open><ss-button slot="trigger">Abrir</ss-button><span id="e">Uno</span></ss-tooltip>`);
    await addLate(page, '#t', '<span id="l">Nuevo</span>');
    expect(await sameSlot(page, '#e', '#l')).toBe(true);
  });

  it('ss-toast shows content added after render', async () => {
    const page = await setup(`<ss-toast id="t" open><span id="e">Uno</span></ss-toast>`);
    await addLate(page, '#t', '<span id="l">Nuevo</span>');
    expect(await sameSlot(page, '#e', '#l')).toBe(true);
    expect(await visible(page, '#l')).toBe(true);
  });

  it('ss-table shows an empty slot added after render', async () => {
    const page = await setup(`<ss-table id="t"></ss-table>`);
    await set(page, '#t', "columns = [{ key: 'a', header: 'A' }]");
    await set(page, '#t', 'rows = []');
    await addLate(page, '#t', '<span id="l" slot="empty">Nada aún</span>');
    expect(await visible(page, '#l')).toBe(true);
  });

  describe('atoms that slot their label', () => {
    for (const [tag, role] of [
      ['ss-checkbox', 'checkbox'],
      ['ss-radio', 'radio'],
      ['ss-switch', 'switch'],
    ] as const) {
      it(`${tag} is named by text added after render`, async () => {
        const page = await setup(`<${tag} id="c"></${tag}>`);
        await addLate(page, '#c', 'Nuevo');
        expect(await axNodeNamed(page, role, 'Nuevo')).not.toBeNull();
      });
    }

    it('ss-label shows text added after render', async () => {
      const page = await setup(`<ss-label id="l"></ss-label>`);
      await addLate(page, '#l', 'Nuevo');
      expect(await js(page, `document.querySelector('#l label').textContent.trim()`)).toBe('Nuevo');
    });

    it('ss-typography styles text added after render like text present from the start', async () => {
      const page = await setup(
        `<ss-typography id="e" variant="heading-1" color="primary">Antes</ss-typography><ss-typography id="l" variant="heading-1" color="primary"></ss-typography>`,
      );
      await addLate(page, '#l', '<span id="ls">Después</span>');
      const style = (expression: string) => js(page, `(() => { const s = getComputedStyle(${expression}); return [s.color, s.fontSize]; })()`);
      expect(await style(`document.querySelector('#ls')`)).toEqual(await style(`document.querySelector('#e').firstElementChild`));
    });
  });

  it('a page that adds nothing late re-renders nothing on load', async () => {
    const page = await newTestPage();
    await page.evaluateOnNewDocument(`(() => {
      window.settled = 0;
      const queue = window.queueMicrotask.bind(window);
      window.queueMicrotask = fn => { if (fn.name === 'settleChildren') window.settled++; return queue(fn); };
    })()`);
    await page.setContent(
      '<meta charset="utf-8"><ss-checkbox label="a"></ss-checkbox><ss-checkbox>b</ss-checkbox><ss-typography>c</ss-typography>' +
        '<ss-radio-group label="G" name="g"><ss-radio value="a" label="A"></ss-radio></ss-radio-group><ss-field label="F"><ss-input></ss-input></ss-field>',
    );
    await page.waitForChanges();
    await new Promise(resolve => setTimeout(resolve, 200));
    expect(await js(page, 'window.settled')).toBe(0);
  });
});
