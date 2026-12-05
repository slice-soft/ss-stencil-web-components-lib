# ss-kbd



<!-- Auto Generated Below -->


## Overview

A key, or a shortcut of several keys, drawn as key caps.

The text comes from the default slot, or from `keys`, which draws one cap per
key with `separator` between them. It renders `<kbd>` elements: a shortcut is
a `<kbd>` holding one `<kbd>` per key, as HTML describes key combinations, so
the semantics stay native. The separator is text, so a screen reader reads
"Ctrl plus K".

`pressed` draws the cap pushed down, for live demos.

## Properties

| Property       | Attribute       | Description                                                                               | Type                   | Default     |
| -------------- | --------------- | ----------------------------------------------------------------------------------------- | ---------------------- | ----------- |
| `inlineStyles` | `inline-styles` | Inline CSS styles applied to the root.                                                    | `string`               | `undefined` |
| `keys`         | `keys`          | A shortcut such as `Ctrl+K`, drawn as one cap per key. When set, slotted text is ignored. | `string`               | `undefined` |
| `pressed`      | `pressed`       | Draws the caps pushed down.                                                               | `boolean`              | `false`     |
| `separator`    | `separator`     | Text drawn between the keys of a shortcut.                                                | `string`               | `'+'`       |
| `size`         | `size`          | Size of the caps: sm, md or lg.                                                           | `"lg" \| "md" \| "sm"` | `'md'`      |
| `xId`          | `x-id`          | Id applied to the rendered root.                                                          | `string`               | `undefined` |


## Slots

| Slot | Description                             |
| ---- | --------------------------------------- |
|      | The key's text, when `keys` is not set. |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
