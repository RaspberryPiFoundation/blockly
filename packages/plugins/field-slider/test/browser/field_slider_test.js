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
} from '@blockly/dev-scripts';

suite('FieldSlider', function () {
  const INITIAL_VALUE = 50;
  setup(async function () {
    this.browser = await testSetup();
  });

  test('Clicking on the field enables editing', async function () {
    const sliderField = await getFieldElement(
      this.browser,
      'sliderBlock',
      'FIELDNAME',
    );
    await sliderField.click();
    await waitForFocusWithin(this.browser, '.fieldSlider');
    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'sliderBlock', 'FIELDNAME'),
      INITIAL_VALUE,
    );

    await this.browser.keys([Key.ArrowDown]);
    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'sliderBlock', 'FIELDNAME'),
      40,
    );
  });

  test('Changing via inline field editor updates the value', async function () {
    // Navigate to the `sliderBlock` block's field and open it.
    await this.browser.keys([Key.Tab]);
    await this.browser.keys([Key.ArrowDown]);
    await this.browser.keys([Key.ArrowRight]);
    await this.browser.keys([Key.Enter]);
    // Focus automatically goes to the slider element.
    await waitForFocusWithin(this.browser, '.fieldSlider');
    // Shift focus to the html input.
    await this.browser.keys([Key.Shift, Key.Tab]);

    await this.browser.keys(['9']);
    await this.browser.keys(['0']);

    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'sliderBlock', 'FIELDNAME'),
      90,
    );
  });

  test('Changing via drop-down editor updates the value', async function () {
    // Open the drop-down editor.
    const sliderField = await getFieldElement(
      this.browser,
      'sliderBlock',
      'FIELDNAME',
    );
    await sliderField.click();

    // Wait until the slider is visible.
    await this.browser.waitUntil(() =>
      this.browser.execute(
        () =>
          getComputedStyle(document.querySelector('.blocklyDropDownDiv'))
            .opacity === '1',
      ),
    );

    // Click just left of the center of the slider.
    const slider = await this.browser.$('.fieldSlider');
    await slider.click({x: -30, y: 0});

    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'sliderBlock', 'FIELDNAME'),
      20,
    );
  });

  // TODO: Skipping for now until main gets merged in. This currently catches on
  // the bug https://github.com/RaspberryPiFoundation/blockly/issues/10330 which
  // was fixed in main but is not yet merged into plugin-tests.
  // Ticket: https://github.com/RaspberryPiFoundation/blockly/issues/10798
  test.skip('Drop-down editor and inline editor sync their states', async function () {
    // Open the drop-down editor.
    const sliderField = await getFieldElement(
      this.browser,
      'sliderBlock',
      'FIELDNAME',
    );
    await sliderField.click();

    // Wait until the dropdown div is visible.
    await this.browser.waitUntil(() =>
      this.browser.execute(
        () =>
          getComputedStyle(document.querySelector('.blocklyDropDownDiv'))
            .opacity === '1',
      ),
    );

    const getInlineValue = () =>
      this.browser.execute(
        () => document.querySelector('.blocklyHtmlInput').value,
      );
    const getSliderValue = () =>
      this.browser.execute(
        () => document.querySelector('input.fieldSlider').value,
      );

    assert.strictEqual(await getInlineValue(), String(INITIAL_VALUE));

    // Change the value via the slider and validate the inline editor value.
    const slider = await this.browser.$('.fieldSlider');
    await slider.click({x: -30, y: 0});
    assert.strictEqual(await getInlineValue(), await getSliderValue());

    // Enter a value into the inline editor and validate the slider value.
    await this.browser.keys([Key.Shift, Key.Tab]);
    await this.browser.keys(['3']);
    await this.browser.keys(['0']);
    assert.strictEqual(await getInlineValue(), await getSliderValue());
  });
});
