/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import {
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Menu items', function () {
  let menuItem: Blockly.MenuItem;

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
    menuItem = new Blockly.MenuItem('Hello World');
    menuItem.createDom();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this);
  });

  test('can be RTL', function () {
    menuItem.setRightToLeft(true);
    assert.isTrue(
      menuItem.getElement()?.classList.contains('blocklyMenuItemRtl'),
    );
  });

  test('can be LTR', function () {
    menuItem.setRightToLeft(false);
    assert.isFalse(
      menuItem.getElement()?.classList.contains('blocklyMenuItemRtl'),
    );
  });

  test('can be checked', function () {
    menuItem.setCheckable(true);
    menuItem.setChecked(true);
    assert.isTrue(
      menuItem.getElement()?.classList.contains('blocklyMenuItemSelected'),
    );
    assert.equal(menuItem.getElement()?.getAttribute('aria-selected'), 'true');
  });

  test('cannot be checked when designated as uncheckable', function () {
    menuItem.setCheckable(false);
    menuItem.setChecked(true);
    assert.isFalse(
      menuItem.getElement()?.classList.contains('blocklyMenuItemSelected'),
    );
    assert.equal(menuItem.getElement()?.getAttribute('aria-selected'), 'false');
  });

  test('can be unchecked', function () {
    menuItem.setCheckable(true);
    menuItem.setChecked(false);
    assert.isFalse(
      menuItem.getElement()?.classList.contains('blocklyMenuItemSelected'),
    );
    assert.equal(menuItem.getElement()?.getAttribute('aria-selected'), 'false');
  });

  test('uncheck themselves when designated as non-checkable', function () {
    menuItem.setChecked(true);
    menuItem.setCheckable(false);

    assert.isFalse(
      menuItem.getElement()?.classList.contains('blocklyMenuItemSelected'),
    );
    assert.equal(menuItem.getElement()?.getAttribute('aria-selected'), 'false');
  });

  test('do not check themselves when designated as checkable', function () {
    menuItem.setChecked(false);
    menuItem.setCheckable(true);

    assert.isFalse(
      menuItem.getElement()?.classList.contains('blocklyMenuItemSelected'),
    );
    assert.equal(menuItem.getElement()?.getAttribute('aria-selected'), 'false');
  });

  test('adds a checkbox when designated as checkable', function () {
    assert.isNull(
      menuItem.getElement()?.querySelector('.blocklyMenuItemCheckbox'),
    );
    menuItem.setCheckable(true);
    assert.isNotNull(
      menuItem.getElement()?.querySelector('.blocklyMenuItemCheckbox'),
    );
  });

  test('removes the checkbox when designated as uncheckable', function () {
    menuItem.setCheckable(true);
    assert.isNotNull(
      menuItem.getElement()?.querySelector('.blocklyMenuItemCheckbox'),
    );
    menuItem.setCheckable(false);
    assert.isNull(
      menuItem.getElement()?.querySelector('.blocklyMenuItemCheckbox'),
    );
  });

  test('can be highlighted', function () {
    menuItem.setHighlighted(true);
    assert.isTrue(
      menuItem.getElement()?.classList.contains('blocklyMenuItemHighlight'),
    );
  });

  test('can be unhighlighted', function () {
    menuItem.setHighlighted(false);
    assert.isFalse(
      menuItem.getElement()?.classList.contains('blocklyMenuItemHighlight'),
    );
  });

  test('cannot be highlighted if not enabled', function () {
    menuItem.setEnabled(false);
    menuItem.setHighlighted(true);
    assert.isFalse(
      menuItem.getElement()?.classList.contains('blocklyMenuItemHighlight'),
    );
  });

  test('can be enabled', function () {
    menuItem.setEnabled(true);
    assert.isTrue(menuItem.isEnabled());
    assert.isFalse(
      menuItem.getElement()?.classList.contains('blocklyMenuItemDisabled'),
    );
    assert.equal(menuItem.getElement()?.getAttribute('aria-disabled'), 'false');
  });

  test('can be disabled', function () {
    menuItem.setEnabled(false);
    assert.isFalse(menuItem.isEnabled());
    assert.isTrue(
      menuItem.getElement()?.classList.contains('blocklyMenuItemDisabled'),
    );
    assert.equal(menuItem.getElement()?.getAttribute('aria-disabled'), 'true');
  });

  test('invokes its action callback', function (this: Mocha.Context) {
    let called = false;
    const callback = () => {
      called = true;
    };
    menuItem.onAction(callback, this);
    menuItem.performAction(new Event('click'));
    assert.isTrue(called);
  });

  test('return accurate ARIA labels for HTML elements', function () {
    const div = document.createElement('div');
    const nestedDiv = document.createElement('div');
    nestedDiv.textContent = 'nested';
    div.textContent = 'test';
    div.appendChild(nestedDiv);
    const testMenuItem = new Blockly.MenuItem(div);
    assert.equal(testMenuItem.getAriaLabel(), 'testnested');
  });
});
