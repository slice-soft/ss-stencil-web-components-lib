# ss-toaster



<!-- Auto Generated Below -->


## Overview

The corner of the screen toasts appear in.

It pins its toasts to one corner, above everything else, and stacks them in
the order they were added. It is a named region, so a screen reader user can
jump to the notifications and back again. The announcement itself comes from
each toast's own live region, which is why the toaster sets no `aria-live`:
a live region inside another announces the same message twice.

The region ignores the pointer, so its empty area never blocks the page under
it; the toasts take the pointer back.

Shadow rather than scoped, because toasts are added after the toaster has
rendered — that is the whole point of it. A scoped component only moves its
children into the slot when it renders, so a toast appended later stayed a
direct child of the host, in the page flow, instead of in the fixed corner.
A shadow root slots a child the moment it is added.

Toasts can also come from code: `show()` builds one, keeps at most `max`
of its own open, and removes each from the DOM once it has closed and played
its exit. Toasts written in HTML are left as they are.

## Properties

| Property             | Attribute             | Description                                                                                   | Type                                                                                            | Default           |
| -------------------- | --------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------- |
| `accessibilityLabel` | `accessibility-label` | Accessible name for the region, which is what a screen reader lists it as.                    | `string`                                                                                        | `'Notifications'` |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the region.                                                      | `string`                                                                                        | `undefined`       |
| `max`                | `max`                 | Most toasts from `show()` open at once; the oldest closes with `overflow`. Below 1, no limit. | `number`                                                                                        | `5`               |
| `placement`          | `placement`           | Corner of the viewport the toasts are pinned to.                                              | `"bottom-center" \| "bottom-end" \| "bottom-start" \| "top-center" \| "top-end" \| "top-start"` | `'bottom-end'`    |
| `xId`                | `x-id`                | Id applied to the region.                                                                     | `string`                                                                                        | `undefined`       |


## Events

| Event          | Description                                                                                                                                                                                                             | Type                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `ssToastClose` | Emitted once for each toast from `show()` as it closes, whatever closed it: its clock, the reader, its action, `max`, its handle, or its removal. `ss-toast`'s own `ssOpenChange` covers only the clock and the reader. | `CustomEvent<{ id: string; reason: ToastShowCloseReason; }>` |


## Methods

### `show(options?: ToastOptions) => Promise<ToastHandle>`

Shows a toast built from `options` and returns a handle to it.

#### Parameters

| Name      | Type                                                                                                                                                          | Description |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `options` | `{ message?: string; heading?: string; color?: AlertColor; duration?: number; dismissible?: boolean; dismissLabel?: string; action?: string; xId?: string; }` |             |

#### Returns

Type: `Promise<ToastHandle>`




## Slots

| Slot | Description              |
| ---- | ------------------------ |
|      | The `ss-toast` elements. |


## Dependencies

### Depends on

- [ss-toast](../ss-toast)
- [ss-button](../../atoms/ss-button)

### Graph
```mermaid
graph TD;
  ss-toaster --> ss-toast
  ss-toaster --> ss-button
  ss-toast --> ss-alert
  ss-alert --> ss-typography
  style ss-toaster fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
