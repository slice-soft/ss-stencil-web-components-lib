import { groupOptions, matches, readOptions, sameLabel } from './options';

describe('matches', () => {
  it('ignores case and accents', () => {
    expect(matches('Perú', 'peru')).toBe(true);
    expect(matches('Colombia', 'COL')).toBe(true);
    expect(matches('São Tomé', 'sao tome')).toBe(true);
  });

  it('matches anywhere in the label', () => {
    expect(matches('Costa Rica', 'rica')).toBe(true);
  });

  it('rejects a label without the query', () => {
    expect(matches('Chile', 'peru')).toBe(false);
  });

  it('an empty or blank query matches everything', () => {
    expect(matches('x', '')).toBe(true);
    expect(matches('x', '   ')).toBe(true);
  });
});

describe('readOptions', () => {
  function host(html: string) {
    const el = document.createElement('div');
    el.innerHTML = html;
    return el;
  }

  it('reads value, label, disabled and selected from ss-option children', () => {
    expect(readOptions(host('<ss-option value="co" selected>Colombia</ss-option><ss-option disabled> Perú </ss-option>'))).toEqual([
      { value: 'co', label: 'Colombia', disabled: false, selected: true },
      { value: 'Perú', label: 'Perú', disabled: true, selected: false },
    ]);
  });

  it('reads an icon from the slot="icon" child, and leaves its text out of the label', () => {
    const [option] = readOptions(host('<ss-option value="pe"><svg slot="icon"><title>flag</title></svg> Perú </ss-option>'));
    expect(option.label).toBe('Perú');
    expect((option.icon as Element).tagName.toLowerCase()).toBe('svg');
  });

  it('reads direct children only', () => {
    expect(readOptions(host('<div><ss-option value="x">X</ss-option></div><ss-option value="y">Y</ss-option>')).map(o => o.value)).toEqual(['y']);
  });
});

describe('groups and descriptions', () => {
  it('reads group and description from ss-option', () => {
    const el = document.createElement('div');
    el.innerHTML = '<ss-option value="lim" group="Perú" description="Capital">Lima</ss-option><ss-option>X</ss-option>';
    expect(readOptions(el)).toEqual([
      { value: 'lim', label: 'Lima', disabled: false, selected: false, group: 'Perú', description: 'Capital' },
      { value: 'X', label: 'X', disabled: false, selected: false, group: undefined, description: undefined },
    ]);
  });

  it('gathers options by group where each first appears', () => {
    const o = (label: string, group?: string) => ({ value: label, label, group });
    expect(groupOptions([o('a', 'G'), o('b'), o('c', 'H'), o('d', 'G'), o('e')]).map(x => x.label)).toEqual(['a', 'd', 'b', 'e', 'c']);
  });

  it('compares labels ignoring case, accents and space', () => {
    expect(sameLabel(' peru ', 'Perú')).toBe(true);
    expect(sameLabel('Per', 'Perú')).toBe(false);
  });
});
