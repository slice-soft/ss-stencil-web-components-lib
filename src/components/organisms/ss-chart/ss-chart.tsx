import { Component, Element, h, Prop, State } from '@stencil/core';
import { resolveLocale } from '../../../utils/date';
import { nextId } from '../../../utils/id';
import { onResize } from '../../../utils/position';
import { niceScale } from '../../../utils/scale';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';
import { Variant } from '../../../types/variant';

export type ChartType = 'line' | 'bar';
export type ChartSize = 'sm' | 'md' | 'lg';
export type ChartColor = Variant | 'foreground' | 'muted';
export type ChartAxis = 'start' | 'end';

/** One series: a name for the legend and the tooltip, and a value per label; `null` for none. */
export interface ChartSeries {
  name: string;
  values: (number | null)[];
  /** The series' color. Absent: the next in primary, info, success, warning, error, secondary, tertiary, quaternary. */
  color?: ChartColor;
  /** The value axis it is read against: `end` is a second axis on the right, with its own scale. Default `start`. */
  axis?: ChartAxis;
  /** Draws this series as a line or as bars, whatever the chart's `type`: bars with a line over them. */
  type?: ChartType;
}

const isValue = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value);

const ORDER: ChartColor[] = ['primary', 'info', 'success', 'warning', 'error', 'secondary', 'tertiary', 'quaternary'];

/** Room around the plot, in pixels: above the top tick, right of the last category, between labels and the plot. */
const PAD_TOP = 8;
const PAD_RIGHT = 8;
const LABEL_GAP = 8;
/** Share of a category's band the bars take; the rest is space between categories. */
const BAR_SHARE = 0.7;
/** Pixels between the pointer and the tooltip. */
const TOOLTIP_OFFSET = 12;
const MISSING = '–';

/**
 * A chart of one or more series over categories, with axes: lines, or bars
 * side by side.
 *
 * It only shows: `labels` name the categories along the bottom, `series`
 * hold a value for each (or `null`), and the value axis is rounded to steps a
 * person reads at a glance, from zero unless the values go below it. Numbers
 * are written in the page's language, or by `formatValue`.
 *
 * Reading it: the chart is an image named by `label`, and the same numbers
 * sit in a table only assistive technology sees, so nothing depends on seeing
 * the drawing. The pointer over a category, or the arrow keys once the chart
 * has focus (Home and End to the ends), show its values in a tooltip; the
 * keyboard's are also said in a live region.
 *
 * `stacked` piles bars on one another, one bar per category (values below
 * zero pile downward), and the axis rounds to the totals. A series with
 * `axis: 'end'` is read against a second axis on the right, with its own
 * scale and `formatEndValue`; a series' own `type` mixes bars and lines.
 *
 * Its width is its container's, followed as it changes; its height is `size`.
 */
@Component({
  tag: 'ss-chart',
  styleUrl: 'ss-chart.scss',
  shadow: { delegatesFocus: true },
})
export class SsChart {
  @Element() el!: HTMLElement;

  /** Id applied to the chart's frame. */
  @Prop() xId?: string;
  /** Lines, or bars. */
  @Prop() type: ChartType = 'line';
  /** The categories, along the bottom. Set as a property. */
  @Prop() labels: string[] = [];
  /** The series, each with a value per label. Set as a property. */
  @Prop() series: ChartSeries[] = [];
  /** Bottom of the value axis. Absent: zero, or the lowest value when below zero. */
  @Prop() min?: number;
  /** Top of the value axis. Absent: the highest value, rounded up. */
  @Prop() max?: number;
  /** Fills the area under each line. */
  @Prop() area: boolean = false;
  /** Height. The width is the container's. */
  @Prop() size: ChartSize = 'md';
  /** Accessible name and table caption: what the chart shows ("Sales and costs, 2026"). */
  @Prop() label?: string;
  /** Language for numbers; else the nearest `lang`. */
  @Prop() locale?: string;
  /** Writes a value for the axis, the tooltip and the table. Absent: the locale's number format. */
  @Prop() formatValue?: (value: number) => string;
  /** Piles the bars of each category on one another instead of side by side. */
  @Prop() stacked: boolean = false;
  /** Bottom of the second (end) axis. Absent: zero, or its lowest value when below zero. */
  @Prop() endMin?: number;
  /** Top of the second (end) axis. Absent: its highest value, rounded up. */
  @Prop() endMax?: number;
  /** Writes a value of a series on the end axis. Absent: `formatValue`, else the locale's number format. */
  @Prop() formatEndValue?: (value: number) => string;
  /** Hides the legend, shown when there are several series. */
  @Prop() hideLegend: boolean = false;
  @Prop() inlineStyles?: InlineStyles;

  @State() width = 0;
  @State() height = 0;
  /** The category under the pointer or the keyboard, or -1. */
  @State() active = -1;
  /** Said by the live region as the keyboard moves. */
  @State() spoken = '';

  private frameEl?: HTMLElement;
  private plotEl?: SVGRectElement;
  private releaseResize?: () => void;
  private captionId = nextId('ss-chart-caption');

  componentDidLoad() {
    this.releaseResize = onResize([this.frameEl], () => this.measure());
  }

  disconnectedCallback() {
    this.releaseResize?.();
    this.releaseResize = undefined;
  }

  private measure() {
    if (!this.frameEl) return;
    const { clientWidth, clientHeight } = this.frameEl;
    if (clientWidth !== this.width) this.width = clientWidth;
    if (clientHeight !== this.height) this.height = clientHeight;
  }

  private get safeLabels(): string[] {
    return Array.isArray(this.labels) ? this.labels : [];
  }

  private get safeSeries(): ChartSeries[] {
    return Array.isArray(this.series) ? this.series.filter(series => series && Array.isArray(series.values)) : [];
  }

  private colorOf(series: ChartSeries, index: number): ChartColor {
    return series.color ?? ORDER[index % ORDER.length];
  }

  private format(value: number | null | undefined, axis: ChartAxis = 'start'): string {
    if (value === null || value === undefined || !Number.isFinite(value)) return MISSING;
    if (axis === 'end' && this.formatEndValue) return this.formatEndValue(value);
    if (this.formatValue) return this.formatValue(value);
    try {
      return new Intl.NumberFormat(resolveLocale(this.el, this.locale)).format(value);
    } catch {
      return String(value);
    }
  }

  private axisOf(series: ChartSeries): ChartAxis {
    return series.axis === 'end' ? 'end' : 'start';
  }

  private typeOf(series: ChartSeries): ChartType {
    return series.type ?? this.type;
  }

  private get hasEndAxis() {
    return this.safeSeries.some(series => this.axisOf(series) === 'end');
  }

  /**
   * Where each bar of a stacked series starts and ends, per category: the bars
   * of one axis pile up from zero, values below zero downward.
   */
  private get stacks(): Map<ChartSeries, { from: number; to: number }[]> {
    const stacks = new Map<ChartSeries, { from: number; to: number }[]>();
    if (!this.stacked) return stacks;
    const tops = { start: { up: [] as number[], down: [] as number[] }, end: { up: [] as number[], down: [] as number[] } };
    this.safeSeries
      .filter(series => this.typeOf(series) === 'bar')
      .forEach(series => {
        const pile = tops[this.axisOf(series)];
        stacks.set(
          series,
          series.values.map((value, index) => {
            if (!isValue(value)) return { from: 0, to: 0 };
            const side = value < 0 ? pile.down : pile.up;
            const from = side[index] ?? 0;
            side[index] = from + value;
            return { from, to: from + value };
          }),
        );
      });
    return stacks;
  }

  /** The values an axis has to reach: the stacked ends of piled bars, else each value. */
  private extentValues(axis: ChartAxis, stacks: Map<ChartSeries, { from: number; to: number }[]>): number[] {
    return this.safeSeries
      .filter(series => this.axisOf(series) === axis)
      .flatMap(series => {
        const stack = stacks.get(series);
        if (stack) return stack.filter((_, index) => isValue(series.values[index])).map(bar => bar.to);
        return series.values.filter(isValue);
      });
  }

  private scaleFor(axis: ChartAxis, stacks = this.stacks) {
    const values = this.extentValues(axis, stacks);
    const [min, max] = axis === 'end' ? [this.endMin, this.endMax] : [this.min, this.max];
    const low = Number.isFinite(min) ? (min as number) : Math.min(0, ...values);
    const high = Number.isFinite(max) ? (max as number) : Math.max(0, ...values);
    return niceScale(low, high);
  }

  /** Width of the widest text in the chart's label font, measured once per render. */
  private textWidth(texts: string[]): number {
    const style = this.frameEl ? getComputedStyle(this.frameEl) : null;
    const context = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    const size = parseFloat(style?.fontSize ?? '12') || 12;
    if (!context || !style) return Math.max(0, ...texts.map(text => text.length)) * size * 0.6;
    context.font = `${style.fontSize} ${style.fontFamily}`;
    return Math.max(0, ...texts.map(text => context.measureText(text).width));
  }

  private categoryAt(clientX: number): number {
    const rect = this.plotEl?.getBoundingClientRect();
    const count = this.safeLabels.length;
    if (!rect || !count || clientX < rect.left || clientX > rect.right) return -1;
    return Math.min(count - 1, Math.floor(((clientX - rect.left) / rect.width) * count));
  }

  private onPointerMove = (event: PointerEvent) => {
    const index = this.categoryAt(event.clientX);
    if (index !== this.active) this.active = index;
  };

  private onPointerLeave = () => {
    this.active = -1;
  };

  private onKeyDown = (event: KeyboardEvent) => {
    const last = this.safeLabels.length - 1;
    if (last < 0) return;
    const from = this.active;
    const next: Record<string, number> = {
      ArrowRight: from < 0 ? 0 : Math.min(last, from + 1),
      ArrowLeft: from < 0 ? last : Math.max(0, from - 1),
      Home: 0,
      End: last,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    this.active = next[event.key];
    this.spoken = this.describe(this.active);
  };

  private onBlur = () => {
    this.active = -1;
    this.spoken = '';
  };

  /** "Apr: Sales 2,100, Costs 1,000" */
  private describe(index: number): string {
    const values = this.safeSeries.map(series => `${series.name} ${this.format(series.values[index], this.axisOf(series))}`).join(', ');
    return `${this.safeLabels[index] ?? ''}: ${values}`;
  }

  private linePath(values: (number | null)[], x: (index: number) => number, y: (value: number) => number): string {
    let path = '';
    let open = false;
    values.slice(0, this.safeLabels.length).forEach((value, index) => {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        open = false;
        return;
      }
      path += `${open ? 'L' : 'M'}${x(index).toFixed(1)} ${y(value).toFixed(1)}`;
      open = true;
    });
    return path;
  }

  /** Values with no value either side: a line through them has no length, so each is marked as a point. */
  private lonePoints(values: (number | null)[]): number[] {
    const has = (index: number) => typeof values[index] === 'number' && Number.isFinite(values[index] as number);
    return values.slice(0, this.safeLabels.length).flatMap((_, index) => (has(index) && !has(index - 1) && !has(index + 1) ? [index] : []));
  }

  /** The line closed down to the baseline, segment by segment, for the area under it. */
  private areaPath(values: (number | null)[], x: (index: number) => number, y: (value: number) => number, base: number): string {
    const segments: number[][] = [];
    values.slice(0, this.safeLabels.length).forEach((value, index) => {
      if (typeof value !== 'number' || !Number.isFinite(value)) return segments.push([]);
      if (!segments.length) segments.push([]);
      segments[segments.length - 1].push(index);
    });
    return segments
      .filter(segment => segment.length)
      .map(segment => {
        const top = segment.map((index, i) => `${i ? 'L' : 'M'}${x(index).toFixed(1)} ${y(values[index] as number).toFixed(1)}`).join('');
        return `${top}L${x(segment[segment.length - 1]).toFixed(1)} ${base.toFixed(1)}L${x(segment[0]).toFixed(1)} ${base.toFixed(1)}Z`;
      })
      .join('');
  }

  private renderTooltip(index: number, x: number) {
    const labels = this.safeLabels;
    const hidden = index < 0 || index >= labels.length;
    const before = x > this.width / 2;
    return (
      <div
        class={{ 'ss-chart__tooltip': true, 'ss-chart__tooltip--before': before }}
        hidden={hidden}
        aria-hidden="true"
        style={hidden ? {} : { left: `${before ? x - TOOLTIP_OFFSET : x + TOOLTIP_OFFSET}px`, top: `${PAD_TOP}px` }}
      >
        {!hidden && [
          <div class="ss-chart__tooltip-title" data-text>
            {labels[index]}
          </div>,
          ...this.safeSeries.map((series, i) => (
            <div class={`ss-chart__tooltip-row ss-chart__series--${this.colorOf(series, i)}`}>
              <span class="ss-chart__swatch" />
              <span class="ss-chart__tooltip-name" data-text>
                {series.name}
              </span>
              <span class="ss-chart__tooltip-value" data-text>
                {this.format(series.values[index], this.axisOf(series))}
              </span>
            </div>
          )),
        ]}
      </div>
    );
  }

  private renderTable() {
    const series = this.safeSeries;
    return (
      <table class="ss-chart__table">
        {this.label && <caption id={this.captionId}>{this.label}</caption>}
        <thead>
          <tr>
            <td />
            {series.map(item => (
              <th scope="col">{item.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {this.safeLabels.map((category, index) => (
            <tr>
              <th scope="row">{category}</th>
              {series.map(item => (
                <td>{this.format(item.values[index], this.axisOf(item))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  private renderPlot() {
    const { width, height } = this;
    const labels = this.safeLabels;
    const series = this.safeSeries;
    if (!width || !height) return null;

    const stacks = this.stacks;
    const scale = this.scaleFor('start', stacks);
    const endScale = this.hasEndAxis ? this.scaleFor('end', stacks) : null;
    const tickTexts = scale.ticks.map(tick => this.format(tick));
    const endTickTexts = endScale ? endScale.ticks.map(tick => this.format(tick, 'end')) : [];
    const fontSize = parseFloat(this.frameEl ? getComputedStyle(this.frameEl).fontSize : '12') || 12;
    const left = Math.ceil(this.textWidth(tickTexts)) + LABEL_GAP;
    const right = endScale ? Math.ceil(this.textWidth(endTickTexts)) + LABEL_GAP : PAD_RIGHT;
    const bottom = Math.ceil(fontSize * 1.5) + LABEL_GAP;
    const plotWidth = Math.max(1, width - left - right);
    const plotHeight = Math.max(1, height - PAD_TOP - bottom);
    const band = labels.length ? plotWidth / labels.length : plotWidth;
    const x = (index: number) => left + band * (index + 0.5);
    const yOn = (axis: { min: number; max: number }) => (value: number) => PAD_TOP + plotHeight - ((value - axis.min) / (axis.max - axis.min || 1)) * plotHeight;
    const y = yOn(scale);
    const yEnd = endScale ? yOn(endScale) : y;
    const yOf = (item: ChartSeries) => (this.axisOf(item) === 'end' ? yEnd : y);
    const baseOf = (item: ChartSeries) => {
      const axis = this.axisOf(item) === 'end' && endScale ? endScale : scale;
      return yOf(item)(Math.min(Math.max(0, axis.min), axis.max));
    };

    // Bars share a category's band: one slot per series, or, stacked, one per axis.
    const barSeries = series.filter(item => this.typeOf(item) === 'bar');
    const slotKeys = this.stacked ? Array.from(new Set(barSeries.map(item => this.axisOf(item)))) : barSeries;
    const slotOf = (item: ChartSeries) => slotKeys.indexOf((this.stacked ? this.axisOf(item) : item) as never);
    const barWidth = (band * BAR_SHARE) / Math.max(1, slotKeys.length);

    // Every k-th category name, so neighbours never overlap.
    const widest = this.textWidth(labels) + LABEL_GAP;
    const every = Math.max(1, Math.ceil(widest / band));
    const active = this.active;
    const hasBars = barSeries.length > 0;
    const hasLines = series.some(item => this.typeOf(item) === 'line');

    return (
      <svg
        class="ss-chart__svg"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        focusable="false"
        onPointerMove={this.onPointerMove}
        onPointerLeave={this.onPointerLeave}
      >
        {scale.ticks.map((tick, i) => (
          <g class="ss-chart__tick">
            <line class={{ 'ss-chart__grid': tick !== scale.min, 'ss-chart__axis': tick === scale.min }} x1={left} x2={left + plotWidth} y1={y(tick)} y2={y(tick)} />
            <text class="ss-chart__tick-label" x={left - LABEL_GAP} y={y(tick)} text-anchor="end" dominant-baseline="middle">
              {tickTexts[i]}
            </text>
          </g>
        ))}
        {endScale?.ticks.map((tick, i) => (
          <text class="ss-chart__tick-label ss-chart__tick-label--end" x={left + plotWidth + LABEL_GAP} y={yEnd(tick)} text-anchor="start" dominant-baseline="middle">
            {endTickTexts[i]}
          </text>
        ))}
        {labels.map((category, index) =>
          index % every === 0 ? (
            <text class="ss-chart__category" x={x(index)} y={PAD_TOP + plotHeight + LABEL_GAP} text-anchor="middle" dominant-baseline="hanging">
              {category}
            </text>
          ) : null,
        )}
        {active >= 0 && hasBars && <rect class="ss-chart__band" x={left + band * active} y={PAD_TOP} width={band} height={plotHeight} />}
        {active >= 0 && !hasBars && hasLines && <line class="ss-chart__cursor" x1={x(active)} x2={x(active)} y1={PAD_TOP} y2={PAD_TOP + plotHeight} />}
        {barSeries.map(item => {
          const s = series.indexOf(item);
          const yItem = yOf(item);
          const base = baseOf(item);
          const stack = stacks.get(item);
          return (
            <g class={`ss-chart__series ss-chart__series--${this.colorOf(item, s)}`}>
              {item.values.slice(0, labels.length).map((value, index) => {
                if (!isValue(value)) return null;
                const [from, to] = stack ? [yItem(stack[index].from), yItem(stack[index].to)] : [base, yItem(value)];
                return (
                  <rect
                    class="ss-chart__bar"
                    x={left + band * index + (band * (1 - BAR_SHARE)) / 2 + barWidth * slotOf(item)}
                    y={Math.min(from, to)}
                    width={Math.max(1, barWidth - 1)}
                    height={Math.max(1, Math.abs(from - to))}
                  />
                );
              })}
            </g>
          );
        })}
        {series.map((item, s) =>
          this.typeOf(item) !== 'line' ? null : (
            <g class={`ss-chart__series ss-chart__series--${this.colorOf(item, s)}`}>
              {this.area && <path class="ss-chart__area" d={this.areaPath(item.values, x, yOf(item), baseOf(item))} />}
              <path class="ss-chart__line" d={this.linePath(item.values, x, yOf(item))} />
              {this.lonePoints(item.values).map(index => (
                <circle class="ss-chart__point ss-chart__point--lone" cx={x(index)} cy={yOf(item)(item.values[index] as number)} />
              ))}
              {active >= 0 && isValue(item.values[active]) && <circle class="ss-chart__point" cx={x(active)} cy={yOf(item)(item.values[active] as number)} />}
            </g>
          ),
        )}
        <rect class="ss-chart__plot" ref={el => (this.plotEl = el as SVGRectElement)} x={left} y={PAD_TOP} width={plotWidth} height={plotHeight} />
      </svg>
    );
  }

  render() {
    const series = this.safeSeries;
    const activeX =
      this.active >= 0 && this.plotEl
        ? Number(this.plotEl.getAttribute('x')) + (Number(this.plotEl.getAttribute('width')) / Math.max(1, this.safeLabels.length)) * (this.active + 0.5)
        : 0;
    return (
      <div id={this.xId} class={`ss-chart ss-chart--${this.size}`} style={resolveInlineStyles(this.inlineStyles)}>
        <div class="ss-chart__frame" ref={el => (this.frameEl = el)} role="img" aria-label={this.label} tabindex={0} onKeyDown={this.onKeyDown} onBlur={this.onBlur}>
          {this.renderPlot()}
          {this.renderTooltip(this.active, activeX)}
        </div>
        {series.length > 1 && !this.hideLegend && (
          <ul class="ss-chart__legend" aria-hidden="true">
            {series.map((item, i) => (
              <li class="ss-chart__legend-item">
                <span class={`ss-chart__swatch ss-chart__series--${this.colorOf(item, i)}`} />
                {item.name}
              </li>
            ))}
          </ul>
        )}
        {this.renderTable()}
        <div class="ss-chart__live" role="status">
          {this.spoken}
        </div>
      </div>
    );
  }
}
