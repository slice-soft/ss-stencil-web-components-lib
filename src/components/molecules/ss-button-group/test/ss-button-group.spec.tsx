import { newSpecPage } from '@stencil/core/testing';
import { SsButtonGroup } from '../ss-button-group';
import { SsButton } from '../../../atoms/ss-button/ss-button';
import { getRoot, getShadowRoot } from '../../../../test/utils';

const components = [SsButtonGroup, SsButton];

async function group(html: string) {
  const page = await newSpecPage({ components, html });
  await page.waitForChanges();
  return page;
}

const THREE = `
  <ss-button label="Cut"></ss-button>
  <ss-button label="Copy"></ss-button>
  <ss-button label="Paste"></ss-button>
`;

function rendered(page: Awaited<ReturnType<typeof group>>) {
  return getShadowRoot(getRoot(page));
}

function hosts(page: Awaited<ReturnType<typeof group>>) {
  return Array.from(getRoot(page).querySelectorAll('ss-button')) as unknown as Record<string, unknown>[];
}

describe('ss-button-group semantics', () => {
  it('exposes the actions as one group', async () => {
    const page = await group(`<ss-button-group>${THREE}</ss-button-group>`);
    expect(rendered(page).querySelector('[role="group"]')).not.toBeNull();
  });

  it('names the group for screen readers', async () => {
    const page = await group(`<ss-button-group accessibility-label="Text actions">${THREE}</ss-button-group>`);
    expect(rendered(page).querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Text actions');
  });

  it('applies the orientation modifier', async () => {
    const page = await group(`<ss-button-group orientation="vertical">${THREE}</ss-button-group>`);
    expect(rendered(page).querySelector('.ss-button-group')?.className).toContain('ss-button-group--vertical');
  });
});

describe('ss-button-group coordination', () => {
  it('shares its size with every button', async () => {
    const page = await group(`<ss-button-group size="lg">${THREE}</ss-button-group>`);
    expect(hosts(page).map(button => button.size)).toEqual(['lg', 'lg', 'lg']);
  });

  it('shares its color with every button', async () => {
    const page = await group(`<ss-button-group color="secondary">${THREE}</ss-button-group>`);
    expect(hosts(page).map(button => button.color)).toEqual(['secondary', 'secondary', 'secondary']);
  });

  it('disables every button', async () => {
    const page = await group(`<ss-button-group disabled>${THREE}</ss-button-group>`);
    expect(hosts(page).every(button => button.disabled === true)).toBe(true);
  });

  it('leaves a button alone for anything the group was not given', async () => {
    const page = await group(`<ss-button-group size="lg"><ss-button label="Delete" color="destructive"></ss-button></ss-button-group>`);
    const button = hosts(page)[0];

    // The group set the size it was given; the button keeps the color that
    // makes it stand out from its neighbours.
    expect(button.size).toBe('lg');
    expect(button.color).toBe('destructive');
  });

  it('ignores buttons belonging to a nested group', async () => {
    const page = await group(`
      <ss-button-group size="lg">
        <ss-button label="Outer"></ss-button>
        <ss-button-group size="xs"><ss-button label="Inner"></ss-button></ss-button-group>
      </ss-button-group>
    `);
    const all = Array.from(page.body.querySelectorAll('ss-button')) as unknown as Record<string, unknown>[];

    expect(all[0].size).toBe('lg');
    expect(all[1].size).toBe('xs');
  });
});

describe('ss-button-group attached', () => {
  it('leaves the buttons separate by default', async () => {
    const page = await group(`<ss-button-group>${THREE}</ss-button-group>`);
    expect(hosts(page).map(button => button.join)).toEqual([undefined, undefined, undefined]);
  });

  it('flattens only the edges where two buttons meet', async () => {
    const page = await group(`<ss-button-group attached>${THREE}</ss-button-group>`);
    expect(hosts(page).map(button => button.join)).toEqual(['end', 'both', 'start']);
  });

  it('leaves a lone button fully rounded', async () => {
    const page = await group(`<ss-button-group attached><ss-button label="Only"></ss-button></ss-button-group>`);
    expect(hosts(page)[0].join).toBeUndefined();
  });

  it('attaches a vertical group along the block axis', async () => {
    const page = await group(`<ss-button-group attached orientation="vertical">${THREE}</ss-button-group>`);
    expect(hosts(page).map(button => button.join)).toEqual(['block-end', 'block-both', 'block-start']);
    expect(rendered(page).querySelector('.ss-button-group')?.className).toContain('ss-button-group--attached');
  });

  it('releases the seam when attached is turned off', async () => {
    const page = await group(`<ss-button-group attached>${THREE}</ss-button-group>`);
    expect(hosts(page)[0].join).toBe('end');

    getRoot(page).removeAttribute('attached');
    await page.waitForChanges();

    expect(hosts(page).map(button => button.join)).toEqual([undefined, undefined, undefined]);
  });
});

describe('ss-button-group value', () => {
  const LOCALES = `
    <ss-button href="/en" value="en" label="EN"></ss-button>
    <ss-button href="/es" value="es" label="ES"></ss-button>
  `;

  it('marks the button whose value matches as current', async () => {
    const page = await group(`<ss-button-group value="es">${LOCALES}</ss-button-group>`);
    expect(hosts(page).map(b => b.current)).toEqual([false, true]);
  });

  it('follows a change of value', async () => {
    const page = await group(`<ss-button-group value="es">${LOCALES}</ss-button-group>`);
    getRoot(page).setAttribute('value', 'en');
    await page.waitForChanges();
    expect(hosts(page).map(b => b.current)).toEqual([true, false]);
  });

  it('clears only the marks it set when the value goes away', async () => {
    const page = await group(`<ss-button-group value="es">${LOCALES}</ss-button-group>`);
    (getRoot(page) as unknown as Record<string, unknown>).value = undefined;
    await page.waitForChanges();
    expect(hosts(page).map(b => b.current)).toEqual([undefined, undefined]);
  });

  it('leaves current alone without a value', async () => {
    const page = await group(`<ss-button-group><ss-button current label="Day"></ss-button></ss-button-group>`);
    expect(hosts(page)[0].current).toBe(true);
  });

  it('shares its appearance with every button', async () => {
    const page = await group(`<ss-button-group appearance="outline">${LOCALES}</ss-button-group>`);
    expect(hosts(page).map(b => b.appearance)).toEqual(['outline', 'outline']);
  });
});
