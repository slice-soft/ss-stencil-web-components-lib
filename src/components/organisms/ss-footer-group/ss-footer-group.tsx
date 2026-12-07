import { Component, Element, h, Prop } from '@stencil/core';
import { observeChildren } from '../../../utils/children';

/**
 * One column of footer links under a label: "Product", "Company", "Legal".
 *
 * Announced as a group named by its label. The `ss-link` children stack, and
 * take the quiet `muted` color and the small size unless they set their own.
 *
 * @slot - `ss-link` children.
 */
@Component({
  tag: 'ss-footer-group',
  styleUrl: 'ss-footer-group.scss',
  shadow: true,
})
export class SsFooterGroup {
  @Element() el!: HTMLElement;

  /** The column's label, shown above the links; also the group's accessible name. */
  @Prop() label?: string;

  private stopObserving?: () => void;

  componentDidLoad() {
    this.syncLinks();
    this.stopObserving = observeChildren(this.el, () => this.syncLinks());
  }

  componentDidUpdate() {
    this.syncLinks();
  }

  disconnectedCallback() {
    this.stopObserving?.();
  }

  /** Only a link that did not choose its own color or size is given one. */
  private syncLinks() {
    Array.from(this.el.querySelectorAll('ss-link'))
      .filter(link => link.closest('ss-footer-group') === this.el)
      .forEach(link => {
        if (!link.hasAttribute('color')) link.setAttribute('color', 'muted');
        if (!link.hasAttribute('size')) link.setAttribute('size', 'sm');
      });
  }

  render() {
    return (
      <div class="ss-footer-group" role="group" aria-labelledby={this.label ? 'label' : undefined}>
        {this.label && (
          <p id="label" class="ss-footer-group__label">
            {this.label}
          </p>
        )}
        <div class="ss-footer-group__links">
          <slot />
        </div>
      </div>
    );
  }
}
