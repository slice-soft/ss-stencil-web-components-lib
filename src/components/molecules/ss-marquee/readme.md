# ss-marquee



<!-- Auto Generated Below -->


## Overview

A strip of items that runs sideways in a loop, such as a row of names and
versions.

The items come from the default slot. For a seamless loop the strip repeats
them: the copies are made in the page, in one element the component adds
after the items (`data-ss-marquee-clone`), so the page's own styles reach
them as they reach the items. That element is `aria-hidden` and `inert`, so
the items are read and focused once, and its copies carry no `id`. It is
rebuilt when the items change, and is never something to edit.

It runs at `speed` pixels a second towards `direction`, and stops:
- while hovered (`pause-on-hover`, on by default) or while it holds focus;
- while `paused` is set, for a page that offers its own pause button;
- while it is off screen;
- under `prefers-reduced-motion`, where the copies are hidden and the
  strip scrolls by hand instead.

The edges fade over `marquee.fade-width`. It moves with `translate`, so it
must not hold a floating panel (a dropdown or a popover): the moving strip
would become the panel's containing block.

## Properties

| Property       | Attribute        | Description                                                    | Type                | Default     |
| -------------- | ---------------- | -------------------------------------------------------------- | ------------------- | ----------- |
| `direction`    | `direction`      | Which way the items move.                                      | `"left" \| "right"` | `'left'`    |
| `inlineStyles` | `inline-styles`  | Inline CSS styles applied to the root.                         | `string`            | `undefined` |
| `pauseOnHover` | `pause-on-hover` | Stops the strip while the pointer is over it.                  | `boolean`           | `true`      |
| `paused`       | `paused`         | Stops the strip, for a page that offers its own pause control. | `boolean`           | `false`     |
| `speed`        | `speed`          | Speed in pixels per second.                                    | `number`            | `50`        |
| `xId`          | `x-id`           | Id applied to the rendered root.                               | `string`            | `undefined` |


## Slots

| Slot      | Description |
| --------- | ----------- |
|           | The items.  |
| `"clone"` |             |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
