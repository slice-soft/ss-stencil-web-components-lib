import { axNodeNamed, newTestPage, useTokens } from '../../../../test/utils';

const GROUP = `
  <ss-button-group accessibility-label="Text actions" size="lg">
    <ss-button label="Cut"></ss-button>
    <ss-button label="Copy"></ss-button>
  </ss-button-group>
`;

describe('ss-button-group', () => {
  it('coordinates the buttons it renders around', async () => {
    const page = await newTestPage();
    await page.setContent(GROUP);
    await page.waitForChanges();

    const sizes = await page.evaluate(() => Array.from(document.querySelectorAll('ss-button')).map(button => (button as any).size));
    expect(sizes).toEqual(['lg', 'lg']);
  });

  it('leaves each button its own click behaviour', async () => {
    const page = await newTestPage();
    await page.setContent(GROUP);
    await page.waitForChanges();

    const clicked = await page.spyOnEvent('ssClick');
    await (await page.find('ss-button >>> button')).click();
    await page.waitForChanges();

    expect(clicked).toHaveReceivedEvent();
  });

  it('is announced as one named group', async () => {
    const page = await newTestPage();
    await page.setContent(GROUP);
    await page.waitForChanges();

    const container = await page.find('ss-button-group >>> [role="group"]');
    expect(container.getAttribute('aria-label')).toBe('Text actions');
  });
});

describe('ss-button-group attached', () => {
  // Each component reads its own tokens: the button its radius, the group the
  // width of the seam it overlaps.
  const TOKENS = `<style>:root{ --ss-button-border-radius: 8px; --ss-button-group-seam-width: 2px; }</style>`;

  const THREE = `
    <ss-button-group attached accessibility-label="View">
      <ss-button label="Day"></ss-button>
      <ss-button label="Week"></ss-button>
      <ss-button label="Month"></ss-button>
    </ss-button-group>
  `;

  it('rounds only the outer edges of the row', async () => {
    const page = await newTestPage();
    await page.setContent(TOKENS + THREE);
    await page.waitForChanges();

    const corners = await page.evaluate(() =>
      Array.from(document.querySelectorAll('ss-button')).map(host => {
        const cs = getComputedStyle((host as HTMLElement).shadowRoot!.querySelector('button')!);
        return `${cs.borderStartStartRadius}/${cs.borderStartEndRadius}`;
      }),
    );

    // First keeps its leading corner, last keeps its trailing one, middle has neither.
    expect(corners).toEqual(['8px/0px', '0px/0px', '0px/8px']);
  });

  it('draws the shared edge once instead of twice', async () => {
    const page = await newTestPage();
    await page.setContent(TOKENS + THREE);
    await page.waitForChanges();

    const margins = await page.evaluate(() => Array.from(document.querySelectorAll('ss-button')).map(host => getComputedStyle(host).marginInlineStart));
    expect(margins).toEqual(['0px', '-2px', '-2px']);
  });

  it('stacks a vertical group into one column, rounded only at its ends', async () => {
    const page = await newTestPage();
    await page.setContent(TOKENS + THREE.replace('attached', 'attached orientation="vertical"'));
    await page.waitForChanges();

    const shape = await page.evaluate(() =>
      Array.from(document.querySelectorAll('ss-button')).map(host => {
        const cs = getComputedStyle((host as HTMLElement).shadowRoot!.querySelector('button')!);
        return [`${cs.borderStartStartRadius}/${cs.borderEndStartRadius}`, getComputedStyle(host).marginBlockStart];
      }),
    );

    // Top keeps its top corners, bottom its bottom ones; each below the first overlaps the seam.
    expect(shape).toEqual([
      ['8px/0px', '0px'],
      ['0px/0px', '-2px'],
      ['0px/8px', '-2px'],
    ]);
  });

  it('still lets each button be pressed on its own', async () => {
    const page = await newTestPage();
    await page.setContent(TOKENS + THREE);
    await page.waitForChanges();

    const clicked = await page.spyOnEvent('ssClick');
    await (await page.findAll('ss-button >>> button'))[1].click();
    await page.waitForChanges();

    expect(clicked).toHaveReceivedEvent();
  });
});

describe('ss-button-group current', () => {
  it('announces the current link as the page, and only that one', async () => {
    const page = await newTestPage();
    await page.setContent(`
      <ss-button-group attached size="xs" appearance="ghost" value="es" accessibility-label="Language">
        <ss-button href="/en" value="en" label="EN"></ss-button>
        <ss-button href="/es" value="es" label="ES"></ss-button>
      </ss-button-group>
    `);
    await page.waitForChanges();
    const current = await page.evaluate(`[...document.querySelectorAll('ss-button')].map(b => b.shadowRoot.querySelector('a').getAttribute('aria-current'))`);
    expect(current).toEqual([null, 'page']);
  });

  it('announces a view toggle as pressed buttons', async () => {
    const page = await newTestPage();
    await page.setContent(`
      <ss-button-group attached appearance="outline" value="week">
        <ss-button value="day" label="Day"></ss-button>
        <ss-button value="week" label="Week"></ss-button>
      </ss-button-group>
    `);
    expect((await axNodeNamed(page, 'button', 'Week'))?.pressed).toBe(true);
    expect((await axNodeNamed(page, 'button', 'Day'))?.pressed).toBe(false);
  });

  it('draws the current one filled whatever the appearance, and keeps it on hover', async () => {
    const page = await newTestPage();
    await page.setContent(`
      <ss-button-group attached appearance="outline" value="es">
        <ss-button href="/en" value="en" label="EN"></ss-button>
        <ss-button href="/es" value="es" label="ES"></ss-button>
      </ss-button-group>
    `);
    await useTokens(page);
    const fill = `(() => {
      const [en, es] = [...document.querySelectorAll('ss-button')].map(b => getComputedStyle(b.shadowRoot.querySelector('a')).backgroundColor);
      const primary = getComputedStyle(document.documentElement).getPropertyValue('--ss-button-primary-background').trim();
      const probe = document.createElement('div');
      probe.style.color = primary;
      document.body.append(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      return { en, es, expected };
    })()`;
    const before = (await page.evaluate(fill)) as { en: string; es: string; expected: string };
    expect(before.es).toBe(before.expected);
    expect(before.en).not.toBe(before.expected);
    await (await page.find('ss-button[value="es"] >>> a')).hover();
    const after = (await page.evaluate(fill)) as { es: string; expected: string };
    expect(after.es).toBe(after.expected);
  });
});
