import { Component, Element, h, Prop, forceUpdate } from '@stencil/core';
import { Size } from '../../../types/size';
import { observeChildren } from '../../../utils/children';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

/**
 * @slot - Label text.
 */
@Component({
  tag: 'ss-label',
  styleUrl: 'ss-label.scss',
  scoped: true,
})
export class SsLabel {
  @Element() el!: HTMLElement;

  /** Id applied to the rendered label element. */
  @Prop() xId?: string;
  /** Id of the form control this label is associated with, set as the for attribute. */
  @Prop() htmlFor?: string;
  /** Label text rendered when no slot content is provided. */
  @Prop() label?: string;
  /** Size of the label. */
  @Prop() size: Size = 'md';
  /** Appends a required marker (*) to the label. */
  @Prop() required: boolean = false;
  /** Applies the disabled styling. */
  @Prop() disabled: boolean = false;
  /** Inline CSS styles applied to the label element. */
  @Prop() inlineStyles?: InlineStyles;

  private getClasses() {
    const b = 'ss-label';
    return {
      [b]: true,
      [`${b}--${this.size}`]: true,
      [`${b}--required`]: this.required,
      [`${b}--disabled`]: this.disabled,
    };
  }

  private get controlId() {
    return this.htmlFor || this.el.getAttribute('for') || undefined;
  }

  private stopChildren?: () => void;
  private loaded = false;

  componentDidLoad() {
    this.loaded = true;
    this.watchChildren();
  }

  /**
   * Children a framework adds after render: see utils/children. Watched from
   * the first load on — the first render moves the caller's nodes itself —
   * and again when the element is moved in the page.
   */
  private watchChildren() {
    this.stopChildren?.();
    this.stopChildren = observeChildren(this.el, () => forceUpdate(this.el));
  }

  connectedCallback() {
    if (this.loaded) this.watchChildren();
  }

  disconnectedCallback() {
    this.stopChildren?.();
    this.stopChildren = undefined;
  }

  render() {
    const labelAttrs = { for: this.controlId };

    return (
      <label id={this.xId} {...labelAttrs} class={this.getClasses()} style={resolveInlineStyles(this.inlineStyles)}>
        <slot>{this.label}</slot>
        {this.required && (
          <span class="ss-label__required" aria-hidden="true">
            *
          </span>
        )}
      </label>
    );
  }
}
