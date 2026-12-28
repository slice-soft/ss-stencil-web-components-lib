import { Component, Element, h, Prop, State } from '@stencil/core';
import type { BarWidth } from '../../../types/width';
import { slotHasContent } from '../../../utils/slot';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

/**
 * The end of a page: the brand with a line about it, columns of links
 * (`ss-footer-group`), and a bottom line for the copyright and credits.
 *
 * The columns wrap as the page narrows and stack on a phone, each at least
 * `layout.footer.group-min-width` wide. The content runs as wide as
 * `layout.container.max-width`, centered, like the header; with
 * `width="full"` it runs edge to edge, keeping the side padding.
 *
 * Rendered as a `<footer>`, the page's `contentinfo` landmark when it is not
 * inside an article, aside, main, nav or section.
 *
 * @slot brand - Logo link and a short description.
 * @slot - `ss-footer-group` columns.
 * @slot bottom - Copyright, credits, legal links.
 */
@Component({
  tag: 'ss-footer',
  styleUrl: 'ss-footer.scss',
  shadow: true,
})
export class SsFooter {
  @Element() el!: HTMLElement;

  /** Id applied to the footer element. */
  @Prop() xId?: string;
  /** Accessible name for the landmark, when the page has more than one. */
  @Prop() accessibilityLabel?: string;
  /** How wide the content runs: centered at the container width, or `full`, edge to edge with the side padding. */
  @Prop() width: BarWidth = 'contained';
  /** Inline CSS styles applied to the footer element. */
  @Prop() inlineStyles?: InlineStyles;

  /** Which optional regions hold content: read from the light DOM first, then kept by slotchange. */
  @State() filled: Record<string, boolean> = { brand: false, bottom: false };

  componentWillLoad() {
    const has = (name: string) => Array.from(this.el.children).some(child => child.getAttribute('slot') === name);
    this.filled = { brand: has('brand'), bottom: has('bottom') };
  }

  private trackSlot(name: string) {
    return (event: Event) => {
      const has = slotHasContent(event);
      if (this.filled[name] !== has) this.filled = { ...this.filled, [name]: has };
    };
  }

  render() {
    const b = 'ss-footer';
    return (
      <footer id={this.xId} class={b} style={resolveInlineStyles(this.inlineStyles)} aria-label={this.accessibilityLabel}>
        <div class={{ [`${b}__inner`]: true, [`${b}__inner--full`]: this.width === 'full' }}>
          <div class={`${b}__top`}>
            <div class={{ [`${b}__brand`]: true, [`${b}__part--empty`]: !this.filled.brand }}>
              <slot name="brand" onSlotchange={this.trackSlot('brand')} />
            </div>
            <div class={`${b}__groups`}>
              <slot />
            </div>
          </div>
          <div class={{ [`${b}__bottom`]: true, [`${b}__part--empty`]: !this.filled.bottom }}>
            <slot name="bottom" onSlotchange={this.trackSlot('bottom')} />
          </div>
        </div>
      </footer>
    );
  }
}
