# ss-timeline-item



<!-- Auto Generated Below -->


## Overview

One event of an `ss-timeline`: a marker, a line down to the next event, its
time and whatever describes it.

## Properties

| Property       | Attribute       | Description                                                                                | Type                                                                    | Default     |
| -------------- | --------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ----------- |
| `color`        | `color`         | Color of the marker.                                                                       | `"error" \| "info" \| "neutral" \| "primary" \| "success" \| "warning"` | `'neutral'` |
| `datetime`     | `datetime`      | Machine-readable time; renders the time as `<time datetime>`.                              | `string`                                                                | `undefined` |
| `inlineStyles` | `inline-styles` | Inline CSS styles applied to the root element.                                             | `string \| { [x: string]: string; }`                                    | `undefined` |
| `statusLabel`  | `status-label`  | Read with the item, for what the color means when the content does not say it ("Warning"). | `string`                                                                | `undefined` |
| `time`         | `time`          | When it happened, as shown ("10:42", "Yesterday").                                         | `string`                                                                | `undefined` |
| `xId`          | `x-id`          | Id applied to the root element.                                                            | `string`                                                                | `undefined` |


## Slots

| Slot       | Description                                 |
| ---------- | ------------------------------------------- |
|            | The event: a title, text, anything.         |
| `"marker"` | An `ss-icon` or avatar in place of the dot. |
| `"time"`   | Replaces `time` for rich content.           |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
