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

suite('FieldAngle', function () {
  const INITIAL_VALUE = 45;
  setup(async function () {
    this.browser = await testSetup();
  });

  test('Clicking on the field enables editing', async function () {
    const angleField = await getFieldElement(
      this.browser,
      'angleBlock',
      'FIELDNAME',
    );
    await angleField.click();
    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'angleBlock', 'FIELDNAME'),
      INITIAL_VALUE,
    );

    await this.browser.keys([Key.ArrowDown]);
    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'angleBlock', 'FIELDNAME'),
      30,
    );
  });

  test('Changing via inline field editor updates the value', async function () {
    // Navigate to the `angleBlock` block's field and open it.
    await this.browser.keys([
      Key.Tab,
      Key.ArrowDown,
      Key.ArrowRight,
      Key.Enter,
    ]);
    await waitForFocusWithin(this.browser, '.blocklyHtmlInput');
    await this.browser.keys(['9', '0']);

    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'angleBlock', 'FIELDNAME'),
      90,
    );
  });

  test('Changing via drop-down editor updates the value', async function () {
    // Open the drop-down editor.
    const angleField = await getFieldElement(
      this.browser,
      'angleBlock',
      'FIELDNAME',
    );
    await angleField.click();

    // Wait until the dropdown div is visible.
    await this.browser.waitUntil(() =>
      this.browser.execute(
        () =>
          getComputedStyle(document.querySelector('.blocklyDropDownDiv'))
            .opacity === '1',
      ),
    );

    // Click just left of the center of the dial.
    const dial = await this.browser.$('.blocklyAngleCircle');
    await dial.click({x: -30, y: 0});

    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'angleBlock', 'FIELDNAME'),
      180,
    );
  });

  test('Drop-down editor and inline editor sync their states', async function () {
    // Open the drop-down editor.
    const angleField = await getFieldElement(
      this.browser,
      'angleBlock',
      'FIELDNAME',
    );
    await angleField.click();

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
    // The angle line runs from the dial's centre (50, 50) to its edge, at
    // radius 49.
    const getLineEnd = () =>
      this.browser.execute(() => {
        const line = document.querySelector('.blocklyAngleLine');
        return [
          Number(line.getAttribute('x2')),
          Number(line.getAttribute('y2')),
        ];
      });

    assert.strictEqual(await getInlineValue(), String(INITIAL_VALUE));

    // Hover above the centre of the dial and validate the inline editor value.
    const dial = await this.browser.$('.blocklyAngleCircle');
    await dial.moveTo({xOffset: 0, yOffset: -30});
    assert.strictEqual(await getInlineValue(), '90');

    // Enter a value into the inline editor and validate the dial line position.
    await this.browser.keys([Key.Backspace, Key.Backspace, '1', '8', '0']);
    const [x2, y2] = await getLineEnd();
    assert.closeTo(x2, 1, 0.001);
    assert.closeTo(y2, 50, 0.001);
  });
});
