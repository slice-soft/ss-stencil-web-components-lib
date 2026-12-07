# ss-link



<!-- Auto Generated Below -->


## Properties

| Property             | Attribute             | Description                                                                        | Type                                                                                                                                                        | Default     |
| -------------------- | --------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `accessibilityLabel` | `accessibility-label` | Accessible label for screen readers; falls back to label.                          | `string`                                                                                                                                                    | `undefined` |
| `color`              | `color`               | Color of the link: a variant, or `muted` for quiet links.                          | `"brand" \| "default" \| "destructive" \| "error" \| "info" \| "muted" \| "primary" \| "quaternary" \| "secondary" \| "success" \| "tertiary" \| "warning"` | `'primary'` |
| `current`            | `current`             | Value for aria-current, for example page.                                          | `string`                                                                                                                                                    | `undefined` |
| `disabled`           | `disabled`            | Disables the link: removes href, blocks clicks and sets aria-disabled.             | `boolean`                                                                                                                                                   | `false`     |
| `download`           | `download`            | Native download attribute; prompts a download instead of navigating.               | `string`                                                                                                                                                    | `undefined` |
| `href`               | `href`                | Destination URL; omitted from the anchor while disabled.                           | `string`                                                                                                                                                    | `undefined` |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the anchor element.                                   | `string`                                                                                                                                                    | `undefined` |
| `label`              | `label`               | Link text rendered when no slot content is provided; also the aria-label fallback. | `string`                                                                                                                                                    | `undefined` |
| `rel`                | `rel`                 | Custom rel attribute; defaults to noopener noreferrer when target is _blank.       | `string`                                                                                                                                                    | `undefined` |
| `size`               | `size`                | Size of the link: sm, md or lg.                                                    | `"lg" \| "md" \| "sm"`                                                                                                                                      | `'md'`      |
| `target`             | `target`              | Where to open the link: _self, _blank, _parent or _top.                            | `"_blank" \| "_parent" \| "_self" \| "_top"`                                                                                                                | `undefined` |
| `underline`          | `underline`           | Underline behavior: none, hover or always.                                         | `"always" \| "hover" \| "none"`                                                                                                                             | `'hover'`   |
| `xId`                | `x-id`                | Id applied to the anchor element; also included in the ssClick detail.             | `string`                                                                                                                                                    | `undefined` |


## Events

| Event     | Description                                                                   | Type                                            |
| --------- | ----------------------------------------------------------------------------- | ----------------------------------------------- |
| `ssClick` | Emitted when the link is clicked while enabled; detail contains xId and href. | `CustomEvent<{ xId?: string; href?: string; }>` |


## Slots

| Slot | Description   |
| ---- | ------------- |
|      | Link content. |


## Dependencies

### Used by

 - [ss-breadcrumb-item](../../molecules/ss-breadcrumb-item)

### Graph
```mermaid
graph TD;
  ss-breadcrumb-item --> ss-link
  style ss-link fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
