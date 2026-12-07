/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {defineEmptyBlock} from './test_helpers/block_definitions.ts';
import {MockIcon, MockSerializableIcon} from './test_helpers/icon_mocks.ts';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
  workspaceTeardown,
} from './test_helpers/setup_teardown.js';
import {simulateClick} from './test_helpers/user_input.ts';

class TestIcon extends Blockly.icons.Icon {
  showContextMenu(e: Event) {
    const menuItems = [
      {text: 'Test icon menu item', enabled: true, callback: () => {}},
    ];
    Blockly.ContextMenu.show(
      e,
      menuItems,
      false,
      this.getSourceBlock().workspace as Blockly.WorkspaceSvg,
      this.workspaceLocation,
    );
  }

  getType() {
    return new Blockly.icons.IconType('test');
  }
}

suite('Icon', function () {
  let clock: sinon.SinonFakeTimers;

  setup(function (this: Mocha.Context) {
    clock = sharedTestSetup.call(this).clock;
    defineEmptyBlock();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this);
  });

  class MockNonSerializableIcon extends MockIcon {
    getType() {
      return new Blockly.icons.IconType('non-serializable icon');
    }
  }

  function createHeadlessWorkspace() {
    return new Blockly.Workspace();
  }

  function createWorkspaceSvg() {
    const workspace = new Blockly.WorkspaceSvg(new Blockly.Options({}));
    workspace.createDom();
    return workspace;
  }

  function createUninitializedBlock(workspace: Blockly.Workspace) {
    return workspace.newBlock('empty_block');
  }

  function createInitializedBlock(workspace: Blockly.WorkspaceSvg) {
    const block = workspace.newBlock('empty_block');
    block.initSvg();
    block.render();
    return block;
  }

  function createHeadlessBlock(workspace: Blockly.Workspace) {
    return createUninitializedBlock(workspace);
  }

  suite('Hooks getting properly triggered by the block', function () {
    suite('Triggering view initialization', function () {
      test('initView is not called by headless blocks', function (this: Mocha.Context) {
        const workspace = createHeadlessWorkspace();
        const block = createUninitializedBlock(workspace);
        const icon = new MockIcon();
        const initViewSpy = sinon.spy(icon, 'initView');

        block.addIcon(icon);

        assert.isFalse(
          initViewSpy.called,
          'Expected initView to not be called',
        );

        workspaceTeardown.call(this, workspace);
      });

      test(
        'initView is called by headful blocks that are currently ' +
          'rendered when the icon is added',
        function (this: Mocha.Context) {
          const workspace = new Blockly.WorkspaceSvg(new Blockly.Options({}));
          workspace.createDom();
          const block = createInitializedBlock(workspace);
          const icon = new MockIcon();
          const initViewSpy = sinon.spy(icon, 'initView');

          block.addIcon(icon);
          assert.isTrue(
            initViewSpy.calledOnce,
            'Expected initView to be called',
          );
          workspaceTeardown.call(this, workspace);
        },
      );
    });

    suite('Triggering applying colors', function () {
      test('applyColour is not called by headless blocks', function (this: Mocha.Context) {
        const workspace = createHeadlessWorkspace();
        const block = createUninitializedBlock(workspace);
        const icon = new MockIcon();
        const applyColourSpy = sinon.spy(icon, 'applyColour');

        block.addIcon(icon);

        assert.isFalse(
          applyColourSpy.called,
          'Expected applyColour to not be called',
        );
        workspaceTeardown.call(this, workspace);
      });

      test(
        'applyColour is called by headful blocks that are currently ' +
          'rendered when the icon is added',
        function (this: Mocha.Context) {
          const workspace = createWorkspaceSvg();
          const block = createInitializedBlock(workspace);
          const icon = new MockIcon();
          const applyColourSpy = sinon.spy(icon, 'applyColour');

          block.addIcon(icon);
          assert.isTrue(
            applyColourSpy.calledOnce,
            'Expected applyColour to be called',
          );
          workspaceTeardown.call(this, workspace);
        },
      );

      test("applyColour is called when the block's color changes", function (this: Mocha.Context) {
        const workspace = createWorkspaceSvg();
        const block = createInitializedBlock(workspace);
        const icon = new MockIcon();
        const applyColourSpy = sinon.spy(icon, 'applyColour');

        block.addIcon(icon);
        applyColourSpy.resetHistory();
        block.setColour('#cccccc');
        assert.isTrue(
          applyColourSpy.calledOnce,
          'Expected applyColour to be called',
        );
        workspaceTeardown.call(this, workspace);
      });

      test("applyColour is called when the block's style changes", function (this: Mocha.Context) {
        const workspace = createWorkspaceSvg();
        const block = createInitializedBlock(workspace);
        const icon = new MockIcon();
        const applyColourSpy = sinon.spy(icon, 'applyColour');

        block.addIcon(icon);
        applyColourSpy.resetHistory();
        block.setStyle('logic_block');
        assert.isTrue(
          applyColourSpy.calledOnce,
          'Expected applyColour to be called',
        );
        workspaceTeardown.call(this, workspace);
      });

      test('applyColour is called when the block is disabled', function (this: Mocha.Context) {
        const workspace = createWorkspaceSvg();
        const block = createInitializedBlock(workspace);
        const icon = new MockIcon();
        const applyColourSpy = sinon.spy(icon, 'applyColour');

        block.addIcon(icon);
        applyColourSpy.resetHistory();
        block.setDisabledReason(true, 'test reason');
        assert.isTrue(
          applyColourSpy.calledOnce,
          'Expected applyColour to be called',
        );
        workspaceTeardown.call(this, workspace);
      });

      test('applyColour is called when the block becomes a shadow', function (this: Mocha.Context) {
        const workspace = createWorkspaceSvg();
        const block = createInitializedBlock(workspace);
        const icon = new MockIcon();
        const applyColourSpy = sinon.spy(icon, 'applyColour');

        block.addIcon(icon);
        applyColourSpy.resetHistory();
        block.setShadow(true);
        assert.isTrue(
          applyColourSpy.calledOnce,
          'Expected applyColour to be called',
        );
        workspaceTeardown.call(this, workspace);
      });
    });

    suite('Triggering updating editability', function () {
      test('updateEditable is not called by headless blocks', function (this: Mocha.Context) {
        const workspace = createHeadlessWorkspace();
        const block = createUninitializedBlock(workspace);
        const icon = new MockIcon();
        const updateEditableSpy = sinon.spy(icon, 'updateEditable');

        block.addIcon(icon);

        assert.isFalse(
          updateEditableSpy.called,
          'Expected updateEditable to not be called',
        );
        workspaceTeardown.call(this, workspace);
      });

      test(
        'updateEditable is called by headful blocks that are currently ' +
          'rendered when the icon is added',
        function (this: Mocha.Context) {
          const workspace = createWorkspaceSvg();
          const block = createInitializedBlock(workspace);
          const icon = new MockIcon();
          const updateEditableSpy = sinon.spy(icon, 'updateEditable');

          block.addIcon(icon);
          assert.isTrue(
            updateEditableSpy.calledOnce,
            'Expected updateEditable to be called',
          );
          workspaceTeardown.call(this, workspace);
        },
      );

      test('updateEditable is called when the block is made ineditable', function (this: Mocha.Context) {
        const workspace = createWorkspaceSvg();
        const block = createInitializedBlock(workspace);
        const icon = new MockIcon();
        const updateEditableSpy = sinon.spy(icon, 'updateEditable');

        block.addIcon(icon);
        updateEditableSpy.resetHistory();
        block.setEditable(false);
        assert.isTrue(
          updateEditableSpy.calledOnce,
          'Expected updateEditable to be called',
        );
        workspaceTeardown.call(this, workspace);
      });

      test('updateEditable is called when the block is made editable', function (this: Mocha.Context) {
        const workspace = createWorkspaceSvg();
        const block = createInitializedBlock(workspace);
        const icon = new MockIcon();
        const updateEditableSpy = sinon.spy(icon, 'updateEditable');

        block.addIcon(icon);
        block.setEditable(false);
        updateEditableSpy.resetHistory();
        block.setEditable(true);
        assert.isTrue(
          updateEditableSpy.calledOnce,
          'Expected updateEditable to be called',
        );
        workspaceTeardown.call(this, workspace);
      });
    });

    suite('Triggering updating collapsed-ness', function () {
      test('updateCollapsed is not called by headless blocks', function (this: Mocha.Context) {
        const workspace = createHeadlessWorkspace();
        const block = createUninitializedBlock(workspace);
        const icon = new MockIcon();
        const updateCollapsedSpy = sinon.spy(icon, 'updateCollapsed');

        block.addIcon(icon);
        block.setCollapsed(true);
        block.setCollapsed(false);

        assert.isFalse(
          updateCollapsedSpy.called,
          'Expected updateCollapsed to not be called',
        );
        workspaceTeardown.call(this, workspace);
      });

      test('updateCollapsed is called when the block is collapsed', function (this: Mocha.Context) {
        const workspace = createWorkspaceSvg();
        const block = createInitializedBlock(workspace);
        const icon = new MockIcon();
        const updateCollapsedSpy = sinon.stub(icon, 'updateCollapsed');
        block.addIcon(icon);

        updateCollapsedSpy.resetHistory();
        block.setCollapsed(true);
        clock.runAll();

        assert.isTrue(
          updateCollapsedSpy.called,
          'Expected updateCollapsed to be called',
        );
        workspaceTeardown.call(this, workspace);
      });

      test('updateCollapsed is called when the block is expanded', function (this: Mocha.Context) {
        const workspace = createWorkspaceSvg();
        const block = createInitializedBlock(workspace);
        const icon = new MockIcon();
        const updateCollapsedSpy = sinon.spy(icon, 'updateCollapsed');
        block.addIcon(icon);

        block.setCollapsed(true);
        block.setCollapsed(false);
        clock.runAll();

        assert.isTrue(
          updateCollapsedSpy.called,
          'Expected updateCollapsed to be called',
        );
        workspaceTeardown.call(this, workspace);
      });
    });
  });

  suite('Serialization', function () {
    test('serializable icons are saved', function (this: Mocha.Context) {
      const workspace = createHeadlessWorkspace();
      const block = createHeadlessBlock(workspace);
      const icon = new MockSerializableIcon();
      icon.loadState('some state');
      block.addIcon(icon);
      const json = Blockly.serialization.blocks.save(block);
      assert.deepNestedInclude(
        json,
        {'icons': {'serializable icon': 'some state'}},
        'Expected the JSON to include the saved state of the ' +
          'serializable icon.',
      );
      workspaceTeardown.call(this, workspace);
    });

    test('non-serializable icons are not saved', function (this: Mocha.Context) {
      const workspace = createHeadlessWorkspace();
      const block = createHeadlessBlock(workspace);
      block.addIcon(new MockNonSerializableIcon());
      const json = Blockly.serialization.blocks.save(block);
      assert.notProperty(
        json,
        'icons',
        'Expected the JSON to not include any saved state for icons',
      );
      workspaceTeardown.call(this, workspace);
    });
  });

  suite('Deserialization', function () {
    test('registered icons are instantiated and added to the block', function (this: Mocha.Context) {
      Blockly.icons.registry.register(
        new Blockly.icons.IconType('serializable icon'),
        MockSerializableIcon,
      );

      const workspace = createHeadlessWorkspace();
      const json = {
        'type': 'empty_block',
        'icons': {
          'serializable icon': 'some state',
        },
      };
      const block = Blockly.serialization.blocks.append(json, workspace);
      const icon = block.getIcon(
        new Blockly.icons.IconType('serializable icon'),
      );
      assert.instanceOf(icon, MockSerializableIcon);
      assert.equal(
        icon.saveState(),
        'some state',
        'Expected the icon to have been properly instantiated and ' +
          'deserialized',
      );

      Blockly.icons.registry.unregister('serializable icon');
      workspaceTeardown.call(this, workspace);
    });

    test('trying to deserialize an unregistered icon throws an error', function (this: Mocha.Context) {
      const workspace = createHeadlessWorkspace();
      const json = {
        'type': 'empty_block',
        'icons': {
          'serializable icon': 'some state',
        },
      };
      assert.throws(
        () => {
          Blockly.serialization.blocks.append(json, workspace);
        },
        Blockly.serialization.exceptions.UnregisteredIcon,
        '',
        'Expected deserializing an unregistered icon to throw',
      );
      workspaceTeardown.call(this, workspace);
    });
  });

  suite('Contextual menus', function () {
    let workspace: Blockly.WorkspaceSvg;
    let block: Blockly.BlockSvg;

    setup(function (this: Mocha.Context) {
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      Blockly.icons.registry.register(
        new Blockly.icons.IconType('test'),
        TestIcon,
      );

      block = workspace.newBlock('empty_block');
    });

    teardown(function (this: Mocha.Context) {
      sharedTestTeardown.call(this, workspace);
    });

    test('are shown when icons are right clicked', function () {
      const icon = new TestIcon(block);
      block.addIcon(icon);
      block.initSvg();
      simulateClick(icon.getFocusableElement(), {button: '2'});

      const menu = document.querySelector('.blocklyContextMenu');
      assert.isNotNull(menu);
      assert.instanceOf(menu, HTMLElement);
      assert.isTrue(menu.textContent.includes('Test icon menu item'));
    });

    test('default to the contextual menu of the parent block', function () {
      block.setCommentText('hello there');
      block.initSvg();
      const icon = block.getIcon(Blockly.icons.IconType.COMMENT);
      assert.exists(icon);
      simulateClick(icon.getFocusableElement(), {button: '2'});

      const expectedItems =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {
            block: block,
          },
          new MouseEvent('click'),
        );

      assert.isNotEmpty(expectedItems);
      const menu = document.querySelector('.blocklyContextMenu');
      assert.exists(menu);
      for (const item of expectedItems) {
        if (!item.text) continue;
        assert.instanceOf(menu, HTMLElement);
        if (item.text instanceof HTMLElement) {
          assert.isTrue(menu.contains(item.text));
        } else {
          assert.isTrue(menu.textContent.includes(item.text));
        }
      }
    });
  });
  suite('ARIA', function () {
    let workspace: Blockly.WorkspaceSvg;
    let element: Element;

    setup(function () {
      workspace = createWorkspaceSvg();
      const block = createInitializedBlock(workspace);
      const icon = new TestIcon(block);
      block.addIcon(icon);
      element = icon.getFocusableElement();
    });
    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, workspace);
    });
    test('Generic icons use button role', function () {
      const role = element.getAttribute('role');
      assert.equal(role, 'button');
    });
    test('Generic icons default to "Icon" ARIA label', function () {
      const label = element.getAttribute('aria-label');
      assert.equal(label, 'Icon');
    });
  });
});
