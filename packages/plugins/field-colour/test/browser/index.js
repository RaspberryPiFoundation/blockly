/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Browser test setup for field-colour.
 */

import * as Blockly from 'blockly';
import {registerFieldColour} from '../../src/index.js';

/**
 * An array of blocks that are defined only for the purposes of testing the
 * colour field's keyboard navigation and UI via webdriver.
 */
const testBlockDefinitions = [
  {
    type: 'test_full_block',
    message0: '%1',
    args0: [
      {
        type: 'field_colour',
        name: 'FIELDNAME',
        colour: '#ff0000',
      },
    ],
    output: null,
    style: 'math_blocks',
  },
  {
    type: 'test_field_block',
    message0: 'colour %1',
    args0: [
      {
        type: 'field_colour',
        name: 'FIELDNAME',
        colour: '#ffff00',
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
        type: 'test_full_block',
        id: 'fullBlock',
        x: 50,
        y: 50,
      },
      {
        type: 'test_field_block',
        id: 'fieldBlock',
        x: 50,
        y: 150,
      },
    ],
  },
};

// Export Blockly into the global namespace to make it easier to debug from the
// console.
globalThis.Blockly = Blockly;

// Register, define, and load blocks
registerFieldColour();
Blockly.defineBlocksWithJsonArray(testBlockDefinitions);
Blockly.inject('blocklyDiv', {renderer: 'zelos'});
Blockly.serialization.workspaces.load(blocksJson, Blockly.getMainWorkspace());
