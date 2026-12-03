import { Component, Element, Event, EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { nextId } from '../../../utils/id';
import { onResize } from '../../../utils/position';
import { type InlineStyles, resolveInlineStyles } from '../../../utils/style';

export type TableRow = Record<string, unknown>;
export type TableSortDirection = 'ascending' | 'descending';
export type TableAlign = 'start' | 'center' | 'end';
export type TableSize = 'sm' | 'md' | 'lg';

export interface SsTableColumn {
  /** Property of each row this column shows. */
  key: string;
  /** Header text. */
  label: string;
  /** Whether the header sorts the rows by this column. */
  sortable?: boolean;
  /** Alignment of the header and cells; numbers read best at the end. */
  align?: TableAlign;
  /** Turns a cell's value into the text shown. The row is passed for cells built from several fields. */
  format?: (value: unknown, row: TableRow) => string;
  /**
   * Builds the cell's content: a DOM node (an `ss-badge`, an `ss-button`, any
   * element) or text. Called again only when the value changes, so an element
   * keeps its state across sorting. Wins over `format`; sorting still uses the
   * value.
   */
  render?: (value: unknown, row: TableRow) => Node | string;
  /** Starting width in pixels. Absent: as wide as its content needs. */
  width?: number;
  /** With the table's `resizable-columns`, whether this column can be resized. Defaults to true. */
  resizable?: boolean;
}

/** Emitted when the person finishes resizing a column. */
export interface SsTableColumnResizeEvent {
  xId?: string;
  key: string;
  /** The column's new width, in pixels. */
  width: number;
}

/** Pixels an arrow key moves a column's edge. */
const RESIZE_STEP = 16;

/** Emitted when the selection changes. */
export interface SsTableSelectionEvent {
  xId?: string;
  /** The keys of the selected rows (their `row-key` property, else their position). */
  selected: string[];
}

type Rendered = { value: unknown; out: Node | string };

/** Emitted when a sortable header is pressed. */
export interface SsTableSortEvent {
  xId?: string;
  key: string;
  direction: TableSortDirection;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

const isEmpty = (value: unknown) => value === null || value === undefined || value === '';

/**
 * Natural order: numbers as numbers, dates as dates, and text the way a person
 * reads it, so "Item 2" comes before "Item 10".
 */
function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator.compare(String(a), String(b));
}

/**
 * Rows of data under a row of headers.
 *
 * It is driven by data rather than markup — `columns` and `rows` are set as
 * properties, like `ss-checkbox-group`'s value — because a table's cells are
 * the caller's content, and a scoped component cannot style content slotted
 * into it. Drawing the cells itself is what lets the table look like the rest
 * of the library. The trade is that a cell is text, shaped by a column's
 * `format`.
 *
 * It is a real `<table>`: the caption names it, every header is a column
 * header, and a sortable header is a button inside the header cell, with the
 * sort order stated on the cell as `aria-sort`. Rows are sorted here unless
 * `manual-sort` is set, in which case the table only reports the request and
 * leaves the order to whoever fetched the rows.
 *
 * A column's `render` puts richer content in its cells — a node built by the
 * caller, most usefully another component of this library, which brings its
 * own styles, so the scoped-styling limit above does not bite. Nodes are built
 * once per row and value and kept, so they survive sorting.
 *
 * With `selectable`, each row starts with a checkbox named after the row, and
 * the header with one that selects every row shown; `selected` holds the keys
 * and `ssSelectionChange` reports them.
 *
 * With `resizable-columns`, each column's edge in the header can be dragged,
 * or focused and moved with the arrow keys: a separator named after the
 * column ("Resize column Name"), stating its width. The first resize fixes
 * every column at the width it had, so only the one being moved changes;
 * `ssColumnResize` reports the width when the drag or key press ends.
 *
 * A table wider than its container scrolls sideways, and only then does its
 * scroll area become a focusable region named after the caption, so a keyboard
 * user can scroll it. A table that fits adds no stop to the tab order.
 *
 * @slot empty - What to show when there are no rows; overrides `empty-text`.
 */
@Component({
  tag: 'ss-table',
  styleUrl: 'ss-table.scss',
  scoped: true,
})
export class SsTable {
  @Element() el!: HTMLElement;

  private tableId = nextId('ss-table');
  private scrollEl?: HTMLElement;
  private releaseResize?: () => void;

  /** Whether the rows are wider than the space they have. */
  @State() overflowing = false;

  /** Id applied to the container; also included in the ssSort detail. */
  @Prop() xId?: string;
  /** The columns, in order. Set as a property. */
  @Prop() columns: SsTableColumn[] = [];
  /** The rows, one object each. Set as a property; never modified. */
  @Prop() rows: TableRow[] = [];
  /** Caption, which is also the table's accessible name. */
  @Prop() caption?: string;
  /** Keeps the caption for assistive technology but hides it from view. */
  @Prop() hideCaption: boolean = false;
  /** Column the rows are sorted by. Updated when a header is pressed, and reflected. */
  @Prop({ mutable: true, reflect: true }) sortKey?: string;
  /** Direction of the sort. Updated when a header is pressed, and reflected. */
  @Prop({ mutable: true, reflect: true }) sortDirection: TableSortDirection = 'ascending';
  /** Reports sort requests without reordering the rows, for data sorted elsewhere. */
  @Prop() manualSort: boolean = false;
  /** Property holding each row's identity, so the rows keep their elements when the order changes. Defaults to position. */
  @Prop() rowKey?: string;
  /** Shades every other row. */
  @Prop() striped: boolean = false;
  /** Keeps the header in view while the rows scroll. Give the table a max-height for it to scroll. */
  @Prop() stickyHeader: boolean = false;
  /** Cell padding. */
  @Prop() size: TableSize = 'md';
  /** Text shown when there are no rows. */
  @Prop() emptyText: string = 'No data';
  /** Inline CSS styles applied to the container. A max-height here makes the rows scroll. */
  @Prop() inlineStyles?: InlineStyles;
  /** Adds a checkbox to each row, and one to the header that selects them all. */
  @Prop() selectable: boolean = false;
  /** Keys of the selected rows (`row-key`, else position). Updated on interaction. */
  @Prop({ mutable: true }) selected: string[] = [];
  /** First word of each row checkbox's name, before the row's first cell ("Select Ada"). Translate it. */
  @Prop() selectRowLabel: string = 'Select';
  /** Name of the header checkbox. Translate it. */
  @Prop() selectAllLabel: string = 'Select all rows';
  /** Lets the person resize the columns by dragging the edge of their header, or with the arrow keys. */
  @Prop() resizableColumns: boolean = false;
  /** First words of each column edge's name, before the column's label ("Resize column Name"). Translate it. */
  @Prop() resizeColumnLabel: string = 'Resize column';

  /**
   * Every column's width in pixels once one has been resized: the table is
   * laid out fixed from then on, so moving one edge moves only that column.
   * `select` is the selection column.
   */
  @State() widths?: Record<string, number>;

  /** Emitted when a sortable header is pressed; detail contains xId, the column key and the direction. */
  @Event() ssSort: EventEmitter<SsTableSortEvent>;
  /** Emitted when the person changes the selection; detail contains xId and the selected keys. */
  @Event() ssSelectionChange: EventEmitter<SsTableSelectionEvent>;
  /** Emitted when the person finishes resizing a column; detail contains xId, the column key and its width in pixels. */
  @Event() ssColumnResize: EventEmitter<SsTableColumnResizeEvent>;

  private tableEl?: HTMLTableElement;
  private drag?: { key: string; pointer: number; from: number; start: number; direction: 1 | -1 };

  /** What each column's `render` built, per row identity and column key. */
  private rendered = new Map<unknown, Map<string, Rendered>>();
  private seen = new Set<unknown>();

  /**
   * The first measurement comes from the observer, which reports once as soon
   * as it starts watching. Measuring here as well changed state inside
   * `componentDidLoad`, which costs a second render on every table and makes
   * Stencil warn about it.
   */
  componentDidLoad() {
    this.releaseResize = onResize([this.scrollEl, this.scrollEl?.firstElementChild], () => this.measure());
  }

  componentDidUpdate() {
    this.measure();
  }

  /** New columns start again from their own widths. */
  @Watch('columns')
  @Watch('selectable')
  columnsChanged() {
    this.widths = undefined;
  }

  /** Rendered content of rows no longer shown is let go. */
  componentDidRender() {
    this.rendered.forEach((_, id) => !this.seen.has(id) && this.rendered.delete(id));
    this.describeEdges();
  }

  /**
   * Before any resize the columns take the width the browser gives them, known
   * only once laid out: each edge states it here, after the render, since a
   * focusable separator has to say where it stands.
   */
  private describeEdges() {
    if (!this.resizableColumns || !this.tableEl) return;
    if (!this.minWidth) this.measureMinWidth();
    const headers = Array.from(this.tableEl.querySelectorAll(':scope > thead > tr > th'));
    headers.forEach(header => {
      const edge = header.querySelector(':scope > .ss-table__resize');
      if (!edge) return;
      edge.setAttribute('aria-valuemin', String(Math.round(this.minWidth)));
      if (!this.widths) edge.setAttribute('aria-valuenow', String(Math.round(header.getBoundingClientRect().width)));
    });
  }

  disconnectedCallback() {
    this.releaseResize?.();
  }

  private measure() {
    if (!this.scrollEl) return;
    const overflowing = this.scrollEl.scrollWidth > this.scrollEl.clientWidth;
    if (overflowing !== this.overflowing) this.overflowing = overflowing;
  }

  private get safeColumns(): SsTableColumn[] {
    return Array.isArray(this.columns) ? this.columns : [];
  }

  /** The rows in the order shown. A copy is sorted; the caller's array is left alone. */
  private get shownRows(): TableRow[] {
    const rows = Array.isArray(this.rows) ? this.rows : [];
    const key = this.sortKey;
    if (this.manualSort || !key || !this.safeColumns.some(column => column.key === key)) return rows;

    const direction = this.sortDirection === 'descending' ? -1 : 1;

    // Empty cells go last whichever way the column is sorted: they are the
    // absence of an answer, not the smallest one.
    return [...rows].sort((a, b) => {
      const left = a[key];
      const right = b[key];
      if (isEmpty(left) || isEmpty(right)) return Number(isEmpty(left)) - Number(isEmpty(right));
      return compare(left, right) * direction;
    });
  }

  private sortBy(key: string) {
    const direction: TableSortDirection = this.sortKey === key && this.sortDirection === 'ascending' ? 'descending' : 'ascending';
    this.sortKey = key;
    this.sortDirection = direction;
    this.ssSort.emit({ xId: this.xId, key, direction });
  }

  private cell(column: SsTableColumn, row: TableRow): string {
    const value = row[column.key];
    if (column.format) return column.format(value, row);
    return isEmpty(value) ? '' : String(value);
  }

  /** A row's identity: its `row-key` value, else the row object itself. */
  private identity(row: TableRow): unknown {
    return this.rowKey ? row[this.rowKey] : row;
  }

  /** A row's key for selection: its `row-key` value, else its position in `rows`. */
  private keyOf(row: TableRow): string {
    if (this.rowKey) return String(row[this.rowKey]);
    return String((Array.isArray(this.rows) ? this.rows : []).indexOf(row));
  }

  /** The column's rendered content, built again only when the value changed. */
  private renderedCell(column: SsTableColumn, row: TableRow): Node | string {
    const id = this.identity(row);
    this.seen.add(id);
    const value = row[column.key];
    const cells = this.rendered.get(id) ?? new Map<string, Rendered>();
    this.rendered.set(id, cells);
    const kept = cells.get(column.key);
    if (kept && Object.is(kept.value, value)) return kept.out;
    const out = column.render!(value, row);
    cells.set(column.key, { value, out });
    return out;
  }

  private renderCell(column: SsTableColumn, row: TableRow) {
    const classes = { 'ss-table__cell': true, [this.alignClass(column)]: true };
    if (!column.render) return <td class={classes}>{this.cell(column, row)}</td>;
    const out = this.renderedCell(column, row);
    if (typeof out === 'string') return <td class={classes}>{out}</td>;
    // A node the caller built: placed by hand, outside the virtual DOM, and moved rather than rebuilt.
    return <td class={{ ...classes, 'ss-table__cell--rendered': true }} ref={el => el && el.firstChild !== out && el.replaceChildren(out)} />;
  }

  private setSelected(selected: string[]) {
    this.selected = selected;
    this.ssSelectionChange.emit({ xId: this.xId, selected });
  }

  private toggleRow(key: string, checked: boolean) {
    const others = (this.selected ?? []).filter(selected => selected !== key);
    this.setSelected(checked ? [...others, key] : others);
  }

  private toggleAll(checked: boolean, rows: TableRow[]) {
    const shown = rows.map(row => this.keyOf(row));
    const others = (this.selected ?? []).filter(key => !shown.includes(key));
    this.setSelected(checked ? [...others, ...shown] : others);
  }

  /** The checkbox's own ssChange stops here: the table reports the selection. */
  private onCheck(event: CustomEvent<{ checked: boolean }>, apply: (checked: boolean) => void) {
    event.stopPropagation();
    apply(event.detail.checked);
  }

  /** The `column-min-width` token in pixels, measured once the table is laid out. */
  private minWidth = 0;

  /** Measures the `column-min-width` token, whatever unit it is written in. */
  private measureMinWidth() {
    const host = this.scrollEl;
    if (!host) return;
    const probe = document.createElement('div');
    probe.style.cssText = 'position: absolute; visibility: hidden; inline-size: var(--ss-table-column-min-width)';
    host.appendChild(probe);
    this.minWidth = probe.getBoundingClientRect().width;
    probe.remove();
  }

  /** Every column's width as laid out now: the first resize starts from these. */
  private freeze(): Record<string, number> {
    if (this.widths) return this.widths;
    const headers = Array.from(this.tableEl?.querySelectorAll(':scope > thead > tr > th') ?? []) as HTMLElement[];
    const keys = [...(this.selectable ? ['select'] : []), ...this.safeColumns.map(column => column.key)];
    const widths: Record<string, number> = {};
    keys.forEach((key, index) => (widths[key] = Math.round(headers[index]?.getBoundingClientRect().width ?? 0)));
    return widths;
  }

  private resize(key: string, width: number) {
    if (!this.minWidth) this.measureMinWidth();
    const widths = this.freeze();
    this.widths = { ...widths, [key]: Math.max(this.minWidth, Math.round(width)) };
  }

  private reportResize(key: string) {
    const width = this.widths?.[key];
    if (width !== undefined) this.ssColumnResize.emit({ xId: this.xId, key, width });
  }

  private canResize(column: SsTableColumn) {
    return this.resizableColumns && column.resizable !== false;
  }

  /** Right-to-left tables grow a column by moving its edge to the left. */
  private get direction(): 1 | -1 {
    return getComputedStyle(this.el).direction === 'rtl' ? -1 : 1;
  }

  private onResizeKeyDown(event: KeyboardEvent, key: string) {
    const step = { ArrowRight: RESIZE_STEP, ArrowLeft: -RESIZE_STEP }[event.key];
    if (!step) return;
    event.preventDefault();
    this.resize(key, this.freeze()[key] + step * this.direction);
    this.reportResize(key);
  }

  private onResizePointerDown(event: PointerEvent, key: string) {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture?.(event.pointerId);
    handle.focus();
    this.drag = { key, pointer: event.pointerId, from: event.clientX, start: this.freeze()[key], direction: this.direction };
  }

  private onResizePointerMove = (event: PointerEvent) => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    this.resize(drag.key, drag.start + (event.clientX - drag.from) * drag.direction);
  };

  private onResizePointerUp = (event: PointerEvent) => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    this.drag = undefined;
    this.reportResize(drag.key);
  };

  /** The width a column is drawn at: the resized one, else the one it starts with. */
  private widthOf(key: string): number | undefined {
    return this.widths?.[key] ?? this.safeColumns.find(column => column.key === key)?.width;
  }

  private alignClass(column: SsTableColumn) {
    return `ss-table__cell--${column.align ?? 'start'}`;
  }

  private renderHeader(column: SsTableColumn) {
    const sorted = this.sortKey === column.key;

    return (
      <th scope="col" class={{ 'ss-table__header': true, [this.alignClass(column)]: true }} aria-sort={column.sortable && sorted ? this.sortDirection : undefined}>
        {column.sortable ? (
          <button type="button" class={{ 'ss-table__sort': true, 'ss-table__sort--active': sorted }} onClick={() => this.sortBy(column.key)}>
            {column.label}
            <span class="ss-table__sort-icon" aria-hidden="true">
              {sorted ? (this.sortDirection === 'ascending' ? '▲' : '▼') : '↕'}
            </span>
          </button>
        ) : (
          column.label
        )}
        {this.canResize(column) && (
          <span
            class="ss-table__resize"
            role="separator"
            aria-orientation="vertical"
            aria-label={`${this.resizeColumnLabel} ${column.label}`}
            aria-valuenow={this.widths?.[column.key]}
            tabindex={0}
            onKeyDown={event => this.onResizeKeyDown(event, column.key)}
            onPointerDown={event => this.onResizePointerDown(event, column.key)}
            onPointerMove={this.onResizePointerMove}
            onPointerUp={this.onResizePointerUp}
            onPointerCancel={this.onResizePointerUp}
          />
        )}
      </th>
    );
  }

  render() {
    const columns = this.safeColumns;
    const rows = this.shownRows;
    const captionId = `${this.tableId}-caption`;
    const selected = new Set(this.selected ?? []);
    const selectedShown = rows.filter(row => selected.has(this.keyOf(row))).length;
    const allSelected = rows.length > 0 && selectedShown === rows.length;
    const someSelected = selectedShown > 0;
    this.seen = new Set();

    return (
      <div
        id={this.xId}
        class={{
          'ss-table': true,
          [`ss-table--${this.size}`]: true,
          'ss-table--striped': this.striped,
          'ss-table--sticky-header': this.stickyHeader,
          'ss-table--resizable': this.resizableColumns,
        }}
        style={resolveInlineStyles(this.inlineStyles)}
      >
        <div
          class="ss-table__scroll"
          ref={el => (this.scrollEl = el)}
          tabindex={this.overflowing ? 0 : undefined}
          role={this.overflowing ? 'region' : undefined}
          aria-labelledby={this.overflowing && this.caption ? captionId : undefined}
        >
          <table
            class={{ 'ss-table__table': true, 'ss-table__table--fixed': !!this.widths }}
            ref={el => (this.tableEl = el)}
            style={this.widths ? { inlineSize: `${Object.values(this.widths).reduce((sum, width) => sum + width, 0)}px` } : undefined}
          >
            {this.caption && (
              <caption id={captionId} class={{ 'ss-table__caption': true, 'ss-table__caption--hidden': this.hideCaption }}>
                {this.caption}
              </caption>
            )}
            {columns.some(column => this.widthOf(column.key) !== undefined) && (
              <colgroup>
                {this.selectable && <col style={this.widths ? { inlineSize: `${this.widths.select}px` } : undefined} />}
                {columns.map(column => {
                  const width = this.widthOf(column.key);
                  return <col style={width !== undefined ? { inlineSize: `${width}px` } : undefined} />;
                })}
              </colgroup>
            )}
            <thead>
              <tr>
                {this.selectable && (
                  <th scope="col" class="ss-table__header ss-table__select">
                    <ss-checkbox
                      accessibilityLabel={this.selectAllLabel}
                      checked={allSelected}
                      indeterminate={someSelected && !allSelected}
                      disabled={!rows.length}
                      onSsChange={event => this.onCheck(event, checked => this.toggleAll(checked, rows))}
                    />
                  </th>
                )}
                {columns.map(column => this.renderHeader(column))}
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((row, index) => {
                  const key = this.keyOf(row);
                  const isSelected = selected.has(key);
                  return (
                    <tr key={this.rowKey ? String(row[this.rowKey]) : index} class={{ 'ss-table__row': true, 'ss-table__row--selected': this.selectable && isSelected }}>
                      {this.selectable && (
                        <td class="ss-table__cell ss-table__select">
                          <ss-checkbox
                            accessibilityLabel={`${this.selectRowLabel} ${columns[0] ? (columns[0].render ? String(row[columns[0].key] ?? '') : this.cell(columns[0], row)) : key}`.trim()}
                            checked={isSelected}
                            onSsChange={event => this.onCheck(event, checked => this.toggleRow(key, checked))}
                          />
                        </td>
                      )}
                      {columns.map(column => this.renderCell(column, row))}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td class="ss-table__empty" colSpan={Math.max(columns.length + (this.selectable ? 1 : 0), 1)}>
                    <slot name="empty">{this.emptyText}</slot>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
}
