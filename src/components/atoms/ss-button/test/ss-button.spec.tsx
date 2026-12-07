import { newSpecPage } from '@stencil/core/testing';
import { SsButton } from '../ss-button';
import { getRoot, getElement, getShadowRoot } from '../../../../test/utils';

describe('ss-button', () => {
  it('renders default', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button></ss-button>`,
    });
    expect(getRoot(page)).toEqualHtml(`
      <ss-button>
        <mock:shadow-root>
          <button
            aria-disabled="false"
            class="ss-button ss-button--md ss-button--primary ss-button--rounded ss-button--solid ss-button--status-active"
            tabindex="0"
            type="button"
          >
            <span class="ss-button__label">
              <slot></slot>
            </span>
          </button>
        </mock:shadow-root>
      </ss-button>
    `);
  });

  it('renders with label', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button label="Hola"></ss-button>`,
    });
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    expect(getElement(shadow, '.ss-button__label').textContent).toBe('Hola');
  });

  it('renders with icon slot (left)', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button icon-position="left"><span slot="icon">icon</span>Label</ss-button>`,
    });
    page.rootInstance.el.querySelector = () => true;
    await page.waitForChanges();
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    expect(shadow.querySelector('.ss-button__icon--left')).not.toBeNull();
  });

  it('renders with icon slot (right)', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button icon-position="right"><span slot="icon">icon</span>Label</ss-button>`,
    });
    page.rootInstance.el.querySelector = () => true;
    await page.waitForChanges();
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    expect(shadow.querySelector('.ss-button__icon--right')).not.toBeNull();
  });

  it('renders with icon only', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button icon-position="only"><span slot="icon">icon</span></ss-button>`,
    });
    page.rootInstance.el.querySelector = () => true;
    await page.waitForChanges();
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    expect(shadow.querySelector('.ss-button__icon--left')).not.toBeNull();
    expect(shadow.querySelector('.ss-button__label')).toBeNull();
  });

  it('applies disabled prop', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button disabled status="active"></ss-button>`,
    });
    await page.waitForChanges();
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    const result = getElement<HTMLButtonElement>(shadow, 'button');
    expect(result.disabled).not.toBeNull();
  });

  it('applies disabled prop', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button disabled></ss-button>`,
    });
    await page.waitForChanges();
    const root = getRoot(page);
    expect(root.getAttribute('disabled')).not.toBeNull();
  });

  it('applies fullWidth prop', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button full-width></ss-button>`,
    });
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    expect(getElement<HTMLButtonElement>(shadow, 'button').classList.contains('ss-button--full-width')).toBe(true);
  });

  it('emits ssClick event', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button x-id="btn1"></ss-button>`,
    });
    const spy = jest.fn();
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    root.addEventListener('ssClick', spy);
    getElement<HTMLButtonElement>(shadow, 'button').click();
    await page.waitForChanges();
    expect(spy.mock.calls[0][0].detail).toEqual({ xId: 'btn1' });
  });

  it('does not emit ssClick if disabled', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button disabled></ss-button>`,
    });
    const spy = jest.fn();
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    root.addEventListener('ssClick', spy);
    getElement<HTMLButtonElement>(shadow, 'button').click();
    await page.waitForChanges();
    expect(spy).not.toHaveBeenCalled();
  });

  it('applies color, size, style, shape', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button color="success" size="lg" appearance="outline" shape="pill"></ss-button>`,
    });
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    const btn = getElement<HTMLButtonElement>(shadow, 'button');
    expect(btn.classList.contains('ss-button--success')).toBe(true);
    expect(btn.classList.contains('ss-button--lg')).toBe(true);
    expect(btn.classList.contains('ss-button--outline')).toBe(true);
    expect(btn.classList.contains('ss-button--pill')).toBe(true);
  });

  it('shows loading state', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button status="loading"></ss-button>`,
    });
    await page.waitForChanges();
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    const button = getElement<HTMLButtonElement>(shadow, 'button');
    expect(button.getAttribute('aria-busy')).not.toBeNull();
    expect(button.classList.contains('ss-button--status-loading')).toBe(true);
  });

  it('supports loading and accessibilityLabel props', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button loading accessibility-label="Save changes"></ss-button>`,
    });
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    const button = getElement<HTMLButtonElement>(shadow, 'button');

    expect(button.getAttribute('aria-label')).toBe('Save changes');
    expect(button.hasAttribute('disabled')).toBe(true);
    expect(button.classList.contains('ss-button--status-loading')).toBe(true);
  });

  it('applies loading and resets status when oneClick is false', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button one-click="false" disable-duration="10"></ss-button>`,
    });

    await page.waitForChanges();

    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    const button = getElement<HTMLButtonElement>(shadow, 'button');
    button.click();
    await page.waitForChanges();

    expect(button.hasAttribute('disabled')).toBe(true);
    expect(button.hasAttribute('aria-busy')).toBe(true);
    expect(button.classList.contains('ss-button--status-loading')).toBe(true);

    await new Promise(resolve => setTimeout(resolve, 15));
    await page.waitForChanges();

    expect(button.hasAttribute('disabled')).toBe(false);
    expect(button.hasAttribute('aria-busy')).toBe(false);
    expect(button.classList.contains('ss-button--status-active')).toBe(true);
  });

  it('temporarily disables after click when oneClick is true', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button disable-duration="10"></ss-button>`,
    });
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    const button = getElement<HTMLButtonElement>(shadow, 'button');

    button.click();
    await page.waitForChanges();

    expect(button.hasAttribute('disabled')).toBe(true);

    await new Promise(resolve => setTimeout(resolve, 15));
    await page.waitForChanges();

    expect(button.hasAttribute('disabled')).toBe(false);
  });

  it('applies inlineStyles String', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button inline-styles="color: red;"></ss-button>`,
    });
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    expect(getElement<HTMLButtonElement>(shadow, 'button').getAttribute('style')).toBe('color: red;');
  });

  it('applies inlineStyles Object', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button></ss-button>`,
    });
    const root = getRoot(page);
    const shadow = getShadowRoot(root);
    (root as any).inlineStyles = { color: 'red', backgroundColor: 'blue' };
    await page.waitForChanges();
    expect(getElement<HTMLButtonElement>(shadow, 'button').getAttribute('style')).toBe('color: red; background-color: blue;');
  });
});

describe('ss-button as a trigger', () => {
  it('announces what it opens and whether it is open', async () => {
    const page = await newSpecPage({ components: [SsButton], html: `<ss-button popup="menu" expanded="false" label="Actions"></ss-button>` });
    const button = getElement<HTMLButtonElement>(getShadowRoot(getRoot(page)), 'button');

    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('says nothing about expansion when it controls nothing', async () => {
    const page = await newSpecPage({ components: [SsButton], html: `<ss-button label="Save"></ss-button>` });
    const button = getElement<HTMLButtonElement>(getShadowRoot(getRoot(page)), 'button');

    expect(button.hasAttribute('aria-haspopup')).toBe(false);
    expect(button.hasAttribute('aria-expanded')).toBe(false);
  });

  it('stays enabled after a click, so focus handed back to it on close lands', async () => {
    const page = await newSpecPage({ components: [SsButton], html: `<ss-button popup="menu" label="Actions"></ss-button>` });
    const button = getElement<HTMLButtonElement>(getShadowRoot(getRoot(page)), 'button');

    button.click();
    await page.waitForChanges();

    expect(button.hasAttribute('disabled')).toBe(false);
  });

  it('takes the soft appearance and the contrast color as classes', async () => {
    const page = await newSpecPage({
      components: [SsButton],
      html: `<ss-button appearance="soft" color="contrast" label="Docs"></ss-button>`,
    });
    const button = getShadowRoot(getRoot(page)).querySelector('button');
    expect(button.classList.contains('ss-button--soft')).toBe(true);
    expect(button.classList.contains('ss-button--contrast')).toBe(true);
  });

  it('announces a current link as the current page', async () => {
    const page = await newSpecPage({ components: [SsButton], html: `<ss-button href="/es" current label="ES"></ss-button>` });
    const link = getShadowRoot(getRoot(page)).querySelector('a');
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.classList.contains('ss-button--current')).toBe(true);
  });

  it('announces current on a button as pressed, and nothing when unset', async () => {
    const page = await newSpecPage({ components: [SsButton], html: `<ss-button current value="day" label="Day"></ss-button><ss-button label="Plain"></ss-button>` });
    const [day, plain] = Array.from(page.body.querySelectorAll('ss-button')).map(host => getShadowRoot(host).querySelector('button'));
    expect(day.getAttribute('aria-pressed')).toBe('true');
    expect(day.getAttribute('value')).toBe('day');
    expect(plain.hasAttribute('aria-pressed')).toBe(false);
  });
});
