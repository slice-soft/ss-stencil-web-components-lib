# ss-file-item



<!-- Auto Generated Below -->


## Overview

One file in a list: its name and size, how its upload is going, and a way
to take it out.

It only shows. The shell uploads, sets `status` and `progress` as it goes,
and removes the item when `ssRemove` asks to; it also renders the list
around the items (`<ul>` or `role="list"`).

A picture can show itself: `preview` takes a URL the shell made (an object
URL from `URL.createObjectURL(file)`, or the uploaded file's address) and
draws it as a thumbnail in place of the icon. Generating it, and revoking an
object URL once the item is gone, is the shell's. A preview that cannot load
falls back to the icon.

## Properties

| Property         | Attribute         | Description                                                                                                                | Type                                           | Default       |
| ---------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------- |
| `doneLabel`      | `done-label`      |                                                                                                                            | `string`                                       | `'Uploaded'`  |
| `errorLabel`     | `error-label`     |                                                                                                                            | `string`                                       | `'Failed'`    |
| `inlineStyles`   | `inline-styles`   | Inline CSS styles applied to the root element.                                                                             | `string`                                       | `undefined`   |
| `message`        | `message`         | A line under the name; the error text when `status` is `error`.                                                            | `string`                                       | `undefined`   |
| `name`           | `name`            | The file name.                                                                                                             | `string`                                       | `undefined`   |
| `preview`        | `preview`         | URL of a thumbnail drawn in place of the icon, such as an object URL of the picture. Decorative: the name says what it is. | `string`                                       | `undefined`   |
| `progress`       | `progress`        | Upload progress from 0 to 100, while uploading. Absent: indeterminate.                                                     | `number`                                       | `undefined`   |
| `queuedLabel`    | `queued-label`    | Status words, read with the name. Translate them.                                                                          | `string`                                       | `'Queued'`    |
| `removable`      | `removable`       | Draws a button that asks to remove the file.                                                                               | `boolean`                                      | `false`       |
| `removeLabel`    | `remove-label`    | Name of the remove button, followed by the file name. Translate it.                                                        | `string`                                       | `'Remove'`    |
| `size`           | `size`            | The size in bytes; formatted in the page's language.                                                                       | `number`                                       | `undefined`   |
| `status`         | `status`          | Where the file is: waiting, uploading, uploaded, or failed.                                                                | `"done" \| "error" \| "queued" \| "uploading"` | `'queued'`    |
| `uploadingLabel` | `uploading-label` |                                                                                                                            | `string`                                       | `'Uploading'` |
| `xId`            | `x-id`            | Id applied to the root element.                                                                                            | `string`                                       | `undefined`   |


## Events

| Event      | Description                                                                           | Type                                 |
| ---------- | ------------------------------------------------------------------------------------- | ------------------------------------ |
| `ssRemove` | Emitted when the remove button is pressed. The item stays until the shell removes it. | `CustomEvent<SsFileItemRemoveEvent>` |


## Slots

| Slot     | Description                                |
| -------- | ------------------------------------------ |
| `"icon"` | A file type icon. Default: a generic file. |


## Dependencies

### Depends on

- [ss-progress](../../atoms/ss-progress)
- [ss-button](../../atoms/ss-button)

### Graph
```mermaid
graph TD;
  ss-file-item --> ss-progress
  ss-file-item --> ss-button
  style ss-file-item fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
