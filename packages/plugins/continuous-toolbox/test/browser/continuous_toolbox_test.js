/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import {assert} from 'chai';
import {Key} from 'webdriverio';
import {testSetup} from '@blockly/dev-scripts';

suite('ContinuousToolbox', function () {
  setup(async function () {
    this.browser = await testSetup();
  });

  test('Flyout scrolls to selected category', async function () {
    // Navigate to the Loops category and highlight the first block.
    await this.browser.keys([Key.Tab]);
    await this.browser.keys([Key.ArrowDown]);

    // Wait until the flyout finishes scrolling.
    await this.browser
      .$$('.blocklyFlyout .blocklyBlockCanvas')[0]
      .waitForStable({
        timeoutMsg: 'Flyout did not finish scrolling',
      });

    await this.browser.keys([Key.ArrowRight]);

    const [isFlyoutLabel, labelText] = await this.browser.execute(() => {
      const element = Blockly.getFocusManager()
        .getFocusedNode()
        .getFocusableElement();
      return [
        element.classList.contains('blocklyFlyoutLabel'),
        element.textContent,
      ];
    });

    assert.isTrue(
      isFlyoutLabel,
      'Expected focused element to be a flyout label',
    );
    assert.strictEqual(labelText, 'Loops');
  });

  test('Category highlight updates on scroll', async function () {
    // Scroll the mouse wheel down to the Math section. 300, 200 puts us over
    // the toolbox flyout, 1400px down takes us somewhere near the middle of the
    // Math section.
    await this.browser
      .action('wheel')
      .scroll({x: 300, y: 200, deltaY: 1400})
      .perform();

    const [isLogicSelected, isMathSelected] = await this.browser.execute(() => {
      const isSelected = (categoryName) =>
        Array.from(document.querySelectorAll('.blocklyToolboxCategory'))
          .find((category) => category.textContent === categoryName)
          .classList.contains('blocklyToolboxSelected');
      return [isSelected('Logic'), isSelected('Math')];
    });

    assert.isFalse(isLogicSelected);
    assert.isTrue(isMathSelected);
  });
});
