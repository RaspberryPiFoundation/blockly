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

suite('FieldColour', function () {
  setup(async function () {
    this.browser = await testSetup();
  });

  test('Use keyboard navigation to change the colour', async function () {
    // Validate the starting colour to ensure we're really changing it.
    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'fieldBlock', 'FIELDNAME'),
      '#ffff00',
    );

    // Navigate to the `fieldBlock` block's field and open it.
    await this.browser.keys([Key.Tab]);
    await this.browser.keys([Key.ArrowDown]);
    // Wait for the next animation frame.
    await this.browser.execute(
      () => new Promise((resolve) => requestAnimationFrame(() => resolve())),
    );
    await this.browser.keys([Key.ArrowDown]);
    await this.browser.keys([Key.ArrowRight]);
    await this.browser.keys([Key.Enter]);
    await waitForFocusWithin(this.browser, '.blocklyFieldColour');

    // Navigate to another colour and select it.
    await this.browser.keys([Key.ArrowDown]);
    await this.browser.keys([Key.Enter]);

    // Wait for the colour grid to close.
    await this.browser.$('.blocklyFieldColour').waitForExist({reverse: true});

    // Check that the colour value has changed and that the rect reflects the
    // colour value.
    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'fieldBlock', 'FIELDNAME'),
      '#33ff33',
    );
    const endField = await getFieldElement(
      this.browser,
      'fieldBlock',
      'FIELDNAME',
    );
    const endFill = await endField
      .$('.blocklyFieldRect')
      .getCSSProperty('fill');
    assert.strictEqual(endFill.parsed.hex, '#33ff33');
  });

  test('Use mouse and keyboard to change the colour on a full-block field', async function () {
    // Validate the starting colour to ensure we're really changing it.
    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'fullBlock', 'FIELDNAME'),
      '#ff0000',
    );

    // Open the `fullBlock` colour grid.
    const fullBlock = await getBlockElementById(this.browser, 'fullBlock');
    await fullBlock.click();
    await waitForFocusWithin(this.browser, '.blocklyFieldColour');

    // Navigate to another colour and select it.
    await this.browser.keys([Key.ArrowDown]);
    await this.browser.keys([Key.Enter]);

    // Wait for the colour grid to close.
    await this.browser.$('.blocklyFieldColour').waitForExist({reverse: true});

    // Check that the colour value has changed and that the block reflects the
    // colour value.
    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'fullBlock', 'FIELDNAME'),
      '#ff9900',
    );
    // The block is selected, which adds a second path for the highlight.
    const endFill = await fullBlock
      .$('.blocklyPath:not(.blocklyPathSelected)')
      .getCSSProperty('fill');
    assert.strictEqual(endFill.parsed.hex, '#ff9900');
  });
});
