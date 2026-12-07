import { Component, Element, h, Prop, State } from '@stencil/core';
import { slotHasContent } from '../../../utils/slot';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';
import type { HeadingLevel } from '../ss-empty-state/ss-empty-state';

export type SectionHeaderAlign = 'start' | 'center';
export type SectionHeaderSize = 'sm' | 'md' | 'lg';

/**
 * How a section of a page opens: a short eyebrow above, the title, and a
 * muted line or two on what the section is about.
 *
 * Part of the title can be set in the accent color by wrapping it in `<em>`
 * (or any element with `data-accent`): `Ship <em>faster</em>`. An accent is a
 * color, not italics.
 *
 * The eyebrow and the title are grouped (`hgroup`), so the eyebrow reads as
 * part of the heading's context and the page outline holds only the title.
 *
 * @slot - The title. `<em>` children take the accent color.
 * @slot eyebrow - Replaces `eyebrow` for rich content.
 * @slot description - The text under the title.
 */
@Component({
  tag: 'ss-section-header',
  styleUrl: 'ss-section-header.scss',
  shadow: true,
})
export class SsSectionHeader {
  @Element() el!: HTMLElement;

  /** Id applied to the root element. */
  @Prop() xId?: string;
  /** The short line above the title. */
  @Prop() eyebrow?: string;
  /** The title, when the default slot is not used. */
  @Prop() heading?: string;
  /** The heading level the title renders as, to fit the page's outline. */
  @Prop() level: HeadingLevel = 2;
  /** Aligns the text to the start edge or centers it. */
  @Prop() align: SectionHeaderAlign = 'start';
  /** Scale of the title and description. */
  @Prop() size: SectionHeaderSize = 'md';
  /** Inline CSS styles applied to the root element. */
  @Prop() inlineStyles?: InlineStyles;

  /** Which optional regions hold content: read from the light DOM first, then kept by slotchange. */
  @State() filled: Record<string, boolean> = { eyebrow: false, description: false };

  componentWillLoad() {
    const has = (name: string) => Array.from(this.el.children).some(child => child.getAttribute('slot') === name);
    this.filled = { eyebrow: has('eyebrow'), description: has('description') };
  }

  private trackSlot(name: string) {
    return (event: Event) => {
      const has = slotHasContent(event);
      if (this.filled[name] !== has) this.filled = { ...this.filled, [name]: has };
    };
  }

  private get headingLevel(): number {
    const level = Number(this.level);
    return Number.isInteger(level) && level >= 1 && level <= 6 ? level : 2;
  }

  render() {
    const Heading = `h${this.headingLevel}`;
    const b = 'ss-section-header';

    return (
      <div id={this.xId} class={`${b} ${b}--${this.align} ${b}--${this.size}`} style={resolveInlineStyles(this.inlineStyles)}>
        <hgroup class={`${b}__group`}>
          <p class={{ [`${b}__eyebrow`]: true, [`${b}__part--empty`]: !this.eyebrow && !this.filled.eyebrow }}>
            <slot name="eyebrow" onSlotchange={this.trackSlot('eyebrow')}>
              {this.eyebrow}
            </slot>
          </p>
          <Heading class={`${b}__heading`}>
            <slot>{this.heading}</slot>
          </Heading>
        </hgroup>
        <div class={{ [`${b}__description`]: true, [`${b}__part--empty`]: !this.filled.description }}>
          <slot name="description" onSlotchange={this.trackSlot('description')} />
        </div>
      </div>
    );
  }
}
