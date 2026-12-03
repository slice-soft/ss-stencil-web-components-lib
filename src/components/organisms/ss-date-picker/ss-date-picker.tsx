import { AttachInternals, Component, Element, Event, EventEmitter, h, Listen, Method, Prop, State, Watch } from '@stencil/core';
import { applyDescribedBy, applyLabelledBy } from '../../../utils/a11y';
import { onDismiss } from '../../../utils/dismiss';
import { anchorTo, onResize } from '../../../utils/position';
import { compare, formatNumeric, parseIso, parseRange, parseTyped, placeholderFor, type PlainDate, resolveLocale, toIso } from '../../../utils/date';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';
import { InputAppearance } from '../../../types/control-events';
import { Size } from '../../../types/size';
import { Variant } from '../../../types/variant';
import type { CalendarMode, SsCalendarChangeEvent } from '../../molecules/ss-calendar/ss-calendar';

type End = 'start' | 'end';

/** `HH:mm`, or `HH:mm:ss` with a step under a minute: what `<input type="time">` gives. */
const TIME = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?$/;

const OFFSET = 4;
const EDGE_PADDING = 8;

/**
 * A date field: type the date in the page's own order, or choose it from a
 * calendar. One date, or a range in two inputs.
 *
 * Form-associated: a single date submits `YYYY-MM-DD`, like
 * `<input type="date">`; a range submits two entries under `name`, start then
 * end. Validity is reported through the form as a native field's would be.
 *
 * With `time` (one date only), a time input follows the date and the value
 * is `YYYY-MM-DDTHH:mm`, like `<input type="datetime-local">`: empty until
 * both are given, the missing one reported as unfinished. Choosing a day in
 * the calendar keeps the time, and moves on to it when there is none yet.
 * `min` and `max` bound the date.
 */
@Component({
  tag: 'ss-date-picker',
  styleUrl: 'ss-date-picker.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class SsDatePicker {
  @Element() el!: HTMLElement;

  @AttachInternals() internals: ElementInternals;

  /** Id applied to the (first) input; also included in event details. */
  @Prop() xId?: string;
  /** Name submitted with the surrounding form. */
  @Prop() name?: string;
  /** The date, `YYYY-MM-DD`; in range mode `start/end`; with `time`, `YYYY-MM-DDTHH:mm`. */
  @Prop({ mutable: true, reflect: true }) value?: string;
  /** One date, or a range. */
  @Prop() mode: CalendarMode = 'single';
  /** The earliest date allowed, `YYYY-MM-DD`. */
  @Prop() min?: string;
  /** The latest date allowed, `YYYY-MM-DD`. */
  @Prop() max?: string;
  /** Dates the shell rules out. */
  @Prop() isDateDisabled?: (iso: string) => boolean;
  /** First day of the week in the calendar, 0 = Sunday. */
  @Prop() firstDayOfWeek?: number;
  /** Language for the typed order and the calendar; else the nearest `lang`. */
  @Prop() locale?: string;
  /** Today, `YYYY-MM-DD`; the local clock when unset. */
  @Prop() today?: string;
  /** A value is required to submit. */
  @Prop() required: boolean = false;
  @Prop() disabled: boolean = false;
  @Prop() readonly: boolean = false;
  /** Marks the field invalid regardless of its own checks. */
  @Prop() invalid: boolean = false;
  /** Placeholder; by default the shape of a date in the locale (DD/MM/YYYY). */
  @Prop() placeholder?: string;
  @Prop() size: Size = 'md';
  @Prop() color: Variant = 'primary';
  /** Appearance: solid, outline or underline. */
  @Prop() appearance: InputAppearance = 'solid';
  @Prop() fullWidth: boolean = false;
  /** Id of the element naming the field, such as an `ss-field` label. */
  @Prop() labelledBy?: string;
  /** Ids of elements describing the field. */
  @Prop() describedBy?: string;
  /** Accessible name of the calendar button. */
  @Prop() openLabel: string = 'Choose date';
  /** Accessible name of the first input in range mode. */
  @Prop() startLabel: string = 'Start date';
  /** Accessible name of the second input in range mode. */
  @Prop() endLabel: string = 'End date';
  /** Message for text that is not a date. */
  @Prop() badInputMessage: string = 'Enter a valid date.';
  /** Message for a range missing an end, or ending before it starts. */
  @Prop() incompleteRangeMessage: string = 'Enter a start and an end, the start first.';
  /** Message for a date the shell ruled out. */
  @Prop() unavailableMessage: string = 'This date is not available.';
  @Prop() previousMonthLabel: string = 'Previous month';
  @Prop() nextMonthLabel: string = 'Next month';
  /** How many months the calendar shows side by side; two suits a range. */
  @Prop() months: number = 1;
  /** Said after the calendar's month heading, which opens the months of its year. */
  @Prop() chooseMonthLabel: string = 'Choose month';
  /** Said after the year heading, which opens a dozen years. */
  @Prop() chooseYearLabel: string = 'Choose year';
  @Prop() previousYearLabel: string = 'Previous year';
  @Prop() nextYearLabel: string = 'Next year';
  @Prop() previousYearsLabel: string = 'Previous years';
  @Prop() nextYearsLabel: string = 'Next years';
  /** Adds a time input after the date (one date only): the value becomes `YYYY-MM-DDTHH:mm`. */
  @Prop() time: boolean = false;
  /** Accessible name of the time input. */
  @Prop() timeLabel: string = 'Time';
  /** Granularity of the time in seconds, as the native `step`: 60 for minutes, 1 to add seconds. */
  @Prop() timeStep?: number;
  /** Message for a date without a time, or a time without a date. */
  @Prop() incompleteTimeMessage: string = 'Enter a date and a time.';
  @Prop() inlineStyles?: InlineStyles;

  /** With `time`: the date given so far, kept while the value waits for the time. */
  @State() pendingDate: PlainDate | null = null;
  /** With `time`: what the time input holds, `HH:mm`. */
  @State() timeText = '';

  /** What each input shows; typed text stays until it is committed. */
  @State() text: Record<End, string> = { start: '', end: '' };
  /** Typed text that is not a date, per input. */
  @State() bad: Record<End, boolean> = { start: false, end: false };
  @State() open = false;
  @State() ancestorDisabled = false;
  /** Focus is inside the picker: a range still waiting for its end is not marked yet. */
  @State() editing = false;

  /**
   * Emitted whenever the value changes, by typing or choosing. Text that is not
   * a date empties it. In range mode `start` and `end` carry whichever ends
   * exist; a complete, ordered range is what the field's validity checks.
   */
  @Event() ssChange: EventEmitter<SsCalendarChangeEvent>;

  private initialValue?: string;
  private inputs: Partial<Record<End, HTMLInputElement>> = {};
  private timeEl?: HTMLInputElement;
  private fieldEl?: HTMLElement;
  private popupEl?: HTMLElement;
  private toggleEl?: HTMLButtonElement;
  private calendarEl?: HTMLSsCalendarElement;
  private focusOnOpen = false;
  /** Set while the picker writes its own value, so the watcher keeps what the person is typing. */
  private settingValue = false;
  private releaseDismiss?: () => void;
  private releaseResize?: () => void;

  /** The validity the form sees, as a native field's `validity`. */
  @Method()
  async getValidity(): Promise<ValidityState> {
    return this.internals.validity;
  }

  componentWillLoad() {
    this.initialValue = this.value;
    this.showValue();
  }

  componentDidLoad() {
    this.syncFormState();
    this.applyReferences();
  }

  componentDidUpdate() {
    this.syncFormState();
    this.applyReferences();
  }

  componentDidRender() {
    if (!this.open) return;
    this.activate();
    this.reposition();
    if (this.focusOnOpen) {
      this.focusOnOpen = false;
      const calendar = this.calendarEl;
      calendar?.componentOnReady().then(() => calendar.focusDate());
    }
  }

  disconnectedCallback() {
    this.deactivate();
  }

  @Watch('disabled')
  disabledChanged(disabled: boolean) {
    if (disabled) this.setOpen(false);
  }

  @Listen('scroll', { target: 'window', capture: true })
  @Listen('resize', { target: 'window' })
  handleViewportChange() {
    if (this.open) this.reposition();
  }

  @Watch('value')
  @Watch('locale')
  @Watch('mode')
  valueChanged(next?: string | null, previous?: string | null) {
    // A reflected attribute coming back as null is the same empty value, not a new one.
    if (this.settingValue || (next ?? '') === (previous ?? '')) return;
    this.showValue();
  }

  formResetCallback() {
    this.value = this.initialValue;
    this.showValue();
    this.setOpen(false);
  }

  formDisabledCallback(disabled: boolean) {
    this.ancestorDisabled = disabled;
  }

  private get isDisabled() {
    return this.disabled || this.ancestorDisabled;
  }

  private get isRange() {
    return this.mode === 'range';
  }

  /** A time goes with one date; a range ignores `time`. */
  private get hasTime() {
    return this.time && !this.isRange;
  }

  /** The date and the time as one value, or nothing until both are there. */
  private compose(date: PlainDate | null, time: string): string | undefined {
    return date && TIME.test(time) ? `${toIso(date)}T${time}` : undefined;
  }

  private get localeName() {
    return resolveLocale(this.el, this.locale);
  }

  private get ends(): Record<End, PlainDate | null> {
    if (this.isRange) return parseRange(this.value);
    if (this.hasTime) return { start: this.pendingDate, end: null };
    return { start: parseIso(this.value), end: null };
  }

  private applyReferences() {
    const named = this.isRange ? this.el.shadowRoot?.querySelector('.ss-date-picker__field') : this.inputs.start;
    applyLabelledBy(this.el, named, this.labelledBy);
    applyDescribedBy(this.el, this.inputs.start, this.describedBy);
  }

  /** Shows the value in the locale's numeric form and forgets any unfinished typing. */
  private showValue() {
    if (this.hasTime) {
      const [date, time] = (this.value ?? '').split('T');
      this.pendingDate = parseIso(date);
      this.timeText = this.pendingDate && time && TIME.test(time) ? time : '';
    }
    const { start, end } = this.ends;
    const locale = this.localeName;
    this.text = { start: start ? formatNumeric(start, locale) : '', end: end ? formatNumeric(end, locale) : '' };
    this.bad = { start: false, end: false };
  }

  /**
   * Writes the value and reports it, every time it changes. In range mode the
   * detail carries whichever ends exist; whether the range is complete and in
   * order is the field's validity, not the event's.
   */
  private setValue(next: string | undefined) {
    if ((next ?? '') === (this.value ?? '')) return;
    this.settingValue = true;
    this.value = next;
    this.settingValue = false;
    if (!this.isRange) {
      this.ssChange.emit({ xId: this.xId, value: next ?? '' });
      return;
    }
    const { start, end } = parseRange(next);
    this.ssChange.emit({ xId: this.xId, value: next ?? '', start: start ? toIso(start) : undefined, end: end ? toIso(end) : undefined });
  }

  /** Reads one input's text: empty clears that end, a date sets it, anything else clears it and is kept and marked. */
  private commit(end: End) {
    const typed = this.text[end].trim();
    const date = typed ? parseTyped(typed, this.localeName) : null;
    // Text that is not a date empties that end, as a native date input does, and is kept for the person to fix.
    this.bad = { ...this.bad, [end]: !!typed && !date };
    const ends = { ...this.ends, [end]: date };
    if (this.isRange) {
      const both = ends.start || ends.end ? `${ends.start ? toIso(ends.start) : ''}/${ends.end ? toIso(ends.end) : ''}` : undefined;
      this.setValue(both);
    } else if (this.hasTime) {
      this.pendingDate = date;
      this.setValue(this.compose(date, this.timeText));
    } else {
      this.setValue(date ? toIso(date) : undefined);
    }
    if (date) this.text = { ...this.text, [end]: formatNumeric(date, this.localeName) };
  }

  private outOfBounds(date: PlainDate | null): 'rangeUnderflow' | 'rangeOverflow' | null {
    if (!date) return null;
    const min = parseIso(this.min);
    const max = parseIso(this.max);
    if (min && compare(date, min) < 0) return 'rangeUnderflow';
    if (max && compare(date, max) > 0) return 'rangeOverflow';
    return null;
  }

  /** The first thing wrong with the field, in the order a native date input reports it. */
  private get problem(): { flag: keyof ValidityStateFlags; message: string; unfinished?: boolean } | null {
    const { start, end } = this.ends;
    if (this.bad.start || this.bad.end) return { flag: 'badInput', message: this.badInputMessage };
    if (!start && !end) {
      if (!this.required) return null;
      const probe = document.createElement('input');
      probe.required = true;
      return { flag: 'valueMissing', message: probe.validationMessage };
    }
    if (this.hasTime && !!start !== !!this.timeText) return { flag: 'customError', message: this.incompleteTimeMessage, unfinished: true };
    for (const date of [start, end]) {
      const flag = this.outOfBounds(date);
      if (flag) return { flag, message: this.boundsMessage(flag) };
    }
    if (this.isRange && (!start || !end || compare(start, end) > 0)) return { flag: 'customError', message: this.incompleteRangeMessage, unfinished: true };
    if ([start, end].some(date => date && this.isDateDisabled?.(toIso(date)))) return { flag: 'customError', message: this.unavailableMessage };
    return null;
  }

  /** The browser's own words for a date outside min or max, from a detached date input. */
  private boundsMessage(flag: 'rangeUnderflow' | 'rangeOverflow'): string {
    const probe = document.createElement('input');
    probe.type = 'date';
    if (flag === 'rangeUnderflow') {
      probe.min = this.min!;
      probe.value = '0001-01-01';
    } else {
      probe.max = this.max!;
      probe.value = '9999-12-31';
    }
    return probe.validationMessage;
  }

  private syncFormState() {
    if (!('setFormValue' in this.internals)) return;
    const { start, end } = this.ends;
    if (this.isRange) {
      const data = new FormData();
      if (this.name) [start, end].forEach(date => date && data.append(this.name!, toIso(date)));
      this.internals.setFormValue(start || end ? data : null);
    } else if (this.hasTime) {
      this.internals.setFormValue(this.compose(start, this.timeText) ?? '');
    } else {
      this.internals.setFormValue(start ? toIso(start) : '');
    }
    const problem = this.problem;
    if (problem) this.internals.setValidity({ [problem.flag]: true }, problem.message, this.inputs.start);
    else this.internals.setValidity({});
  }

  private setOpen(open: boolean, focus?: 'input' | 'toggle') {
    if (open && (this.isDisabled || this.readonly)) return;
    if (this.open !== open) {
      this.open = open;
      this.focusOnOpen = open;
      if (!open) this.deactivate();
    }
    if (focus === 'input') this.inputs.start?.focus();
    if (focus === 'toggle') this.toggleEl?.focus();
  }

  private activate() {
    if (this.releaseDismiss || !this.fieldEl || !this.popupEl) return;
    this.releaseResize = onResize([this.fieldEl, this.popupEl], () => this.reposition());
    this.releaseDismiss = onDismiss(this.el, {
      onDismiss: reason => {
        // The calendar takes this Escape to drop an unfinished range or leave its month and year grids; the next one closes.
        if (reason === 'escape' && (this.calendarEl?.hasAttribute('data-pending') || this.calendarEl?.hasAttribute('data-view'))) return;
        this.setOpen(false, reason === 'escape' ? 'toggle' : undefined);
      },
    });
  }

  private deactivate() {
    this.releaseDismiss?.();
    this.releaseDismiss = undefined;
    this.releaseResize?.();
    this.releaseResize = undefined;
  }

  private reposition() {
    if (!this.open || !this.fieldEl || !this.popupEl) return;
    anchorTo(this.fieldEl, this.popupEl, { placement: 'bottom', align: 'start', offset: OFFSET, padding: EDGE_PADDING });
  }

  /** The calendar's choice becomes the field's: its own event stops here, and the picker reports the change. */
  private handlePick = (event: CustomEvent<SsCalendarChangeEvent>) => {
    event.stopPropagation();
    if (this.hasTime) {
      // The day changes; the time stays, and is asked for next when missing.
      const date = parseIso(event.detail.value);
      this.pendingDate = date;
      this.bad = { start: false, end: false };
      this.text = { ...this.text, start: date ? formatNumeric(date, this.localeName) : '' };
      this.setValue(this.compose(date, this.timeText));
      this.setOpen(false);
      (this.timeText ? this.inputs.start : this.timeEl)?.focus();
      return;
    }
    this.setValue(event.detail.value);
    this.showValue();
    this.setOpen(false, 'input');
  };

  private handleTime = (event: Event) => {
    this.timeText = (event.target as HTMLInputElement).value;
    this.setValue(this.compose(this.pendingDate, this.timeText));
  };

  private handleFocusIn = () => {
    this.editing = true;
  };

  /**
   * Focus going nowhere is often the calendar redrawing the day that held it,
   * as a key moves to another month; the calendar focuses the new day straight
   * after. So that case is judged a task later, by where focus ended up.
   */
  private handleFocusOut = (event: FocusEvent) => {
    const to = event.relatedTarget as Node | null;
    if (to && (this.el.contains(to) || this.el.shadowRoot?.contains(to))) return;
    if (to) return this.leave();
    setTimeout(() => {
      if (!this.el.matches(':focus-within')) this.leave();
    });
  };

  private leave() {
    this.editing = false;
    this.setOpen(false);
  }

  /** The calendar's month is its own business: the picker owns the month it shows. */
  private stopMonthChange = (event: Event) => event.stopPropagation();

  private handleInputKeyDown(event: KeyboardEvent, end: End) {
    if (event.key === 'Enter') this.commit(end);
    if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.setOpen(true);
    }
  }

  /** Missing values wait for the form; a range still waiting for its end waits for focus to leave. */
  private get showsInvalid() {
    const problem = this.problem;
    if (this.invalid) return true;
    if (!problem || problem.flag === 'valueMissing') return false;
    return !(problem.unfinished && this.editing);
  }

  private getClasses() {
    const b = 'ss-date-picker';
    return {
      [b]: true,
      [`${b}--${this.size}`]: true,
      [`${b}--${this.color}`]: true,
      [`${b}--${this.appearance}`]: true,
      [`${b}--range`]: this.isRange,
      [`${b}--open`]: this.open,
      [`${b}--disabled`]: this.isDisabled,
      [`${b}--invalid`]: this.showsInvalid,
      [`${b}--full-width`]: this.fullWidth,
    };
  }

  private renderInput(end: End) {
    return (
      <input
        ref={el => (this.inputs[end] = el)}
        id={end === 'start' ? this.xId : undefined}
        class={{ 'ss-date-picker__input': true, [`ss-date-picker__input--${end}`]: this.isRange }}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={this.text[end]}
        placeholder={this.placeholder ?? placeholderFor(this.localeName)}
        aria-label={this.isRange ? (end === 'start' ? this.startLabel : this.endLabel) : undefined}
        aria-invalid={this.bad[end] || this.showsInvalid ? 'true' : undefined}
        aria-required={this.required ? 'true' : undefined}
        disabled={this.isDisabled}
        readOnly={this.readonly}
        onInput={event => (this.text = { ...this.text, [end]: (event.target as HTMLInputElement).value })}
        onChange={() => this.commit(end)}
        onKeyDown={event => this.handleInputKeyDown(event, end)}
      />
    );
  }

  render() {
    return (
      <div class={this.getClasses()} onFocusin={this.handleFocusIn} onFocusout={this.handleFocusOut}>
        <div class="ss-date-picker__field" ref={el => (this.fieldEl = el)} role={this.isRange ? 'group' : undefined} style={resolveInlineStyles(this.inlineStyles)}>
          {this.renderInput('start')}
          {this.isRange && (
            <span class="ss-date-picker__separator" aria-hidden="true">
              –
            </span>
          )}
          {this.isRange && this.renderInput('end')}
          {this.hasTime && (
            <input
              ref={el => (this.timeEl = el)}
              class="ss-date-picker__input ss-date-picker__time"
              type="time"
              step={this.timeStep}
              value={this.timeText}
              aria-label={this.timeLabel}
              aria-invalid={this.showsInvalid ? 'true' : undefined}
              aria-required={this.required ? 'true' : undefined}
              disabled={this.isDisabled}
              readOnly={this.readonly}
              onInput={this.handleTime}
              onChange={this.handleTime}
            />
          )}
          <button
            type="button"
            ref={el => (this.toggleEl = el)}
            class="ss-date-picker__toggle"
            aria-label={this.openLabel}
            aria-haspopup="dialog"
            aria-expanded={this.open ? 'true' : 'false'}
            disabled={this.isDisabled || this.readonly}
            onClick={() => this.setOpen(!this.open)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <rect x="2" y="3" width="12" height="11" rx="1.5" />
              <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
            </svg>
          </button>
        </div>
        <div class="ss-date-picker__popup" ref={el => (this.popupEl = el)} role="dialog" aria-label={this.openLabel} hidden={!this.open}>
          {/* Rendered only while open, so an unfinished range never outlives the popup. */}
          {this.open && (
            <ss-calendar
              ref={el => (this.calendarEl = el)}
              value={this.hasTime ? (this.pendingDate ? toIso(this.pendingDate) : undefined) : this.value}
              mode={this.mode}
              min={this.min}
              max={this.max}
              isDateDisabled={this.isDateDisabled}
              firstDayOfWeek={this.firstDayOfWeek}
              locale={this.localeName}
              today={this.today}
              previousMonthLabel={this.previousMonthLabel}
              nextMonthLabel={this.nextMonthLabel}
              months={this.months}
              chooseMonthLabel={this.chooseMonthLabel}
              chooseYearLabel={this.chooseYearLabel}
              previousYearLabel={this.previousYearLabel}
              nextYearLabel={this.nextYearLabel}
              previousYearsLabel={this.previousYearsLabel}
              nextYearsLabel={this.nextYearsLabel}
              onSsChange={this.handlePick}
              onSsMonthChange={this.stopMonthChange}
            />
          )}
        </div>
      </div>
    );
  }
}
