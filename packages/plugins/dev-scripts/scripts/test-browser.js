/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A browser test script for Blockly extension packages.
 * This script:
 *   Runs WebdriverIO tests on all *_test.js tests in the test/browser/
 * directory.
 */

import {globSync} from 'node:fs';
import {copyFile, readFile, realpath} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {styleText} from 'node:util';
import {build} from 'esbuild';
import Mocha from 'mocha';
import {mochaHooks} from '../config/webdriver-setup.js';

const appDirectory = await realpath(process.cwd());
const outDir = join(appDirectory, 'build/browser');
const resolveApp = (relativePath) => resolve(appDirectory, relativePath);
const testDir = resolveApp('test');
const outfile = resolve(outDir, 'test-bundle.js');

const packageJson = JSON.parse(
  await readFile(resolveApp('package.json'), 'utf8'),
);

console.log(`Building tests for ${packageJson.name}`);

const tests = globSync('browser/*_test.js', {cwd: testDir}).sort();

if (!tests.length) {
  console.log(
    styleText('yellow', 'Warning: No tests found') +
      '\n' +
      'There were no ' +
      styleText('yellow', 'test/browser/*_test.js') +
      ' files found in your package.\n',
  );
  process.exit(0);
}

await build({
  entryPoints: [resolveApp('test/browser/index.js')],
  bundle: true,
  sourcemap: true,
  outfile: outfile,
  logLevel: 'warning',
});

await copyFile(
  new URL('../config/browser_test.html', import.meta.url),
  resolve(outDir, 'browser_test.html'),
);

// Read by testSetup() in webdriver-setup.js.
process.env.BLOCKLY_TEST_PAGE_URL = pathToFileURL(
  resolve(outDir, 'browser_test.html'),
).href;

console.log(`Running browser tests for ${packageJson.name}`);
const mocha = new Mocha({ui: 'tdd', timeout: 10000});
mocha.rootHooks(mochaHooks);
for (const test of tests) {
  mocha.addFile(resolve(testDir, test));
}
await mocha.loadFilesAsync();
mocha.run((failures) => {
  process.exitCode = failures ? 1 : 0;
});
