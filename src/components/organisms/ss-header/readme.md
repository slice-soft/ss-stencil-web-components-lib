# ss-header



<!-- Auto Generated Below -->


## Overview

A site's header: the brand, the navigation and a few actions (a language
switch, a theme toggle, a call to action), in one bar.

Below `collapse-at` the navigation moves into an `ss-drawer` opened by a
menu button, so the section links stay reachable on a phone; the drawer
traps focus and hands it back to the button when it closes. A link followed
in the drawer closes it. An `ss-nav` in the default slot is turned vertical
while it is in the drawer.

`sticky` keeps the bar at the top while the page scrolls; `solid="scroll"`
leaves it transparent over the top of the page and draws its blurred surface
once the page has scrolled. While transparent, the bar and the nav items in
it take the `header.transparent-*` colors, made for a header over a dark
hero; the menu drawer keeps the nav items' own. The blur is drawn on a layer under the bar, never
on the bar itself, which would then become the containing block of the
drawer.

## Properties

| Property             | Attribute             | Description                                                                                                      | Type                    | Default       |
| -------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------- |
| `accessibilityLabel` | `accessibility-label` | Accessible name for the banner landmark, when the page has more than one.                                        | `string`                | `undefined`   |
| `closeLabel`         | `close-label`         | Accessible name of the drawer's close button.                                                                    | `string`                | `'Close'`     |
| `collapseAt`         | `collapse-at`         | Width below which the navigation moves into a drawer; defaults to the `header.collapse-at` token.                | `string`                | `undefined`   |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the header element.                                                                 | `string`                | `undefined`   |
| `menuLabel`          | `menu-label`          | Accessible name of the menu button and of the drawer.                                                            | `string`                | `'Menu'`      |
| `solid`              | `solid`               | When the bar draws its surface: always, or only once the page has scrolled.                                      | `"always" \| "scroll"`  | `'always'`    |
| `sticky`             | `sticky`              | Keeps the bar at the top of the viewport while the page scrolls.                                                 | `boolean`               | `false`       |
| `width`              | `width`               | How wide the bar's content runs: centered at the container width, or `full`, edge to edge with the side padding. | `"contained" \| "full"` | `'contained'` |
| `xId`                | `x-id`                | Id applied to the header element.                                                                                | `string`                | `undefined`   |


## Slots

| Slot        | Description                                                       |
| ----------- | ----------------------------------------------------------------- |
|             | The navigation, usually an `ss-nav`.                              |
| `"actions"` | Buttons, a language switch, a theme toggle. They stay in the bar. |
| `"brand"`   | The logo, as a link home.                                         |


## Dependencies

### Depends on

- [ss-drawer](../ss-drawer)

### Graph
```mermaid
graph TD;
  ss-header --> ss-drawer
  ss-drawer --> ss-typography
  style ss-header fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
