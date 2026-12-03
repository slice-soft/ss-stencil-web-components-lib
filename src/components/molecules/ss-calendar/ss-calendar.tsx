import { Component, Element, Event, EventEmitter, h, Host, Method, Prop, State } from '@stencil/core';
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
  parseRange,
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
/** What the grid shows: days, the months of a year, or a dozen years. */
export type CalendarView = 'days' | 'months' | 'years';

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
 *
 * The month heading is a button to a grid of the year's months, whose heading
 * leads to a dozen years: a far date is a few presses away, not dozens of
 * PageDowns. Escape goes back to the days. `months="2"` shows the next month
 * beside the first, with one tab stop across both; the months move only when
 * focus leaves what is shown.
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

  /** How many months to show side by side, starting at `month`. */
  @Prop() months: number = 1;

  /** Said after the month heading, which opens the months of its year. */
  @Prop() chooseMonthLabel: string = 'Choose month';

  /** Said after the year heading, which opens a dozen years. */
  @Prop() chooseYearLabel: string = 'Choose year';

  @Prop() previousYearLabel: string = 'Previous year';
  @Prop() nextYearLabel: string = 'Next year';
  @Prop() previousYearsLabel: string = 'Previous years';
  @Prop() nextYearsLabel: string = 'Next years';

  /** Custom inline styles for the root element. */
  @Prop() inlineStyles?: InlineStyles;

  /** The day that holds the tab stop, when the person has moved it. */
  @State() active?: PlainDate;

  /** In range mode, the start chosen while the end is still to come. */
  @State() pending?: PlainDate;

  /** The day under the pointer, which previews a pending range. */
  @State() hovered?: PlainDate;

  @State() view: CalendarView = 'days';

  /** In the month and year grids: the month (1–12) or the year that holds the tab stop. */
  @State() pick = 0;

  /** In the month grid, the year it shows. */
  @State() pickYear = 0;

  /** The month the grids were opened from, marked as chosen in them. */
  @State() viewFrom?: PlainMonth;

  /** Emitted when a day is chosen. */
  @Event() ssChange: EventEmitter<SsCalendarChangeEvent>;

  /** Emitted when the month shown changes. */
  @Event() ssMonthChange: EventEmitter<SsCalendarMonthEvent>;

  private headingId = nextId('ss-calendar-heading');
  private focusPending = false;

  /**
   * Moves the tab stop to a day, shows its month and focuses it: the given day,
   * else the selected one, else the day nearest today that can be chosen.
   */
  @Method()
  async focusDate(iso?: string): Promise<void> {
    this.moveTo(parseIso(iso) ?? this.selected ?? this.nearestEnabled(this.todayDate));
  }

  componentDidRender() {
    if (!this.focusPending) return;
    this.focusPending = false;
    this.el.shadowRoot?.querySelector<HTMLElement>('[tabindex="0"][data-date], [tabindex="0"][data-pick]')?.focus();
  }

  private get localeName() {
    return resolveLocale(this.el, this.locale);
  }

  private get todayDate(): PlainDate {
    return parseIso(this.today) ?? todayLocal();
  }

  /** The chosen range, ordered; a pending start stands alone until its end comes. */
  private get range(): { start: PlainDate; end: PlainDate } | null {
    if (this.mode !== 'range') {
      const date = parseIso(this.value);
      return date ? { start: date, end: date } : null;
    }
    if (this.pending) return { start: this.pending, end: this.pending };
    const { start, end } = parseRange(this.value);
    return start && end && compare(start, end) <= 0 ? { start, end } : null;
  }

  /** The single date, or where the range starts. */
  private get selected(): PlainDate | null {
    return this.range?.start ?? null;
  }

  private get shown(): PlainMonth {
    return parseIsoMonth(this.month) ?? this.selected ?? this.todayDate;
  }

  /** The months on screen, the shown one first. */
  private get visible(): PlainMonth[] {
    const count = Math.max(1, Math.floor(this.months) || 1);
    return Array.from({ length: count }, (_, i) => addMonths({ ...this.shown, day: 1 }, i));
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

  /** The day nearest `date`, inside min and max, that can be chosen; `date` itself when none is within a year. */
  private nearestEnabled(date: PlainDate): PlainDate {
    const start = clamp(date, parseIso(this.min), parseIso(this.max));
    for (let distance = 0; distance <= 366; distance++) {
      for (const candidate of distance ? [addDays(start, distance), addDays(start, -distance)] : [start]) {
        if (!this.disabled(candidate)) return candidate;
      }
    }
    return start;
  }

  /** The tab stop, one across every month shown: what the person moved to, else the selection, else today, else the first day that can be chosen. */
  private tabStop(months: PlainMonth[]): PlainDate {
    for (const candidate of [this.active, this.selected, this.todayDate]) {
      if (candidate && months.some(month => sameMonth(candidate, month))) return candidate;
    }
    const month = months[0];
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

  /** Moves the tab stop to a day; the months move only when the day is not on screen. */
  private moveTo(date: PlainDate) {
    const target = clamp(date, parseIso(this.min), parseIso(this.max));
    this.active = target;
    this.focusPending = true;
    const visible = this.visible;
    if (visible.some(month => sameMonth(target, month))) return;
    const before = compare(target, { ...visible[0], day: 1 }) < 0;
    this.showMonth(before ? target : addMonths({ ...target, day: 1 }, 1 - visible.length));
  }

  /** Whether no day of a span can be chosen for being outside min and max. */
  private outside(first: PlainDate, last: PlainDate): boolean {
    const min = parseIso(this.min);
    const max = parseIso(this.max);
    return (!!min && compare(last, min) < 0) || (!!max && compare(first, max) > 0);
  }

  private openMonths(from: PlainMonth) {
    this.viewFrom = from;
    this.pickYear = from.year;
    this.pick = from.month;
    this.view = 'months';
    this.focusPending = true;
  }

  private openYears() {
    this.pick = this.pickYear;
    this.view = 'years';
    this.focusPending = true;
  }

  private chooseMonth(month: number) {
    if (this.outside({ year: this.pickYear, month, day: 1 }, { year: this.pickYear, month, day: daysInMonth(this.pickYear, month) })) return;
    const from = this.active ?? this.selected ?? this.todayDate;
    this.view = 'days';
    this.showMonth({ year: this.pickYear, month });
    this.moveTo({ year: this.pickYear, month, day: Math.min(from.day, daysInMonth(this.pickYear, month)) });
  }

  private chooseYear(year: number) {
    if (this.outside({ year, month: 1, day: 1 }, { year, month: 12, day: 31 })) return;
    this.pickYear = year;
    this.pick = this.viewFrom?.month ?? 1;
    this.view = 'months';
    this.focusPending = true;
  }

  private closeViews() {
    this.view = 'days';
    this.moveTo(this.tabStop(this.visible));
  }

  /** Arrows move by one and by a row of three; Home and End to the row's ends; PageUp and PageDown by a year, or a dozen. */
  private onPickKeyDown = (event: KeyboardEvent) => {
    const months = this.view === 'months';
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.closeViews();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (months) this.chooseMonth(this.pick);
      else this.chooseYear(this.pick);
      return;
    }
    const column = months ? (this.pick - 1) % 3 : (((this.pick % 12) + 12) % 12) % 3;
    const moves: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: 3,
      ArrowUp: -3,
      Home: -column,
      End: 2 - column,
      PageUp: -12,
      PageDown: 12,
    };
    const delta = moves[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    this.stepPick(delta);
  };

  /** Moves the tab stop in the month or year grid; months past either end carry into the next year. */
  private stepPick(delta: number) {
    this.focusPending = true;
    if (this.view === 'years') {
      this.pick += delta;
      return;
    }
    const index = this.pickYear * 12 + this.pick - 1 + delta;
    this.pickYear = Math.floor(index / 12);
    this.pick = index - this.pickYear * 12 + 1;
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.pending) {
      event.preventDefault();
      event.stopPropagation();
      this.pending = undefined;
      return;
    }
    const current = this.tabStop(this.visible);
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
    if (this.mode !== 'range') {
      this.value = toIso(date);
      this.ssChange.emit({ xId: this.xId, value: this.value });
      return;
    }
    if (!this.pending || compare(date, this.pending) < 0) {
      this.pending = date;
      return;
    }
    const start = toIso(this.pending);
    const end = toIso(date);
    this.pending = undefined;
    this.value = `${start}/${end}`;
    this.ssChange.emit({ xId: this.xId, value: this.value, start, end });
  }

  /** Whether a day falls after a pending start and up to the day being pointed at or focused. */
  private previewed(date: PlainDate): boolean {
    const target = this.hovered ?? this.active;
    if (!this.pending || !target) return false;
    return compare(date, this.pending) > 0 && compare(date, target) <= 0;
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
    const range = this.range;
    const selected = !!range && compare(date, range.start) >= 0 && compare(date, range.end) <= 0;
    const ranged = this.mode === 'range' && !!range && !this.pending;
    const start = ranged && compare(date, range.start) === 0;
    const end = ranged && compare(date, range.end) === 0;
    const today = compare(date, this.todayDate) === 0;
    const disabled = this.disabled(date);
    return (
      <td
        class={{
          'ss-calendar__cell': true,
          'ss-calendar__day': true,
          'ss-calendar__day--selected': selected,
          'ss-calendar__day--range-start': start,
          'ss-calendar__day--range-end': end,
          'ss-calendar__day--in-range': ranged && selected && !start && !end,
          'ss-calendar__day--preview': this.previewed(date),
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
        onMouseEnter={() => (this.hovered = date)}
      >
        <span class="ss-calendar__number" aria-hidden="true">
          {date.day}
        </span>
      </td>
    );
  }

  private renderNav(direction: 'previous' | 'next', label: string, disabled: boolean, onClick: () => void) {
    return (
      <button type="button" class={`ss-calendar__nav ss-calendar__nav--${direction}`} aria-label={label} disabled={disabled} onClick={onClick}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={direction === 'previous' ? 'M10 3 5 8l5 5' : 'm6 3 5 5-5 5'} />
        </svg>
      </button>
    );
  }

  /** A heading that opens the next grid up: its text names the grid, the button adds what it does. */
  private renderHeading(id: string, text: string, hint?: string, onClick?: () => void) {
    if (!onClick) {
      return (
        <div class="ss-calendar__heading" id={id} aria-live="polite">
          {text}
        </div>
      );
    }
    return (
      <button type="button" class="ss-calendar__heading ss-calendar__heading--button" aria-label={`${text}, ${hint}`} onClick={onClick}>
        <span id={id} aria-live="polite">
          {text}
        </span>
      </button>
    );
  }

  private renderMonth(month: PlainMonth, index: number, count: number, locale: string | undefined, stop: PlainDate) {
    const first: PlainDate = { ...month, day: 1 };
    const last: PlainDate = { ...month, day: daysInMonth(month.year, month.month) };
    const min = parseIso(this.min);
    const max = parseIso(this.max);
    const headingId = `${this.headingId}-${index}`;
    return (
      <div class="ss-calendar__month">
        <div class="ss-calendar__header">
          {index === 0 ? this.renderNav('previous', this.previousMonthLabel, !!min && compare(min, first) >= 0, () => this.step(-1)) : <span class="ss-calendar__nav-space" />}
          {this.renderHeading(headingId, formatDate(first, locale, { month: 'long', year: 'numeric' }), this.chooseMonthLabel, () => this.openMonths(month))}
          {index === count - 1 ? this.renderNav('next', this.nextMonthLabel, !!max && compare(max, last) <= 0, () => this.step(1)) : <span class="ss-calendar__nav-space" />}
        </div>
        <table class="ss-calendar__grid" role="grid" aria-labelledby={headingId} onKeyDown={this.onKeyDown} onMouseLeave={() => (this.hovered = undefined)}>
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

  /** The months of a year, or a dozen years, in rows of three. */
  private renderPicker(locale: string | undefined) {
    const months = this.view === 'months';
    const headingId = `${this.headingId}-pick`;
    const start = months ? 1 : this.pick - (((this.pick % 12) + 12) % 12);
    const cells = Array.from({ length: 12 }, (_, i) => {
      if (months) {
        const month = i + 1;
        const first: PlainDate = { year: this.pickYear, month, day: 1 };
        return {
          value: month,
          key: toIsoMonth(first),
          text: formatDate(first, locale, { month: 'short' }),
          label: formatDate(first, locale, { month: 'long', year: 'numeric' }),
          selected: this.viewFrom?.year === this.pickYear && this.viewFrom.month === month,
          disabled: this.outside(first, { ...first, day: daysInMonth(this.pickYear, month) }),
        };
      }
      const year = start + i;
      return {
        value: year,
        key: String(year),
        text: String(year),
        label: String(year),
        selected: this.viewFrom?.year === year,
        disabled: this.outside({ year, month: 1, day: 1 }, { year, month: 12, day: 31 }),
      };
    });
    const heading = months ? String(this.pickYear) : `${start} – ${start + 11}`;
    const rows = [0, 3, 6, 9].map(row => cells.slice(row, row + 3));
    return (
      <div class="ss-calendar__month">
        <div class="ss-calendar__header">
          {this.renderNav('previous', months ? this.previousYearLabel : this.previousYearsLabel, false, () => this.stepPick(-12))}
          {this.renderHeading(headingId, heading, this.chooseYearLabel, months ? () => this.openYears() : undefined)}
          {this.renderNav('next', months ? this.nextYearLabel : this.nextYearsLabel, false, () => this.stepPick(12))}
        </div>
        <table class="ss-calendar__grid ss-calendar__grid--pick" role="grid" aria-labelledby={headingId} onKeyDown={this.onPickKeyDown}>
          <tbody>
            {rows.map(row => (
              <tr>
                {row.map(cell => (
                  <td
                    class={{
                      'ss-calendar__cell': true,
                      'ss-calendar__pick': true,
                      'ss-calendar__pick--selected': cell.selected,
                      'ss-calendar__pick--disabled': cell.disabled,
                    }}
                    role="gridcell"
                    data-pick={cell.key}
                    tabindex={cell.value === this.pick ? 0 : -1}
                    aria-label={cell.label}
                    aria-selected={cell.selected ? 'true' : 'false'}
                    aria-disabled={cell.disabled ? 'true' : undefined}
                    onClick={() => (months ? this.chooseMonth(cell.value) : this.chooseYear(cell.value))}
                  >
                    {cell.text}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  render() {
    const locale = this.localeName;
    const visible = this.visible;
    const stop = this.tabStop(visible);

    return (
      // `data-pending` and `data-view` tell a popup holding the calendar that Escape is the calendar's:
      // it drops the unfinished range, or goes back from the month and year grids to the days.
      <Host data-pending={this.pending ? '' : undefined} data-view={this.view === 'days' ? undefined : this.view}>
        <div class={{ 'ss-calendar': true, 'ss-calendar--several': visible.length > 1 }} style={resolveInlineStyles(this.inlineStyles)}>
          {this.view === 'days' ? visible.map((month, index) => this.renderMonth(month, index, visible.length, locale, stop)) : this.renderPicker(locale)}
        </div>
      </Host>
    );
  }
}
