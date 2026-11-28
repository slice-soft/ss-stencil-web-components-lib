# ss-empty-state



<!-- Auto Generated Below -->


## Overview

What a list, a table or a page shows when there is nothing in it yet: an
icon or illustration, a title, a line on why, and what to do about it.

It only shows. Whether the list is empty, loading or failed is the shell's
call; the shell puts the empty state there when it is empty.

## Properties

| Property       | Attribute       | Description                                                        | Type                                 | Default     |
| -------------- | --------------- | ------------------------------------------------------------------ | ------------------------------------ | ----------- |
| `heading`      | `heading`       | The title.                                                         | `string`                             | `undefined` |
| `headingLevel` | `heading-level` | The heading level the title renders as, to fit the page's outline. | `1 \| 2 \| 3 \| 4 \| 5 \| 6`         | `2`         |
| `inlineStyles` | `inline-styles` | Inline CSS styles applied to the root element.                     | `string \| { [x: string]: string; }` | `undefined` |
| `size`         | `size`          | `sm` inside a table or a card, `lg` for a whole page.              | `"lg" \| "md" \| "sm"`               | `'md'`      |
| `xId`          | `x-id`          | Id applied to the root element.                                    | `string`                             | `undefined` |


## Slots

| Slot        | Description                          |
| ----------- | ------------------------------------ |
|             | The description.                     |
| `"actions"` | Buttons or links.                    |
| `"heading"` | Replaces `heading` for rich content. |
| `"icon"`    | An `ss-icon` or an illustration.     |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
