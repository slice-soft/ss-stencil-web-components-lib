# ss-sparkline



<!-- Auto Generated Below -->


## Overview

A small line chart of a series: the shape of a trend, without axes or
values. It works alone (a table cell, a card) and inside an `ss-stat`.

It only shows. With a `label` it is an image named by it — the summary the
reader needs, written by the shell ("Sales, last 7 days: up from 120 to
180"); without one it is decoration, hidden from assistive technology.

## Properties

| Property       | Attribute       | Description                                                                                                                           | Type                                                                                                                                                                        | Default     |
| -------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `color`        | `color`         | Color of the line. Absent: primary, or the trend color inside an `ss-stat`.                                                           | `"brand" \| "default" \| "destructive" \| "error" \| "foreground" \| "info" \| "muted" \| "primary" \| "quaternary" \| "secondary" \| "success" \| "tertiary" \| "warning"` | `undefined` |
| `fill`         | `fill`          | Draws a soft area under the line.                                                                                                     | `boolean`                                                                                                                                                                   | `false`     |
| `inlineStyles` | `inline-styles` | Inline CSS styles applied to the svg element.                                                                                         | `string \| { [x: string]: string; }`                                                                                                                                        | `undefined` |
| `label`        | `label`         | Accessible summary. Absent: decorative and hidden from assistive technology.                                                          | `string`                                                                                                                                                                    | `undefined` |
| `max`          | `max`           | Top of the scale. Absent: the series' highest value.                                                                                  | `number`                                                                                                                                                                    | `undefined` |
| `min`          | `min`           | Bottom of the scale, to compare several sparklines on one scale. Absent: the series' lowest value.                                    | `number`                                                                                                                                                                    | `undefined` |
| `size`         | `size`          | Height. The width is the container's.                                                                                                 | `"lg" \| "md" \| "sm"`                                                                                                                                                      | `'md'`      |
| `values`       | `values`        | The series, in order: an array, or as an attribute a JSON array or comma-separated numbers. Entries that are not numbers are skipped. | `number[] \| string`                                                                                                                                                        | `undefined` |
| `xId`          | `x-id`          | Id applied to the svg element.                                                                                                        | `string`                                                                                                                                                                    | `undefined` |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
