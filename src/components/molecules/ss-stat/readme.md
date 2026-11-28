# ss-stat



<!-- Auto Generated Below -->


## Overview

A metric: what is measured, its value, and how it changed. The tile a
dashboard or a bento holds; it has no surface of its own, so it sits in an
`ss-card` or straight on the page.

It only shows. The shell formats the value and the change ("$12.400",
"+12 %") and says which way it went; the stat colors it and says it in words.

## Properties

| Property            | Attribute             | Description                                                                          | Type                                 | Default       |
| ------------------- | --------------------- | ------------------------------------------------------------------------------------ | ------------------------------------ | ------------- |
| `change`            | `change`              | The change, formatted by the shell ("+12 %"). Absent: no change is shown.            | `string`                             | `undefined`   |
| `inlineStyles`      | `inline-styles`       | Inline CSS styles applied to the root element.                                       | `string \| { [x: string]: string; }` | `undefined`   |
| `invert`            | `invert`              | Going down is good (costs, errors): swaps the colors, not the arrow.                 | `boolean`                            | `false`       |
| `label`             | `label`               | What is measured.                                                                    | `string`                             | `undefined`   |
| `size`              | `size`                | Size of the value and the gaps.                                                      | `"lg" \| "md" \| "sm"`               | `'md'`        |
| `trend`             | `trend`               | Which way it went. Absent with a `change`: neutral color, and no direction read out. | `"down" \| "neutral" \| "up"`        | `undefined`   |
| `trendDownLabel`    | `trend-down-label`    | Read before a downward change. Translate it.                                         | `string`                             | `'Decrease'`  |
| `trendNeutralLabel` | `trend-neutral-label` | Read before a change that went neither way. Translate it.                            | `string`                             | `'No change'` |
| `trendUpLabel`      | `trend-up-label`      | Read before an upward change. Translate it.                                          | `string`                             | `'Increase'`  |
| `value`             | `value`               | The value, formatted by the shell.                                                   | `string`                             | `undefined`   |
| `xId`               | `x-id`                | Id applied to the root element.                                                      | `string`                             | `undefined`   |


## Slots

| Slot        | Description                                                          |
| ----------- | -------------------------------------------------------------------- |
| `"caption"` | Secondary text below, such as "vs last month".                       |
| `"chart"`   | An `ss-sparkline`; without its own `color` it takes the trend color. |
| `"icon"`    | Beside the label.                                                    |
| `"label"`   | Replaces `label` for rich content.                                   |
| `"value"`   | Replaces `value` for rich content.                                   |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
