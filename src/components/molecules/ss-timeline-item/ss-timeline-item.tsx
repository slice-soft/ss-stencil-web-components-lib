import { Component, h, Host, Prop, State } from '@stencil/core';
import { slotHasContent } from '../../../utils/slot';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type TimelineColor = 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info';

/**
 * One event of an `ss-timeline`: a marker, a line down to the next event, its
 * time and whatever describes it.
 *
 * @slot marker - An `ss-icon` or avatar in place of the dot.
 * @slot time - Replaces `time` for rich content.
 * @slot - The event: a title, text, anything.
 */
@Component({
  tag: 'ss-timeline-item',
  styleUrl: 'ss-timeline-item.scss',
  shadow: true,
})
export class SsTimelineItem {
  /** Id applied to the root element. */
  @Prop() xId?: string;
  /** When it happened, as shown ("10:42", "Yesterday"). */
  @Prop() time?: string;
  /** Machine-readable time; renders the time as `<time datetime>`. */
  @Prop() datetime?: string;
  /** Color of the marker. */
  @Prop() color: TimelineColor = 'neutral';
  /** Read with the item, for what the color means when the content does not say it ("Warning"). */
  @Prop() statusLabel?: string;
  /** Inline CSS styles applied to the root element. */
  @Prop() inlineStyles?: InlineStyles;
  /** @internal Set by `ss-timeline`: the last item draws no connector. */
  @Prop() last: boolean = false;

  @State() hasMarker = false;

  render() {
    const time = this.datetime ? <time dateTime={this.datetime}>{this.time}</time> : <span>{this.time}</span>;

    return (
      <Host role="listitem">
        <div id={this.xId} class={`ss-timeline-item ss-timeline-item--${this.color}`} style={resolveInlineStyles(this.inlineStyles)}>
          <span class="ss-timeline-item__rail" aria-hidden="true">
            <span class="ss-timeline-item__marker">
              {!this.hasMarker && <span class="ss-timeline-item__dot" />}
              <slot name="marker" onSlotchange={event => (this.hasMarker = slotHasContent(event))} />
            </span>
            {!this.last && <span class="ss-timeline-item__connector" />}
          </span>
          <span class="ss-timeline-item__body">
            <span class="ss-timeline-item__time">
              <slot name="time">{time}</slot>
            </span>
            {this.statusLabel && <span class="ss-timeline-item__status">{this.statusLabel}</span>}
            <span class="ss-timeline-item__content">
              <slot />
            </span>
          </span>
        </div>
      </Host>
    );
  }
}
