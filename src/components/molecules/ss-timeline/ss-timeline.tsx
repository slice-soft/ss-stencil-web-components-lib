import { Component, Element, h, Prop } from '@stencil/core';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

/**
 * An activity or history feed: what happened, in order, each event with its
 * time and a marker.
 *
 * It only shows, read-only: no current item, no navigation. Order is DOM
 * order; newest or oldest first is the shell's.
 *
 * @slot - `ss-timeline-item` elements.
 */
@Component({
  tag: 'ss-timeline',
  styleUrl: 'ss-timeline.scss',
  shadow: true,
})
export class SsTimeline {
  @Element() el!: HTMLElement;

  /** Id applied to the list. */
  @Prop() xId?: string;
  /** Accessible name of the list. Translate it. */
  @Prop() accessibilityLabel: string = 'Activity';
  /** Inline CSS styles applied to the list. */
  @Prop() inlineStyles?: InlineStyles;

  /** Tells each item whether it is the last, which draws no connector below it. */
  private sync = () => {
    const items = Array.from(this.el.children).filter(child => child.tagName === 'SS-TIMELINE-ITEM') as (HTMLElement & { last?: boolean })[];
    items.forEach((item, index) => (item.last = index === items.length - 1));
  };

  componentDidLoad() {
    this.sync();
  }

  render() {
    return (
      <div id={this.xId} class="ss-timeline" role="list" aria-label={this.accessibilityLabel} style={resolveInlineStyles(this.inlineStyles)}>
        <slot onSlotchange={this.sync} />
      </div>
    );
  }
}
