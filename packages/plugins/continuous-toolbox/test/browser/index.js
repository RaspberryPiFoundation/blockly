/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Browser test setup for continuous-toolbox.
 */

import * as Blockly from 'blockly';
import {toolboxCategories} from '@blockly/dev-tools';
import '../../src/index.js';
import {registerContinuousToolbox} from '../../src/index.js';

// Export Blockly into the global namespace to make it easier to debug from the
// console.
globalThis.Blockly = Blockly;
registerContinuousToolbox();
Blockly.inject('blocklyDiv', {
  toolbox: toolboxCategories,
  plugins: {
    flyoutsVerticalToolbox: 'ContinuousFlyout',
    metricsManager: 'ContinuousMetrics',
    toolbox: 'ContinuousToolbox',
  },
});
