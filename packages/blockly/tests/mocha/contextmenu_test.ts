/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import {
  defineRowBlock,
  defineStackBlock,
} from './test_helpers/block_definitions.ts';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Context Menu', function () {
  let workspace: Blockly.WorkspaceSvg;

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);

    // Creates a WorkspaceSVG
    const toolbox = document.getElementById('toolbox-categories');
    assert.exists(toolbox);
    workspace = Blockly.inject('blocklyDiv', {
      ...DEFAULT_INJECT_OPTIONS,
      toolbox: toolbox,
    });
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  suite('Callback Factory', function () {
    let forLoopBlock: Blockly.BlockSvg;
    setup(function () {
      forLoopBlock = workspace.newBlock('controls_for');
    });

    test('callback with xml state creates block', function () {
      const forVarField = forLoopBlock.getField('VAR');
      assert.instanceOf(forVarField, Blockly.FieldVariable);
      const variable = forVarField.getVariable();
      assert.exists(variable);
      const xmlField = document.createElement('field');
      xmlField.setAttribute('name', 'VAR');
      xmlField.setAttribute('id', variable.getId());
      xmlField.setAttribute('variabletype', variable.getType());
      xmlField.textContent = variable.getName();

      const xmlBlock = Blockly.utils.xml.createElement('block');
      xmlBlock.setAttribute('type', 'variables_get');
      xmlBlock.appendChild(xmlField);

      const callback = Blockly.ContextMenu.callbackFactory(
        forLoopBlock,
        xmlBlock,
      );
      const getVarBlock = callback();

      assert.equal(getVarBlock.type, 'variables_get');
      assert.equal(getVarBlock.workspace, forLoopBlock.workspace);
      const getVarField = getVarBlock.getField('VAR');
      assert.instanceOf(getVarField, Blockly.FieldVariable);
      assert.equal(
        getVarField.getVariable()?.getId(),
        forVarField.getVariable()?.getId(),
      );
    });

    test('callback with json state creates block', function () {
      const jsonState = {
        type: 'variables_get',
        fields: {VAR: forLoopBlock.getField('VAR')?.saveState(true)},
      };

      const callback = Blockly.ContextMenu.callbackFactory(
        forLoopBlock,
        jsonState,
      );
      const getVarBlock = callback();

      assert.equal(getVarBlock.type, 'variables_get');
      assert.equal(getVarBlock.workspace, forLoopBlock.workspace);
      const getVarField = getVarBlock.getField('VAR');
      assert.instanceOf(getVarField, Blockly.FieldVariable);
      const forVarField = forLoopBlock.getField('VAR');
      assert.instanceOf(forVarField, Blockly.FieldVariable);
      assert.equal(
        getVarField.getVariable()?.getId(),
        forVarField.getVariable()?.getId(),
      );
    });
  });

  suite('getMenu', function () {
    test('returns null when context menu is not shown', function () {
      assert.isNull(Blockly.ContextMenu.getMenu());
    });

    test('returns Menu instance when context menu is shown', function () {
      const e = new PointerEvent('pointerdown', {clientX: 10, clientY: 10});
      const menuOptions = [
        {text: 'Test option', enabled: true, callback: function () {}},
      ];
      Blockly.ContextMenu.show(e, menuOptions, false, workspace);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'getMenu() should return a Menu');
      assert.include(menu.getElement()?.textContent, 'Test option');

      Blockly.ContextMenu.hide();
      assert.isNull(Blockly.ContextMenu.getMenu());
    });
  });

  suite('Block showContextMenu', function () {
    const pointerEvent = new PointerEvent('pointerdown');
    setup(function () {
      defineRowBlock();
      defineStackBlock();
      Blockly.ContextMenuRegistry.registry.reset();
      Blockly.ContextMenuItems.registerDefaultOptions();
    });

    teardown(function () {
      if (Blockly.ContextMenu.getMenu()) {
        Blockly.ContextMenu.hide();
      }
    });

    /**
     * Initializes and renders the given blocks.
     *
     * @param blocks The blocks to initialize.
     */
    function initAndRender(...blocks: Blockly.BlockSvg[]) {
      for (const block of blocks) {
        block.initSvg();
        block.render();
      }
    }

    /**
     * Asserts that the given block's context menu is shown and it has focus.
     *
     * @param block The block that should own the menu.
     */
    function assertBlockContextMenu(block: Blockly.BlockSvg) {
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
      assert.instanceOf(
        Blockly.ContextMenu.getMenu(),
        Blockly.Menu,
        'Context menu should be shown',
      );
      assert.strictEqual(Blockly.ContextMenu.getCurrentBlock(), block);
    }

    test('value shadow forwards context menu to parent and focuses parent', function () {
      const parent = workspace.newBlock('row_block');
      parent.getInput('INPUT')?.connection?.setShadowState({type: 'row_block'});
      const shadow = parent.getInput('INPUT')?.connection?.targetBlock();
      assert.instanceOf(shadow, Blockly.BlockSvg);
      assert.isTrue(shadow.isShadow());
      initAndRender(parent, shadow);

      Blockly.getFocusManager().focusNode(shadow);
      shadow.showContextMenu(pointerEvent);

      assertBlockContextMenu(parent);
    });

    test('nested shadows forward to the first non-shadow ancestor', function () {
      const parent = workspace.newBlock('row_block');
      parent.getInput('INPUT')?.connection?.setShadowState({type: 'row_block'});
      const middleShadow = parent.getInput('INPUT')?.connection?.targetBlock();
      assert.instanceOf(middleShadow, Blockly.BlockSvg);
      middleShadow
        .getInput('INPUT')
        ?.connection?.setShadowState({type: 'row_block'});
      const childShadow = middleShadow
        .getInput('INPUT')
        ?.connection?.targetBlock();
      assert.instanceOf(childShadow, Blockly.BlockSvg);
      assert.isTrue(middleShadow.isShadow());
      assert.isTrue(childShadow.isShadow());
      initAndRender(parent, middleShadow, childShadow);

      Blockly.getFocusManager().focusNode(childShadow);
      childShadow.showContextMenu(pointerEvent);

      assertBlockContextMenu(parent);
    });

    test('non-shadow block shows its own context menu', function () {
      const block = workspace.newBlock('stack_block');
      initAndRender(block);
      Blockly.getFocusManager().focusNode(block);

      block.showContextMenu(pointerEvent);

      assertBlockContextMenu(block);
    });
  });
});
