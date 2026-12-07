import { Component, Element, h, Prop, State, Watch } from '@stencil/core';
import { observeVisibility } from '../../../utils/visibility';
import { splitWords } from '../../../utils/words';

export type RevealEffect = 'fade-up' | 'fade' | 'words';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/**
 * Shows its content with a little movement the first time it scrolls into
 * view: `fade-up` rises and fades in, `fade` only fades, and `words` lifts the
 * words of a heading one after another.
 *
 * Nothing is hidden until the component has loaded, so the content stays
 * visible if the script never runs, and nothing moves or hides under
 * `prefers-reduced-motion: reduce`. One IntersectionObserver serves every
 * `ss-reveal` on the page. Duration, curve and distance come from the
 * `reveal.*` tokens.
 *
 * `words` wraps each word of the slotted text in a `span[data-ss-word]` (in
 * the page, so the page's styles still apply to it); elements inside the text,
 * such as an `<em>` or a link, keep their place.
 *
 * @slot - The content to reveal.
 */
@Component({
  tag: 'ss-reveal',
  styleUrl: 'ss-reveal.scss',
  shadow: true,
})
export class SsReveal {
  @Element() el!: HTMLElement;

  /** How the content appears. */
  @Prop() effect: RevealEffect = 'fade-up';
  /** Milliseconds to wait, once in view, before the content starts to appear. */
  @Prop() delay: number = 0;
  /** With `words`, milliseconds between one word and the next. */
  @Prop() stagger: number = 60;
  /** Reveals only the first time; otherwise the content hides again when it leaves the view. */
  @Prop() once: boolean = true;
  /** Share of the content (0–1) that must be in view before it appears. */
  @Prop() threshold: number = 0.15;

  /** Hidden and waiting to be seen: set only once loaded, and never under reduced motion. */
  @State() armed = false;
  @State() shown = false;

  private stop?: () => void;
  private words: HTMLElement[] = [];

  componentWillLoad() {
    if (typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION).matches) return;
    this.arm();
  }

  disconnectedCallback() {
    this.stop?.();
    this.stop = undefined;
  }

  @Watch('effect')
  @Watch('threshold')
  rearm() {
    if (!this.armed) return;
    this.stop?.();
    this.arm();
  }

  private arm() {
    if (this.effect === 'words') {
      this.words = splitWords(this.el);
      this.styleWords(false);
    }
    this.armed = true;
    this.stop = observeVisibility(this.el, this.onVisibility, this.clampedThreshold);
  }

  private get clampedThreshold() {
    const value = Number(this.threshold);
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.15;
  }

  private onVisibility = (visible: boolean) => {
    if (visible === this.shown) return;
    if (!visible && this.once) return;
    this.shown = visible;
    if (this.effect === 'words') this.styleWords(visible);
    if (visible && this.once) {
      this.stop?.();
      this.stop = undefined;
    }
  };

  /**
   * The words are the caller's nodes, outside the shadow root, so their
   * motion is set on each one: the shadow stylesheet cannot reach them.
   */
  private styleWords(shown: boolean) {
    const step = Math.max(0, Number(this.stagger) || 0);
    const delay = Math.max(0, Number(this.delay) || 0);
    this.words.forEach((word, index) => {
      const style = word.style;
      style.display = 'inline-block';
      style.transition = ['opacity', 'translate'].map(property => `${property} var(--ss-reveal-duration) var(--ss-reveal-easing) ${delay + index * step}ms`).join(', ');
      style.opacity = shown ? '' : '0';
      style.translate = shown ? '' : '0 var(--ss-reveal-word-distance)';
    });
  }

  render() {
    const b = 'ss-reveal';
    const moves = this.effect !== 'words';
    return (
      <div
        class={{
          [b]: true,
          [`${b}--${this.effect}`]: true,
          [`${b}--armed`]: this.armed && moves,
          [`${b}--shown`]: this.shown,
        }}
        style={moves ? { transitionDelay: `${Math.max(0, Number(this.delay) || 0)}ms` } : undefined}
      >
        <slot />
      </div>
    );
  }
}
