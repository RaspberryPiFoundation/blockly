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
    await this.browser.keys([Key.Tab]);
    await this.browser.keys([Key.ArrowDown]);
    await this.browser.keys([Key.ArrowRight]);
    await this.browser.keys([Key.Enter]);
    await waitForFocusWithin(this.browser, '.blocklyHtmlInput');
    await this.browser.keys(['9']);
    await this.browser.keys(['0']);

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
    // Reads the angle the dial shows from the end of its line, rounded to the
    // field's precision of 15.
    const getDialValue = async () => {
      const [x2, y2] = await this.browser.execute(() => {
        const line = document.querySelector('.blocklyAngleLine');
        return [
          Number(line.getAttribute('x2')),
          Number(line.getAttribute('y2')),
        ];
      });
      const degrees = (Math.atan2(50 - y2, x2 - 50) * 180) / Math.PI;
      return String((Math.round(degrees / 15) * 15 + 360) % 360);
    };

    assert.strictEqual(await getInlineValue(), String(INITIAL_VALUE));
    assert.strictEqual(await getDialValue(), await getInlineValue());

    // Hover above the centre of the dial and validate the inline editor value.
    const dial = await this.browser.$('.blocklyAngleCircle');
    await dial.moveTo({xOffset: 0, yOffset: -30});
    assert.strictEqual(await getDialValue(), '90');
    assert.strictEqual(await getInlineValue(), await getDialValue());

    // Enter a value into the inline editor and validate the dial.
    await this.browser.keys([Key.Backspace]);
    await this.browser.keys([Key.Backspace]);
    await this.browser.keys(['1']);
    await this.browser.keys(['8']);
    await this.browser.keys(['0']);
    assert.strictEqual(await getInlineValue(), '180');
    assert.strictEqual(await getDialValue(), await getInlineValue());
  });
});
