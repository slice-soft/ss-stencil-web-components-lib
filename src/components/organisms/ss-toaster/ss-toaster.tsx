import { Component, Element, Event, EventEmitter, h, Method, Prop, Watch } from '@stencil/core';
import { nextId } from '../../../utils/id';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';
import type { AlertColor } from '../../molecules/ss-alert/ss-alert';

export type ToasterPlacement = 'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end';

/** Why a toast from `show()` closed: its clock, the reader, its action, or a newer toast past `max`. */
export type ToastShowCloseReason = 'timeout' | 'dismiss' | 'action' | 'overflow';

/** What `show()` puts in the toast; `ss-toast`'s defaults apply to anything left out. */
export type ToastOptions = {
  message?: string;
  heading?: string;
  color?: AlertColor;
  duration?: number;
  dismissible?: boolean;
  dismissLabel?: string;
  /** Label of a button in the toast, such as Undo; pressing it closes the toast with `action`. */
  action?: string;
  xId?: string;
};

/** A toast shown from code: how it closed, and a way to close it. */
export type ToastHandle = { id: string; closed: Promise<ToastShowCloseReason>; dismiss: () => void };

/** A toast from `show()` closed: its handle's id, and why. */
export type SsToastCloseEvent = { id: string; reason: ToastShowCloseReason };

/**
 * The detail of `ss-toast`'s `ssOpenChange`, restated: importing the type from
 * ss-toast makes the generated components.d.ts import it twice, the second
 * time as `SsToastOpenChangeEvent1`.
 */
type OpenChange = { open: boolean; reason: ToastShowCloseReason };

type Entry = { el: HTMLSsToastElement; resolve: (reason: ToastShowCloseReason) => void; done: boolean };

/** The longest a toast waits for its exit before it is removed anyway. */
const EXIT_CAP = 3000;

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Settles once a closed toast's exit has played.
 *
 * `open` reaches the attribute, and so the exit transition, only on the
 * toast's next render, which comes after the close that started this; read
 * too early, there is nothing to wait for and the toast vanishes mid-stack.
 * Endless animations (a busy button's spinner) are not waited for, and
 * nothing waits longer than EXIT_CAP.
 */
async function afterExit(el: HTMLElement): Promise<void> {
  for (let tries = 0; el.hasAttribute('open') && tries < 20; tries++) await wait(10);
  await wait(0);
  const exits = (el.getAnimations?.({ subtree: true }) ?? []).filter(animation => animation.effect?.getTiming().iterations !== Infinity);
  await Promise.race([Promise.all(exits.map(animation => animation.finished.catch(() => undefined))), wait(EXIT_CAP)]);
}

/**
 * The corner of the screen toasts appear in.
 *
 * It pins its toasts to one corner, above everything else, and stacks them in
 * the order they were added. It is a named region, so a screen reader user can
 * jump to the notifications and back again. The announcement itself comes from
 * each toast's own live region, which is why the toaster sets no `aria-live`:
 * a live region inside another announces the same message twice.
 *
 * The region ignores the pointer, so its empty area never blocks the page under
 * it; the toasts take the pointer back.
 *
 * Shadow rather than scoped, because toasts are added after the toaster has
 * rendered — that is the whole point of it. A scoped component only moves its
 * children into the slot when it renders, so a toast appended later stayed a
 * direct child of the host, in the page flow, instead of in the fixed corner.
 * A shadow root slots a child the moment it is added.
 *
 * Toasts can also come from code: `show()` builds one, keeps at most `max`
 * of its own open, and removes each from the DOM once it has closed and played
 * its exit. Toasts written in HTML are left as they are.
 *
 * @slot - The `ss-toast` elements.
 */
@Component({
  tag: 'ss-toaster',
  styleUrl: 'ss-toaster.scss',
  shadow: true,
})
export class SsToaster {
  @Element() el!: HTMLElement;

  /** Id applied to the region. */
  @Prop() xId?: string;
  /** Corner of the viewport the toasts are pinned to. */
  @Prop() placement: ToasterPlacement = 'bottom-end';
  /** Accessible name for the region, which is what a screen reader lists it as. */
  @Prop() accessibilityLabel: string = 'Notifications';
  /** Inline CSS styles applied to the region. */
  @Prop() inlineStyles?: InlineStyles;
  /** Most toasts from `show()` open at once; the oldest closes with `overflow`. Below 1, no limit. */
  @Prop() max: number = 5;

  /**
   * Emitted once for each toast from `show()` as it closes, whatever closed it:
   * its clock, the reader, its action, `max`, its handle, or its removal.
   * `ss-toast`'s own `ssOpenChange` covers only the clock and the reader.
   */
  @Event() ssToastClose: EventEmitter<SsToastCloseEvent>;

  /** The toasts `show()` made and that have not finished, oldest first. */
  private entries = new Map<string, Entry>();
  private observer?: MutationObserver;
  /** Where focus was before it entered the toaster, to give it back when the toast holding it closes. */
  private focusOrigin?: HTMLElement;

  @Watch('max')
  maxChanged() {
    this.enforceMax();
  }

  /** Shows a toast built from `options` and returns a handle to it. */
  @Method()
  async show(options: ToastOptions = {}): Promise<ToastHandle> {
    const id = nextId('ss-toast');
    const el = document.createElement('ss-toast');
    Object.assign(el, {
      xId: options.xId,
      heading: options.heading,
      ...(options.color !== undefined && { color: options.color }),
      ...(options.duration !== undefined && { duration: options.duration }),
      ...(options.dismissible !== undefined && { dismissible: options.dismissible }),
      ...(options.dismissLabel !== undefined && { dismissLabel: options.dismissLabel }),
      open: true,
    });
    // A text node, not textContent: with experimentalSlotFixes a scoped host's textContent setter can parse markup.
    el.append(document.createTextNode(options.message ?? ''));

    if (options.action) {
      const action = document.createElement('ss-button');
      Object.assign(action, { slot: 'actions', label: options.action, size: 'sm', appearance: 'outline' });
      action.setAttribute('slot', 'actions');
      action.addEventListener('ssClick', () => this.close(id, 'action'));
      el.append(action);
    }

    let resolve!: Entry['resolve'];
    const closed = new Promise<ToastShowCloseReason>(done => (resolve = done));
    this.entries.set(id, { el, resolve, done: false });
    el.addEventListener('ssOpenChange', (event: Event) => {
      const { open, reason } = (event as CustomEvent<OpenChange>).detail;
      if (!open) this.finish(id, reason);
    });

    this.watchRemovals();
    this.el.append(el);
    this.enforceMax();
    return { id, closed, dismiss: () => this.close(id, 'dismiss') };
  }

  connectedCallback() {
    this.el.addEventListener('focusin', this.handleFocusIn);
    this.el.addEventListener('ssOpenChange', this.handleOpenChange);
  }

  /**
   * Leaving the page settles every open toast as dismissed. A move (removed and
   * added again in one task) is not leaving, so the check waits a microtask.
   */
  disconnectedCallback() {
    this.el.removeEventListener('focusin', this.handleFocusIn);
    this.el.removeEventListener('ssOpenChange', this.handleOpenChange);
    this.observer?.disconnect();
    this.observer = undefined;
    queueMicrotask(() => {
      if (this.el.isConnected) {
        if (this.entries.size) this.watchRemovals();
        return;
      }
      Array.from(this.entries.keys()).forEach(id => this.finish(id, 'dismiss'));
    });
  }

  private handleFocusIn = (event: FocusEvent) => {
    const from = event.relatedTarget as HTMLElement | null;
    if (from && !this.el.contains(from)) this.focusOrigin = from;
  };

  /** A toast written in HTML closing by itself also hands focus back. */
  private handleOpenChange = (event: Event) => {
    const { open } = (event as CustomEvent<OpenChange>).detail;
    if (!open && event.target instanceof HTMLElement) this.returnFocus(event.target);
  };

  /** Focus inside a closing toast would fall to the body once it hides; it goes back where it came from. */
  private returnFocus(toast: HTMLElement) {
    if (!toast.matches(':focus-within')) return;
    const origin = this.focusOrigin;
    if (origin?.isConnected) origin.focus();
  }

  /** Closes a toast from the toaster's side; setting `open` emits nothing, so the entry is finished here. */
  private close(id: string, reason: ToastShowCloseReason) {
    const entry = this.entries.get(id);
    if (!entry || entry.done) return;
    entry.el.open = false;
    this.finish(id, reason);
  }

  /** Resolves once, then removes the toast after its exit has played. */
  private finish(id: string, reason: ToastShowCloseReason) {
    const entry = this.entries.get(id);
    if (!entry || entry.done) return;
    entry.done = true;
    this.returnFocus(entry.el);
    entry.resolve(reason);
    this.entries.delete(id);
    this.ssToastClose.emit({ id, reason });
    afterExit(entry.el).then(() => entry.el.remove());
  }

  private enforceMax() {
    if (!(this.max >= 1)) return;
    const open = Array.from(this.entries.keys());
    open.slice(0, Math.max(0, open.length - this.max)).forEach(id => this.close(id, 'overflow'));
  }

  /** A toast the shell removes itself still settles its handle. */
  private watchRemovals() {
    if (this.observer) return;
    this.observer = new MutationObserver(() => {
      this.entries.forEach((entry, id) => !entry.el.isConnected && this.finish(id, 'dismiss'));
    });
    this.observer.observe(this.el, { childList: true });
  }

  render() {
    return (
      <section
        id={this.xId}
        class={{ 'ss-toaster': true, [`ss-toaster--${this.placement}`]: true }}
        style={resolveInlineStyles(this.inlineStyles)}
        aria-label={this.accessibilityLabel}
      >
        <slot />
      </section>
    );
  }
}
