import { newSpecPage } from '@stencil/core/testing';
import { SsCalendar } from '../../../molecules/ss-calendar/ss-calendar';
import { SsDatePicker } from '../ss-date-picker';

async function picker(attrs: string) {
  const page = await newSpecPage({ components: [SsDatePicker, SsCalendar], html: `<ss-date-picker today="2026-12-01" ${attrs}></ss-date-picker>` });
  const shadow = page.root!.shadowRoot!;
  const inputs = () => Array.from(shadow.querySelectorAll<HTMLInputElement>('.ss-date-picker__input'));
  return { page, shadow, inputs };
}

describe('ss-date-picker field', () => {
  it('shows the value in the locale numeric form', async () => {
    const { inputs } = await picker('value="2026-04-03" locale="es-CO"');
    expect(inputs()).toHaveLength(1);
    expect(inputs()[0].getAttribute('value')).toBe('03/04/2026');
  });

  it('shows the shape of a date as its placeholder', async () => {
    expect((await picker('locale="es-CO"')).inputs()[0].getAttribute('placeholder')).toBe('DD/MM/YYYY');
    expect((await picker('locale="en-US"')).inputs()[0].getAttribute('placeholder')).toBe('MM/DD/YYYY');
    expect((await picker('locale="en-US" placeholder="Fecha"')).inputs()[0].getAttribute('placeholder')).toBe('Fecha');
  });

  it('draws two named inputs for a range', async () => {
    const { inputs } = await picker('mode="range" locale="es-CO" value="2026-12-03/2026-12-07" start-label="Llegada"');
    expect(inputs().map(input => input.getAttribute('value'))).toEqual(['03/12/2026', '07/12/2026']);
    expect(inputs().map(input => input.getAttribute('aria-label'))).toEqual(['Llegada', 'End date']);
  });

  it('names its calendar button', async () => {
    const { shadow } = await picker('open-label="Elegir fecha"');
    const toggle = shadow.querySelector('.ss-date-picker__toggle')!;
    expect(toggle.getAttribute('aria-label')).toBe('Elegir fecha');
    expect(toggle.getAttribute('aria-haspopup')).toBe('dialog');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('puts its id on the input', async () => {
    expect((await picker('x-id="due"')).inputs()[0].id).toBe('due');
  });
});
