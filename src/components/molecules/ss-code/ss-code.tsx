import { Component, Element, Event, EventEmitter, h, Prop, State } from '@stencil/core';
import { normalizeCode, parseLineRanges } from '../../../utils/code';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

/** Emitted after the code was written to the clipboard. */
export interface SsCodeCopyEvent {
  xId?: string;
  text: string;
}

/**
 * A block of code, with an optional header (file name or language), a copy
 * button, line numbers and highlighted lines.
 *
 * The code comes from `code`, or from the default slot. Plain text, from
 * either, is drawn by the component one line at a time: the blank lines
 * around it and the indentation every line shares are removed, line numbers
 * and highlights follow each line even when `wrap` breaks it, and a
 * highlighted line is marked for assistive technology.
 *
 * There is no syntax highlighting here. A page that highlights code passes
 * the highlighted markup (spans with classes) in the default slot; it stays
 * in the page, so the page's own stylesheet colors it, and it is shown as
 * given, so write it without leading blank lines. Line numbers and highlights
 * are then drawn beside and behind it, one per line height: with `wrap` a
 * long line takes more than one, and they no longer line up.
 *
 * The copy button copies the text as shown (without line numbers), emits
 * `ssCopy` and says `copied-label` for two seconds. With no header it sits
 * over the code's top corner and shows while the block is hovered or holds
 * focus (always, on a device that cannot hover).
 *
 * @slot - The code: plain text, or markup from a highlighter.
 */
@Component({
  tag: 'ss-code',
  styleUrl: 'ss-code.scss',
  shadow: true,
})
export class SsCode {
  @Element() el!: HTMLElement;

  /** Id applied to the rendered root. */
  @Prop() xId?: string;
  /** The code, as text. When set, slotted content is ignored. */
  @Prop() code?: string;
  /** Language label shown in the header, such as `gdscript`, `cfg` or `sh`. */
  @Prop() language?: string;
  /** File name shown in the header, in place of the language. */
  @Prop() filename?: string;
  /** Shows a button that copies the code. */
  @Prop() copyable: boolean = true;
  /** Text of the copy button. */
  @Prop() copyLabel: string = 'Copy';
  /** Text of the copy button after a copy, and what is announced. */
  @Prop() copiedLabel: string = 'Copied';
  /** Wraps long lines instead of scrolling sideways. */
  @Prop() wrap: boolean = false;
  /** Numbers the lines. */
  @Prop() lineNumbers: boolean = false;
  /** Lines to highlight, such as `2,4-5`. */
  @Prop() highlightLines?: string;
  /** Accessible name of the scrollable code region; by default the file name, else the language, else "Code". */
  @Prop() accessibilityLabel?: string;
  /** Inline CSS styles applied to the root. */
  @Prop() inlineStyles?: InlineStyles;

  /** Emitted after the code was copied to the clipboard. */
  @Event() ssCopy: EventEmitter<SsCodeCopyEvent>;

  @State() copied = false;
  /**
   * The slotted text, read from the light DOM. Watched with a mutation
   * observer, not `slotchange`: a framework that rewrites the text of a node
   * already slotted changes no assignment, and `slotchange` stays silent.
   */
  @State() slotted: { text: string; markup: boolean } = { text: '', markup: false };

  private copiedTimer?: ReturnType<typeof setTimeout>;
  private observer?: MutationObserver;

  connectedCallback() {
    this.readSlot();
    if (typeof MutationObserver === 'undefined') return;
    this.observer = new MutationObserver(this.readSlot);
    this.observer.observe(this.el, { childList: true, characterData: true, subtree: true });
  }

  disconnectedCallback() {
    clearTimeout(this.copiedTimer);
    this.observer?.disconnect();
  }

  private readSlot = () => {
    const nodes = Array.from(this.el.childNodes);
    const markup = nodes.some(node => node.nodeType === 1);
    const text = nodes
      .filter(node => node.nodeType === 1 || node.nodeType === 3)
      .map(node => node.textContent ?? '')
      .join('');
    if (text !== this.slotted.text || markup !== this.slotted.markup) this.slotted = { text, markup };
  };

  /** Plain text the component draws itself, or null when it shows slotted markup. */
  private get ownText(): string | null {
    if (this.code != null) return normalizeCode(this.code);
    return this.slotted.markup ? null : normalizeCode(this.slotted.text);
  }

  /** What the copy button copies. */
  private get copyText(): string {
    const own = this.ownText;
    return own ?? this.slotted.text.replace(/^\n/, '').replace(/\s+$/, '');
  }

  private async writeClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // No clipboard API (an insecure page) or no permission: fall back to a
      // selection the browser copies itself.
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      area.remove();
      return ok;
    }
  }

  private handleCopy = async () => {
    const text = this.copyText;
    if (!(await this.writeClipboard(text))) return;
    this.copied = true;
    this.ssCopy.emit({ xId: this.xId, text });
    clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => (this.copied = false), 2000);
  };

  private get title(): string | undefined {
    return this.filename || this.language || undefined;
  }

  private renderCopy() {
    if (!this.copyable) return null;
    return (
      <button type="button" class="ss-code__copy" onClick={this.handleCopy}>
        <svg class="ss-code__copy-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {this.copied ? <path d="M5 12l5 5L20 7" /> : [<rect x="9" y="9" width="11" height="11" rx="2" />, <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />]}
        </svg>
        <span>{this.copied ? this.copiedLabel : this.copyLabel}</span>
      </button>
    );
  }

  private renderOwnLines(text: string, highlighted: Set<number>) {
    return text.split('\n').map((line, i) => {
      const n = i + 1;
      const marked = highlighted.has(n);
      return (
        <span class={{ 'ss-code__line': true, 'ss-code__line--highlighted': marked }}>
          {this.lineNumbers && (
            <span class="ss-code__number" aria-hidden="true">
              {n}
            </span>
          )}
          {marked ? <mark class="ss-code__text">{line}</mark> : <span class="ss-code__text">{line}</span>}
        </span>
      );
    });
  }

  /** For slotted markup: numbers in a column beside it, bands behind it, one per line height. */
  private renderOverlay(highlighted: Set<number>) {
    const count = this.copyText.split('\n').length;
    return [
      ...Array.from(highlighted)
        .filter(n => n <= count)
        .map(n => <span class="ss-code__band" style={{ '--_line': String(n - 1) }} aria-hidden="true" />),
      this.lineNumbers && (
        <span class="ss-code__gutter" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => i + 1).join('\n')}
        </span>
      ),
    ];
  }

  render() {
    const own = this.ownText;
    const highlighted = parseLineRanges(this.highlightLines);
    const title = this.title;
    const b = 'ss-code';
    return (
      <div
        id={this.xId}
        class={{
          [b]: true,
          [`${b}--wrap`]: this.wrap,
          [`${b}--numbered`]: this.lineNumbers,
          [`${b}--markup`]: own === null,
          [`${b}--has-header`]: !!title,
          [`${b}--copied`]: this.copied,
        }}
        style={resolveInlineStyles(this.inlineStyles)}
      >
        {title && (
          <div class="ss-code__header">
            <span class="ss-code__title">{title}</span>
            {this.renderCopy()}
          </div>
        )}
        {!title && this.copyable && <div class="ss-code__floating">{this.renderCopy()}</div>}
        <div class="ss-code__scroll" tabindex={this.wrap ? undefined : '0'} role="region" aria-label={this.accessibilityLabel || title || 'Code'}>
          <div class="ss-code__lines" style={{ '--_digits': String(String(this.copyText.split('\n').length).length) }}>
            {own === null && this.renderOverlay(highlighted)}
            <pre class="ss-code__pre">
              <code class="ss-code__code">{own === null ? <slot /> : this.renderOwnLines(own, highlighted)}</code>
            </pre>
          </div>
        </div>
        {/* Plain slotted text is drawn line by line above; the slot that holds it stays out of view. */}
        {own !== null && this.code == null && (
          <span class="ss-code__source" hidden>
            <slot />
          </span>
        )}
        <span class="ss-code__status" aria-live="polite">
          {this.copied ? this.copiedLabel : ''}
        </span>
      </div>
    );
  }
}
