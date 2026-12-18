/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Browser test setup for field-slider.
 */

import * as Blockly from 'blockly';
import '../../src/index.js';

/**
 * An array of blocks that are defined only for the purposes of testing the
 * slider field's keyboard navigation and UI via webdriver.
 */
const testBlockDefinitions = [
  {
    type: 'test_custom_field_values',
    message0: '%1',
    args0: [
      {
        type: 'field_slider',
        name: 'FIELDNAME',
        min: 0,
        max: 100,
        precision: 10,
        value: 50,
        alt: {
          type: 'field_label',
          text: `No field_slider`,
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
        id: 'sliderBlock',
        x: 50,
        y: 50,
      },
    ],
  },
};

// Export Blockly into the global namespace to make it easier to debug from the
// console.
globalThis.Blockly = Blockly;

// Define and load blocks
Blockly.defineBlocksWithJsonArray(testBlockDefinitions);
Blockly.inject('blocklyDiv');
Blockly.serialization.workspaces.load(blocksJson, Blockly.getMainWorkspace());
