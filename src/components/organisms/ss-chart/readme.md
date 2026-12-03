# ss-chart



<!-- Auto Generated Below -->


## Overview

A chart of one or more series over categories, with axes: lines, or bars
side by side.

It only shows: `labels` name the categories along the bottom, `series`
hold a value for each (or `null`), and the value axis is rounded to steps a
person reads at a glance, from zero unless the values go below it. Numbers
are written in the page's language, or by `formatValue`.

Reading it: the chart is an image named by `label`, and the same numbers
sit in a table only assistive technology sees, so nothing depends on seeing
the drawing. The pointer over a category, or the arrow keys once the chart
has focus (Home and End to the ends), show its values in a tooltip; the
keyboard's are also said in a live region.

`stacked` piles bars on one another, one bar per category (values below
zero pile downward), and the axis rounds to the totals. A series with
`axis: 'end'` is read against a second axis on the right, with its own
scale and `formatEndValue`; a series' own `type` mixes bars and lines.

Its width is its container's, followed as it changes; its height is `size`.

## Properties

| Property         | Attribute       | Description                                                                                         | Type                        | Default     |
| ---------------- | --------------- | --------------------------------------------------------------------------------------------------- | --------------------------- | ----------- |
| `area`           | `area`          | Fills the area under each line.                                                                     | `boolean`                   | `false`     |
| `endMax`         | `end-max`       | Top of the second (end) axis. Absent: its highest value, rounded up.                                | `number`                    | `undefined` |
| `endMin`         | `end-min`       | Bottom of the second (end) axis. Absent: zero, or its lowest value when below zero.                 | `number`                    | `undefined` |
| `formatEndValue` | --              | Writes a value of a series on the end axis. Absent: `formatValue`, else the locale's number format. | `(value: number) => string` | `undefined` |
| `formatValue`    | --              | Writes a value for the axis, the tooltip and the table. Absent: the locale's number format.         | `(value: number) => string` | `undefined` |
| `hideLegend`     | `hide-legend`   | Hides the legend, shown when there are several series.                                              | `boolean`                   | `false`     |
| `inlineStyles`   | `inline-styles` |                                                                                                     | `string`                    | `undefined` |
| `label`          | `label`         | Accessible name and table caption: what the chart shows ("Sales and costs, 2026").                  | `string`                    | `undefined` |
| `labels`         | --              | The categories, along the bottom. Set as a property.                                                | `string[]`                  | `[]`        |
| `locale`         | `locale`        | Language for numbers; else the nearest `lang`.                                                      | `string`                    | `undefined` |
| `max`            | `max`           | Top of the value axis. Absent: the highest value, rounded up.                                       | `number`                    | `undefined` |
| `min`            | `min`           | Bottom of the value axis. Absent: zero, or the lowest value when below zero.                        | `number`                    | `undefined` |
| `series`         | --              | The series, each with a value per label. Set as a property.                                         | `ChartSeries[]`             | `[]`        |
| `size`           | `size`          | Height. The width is the container's.                                                               | `"lg" \| "md" \| "sm"`      | `'md'`      |
| `stacked`        | `stacked`       | Piles the bars of each category on one another instead of side by side.                             | `boolean`                   | `false`     |
| `type`           | `type`          | Lines, or bars.                                                                                     | `"bar" \| "line"`           | `'line'`    |
| `xId`            | `x-id`          | Id applied to the chart's frame.                                                                    | `string`                    | `undefined` |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
