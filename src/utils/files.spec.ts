import { matchesAccept, sortFiles } from './files';

const file = (name: string, type = '') => ({ name, type });

describe('matchesAccept', () => {
  it.each([
    [file('REPORT.PDF', 'application/pdf'), '.pdf,image/*', true],
    [file('photo.HEIC', ''), '.pdf,image/*', false],
    [file('a.png', 'image/png'), 'image/*', true],
    [file('a.png', 'IMAGE/PNG'), 'image/png', true],
    [file('a.txt', 'text/plain'), 'image/png, .pdf', false],
    [file('a.txt', 'text/plain'), '', true],
    [file('a.txt', 'text/plain'), undefined, true],
    [file('a.tar.gz', ''), ' .GZ ', true],
  ])('%p with %p → %p', (candidate, accept, expected) => {
    expect(matchesAccept(candidate, accept)).toBe(expected);
  });
});

describe('sortFiles', () => {
  it('rejects by type and keeps order', () => {
    const pdf = file('a.pdf', 'application/pdf');
    const heic = file('b.heic');
    const png = file('c.png', 'image/png');
    expect(sortFiles([pdf, heic, png], '.pdf,image/*', true)).toEqual({ files: [pdf, png], rejected: [{ file: heic, reason: 'type' }] });
  });

  it('single mode keeps the first accepted file and rejects the rest by count', () => {
    const a = file('a.txt');
    const b = file('b.txt');
    const c = file('c.exe');
    expect(sortFiles([c, a, b], '.txt', false)).toEqual({
      files: [a],
      rejected: [
        { file: c, reason: 'type' },
        { file: b, reason: 'count' },
      ],
    });
  });

  it('nothing in, nothing out', () => {
    expect(sortFiles([], undefined, true)).toEqual({ files: [], rejected: [] });
  });
});
