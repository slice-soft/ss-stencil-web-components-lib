# ss-date-picker



<!-- Auto Generated Below -->


## Overview

A date field: type the date in the page's own order, or choose it from a
calendar. One date, or a range in two inputs.

Form-associated: a single date submits `YYYY-MM-DD`, like
`<input type="date">`; a range submits two entries under `name`, start then
end. Validity is reported through the form as a native field's would be.

With `time` (one date only), a time input follows the date and the value
is `YYYY-MM-DDTHH:mm`, like `<input type="datetime-local">`: empty until
both are given, the missing one reported as unfinished. Choosing a day in
the calendar keeps the time, and moves on to it when there is none yet.
`min` and `max` bound the date.

## Properties

| Property                 | Attribute                  | Description                                                                                 | Type                                                                                                                                             | Default                                        |
| ------------------------ | -------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `appearance`             | `appearance`               | Appearance: solid, outline or underline.                                                    | `"outline" \| "solid" \| "underline"`                                                                                                            | `'solid'`                                      |
| `badInputMessage`        | `bad-input-message`        | Message for text that is not a date.                                                        | `string`                                                                                                                                         | `'Enter a valid date.'`                        |
| `chooseMonthLabel`       | `choose-month-label`       | Said after the calendar's month heading, which opens the months of its year.                | `string`                                                                                                                                         | `'Choose month'`                               |
| `chooseYearLabel`        | `choose-year-label`        | Said after the year heading, which opens a dozen years.                                     | `string`                                                                                                                                         | `'Choose year'`                                |
| `color`                  | `color`                    |                                                                                             | `"brand" \| "default" \| "destructive" \| "error" \| "info" \| "primary" \| "quaternary" \| "secondary" \| "success" \| "tertiary" \| "warning"` | `'primary'`                                    |
| `describedBy`            | `described-by`             | Ids of elements describing the field.                                                       | `string`                                                                                                                                         | `undefined`                                    |
| `disabled`               | `disabled`                 |                                                                                             | `boolean`                                                                                                                                        | `false`                                        |
| `endLabel`               | `end-label`                | Accessible name of the second input in range mode.                                          | `string`                                                                                                                                         | `'End date'`                                   |
| `firstDayOfWeek`         | `first-day-of-week`        | First day of the week in the calendar, 0 = Sunday.                                          | `number`                                                                                                                                         | `undefined`                                    |
| `fullWidth`              | `full-width`               |                                                                                             | `boolean`                                                                                                                                        | `false`                                        |
| `incompleteRangeMessage` | `incomplete-range-message` | Message for a range missing an end, or ending before it starts.                             | `string`                                                                                                                                         | `'Enter a start and an end, the start first.'` |
| `incompleteTimeMessage`  | `incomplete-time-message`  | Message for a date without a time, or a time without a date.                                | `string`                                                                                                                                         | `'Enter a date and a time.'`                   |
| `inlineStyles`           | `inline-styles`            |                                                                                             | `string`                                                                                                                                         | `undefined`                                    |
| `invalid`                | `invalid`                  | Marks the field invalid regardless of its own checks.                                       | `boolean`                                                                                                                                        | `false`                                        |
| `isDateDisabled`         | --                         | Dates the shell rules out.                                                                  | `(iso: string) => boolean`                                                                                                                       | `undefined`                                    |
| `labelledBy`             | `labelled-by`              | Id of the element naming the field, such as an `ss-field` label.                            | `string`                                                                                                                                         | `undefined`                                    |
| `locale`                 | `locale`                   | Language for the typed order and the calendar; else the nearest `lang`.                     | `string`                                                                                                                                         | `undefined`                                    |
| `max`                    | `max`                      | The latest date allowed, `YYYY-MM-DD`.                                                      | `string`                                                                                                                                         | `undefined`                                    |
| `min`                    | `min`                      | The earliest date allowed, `YYYY-MM-DD`.                                                    | `string`                                                                                                                                         | `undefined`                                    |
| `mode`                   | `mode`                     | One date, or a range.                                                                       | `"range" \| "single"`                                                                                                                            | `'single'`                                     |
| `months`                 | `months`                   | How many months the calendar shows side by side; two suits a range.                         | `number`                                                                                                                                         | `1`                                            |
| `name`                   | `name`                     | Name submitted with the surrounding form.                                                   | `string`                                                                                                                                         | `undefined`                                    |
| `nextMonthLabel`         | `next-month-label`         |                                                                                             | `string`                                                                                                                                         | `'Next month'`                                 |
| `nextYearLabel`          | `next-year-label`          |                                                                                             | `string`                                                                                                                                         | `'Next year'`                                  |
| `nextYearsLabel`         | `next-years-label`         |                                                                                             | `string`                                                                                                                                         | `'Next years'`                                 |
| `openLabel`              | `open-label`               | Accessible name of the calendar button.                                                     | `string`                                                                                                                                         | `'Choose date'`                                |
| `placeholder`            | `placeholder`              | Placeholder; by default the shape of a date in the locale (DD/MM/YYYY).                     | `string`                                                                                                                                         | `undefined`                                    |
| `previousMonthLabel`     | `previous-month-label`     |                                                                                             | `string`                                                                                                                                         | `'Previous month'`                             |
| `previousYearLabel`      | `previous-year-label`      |                                                                                             | `string`                                                                                                                                         | `'Previous year'`                              |
| `previousYearsLabel`     | `previous-years-label`     |                                                                                             | `string`                                                                                                                                         | `'Previous years'`                             |
| `readonly`               | `readonly`                 |                                                                                             | `boolean`                                                                                                                                        | `false`                                        |
| `required`               | `required`                 | A value is required to submit.                                                              | `boolean`                                                                                                                                        | `false`                                        |
| `size`                   | `size`                     |                                                                                             | `"2xl" \| "3xl" \| "lg" \| "md" \| "sm" \| "xl" \| "xs"`                                                                                         | `'md'`                                         |
| `startLabel`             | `start-label`              | Accessible name of the first input in range mode.                                           | `string`                                                                                                                                         | `'Start date'`                                 |
| `time`                   | `time`                     | Adds a time input after the date (one date only): the value becomes `YYYY-MM-DDTHH:mm`.     | `boolean`                                                                                                                                        | `false`                                        |
| `timeLabel`              | `time-label`               | Accessible name of the time input.                                                          | `string`                                                                                                                                         | `'Time'`                                       |
| `timeStep`               | `time-step`                | Granularity of the time in seconds, as the native `step`: 60 for minutes, 1 to add seconds. | `number`                                                                                                                                         | `undefined`                                    |
| `today`                  | `today`                    | Today, `YYYY-MM-DD`; the local clock when unset.                                            | `string`                                                                                                                                         | `undefined`                                    |
| `unavailableMessage`     | `unavailable-message`      | Message for a date the shell ruled out.                                                     | `string`                                                                                                                                         | `'This date is not available.'`                |
| `value`                  | `value`                    | The date, `YYYY-MM-DD`; in range mode `start/end`; with `time`, `YYYY-MM-DDTHH:mm`.         | `string`                                                                                                                                         | `undefined`                                    |
| `xId`                    | `x-id`                     | Id applied to the (first) input; also included in event details.                            | `string`                                                                                                                                         | `undefined`                                    |


## Events

| Event      | Description                                                                                                                                                                                                               | Type                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `ssChange` | Emitted whenever the value changes, by typing or choosing. Text that is not a date empties it. In range mode `start` and `end` carry whichever ends exist; a complete, ordered range is what the field's validity checks. | `CustomEvent<{ xId?: string; value: string; start?: string; end?: string; }>` |


## Methods

### `getValidity() => Promise<ValidityState>`

The validity the form sees, as a native field's `validity`.

#### Returns

Type: `Promise<ValidityState>`




## Dependencies

### Depends on

- [ss-calendar](../../molecules/ss-calendar)

### Graph
```mermaid
graph TD;
  ss-date-picker --> ss-calendar
  style ss-date-picker fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
