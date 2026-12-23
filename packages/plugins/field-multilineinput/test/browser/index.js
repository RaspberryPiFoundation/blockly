/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Browser test setup for field-multilineinput.
 */

import * as Blockly from 'blockly';
import {registerFieldMultilineInput} from '../../src/index.js';

/**
 * An array of blocks that are defined only for the purposes of testing the
 * multilineinput field's keyboard navigation and UI via webdriver.
 */
const testBlockDefinitions = [
  {
    type: 'test_field',
    message0: '%1',
    args0: [
      {
        type: 'field_multilinetext',
        name: 'FIELDNAME',
        spellcheck: false,
        text: 'Lorem ipsum dolor sit amet',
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
        type: 'test_field',
        id: 'multilineBlock',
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
registerFieldMultilineInput();
Blockly.defineBlocksWithJsonArray(testBlockDefinitions);
Blockly.inject('blocklyDiv');
Blockly.serialization.workspaces.load(blocksJson, Blockly.getMainWorkspace());
