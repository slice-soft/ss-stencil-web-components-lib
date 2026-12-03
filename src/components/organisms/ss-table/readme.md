# ss-table



<!-- Auto Generated Below -->


## Overview

Rows of data under a row of headers.

It is driven by data rather than markup — `columns` and `rows` are set as
properties, like `ss-checkbox-group`'s value — because a table's cells are
the caller's content, and a scoped component cannot style content slotted
into it. Drawing the cells itself is what lets the table look like the rest
of the library. The trade is that a cell is text, shaped by a column's
`format`.

It is a real `<table>`: the caption names it, every header is a column
header, and a sortable header is a button inside the header cell, with the
sort order stated on the cell as `aria-sort`. Rows are sorted here unless
`manual-sort` is set, in which case the table only reports the request and
leaves the order to whoever fetched the rows.

A column's `render` puts richer content in its cells — a node built by the
caller, most usefully another component of this library, which brings its
own styles, so the scoped-styling limit above does not bite. Nodes are built
once per row and value and kept, so they survive sorting.

With `selectable`, each row starts with a checkbox named after the row, and
the header with one that selects every row shown; `selected` holds the keys
and `ssSelectionChange` reports them.

With `resizable-columns`, each column's edge in the header can be dragged,
or focused and moved with the arrow keys: a separator named after the
column ("Resize column Name"), stating its width. The first resize fixes
every column at the width it had, so only the one being moved changes;
`ssColumnResize` reports the width when the drag or key press ends.

A table wider than its container scrolls sideways, and only then does its
scroll area become a focusable region named after the caption, so a keyboard
user can scroll it. A table that fits adds no stop to the tab order.

## Properties

| Property            | Attribute             | Description                                                                                                         | Type                          | Default             |
| ------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------- |
| `caption`           | `caption`             | Caption, which is also the table's accessible name.                                                                 | `string`                      | `undefined`         |
| `columns`           | --                    | The columns, in order. Set as a property.                                                                           | `SsTableColumn[]`             | `[]`                |
| `emptyText`         | `empty-text`          | Text shown when there are no rows.                                                                                  | `string`                      | `'No data'`         |
| `hideCaption`       | `hide-caption`        | Keeps the caption for assistive technology but hides it from view.                                                  | `boolean`                     | `false`             |
| `inlineStyles`      | `inline-styles`       | Inline CSS styles applied to the container. A max-height here makes the rows scroll.                                | `string`                      | `undefined`         |
| `manualSort`        | `manual-sort`         | Reports sort requests without reordering the rows, for data sorted elsewhere.                                       | `boolean`                     | `false`             |
| `resizableColumns`  | `resizable-columns`   | Lets the person resize the columns by dragging the edge of their header, or with the arrow keys.                    | `boolean`                     | `false`             |
| `resizeColumnLabel` | `resize-column-label` | First words of each column edge's name, before the column's label ("Resize column Name"). Translate it.             | `string`                      | `'Resize column'`   |
| `rowKey`            | `row-key`             | Property holding each row's identity, so the rows keep their elements when the order changes. Defaults to position. | `string`                      | `undefined`         |
| `rows`              | --                    | The rows, one object each. Set as a property; never modified.                                                       | `TableRow[]`                  | `[]`                |
| `selectAllLabel`    | `select-all-label`    | Name of the header checkbox. Translate it.                                                                          | `string`                      | `'Select all rows'` |
| `selectRowLabel`    | `select-row-label`    | First word of each row checkbox's name, before the row's first cell ("Select Ada"). Translate it.                   | `string`                      | `'Select'`          |
| `selectable`        | `selectable`          | Adds a checkbox to each row, and one to the header that selects them all.                                           | `boolean`                     | `false`             |
| `selected`          | --                    | Keys of the selected rows (`row-key`, else position). Updated on interaction.                                       | `string[]`                    | `[]`                |
| `size`              | `size`                | Cell padding.                                                                                                       | `"lg" \| "md" \| "sm"`        | `'md'`              |
| `sortDirection`     | `sort-direction`      | Direction of the sort. Updated when a header is pressed, and reflected.                                             | `"ascending" \| "descending"` | `'ascending'`       |
| `sortKey`           | `sort-key`            | Column the rows are sorted by. Updated when a header is pressed, and reflected.                                     | `string`                      | `undefined`         |
| `stickyHeader`      | `sticky-header`       | Keeps the header in view while the rows scroll. Give the table a max-height for it to scroll.                       | `boolean`                     | `false`             |
| `striped`           | `striped`             | Shades every other row.                                                                                             | `boolean`                     | `false`             |
| `xId`               | `x-id`                | Id applied to the container; also included in the ssSort detail.                                                    | `string`                      | `undefined`         |


## Events

| Event               | Description                                                                                                      | Type                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `ssColumnResize`    | Emitted when the person finishes resizing a column; detail contains xId, the column key and its width in pixels. | `CustomEvent<SsTableColumnResizeEvent>` |
| `ssSelectionChange` | Emitted when the person changes the selection; detail contains xId and the selected keys.                        | `CustomEvent<SsTableSelectionEvent>`    |
| `ssSort`            | Emitted when a sortable header is pressed; detail contains xId, the column key and the direction.                | `CustomEvent<SsTableSortEvent>`         |


## Slots

| Slot      | Description                                                  |
| --------- | ------------------------------------------------------------ |
| `"empty"` | What to show when there are no rows; overrides `empty-text`. |


## Dependencies

### Depends on

- [ss-checkbox](../../atoms/ss-checkbox)

### Graph
```mermaid
graph TD;
  ss-table --> ss-checkbox
  style ss-table fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
