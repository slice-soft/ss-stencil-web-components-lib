/**
 * Wraps each word of an element's text in a span, so the words can move one
 * after another. Only text nodes change: elements inside (an `<em>`, a link)
 * stay where they are, with their own words wrapped inside them, and the
 * spaces stay as text between the spans, so the text reads and wraps as
 * before. Returns the spans in reading order.
 *
 * Splitting twice does nothing more: words already wrapped are returned again.
 */
export const WORD_ATTRIBUTE = 'data-ss-word';

const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'TEXTAREA', 'PRE', 'CODE']);

export function splitWords(root: Element): HTMLElement[] {
  const doc = root.ownerDocument;
  const texts: Text[] = [];

  const collect = (node: Node) => {
    node.childNodes.forEach(child => {
      if (child.nodeType === 3) {
        if (child.textContent?.trim()) texts.push(child as Text);
      } else if (child.nodeType === 1) {
        const element = child as Element;
        if (SKIP.has(element.tagName) || element.hasAttribute(WORD_ATTRIBUTE)) return;
        collect(element);
      }
    });
  };
  collect(root);

  texts.forEach(text => {
    const parent = text.parentNode;
    if (!parent) return;
    // Node by node rather than a fragment: mock-doc cannot insert a fragment.
    (text.textContent ?? '').split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        parent.insertBefore(doc.createTextNode(part), text);
        return;
      }
      const span = doc.createElement('span');
      span.setAttribute(WORD_ATTRIBUTE, '');
      span.textContent = part;
      parent.insertBefore(span, text);
    });
    parent.removeChild(text);
  });

  return Array.from(root.querySelectorAll<HTMLElement>(`[${WORD_ATTRIBUTE}]`));
}
