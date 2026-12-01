import { existsSync } from 'fs';
import { join } from 'path';
import { Browser, computeExecutablePath } from '@puppeteer/browsers';
import { PUPPETEER_REVISIONS } from 'puppeteer-core/internal/revisions.js';
import { Config } from '@stencil/core';
import { sass } from '@stencil/sass';
// Framework wrappers (React, Angular, Vue) will be generated as separate published packages
// via GitHub Actions — not via sibling-path output targets, which write outside the CI
// workspace and are never captured in the build artifact.
// To re-enable locally: import { reactOutputTarget } from '@stencil/react-output-target'
// and add the target to outputTargets with a local outDir.
// import { reactOutputTarget } from '@stencil/react-output-target';

// The playground is local only (git-ignored). When src/playground.html exists,
// the dev server serves it as the index; otherwise the bare src/index.html.
const PLAYGROUND = 'src/playground.html';

// e2e runs on the chrome-headless-shell that puppeteer pins (installed by
// `npm test`'s pretest into node_modules/.cache/puppeteer, where
// .puppeteerrc.cjs keeps it so CI's node_modules cache carries it), not on
// whatever Google Chrome the machine has (Stencil's
// default channel). Computed styles are recorded in snapshots, and Chrome
// changes how it writes some of them: Chrome 158, on the GitHub runner image
// of 2026-11-22, writes `flex-end` as `flow-end` (same layout) and broke the
// modal's snapshot on every branch. With the pinned binary, local and CI run
// the same browser, and a new Chrome arrives only with a puppeteer update.
const TEST_BROWSER = computeExecutablePath({
  browser: Browser.CHROMEHEADLESSSHELL,
  buildId: PUPPETEER_REVISIONS['chrome-headless-shell'],
  cacheDir: process.env.PUPPETEER_CACHE_DIR ?? join(__dirname, 'node_modules', '.cache', 'puppeteer'),
});

// Stencil 4.45 launches puppeteer from PUPPETEER_EXECUTABLE_PATH, else asks
// puppeteer, and its fallback passes puppeteer 25's executablePath() Promise on
// unawaited ("Browser was not found at … [object Promise]"). Naming the pinned
// browser in the environment keeps both paths on it.
process.env.PUPPETEER_EXECUTABLE_PATH ??= TEST_BROWSER;

export const config: Config = {
  namespace: 'ss-stencil-web-components-lib',
  srcIndexHtml: existsSync(PLAYGROUND) ? PLAYGROUND : 'src/index.html',
  globalStyle: 'src/global/global.scss',
  plugins: [
    sass(),
  ],
  outputTargets: [
    {
      type: 'dist',
      esmLoaderPath: '../loader',
    },
    {
      type: 'dist-custom-elements',
      customElementsExportBehavior: 'auto-define-custom-elements',
      externalRuntime: false,
    },
    {
      type: 'docs-readme',
      footer: '*Built with love ❤️ by [Slice Soft](https://slicesoft.dev/) Team*',
    },
    {
      type: 'www',
      serviceWorker: null,
      // DEV ONLY — test brands (test/brands/<brand>/_variables.css, _dark.css),
      // loaded by the playground on top of the CDN design tokens. Not in dist/loader.
      copy: [
        { src: '../test/tokens', dest: 'test-tokens' },
        { src: '../test/brands', dest: 'test-brands' },
        { src: '../test/tokens.config.json', dest: 'tokens.config.json' },
      ],
    },
    {
      type: 'docs-vscode',
      file: 'vscode-data.json',
    },
    // Framework wrapper targets — planned for a future phase as separate published packages.
    // Each framework package (react, angular, vue) will have its own repo and workflow.
    // reactOutputTarget({
    //   outDir: '../ss-stencil-web-components-lib-react/src/components',
    // }),
  ],
  extras: {
    experimentalSlotFixes: true,
    // Since 4.4x Stencil also adopts globalStyle (reset.css included) into every
    // shadow root, after the component's own sheet, so equal-specificity reset
    // rules win: muted text turns foreground, inputs change font and line
    // height. Components style themselves from their own tokens; keep them so.
    addGlobalStyleToComponents: false,
  },
  testing: {
    browserHeadless: "shell",
    browserExecutablePath: TEST_BROWSER,
    // Ubuntu 23.10+ (GitHub's ubuntu-26.04 runner) blocks the user namespaces
    // Chrome's sandbox needs for any binary without its own AppArmor profile,
    // which the system Chrome has and the pinned one does not: it exits with
    // "No usable sandbox!". The tests load only this repo's pages, so CI runs
    // without the sandbox; locally it stays on.
    browserArgs: process.env.CI ? ['--no-sandbox'] : [],
    // Runs after Stencil's own setup file, so the timeout it sets wins. See
    // src/test/jest-setup.ts.
    setupFilesAfterEnv: ['<rootDir>/src/test/jest-setup.ts'],
  },
    devServer: {
    reloadStrategy: 'pageReload',
  },
  docs: {
    markdown: {
      targetComponent: {
        textColor: '#fff',
        background: '#000',
      },
    },
  },
};
