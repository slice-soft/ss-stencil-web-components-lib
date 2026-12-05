import { Component, Element, h, Prop, State } from '@stencil/core';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type MarqueeDirection = 'left' | 'right';

/** Marks the light-DOM element that holds the copies. */
const CLONE_ATTR = 'data-ss-marquee-clone';
/** More copies than this would mean a group a few pixels wide; it is not worth the nodes. */
const MAX_COPIES = 20;

/**
 * A strip of items that runs sideways in a loop, such as a row of names and
 * versions.
 *
 * The items come from the default slot. For a seamless loop the strip repeats
 * them: the copies are made in the page, in one element the component adds
 * after the items (`data-ss-marquee-clone`), so the page's own styles reach
 * them as they reach the items. That element is `aria-hidden` and `inert`, so
 * the items are read and focused once, and its copies carry no `id`. It is
 * rebuilt when the items change, and is never something to edit.
 *
 * It runs at `speed` pixels a second towards `direction`, and stops:
 * - while hovered (`pause-on-hover`, on by default) or while it holds focus;
 * - while `paused` is set, for a page that offers its own pause button;
 * - while it is off screen;
 * - under `prefers-reduced-motion`, where the copies are hidden and the
 *   strip scrolls by hand instead.
 *
 * The edges fade over `marquee.fade-width`. It moves with `translate`, so it
 * must not hold a floating panel (a dropdown or a popover): the moving strip
 * would become the panel's containing block.
 *
 * @slot - The items.
 */
@Component({
  tag: 'ss-marquee',
  styleUrl: 'ss-marquee.scss',
  shadow: true,
})
export class SsMarquee {
  @Element() el!: HTMLElement;

  /** Id applied to the rendered root. */
  @Prop() xId?: string;
  /** Speed in pixels per second. */
  @Prop() speed: number = 50;
  /** Which way the items move. */
  @Prop() direction: MarqueeDirection = 'left';
  /** Stops the strip while the pointer is over it. */
  @Prop() pauseOnHover: boolean = true;
  /** Stops the strip, for a page that offers its own pause control. */
  @Prop() paused: boolean = false;
  /** Inline CSS styles applied to the root. */
  @Prop() inlineStyles?: InlineStyles;

  /** Width of one run of the items plus the gap after it: how far one loop moves. */
  @State() distance = 0;
  @State() offscreen = false;

  private group?: HTMLElement;
  private copies = 0;
  private resize?: ResizeObserver;
  private intersection?: IntersectionObserver;
  private mutation?: MutationObserver;

  componentDidLoad() {
    if (typeof ResizeObserver !== 'undefined') {
      this.resize = new ResizeObserver(() => this.measure());
      this.resize.observe(this.el);
      if (this.group) this.resize.observe(this.group);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      this.intersection = new IntersectionObserver(entries => {
        const entry = entries[entries.length - 1];
        if (entry) this.offscreen = !entry.isIntersecting;
      });
      this.intersection.observe(this.el);
    }
    if (typeof MutationObserver !== 'undefined') {
      this.mutation = new MutationObserver(records => {
        // Changes the component makes to its own copies are not the page's.
        if (records.every(record => this.ownChange(record))) return;
        this.copies = 0;
        this.measure();
      });
      this.mutation.observe(this.el, { childList: true, characterData: true, subtree: true, attributes: true });
    }
    this.measure();
  }

  disconnectedCallback() {
    this.resize?.disconnect();
    this.intersection?.disconnect();
    this.mutation?.disconnect();
    this.resize = this.intersection = this.mutation = undefined;
  }

  connectedCallback() {
    // Moved in the page: observers were dropped on disconnect.
    if (this.group && !this.resize) this.componentDidLoad();
  }

  /** A mutation inside the copies, or the copies' holder being added or moved, or the host's own attributes. */
  private ownChange(record: MutationRecord): boolean {
    if (record.target === this.el) {
      if (record.type === 'attributes') return true;
      const moved = [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)];
      return moved.every(node => node.nodeType === 1 && (node as Element).hasAttribute(CLONE_ATTR));
    }
    const node = record.target;
    const element = node.nodeType === 1 ? (node as Element) : node.parentElement;
    return !!element?.closest(`[${CLONE_ATTR}]`);
  }

  private get items(): Node[] {
    return Array.from(this.el.childNodes).filter(node => !(node.nodeType === 1 && (node as Element).hasAttribute(CLONE_ATTR)));
  }

  private measure() {
    if (!this.group) return;
    const groupWidth = this.group.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(this.group.parentElement!).columnGap) || 0;
    const width = this.el.getBoundingClientRect().width;
    const copies = groupWidth > 0 ? Math.min(MAX_COPIES, Math.max(1, Math.ceil(width / (groupWidth + gap)))) : 0;
    if (copies !== this.copies) this.writeCopies(copies);
    const distance = groupWidth > 0 ? Math.round((groupWidth + gap) * 100) / 100 : 0;
    if (distance !== this.distance) this.distance = distance;
  }

  /** Rebuilds the light-DOM element holding `count` copies of the items. */
  private writeCopies(count: number) {
    this.copies = count;
    let holder = this.el.querySelector<HTMLElement>(`:scope > [${CLONE_ATTR}]`);
    if (!holder) {
      holder = document.createElement('span');
      holder.setAttribute(CLONE_ATTR, '');
      holder.setAttribute('slot', 'clone');
      holder.setAttribute('aria-hidden', 'true');
      holder.setAttribute('inert', '');
      holder.style.display = 'contents';
    }
    const fragment = document.createDocumentFragment();
    const items = this.items;
    for (let i = 0; i < count; i++) {
      for (const item of items) {
        const copy = item.cloneNode(true);
        if (copy.nodeType === 1) {
          const element = copy as Element;
          element.removeAttribute('id');
          element.querySelectorAll('[id]').forEach(child => child.removeAttribute('id'));
        }
        fragment.append(copy);
      }
    }
    holder.replaceChildren(fragment);
    // Last among the host's children, so a framework's own nodes stay in order before it.
    if (holder.parentNode !== this.el || this.el.lastChild !== holder) this.el.append(holder);
  }

  render() {
    const b = 'ss-marquee';
    const duration = this.distance && this.speed > 0 ? this.distance / this.speed : 0;
    return (
      <div
        id={this.xId}
        class={{
          [b]: true,
          [`${b}--${this.direction}`]: true,
          [`${b}--running`]: duration > 0,
          [`${b}--paused`]: this.paused || this.offscreen,
          [`${b}--pause-on-hover`]: this.pauseOnHover,
        }}
        style={{ ...resolveInlineStyles(this.inlineStyles), '--_distance': `${this.distance}px`, '--_duration': `${duration}s` }}
      >
        <div class="ss-marquee__track">
          <div class="ss-marquee__group" ref={el => (this.group = el)}>
            <slot />
          </div>
          <div class="ss-marquee__group ss-marquee__group--clone" aria-hidden="true">
            <slot name="clone" />
          </div>
        </div>
      </div>
    );
  }
}
