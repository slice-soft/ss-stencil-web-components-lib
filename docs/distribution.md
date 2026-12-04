# Distribution

## What is published today

The package base (`@slice-soft/ss-stencil-web-components-lib`) ships three outputs:

| Output | Where | Contents |
|--------|-------|----------|
| **npm** | registry.npmjs.org, public | `dist/` + `loader/` |
| **GitHub Packages** | npm.pkg.github.com (needs a token) | `dist/` + `loader/` |
| **CDN (Cloudflare R2)** | `cdn.slicesoft.dev/web-components/` | `loader/` + `dist/ss-stencil-web-components-lib/` |

Framework-specific wrappers (React, Angular, Vue) are **not generated yet**. See [Framework integrations](#framework-integrations) below.

---

## Consuming the base package

### From npm

```
npm install @slice-soft/ss-stencil-web-components-lib
```

No `.npmrc` and no token: the package is public on npmjs.com, published with
provenance. The same versions also go to GitHub Packages; installing from there
needs a `.npmrc` with `@slice-soft:registry=https://npm.pkg.github.com` and a
token with `read:packages`, even though the package is public.

### JavaScript / HTML (CDN)

The CDN serves the lazy build: its entry registers every component and fetches each one's code the first time the page uses it.

```html
<!-- Latest version (development, previews) -->
<script type="module"
  src="https://cdn.slicesoft.dev/web-components/latest/dist/ss-stencil-web-components-lib/ss-stencil-web-components-lib.esm.js">
</script>

<!-- Pinned version (production): the folder is the full release tag -->
<script type="module"
  src="https://cdn.slicesoft.dev/web-components/ss-stencil-web-components-lib-vX.Y.Z/dist/ss-stencil-web-components-lib/ss-stencil-web-components-lib.esm.js">
</script>

<ss-button label="Click me"></ss-button>
```

`loader/cdn.js` is not a browser entry: it is CommonJS (`require(...)`) and fails as `type="module"`. Pinned builds live under `ss-stencil-web-components-lib-vX.Y.Z/`, not `vX.Y.Z/`, as the design system's do under `ss-design-system-vX.Y.Z/`.

### With a bundler (Vite, Astro, Next.js, webpack)

Import the components themselves, not the loader:

```js
// Every component
import '@slice-soft/ss-stencil-web-components-lib/all';

// Or only the ones the page uses (each module defines its tag and the tags it renders)
import '@slice-soft/ss-stencil-web-components-lib/components/ss-button';
import '@slice-soft/ss-stencil-web-components-lib/components/ss-tabs';
```

Both come from the `dist-custom-elements` output: plain modules with static imports, so the bundler emits, splits and tree-shakes them like any other code.

**Do not use `./loader` with a bundler.** The lazy loader imports `./<bundle>.entry.js` from a path built at run time and marked `@vite-ignore`, so the bundler never emits those chunks: the page builds, then every component fails with `Failed to fetch dynamically imported module: …/ss-tabs.entry.js`. `./loader` is for pages served next to the package's own files, without a build step.

### React (no wrapper yet)

```jsx
// Once, at the app's entry point
import '@slice-soft/ss-stencil-web-components-lib/all';

function App() {
  return <ss-button label="Click me"></ss-button>;
}
```

> TypeScript: add `declare namespace JSX` or use `as any` until the React wrapper package is published.

### Angular

```ts
// app.module.ts
import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import '@slice-soft/ss-stencil-web-components-lib/all';

@NgModule({
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AppModule {}
```

### Vue

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('ss-'),
        },
      },
    }),
  ],
});
```

```ts
// main.ts
import '@slice-soft/ss-stencil-web-components-lib/all';
```

### Astro

```astro
<ss-button label="Click me"></ss-button>

<script>
  import '@slice-soft/ss-stencil-web-components-lib/all';
</script>
```

Or from the CDN, with no build step: the `<script type="module">` of [JavaScript / HTML (CDN)](#javascript--html-cdn), marked `is:inline`.

---

## Lazy loading or bundled

- **CDN** (`…esm.js`): lazy. A component's code is fetched the first time the page uses it.
- **Bundler** (`./all`, `./components/<tag>`): bundled. `./all` brings all 61 components; import single tags to ship only those. `dist/components/all.js` is written after `stencil build` by `scripts/write-all-entry.mjs`.

---

## Framework integrations

### Current state

Framework wrappers are **deactivated**. The `reactOutputTarget` in `stencil.config.ts` is commented out because it writes to a sibling repository path (`../ss-stencil-web-components-lib-react/...`) that does not exist in CI. Generating wrappers this way is incompatible with isolated repo workflows.

### Planned approach

Each framework integration will be a separate published package with its own repository and release workflow:

| Package | Repo | Status |
|---------|------|--------|
| `@slice-soft/ss-stencil-web-components-lib` | `ss-stencil-web-components-lib` | ✅ Active |
| `@slice-soft/ss-stencil-web-components-lib-react` | `ss-stencil-web-components-lib-react` | 🔲 Planned |
| `@slice-soft/ss-stencil-web-components-lib-angular` | `ss-stencil-web-components-lib-angular` | 🔲 Planned |
| `@slice-soft/ss-stencil-web-components-lib-vue` | `ss-stencil-web-components-lib-vue` | 🔲 Planned |

Each wrapper package will be generated by a GitHub Actions workflow that:
1. Checks out both this repo and the wrapper repo
2. Runs `stencil build` with the appropriate output target
3. Commits and publishes the generated wrappers from the wrapper repo

This avoids local sibling path dependencies entirely.

---

## Release → Publish → CDN flow

```
push / merge to main
  │
  ▼
release-please (create-release.yml@v0)
  │
  ├── no release created → stop, nothing published
  │
  └── release_created == true
        │
        ▼
      build (inline job)
        ├── npm run build
        ├── artifact: npm-dist  (dist/ + loader/)
        └── artifact: cdn-dist  (loader/ + dist/ss-stencil-web-components-lib/)
              │
              ├── publish (matrix: github, npm) → publish-node-ghpkg.yml@v0
              │     ├── GitHub Packages
              │     └── npmjs.com (provenance; NPM_TOKEN or trusted publishing)
              └── deploy-cdn → deploy-cdn-cloudflare.yml@v0 → cdn.slicesoft.dev/web-components/
```

CDN structure per release:

```
cdn.slicesoft.dev/web-components/
  ss-stencil-web-components-lib-v1.2.3/   ← immutable, max-age=1year
    loader/
    dist/ss-stencil-web-components-lib/
      ss-stencil-web-components-lib.esm.js   ← the browser entry
      ...chunks...
  latest/          ← max-age=1h, updated on each release
    loader/
    dist/ss-stencil-web-components-lib/
```

### Required GitHub repository secrets (for CDN)

| Secret | Description |
|--------|-------------|
| `R2_ACCESS_KEY_ID` | Cloudflare R2 access key |
| `R2_SECRET_ACCESS_KEY` | Cloudflare R2 secret key |
| `R2_ENDPOINT` | R2 S3-compatible endpoint URL |
| `R2_BUCKET` | R2 bucket name |
| `CDN_BASE_URL` | Public CDN base URL (e.g. `https://cdn.slicesoft.dev`) |

`GITHUB_TOKEN` is provided automatically by GitHub Actions.

> The release and publish flow runs only in GitHub Actions. There are no local publish or release scripts.
