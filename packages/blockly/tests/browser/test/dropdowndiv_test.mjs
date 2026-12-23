/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import * as chai from 'chai';
import {testFileLocations, testSetup} from './test_setup.mjs';

suite('DropDownDiv', function () {
  this.timeout(0);

  suiteSetup(async function () {
    this.browser = await testSetup(testFileLocations.PLAYGROUND);
  });

  test('show() with bounds set positions and shows div near specified location', async function () {
    await this.browser.execute(() => {
      const workspace = Blockly.getMainWorkspace();
      Blockly.DropDownDiv.setBoundsElement(document.body);
      const block = Blockly.serialization.blocks.append(
        {'type': 'text', 'fields': {'TEXT': ''}},
        workspace,
      );
      const field = Array.from(block.getFields())[0];

      Blockly.DropDownDiv.show(field, false, 50, 60, 70, 80, false);
    });
    // Wait for the slide-in animation to finish.
    await this.browser.$('.blocklyDropDownDiv').waitForStable();

    const result = await this.browser.execute(() => {
      const dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
      const bounds = dropDownDivElem.getBoundingClientRect();
      return {
        opacity: dropDownDivElem.style.opacity,
        left: bounds.left,
        top: bounds.top,
        width: bounds.width,
        paddingY: Blockly.DropDownDiv.PADDING_Y,
      };
    });

    chai.assert.strictEqual(
      result.opacity,
      '1',
      'Expected the div to be shown',
    );
    // The div is centered horizontally on the requested x, and its top edge
    // slides down to PADDING_Y below the requested y.
    chai.assert.strictEqual(result.left, 50 - result.width / 2);
    chai.assert.strictEqual(result.top, 60 + result.paddingY);
  });
});
