/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import {assert} from 'chai';
import {Key} from 'webdriverio';
import {
  testSetup,
  getFieldElement,
  getFieldValueOfBlock,
  waitForFocusWithin,
  getBlockElementById,
} from '@blockly/dev-scripts';

suite('FieldGridDropdown', function () {
  setup(async function () {
    this.browser = await testSetup();
  });

  suite('Keyboard Navigation', function () {
    test('Use mouse and keyboard navigation to select a value', async function () {
      const gridBlock = await getFieldElement(
        this.browser,
        'grid4',
        'FIELDNAME',
      );
      await gridBlock.click();
      await waitForFocusWithin(this.browser, '.blocklyFieldGrid');
      await this.browser.keys([Key.ArrowDown]);
      await this.browser.keys([Key.Enter]);
      // Wait for the grid to close.
      await this.browser.$('.blocklyFieldGrid').waitForExist({reverse: true});

      assert.strictEqual(
        await getFieldValueOfBlock(this.browser, 'grid4', 'FIELDNAME'),
        'E',
      );
    });
    test('Escape key closes the grid', async function () {
      const gridBlock = await getFieldElement(
        this.browser,
        'grid3',
        'FIELDNAME',
      );
      await gridBlock.click();
      await waitForFocusWithin(this.browser, '.blocklyFieldGrid');
      await this.browser.keys([Key.ArrowRight]);
      await this.browser.keys([Key.Escape]);
      // Wait for the grid to close.
      await this.browser.$('.blocklyFieldGrid').waitForExist({reverse: true});

      assert.strictEqual(
        await getFieldValueOfBlock(this.browser, 'grid3', 'FIELDNAME'),
        'A',
      );
    });
    test('Use keyboard navigation to select a value', async function () {
      // Navigate to the `grid3` block's field and open it.
      await this.browser.keys([Key.Tab]);
      await this.browser.keys([Key.ArrowDown]);
      await this.browser.keys([Key.ArrowRight]);
      await this.browser.keys([Key.Enter]);
      await waitForFocusWithin(this.browser, '.blocklyFieldGrid');
      // Select 'D'.
      await this.browser.keys([Key.ArrowDown]);
      await this.browser.keys([Key.Enter]);
      // Wait for the grid to close.
      await this.browser.$('.blocklyFieldGrid').waitForExist({reverse: true});

      assert.strictEqual(
        await getFieldValueOfBlock(this.browser, 'grid3', 'FIELDNAME'),
        'D',
      );
    });
  });
});
