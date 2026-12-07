import { Component, Event, EventEmitter, h, Prop, State } from '@stencil/core';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';
import { applyTheme, DEFAULT_THEME_KEY, pageTheme, readStoredTheme, resolveTheme, storeTheme, systemQuery, systemTheme, THEME_ATTRIBUTE, type Theme } from '../../../utils/theme';

export type SsThemeChangeEvent = { theme: Theme; xId?: string };

/**
 * Switches the page between the light and dark themes: it sets `data-theme`
 * on `<html>`, the attribute the design system's dark tokens read, and
 * remembers the choice in localStorage under `storage-key`.
 *
 * With nothing stored, it keeps the theme the page already set, or else
 * follows the system's `prefers-color-scheme`, and keeps following it until
 * someone chooses. Several toggles on a page stay in step: each one watches
 * the attribute.
 *
 * It is announced as a toggle button, pressed when the theme is dark.
 *
 * The toggle runs once the components load, which is after the first paint.
 * To paint the right theme from the start, put this in the `<head>`, before
 * any stylesheet, with the same storage key:
 *
 * ```html
 * <script>
 *   (function () {
 *     var key = 'ss-theme', theme;
 *     try { theme = localStorage.getItem(key); } catch (e) {}
 *     if (theme !== 'light' && theme !== 'dark') theme = document.documentElement.getAttribute('data-theme');
 *     if (theme !== 'light' && theme !== 'dark') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
 *     document.documentElement.setAttribute('data-theme', theme);
 *   })();
 * </script>
 * ```
 */
@Component({
  tag: 'ss-theme-toggle',
  styleUrl: 'ss-theme-toggle.scss',
  shadow: true,
})
export class SsThemeToggle {
  /** Id applied to the button; included in the ssThemeChange detail. */
  @Prop() xId?: string;
  /** localStorage key the choice is kept under. */
  @Prop() storageKey: string = DEFAULT_THEME_KEY;
  /** Accessible name of the toggle; it is pressed when the theme is dark. */
  @Prop() accessibilityLabel: string = 'Dark theme';
  /** Inline CSS styles applied to the button. */
  @Prop() inlineStyles?: InlineStyles;

  @State() theme: Theme = 'light';

  /** Emitted when the toggle changes the theme; detail is `{ theme, xId }`. */
  @Event() ssThemeChange: EventEmitter<SsThemeChangeEvent>;

  private observer?: MutationObserver;
  private query: MediaQueryList | null = null;
  /** Whether the theme follows the system: nothing stored and nothing set by the page at load. */
  private followsSystem = false;

  componentWillLoad() {
    const root = document.documentElement;
    this.followsSystem = !readStoredTheme(this.storageKey) && !pageTheme(root);
    this.theme = resolveTheme(this.storageKey, root);
    applyTheme(this.theme, root);

    this.query = systemQuery();
    this.query?.addEventListener?.('change', this.onSystemChange);

    if (typeof MutationObserver === 'function') {
      this.observer = new MutationObserver(() => {
        const theme = pageTheme(root);
        if (theme && theme !== this.theme) this.theme = theme;
      });
      this.observer.observe(root, { attributes: true, attributeFilter: [THEME_ATTRIBUTE] });
    }
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    this.query?.removeEventListener?.('change', this.onSystemChange);
  }

  private onSystemChange = () => {
    if (!this.followsSystem || readStoredTheme(this.storageKey)) return;
    this.theme = systemTheme();
    applyTheme(this.theme);
  };

  private toggle = () => {
    const theme: Theme = this.theme === 'dark' ? 'light' : 'dark';
    this.followsSystem = false;
    this.theme = theme;
    applyTheme(theme);
    storeTheme(this.storageKey, theme);
    this.ssThemeChange.emit({ theme, xId: this.xId });
  };

  render() {
    const dark = this.theme === 'dark';
    return (
      <button
        id={this.xId}
        type="button"
        class={{ 'ss-theme-toggle': true, 'ss-theme-toggle--dark': dark }}
        style={resolveInlineStyles(this.inlineStyles)}
        aria-label={this.accessibilityLabel}
        aria-pressed={String(dark)}
        onClick={this.toggle}
      >
        <svg class="ss-theme-toggle__icon ss-theme-toggle__sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
        <svg class="ss-theme-toggle__icon ss-theme-toggle__moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      </button>
    );
  }
}
