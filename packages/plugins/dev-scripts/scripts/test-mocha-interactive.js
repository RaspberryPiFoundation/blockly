/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview An interactive browser test script for Blockly extension
 * packages. It bundles every test/*.mocha.js file into one script, then serves
 * a page that runs them in the browser and reloads when they change.
 */

import {readFile, realpath} from 'node:fs/promises';
import {resolve} from 'node:path';
import {styleText} from 'node:util';

import {context} from 'esbuild';
import open from 'open';
import {prepareMochaBundle} from '../config/prepare_mocha_bundle.js';

const appDirectory = await realpath(process.cwd());

const packageJson = JSON.parse(
  await readFile(resolve(appDirectory, 'package.json'), 'utf8'),
);
console.log(`Building interactive mocha tests for ${packageJson.name}`);

const {outDir, entryPoint, tests} = await prepareMochaBundle(appDirectory);
if (!tests.length) {
  console.log(
    styleText('yellow', 'Warning: No tests found') +
      '\n' +
      'There were no ' +
      styleText('yellow', 'test/*.mocha.js') +
      ' files found in your package.\n',
  );
  process.exit(0);
}

/**
 * An esbuild plugin that replaces Node's fs with an empty module. Some tests
 * read golden files from disk; this lets them bundle for the browser, where
 * they skip themselves because fs.readFileSync is missing.
 */
const emptyFsPlugin = {
  name: 'empty-fs',
  setup(build) {
    build.onResolve({filter: /^(node:)?fs$/}, (args) => ({
      path: args.path,
      namespace: 'empty-fs',
    }));
    build.onLoad({filter: /.*/, namespace: 'empty-fs'}, () => ({
      contents: 'export default {};',
    }));
  },
};

const ctx = await context({
  entryPoints: [entryPoint],
  bundle: true,
  platform: 'browser',
  sourcemap: true,
  outfile: resolve(outDir, 'mocha-bundle.js'),
  // Read by @blockly/dev-tools; matches the webpack config's DefinePlugin.
  define: {'process.env.PACKAGE_NAME': JSON.stringify(packageJson.name)},
  plugins: [emptyFsPlugin],
  logLevel: 'warning',
});
await ctx.watch();
const {port} = await ctx.serve({servedir: outDir, host: 'localhost'});
const url = `http://localhost:${port}/`;
console.log(`Serving tests at ${url}`);

// If the --no-open option was passed in, respect it.
if (!process.argv.slice(2).includes('--no-open')) {
  await open(url);
}
