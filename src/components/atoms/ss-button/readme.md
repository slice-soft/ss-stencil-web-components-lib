# ss-button



<!-- Auto Generated Below -->


## Properties

| Property             | Attribute             | Description                                                                                                                                                                                                                                                                                                    | Type                                                                                                                                             | Default     |
| -------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| `accessibilityLabel` | `accessibility-label` | Accessible label for screen readers; falls back to label.                                                                                                                                                                                                                                                      | `string`                                                                                                                                         | `undefined` |
| `appearance`         | `appearance`          | Appearance: solid, outline or ghost.                                                                                                                                                                                                                                                                           | `"ghost" \| "outline" \| "solid"`                                                                                                                | `'solid'`   |
| `color`              | `color`               | Color of the button.                                                                                                                                                                                                                                                                                           | `"brand" \| "default" \| "destructive" \| "error" \| "info" \| "primary" \| "quaternary" \| "secondary" \| "success" \| "tertiary" \| "warning"` | `'primary'` |
| `describedBy`        | `described-by`        | Id of the element that describes the button, set as aria-describedby.                                                                                                                                                                                                                                          | `string`                                                                                                                                         | `undefined` |
| `disableDuration`    | `disable-duration`    | Duration in milliseconds of the temporary disabled state (oneClick) or loading feedback after a click.                                                                                                                                                                                                         | `number`                                                                                                                                         | `1000`      |
| `disabled`           | `disabled`            | Disables the button.                                                                                                                                                                                                                                                                                           | `boolean`                                                                                                                                        | `false`     |
| `download`           | `download`            | Link download file name, with `href`: prompts a download instead of navigating.                                                                                                                                                                                                                                | `string`                                                                                                                                         | `undefined` |
| `expanded`           | `expanded`            | Whether what the button controls is open, announced as aria-expanded. Set by whatever it opens.                                                                                                                                                                                                                | `boolean`                                                                                                                                        | `undefined` |
| `fullWidth`          | `full-width`          | Expands the button to the full width of its container.                                                                                                                                                                                                                                                         | `boolean`                                                                                                                                        | `false`     |
| `href`               | `href`                | Renders a link (`<a>`) styled as the button, for actions that navigate.                                                                                                                                                                                                                                        | `string`                                                                                                                                         | `undefined` |
| `iconPosition`       | `icon-position`       | Position of the icon slot relative to the label: left, right or only (hides the label).                                                                                                                                                                                                                        | `"left" \| "only" \| "right"`                                                                                                                    | `'right'`   |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the button element.                                                                                                                                                                                                                                                               | `string`                                                                                                                                         | `undefined` |
| `join`               | `join`                | Flattens the corners on the side that meets a neighbour, so a group can present several controls as one segmented unit. A wrapper sets this rather than reaching into the shadow root, which nothing outside it can style. `block-*` sides do the same for a stacked group.                                    | `"block-both" \| "block-end" \| "block-start" \| "both" \| "end" \| "start"`                                                                     | `undefined` |
| `label`              | `label`               | Text rendered inside the button when no slot content is provided; also the aria-label fallback.                                                                                                                                                                                                                | `string`                                                                                                                                         | `undefined` |
| `loading`            | `loading`             | Shows the loading state and disables the button.                                                                                                                                                                                                                                                               | `boolean`                                                                                                                                        | `false`     |
| `oneClick`           | `one-click`           | After ssClick fires, button is disabled for disableDuration ms                                                                                                                                                                                                                                                 | `boolean`                                                                                                                                        | `true`      |
| `popup`              | `popup`               | What the button opens, announced as aria-haspopup. Set by `ss-popover` and `ss-dropdown` on their trigger. A button that opens something is not an action that can be sent twice, so it skips the post-click disable: focus handed back to it on close would otherwise land on a disabled control and be lost. | `"dialog" \| "listbox" \| "menu"`                                                                                                                | `undefined` |
| `rel`                | `rel`                 | Link rel, with `href`; defaults to `noopener noreferrer` when target is `_blank`.                                                                                                                                                                                                                              | `string`                                                                                                                                         | `undefined` |
| `shape`              | `shape`               | Shape of the button: rounded, pill, circle or square.                                                                                                                                                                                                                                                          | `"circle" \| "pill" \| "rounded" \| "square"`                                                                                                    | `'rounded'` |
| `size`               | `size`                | Size of the button.                                                                                                                                                                                                                                                                                            | `"2xl" \| "3xl" \| "lg" \| "md" \| "sm" \| "xl" \| "xs"`                                                                                         | `'md'`      |
| `status`             | `status`              | Button status: active, disabled or loading; disabled and loading also disable the button.                                                                                                                                                                                                                      | `"active" \| "disabled" \| "loading"`                                                                                                            | `'active'`  |
| `target`             | `target`              | Link target, with `href`.                                                                                                                                                                                                                                                                                      | `"_blank" \| "_parent" \| "_self" \| "_top"`                                                                                                     | `undefined` |
| `type`               | `type`                | Native button type: button, submit or reset.                                                                                                                                                                                                                                                                   | `"button" \| "reset" \| "submit"`                                                                                                                | `'button'`  |
| `xId`                | `x-id`                | Id applied to the button element; included in the ssClick detail.                                                                                                                                                                                                                                              | `string`                                                                                                                                         | `undefined` |


## Events

| Event     | Description                                                            | Type                             |
| --------- | ---------------------------------------------------------------------- | -------------------------------- |
| `ssClick` | Emitted when the button is clicked while enabled; detail is `{ xId }`. | `CustomEvent<{ xId?: string; }>` |


## Slots

| Slot     | Description                                 |
| -------- | ------------------------------------------- |
|          | The default slot                            |
| `"icon"` | Icon slot (left, right, or icon-only mode). |


## Dependencies

### Used by

 - [ss-file-drop](../../molecules/ss-file-drop)
 - [ss-file-item](../../molecules/ss-file-item)
 - [ss-pagination](../../molecules/ss-pagination)
 - [ss-toaster](../../organisms/ss-toaster)

### Graph
```mermaid
graph TD;
  ss-file-drop --> ss-button
  ss-file-item --> ss-button
  ss-pagination --> ss-button
  ss-toaster --> ss-button
  style ss-button fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
