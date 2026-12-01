# ss-calendar



<!-- Auto Generated Below -->


## Overview

A month grid to choose a date from: the WAI-ARIA date picker grid.

It only shows. A choice updates `value` at once, the way a native control
does, and is reported in `ssChange`; a shell that must refuse it sets
`value` back. Which days can be chosen is the shell's to say, through `min`,
`max` and `isDateDisabled`, and `ssMonthChange` tells it which month to load.

Dates are ISO 8601 strings and never pass through local time, so no time
zone moves a day.

## Properties

| Property             | Attribute              | Description                                                              | Type                                 | Default            |
| -------------------- | ---------------------- | ------------------------------------------------------------------------ | ------------------------------------ | ------------------ |
| `firstDayOfWeek`     | `first-day-of-week`    | First day of the week, 0 = Sunday. The locale decides when unset.        | `number`                             | `undefined`        |
| `inlineStyles`       | `inline-styles`        | Custom inline styles for the root element.                               | `string \| { [x: string]: string; }` | `undefined`        |
| `isDateDisabled`     | `is-date-disabled`     | Days the shell rules out, asked once per day shown.                      | `(iso: string) => boolean`           | `undefined`        |
| `locale`             | `locale`               | Language for names and the week; else the nearest `lang`.                | `string`                             | `undefined`        |
| `max`                | `max`                  | The latest day that can be chosen, `YYYY-MM-DD`.                         | `string`                             | `undefined`        |
| `min`                | `min`                  | The earliest day that can be chosen, `YYYY-MM-DD`.                       | `string`                             | `undefined`        |
| `mode`               | `mode`                 | One date, or a range written `start/end`.                                | `"range" \| "single"`                | `'single'`         |
| `month`              | `month`                | The month shown, `YYYY-MM`. Defaults to the value's month, else today's. | `string`                             | `undefined`        |
| `nextMonthLabel`     | `next-month-label`     | Accessible name of the next-month button.                                | `string`                             | `'Next month'`     |
| `previousMonthLabel` | `previous-month-label` | Accessible name of the previous-month button.                            | `string`                             | `'Previous month'` |
| `today`              | `today`                | Today, `YYYY-MM-DD`; the local clock when unset.                         | `string`                             | `undefined`        |
| `value`              | `value`                | The chosen date, `YYYY-MM-DD`.                                           | `string`                             | `undefined`        |
| `xId`                | `x-id`                 | Id included in every event's detail.                                     | `string`                             | `undefined`        |


## Events

| Event           | Description                           | Type                                                                          |
| --------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| `ssChange`      | Emitted when a day is chosen.         | `CustomEvent<{ xId?: string; value: string; start?: string; end?: string; }>` |
| `ssMonthChange` | Emitted when the month shown changes. | `CustomEvent<{ xId?: string; month: string; }>`                               |


## Methods

### `focusDate(iso?: string) => Promise<void>`

Moves the tab stop to a day, shows its month and focuses it: the given day, else the selected one, else today.

#### Parameters

| Name  | Type     | Description |
| ----- | -------- | ----------- |
| `iso` | `string` |             |

#### Returns

Type: `Promise<void>`




## Dependencies

### Used by

 - [ss-date-picker](../../organisms/ss-date-picker)

### Graph
```mermaid
graph TD;
  ss-date-picker --> ss-calendar
  style ss-calendar fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
