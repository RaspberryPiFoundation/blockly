/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A 'test' script for Blockly extension packages.
 * This script:
 *   Runs mocha tests on all *.mocha.js tests in the test directory.
 * @author samelh@google.com (Sam El-Husseini)
 */

import {
  existsSync,
  globSync,
  readFileSync,
  realpathSync,
} from 'node:fs';
import {join, resolve} from 'path';
import {pathToFileURL} from 'url';
import {build} from 'esbuild';
import chalk from 'chalk';
import Mocha from 'mocha';
import {mochaHooks} from '../config/node-setup.js';

const appDirectory = realpathSync(process.cwd());
const outDir = join(appDirectory, 'build/node');
const resolveApp = (relativePath) => resolve(appDirectory, relativePath);
const testDir = resolveApp('test');
const outfile = resolve(outDir, 'mocha-bundle.cjs');

const packageJson = JSON.parse(
  readFileSync(resolveApp('package.json'), 'utf8'),
);
console.log(`Building tests for ${packageJson.name}`);

const tests = globSync('*.mocha.js', {cwd: testDir}).sort();

if (!tests.length) {
  console.log(
    chalk.yellow(`Warning: No tests found`) +
      '\n' +
      'There were no ' +
      chalk.yellow('test/*.mocha.js') +
      ' files found ' +
      'in your package.\n',
  );
  process.exit(0);
}

let mochaConfig = {
  ui: 'tdd',
};
// If custom configuration exists, use that instead
if (existsSync(join(testDir, '.mocharc.js'))) {
  // The default export covers both ESM (export default) and CommonJS
  // (module.exports) config files.
  mochaConfig = (await import(pathToFileURL(join(testDir, '.mocharc.js')).href))
    .default;
}

await build({
  stdin: {
    contents: tests.map((file) => `import './test/${file}';`).join('\n'),
    resolveDir: appDirectory,
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  sourcemap: true,
  outfile: outfile,
  packages: 'external',
  logLevel: 'warning',
});

console.log(`Running tests for ${packageJson.name}`);
// Instantiate a Mocha instance.
const mocha = new Mocha(mochaConfig);
mocha.rootHooks(mochaHooks);

mocha.addFile(outfile);
// Run the tests.
mocha.run((failures) => {
  // exit with non-zero status if there were failures.
  process.exitCode = failures ? 1 : 0;
});
