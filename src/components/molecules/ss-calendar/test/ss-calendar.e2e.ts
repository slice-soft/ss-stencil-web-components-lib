import { axNodeByRole, axNodeNamed, newTestPage } from '../../../../test/utils';

const BASE = 'today="2026-12-01" locale="es-CO" first-day-of-week="1"';

async function calendar(attrs = '') {
  const page = await newTestPage();
  await page.setContent(`<meta charset="utf-8"><ss-calendar ${BASE} ${attrs}></ss-calendar>`);
  await page.waitForChanges();
  return page;
}

describe('ss-calendar accessibility', () => {
  it('is a grid named by its month', async () => {
    const page = await calendar();
    expect((await axNodeByRole(page, 'grid')).name).toBe('diciembre de 2026');
  });

  it('names each day with its full date and reports the selected one', async () => {
    const page = await calendar('value="2026-12-10"');
    const day = await axNodeNamed(page, 'gridcell', 'jueves, 10 de diciembre de 2026');
    expect(day?.selected).toBe(true);
    const other = await axNodeNamed(page, 'gridcell', 'viernes, 11 de diciembre de 2026');
    expect(other?.selected).toBe(false);
  });

  it('reports a day that cannot be chosen as disabled', async () => {
    const page = await calendar('min="2026-12-05"');
    expect((await axNodeNamed(page, 'gridcell', 'viernes, 4 de diciembre de 2026'))?.disabled).toBe(true);
  });
});
