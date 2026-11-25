# ss-file-drop



<!-- Auto Generated Below -->


## Overview

A zone to drop files on, or to pick them from the device.

It only reports. It keeps no list: each drop or pick emits
`ssFilesSelected` with the files to take and the ones refused, and the zone
is empty again. Size limits, uploads and the list of files (`ss-file-item`)
are the shell's.

## Properties

| Property       | Attribute       | Description                                                                                     | Type                                 | Default          |
| -------------- | --------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------- |
| `accept`       | `accept`        | The files to take, as on `<input accept>`: extensions, MIME types, wildcards. Absent: any file. | `string`                             | `undefined`      |
| `buttonLabel`  | `button-label`  | Text of the button that opens the picker. Translate it.                                         | `string`                             | `'Choose files'` |
| `disabled`     | `disabled`      | Takes no files.                                                                                 | `boolean`                            | `false`          |
| `inlineStyles` | `inline-styles` | Inline CSS styles applied to the zone.                                                          | `string \| { [x: string]: string; }` | `undefined`      |
| `multiple`     | `multiple`      | Takes several files. Otherwise the first accepted file is taken and the rest refused.           | `boolean`                            | `false`          |
| `xId`          | `x-id`          | Id applied to the zone.                                                                         | `string`                             | `undefined`      |


## Events

| Event             | Description                                                                                                        | Type                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| `ssFilesSelected` | Emitted once per drop or pick that brought any file; detail holds the files taken and the files refused, with why. | `CustomEvent<SsFilesSelectedEvent>` |


## Slots

| Slot     | Description                                     |
| -------- | ----------------------------------------------- |
|          | The instructions, such as "Drop files here or". |
| `"icon"` | Shown above the instructions.                   |


## Dependencies

### Depends on

- [ss-button](../../atoms/ss-button)

### Graph
```mermaid
graph TD;
  ss-file-drop --> ss-button
  style ss-file-drop fill:#000,stroke:#fff,stroke-width:4px
```

----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
