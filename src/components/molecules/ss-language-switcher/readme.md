# ss-language-switcher



<!-- Auto Generated Below -->


## Overview

Links to the same page in other languages, as a small segmented control.

Switching language is navigation, so every language is a real link: an
`<a>` with its `href`, `hreflang` and `lang` (so a screen reader reads each
label in its own language), and `aria-current="true"` on the language the
page is in. The links sit in a list inside a `<nav>` named by
`accessibility-label`.

The languages are data, `languages`: a property (an array) or an attribute
(a JSON array) of `{ code, label, href }`. The component draws the links
itself, so they carry its look; slotted links could not be styled. With no
valid language it renders nothing, so no empty landmark is announced.

## Properties

| Property             | Attribute             | Description                                                                             | Type                   | Default      |
| -------------------- | --------------------- | --------------------------------------------------------------------------------------- | ---------------------- | ------------ |
| `accessibilityLabel` | `accessibility-label` | Accessible name of the navigation.                                                      | `string`               | `'Language'` |
| `current`            | `current`             | Code of the language the page is in.                                                    | `string`               | `undefined`  |
| `inlineStyles`       | `inline-styles`       | Inline CSS styles applied to the nav element.                                           | `string`               | `undefined`  |
| `languages`          | `languages`           | The languages, `{ code, label, href }` each: an array, or a JSON array as an attribute. | `Language[] \| string` | `[]`         |
| `xId`                | `x-id`                | Id applied to the nav element.                                                          | `string`               | `undefined`  |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
