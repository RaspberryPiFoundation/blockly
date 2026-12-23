/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import {assert} from 'chai';
import {Key} from 'webdriverio';
import {
  testSetup,
  getFieldValueOfBlock,
  waitForFocusWithin,
} from '@blockly/dev-scripts';

suite('FieldMultilineInput', function () {
  setup(async function () {
    this.browser = await testSetup();
  });

  test('Use keyboard navigation to update text', async function () {
    // Navigate to the `multilineBlock` block's field and open it.
    await this.browser.keys([Key.Tab]);
    await this.browser.keys([Key.ArrowDown]);
    await this.browser.keys([Key.ArrowRight]);
    await this.browser.keys([Key.Enter]);
    await waitForFocusWithin(this.browser, '.blocklyHtmlTextAreaInput');

    // Edit the text.
    await this.browser.keys(['s']);
    await this.browser.keys(['o']);
    await this.browser.keys(['m']);
    await this.browser.keys(['e']);
    await this.browser.keys([Key.Shift, Key.Enter]);
    await this.browser.keys(['t']);
    await this.browser.keys(['e']);
    await this.browser.keys(['x']);
    await this.browser.keys(['t']);
    await this.browser.keys([Key.Enter]);

    // Wait for the editor to close.
    await this.browser
      .$('.blocklyHtmlTextAreaInput')
      .waitForExist({reverse: true});

    assert.strictEqual(
      await getFieldValueOfBlock(this.browser, 'multilineBlock', 'FIELDNAME'),
      'some\ntext',
    );
  });
});
