import { Component, h, Prop, State } from '@stencil/core';
import { slotHasContent } from '../../../utils/slot';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type EmptyStateSize = 'sm' | 'md' | 'lg';
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * What a list, a table or a page shows when there is nothing in it yet: an
 * icon or illustration, a title, a line on why, and what to do about it.
 *
 * It only shows. Whether the list is empty, loading or failed is the shell's
 * call; the shell puts the empty state there when it is empty.
 *
 * @slot icon - An `ss-icon` or an illustration.
 * @slot heading - Replaces `heading` for rich content.
 * @slot - The description.
 * @slot actions - Buttons or links.
 */
@Component({
  tag: 'ss-empty-state',
  styleUrl: 'ss-empty-state.scss',
  shadow: true,
})
export class SsEmptyState {
  /** Id applied to the root element. */
  @Prop() xId?: string;
  /** The title. */
  @Prop() heading?: string;
  /** The heading level the title renders as, to fit the page's outline. */
  @Prop() headingLevel: HeadingLevel = 2;
  /** `sm` inside a table or a card, `lg` for a whole page. */
  @Prop() size: EmptyStateSize = 'md';
  /** Inline CSS styles applied to the root element. */
  @Prop() inlineStyles?: InlineStyles;

  /** Which regions hold content, tracked through slotchange. */
  @State() filled: Record<string, boolean> = { icon: false, heading: false, description: false, actions: false };

  private trackSlot(name: string) {
    return (event: Event) => {
      const has = slotHasContent(event);
      if (this.filled[name] !== has) this.filled = { ...this.filled, [name]: has };
    };
  }

  private get level(): number {
    const level = Number(this.headingLevel);
    return Number.isInteger(level) && level >= 1 && level <= 6 ? level : 2;
  }

  render() {
    const Heading = `h${this.level}`;
    const hide = (name: string, alsoProp = false) => !this.filled[name] && !alsoProp;

    return (
      <div id={this.xId} class={`ss-empty-state ss-empty-state--${this.size}`} style={resolveInlineStyles(this.inlineStyles)}>
        <div class={{ 'ss-empty-state__icon': true, 'ss-empty-state__part--empty': hide('icon') }}>
          <slot name="icon" onSlotchange={this.trackSlot('icon')} />
        </div>
        <Heading class={{ 'ss-empty-state__heading': true, 'ss-empty-state__part--empty': hide('heading', !!this.heading) }}>
          <slot name="heading" onSlotchange={this.trackSlot('heading')}>
            {this.heading}
          </slot>
        </Heading>
        <div class={{ 'ss-empty-state__description': true, 'ss-empty-state__part--empty': hide('description') }}>
          <slot onSlotchange={this.trackSlot('description')} />
        </div>
        <div class={{ 'ss-empty-state__actions': true, 'ss-empty-state__part--empty': hide('actions') }}>
          <slot name="actions" onSlotchange={this.trackSlot('actions')} />
        </div>
      </div>
    );
  }
}
