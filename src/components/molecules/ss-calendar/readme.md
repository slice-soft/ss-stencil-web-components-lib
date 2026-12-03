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

The month heading is a button to a grid of the year's months, whose heading
leads to a dozen years: a far date is a few presses away, not dozens of
PageDowns. Escape goes back to the days. `months="2"` shows the next month
beside the first, with one tab stop across both; the months move only when
focus leaves what is shown.

## Properties

| Property             | Attribute              | Description                                                              | Type                       | Default            |
| -------------------- | ---------------------- | ------------------------------------------------------------------------ | -------------------------- | ------------------ |
| `chooseMonthLabel`   | `choose-month-label`   | Said after the month heading, which opens the months of its year.        | `string`                   | `'Choose month'`   |
| `chooseYearLabel`    | `choose-year-label`    | Said after the year heading, which opens a dozen years.                  | `string`                   | `'Choose year'`    |
| `firstDayOfWeek`     | `first-day-of-week`    | First day of the week, 0 = Sunday. The locale decides when unset.        | `number`                   | `undefined`        |
| `inlineStyles`       | `inline-styles`        | Custom inline styles for the root element.                               | `string`                   | `undefined`        |
| `isDateDisabled`     | --                     | Days the shell rules out, asked once per day shown.                      | `(iso: string) => boolean` | `undefined`        |
| `locale`             | `locale`               | Language for names and the week; else the nearest `lang`.                | `string`                   | `undefined`        |
| `max`                | `max`                  | The latest day that can be chosen, `YYYY-MM-DD`.                         | `string`                   | `undefined`        |
| `min`                | `min`                  | The earliest day that can be chosen, `YYYY-MM-DD`.                       | `string`                   | `undefined`        |
| `mode`               | `mode`                 | One date, or a range written `start/end`.                                | `"range" \| "single"`      | `'single'`         |
| `month`              | `month`                | The month shown, `YYYY-MM`. Defaults to the value's month, else today's. | `string`                   | `undefined`        |
| `months`             | `months`               | How many months to show side by side, starting at `month`.               | `number`                   | `1`                |
| `nextMonthLabel`     | `next-month-label`     | Accessible name of the next-month button.                                | `string`                   | `'Next month'`     |
| `nextYearLabel`      | `next-year-label`      |                                                                          | `string`                   | `'Next year'`      |
| `nextYearsLabel`     | `next-years-label`     |                                                                          | `string`                   | `'Next years'`     |
| `previousMonthLabel` | `previous-month-label` | Accessible name of the previous-month button.                            | `string`                   | `'Previous month'` |
| `previousYearLabel`  | `previous-year-label`  |                                                                          | `string`                   | `'Previous year'`  |
| `previousYearsLabel` | `previous-years-label` |                                                                          | `string`                   | `'Previous years'` |
| `today`              | `today`                | Today, `YYYY-MM-DD`; the local clock when unset.                         | `string`                   | `undefined`        |
| `value`              | `value`                | The chosen date, `YYYY-MM-DD`.                                           | `string`                   | `undefined`        |
| `xId`                | `x-id`                 | Id included in every event's detail.                                     | `string`                   | `undefined`        |


## Events

| Event           | Description                           | Type                                                                          |
| --------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| `ssChange`      | Emitted when a day is chosen.         | `CustomEvent<{ xId?: string; value: string; start?: string; end?: string; }>` |
| `ssMonthChange` | Emitted when the month shown changes. | `CustomEvent<{ xId?: string; month: string; }>`                               |


## Methods

### `focusDate(iso?: string) => Promise<void>`

Moves the tab stop to a day, shows its month and focuses it: the given day,
else the selected one, else the day nearest today that can be chosen.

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
