/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Browser harness for the Blockly plugin tests.
 *
 * This is the browser counterpart to node-setup.js: it configures Mocha and
 * pulls in the Mocha stylesheet and gets bundled with the tests.
 */

import 'mocha/mocha.css';

mocha.setup({
  ui: 'tdd',
  failZero: true,
});
