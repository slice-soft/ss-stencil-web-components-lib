import { Component, Element, h, Prop, State, Watch } from '@stencil/core';
import type { SsDrawerOpenChangeEvent } from '../ss-drawer/ss-drawer';
import type { BarWidth } from '../../../types/width';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type HeaderSolid = 'always' | 'scroll';

const DEFAULT_COLLAPSE_AT = '768px';

/**
 * A site's header: the brand, the navigation and a few actions (a language
 * switch, a theme toggle, a call to action), in one bar.
 *
 * Below `collapse-at` the navigation moves into an `ss-drawer` opened by a
 * menu button, so the section links stay reachable on a phone; the drawer
 * traps focus and hands it back to the button when it closes. A link followed
 * in the drawer closes it. An `ss-nav` in the default slot is turned vertical
 * while it is in the drawer.
 *
 * `sticky` keeps the bar at the top while the page scrolls; `solid="scroll"`
 * leaves it transparent over the top of the page and draws its blurred surface
 * once the page has scrolled. While transparent, the bar and the nav items in
 * it take the `header.transparent-*` colors, made for a header over a dark
 * hero; the menu drawer keeps the nav items' own. The blur is drawn on a layer under the bar, never
 * on the bar itself, which would then become the containing block of the
 * drawer.
 *
 * @slot brand - The logo, as a link home.
 * @slot - The navigation, usually an `ss-nav`.
 * @slot actions - Buttons, a language switch, a theme toggle. They stay in the bar.
 */
@Component({
  tag: 'ss-header',
  styleUrl: 'ss-header.scss',
  shadow: true,
})
export class SsHeader {
  @Element() el!: HTMLElement;

  /** Id applied to the header element. */
  @Prop() xId?: string;
  /** Accessible name for the banner landmark, when the page has more than one. */
  @Prop() accessibilityLabel?: string;
  /** Keeps the bar at the top of the viewport while the page scrolls. */
  @Prop({ reflect: true }) sticky: boolean = false;
  /** When the bar draws its surface: always, or only once the page has scrolled. */
  @Prop() solid: HeaderSolid = 'always';
  /** How wide the bar's content runs: centered at the container width, or `full`, edge to edge with the side padding. */
  @Prop() width: BarWidth = 'contained';
  /** Width below which the navigation moves into a drawer; defaults to the `header.collapse-at` token. */
  @Prop() collapseAt?: string;
  /** Accessible name of the menu button and of the drawer. */
  @Prop() menuLabel: string = 'Menu';
  /** Accessible name of the drawer's close button. */
  @Prop() closeLabel: string = 'Close';
  /** Inline CSS styles applied to the header element. */
  @Prop() inlineStyles?: InlineStyles;

  @State() collapsed = false;
  @State() menuOpen = false;
  @State() scrolled = false;

  private query?: MediaQueryList;
  /** The navs this header turned vertical, so it turns back only those. */
  private turned = new Set<HTMLElement & { orientation?: string }>();

  /** Here, not in `componentWillLoad`: that runs once, and a header moved or reinserted must listen again. */
  connectedCallback() {
    this.watchWidth();
    this.onScroll();
    window.addEventListener('scroll', this.onScroll, { passive: true });
  }

  componentDidRender() {
    this.orientNavs();
  }

  disconnectedCallback() {
    this.query?.removeEventListener?.('change', this.onWidthChange);
    window.removeEventListener('scroll', this.onScroll);
  }

  @Watch('collapseAt')
  watchWidth() {
    this.query?.removeEventListener?.('change', this.onWidthChange);
    if (typeof window.matchMedia !== 'function') return;
    this.query = window.matchMedia(`(width < ${this.breakpoint})`);
    this.query.addEventListener?.('change', this.onWidthChange);
    this.onWidthChange();
  }

  /** The prop, else the token, else the md breakpoint: a media query cannot read a custom property itself. */
  private get breakpoint(): string {
    if (this.collapseAt) return this.collapseAt;
    const token = typeof getComputedStyle === 'function' ? getComputedStyle(this.el).getPropertyValue('--ss-header-collapse-at').trim() : '';
    return token || DEFAULT_COLLAPSE_AT;
  }

  private onWidthChange = () => {
    const collapsed = !!this.query?.matches;
    if (collapsed === this.collapsed) return;
    this.collapsed = collapsed;
    if (!collapsed) this.menuOpen = false;
  };

  private onScroll = () => {
    const scrolled = window.scrollY > 0;
    if (scrolled !== this.scrolled) this.scrolled = scrolled;
  };

  /**
   * The navs in the default slot: a direct child with no `slot` (or `slot=""`)
   * and the navs inside it. Only this header's own children are looked at, so a
   * header that is itself slotted into a layout still finds them.
   */
  private get navs() {
    type Nav = HTMLElement & { orientation?: string };
    const defaults = Array.from(this.el.children).filter(child => !child.getAttribute('slot'));
    return defaults.flatMap(child => {
      const inside = Array.from(child.querySelectorAll<Nav>('ss-nav')).filter(nav => nav.closest('ss-header') === this.el);
      return child.tagName === 'SS-NAV' ? [child as Nav, ...inside] : inside;
    });
  }

  private orientNavs() {
    if (this.collapsed) {
      this.navs.forEach(nav => {
        if (nav.orientation === 'vertical') return;
        nav.orientation = 'vertical';
        this.turned.add(nav);
      });
      return;
    }
    this.turned.forEach(nav => (nav.orientation = 'horizontal'));
    this.turned.clear();
  }

  /** A nav added to the slot does not re-render the header, so it is turned here. */
  private onSlotChange = () => this.orientNavs();

  private toggleMenu = () => {
    this.menuOpen = !this.menuOpen;
  };

  /** Only the drawer's own event: a dropdown or accordion in the menu bubbles the same one through it. */
  private onDrawerChange = (event: CustomEvent<SsDrawerOpenChangeEvent>) => {
    if (event.target !== event.currentTarget) return;
    event.stopPropagation();
    this.menuOpen = event.detail.open;
  };

  /** A link followed from the drawer leaves the menu behind it. */
  private onMenuClick = (event: MouseEvent) => {
    if (!this.menuOpen) return;
    const followed = event.composedPath().some(node => (node as Element).tagName === 'A' && !!(node as HTMLAnchorElement).href);
    if (followed) this.menuOpen = false;
  };

  private renderMenuButton() {
    return (
      <button type="button" class="ss-header__menu-button" aria-label={this.menuLabel} aria-expanded={String(this.menuOpen)} aria-haspopup="dialog" onClick={this.toggleMenu}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
    );
  }

  render() {
    const b = 'ss-header';
    const solid = this.solid !== 'scroll' || this.scrolled;
    return (
      <header
        id={this.xId}
        class={{ [b]: true, [`${b}--solid`]: solid, [`${b}--transparent`]: !solid, [`${b}--collapsed`]: this.collapsed }}
        style={resolveInlineStyles(this.inlineStyles)}
        aria-label={this.accessibilityLabel}
      >
        <div class={{ [`${b}__inner`]: true, [`${b}__inner--full`]: this.width === 'full' }}>
          <div class={`${b}__brand`}>
            <slot name="brand" />
          </div>
          {!this.collapsed && (
            <div class={`${b}__nav`}>
              <slot />
            </div>
          )}
          <div class={`${b}__actions`}>
            <slot name="actions" />
            {this.collapsed && this.renderMenuButton()}
          </div>
        </div>
        {this.collapsed && (
          <ss-drawer
            open={this.menuOpen}
            placement="end"
            size="sm"
            accessibilityLabel={this.menuLabel}
            dismissLabel={this.closeLabel}
            onSsOpenChange={this.onDrawerChange}
            onClick={this.onMenuClick}
          >
            <slot onSlotchange={this.onSlotChange} />
          </ss-drawer>
        )}
      </header>
    );
  }
}
