# ss-section-header



<!-- Auto Generated Below -->


## Overview

How a section of a page opens: a short eyebrow above, the title, and a
muted line or two on what the section is about.

Part of the title can be set in the accent color by wrapping it in `<em>`
(or any element with `data-accent`): `Ship <em>faster</em>`. An accent is a
color, not italics.

The eyebrow and the title are grouped (`hgroup`), so the eyebrow reads as
part of the heading's context and the page outline holds only the title.

## Properties

| Property       | Attribute       | Description                                                        | Type                         | Default     |
| -------------- | --------------- | ------------------------------------------------------------------ | ---------------------------- | ----------- |
| `align`        | `align`         | Aligns the text to the start edge or centers it.                   | `"center" \| "start"`        | `'start'`   |
| `eyebrow`      | `eyebrow`       | The short line above the title.                                    | `string`                     | `undefined` |
| `heading`      | `heading`       | The title, when the default slot is not used.                      | `string`                     | `undefined` |
| `inlineStyles` | `inline-styles` | Inline CSS styles applied to the root element.                     | `string`                     | `undefined` |
| `level`        | `level`         | The heading level the title renders as, to fit the page's outline. | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `2`         |
| `size`         | `size`          | Scale of the title and description.                                | `"lg" \| "md" \| "sm"`       | `'md'`      |
| `xId`          | `x-id`          | Id applied to the root element.                                    | `string`                     | `undefined` |


## Slots

| Slot            | Description                                       |
| --------------- | ------------------------------------------------- |
|                 | The title. `<em>` children take the accent color. |
| `"description"` | The text under the title.                         |
| `"eyebrow"`     | Replaces `eyebrow` for rich content.              |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
