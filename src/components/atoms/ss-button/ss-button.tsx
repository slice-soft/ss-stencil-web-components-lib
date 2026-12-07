import { Component, h, Prop, Event, EventEmitter, State, Element } from '@stencil/core';
import { Variant } from '../../../types/variant';
import { applyDescribedBy } from '../../../utils/a11y';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';
import { BlockJoinSide, JoinSide } from '../../../types/join';
import type { PopupKind } from '../../../types/popup';
import { Size } from '../../../types/size';
import type { LinkTarget } from '../ss-link/ss-link';

export type SsButtonClickEvent = { xId?: string };
export type ButtonAppearance = 'solid' | 'outline' | 'ghost' | 'soft';
/** A variant, or `contrast`: filled with the page's foreground color. */
export type ButtonColor = Variant | 'contrast';
export type ButtonShape = 'rounded' | 'pill' | 'circle' | 'square';
export type ButtonStatus = 'active' | 'disabled' | 'loading';
export type ButtonType = 'button' | 'submit' | 'reset';
export type IconPosition = 'left' | 'right' | 'only';

/**
 * @slot icon - Icon slot (left, right, or icon-only mode).
 */
@Component({
  tag: 'ss-button',
  styleUrl: 'ss-button.scss',
  shadow: true,
})
export class SsButton {
  @Element() el!: HTMLElement;

  private button?: HTMLButtonElement | HTMLAnchorElement;

  /** Id applied to the button element; included in the ssClick detail. */
  @Prop() xId?: string;

  /** Renders a link (`<a>`) styled as the button, for actions that navigate. */
  @Prop() href?: string;
  /** Link target, with `href`. */
  @Prop() target?: LinkTarget;
  /** Link rel, with `href`; defaults to `noopener noreferrer` when target is `_blank`. */
  @Prop() rel?: string;
  /** Link download file name, with `href`: prompts a download instead of navigating. */
  @Prop() download?: string;
  /** Text rendered inside the button when no slot content is provided; also the aria-label fallback. */
  @Prop() label?: string;
  /** Accessible label for screen readers; falls back to label. */
  @Prop() accessibilityLabel?: string;
  /**
   * Flattens the corners on the side that meets a neighbour, so a group can
   * present several controls as one segmented unit. A wrapper sets this rather
   * than reaching into the shadow root, which nothing outside it can style.
   * `block-*` sides do the same for a stacked group.
   */
  @Prop() join?: JoinSide | BlockJoinSide;
  /** Id of the element that describes the button, set as aria-describedby. */
  @Prop() describedBy?: string;
  /**
   * What the button opens, announced as aria-haspopup. Set by `ss-popover` and
   * `ss-dropdown` on their trigger. A button that opens something is not an
   * action that can be sent twice, so it skips the post-click disable: focus
   * handed back to it on close would otherwise land on a disabled control and
   * be lost.
   */
  @Prop() popup?: PopupKind;
  /** Whether what the button controls is open, announced as aria-expanded. Set by whatever it opens. */
  @Prop() expanded?: boolean;
  /**
   * Marks the button as the current one of a set, drawn filled in its color
   * whatever its appearance. A link announces it as `aria-current="page"`, a
   * button as `aria-pressed`. Set by `ss-button-group` from its `value`.
   */
  @Prop() current?: boolean;
  /** Value matched against `ss-button-group`'s `value`; also the native button's value. */
  @Prop() value?: string;
  /** Native button type: button, submit or reset. */
  @Prop() type: ButtonType = 'button';
  /** Disables the button. */
  @Prop() disabled: boolean = false;
  /** Shows the loading state and disables the button. */
  @Prop() loading: boolean = false;
  /** After ssClick fires, button is disabled for disableDuration ms */
  @Prop() oneClick: boolean = true;
  /** Duration in milliseconds of the temporary disabled state (oneClick) or loading feedback after a click. */
  @Prop() disableDuration: number = 1000;
  /** Size of the button. */
  @Prop() size: Size = 'md';
  /** Color of the button: a variant, or `contrast` (the page's foreground color). */
  @Prop() color: ButtonColor = 'primary';
  /** Appearance: solid, outline, ghost or soft (a tint of the color, with a faint border). */
  @Prop() appearance: ButtonAppearance = 'solid';
  /** Inline CSS styles applied to the button element. */
  @Prop() inlineStyles?: InlineStyles;
  /** Shape of the button: rounded, pill, circle or square. */
  @Prop() shape: ButtonShape = 'rounded';
  /** Expands the button to the full width of its container. */
  @Prop() fullWidth: boolean = false;
  /** Button status: active, disabled or loading; disabled and loading also disable the button. */
  @Prop() status: ButtonStatus = 'active';
  /** Position of the icon slot relative to the label: left, right or only (hides the label). */
  @Prop() iconPosition: IconPosition = 'right';

  @State() private isTemporarilyDisabled = false;
  @State() private feedbackStatus?: ButtonStatus;

  private disableTimeout?: ReturnType<typeof setTimeout>;
  private statusTimeout?: ReturnType<typeof setTimeout>;

  /** Emitted when the button is clicked while enabled; detail is `{ xId }`. */
  @Event() ssClick: EventEmitter<SsButtonClickEvent>;

  componentDidLoad() {
    applyDescribedBy(this.el, this.button, this.describedBy);
  }

  componentDidUpdate() {
    applyDescribedBy(this.el, this.button, this.describedBy);
  }

  disconnectedCallback() {
    this.clearDisableTimeout();
    this.clearStatusTimeout();
  }

  private get currentStatus(): ButtonStatus {
    if (this.loading) return 'loading';
    return this.feedbackStatus ?? this.status;
  }

  /** Opens or expands something rather than performing an action. */
  private get isToggle() {
    return !!this.popup || this.expanded !== undefined;
  }

  private get isLink() {
    return this.href !== undefined;
  }

  private get linkRel() {
    if (this.rel) return this.rel;
    return this.target === '_blank' ? 'noopener noreferrer' : undefined;
  }

  private get isDisabled() {
    const status = this.currentStatus;
    return this.disabled || this.isTemporarilyDisabled || status === 'disabled' || status === 'loading';
  }

  private clearDisableTimeout() {
    if (this.disableTimeout !== undefined) {
      clearTimeout(this.disableTimeout);
      this.disableTimeout = undefined;
    }
  }

  private clearStatusTimeout() {
    if (this.statusTimeout !== undefined) {
      clearTimeout(this.statusTimeout);
      this.statusTimeout = undefined;
    }
  }

  private scheduleTemporaryDisable() {
    this.clearDisableTimeout();
    this.isTemporarilyDisabled = true;
    this.disableTimeout = setTimeout(() => {
      this.isTemporarilyDisabled = false;
      this.disableTimeout = undefined;
    }, this.disableDuration);
  }

  private scheduleLoadingFeedback() {
    this.clearStatusTimeout();
    this.feedbackStatus = 'loading';
    this.statusTimeout = setTimeout(() => {
      this.feedbackStatus = undefined;
      this.statusTimeout = undefined;
    }, this.disableDuration);
  }

  private ssClickHandler = (event: MouseEvent) => {
    if (this.isDisabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this.ssClick.emit({ xId: this.xId });
    // A link navigates: there is no repeated submit to guard against.
    if (this.isToggle || this.isLink) return;
    if (this.oneClick) {
      this.scheduleTemporaryDisable();
    } else {
      this.scheduleLoadingFeedback();
    }
  };

  private getClasses() {
    const b = 'ss-button';
    return {
      [b]: true,
      [`${b}--${this.color}`]: true,
      [`${b}--${this.appearance}`]: true,
      [`${b}--${this.size}`]: true,
      [`${b}--${this.shape}`]: true,
      [`${b}--join-${this.join}`]: !!this.join,
      [`${b}--full-width`]: this.fullWidth,
      [`${b}--current`]: !!this.current,
      [`${b}--status-${this.currentStatus}`]: true,
    };
  }

  render() {
    const disabled = this.isDisabled;
    const hasIcon = !!this.el.querySelector('[slot="icon"]');
    const showLeft = hasIcon && (this.iconPosition === 'left' || this.iconPosition === 'only');
    const showRight = hasIcon && this.iconPosition === 'right';
    const showLabel = this.iconPosition !== 'only';

    const content = [
      showLeft && (
        <span class="ss-button__icon ss-button__icon--left">
          <slot name="icon" />
        </span>
      ),
      showLabel && (
        <span class="ss-button__label">
          <slot>{this.label}</slot>
        </span>
      ),
      showRight && (
        <span class="ss-button__icon ss-button__icon--right">
          <slot name="icon" />
        </span>
      ),
    ];
    const shared = {
      'id': this.xId,
      'class': this.getClasses(),
      'style': resolveInlineStyles(this.inlineStyles),
      'aria-busy': this.currentStatus === 'loading',
      'aria-label': this.accessibilityLabel || this.label,
      'aria-describedby': this.describedBy,
      'onClick': this.ssClickHandler,
    };

    if (this.isLink) {
      // A disabled link drops its href, so it neither navigates nor takes
      // focus; role keeps it a link (an <a> without href has no role).
      return (
        <a
          {...shared}
          ref={el => (this.button = el)}
          href={disabled ? undefined : this.href}
          target={this.target}
          rel={this.linkRel}
          download={this.download}
          role={disabled ? 'link' : undefined}
          aria-current={this.current ? 'page' : undefined}
          aria-disabled={disabled ? 'true' : undefined}
          tabindex={disabled ? -1 : undefined}
        >
          {content}
        </a>
      );
    }

    return (
      <button
        {...shared}
        ref={el => (this.button = el)}
        type={this.type}
        value={this.value}
        disabled={disabled}
        aria-disabled={disabled.toString()}
        aria-pressed={this.current === undefined ? undefined : String(this.current)}
        aria-haspopup={this.popup}
        aria-expanded={this.expanded === undefined ? undefined : String(this.expanded)}
        tabindex={disabled ? -1 : 0}
      >
        {content}
      </button>
    );
  }
}
