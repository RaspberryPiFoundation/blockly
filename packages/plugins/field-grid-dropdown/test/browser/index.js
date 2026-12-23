/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Browser test setup for field-grid-dropdown.
 */

import * as Blockly from 'blockly';
import '../../src/index.js';

/**
 * An array of blocks that are defined only for the purposes of testing the
 * dropdown grid field's keyboard navigation and UI via webdriver.
 */
const testBlockDefinitions = [
  {
    type: 'test_custom_field_values_3_columns',
    message0: '3 columns %1',
    args0: [
      {
        type: 'field_grid_dropdown',
        name: 'FIELDNAME',
        columns: '3',
        options: [
          ['A', 'A'],
          ['B', 'B'],
          ['C', 'C'],
          ['D', 'D'],
          ['E', 'E'],
          ['F', 'F'],
          ['G', 'G'],
        ],
        alt: {
          type: 'field_label',
          text: `No field_grid_dropdown`,
        },
      },
    ],
    output: null,
    style: 'math_blocks',
  },
  {
    type: 'test_custom_field_values_4_columns',
    message0: '4 columns %1',
    args0: [
      {
        type: 'field_grid_dropdown',
        name: 'FIELDNAME',
        columns: '4',
        options: [
          ['A', 'A'],
          ['B', 'B'],
          ['C', 'C'],
          ['D', 'D'],
          ['E', 'E'],
          ['F', 'F'],
        ],
        alt: {
          type: 'field_label',
          text: `No field_grid_dropdown`,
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
        type: 'test_custom_field_values_3_columns',
        id: 'grid3',
        x: 100,
        y: 100,
      },
      {
        type: 'test_custom_field_values_4_columns',
        id: 'grid4',
        x: 100,
        y: 200,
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
