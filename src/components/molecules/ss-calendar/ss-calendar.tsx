import { Component, Element, Event, EventEmitter, h, Method, Prop, State } from '@stencil/core';
import {
  addDays,
  addMonths,
  clamp,
  compare,
  daysInMonth,
  firstDayOfWeek,
  formatDate,
  monthGrid,
  type PlainDate,
  type PlainMonth,
  parseIso,
  parseIsoMonth,
  resolveLocale,
  todayLocal,
  toIso,
  toIsoMonth,
  weekday,
} from '../../../utils/date';
import { nextId } from '../../../utils/id';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type CalendarMode = 'single' | 'range';
export type SsCalendarChangeEvent = { xId?: string; value: string; start?: string; end?: string };
export type SsCalendarMonthEvent = { xId?: string; month: string };

/** A Sunday, from which every weekday header is counted. */
const SUNDAY: PlainDate = { year: 2026, month: 12, day: 6 };

const sameMonth = (date: PlainDate | null, month: PlainMonth) => !!date && date.year === month.year && date.month === month.month;

/**
 * A month grid to choose a date from: the WAI-ARIA date picker grid.
 *
 * It only shows. A choice updates `value` at once, the way a native control
 * does, and is reported in `ssChange`; a shell that must refuse it sets
 * `value` back. Which days can be chosen is the shell's to say, through `min`,
 * `max` and `isDateDisabled`, and `ssMonthChange` tells it which month to load.
 *
 * Dates are ISO 8601 strings and never pass through local time, so no time
 * zone moves a day.
 */
@Component({
  tag: 'ss-calendar',
  styleUrl: 'ss-calendar.scss',
  shadow: true,
})
export class SsCalendar {
  @Element() el!: HTMLElement;

  /** Id included in every event's detail. */
  @Prop() xId?: string;

  /** The chosen date, `YYYY-MM-DD`. */
  @Prop({ mutable: true, reflect: true }) value?: string;

  /** One date, or a range written `start/end`. */
  @Prop() mode: CalendarMode = 'single';

  /** The earliest day that can be chosen, `YYYY-MM-DD`. */
  @Prop() min?: string;

  /** The latest day that can be chosen, `YYYY-MM-DD`. */
  @Prop() max?: string;

  /** Days the shell rules out, asked once per day shown. */
  @Prop() isDateDisabled?: (iso: string) => boolean;

  /** First day of the week, 0 = Sunday. The locale decides when unset. */
  @Prop() firstDayOfWeek?: number;

  /** Language for names and the week; else the nearest `lang`. */
  @Prop() locale?: string;

  /** The month shown, `YYYY-MM`. Defaults to the value's month, else today's. */
  @Prop({ mutable: true }) month?: string;

  /** Today, `YYYY-MM-DD`; the local clock when unset. */
  @Prop() today?: string;

  /** Accessible name of the previous-month button. */
  @Prop() previousMonthLabel: string = 'Previous month';

  /** Accessible name of the next-month button. */
  @Prop() nextMonthLabel: string = 'Next month';

  /** Custom inline styles for the root element. */
  @Prop() inlineStyles?: InlineStyles;

  /** The day that holds the tab stop, when the person has moved it. */
  @State() active?: PlainDate;

  /** Emitted when a day is chosen. */
  @Event() ssChange: EventEmitter<SsCalendarChangeEvent>;

  /** Emitted when the month shown changes. */
  @Event() ssMonthChange: EventEmitter<SsCalendarMonthEvent>;

  private headingId = nextId('ss-calendar-heading');
  private focusPending = false;

  /** Moves the tab stop to a day, shows its month and focuses it: the given day, else the selected one, else today. */
  @Method()
  async focusDate(iso?: string): Promise<void> {
    this.moveTo(parseIso(iso) ?? this.selected ?? this.todayDate);
  }

  componentDidRender() {
    if (!this.focusPending) return;
    this.focusPending = false;
    this.el.shadowRoot?.querySelector<HTMLElement>('[tabindex="0"][data-date]')?.focus();
  }

  private get localeName() {
    return resolveLocale(this.el, this.locale);
  }

  private get todayDate(): PlainDate {
    return parseIso(this.today) ?? todayLocal();
  }

  private get selected(): PlainDate | null {
    return parseIso(this.value);
  }

  private get shown(): PlainMonth {
    return parseIsoMonth(this.month) ?? this.selected ?? this.todayDate;
  }

  private get weekStart(): number {
    const explicit = this.firstDayOfWeek;
    return Number.isInteger(explicit) && explicit >= 0 && explicit <= 6 ? explicit : firstDayOfWeek(this.localeName);
  }

  private disabled(date: PlainDate): boolean {
    const min = parseIso(this.min);
    const max = parseIso(this.max);
    if (min && compare(date, min) < 0) return true;
    if (max && compare(date, max) > 0) return true;
    return !!this.isDateDisabled?.(toIso(date));
  }

  /** The tab stop: what the person moved to, else the selection, else today, else the first day that can be chosen. */
  private tabStop(month: PlainMonth): PlainDate {
    for (const candidate of [this.active, this.selected, this.todayDate]) {
      if (candidate && sameMonth(candidate, month)) return candidate;
    }
    const days = Array.from({ length: daysInMonth(month.year, month.month) }, (_, i) => ({ ...month, day: i + 1 }));
    return days.find(day => !this.disabled(day)) ?? days[0];
  }

  private showMonth(month: PlainMonth) {
    const iso = toIsoMonth(month);
    if (iso === toIsoMonth(this.shown)) return;
    this.month = iso;
    this.ssMonthChange.emit({ xId: this.xId, month: iso });
  }

  private step(months: number) {
    const { year, month } = this.shown;
    const index = year * 12 + month - 1 + months;
    this.showMonth({ year: Math.floor(index / 12), month: (index % 12) + 1 });
  }

  private moveTo(date: PlainDate) {
    const target = clamp(date, parseIso(this.min), parseIso(this.max));
    this.active = target;
    this.focusPending = true;
    this.showMonth(target);
  }

  private onKeyDown = (event: KeyboardEvent) => {
    const current = this.tabStop(this.shown);
    const back = (weekday(current) - this.weekStart + 7) % 7;
    const years = event.shiftKey ? 12 : 1;
    const moves: Record<string, () => PlainDate> = {
      ArrowRight: () => addDays(current, 1),
      ArrowLeft: () => addDays(current, -1),
      ArrowDown: () => addDays(current, 7),
      ArrowUp: () => addDays(current, -7),
      Home: () => addDays(current, -back),
      End: () => addDays(current, 6 - back),
      PageUp: () => addMonths(current, -years),
      PageDown: () => addMonths(current, years),
    };
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.choose(current);
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.moveTo(move());
  };

  private choose(date: PlainDate) {
    if (this.disabled(date)) return;
    this.active = date;
    this.value = toIso(date);
    this.ssChange.emit({ xId: this.xId, value: this.value });
  }

  private renderWeekdays(locale: string | undefined) {
    return Array.from({ length: 7 }, (_, column) => {
      const day = addDays(SUNDAY, (this.weekStart + column) % 7);
      return (
        <th class="ss-calendar__weekday" scope="col" abbr={formatDate(day, locale, { weekday: 'long' })}>
          {formatDate(day, locale, { weekday: 'short' })}
        </th>
      );
    });
  }

  private renderDay(date: PlainDate | null, stop: PlainDate, locale: string | undefined) {
    if (!date) return <td class="ss-calendar__cell" role="gridcell"></td>;
    const iso = toIso(date);
    const selected = !!this.selected && compare(date, this.selected) === 0;
    const today = compare(date, this.todayDate) === 0;
    const disabled = this.disabled(date);
    return (
      <td
        class={{
          'ss-calendar__cell': true,
          'ss-calendar__day': true,
          'ss-calendar__day--selected': selected,
          'ss-calendar__day--today': today,
          'ss-calendar__day--disabled': disabled,
        }}
        role="gridcell"
        data-date={iso}
        tabindex={compare(date, stop) === 0 ? 0 : -1}
        aria-label={formatDate(date, locale, { dateStyle: 'full' })}
        aria-selected={selected ? 'true' : 'false'}
        aria-current={today ? 'date' : undefined}
        aria-disabled={disabled ? 'true' : undefined}
        onClick={() => this.choose(date)}
      >
        <span class="ss-calendar__number" aria-hidden="true">
          {date.day}
        </span>
      </td>
    );
  }

  render() {
    const locale = this.localeName;
    const month = this.shown;
    const first: PlainDate = { ...month, day: 1 };
    const last: PlainDate = { ...month, day: daysInMonth(month.year, month.month) };
    const min = parseIso(this.min);
    const max = parseIso(this.max);
    const stop = this.tabStop(month);

    return (
      <div class="ss-calendar" style={resolveInlineStyles(this.inlineStyles)}>
        <div class="ss-calendar__header">
          <button
            type="button"
            class="ss-calendar__nav ss-calendar__nav--previous"
            aria-label={this.previousMonthLabel}
            disabled={!!min && compare(min, first) >= 0}
            onClick={() => this.step(-1)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <div class="ss-calendar__heading" id={this.headingId} aria-live="polite">
            {formatDate(first, locale, { month: 'long', year: 'numeric' })}
          </div>
          <button
            type="button"
            class="ss-calendar__nav ss-calendar__nav--next"
            aria-label={this.nextMonthLabel}
            disabled={!!max && compare(max, last) <= 0}
            onClick={() => this.step(1)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </div>
        <table class="ss-calendar__grid" role="grid" aria-labelledby={this.headingId} onKeyDown={this.onKeyDown}>
          <thead>
            <tr>{this.renderWeekdays(locale)}</tr>
          </thead>
          <tbody>
            {monthGrid(month.year, month.month, this.weekStart).map(week => (
              <tr>{week.map(date => this.renderDay(date, stop, locale))}</tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
}
