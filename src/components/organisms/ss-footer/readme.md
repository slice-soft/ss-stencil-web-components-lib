# ss-footer



<!-- Auto Generated Below -->


## Overview

The end of a page: the brand with a line about it, columns of links
(`ss-footer-group`), and a bottom line for the copyright and credits.

The columns wrap as the page narrows and stack on a phone, each at least
`layout.footer.group-min-width` wide. The content runs as wide as
`layout.container.max-width`, centered, like the header; with
`width="full"` it runs edge to edge, keeping the side padding.

Rendered as a `<footer>`, the page's `contentinfo` landmark when it is not
inside an article, aside, main, nav or section.

## Properties

| Property             | Attribute             | Description                                                                                                | Type                    | Default       |
| -------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------- | ------------- |
| `accessibilityLabel` | `accessibility-label` | Accessible name for the landmark, when the page has more than one.                                         | `string`                | `undefined`   |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the footer element.                                                           | `string`                | `undefined`   |
| `width`              | `width`               | How wide the content runs: centered at the container width, or `full`, edge to edge with the side padding. | `"contained" \| "full"` | `'contained'` |
| `xId`                | `x-id`                | Id applied to the footer element.                                                                          | `string`                | `undefined`   |


## Slots

| Slot       | Description                        |
| ---------- | ---------------------------------- |
|            | `ss-footer-group` columns.         |
| `"bottom"` | Copyright, credits, legal links.   |
| `"brand"`  | Logo link and a short description. |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
