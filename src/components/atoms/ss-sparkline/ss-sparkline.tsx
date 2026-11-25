import { Component, h, Host, Prop } from '@stencil/core';
import { Variant } from '../../../types/variant';
import { parseSeries, seriesPath } from '../../../utils/series';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type SparklineColor = Variant | 'foreground' | 'muted';
export type SparklineSize = 'sm' | 'md' | 'lg';
export type SparklineTrend = 'positive' | 'negative' | 'neutral';

/**
 * A small line chart of a series: the shape of a trend, without axes or
 * values. It works alone (a table cell, a card) and inside an `ss-stat`.
 *
 * It only shows. With a `label` it is an image named by it — the summary the
 * reader needs, written by the shell ("Sales, last 7 days: up from 120 to
 * 180"); without one it is decoration, hidden from assistive technology.
 */
@Component({
  tag: 'ss-sparkline',
  styleUrl: 'ss-sparkline.scss',
  shadow: true,
})
export class SsSparkline {
  /** Id applied to the svg element. */
  @Prop() xId?: string;
  /** The series, in order: an array, or as an attribute a JSON array or comma-separated numbers. Entries that are not numbers are skipped. */
  @Prop() values?: number[] | string;
  /** Bottom of the scale, to compare several sparklines on one scale. Absent: the series' lowest value. */
  @Prop() min?: number;
  /** Top of the scale. Absent: the series' highest value. */
  @Prop() max?: number;
  /** Color of the line. Absent: primary, or the trend color inside an `ss-stat`. */
  @Prop() color?: SparklineColor;
  /** Draws a soft area under the line. */
  @Prop() fill: boolean = false;
  /** Height. The width is the container's. */
  @Prop() size: SparklineSize = 'md';
  /** Accessible summary. Absent: decorative and hidden from assistive technology. */
  @Prop() label?: string;
  /** Inline CSS styles applied to the svg element. */
  @Prop() inlineStyles?: InlineStyles;
  /** @internal The trend of the `ss-stat` it sits in; colors the line when `color` is absent. */
  @Prop() trendColor?: SparklineTrend;

  private get colorClass(): string {
    if (this.color) return `ss-sparkline--${this.color}`;
    return this.trendColor ? 'ss-sparkline--trend' : 'ss-sparkline--primary';
  }

  render() {
    const path = seriesPath(parseSeries(this.values), this.min, this.max);

    return (
      <Host aria-hidden={this.label ? undefined : 'true'}>
        <svg
          id={this.xId}
          class={`ss-sparkline ss-sparkline--${this.size} ${this.colorClass}`}
          style={resolveInlineStyles(this.inlineStyles)}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role={this.label ? 'img' : undefined}
          aria-label={this.label}
          focusable="false"
        >
          {path && this.fill && <polygon class="ss-sparkline__area" points={path.area} />}
          {path && <polyline class="ss-sparkline__line" points={path.line} />}
        </svg>
      </Host>
    );
  }
}
