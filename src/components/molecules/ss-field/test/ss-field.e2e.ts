import { E2EPage } from '@stencil/core/testing';
import { newTestPage, axNodeByRole } from '../../../../test/utils';

/**
 * Waits until the field has actually wired the control, meaning the label's
 * `for` names an element that exists. Clicking before that resolves nothing:
 * the field assigns the id after its own render, and the control then needs a
 * further tick to render it.
 */
async function labelWired(page: E2EPage) {
  for (let attempt = 0; attempt < 10; attempt++) {
    await page.waitForChanges();
    const wired = await page.evaluate(() => {
      const target = (document.querySelector('ss-field label') as HTMLLabelElement | null)?.getAttribute('for');
      return !!target && !!document.getElementById(target);
    });
    if (wired) return;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
}

async function focusedPath(page: E2EPage, expected?: string) {
  let path = '';

  // Focus moves through the browser's own event loop, so it can trail the click
  // by a turn when the machine is busy.
  for (let attempt = 0; attempt < 10; attempt++) {
    path = await page.evaluate(() => {
      const host = document.activeElement as HTMLElement;
      return [host?.tagName.toLowerCase(), host?.shadowRoot?.activeElement?.tagName.toLowerCase()].filter(Boolean).join(' > ');
    });
    if (!expected || path === expected) return path;
    await new Promise(resolve => setTimeout(resolve, 25));
  }

  return path;
}

describe('ss-field naming a shadow-rendered control', () => {
  it('names and describes the control itself', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Email" helper-text="We never share it."><ss-input type="email"></ss-input></ss-field>`);
    await page.waitForChanges();

    expect(await axNodeByRole(page, 'textbox')).toEqual({ name: 'Email', description: 'We never share it.' });
  });

  it('focuses the control when the label is clicked', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Email"><ss-input type="email"></ss-input></ss-field>`);
    await labelWired(page);

    const label = await page.find('ss-field label');
    await label.click();
    await page.waitForChanges();

    expect(await focusedPath(page, 'ss-input > input')).toBe('ss-input > input');
  });

  it('names a slider, which has no required state to coordinate', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Level" helper-text="Drag to adjust."><ss-slider></ss-slider></ss-field>`);
    await page.waitForChanges();

    expect(await axNodeByRole(page, 'slider')).toMatchObject({ name: 'Level', description: 'Drag to adjust.' });
  });

  it('names and describes a date picker', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Due" helper-text="DD/MM/YYYY"><ss-date-picker locale="es-CO"></ss-date-picker></ss-field>`);
    await page.waitForChanges();
    expect(await axNodeByRole(page, 'textbox')).toMatchObject({ name: 'Due', description: 'DD/MM/YYYY' });
  });

  it('names the two inputs of a date range as one group', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Stay"><ss-date-picker mode="range"></ss-date-picker></ss-field>`);
    await page.waitForChanges();
    expect((await axNodeByRole(page, 'group')).name).toBe('Stay');
  });

  it('names a textarea', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Bio"><ss-textarea></ss-textarea></ss-field>`);
    await page.waitForChanges();

    expect((await axNodeByRole(page, 'textbox')).name).toBe('Bio');
  });
});

describe('ss-field naming a light-DOM control', () => {
  it('names and describes the control natively', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Accept terms" helper-text="Required to continue."><ss-checkbox></ss-checkbox></ss-field>`);
    await page.waitForChanges();

    expect(await axNodeByRole(page, 'checkbox')).toEqual({ name: 'Accept terms', description: 'Required to continue.' });
  });

  it('focuses the control when the label is clicked', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Accept terms"><ss-checkbox></ss-checkbox></ss-field>`);
    await labelWired(page);

    const label = await page.find('ss-field label');
    await label.click();
    await page.waitForChanges();

    // The checkbox renders its input in the light DOM, so focus lands there.
    expect(await focusedPath(page, 'input')).toBe('input');
  });

  it('names a select without mistaking its rendered element for the control', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Country" helper-text="Where you live."><ss-select><option value="co">Colombia</option></ss-select></ss-field>`);
    await page.waitForChanges();

    expect(await axNodeByRole(page, 'combobox')).toMatchObject({ name: 'Country', description: 'Where you live.' });
  });

  it('names and describes a native control', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Nickname" helper-text="Optional."><input type="text" /></ss-field>`);
    await page.waitForChanges();

    expect(await axNodeByRole(page, 'textbox')).toEqual({ name: 'Nickname', description: 'Optional.' });
  });
});

describe('ss-field error message', () => {
  it('adds the error to the description once the field is invalid', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Email" helper-text="We never share it." error-text="Enter a valid email"><ss-input type="email"></ss-input></ss-field>`);
    await page.waitForChanges();
    expect((await axNodeByRole(page, 'textbox')).description).toBe('We never share it.');

    const field = await page.find('ss-field');
    field.setAttribute('invalid', '');
    await page.waitForChanges();

    expect((await axNodeByRole(page, 'textbox', node => node.description === 'We never share it. Enter a valid email')).description).toBe('We never share it. Enter a valid email');
  });

  it('announces the error as an alert', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Email" invalid error-text="Enter a valid email"><ss-input type="email"></ss-input></ss-field>`);
    await page.waitForChanges();

    const alert = await page.find('ss-field [role="alert"]');
    expect(alert.textContent).toContain('Enter a valid email');
  });

  it('describes the control with an error supplied only through the slot', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Email" invalid><ss-input type="email"></ss-input><span slot="error">Slotted error</span></ss-field>`);
    await page.waitForChanges();

    expect((await axNodeByRole(page, 'textbox')).description).toBe('Slotted error');
  });
});

describe('ss-field state coordination', () => {
  it('marks the control required from a single source', async () => {
    const page = await newTestPage();
    await page.setContent(`<form><ss-field label="Email" required><ss-input name="email" type="email"></ss-input></ss-field></form>`);
    await page.waitForChanges();

    await page.waitForChanges();
    expect(await page.find('ss-input >>> input')).toHaveAttribute('required');

    const formValid = await page.evaluate(() => (document.querySelector('form') as HTMLFormElement).checkValidity());
    expect(formValid).toBe(false);
  });

  it('leaves the control able to submit its own value', async () => {
    const page = await newTestPage();
    await page.setContent(`<form><ss-field label="Email"><ss-input name="email" value="a@b.com"></ss-input></ss-field></form>`);
    await page.waitForChanges();

    const submitted = await page.evaluate(() => new FormData(document.querySelector('form') as HTMLFormElement).get('email'));
    expect(submitted).toBe('a@b.com');
  });

  it('disables and re-enables the control with the field', async () => {
    const page = await newTestPage();
    await page.setContent(`<ss-field label="Email" disabled><ss-input></ss-input></ss-field>`);
    await page.waitForChanges();
    expect(await page.find('ss-input >>> input')).toHaveAttribute('disabled');

    const field = await page.find('ss-field');
    field.removeAttribute('disabled');
    await page.waitForChanges();
    await page.waitForChanges();

    expect(await page.find('ss-input >>> input')).not.toHaveAttribute('disabled');
  });
});
