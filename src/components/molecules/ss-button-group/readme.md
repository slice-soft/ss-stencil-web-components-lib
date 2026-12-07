# ss-button-group



<!-- Auto Generated Below -->


## Overview

Presents a set of related actions as one group: a size, a color, `disabled`
and `fullWidth` set once for every button, and an accessible name for the set.
Each button keeps its own `appearance`.

With `attached`, the buttons become one segmented control. The seam is made
by telling each button which of its corners meet a neighbour, through `join`,
because `ss-button` renders into its own shadow root and no wrapper can reach
a border radius in there. A row joins on inline sides (`start`/`end`), a
vertical group on block sides (`block-start`/`block-end`).

With `value`, the button whose own `value` matches is marked `current`:
drawn filled, and announced as the current page (a link) or as pressed (a
button). A language switch is a group of links with the locale as `value`.

## Properties

| Property             | Attribute             | Description                                                             | Type                                                                                                                                             | Default        |
| -------------------- | --------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| `accessibilityLabel` | `accessibility-label` | Accessible name for the set of actions.                                 | `string`                                                                                                                                         | `undefined`    |
| `appearance`         | `appearance`          | Appearance shared by every button.                                      | `"ghost" \| "outline" \| "soft" \| "solid"`                                                                                                      | `undefined`    |
| `attached`           | `attached`            | Joins the buttons into one segmented control, in a row or a column.     | `boolean`                                                                                                                                        | `false`        |
| `color`              | `color`               | Color shared by every button.                                           | `"brand" \| "default" \| "destructive" \| "error" \| "info" \| "primary" \| "quaternary" \| "secondary" \| "success" \| "tertiary" \| "warning"` | `undefined`    |
| `disabled`           | `disabled`            | Disables every button in the group.                                     | `boolean`                                                                                                                                        | `false`        |
| `fullWidth`          | `full-width`          | Expands the group, and its buttons, to the full width of the container. | `boolean`                                                                                                                                        | `false`        |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the container.                             | `string`                                                                                                                                         | `undefined`    |
| `orientation`        | `orientation`         | Lays the actions out in a row, or stacks them.                          | `"horizontal" \| "vertical"`                                                                                                                     | `'horizontal'` |
| `size`               | `size`                | Size shared by every button.                                            | `"2xl" \| "3xl" \| "lg" \| "md" \| "sm" \| "xl" \| "xs"`                                                                                         | `undefined`    |
| `value`              | `value`               | Marks the button whose `value` matches as the current one.              | `string`                                                                                                                                         | `undefined`    |
| `xId`                | `x-id`                | Id applied to the rendered container.                                   | `string`                                                                                                                                         | `undefined`    |


## Slots

| Slot | Description                                                                |
| ---- | -------------------------------------------------------------------------- |
|      | The `ss-button` children. Other elements are laid out but not coordinated. |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
