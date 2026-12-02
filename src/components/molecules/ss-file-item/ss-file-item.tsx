import { Component, Element, Event, EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { formatBytes } from '../../../utils/bytes';
import { slotHasContent } from '../../../utils/slot';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type FileStatus = 'queued' | 'uploading' | 'done' | 'error';

export interface SsFileItemRemoveEvent {
  xId?: string;
}

/**
 * One file in a list: its name and size, how its upload is going, and a way
 * to take it out.
 *
 * It only shows. The shell uploads, sets `status` and `progress` as it goes,
 * and removes the item when `ssRemove` asks to; it also renders the list
 * around the items (`<ul>` or `role="list"`).
 *
 * A picture can show itself: `preview` takes a URL the shell made (an object
 * URL from `URL.createObjectURL(file)`, or the uploaded file's address) and
 * draws it as a thumbnail in place of the icon. Generating it, and revoking an
 * object URL once the item is gone, is the shell's. A preview that cannot load
 * falls back to the icon.
 *
 * @slot icon - A file type icon. Default: a generic file.
 */
@Component({
  tag: 'ss-file-item',
  styleUrl: 'ss-file-item.scss',
  shadow: true,
})
export class SsFileItem {
  @Element() el!: HTMLElement;

  /** Id applied to the root element. */
  @Prop() xId?: string;
  /** The file name. */
  @Prop() name?: string;
  /** The size in bytes; formatted in the page's language. */
  @Prop() size?: number;
  /** Where the file is: waiting, uploading, uploaded, or failed. */
  @Prop() status: FileStatus = 'queued';
  /** Upload progress from 0 to 100, while uploading. Absent: indeterminate. */
  @Prop() progress?: number;
  /** A line under the name; the error text when `status` is `error`. */
  @Prop() message?: string;
  /** Draws a button that asks to remove the file. */
  @Prop() removable: boolean = false;
  /** Name of the remove button, followed by the file name. Translate it. */
  @Prop() removeLabel: string = 'Remove';
  /** Status words, read with the name. Translate them. */
  @Prop() queuedLabel: string = 'Queued';
  @Prop() uploadingLabel: string = 'Uploading';
  @Prop() doneLabel: string = 'Uploaded';
  @Prop() errorLabel: string = 'Failed';
  /** URL of a thumbnail drawn in place of the icon, such as an object URL of the picture. Decorative: the name says what it is. */
  @Prop() preview?: string;
  /** Inline CSS styles applied to the root element. */
  @Prop() inlineStyles?: InlineStyles;

  /** Emitted when the remove button is pressed. The item stays until the shell removes it. */
  @Event() ssRemove: EventEmitter<SsFileItemRemoveEvent>;

  /** What the live region says: set only when the status changes to done or error, never on first render. */
  @State() announcement = '';
  @State() hasIcon = false;
  /** The current `preview` failed to load; the icon shows instead. */
  @State() previewFailed = false;

  @Watch('preview')
  previewChanged() {
    this.previewFailed = false;
  }

  @Watch('status')
  announce(status: FileStatus, previous: FileStatus) {
    if (status === previous) return;
    if (status === 'done') this.announcement = `${this.doneLabel}: ${this.name ?? ''}`;
    else if (status === 'error') this.announcement = `${this.errorLabel}: ${this.name ?? ''}${this.message ? `. ${this.message}` : ''}`;
    else this.announcement = '';
  }

  @Watch('message')
  announceMessage() {
    if (this.status === 'error' && this.announcement) this.announce('error', 'uploading');
  }

  private get statusLabel(): string {
    return { queued: this.queuedLabel, uploading: this.uploadingLabel, done: this.doneLabel, error: this.errorLabel }[this.status] ?? this.queuedLabel;
  }

  private get locale(): string | undefined {
    return this.el.closest('[lang]')?.getAttribute('lang') || document.documentElement.lang || undefined;
  }

  private renderStatusIcon() {
    if (this.status === 'done')
      return (
        <svg class="ss-file-item__glyph" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12l5 5L20 7" />
        </svg>
      );
    if (this.status === 'error')
      return (
        <svg class="ss-file-item__glyph" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 7v6M12 17v.01" />
        </svg>
      );
    return null;
  }

  private renderIcon() {
    return (
      <span class="ss-file-item__icon" aria-hidden="true">
        <slot name="icon" onSlotchange={event => (this.hasIcon = slotHasContent(event))}>
          <svg class="ss-file-item__file" viewBox="0 0 24 24">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
          </svg>
        </slot>
      </span>
    );
  }

  render() {
    const size = formatBytes(this.size, this.locale);
    const visibleStatus = this.status === 'done' || this.status === 'error';

    return (
      <div id={this.xId} class={`ss-file-item ss-file-item--${this.status}`} style={resolveInlineStyles(this.inlineStyles)}>
        {this.preview && !this.previewFailed ? (
          <img class="ss-file-item__preview" src={this.preview} alt="" decoding="async" onError={() => (this.previewFailed = true)} />
        ) : (
          this.renderIcon()
        )}
        <span class="ss-file-item__body">
          <span class="ss-file-item__line">
            <span class="ss-file-item__name" title={this.name}>
              {this.name}
            </span>
            {size && <span class="ss-file-item__size">{size}</span>}
          </span>
          {this.status === 'uploading' && <ss-progress class="ss-file-item__progress" size="xs" value={this.progress} label={this.name ?? this.uploadingLabel} />}
          {this.message && <span class="ss-file-item__message">{this.message}</span>}
        </span>
        {visibleStatus && <span class="ss-file-item__state">{this.renderStatusIcon()}</span>}
        <span class="ss-file-item__status">{this.statusLabel}</span>
        {this.removable && (
          <ss-button
            class="ss-file-item__remove"
            label="×"
            accessibilityLabel={`${this.removeLabel} ${this.name ?? ''}`.trim()}
            size="sm"
            color="secondary"
            appearance="ghost"
            shape="circle"
            oneClick={false}
            onClick={() => this.ssRemove.emit({ xId: this.xId })}
          />
        )}
        <span class="ss-file-item__live" aria-live="polite">
          {this.announcement}
        </span>
      </div>
    );
  }
}
