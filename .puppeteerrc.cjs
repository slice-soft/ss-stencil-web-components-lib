const { join } = require('path');

/**
 * Puppeteer keeps its browsers inside node_modules, so CI's node_modules cache
 * carries the pinned chrome-headless-shell the e2e tests run on (see
 * stencil.config.ts). `npm test`'s pretest installs it when it is missing.
 */
module.exports = {
  cacheDirectory: join(__dirname, 'node_modules', '.cache', 'puppeteer'),
};
