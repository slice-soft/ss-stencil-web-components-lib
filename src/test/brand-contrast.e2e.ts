import { newTestPage, useTokens } from './utils';
import { contrast } from './contrast';
import { ALL_BRANDS, brandName } from './tokens';

const VARIANTS = ['default', 'primary', 'secondary', 'tertiary', 'quaternary', 'success', 'warning', 'info', 'error', 'destructive'];

describe('solid buttons are legible in every test and design-system brand', () => {
  for (const brand of ALL_BRANDS) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${brandName(brand)} / ${theme}`, async () => {
        const page = await newTestPage();
        await page.setContent(VARIANTS.map(v => `<ss-button color="${v}" label="${v}"></ss-button>`).join(''));
        await useTokens(page, theme, brand);
        const colors = (await page.evaluate(`
          [...document.querySelectorAll('ss-button')].map(host => {
            const style = getComputedStyle(host.shadowRoot.querySelector('button'));
            return { variant: host.getAttribute('color'), fg: style.color, bg: style.backgroundColor };
          })
        `)) as { variant: string; fg: string; bg: string }[];
        expect(colors.map(c => c.variant)).toEqual(VARIANTS);
        const failing = colors.filter(({ fg, bg }) => contrast(fg, bg) < 4.5).map(({ variant, fg, bg }) => `${variant}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
        expect(failing).toEqual([]);
      });
    }
  }
});

describe('outline and ghost buttons are legible on the page in every test and design-system brand', () => {
  for (const brand of ALL_BRANDS) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${brandName(brand)} / ${theme}`, async () => {
        const page = await newTestPage();
        await page.setContent(VARIANTS.flatMap(v => ['outline', 'ghost'].map(s => `<ss-button color="${v}" appearance="${s}" label="${v}"></ss-button>`)).join(''));
        await useTokens(page, theme, brand);
        const measured = (await page.evaluate(`(() => {
          const page = getComputedStyle(document.documentElement).getPropertyValue('--ss-color-background').trim();
          return [...document.querySelectorAll('ss-button')].map(host => ({
            name: host.getAttribute('color') + ' ' + host.getAttribute('appearance'),
            fg: getComputedStyle(host.shadowRoot.querySelector('button')).color,
            bg: page,
          }));
        })()`)) as { name: string; fg: string; bg: string }[];
        expect(measured).toHaveLength(VARIANTS.length * 2);
        const failing = measured.filter(({ fg, bg }) => contrast(fg, bg) < 4.5).map(({ name, fg, bg }) => `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
        expect(failing).toEqual([]);
      });
    }
  }
});

// A soft button draws its text on a tint of its own color, over the page.
// The tint is translucent, so it is measured as a pixel over the page color.
describe('soft buttons and the contrast color are legible in every test and design-system brand', () => {
  for (const brand of ALL_BRANDS) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${brandName(brand)} / ${theme}`, async () => {
        const page = await newTestPage();
        const soft = [...VARIANTS, 'contrast'].map(v => `<ss-button color="${v}" appearance="soft" label="${v}"></ss-button>`);
        await page.setContent(soft.join('') + '<ss-button color="contrast" label="contrast solid"></ss-button>');
        await useTokens(page, theme, brand);
        const measured = (await page.evaluate(`(() => {
          const context = document.createElement('canvas').getContext('2d');
          const pageColor = getComputedStyle(document.documentElement).getPropertyValue('--ss-color-background').trim();
          // The color a pixel gets when color is painted over the page.
          const rgb = color => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = pageColor;
            context.fillRect(0, 0, 1, 1);
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
            return 'rgb(' + r + ', ' + g + ', ' + b + ')';
          };
          return [...document.querySelectorAll('ss-button')].map(host => {
            const style = getComputedStyle(host.shadowRoot.querySelector('button'));
            return { name: host.getAttribute('label') + ' ' + (host.getAttribute('appearance') || 'solid'), fg: rgb(style.color), bg: rgb(style.backgroundColor) };
          });
        })()`)) as { name: string; fg: string; bg: string }[];
        expect(measured).toHaveLength(VARIANTS.length + 2);
        const failing = measured.filter(({ fg, bg }) => contrast(fg, bg) < 4.5).map(({ name, fg, bg }) => `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
        expect(failing).toEqual([]);
      });
    }
  }
});

// The subtle and outline badges sit on cards as often as on the page. Their
// text was the accent, a fill color: gray-100 on white for the neutrals.
describe('subtle and outline badges are legible on a card in every test and design-system brand', () => {
  for (const brand of ALL_BRANDS) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${brandName(brand)} / ${theme}`, async () => {
        const page = await newTestPage();
        const badges = VARIANTS.flatMap(v => ['subtle', 'outline'].map(a => `<ss-badge color="${v}" appearance="${a}" label="${v}"></ss-badge>`)).join('');
        await page.setContent(`<div style="background: var(--ss-color-card)">${badges}</div>`);
        await useTokens(page, theme, brand);
        const measured = (await page.evaluate(`(() => {
          // Any CSS color (color-mix included) as the rgb() a pixel gets.
          const context = document.createElement('canvas').getContext('2d');
          const rgb = color => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
            return 'rgb(' + r + ', ' + g + ', ' + b + ')';
          };
          const card = rgb(getComputedStyle(document.querySelector('div')).backgroundColor);
          return [...document.querySelectorAll('ss-badge')].map(host => {
            const style = getComputedStyle(host.shadowRoot.querySelector('.ss-badge'));
            const outline = host.getAttribute('appearance') === 'outline';
            return { name: host.getAttribute('color') + ' ' + host.getAttribute('appearance'), fg: rgb(style.color), bg: outline ? card : rgb(style.backgroundColor) };
          });
        })()`)) as { name: string; fg: string; bg: string }[];
        expect(measured).toHaveLength(VARIANTS.length * 2);
        const failing = measured.filter(({ fg, bg }) => contrast(fg, bg) < 4.5).map(({ name, fg, bg }) => `${name}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
        expect(failing).toEqual([]);
      });
    }
  }
});
