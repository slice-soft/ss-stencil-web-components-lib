import { parseLanguages, sameLanguage } from './languages';

const EN = { code: 'en', label: 'EN', href: '/en/' };
const ES = { code: 'es', label: 'ES', href: '/es/' };

describe('parseLanguages', () => {
  it('takes an array', () => {
    expect(parseLanguages([EN, ES])).toEqual([EN, ES]);
  });

  it('takes a JSON array, as an attribute gives it', () => {
    expect(parseLanguages(JSON.stringify([EN, ES]))).toEqual([EN, ES]);
  });

  it('is empty for nothing, bad JSON or something that is not an array', () => {
    expect(parseLanguages(undefined)).toEqual([]);
    expect(parseLanguages(null)).toEqual([]);
    expect(parseLanguages('[{')).toEqual([]);
    expect(parseLanguages('{"code":"en"}')).toEqual([]);
  });

  it('drops entries without a code, a label or a non-empty href, and repeated codes', () => {
    const input = [
      EN,
      { code: '', label: 'X', href: '/' },
      { code: 'fr', label: 'FR' },
      { code: 'it', label: 'IT', href: '  ' },
      null,
      'de',
      { ...EN, code: 'EN', label: 'again' },
      ES,
    ];
    expect(parseLanguages(input as never)).toEqual([EN, ES]);
  });
});

describe('sameLanguage', () => {
  it('compares tags without case, and is false with no current language', () => {
    expect(sameLanguage('pt-BR', 'pt-br')).toBe(true);
    expect(sameLanguage('en', 'es')).toBe(false);
    expect(sameLanguage('en', undefined)).toBe(false);
  });
});
