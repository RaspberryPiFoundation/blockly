/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Module that provides helper methods for webdriverIO tests.
 *
 * Note: In this file many functions return browser elements that can be clicked
 * or otherwise interacted with through WebDriverIO. These elements are not the
 * raw HTML and SVG elements on the page; they are identifiers that WebDriverIO
 * can use to find those elements.
 */

/**
 * Gets a block's element, searching every workspace, including flyouts and
 * mutators.
 * @param {object} browser The active WebdriverIO Browser object.
 * @param {string} id The ID of the Blockly block to search for.
 * @returns {Promise<object>} A Promise that resolves to the root SVG element of
 *     the block with the given ID, as an interactable browser element.
 */
export async function getBlockElementById(browser, id) {
  const elementRef = await browser.execute((id) => {
    const block = Blockly.common
      .getAllWorkspaces()
      .map((ws) => ws.getBlockById(id))
      .find((b) => b);
    return block?.getSvgRoot() ?? null;
  }, id);
  if (!elementRef) throw new Error(`No block with ID "${id}" found`);
  return browser.$(elementRef);
}

/**
 * @param {object} browser The active WebdriverIO Browser object.
 * @param {string} blockId The ID of the Blockly block to search for.
 * @param {string} fieldName The name of the field on which to return the value.
 * @returns {Promise<*>} A Promise that resolves to the field value of the given name on the
 *      block with the given ID.
 */
export async function getFieldValueOfBlock(browser, blockId, fieldName) {
  return browser.execute(
    (blockId, fieldName) => {
      return Blockly.getMainWorkspace()
        .getBlockById(blockId)
        .getField(fieldName)
        .getValue();
    },
    blockId,
    fieldName,
  );
}

/**
 * Gets a field's element, for example to click it and open its editor.
 * @param {object} browser The active WebdriverIO Browser object.
 * @param {string} blockId The ID of the block that contains the field.
 * @param {string} fieldName The name of the field.
 * @returns {Promise<object>} A Promise that resolves to the field's root SVG
 *     element, as an interactable browser element.
 */
export async function getFieldElement(browser, blockId, fieldName) {
  // execute returns a raw element reference; $ makes it interactable.
  const elementRef = await browser.execute(
    (blockId, fieldName) =>
      Blockly.getMainWorkspace()
        .getBlockById(blockId)
        .getField(fieldName)
        .getSvgRoot(),
    blockId,
    fieldName,
  );
  return browser.$(elementRef);
}

/**
 * Waits until browser focus is on, or inside, the element matching the given
 * selector. Use it to wait for an editor or dropdown to open before sending it
 * key presses.
 * @param {object} browser The active WebdriverIO Browser object.
 * @param {string} selector A CSS selector for the element that should contain
 *     focus.
 * @param {number=} timeout How long to wait, in milliseconds.
 * @returns {Promise<void>} A Promise that resolves once focus is within the
 *     element, and rejects if the timeout is reached first.
 */
export async function waitForFocusWithin(browser, selector, timeout = 2000) {
  await browser.$(`${selector}:focus-within`).waitForExist({
    timeout,
    timeoutMsg: `Expected focus within ${selector}`,
  });
}
