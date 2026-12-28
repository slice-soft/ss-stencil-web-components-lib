import { Component, h, Prop } from '@stencil/core';
import { type Language, parseLanguages, sameLanguage } from '../../../utils/languages';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

/**
 * Links to the same page in other languages, as a small segmented control.
 *
 * Switching language is navigation, so every language is a real link: an
 * `<a>` with its `href`, `hreflang` and `lang` (so a screen reader reads each
 * label in its own language), and `aria-current="true"` on the language the
 * page is in. The links sit in a list inside a `<nav>` named by
 * `accessibility-label`.
 *
 * The languages are data, `languages`: a property (an array) or an attribute
 * (a JSON array) of `{ code, label, href }`. The component draws the links
 * itself, so they carry its look; slotted links could not be styled. With no
 * valid language it renders nothing, so no empty landmark is announced.
 */
@Component({
  tag: 'ss-language-switcher',
  styleUrl: 'ss-language-switcher.scss',
  shadow: true,
})
export class SsLanguageSwitcher {
  /** Id applied to the nav element. */
  @Prop() xId?: string;
  /** The languages, `{ code, label, href }` each: an array, or a JSON array as an attribute. */
  @Prop() languages: Language[] | string = [];
  /** Code of the language the page is in. */
  @Prop() current?: string;
  /** Accessible name of the navigation. */
  @Prop() accessibilityLabel: string = 'Language';
  /** Inline CSS styles applied to the nav element. */
  @Prop() inlineStyles?: InlineStyles;

  render() {
    const b = 'ss-language-switcher';
    const languages = parseLanguages(this.languages);
    // No languages, no landmark: an empty navigation is still announced.
    if (!languages.length) return null;
    return (
      <nav id={this.xId} class={b} aria-label={this.accessibilityLabel} style={resolveInlineStyles(this.inlineStyles)}>
        <ul class={`${b}__list`}>
          {languages.map(({ code, label, href }) => {
            const current = sameLanguage(code, this.current);
            return (
              <li class={`${b}__entry`}>
                <a class={{ [`${b}__item`]: true, [`${b}__item--current`]: current }} href={href} hreflang={code} lang={code} aria-current={current ? 'true' : undefined}>
                  {label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }
}
