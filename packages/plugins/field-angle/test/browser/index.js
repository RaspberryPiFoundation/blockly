/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Browser test setup for field-angle.
 */

import * as Blockly from 'blockly';
import {registerFieldAngle} from '../../src/index.js';

/**
 * An array of blocks that are defined only for the purposes of testing the
 * angle field's keyboard navigation and UI via webdriver.
 */
const testBlockDefinitions = [
  {
    type: 'test_custom_field_values',
    message0: '%1',
    args0: [
      {
        type: 'field_angle',
        name: 'FIELDNAME',
        value: 45,
        alt: {
          type: 'field_label',
          text: `No field_angle`,
        },
      },
    ],
    output: null,
    style: 'math_blocks',
  },
];

const blocksJson = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'test_custom_field_values',
        id: 'angleBlock',
        x: 50,
        y: 50,
      },
    ],
  },
};

// Export Blockly into the global namespace to make it easier to debug from the
// console.
globalThis.Blockly = Blockly;

// Register, define and load blocks
registerFieldAngle();
Blockly.defineBlocksWithJsonArray(testBlockDefinitions);
Blockly.inject('blocklyDiv');
Blockly.serialization.workspaces.load(blocksJson, Blockly.getMainWorkspace());
