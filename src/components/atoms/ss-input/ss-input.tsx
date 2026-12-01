import { AttachInternals, Component, Element, h, Prop, State, Event, EventEmitter, Watch } from '@stencil/core';
import { applyDescribedBy, applyLabelledBy } from '../../../utils/a11y';
import { onResize } from '../../../utils/position';
import { slotHasContent } from '../../../utils/slot';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';
import { JoinSide } from '../../../types/join';
import { Size } from '../../../types/size';
import { Variant } from '../../../types/variant';
import { InputAppearance, SsInputValueEvent } from '../../../types/control-events';

export type SsInputType = 'text' | 'password' | 'email' | 'number' | 'url' | 'tel' | 'search' | 'date' | 'time' | 'datetime-local' | 'month' | 'week' | 'file' | 'hidden';

@Component({
  tag: 'ss-input',
  styleUrl: 'ss-input.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class SsInput {
  private input?: HTMLInputElement;

  /**
   * Form association for the host element. The rendered input lives in this
   * component's shadow root, where a surrounding form cannot see it, so the
   * host mirrors its value and validity instead.
   */
  @Element() el!: HTMLElement;

  @AttachInternals() internals: ElementInternals;

  /** Set by an ancestor fieldset through formDisabledCallback. */
  @State() ancestorDisabled: boolean = false;

  /** The value as typed, so the clear button shows only while there is one. */
  @State() current: string = '';

  @Watch('value')
  valueChanged(value?: string) {
    this.current = value ?? '';
  }

  componentWillLoad() {
    this.current = this.value ?? '';
  }

  /** Which of the start and end slots hold content. */
  @State() filled = { start: false, end: false };

  private startEl?: HTMLElement;
  private endEl?: HTMLElement;
  private stopMeasuring?: () => void;

  /** Id applied to the native input; also included in event details. */
  @Prop() xId?: string;
  /** Name of the native input for form submission. */
  @Prop() name?: string;
  /** Native input type. */
  @Prop() type: SsInputType = 'text';
  /** Color of the input. */
  @Prop() color: Variant = 'primary';
  /** Current value of the input; also the value restored on form reset. */
  @Prop() value?: string;
  /** Placeholder text shown when the input is empty. */
  @Prop() placeholder?: string;
  /** Disables the input. */
  @Prop() disabled: boolean = false;
  /** Makes the input read-only. */
  @Prop() readonly: boolean = false;
  /** Marks the input as required for form validation. */
  @Prop() required: boolean = false;
  /** Applies error styling and sets aria-invalid without changing native validity. */
  @Prop() invalid: boolean = false;
  /** Native autocomplete attribute of the input. */
  @Prop() autocomplete?: string;
  /** Minimum value for numeric and date inputs. */
  @Prop() min?: string;
  /** Maximum value for numeric and date inputs. */
  @Prop() max?: string;
  /** Step granularity for numeric and date inputs. */
  @Prop() step?: string;
  /** Minimum number of characters allowed. */
  @Prop() minLength?: number;
  /** Maximum number of characters allowed. */
  @Prop() maxLength?: number;
  /** Accessible label for screen readers. */
  @Prop() accessibilityLabel?: string;
  /** Id of the element that labels the input, set as aria-labelledby. */
  @Prop() labelledBy?: string;
  /** Id of the element that describes the input, set as aria-describedby. */
  @Prop() describedBy?: string;
  /** Inline CSS styles applied to the input element. */
  @Prop() inlineStyles?: InlineStyles;
  /** Size of the input. */
  @Prop() size: Size = 'md';
  /** Expands the input to the full width of its container. */
  @Prop() fullWidth: boolean = false;
  /**
   * Flattens the corners on the side that meets a neighbour, so a group can
   * present several controls as one segmented unit. A wrapper sets this rather
   * than reaching into the shadow root, which nothing outside it can style.
   */
  @Prop() join?: JoinSide;
  /** Appearance of the input. */
  @Prop() appearance: InputAppearance = 'solid';
  /** Shows a button that empties the field while it has a value. It is a pointer affordance, out of the tab order; Escape does not clear. */
  @Prop() clearable: boolean = false;
  /** Accessible name of the clear button. */
  @Prop() clearLabel: string = 'Clear';

  /** Emitted on native input events; detail contains xId and value. */
  @Event() ssInput: EventEmitter<SsInputValueEvent>;
  /** Emitted on native change events; detail contains xId and value. */
  @Event() ssChange: EventEmitter<SsInputValueEvent>;
  /** Emitted on native invalid events; detail contains xId and value. */
  @Event() ssInvalid: EventEmitter<SsInputValueEvent>;
  /** Emitted when the input gains focus; detail is the native FocusEvent. */
  @Event() ssFocus: EventEmitter<FocusEvent>;
  /** Emitted when the input loses focus; detail is the native FocusEvent. */
  @Event() ssBlur: EventEmitter<FocusEvent>;

  private get isDisabled() {
    return this.disabled || this.ancestorDisabled;
  }

  componentDidLoad() {
    this.stopMeasuring = onResize([this.startEl, this.endEl], () => this.measureSlots());
    this.measureSlots();
    this.syncFormState();
    applyLabelledBy(this.el, this.input, this.labelledBy);
    applyDescribedBy(this.el, this.input, this.describedBy);
  }

  componentDidUpdate() {
    this.measureSlots();
    this.syncFormState();
    applyLabelledBy(this.el, this.input, this.labelledBy);
    applyDescribedBy(this.el, this.input, this.describedBy);
  }

  disconnectedCallback() {
    this.stopMeasuring?.();
    this.stopMeasuring = undefined;
  }

  connectedCallback() {
    // Moved in the document: disconnecting stopped the measuring.
    if (!this.stopMeasuring && this.startEl) this.stopMeasuring = onResize([this.startEl, this.endEl], () => this.measureSlots());
  }

  /**
   * The input makes room for what sits inside its edges: its inline padding
   * grows by each filled slot's measured width (read by the stylesheet as
   * --_start and --_end), so a unit or a domain wider than an icon never covers
   * the text. Written straight onto the input, outside the render cycle, as the
   * width can change without a render (a font loading, the slotted text
   * changing).
   */
  private measureSlots() {
    if (!this.input) return;
    for (const [name, el] of [
      ['--_start', this.startEl],
      ['--_end', this.endEl],
    ] as const) {
      const width = el?.offsetWidth ?? 0;
      if (width) this.input.style.setProperty(name, `${width}px`);
      else this.input.style.removeProperty(name);
    }
  }

  private trackSlot(name: 'start' | 'end') {
    return (event: Event) => {
      const has = slotHasContent(event);
      if (this.filled[name] !== has) this.filled = { ...this.filled, [name]: has };
    };
  }

  /** Restores the value the input was rendered with, as a native input does. */
  formResetCallback() {
    if (this.input) this.input.value = this.value ?? '';
    this.current = this.value ?? '';
    this.syncFormState();
  }

  /** Fired when an ancestor fieldset is disabled or re-enabled. */
  formDisabledCallback(disabled: boolean) {
    this.ancestorDisabled = disabled;
  }

  /**
   * Copies the rendered input's value and native validity onto the host, so the
   * surrounding form submits the value and reports the same constraint failures
   * it would report for a plain input. The input is passed as the validation
   * anchor so the browser points its message at the visible control.
   */
  private syncFormState() {
    // `ElementInternals` needs a polyfill in older browsers, and Stencil's
    // spec-test DOM does not implement it at all, so form association is
    // verified in the e2e suite. The check uses `in` rather than reading the
    // property: the spec DOM's stand-in logs every property it is asked for.
    if (!this.input || !('setFormValue' in this.internals)) return;
    this.internals.setFormValue(this.input.value);
    this.internals.setValidity(this.input.validity, this.input.validationMessage, this.input);
  }

  private getClasses() {
    const b = 'ss-input';
    return {
      [b]: true,
      [`${b}--${this.color}`]: true,
      [`${b}--${this.appearance}`]: true,
      [`${b}--join-${this.join}`]: !!this.join,
      [`${b}--${this.size}`]: true,
      [`${b}--full-width`]: this.fullWidth,
      [`${b}--disabled`]: this.isDisabled,
      [`${b}--readonly`]: this.readonly,
      [`${b}--invalid`]: this.invalid,
      [`${b}--has-start`]: this.filled.start,
      [`${b}--has-end`]: this.filled.end || this.showClear,
    };
  }

  private emitValue(ev: Event) {
    return { xId: this.xId, value: (ev.target as HTMLInputElement).value };
  }

  private get showClear() {
    return this.clearable && !!this.current && !this.isDisabled && !this.readonly;
  }

  /** Empties the field as typing would, and keeps focus in it. */
  private clear = () => {
    if (!this.input) return;
    this.input.value = '';
    this.current = '';
    this.syncFormState();
    const detail = { xId: this.xId, value: '' };
    this.ssInput.emit(detail);
    this.ssChange.emit(detail);
    this.input.focus();
  };

  private handleInput = (ev: Event) => {
    this.current = (ev.target as HTMLInputElement).value;
    this.syncFormState();
    this.ssInput.emit(this.emitValue(ev));
  };

  private handleChange = (ev: Event) => {
    this.syncFormState();
    this.ssChange.emit(this.emitValue(ev));
  };

  render() {
    return (
      <div class={{ 'ss-input__field': true, [`ss-input__field--${this.size}`]: true, 'ss-input__field--full-width': this.fullWidth }}>
        <span class="ss-input__start" ref={el => (this.startEl = el)}>
          <slot name="start" onSlotchange={this.trackSlot('start')} />
        </span>
        <input
          ref={el => (this.input = el)}
          id={this.xId}
          name={this.name}
          type={this.type}
          class={this.getClasses()}
          style={resolveInlineStyles(this.inlineStyles)}
          disabled={this.isDisabled}
          readOnly={this.readonly}
          required={this.required}
          aria-invalid={this.invalid ? 'true' : undefined}
          aria-label={this.accessibilityLabel}
          aria-labelledby={this.labelledBy}
          aria-describedby={this.describedBy}
          autoComplete={this.autocomplete}
          min={this.min}
          max={this.max}
          step={this.step}
          minLength={this.minLength}
          maxLength={this.maxLength}
          placeholder={this.placeholder}
          value={this.value}
          onInput={this.handleInput}
          onChange={this.handleChange}
          onInvalid={ev => this.ssInvalid.emit(this.emitValue(ev))}
          onFocus={ev => this.ssFocus.emit(ev)}
          onBlur={ev => this.ssBlur.emit(ev)}
        />
        <span class="ss-input__end" ref={el => (this.endEl = el)}>
          <slot name="end" onSlotchange={this.trackSlot('end')} />
          {this.showClear && (
            <button type="button" class="ss-input__clear" tabindex={-1} aria-label={this.clearLabel} onPointerDown={ev => ev.preventDefault()} onClick={this.clear}>
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          )}
        </span>
      </div>
    );
  }
}
