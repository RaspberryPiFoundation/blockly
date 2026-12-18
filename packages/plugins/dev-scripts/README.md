# @blockly/dev-scripts [![Built on Blockly](https://tinyurl.com/built-on-blockly)](https://github.com/google/blockly)

This package includes scripts and configuration files used by Blockly plugins.

## Available Scripts

### `blockly-scripts start`

Runs the package in development mode.

Open [http://localhost:3000/test](http://localhost:3000/test) to view the test
playground in the browser. The page will reload if you make edits.

### `blockly-scripts build`

Builds the package into the `dist/esm` and `dist/cjs` directories.

### `blockly-scripts clean`

Deletes the `dist` and `build` directories if they exist.

### `blockly-scripts test`

Runs any mocha tests that match `test/*.mocha.js` in Node.

### `blockly-scripts test-mocha-interactive`

Runs any mocha tests that match `test/*.mocha.js` in an interactive browser
session.

### `blockly-scripts test-browser`

Runs any tests that match the pattern `test/browser/*_test.js` in a WebdriverIO
browser session. Used for UI, keyboard navigation, or any browser-specific tests
which the node tests cannot cover.

When writing WebdriverIO tests, there are some helper functions available which
can be imported from `@blockly/dev-scripts`:

 - getBlockElementById
 - getFieldValueOfBlock
 - getFieldElement
 - waitForFocusWithin
