# ss-option



<!-- Auto Generated Below -->


## Overview

One option of an `ss-search-select`, written in HTML. It is data only: it
draws nothing, and the select reads its value, text, `disabled` and
`selected` and draws the list itself, the way `ss-tabs` draws its tabs from
each `ss-tab`. That keeps every option in the select's own tree, where the
ids tying the field to the active option resolve.

When anything about it changes, it tells the select to read the list again.

## Properties

| Property      | Attribute     | Description                                                                 | Type      | Default     |
| ------------- | ------------- | --------------------------------------------------------------------------- | --------- | ----------- |
| `description` | `description` | A second line under the label, read as the option's description.            | `string`  | `undefined` |
| `disabled`    | `disabled`    | Whether the option can be chosen.                                           | `boolean` | `false`     |
| `group`       | `group`       | Heading of the group the select lists this option under.                    | `string`  | `undefined` |
| `selected`    | `selected`    | Whether the option starts selected, as on a native option.                  | `boolean` | `false`     |
| `value`       | `value`       | Value the select reports when this option is chosen. Defaults to the label. | `string`  | `undefined` |


## Events

| Event            | Description                                                             | Type                |
| ---------------- | ----------------------------------------------------------------------- | ------------------- |
| `ssOptionChange` | Internal: the option changed and its select should read the list again. | `CustomEvent<void>` |


## Slots

| Slot     | Description                                                                                                                                  |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
|          | The option's label, as text.                                                                                                                 |
| `"icon"` | Drawn before the label, hidden from assistive technology: a flag, an avatar, an icon (an `svg` or `img`). Its text is not part of the label. |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
