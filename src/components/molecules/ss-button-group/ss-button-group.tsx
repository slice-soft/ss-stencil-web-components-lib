import { Component, Element, h, Prop } from '@stencil/core';
import { BlockJoinSide, JoinSide } from '../../../types/join';
import { Size } from '../../../types/size';
import { Variant } from '../../../types/variant';
import type { ButtonAppearance } from '../../atoms/ss-button/ss-button';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type ButtonGroupOrientation = 'horizontal' | 'vertical';

/**
 * Presents a set of related actions as one group: a size, a color, `disabled`
 * and `fullWidth` set once for every button, and an accessible name for the set.
 * Each button keeps its own `appearance`.
 *
 * With `attached`, the buttons become one segmented control. The seam is made
 * by telling each button which of its corners meet a neighbour, through `join`,
 * because `ss-button` renders into its own shadow root and no wrapper can reach
 * a border radius in there. A row joins on inline sides (`start`/`end`), a
 * vertical group on block sides (`block-start`/`block-end`).
 *
 * With `value`, the button whose own `value` matches is marked `current`:
 * drawn filled, and announced as the current page (a link) or as pressed (a
 * button). A language switch is a group of links with the locale as `value`.
 *
 * @slot - The `ss-button` children. Other elements are laid out but not coordinated.
 */
@Component({
  tag: 'ss-button-group',
  styleUrl: 'ss-button-group.scss',
  shadow: true,
})
export class SsButtonGroup {
  @Element() el!: HTMLElement;

  /** Id applied to the rendered container. */
  @Prop() xId?: string;
  /** Accessible name for the set of actions. */
  @Prop() accessibilityLabel?: string;
  /** Lays the actions out in a row, or stacks them. */
  @Prop() orientation: ButtonGroupOrientation = 'horizontal';
  /** Size shared by every button. */
  @Prop() size?: Size;
  /** Color shared by every button. */
  @Prop() color?: Variant;
  /** Appearance shared by every button. */
  @Prop() appearance?: ButtonAppearance;
  /** Marks the button whose `value` matches as the current one. */
  @Prop() value?: string;
  /** Joins the buttons into one segmented control, in a row or a column. */
  @Prop() attached: boolean = false;
  /** Disables every button in the group. */
  @Prop() disabled: boolean = false;
  /** Expands the group, and its buttons, to the full width of the container. */
  @Prop() fullWidth: boolean = false;
  /** Inline CSS styles applied to the container. */
  @Prop() inlineStyles?: InlineStyles;

  componentDidLoad() {
    this.syncButtons();
  }

  componentDidUpdate() {
    this.syncButtons();
  }

  /** The buttons this group marked, so it clears only its own marks. */
  private marked = new WeakSet<HTMLElement>();

  private get buttons(): HTMLElement[] {
    return Array.from(this.el.querySelectorAll<HTMLElement>('ss-button')).filter(button => button.closest('ss-button-group') === this.el);
  }

  /**
   * Only what the group was actually given is forwarded, so a button that sets
   * its own color to stand out from its neighbours keeps it.
   */
  private syncButtons() {
    const buttons = this.buttons;

    buttons.forEach((button, index) => {
      const props = button as unknown as Record<string, unknown>;
      if (this.size !== undefined) props.size = this.size;
      if (this.color !== undefined) props.color = this.color;
      if (this.appearance !== undefined) props.appearance = this.appearance;
      if (this.value !== undefined) {
        props.current = props.value === this.value;
        this.marked.add(button);
      } else if (this.marked.has(button)) {
        props.current = undefined;
        this.marked.delete(button);
      }
      if (this.disabled) props.disabled = true;
      if (this.fullWidth) props.fullWidth = true;
      props.join = this.joinFor(index, buttons.length);
    });
  }

  /** A lone button has no neighbour, so nothing about it is flattened. */
  private joinFor(index: number, total: number): JoinSide | BlockJoinSide | undefined {
    if (!this.attached || total < 2) return undefined;
    const prefix = this.orientation === 'vertical' ? 'block-' : '';
    if (index === 0) return `${prefix}end` as JoinSide | BlockJoinSide;
    if (index === total - 1) return `${prefix}start` as JoinSide | BlockJoinSide;
    return `${prefix}both` as JoinSide | BlockJoinSide;
  }

  private getClasses() {
    const b = 'ss-button-group';
    return {
      [b]: true,
      [`${b}--${this.orientation}`]: true,
      [`${b}--full-width`]: this.fullWidth,
      [`${b}--disabled`]: this.disabled,
      [`${b}--attached`]: this.attached,
    };
  }

  render() {
    return (
      <div id={this.xId} class={this.getClasses()} style={resolveInlineStyles(this.inlineStyles)} role="group" aria-label={this.accessibilityLabel}>
        <slot />
      </div>
    );
  }
}
