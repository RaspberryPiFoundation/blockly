/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Node.js script to run automated functional tests in
 * Chrome, via webdriver.
 *
 * This file is to be used in the suiteSetup for any automated functional test.
 */

import * as webdriverio from 'webdriverio';

let driver = null;

/**
 * Start up the test page. This should only be done once, to avoid
 * constantly popping browser windows open and closed.
 * @returns {Promise<object>} A Promise that resolves to a webdriverIO browser
 *     that tests can manipulate.
 */
export async function driverSetup() {
  const options = {
    capabilities: {
      'browserName': 'chrome',
      'unhandledPromptBehavior': 'ignore',
      'goog:chromeOptions': {
        args: ['--allow-file-access-from-files'],
      },
    },
    logLevel: 'warn',
  };

  // Run in headless mode on Github Actions.
  if (process.env.CI) {
    options.capabilities['goog:chromeOptions'].args.push(
      '--headless',
      '--no-sandbox',
      '--disable-dev-shm-usage',
    );
  }
  // Use webdriver to bring up the page
  console.log('Starting webdriverio...');
  driver = await webdriverio.remote(options);
  // Chrome only fires focus events while the page has OS focus, so tests that
  // rely on them fail whenever another window is in front. Emulate page focus so
  // the outcome doesn't depend on which window is active.
  const puppeteer = await driver.getPuppeteer();
  const [page] = await puppeteer.pages();
  const session = await page.createCDPSession();
  await session.send('Emulation.setFocusEmulationEnabled', {enabled: true});
  await driver.setWindowSize(800, 600);
  await driver.setViewport({width: 800, height: 600});
  return driver;
}

/**
 * End the webdriverIO session.
 * @returns {Promise<void>} A Promise that resolves after the actions have been completed.
 */
export async function driverTeardown() {
  await driver?.deleteSession();
  driver = null;
}

/**
 * Navigate to the correct URL for the test, using the shared driver.
 * @param {string=} url The URL to open. Defaults to the plugin's test page
 *   built by the test-browser script.
 * @returns {Promise<object>} A Promise that resolves to a webdriverIO browser
 *   that tests can manipulate.
 */
export async function testSetup(url = process.env.BLOCKLY_TEST_PAGE_URL) {
  if (!driver) {
    await driverSetup();
  }
  await driver.url(url);
  // Wait for the workspace to exist and be rendered.
  await driver
    .$$('.blocklySvg .blocklyWorkspace > .blocklyBlockCanvas')[0]
    .waitForExist({timeout: 2000});
  return driver;
}

/**
 * Hooks to run before the first test and after the last test. These create a
 * shared chromedriver instance, so we don't have to fire up a new one for every
 * suite.
 */
export const mochaHooks = {
  async beforeAll() {
    // Set a long timeout for startup.
    this.timeout(10000);
    await driverSetup();
  },
  async afterAll() {
    await driverTeardown();
  },
};
