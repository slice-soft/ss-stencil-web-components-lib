# ss-theme-toggle



<!-- Auto Generated Below -->


## Overview

Switches the page between the light and dark themes: it sets `data-theme`
on `<html>`, the attribute the design system's dark tokens read, and
remembers the choice in localStorage under `storage-key`.

With nothing stored, it keeps the theme the page already set, or else
follows the system's `prefers-color-scheme`, and keeps following it until
someone chooses. Several toggles on a page stay in step: each one watches
the attribute.

It is announced as a toggle button, pressed when the theme is dark.

The toggle runs once the components load, which is after the first paint.
To paint the right theme from the start, put this in the `<head>`, before
any stylesheet, with the same storage key:

```html
<script>
  (function () {
    var key = 'ss-theme', theme;
    try { theme = localStorage.getItem(key); } catch (e) {}
    if (theme !== 'light' && theme !== 'dark') theme = document.documentElement.getAttribute('data-theme');
    if (theme !== 'light' && theme !== 'dark') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  })();
</script>
```

## Properties

| Property             | Attribute             | Description                                                          | Type     | Default        |
| -------------------- | --------------------- | -------------------------------------------------------------------- | -------- | -------------- |
| `accessibilityLabel` | `accessibility-label` | Accessible name of the toggle; it is pressed when the theme is dark. | `string` | `'Dark theme'` |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the button.                             | `string` | `undefined`    |
| `storageKey`         | `storage-key`         | localStorage key the choice is kept under.                           | `string` | `'ss-theme'`   |
| `xId`                | `x-id`                | Id applied to the button; included in the ssThemeChange detail.      | `string` | `undefined`    |


## Events

| Event           | Description                                                            | Type                                           |
| --------------- | ---------------------------------------------------------------------- | ---------------------------------------------- |
| `ssThemeChange` | Emitted when the toggle changes the theme; detail is `{ theme, xId }`. | `CustomEvent<{ theme: Theme; xId?: string; }>` |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
