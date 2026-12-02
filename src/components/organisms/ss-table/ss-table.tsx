import { Component, Element, Event, EventEmitter, h, Prop, State } from '@stencil/core';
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
}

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

  /** Emitted when a sortable header is pressed; detail contains xId, the column key and the direction. */
  @Event() ssSort: EventEmitter<SsTableSortEvent>;
  /** Emitted when the person changes the selection; detail contains xId and the selected keys. */
  @Event() ssSelectionChange: EventEmitter<SsTableSelectionEvent>;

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

  /** Rendered content of rows no longer shown is let go. */
  componentDidRender() {
    this.rendered.forEach((_, id) => !this.seen.has(id) && this.rendered.delete(id));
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
        class={{ 'ss-table': true, [`ss-table--${this.size}`]: true, 'ss-table--striped': this.striped, 'ss-table--sticky-header': this.stickyHeader }}
        style={resolveInlineStyles(this.inlineStyles)}
      >
        <div
          class="ss-table__scroll"
          ref={el => (this.scrollEl = el)}
          tabindex={this.overflowing ? 0 : undefined}
          role={this.overflowing ? 'region' : undefined}
          aria-labelledby={this.overflowing && this.caption ? captionId : undefined}
        >
          <table class="ss-table__table">
            {this.caption && (
              <caption id={captionId} class={{ 'ss-table__caption': true, 'ss-table__caption--hidden': this.hideCaption }}>
                {this.caption}
              </caption>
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
