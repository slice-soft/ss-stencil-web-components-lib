import { newTestPage, useTokens } from './utils';
import { contrast } from './contrast';
import { TEST_BRANDS } from './tokens';

const VARIANTS = ['default', 'primary', 'secondary', 'tertiary', 'quaternary', 'success', 'warning', 'info', 'error', 'destructive'];

describe('solid buttons are legible in every test brand', () => {
  for (const brand of TEST_BRANDS) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${brand} / ${theme}`, async () => {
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

describe('outline and ghost buttons are legible on the page in every test brand', () => {
  for (const brand of TEST_BRANDS) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${brand} / ${theme}`, async () => {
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
