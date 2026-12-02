/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Prepares the files esbuild needs to bundle a plugin's Mocha
 * tests for running in the browser.
 */

import {globSync} from 'node:fs';
import * as fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import * as path from 'node:path';

const require = createRequire(import.meta.url);

const PAGE = path.join(import.meta.dirname, 'index.html');

/**
 * Writes out a file that loads the in-browser Mocha setup and the tests
 * themselves, and acts as an entrypoint for esbuild to bundle the test suite.
 * @param {string} testDir The directory containing the tests.
 * @param {string} outDir The directory to write the entrypoint into, two levels
 *     below the plugin root.
 * @returns {Promise<{entryPoint: string, tests: !Array<string>}>} The path of
 *     the entrypoint and the test files it imports.
 */
async function writeEntryPoint(testDir, outDir) {
  const entryPoint = path.join(outDir, 'bundle-entry.js');
  const tests = globSync('*.mocha.js', {cwd: testDir}).sort();

  await fs.writeFile(
    entryPoint,
    [
      `import '@blockly/dev-scripts/config/browser-setup.js';`,
      ...tests.map((file) => `import '../../test/${file}';`),
    ].join('\n'),
  );
  return {entryPoint, tests};
}

/**
 * Writes the test page, Mocha's browser build, and an esbuild entrypoint that
 * imports the setup module and every test/*.mocha.js file into the plugin's
 * test output directory.
 * @param {string} appDirectory The plugin's root directory.
 * @returns {Promise<{outDir: string, entryPoint: string,
 *     tests: !Array<string>}>} The output directory, the path of the
 *     entrypoint, and the test files it imports.
 */
export async function prepareMochaBundle(appDirectory) {
  const outDir = path.join(appDirectory, 'build/mocha');
  await fs.mkdir(outDir, {recursive: true});
  await fs.copyFile(PAGE, path.join(outDir, 'index.html'));
  // Resolve and copy Mocha's prebuilt browser distribution.
  await fs.copyFile(
    require.resolve('mocha/mocha.js'),
    path.join(outDir, 'mocha.js'),
  );
  const result = await writeEntryPoint(path.join(appDirectory, 'test'), outDir);
  return {outDir, ...result};
}
