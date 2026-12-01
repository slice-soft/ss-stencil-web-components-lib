# `ss-toaster.show()` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an imperative `show()` to `ss-toaster` that creates, limits and cleans up toasts.

**Architecture:** `show()` builds an `ss-toast` and appends it to the toaster host, where the shadow slot picks it up. It keeps a `Map<id, entry>` with the toast element and the resolver of `closed`. The entry resolves when the toast closes, whether through its own `ssOpenChange` or because the toaster sets `open = false` for `action`, `overflow` or `dismiss()`. The toast is removed from the DOM once its exit animations finish.

**Tech Stack:** Stencil 4, Jest spec + Puppeteer e2e.

**Spec:** `docs/superpowers/specs/2026-12-01-toaster-show-design.md`

## Global Constraints

- The message is set as `textContent`, never `innerHTML`.
- Toasts written in HTML are never removed by the toaster and never count toward `max`.
- `max` defaults to 5. A value below 1 means no limit.
- No design-system change. No new events.

## Review Focus

1. **A toast removed by someone else** (the shell calls `.remove()` on it): `closed` must still resolve, with `'dismiss'`, and the entry must not leak. Task 1 test `resolves when the toast is removed from outside`.
2. **`dismiss()` called twice, or after the toast already closed:** nothing happens and nothing throws. Task 1 test `dismiss is idempotent`.
3. **`show()` before the toaster has rendered** (called right after `createElement` and append): it must still work, because `@Method` waits for load. Task 1 test `works right after the toaster is added`.
4. **No exit animation** (reduced motion, or no tokens): the toast is still removed. All e2e runs without tokens unless a test says otherwise, which covers this.
5. **A message containing markup** (`<b>x</b>`) shows as text. Task 1 test `shows markup in the message as text`.

---

### Task 1: `show()`, `max`, cleanup

**Files:** Modify `src/components/organisms/ss-toaster/ss-toaster.tsx`. Test `src/components/organisms/ss-toaster/test/ss-toaster.show.e2e.ts` (new; it needs a real browser for animations and events).

**Interfaces (produces), exported from `ss-toaster.tsx`:**
```ts
export type ToastShowCloseReason = 'timeout' | 'dismiss' | 'action' | 'overflow';
export type ToastOptions = { message?: string; heading?: string; color?: AlertColor; duration?: number; dismissible?: boolean; dismissLabel?: string; action?: string; xId?: string };
export type ToastHandle = { id: string; closed: Promise<ToastShowCloseReason>; dismiss: () => void };
@Prop() max: number = 5;
@Method() async show(options: ToastOptions = {}): Promise<ToastHandle>;
```

- [ ] **Step 1: e2e tests** in `ss-toaster.show.e2e.ts`. The page is `<ss-toaster></ss-toaster>`, and calls go through string `page.evaluate`, storing handles on `window`.
  - `shows a toast with its options`: `show({ color: 'success', heading: 'H', message: 'M', duration: 0 })` gives one `ss-toast` child with `open`, `color === 'success'`, `heading === 'H'` and text `M`.
  - `shows markup in the message as text`: `message: '<b>x</b>'` leaves `toast.querySelector('b') === null`, and `textContent` contains `<b>x</b>`.
  - `closes on its clock and leaves the DOM`: `duration: 300`, so `await closed` gives `'timeout'`, and after that resolves plus 500 ms there are 0 `ss-toast` children.
  - `dismiss closes it from code`: gives `'dismiss'` and 0 children after.
  - `dismiss is idempotent`: `dismiss()` twice, then a third time after `closed` resolves, throws nothing and resolves once to `'dismiss'`.
  - `the action button closes it with action`: `action: 'Undo'` renders an `ss-button` with `slot="actions"` and `label="Undo"`, and clicking its inner button gives `'action'`.
  - `the close button reports dismiss`: clicking the alert's dismiss gives `'dismiss'`.
  - `max closes the oldest with overflow`: `max="2"` and three `show()` calls with `duration: 0` give the first `'overflow'` and leave 2 children.
  - `max below 1 means no limit`: `max="0"` and 6 shows give 6 children.
  - `leaves toasts written in HTML alone`: a page with `<ss-toaster max="1"><ss-toast open id="html" duration="0">X</ss-toast></ss-toaster>`, then two shows, still has `#html` present and open.
  - `resolves when the toast is removed from outside`: `toast.remove()` gives `'dismiss'`.
  - `works right after the toaster is added`: create the toaster, append it and call `show()` in the same `evaluate`, and it resolves with an `id`.
- [ ] **Step 2: Run** `npx stencil test --e2e --max-workers=1 src/components/organisms/ss-toaster`. Expected: the new tests FAIL (`show is not a function`).
- [ ] **Step 3: Implement.** The entry is `{ el: HTMLSsToastElement; resolve: (r) => void; done: boolean }`.
  - `finish(id, reason)`: once only, resolves `closed`, deletes the entry, and removes the element after `Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {})))`.
  - Listen to `ssOpenChange` on each created toast: when `open` is false, `finish(id, detail.reason)`.
  - For `action`, `overflow` and `dismiss()`: set `el.open = false`, then `finish`. Setting `open` from outside emits no `ssOpenChange`; `finish` is once-only either way.
  - Removal from outside: a `MutationObserver` on the host's `childList` calls `finish(id, 'dismiss')` for an entry whose element is no longer connected.
  - The action is an `ss-button` (`slot`, `label`, `size="sm"`, `appearance="outline"`, `oneClick = false`) whose `ssClick` gives `action`.
  - Enforce `max` after appending: when `max >= 1`, close the oldest open entries with `'overflow'` while more than `max` remain.
- [ ] **Step 4: Run** the same command. Expected: PASS, the existing toaster and toast tests included.
- [ ] **Step 5: Docs.** In `docs/status.md`, remove the open item "No imperative toast API" and the candidate (1); add row 24 describing `show()`. Update the playground's `toast()` helper to use `show()`.
- [ ] **Step 6: Gate** with `npm run lint && npm run build && npm test`: all green, no `.snap` changed. **Commit** `feat(toaster): show() creates, limits and cleans up toasts`.
