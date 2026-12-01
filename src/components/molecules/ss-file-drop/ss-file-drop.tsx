import { Component, Element, Event, EventEmitter, h, Prop, State } from '@stencil/core';
import { type RejectReason, sortFiles } from '../../../utils/files';
import { slotHasContent } from '../../../utils/slot';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export interface SsFilesSelectedEvent {
  xId?: string;
  files: File[];
  rejected: { file: File; reason: RejectReason }[];
}

/**
 * A zone to drop files on, or to pick them from the device.
 *
 * It only reports. It keeps no list: each drop or pick emits
 * `ssFilesSelected` with the files to take and the ones refused, and the zone
 * is empty again. Size limits, uploads and the list of files (`ss-file-item`)
 * are the shell's.
 *
 * @slot icon - Shown above the instructions.
 * @slot - The instructions, such as "Drop files here or".
 */
@Component({
  tag: 'ss-file-drop',
  styleUrl: 'ss-file-drop.scss',
  shadow: true,
})
export class SsFileDrop {
  @Element() el!: HTMLElement;

  private input?: HTMLInputElement;
  private zone?: HTMLElement;

  /** Id applied to the zone. */
  @Prop() xId?: string;
  /** The files to take, as on `<input accept>`: extensions, MIME types, wildcards. Absent: any file. */
  @Prop() accept?: string;
  /** Takes several files. Otherwise the first accepted file is taken and the rest refused. */
  @Prop() multiple: boolean = false;
  /** Takes no files. */
  @Prop() disabled: boolean = false;
  /** Text of the button that opens the picker. Translate it. */
  @Prop() buttonLabel: string = 'Choose files';
  /** Inline CSS styles applied to the zone. */
  @Prop() inlineStyles?: InlineStyles;

  /** Emitted once per drop or pick that brought any file; detail holds the files taken and the files refused, with why. */
  @Event() ssFilesSelected: EventEmitter<SsFilesSelectedEvent>;

  @State() dragging = false;
  @State() hasIcon = false;

  private report(given: File[]) {
    const { files, rejected } = sortFiles(given, this.accept, this.multiple);
    if (files.length || rejected.length) this.ssFilesSelected.emit({ xId: this.xId, files, rejected });
  }

  private openPicker = () => {
    if (!this.disabled) this.input?.click();
  };

  private handleZoneClick = (event: MouseEvent) => {
    // The button opens the picker itself.
    if (event.composedPath().some(node => (node as Element).tagName === 'SS-BUTTON')) return;
    this.openPicker();
  };

  private handleChange = () => {
    if (!this.input) return;
    this.report(Array.from(this.input.files ?? []));
    // Picking the same file again must report it again.
    this.input.value = '';
  };

  private handleDragEnter = (event: DragEvent) => {
    event.preventDefault();
    if (!this.disabled) this.dragging = true;
  };

  private handleDragOver = (event: DragEvent) => {
    // Without this the browser opens the file instead of dropping it here.
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = this.disabled ? 'none' : 'copy';
    if (!this.disabled) this.dragging = true;
  };

  private handleDragLeave = (event: DragEvent) => {
    const to = event.relatedTarget as Node | null;
    if (to && (this.zone?.contains(to) || this.el.contains(to))) return;
    this.dragging = false;
  };

  private handleDrop = (event: DragEvent) => {
    event.preventDefault();
    this.dragging = false;
    if (this.disabled) return;
    this.report(Array.from(event.dataTransfer?.files ?? []));
  };

  render() {
    return (
      <div
        id={this.xId}
        ref={el => (this.zone = el)}
        class={{ 'ss-file-drop': true, 'ss-file-drop--dragging': this.dragging, 'ss-file-drop--disabled': this.disabled }}
        style={resolveInlineStyles(this.inlineStyles)}
        onClick={this.handleZoneClick}
        onDragEnter={this.handleDragEnter}
        onDragOver={this.handleDragOver}
        onDragLeave={this.handleDragLeave}
        onDrop={this.handleDrop}
      >
        <span class={{ 'ss-file-drop__icon': true, 'ss-file-drop__icon--empty': !this.hasIcon }}>
          <slot name="icon" onSlotchange={event => (this.hasIcon = slotHasContent(event))} />
        </span>
        <span class="ss-file-drop__text">
          <slot />
        </span>
        <ss-button label={this.buttonLabel} size="sm" color="secondary" appearance="outline" oneClick={false} disabled={this.disabled} onClick={this.openPicker} />
        <input
          ref={el => (this.input = el)}
          class="ss-file-drop__input"
          type="file"
          accept={this.accept}
          multiple={this.multiple}
          disabled={this.disabled}
          tabindex={-1}
          aria-hidden="true"
          onChange={this.handleChange}
        />
      </div>
    );
  }
}
