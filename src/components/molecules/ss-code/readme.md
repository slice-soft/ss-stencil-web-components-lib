# ss-code



<!-- Auto Generated Below -->


## Overview

A block of code, with an optional header (file name or language), a copy
button, line numbers and highlighted lines.

The code comes from `code`, or from the default slot. Plain text, from
either, is drawn by the component one line at a time: the blank lines
around it and the indentation every line shares are removed, line numbers
and highlights follow each line even when `wrap` breaks it, and a
highlighted line is marked for assistive technology.

There is no syntax highlighting here. A page that highlights code passes
the highlighted markup (spans with classes) in the default slot; it stays
in the page, so the page's own stylesheet colors it, and it is shown as
given, so write it without leading blank lines. Line numbers and highlights
are then drawn beside and behind it, one per line height: with `wrap` a
long line takes more than one, and they no longer line up.

The copy button copies the text as shown (without line numbers), emits
`ssCopy` and says `copied-label` for two seconds. With no header it sits
over the code's top corner and shows while the block is hovered or holds
focus (always, on a device that cannot hover).

## Properties

| Property             | Attribute             | Description                                                                                              | Type      | Default     |
| -------------------- | --------------------- | -------------------------------------------------------------------------------------------------------- | --------- | ----------- |
| `accessibilityLabel` | `accessibility-label` | Accessible name of the scrollable code region; by default the file name, else the language, else "Code". | `string`  | `undefined` |
| `code`               | `code`                | The code, as text. When set, slotted content is ignored.                                                 | `string`  | `undefined` |
| `copiedLabel`        | `copied-label`        | Text of the copy button after a copy, and what is announced.                                             | `string`  | `'Copied'`  |
| `copyLabel`          | `copy-label`          | Text of the copy button.                                                                                 | `string`  | `'Copy'`    |
| `copyable`           | `copyable`            | Shows a button that copies the code.                                                                     | `boolean` | `true`      |
| `filename`           | `filename`            | File name shown in the header, in place of the language.                                                 | `string`  | `undefined` |
| `highlightLines`     | `highlight-lines`     | Lines to highlight, such as `2,4-5`.                                                                     | `string`  | `undefined` |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the root.                                                                   | `string`  | `undefined` |
| `language`           | `language`            | Language label shown in the header, such as `gdscript`, `cfg` or `sh`.                                   | `string`  | `undefined` |
| `lineNumbers`        | `line-numbers`        | Numbers the lines.                                                                                       | `boolean` | `false`     |
| `wrap`               | `wrap`                | Wraps long lines instead of scrolling sideways.                                                          | `boolean` | `false`     |
| `xId`                | `x-id`                | Id applied to the rendered root.                                                                         | `string`  | `undefined` |


## Events

| Event    | Description                                         | Type                           |
| -------- | --------------------------------------------------- | ------------------------------ |
| `ssCopy` | Emitted after the code was copied to the clipboard. | `CustomEvent<SsCodeCopyEvent>` |


## Slots

| Slot | Description                                         |
| ---- | --------------------------------------------------- |
|      | The code: plain text, or markup from a highlighter. |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
