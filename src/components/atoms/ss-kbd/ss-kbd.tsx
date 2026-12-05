import { Component, h, Prop } from '@stencil/core';
import { parseKeys } from '../../../utils/keys';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type KbdSize = 'sm' | 'md' | 'lg';

/**
 * A key, or a shortcut of several keys, drawn as key caps.
 *
 * The text comes from the default slot, or from `keys`, which draws one cap per
 * key with `separator` between them. It renders `<kbd>` elements: a shortcut is
 * a `<kbd>` holding one `<kbd>` per key, as HTML describes key combinations, so
 * the semantics stay native. The separator is text, so a screen reader reads
 * "Ctrl plus K".
 *
 * `pressed` draws the cap pushed down, for live demos.
 *
 * @slot - The key's text, when `keys` is not set.
 */
@Component({
  tag: 'ss-kbd',
  styleUrl: 'ss-kbd.scss',
  shadow: true,
})
export class SsKbd {
  /** Id applied to the rendered root. */
  @Prop() xId?: string;
  /** A shortcut such as `Ctrl+K`, drawn as one cap per key. When set, slotted text is ignored. */
  @Prop() keys?: string;
  /** Text drawn between the keys of a shortcut. */
  @Prop() separator: string = '+';
  /** Size of the caps: sm, md or lg. */
  @Prop() size: KbdSize = 'md';
  /** Draws the caps pushed down. */
  @Prop() pressed: boolean = false;
  /** Inline CSS styles applied to the root. */
  @Prop() inlineStyles?: InlineStyles;

  private renderKeys(keys: string[]) {
    return keys.flatMap((key, i) => [i > 0 && <span class="ss-kbd__separator">{this.separator}</span>, <kbd class="ss-kbd__key">{key}</kbd>]);
  }

  render() {
    const keys = parseKeys(this.keys);
    const b = 'ss-kbd';
    return (
      <kbd id={this.xId} class={{ [b]: true, [`${b}--${this.size}`]: true, [`${b}--pressed`]: this.pressed }} style={resolveInlineStyles(this.inlineStyles)}>
        {keys.length ? (
          this.renderKeys(keys)
        ) : (
          <kbd class="ss-kbd__key">
            <slot />
          </kbd>
        )}
      </kbd>
    );
  }
}
