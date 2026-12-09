/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
  workspaceTeardown,
} from './test_helpers/setup_teardown.js';

function assertDisplayTextEquals(
  item: Blockly.ContextMenuRegistry.RegistryItem,
  scope: Blockly.ContextMenuRegistry.Scope,
  expected: string,
) {
  if (typeof item.displayText === 'function') {
    assert.equal(item.displayText(scope), expected);
  } else {
    assert.equal(item.displayText, expected);
  }
}

suite('Context Menu Items', function () {
  let workspace: Blockly.WorkspaceSvg;
  let clock: sinon.SinonFakeTimers;
  const menuEvent = new PointerEvent('pointerdown');
  const coordinate = new Blockly.utils.Coordinate(0, 0);

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));

    // Creates a WorkspaceSVG
    const toolbox = document.getElementById('toolbox-categories');
    assert.exists(toolbox);
    workspace = Blockly.inject('blocklyDiv', {
      ...DEFAULT_INJECT_OPTIONS,
      toolbox: toolbox,
    });

    Blockly.ContextMenuRegistry.registry.reset();
    Blockly.ContextMenuItems.registerDefaultOptions();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  suite('Workspace Items', function () {
    let scope: Blockly.ContextMenuRegistry.Scope;

    setup(function () {
      scope = {workspace};
    });

    suite('undo', function () {
      const undoOption =
        Blockly.ContextMenuRegistry.registry.getItem('undoWorkspace');
      assert.exists(undoOption);

      test('Disabled when nothing to undo', function () {
        const precondition = undoOption.preconditionFn?.(scope, menuEvent);
        assert.equal(
          precondition,
          'disabled',
          'Should be disabled when there is nothing to undo',
        );
      });

      test('Enabled when something to undo', function () {
        // Create a new block, which should be undoable.
        workspace.newBlock('text');
        clock.runAll();
        const precondition = undoOption.preconditionFn?.(scope, menuEvent);
        assert.equal(
          precondition,
          'enabled',
          'Should be enabled when there are actions to undo',
        );
      });

      test('Undoes adding a new block', function () {
        workspace.newBlock('text');
        clock.runAll();
        assert.equal(workspace.getTopBlocks(false).length, 1);
        undoOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        assert.equal(
          workspace.getTopBlocks(false).length,
          0,
          'Should be no blocks after undo',
        );
      });

      test('Has correct label', function () {
        assertDisplayTextEquals(undoOption, scope, 'Undo');
      });
    });

    suite('Redo', function () {
      const redoOption =
        Blockly.ContextMenuRegistry.registry.getItem('redoWorkspace');
      assert.exists(redoOption);

      test('Disabled when nothing to redo', function () {
        // Create a new block. There should be something to undo, but not redo.
        workspace.newBlock('text');
        clock.runAll();
        const precondition = redoOption.preconditionFn?.(scope, menuEvent);
        assert.equal(
          precondition,
          'disabled',
          'Should be disabled when there is nothing to redo',
        );
      });

      test('Enabled when something to redo', function () {
        // Create a new block, then undo it, which means there is something to redo.
        workspace.newBlock('text');
        clock.runAll();
        workspace.undo();
        const precondition = redoOption.preconditionFn?.(scope, menuEvent);
        assert.equal(
          precondition,
          'enabled',
          'Should be enabled when there are actions to redo',
        );
      });

      test('Redoes adding new block', function () {
        // Add a new block, then undo it, then redo it.
        workspace.newBlock('text');
        clock.runAll();
        workspace.undo();
        assert.equal(workspace.getTopBlocks(false).length, 0);
        redoOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        assert.equal(
          workspace.getTopBlocks(false).length,
          1,
          'Should be 1 block after redo',
        );
      });

      test('Has correct label', function () {
        assertDisplayTextEquals(redoOption, scope, 'Redo');
      });
    });

    suite('Cleanup', function () {
      const cleanupOption =
        Blockly.ContextMenuRegistry.registry.getItem('cleanWorkspace');
      assert.exists(cleanupOption);
      let cleanUpStub: sinon.SinonStub;

      setup(function () {
        cleanUpStub = sinon.stub(workspace, 'cleanUp');
      });

      test('Enabled when multiple blocks', function () {
        workspace.newBlock('text');
        workspace.newBlock('text');
        assert.equal(
          cleanupOption.preconditionFn?.(scope, menuEvent),
          'enabled',
          'Should be enabled if there are multiple blocks',
        );
      });

      test('Disabled when no blocks', function () {
        assert.equal(
          cleanupOption.preconditionFn?.(scope, menuEvent),
          'disabled',
          'Should be disabled if there are no blocks',
        );
      });

      test('Hidden when not movable', function () {
        sinon.stub(workspace, 'isMovable').returns(false);
        assert.equal(
          cleanupOption.preconditionFn?.(scope, menuEvent),
          'hidden',
          'Should be hidden if the workspace is not movable',
        );
      });

      test('Calls workspace cleanUp', function () {
        cleanupOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        sinon.assert.calledOnce(cleanUpStub);
      });

      test('Has correct label', function () {
        assertDisplayTextEquals(cleanupOption, scope, 'Clean up Blocks');
      });
    });

    suite('Collapse', function () {
      const collapseOption =
        Blockly.ContextMenuRegistry.registry.getItem('collapseWorkspace');
      assert.exists(collapseOption);

      test('Enabled when uncollapsed blocks', function () {
        workspace.newBlock('text');
        const block2 = workspace.newBlock('text');
        block2.setCollapsed(true);
        assert.equal(
          collapseOption.preconditionFn?.(scope, menuEvent),
          'enabled',
          'Should be enabled when any blocks are expanded',
        );
      });

      test('Disabled when all blocks collapsed', function () {
        workspace.newBlock('text').setCollapsed(true);
        assert.equal(
          collapseOption.preconditionFn?.(scope, menuEvent),
          'disabled',
          'Should be disabled when no blocks are expanded',
        );
      });

      test('Hidden when no collapse option', function (this: Mocha.Context) {
        const workspaceWithOptions = Blockly.inject('blocklyDiv', {
          ...DEFAULT_INJECT_OPTIONS,
          collapse: false,
        });
        scope.workspace = workspaceWithOptions;

        try {
          assert.equal(
            collapseOption.preconditionFn?.(scope, menuEvent),
            'hidden',
            'Should be hidden if collapse is disabled in options',
          );
        } finally {
          workspaceTeardown.call(this, workspaceWithOptions);
        }
      });

      test('Collapses all blocks', function () {
        // All blocks should be collapsed, even if some already were.
        const block1 = workspace.newBlock('text');
        const block2 = workspace.newBlock('text');
        // Need to render block to properly collapse it.
        block1.initSvg();
        block1.render();
        block1.setCollapsed(true);

        collapseOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        clock.runAll();

        assert.isTrue(
          block1.isCollapsed(),
          'Previously collapsed block should still be collapsed',
        );
        assert.isTrue(
          block2.isCollapsed(),
          'Previously expanded block should now be collapsed',
        );
      });

      test('Has correct label', function () {
        assertDisplayTextEquals(collapseOption, scope, 'Collapse Blocks');
      });
    });

    suite('Expand', function () {
      const expandOption =
        Blockly.ContextMenuRegistry.registry.getItem('expandWorkspace');
      assert.exists(expandOption);

      test('Enabled when collapsed blocks', function () {
        workspace.newBlock('text');
        const block2 = workspace.newBlock('text');
        block2.setCollapsed(true);

        assert.equal(
          expandOption.preconditionFn?.(scope, menuEvent),
          'enabled',
          'Should be enabled when any blocks are collapsed',
        );
      });

      test('Disabled when no collapsed blocks', function () {
        workspace.newBlock('text');
        assert.equal(
          expandOption.preconditionFn?.(scope, menuEvent),
          'disabled',
          'Should be disabled when no blocks are collapsed',
        );
      });

      test('Hidden when no collapse option', function (this: Mocha.Context) {
        const workspaceWithOptions = Blockly.inject('blocklyDiv', {
          ...DEFAULT_INJECT_OPTIONS,
          collapse: false,
        });
        scope.workspace = workspaceWithOptions;

        try {
          assert.equal(
            expandOption.preconditionFn?.(scope, menuEvent),
            'hidden',
            'Should be hidden if collapse is disabled in options',
          );
        } finally {
          workspaceTeardown.call(this, workspaceWithOptions);
        }
      });

      test('Expands all blocks', function () {
        // All blocks should be expanded, even if some already were.
        const block1 = workspace.newBlock('text');
        const block2 = workspace.newBlock('text');
        // Need to render block to properly collapse it.
        block2.initSvg();
        block2.render();
        block2.setCollapsed(true);

        expandOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        clock.runAll();

        assert.isFalse(
          block1.isCollapsed(),
          'Previously expanded block should still be expanded',
        );
        assert.isFalse(
          block2.isCollapsed(),
          'Previously collapsed block should now be expanded',
        );
      });

      test('Has correct label', function () {
        assertDisplayTextEquals(expandOption, scope, 'Expand Blocks');
      });
    });

    suite('Delete', function () {
      const deleteOption =
        Blockly.ContextMenuRegistry.registry.getItem('workspaceDelete');
      assert.exists(deleteOption);

      test('Enabled when blocks to delete', function () {
        workspace.newBlock('text');
        assert.equal(
          deleteOption.preconditionFn?.(scope, menuEvent),
          'enabled',
        );
      });

      test('Disabled when no blocks to delete', function () {
        assert.equal(
          deleteOption.preconditionFn?.(scope, menuEvent),
          'disabled',
        );
      });

      test('Deletes all blocks after confirming', function () {
        // Mocks the confirmation dialog and calls the callback with 'true' simulating ok.
        let callCount = 0;
        Blockly.dialog.setConfirm((_message, callback) => {
          callCount++;
          callback(true);
        });

        workspace.newBlock('text');
        workspace.newBlock('text');
        deleteOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        clock.runAll();
        assert.equal(callCount, 1);
        assert.equal(workspace.getTopBlocks(false).length, 0);

        Blockly.dialog.setConfirm();
      });

      test('Does not delete blocks if not confirmed', function () {
        // Mocks the confirmation dialog and calls the callback with 'false' simulating cancel.
        let callCount = 0;
        Blockly.dialog.setConfirm((_message, callback) => {
          callCount++;
          callback(false);
        });

        workspace.newBlock('text');
        workspace.newBlock('text');
        deleteOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        clock.runAll();
        assert.equal(callCount, 1);
        assert.equal(workspace.getTopBlocks(false).length, 2);

        Blockly.dialog.setConfirm();
      });

      test('No dialog for single block', function () {
        const confirmStub = sinon.stub(window, 'confirm');
        workspace.newBlock('text');
        deleteOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        clock.runAll();

        sinon.assert.notCalled(confirmStub);
        assert.equal(workspace.getTopBlocks(false).length, 0);

        confirmStub.restore();
      });

      test('Has correct label for multiple blocks', function () {
        workspace.newBlock('text');
        workspace.newBlock('text');

        assertDisplayTextEquals(deleteOption, scope, 'Delete 2 Blocks');
      });

      test('Has correct label for single block', function () {
        workspace.newBlock('text');
        assertDisplayTextEquals(deleteOption, scope, 'Delete Block');
      });
    });

    suite('Separators', function () {
      setup(function () {
        Blockly.ContextMenuRegistry.registry.reset();
        Blockly.ContextMenuRegistry.registry.register({
          weight: 0,
          id: 'a',
          preconditionFn: () => 'enabled',
          displayText: 'a',
          callback: () => {},
        });
        Blockly.ContextMenuRegistry.registry.register({
          weight: 2,
          id: 'b',
          preconditionFn: () => 'enabled',
          displayText: 'b',
          callback: () => {},
        });
      });

      test('are hidden when precondition returns hidden', function () {
        Blockly.ContextMenuRegistry.registry.register({
          weight: 1,
          id: 'separator',
          preconditionFn: () => 'hidden',
          separator: true,
        });

        const items =
          Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
            scope,
            new Event('pointerdown'),
          );
        assert.equal(items.length, 2);
        assert.isTrue(items.every((item) => !('separator' in item)));
      });

      test('are included when precondition returns enabled', function () {
        Blockly.ContextMenuRegistry.registry.register({
          weight: 1,
          id: 'separator',
          preconditionFn: () => 'enabled',
          separator: true,
        });

        const items =
          Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
            scope,
            new Event('pointerdown'),
          );
        assert.equal(items.length, 3);
        assert.isTrue('separator' in items[1]);
      });

      test('are included when precondition returns disabled', function () {
        Blockly.ContextMenuRegistry.registry.register({
          weight: 1,
          id: 'separator',
          preconditionFn: () => 'disabled',
          separator: true,
        });

        const items =
          Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
            scope,
            new Event('pointerdown'),
          );
        assert.equal(items.length, 3);
        assert.isTrue('separator' in items[1]);
      });

      test('are included when there is no precondition', function () {
        Blockly.ContextMenuRegistry.registry.register({
          weight: 1,
          id: 'separator',
          separator: true,
        });

        const items =
          Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
            scope,
            new Event('pointerdown'),
          );
        assert.equal(items.length, 3);
        assert.isTrue('separator' in items[1]);
      });
    });
  });

  suite('Block Items', function () {
    let scope: {block: Blockly.BlockSvg};
    let block: Blockly.BlockSvg;

    setup(function () {
      block = workspace.newBlock('text');
      scope = {block};
    });

    suite('Duplicate', function () {
      const duplicateOption =
        Blockly.ContextMenuRegistry.registry.getItem('blockDuplicate');
      assert.exists(duplicateOption);

      test('Enabled when block is duplicatable', function () {
        // Block is duplicatable by default
        assert.equal(
          duplicateOption.preconditionFn?.(scope, menuEvent),
          'enabled',
        );
      });

      test('Disabled when block is not dupicatable', function () {
        sinon.stub(block, 'isDuplicatable').returns(false);
        assert.equal(
          duplicateOption.preconditionFn?.(scope, menuEvent),
          'disabled',
        );
      });

      test('Hidden when in flyout', function () {
        block.isInFlyout = true;
        assert.equal(
          duplicateOption.preconditionFn?.(scope, menuEvent),
          'hidden',
        );
      });

      test('the block is duplicated', function () {
        duplicateOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        assert.equal(
          workspace.getTopBlocks(false).length,
          2,
          'Expected a second block',
        );
      });

      test('Has correct label', function () {
        assertDisplayTextEquals(duplicateOption, scope, 'Duplicate');
      });
    });

    suite('Comment', function () {
      const commentOption =
        Blockly.ContextMenuRegistry.registry.getItem('blockComment');
      assert.exists(commentOption);

      test('Enabled for normal block', function () {
        assert.equal(
          commentOption.preconditionFn?.(scope, menuEvent),
          'enabled',
        );
      });

      test('Hidden for collapsed block', function () {
        // Must render block to collapse it properly.
        block.initSvg();
        block.render();
        block.setCollapsed(true);

        assert.equal(
          commentOption.preconditionFn?.(scope, menuEvent),
          'hidden',
        );
      });

      test('Creates comment if one did not exist', function () {
        assert.isUndefined(
          block.getIcon(Blockly.icons.CommentIcon.TYPE),
          'New block should not have a comment',
        );
        commentOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        assert.exists(block.getIcon(Blockly.icons.CommentIcon.TYPE));
        assert.isEmpty(
          block.getCommentText(),
          'Block should have empty comment text',
        );
      });

      test('Removes comment if block had one', function () {
        block.setCommentText('Test comment');
        commentOption.callback?.(scope, menuEvent, menuEvent, coordinate);
        assert.isNull(
          block.getCommentText(),
          'Block should not have comment after removal',
        );
      });

      test('Has correct label for add comment', function () {
        assertDisplayTextEquals(commentOption, scope, 'Add Comment');
      });

      test('Has correct label for remove comment', function () {
        block.setCommentText('Test comment');
        assertDisplayTextEquals(commentOption, scope, 'Remove Comment');
      });
    });

    suite('Inline Variables', function () {
      const inlineOption =
        Blockly.ContextMenuRegistry.registry.getItem('blockInline');
      assert.exists(inlineOption);

      test('Enabled when inputs to inline', function () {
        block.appendValueInput('test1');
        block.appendValueInput('test2');
        assert.equal(
          inlineOption.preconditionFn?.(scope, menuEvent),
          'enabled',
        );
      });
    });

    suite('Separators', function () {
      setup(function () {
        Blockly.ContextMenuRegistry.registry.reset();
        Blockly.ContextMenuRegistry.registry.register({
          weight: 0,
          id: 'a',
          preconditionFn: () => 'enabled',
          displayText: 'a',
          callback: () => {},
        });
        Blockly.ContextMenuRegistry.registry.register({
          weight: 2,
          id: 'b',
          preconditionFn: () => 'enabled',
          displayText: 'b',
          callback: () => {},
        });
      });

      test('are hidden when precondition returns hidden', function () {
        Blockly.ContextMenuRegistry.registry.register({
          weight: 1,
          id: 'separator',
          preconditionFn: () => 'hidden',
          separator: true,
        });

        const items =
          Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
            scope,
            new Event('pointerdown'),
          );
        assert.equal(items.length, 2);
        assert.isTrue(items.every((item) => !('separator' in item)));
      });

      test('are included when precondition returns enabled', function () {
        Blockly.ContextMenuRegistry.registry.register({
          weight: 1,
          id: 'separator',
          preconditionFn: () => 'enabled',
          separator: true,
        });

        const items =
          Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
            scope,
            new Event('pointerdown'),
          );
        assert.equal(items.length, 3);
        assert.isTrue('separator' in items[1]);
      });

      test('are included when precondition returns disabled', function () {
        Blockly.ContextMenuRegistry.registry.register({
          weight: 1,
          id: 'separator',
          preconditionFn: () => 'disabled',
          separator: true,
        });

        const items =
          Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
            scope,
            new Event('pointerdown'),
          );
        assert.equal(items.length, 3);
        assert.isTrue('separator' in items[1]);
      });

      test('are included when there is no precondition', function () {
        Blockly.ContextMenuRegistry.registry.register({
          weight: 1,
          id: 'separator',
          separator: true,
        });

        const items =
          Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
            scope,
            new Event('pointerdown'),
          );
        assert.equal(items.length, 3);
        assert.isTrue('separator' in items[1]);
      });
    });
  });
});
