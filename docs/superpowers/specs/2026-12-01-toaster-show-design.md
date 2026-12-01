# `ss-toaster.show()` — design (short)

Date: 2026-12-01. Library 0.8.1. Approved by the user as proposed.

## Intent

Show a toast from code without writing its markup, and without closed toasts
piling up in the DOM. This was listed in `docs/status.md` as "No imperative
toast API".

## Approaches

- **A. A method on `ss-toaster` (chosen).** It works wherever the element
  does: from a framework, or from a page that loads the library from the CDN.
- **B. An exported `toast()` function. Rejected.** The package's `import`
  entry points at the loader bundle, not at `dist/index.js`, and CDN users
  import nothing. The function would reach neither of them, so the `exports`
  map would have to change.
- **C. A global `toast()` that creates its own hidden toaster. Rejected.** It
  would choose the corner and the named region on the app's behalf.

## Design

- `@Method() show(options: ToastOptions): Promise<ToastHandle>`
  - `ToastOptions`: `{ message?, heading?, color?: AlertColor, duration?, dismissible?, dismissLabel?, action?: string, xId? }`.
    `ss-toast`'s defaults apply to anything left out.
  - `ToastHandle`: `{ id: string; closed: Promise<ToastShowCloseReason>; dismiss(): void }`.
  - `ToastShowCloseReason`: `'timeout' | 'dismiss' | 'action' | 'overflow'`.
    `dismiss()` from code resolves to `'dismiss'`.
- **Building the toast.** The toaster creates an `ss-toast` with `open` set,
  puts the message in it as text, and appends it. Nothing passes through
  `innerHTML`.
  - `action` becomes an `ss-button` with `slot="actions"`, `size="sm"` and
    `appearance="outline"`. Pressing it closes the toast with `'action'`.
- **Removal.** A toast the toaster created is removed from the DOM after it
  closes, once its exit animation finishes (`getAnimations({ subtree: true })`).
  Toasts written in HTML are never removed or counted.
- **`max` prop**, default 5. When more toasts created by `show()` are open
  than that, the oldest closes with `'overflow'`. Below 1 means no limit.
- **No new events.** `ss-toast`'s `ssOpenChange` still bubbles as it does
  today.

## Non-goals

- Promise toasts ("loading → done"). The shell can call `dismiss()` and
  `show()` again.
- Pausing every toast while one is hovered.
- An exported function.
- Changes to the design system.

## Left to the builder

- How the toaster tracks the toasts it created (a `Map` keyed by id).
- The id format (`nextId`).
