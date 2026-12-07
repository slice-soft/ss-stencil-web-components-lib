# ss-reveal



<!-- Auto Generated Below -->


## Overview

Shows its content with a little movement the first time it scrolls into
view: `fade-up` rises and fades in, `fade` only fades, and `words` lifts the
words of a heading one after another.

Nothing is hidden until the component has loaded, so the content stays
visible if the script never runs, and nothing moves or hides under
`prefers-reduced-motion: reduce`. One IntersectionObserver serves every
`ss-reveal` on the page. Duration, curve and distance come from the
`reveal.*` tokens.

`words` wraps each word of the slotted text in a `span[data-ss-word]` (in
the page, so the page's styles still apply to it); elements inside the text,
such as an `<em>` or a link, keep their place.

## Properties

| Property    | Attribute   | Description                                                                             | Type                             | Default     |
| ----------- | ----------- | --------------------------------------------------------------------------------------- | -------------------------------- | ----------- |
| `delay`     | `delay`     | Milliseconds to wait, once in view, before the content starts to appear.                | `number`                         | `0`         |
| `effect`    | `effect`    | How the content appears.                                                                | `"fade" \| "fade-up" \| "words"` | `'fade-up'` |
| `once`      | `once`      | Reveals only the first time; otherwise the content hides again when it leaves the view. | `boolean`                        | `true`      |
| `stagger`   | `stagger`   | With `words`, milliseconds between one word and the next.                               | `number`                         | `60`        |
| `threshold` | `threshold` | Share of the content (0–1) that must be in view before it appears.                      | `number`                         | `0.15`      |


## Slots

| Slot | Description            |
| ---- | ---------------------- |
|      | The content to reveal. |


----------------------------------------------

*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*
