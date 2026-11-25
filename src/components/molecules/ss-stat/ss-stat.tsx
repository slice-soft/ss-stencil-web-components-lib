import { Component, Element, h, Host, Prop, State, Watch } from '@stencil/core';
import { slotHasContent } from '../../../utils/slot';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';
import { type Trend, toneOf } from '../../../utils/trend';

export type StatSize = 'sm' | 'md' | 'lg';

const ARROWS: Record<Trend, string> = { up: '▲', down: '▼', neutral: '–' };

/**
 * A metric: what is measured, its value, and how it changed. The tile a
 * dashboard or a bento holds; it has no surface of its own, so it sits in an
 * `ss-card` or straight on the page.
 *
 * It only shows. The shell formats the value and the change ("$12.400",
 * "+12 %") and says which way it went; the stat colors it and says it in words.
 *
 * @slot icon - Beside the label.
 * @slot label - Replaces `label` for rich content.
 * @slot value - Replaces `value` for rich content.
 * @slot chart - An `ss-sparkline`; without its own `color` it takes the trend color.
 * @slot caption - Secondary text below, such as "vs last month".
 */
@Component({
  tag: 'ss-stat',
  styleUrl: 'ss-stat.scss',
  shadow: true,
})
export class SsStat {
  @Element() el!: HTMLElement;

  /** Id applied to the root element. */
  @Prop() xId?: string;
  /** What is measured. */
  @Prop() label?: string;
  /** The value, formatted by the shell. */
  @Prop() value?: string;
  /** The change, formatted by the shell ("+12 %"). Absent: no change is shown. */
  @Prop() change?: string;
  /** Which way it went. Absent with a `change`: neutral color, and no direction read out. */
  @Prop() trend?: Trend;
  /** Going down is good (costs, errors): swaps the colors, not the arrow. */
  @Prop() invert: boolean = false;
  /** Read before an upward change. Translate it. */
  @Prop() trendUpLabel: string = 'Increase';
  /** Read before a downward change. Translate it. */
  @Prop() trendDownLabel: string = 'Decrease';
  /** Read before a change that went neither way. Translate it. */
  @Prop() trendNeutralLabel: string = 'No change';
  /** Size of the value and the gaps. */
  @Prop() size: StatSize = 'md';
  /** Inline CSS styles applied to the root element. */
  @Prop() inlineStyles?: InlineStyles;

  /** Which optional regions hold content, tracked through slotchange. */
  @State() filled: Record<string, boolean> = { icon: false, chart: false, caption: false };

  private get direction(): Trend {
    return this.trend === 'up' || this.trend === 'down' ? this.trend : 'neutral';
  }

  private get trendLabel(): string {
    return { up: this.trendUpLabel, down: this.trendDownLabel, neutral: this.trendNeutralLabel }[this.direction];
  }

  @Watch('trend')
  @Watch('invert')
  syncCharts() {
    const tone = toneOf(this.trend, this.invert);
    (Array.from(this.el.children) as (HTMLElement & { trendColor?: string })[])
      .filter(child => child.tagName === 'SS-SPARKLINE' && child.getAttribute('slot') === 'chart')
      .forEach(chart => (chart.trendColor = tone));
  }

  private trackSlot(name: string) {
    return (event: Event) => {
      const has = slotHasContent(event);
      if (this.filled[name] !== has) this.filled = { ...this.filled, [name]: has };
      if (name === 'chart') this.syncCharts();
    };
  }

  render() {
    const tone = toneOf(this.trend, this.invert);

    return (
      <Host class={`ss-stat-host--${tone}`}>
        <div id={this.xId} class={`ss-stat ss-stat--${this.size}`} style={resolveInlineStyles(this.inlineStyles)}>
          <div class="ss-stat__label">
            <span class={{ 'ss-stat__icon': true, 'ss-stat__icon--empty': !this.filled.icon }}>
              <slot name="icon" onSlotchange={this.trackSlot('icon')} />
            </span>
            <span class="ss-stat__label-text">
              <slot name="label">{this.label}</slot>
            </span>
          </div>
          <div class="ss-stat__row">
            <span class="ss-stat__value">
              <slot name="value">{this.value}</slot>
            </span>
            {this.change && (
              <span class={`ss-stat__change ss-stat__change--${tone}`}>
                <span class={`ss-stat__arrow ss-stat__arrow--${this.direction}`} aria-hidden="true">
                  {ARROWS[this.direction]}
                </span>
                {/* No trend given: no direction to say, rather than a "No change" beside "+12 %". */}
                {this.trend && <span class="ss-stat__trend">{this.trendLabel}</span>}
                <span>{this.change}</span>
              </span>
            )}
          </div>
          <div class={{ 'ss-stat__chart': true, 'ss-stat__region--empty': !this.filled.chart }}>
            <slot name="chart" onSlotchange={this.trackSlot('chart')} />
          </div>
          <div class={{ 'ss-stat__caption': true, 'ss-stat__region--empty': !this.filled.caption }}>
            <slot name="caption" onSlotchange={this.trackSlot('caption')} />
          </div>
        </div>
      </Host>
    );
  }
}
