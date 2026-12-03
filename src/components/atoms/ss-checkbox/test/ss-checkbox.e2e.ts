import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

describe('ss-checkbox browser behavior', () => {
  it('toggles through a real click and emits its public payload', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-checkbox x-id="terms" name="terms" value="accepted" label="Accept terms"></ss-checkbox>');
    const changeSpy = await page.spyOnEvent('ssChange');
    const input = await page.find('ss-checkbox input');
    const label = await page.find('ss-checkbox label');

    await label.click();
    await page.waitForChanges();

    expect(changeSpy).toHaveReceivedEventDetail({ xId: 'terms', name: 'terms', value: 'accepted', checked: true });
    expect(await input.getProperty('checked')).toBe(true);
    expect(await page.find('ss-checkbox')).toHaveAttribute('checked');
  });

  it('synchronizes indeterminate state and clears it on user input', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-checkbox indeterminate label="Select all"></ss-checkbox>');
    const input = await page.find('ss-checkbox input');
    const label = await page.find('ss-checkbox label');

    expect(await input.getProperty('indeterminate')).toBe(true);
    await label.click();
    await page.waitForChanges();

    expect(await input.getProperty('indeterminate')).toBe(false);
    expect(await input.getProperty('checked')).toBe(true);
  });

  it('restores its state and emits no change when readonly', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-checkbox checked readonly label="Accept terms"></ss-checkbox>');
    const changeSpy = await page.spyOnEvent('ssChange');
    const input = await page.find('ss-checkbox input');
    const label = await page.find('ss-checkbox label');

    await label.click();
    await page.waitForChanges();

    expect(changeSpy).not.toHaveReceivedEvent();
    expect(await input.getProperty('checked')).toBe(true);
  });

  it('takes an accessible name with no visible label', async () => {
    const page = await newTestPage();
    await page.setContent('<ss-checkbox accessibility-label="Select Ada"></ss-checkbox>');
    await page.waitForChanges();
    expect(await axNodeNamed(page, 'checkbox', 'Select Ada')).not.toBeNull();
  });
});

describe('ss-checkbox checked and disabled', () => {
  // The disabled fill replaces the checked one: a mark in the checked
  // foreground (white on the primary) would vanish into it.
  it.each(['light', 'dark'] as const)('shows its mark on the disabled fill (%s)', async theme => {
    const page = await newTestPage();
    await page.setContent('<ss-checkbox checked disabled label="Included"></ss-checkbox><ss-checkbox indeterminate disabled label="Some"></ss-checkbox>');
    await useTokens(page, theme);
    const colors = await page.evaluate(`[...document.querySelectorAll('ss-checkbox')].map(host => {
      const root = host.shadowRoot || host;
      return [getComputedStyle(root.querySelector('.ss-checkbox__mark')).backgroundColor, getComputedStyle(root.querySelector('.ss-checkbox__control')).backgroundColor];
    })`);
    const muted = await page.evaluate(`getComputedStyle(document.documentElement).getPropertyValue('--ss-color-muted-foreground').trim()`);
    expect(muted).not.toBe('');
    for (const [mark, fill] of colors as [string, string][]) expect(mark).not.toBe(fill);
    const probe = await page.evaluate(
      `(() => { const el = document.createElement('i'); el.style.color = 'var(--ss-color-muted-foreground)'; document.body.append(el); return getComputedStyle(el).color; })()`,
    );
    for (const [mark] of colors as [string, string][]) expect(mark).toBe(probe);
  });
});
