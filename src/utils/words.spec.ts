import { splitWords, WORD_ATTRIBUTE } from './words';

function element(html: string) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div;
}

describe('utils/words', () => {
  it('wraps each word and keeps the spaces as text', () => {
    const root = element('Ship  faster today');
    const words = splitWords(root);
    expect(words.map(w => w.textContent)).toEqual(['Ship', 'faster', 'today']);
    expect(root.textContent).toBe('Ship  faster today');
  });

  it('wraps words inside inline elements, which stay in place', () => {
    const root = element('Ship <em>much faster</em>');
    const words = splitWords(root);
    expect(words.map(w => w.textContent)).toEqual(['Ship', 'much', 'faster']);
    expect(root.querySelector('em').querySelectorAll(`[${WORD_ATTRIBUTE}]`).length).toBe(2);
  });

  it('leaves code and scripts alone', () => {
    const root = element('Run <code>npm test</code>');
    expect(splitWords(root).map(w => w.textContent)).toEqual(['Run']);
  });

  it('does nothing more when split twice', () => {
    const root = element('One two');
    splitWords(root);
    const html = root.innerHTML;
    expect(splitWords(root)).toHaveLength(2);
    expect(root.innerHTML).toBe(html);
  });
});
