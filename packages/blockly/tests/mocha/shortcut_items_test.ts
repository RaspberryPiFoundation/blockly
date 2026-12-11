/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {
  defineRowBlock,
  defineStackBlock,
} from './test_helpers/block_definitions.ts';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';
import {createKeyDownEvent} from './test_helpers/user_input.ts';

suite('Keyboard Shortcut Items', function () {
  let workspace: Blockly.WorkspaceSvg;
  let clock: sinon.SinonFakeTimers;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    const toolbox = document.getElementById('toolbox-test');
    assert.exists(toolbox);
    // Zelos has full-block fields, which we want to exercise in tests.
    workspace = Blockly.inject('blocklyDiv', {
      ...DEFAULT_INJECT_OPTIONS,
      toolbox,
      renderer: 'zelos',
    });
    Blockly.ContextMenuRegistry.registry.reset();
    Blockly.ContextMenuItems.registerDefaultOptions();
    defineStackBlock();
    defineRowBlock();
  });
  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  /**
   * Creates a block and sets it as Blockly.selected.
   *
   * @param workspace The workspace to create a new block on.
   * @return The block being selected.
   */
  function setSelectedBlock(workspace: Blockly.WorkspaceSvg) {
    const block = workspace.newBlock('stack_block');
    block.initSvg();
    block.render();
    Blockly.common.setSelected(block);
    Blockly.getFocusManager().focusNode(block);
    return block;
  }

  /**
   * Creates a block and sets its nextConnection as the focused node.
   *
   * @param workspace The workspace to create a new block on.
   */
  function setSelectedConnection(workspace: Blockly.WorkspaceSvg) {
    const block = workspace.newBlock('stack_block');
    block.initSvg();
    block.render();
    assert.exists(block.nextConnection);
    Blockly.getFocusManager().focusNode(block.nextConnection);
  }

  /**
   * Creates a workspace comment and set it as the focused node.
   *
   * @param workspace The workspace to create a new comment on.
   */
  function setSelectedComment(workspace: Blockly.WorkspaceSvg) {
    const comment = workspace.newComment();
    assert.instanceOf(comment, Blockly.comments.RenderedWorkspaceComment);
    Blockly.getFocusManager().focusNode(comment);
    return comment;
  }

  /**
   * Creates a test for not running keyDown events when the workspace is in read only mode.
   *
   * @param workspace The workspace to target the key event at.
   * @param hideChaffSpy Spy used to assert that hideChaff was not invoked in
   *     response to keydown.
   * @param keyEvent Mocked key down event. Use createKeyDownEvent.
   * @param opt_name An optional name for the test case.
   */
  function runReadOnlyTest(
    workspace: Blockly.WorkspaceSvg,
    hideChaffSpy: sinon.SinonSpy,
    keyEvent: Event,
    opt_name?: string,
  ) {
    const name = opt_name ? opt_name : 'Not called when readOnly is true';
    test(name, function () {
      workspace.setIsReadOnly(true);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(hideChaffSpy);
    });
  }

  suite('Escape', function () {
    let event: Event;
    let hideChaffSpy: sinon.SinonSpy;
    setup(function () {
      event = createKeyDownEvent(Blockly.utils.KeyCodes.ESC);
      hideChaffSpy = sinon.spy(Blockly.WorkspaceSvg.prototype, 'hideChaff');
    });

    test('Simple', function () {
      workspace.getInjectionDiv().dispatchEvent(event);
      sinon.assert.calledOnce(hideChaffSpy);
    });

    test('Read only', function () {
      runReadOnlyTest(
        workspace,
        hideChaffSpy,
        createKeyDownEvent(Blockly.utils.KeyCodes.ESC),
      );
    });

    test('Not called when focus is on an HTML input', function () {
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ESC);
      const input = document.createElement('textarea');
      input.dispatchEvent(event);
      sinon.assert.notCalled(hideChaffSpy);
    });

    test('Not called on hidden workspaces', function () {
      workspace.setVisible(false);
      hideChaffSpy.resetHistory();
      workspace.getInjectionDiv().dispatchEvent(event);
      sinon.assert.notCalled(hideChaffSpy);
      workspace.setVisible(true);
    });

    test('Called when connection is focused', function () {
      setSelectedConnection(workspace);
      hideChaffSpy.resetHistory();
      workspace.getInjectionDiv().dispatchEvent(event);
      sinon.assert.calledOnce(hideChaffSpy);
    });

    test('In the toolbox focuses the workspace', function () {
      const toolboxItem = workspace.getToolbox()?.getToolboxItems()[0];
      assert.exists(toolboxItem);
      Blockly.getFocusManager().focusNode(toolboxItem);
      assert.equal(
        Blockly.getFocusManager().getFocusedTree(),
        workspace.getToolbox(),
      );
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.ESC,
        key: 'Escape',
      });
      workspace
        .getInjectionDiv()
        .querySelector('.blocklyToolboxCategoryGroup')
        ?.dispatchEvent(event);
      assert.equal(Blockly.getFocusManager().getFocusedTree(), workspace);
    });

    test('In the flyout focuses the workspace', function () {
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.T));
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.RIGHT));
      assert.equal(
        Blockly.getFocusManager().getFocusedTree(),
        workspace.getFlyout()?.getWorkspace(),
      );
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.ESC,
        key: 'Escape',
      });
      workspace
        .getInjectionDiv()
        .querySelector('.blocklyFlyout')
        ?.dispatchEvent(event);
      assert.equal(Blockly.getFocusManager().getFocusedTree(), workspace);
    });

    test('In a mutator flyout focuses the mutator workspace', async function () {
      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();

      const mutatorIcon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await mutatorIcon?.setBubbleVisible(true);

      const bubble = mutatorIcon?.getBubble();
      const targetTree = bubble?.getWorkspace()?.getFlyout()?.getWorkspace();
      assert.exists(targetTree);
      Blockly.getFocusManager().focusTree(targetTree);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.ESC,
        key: 'Escape',
      });
      workspace
        .getInjectionDiv()
        .querySelector('.blocklyMiniWorkspaceBubble .blocklyFlyout')
        ?.dispatchEvent(event);
      assert.equal(
        Blockly.getFocusManager().getFocusedTree(),
        bubble?.getWorkspace(),
      );
    });
  });

  suite('Delete', function () {
    let hideChaffSpy: sinon.SinonSpy;
    let deleteSpy: sinon.SinonSpy;
    setup(function () {
      hideChaffSpy = sinon.spy(Blockly.WorkspaceSvg.prototype, 'hideChaff');
      const block = setSelectedBlock(workspace);
      deleteSpy = sinon.spy(block, 'dispose');
    });
    const testCases: [string, KeyboardEvent][] = [
      ['Delete', createKeyDownEvent(Blockly.utils.KeyCodes.DELETE)],
      ['Backspace', createKeyDownEvent(Blockly.utils.KeyCodes.BACKSPACE)],
    ];
    // Delete a block.
    // Note that chaff is hidden when a block is deleted.
    suite('Simple', function () {
      testCases.forEach(function (testCase) {
        const testCaseName = testCase[0];
        const keyEvent = testCase[1];
        test(testCaseName, function () {
          workspace.getInjectionDiv().dispatchEvent(keyEvent);
          sinon.assert.calledOnce(hideChaffSpy);
          sinon.assert.calledOnce(deleteSpy);
        });
      });
    });
    // Do not delete a block if workspace is in readOnly mode.
    test('Not called when readOnly is true', function () {
      testCases.forEach(function (testCase) {
        const testCaseName = testCase[0];
        const keyEvent = testCase[1];
        runReadOnlyTest(workspace, hideChaffSpy, keyEvent, testCaseName);
      });
    });
    // Do not delete anything if a connection is focused.
    test('Not called when connection is focused', function () {
      setSelectedConnection(workspace);
      hideChaffSpy.resetHistory();
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.DELETE);
      workspace.getInjectionDiv().dispatchEvent(event);
      sinon.assert.notCalled(hideChaffSpy);
    });
  });

  suite('Copy', function () {
    let block: Blockly.BlockSvg;
    let copySpy: sinon.SinonSpy;
    let hideChaffSpy: sinon.SinonSpy;
    setup(function () {
      block = setSelectedBlock(workspace);
      copySpy = sinon.spy(block, 'toCopyData');
      hideChaffSpy = sinon.spy(Blockly.WorkspaceSvg.prototype, 'hideChaff');
    });
    const keyEvent = createKeyDownEvent(Blockly.utils.KeyCodes.C, [
      Blockly.utils.KeyCodes.CTRL_CMD,
    ]);
    // Copy a block.
    test('Simple', function () {
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.calledOnce(copySpy);
      sinon.assert.calledOnce(hideChaffSpy);
    });
    // Allow copying a block if a workspace is in readonly mode.
    test('Called when readOnly is true', function () {
      workspace.setIsReadOnly(true);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.calledOnce(copySpy);
      sinon.assert.calledOnce(hideChaffSpy);
    });
    // Do not copy a block if a drag is in progress.
    test('Drag in progress', function () {
      sinon.stub(workspace, 'isDragging').returns(true);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    // Do not copy a block if is is not deletable.
    test('Block is not deletable', function () {
      sinon.stub(block, 'isOwnDeletable').returns(false);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    // Do not copy a block if it is not movable.
    test('Block is not movable', function () {
      sinon.stub(block, 'isOwnMovable').returns(false);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    test('Not called when connection is focused', function () {
      setSelectedConnection(workspace);
      hideChaffSpy.resetHistory();
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.C, [
        Blockly.utils.KeyCodes.CTRL,
      ]);
      workspace.getInjectionDiv().dispatchEvent(event);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    // Copy a comment.
    test('Workspace comment', function () {
      const comment = setSelectedComment(workspace);
      copySpy = sinon.spy(comment, 'toCopyData');
      hideChaffSpy.resetHistory();

      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.calledOnce(copySpy);
      sinon.assert.calledOnce(hideChaffSpy);
    });

    test('Shows a toast when copying a block', function () {
      const toastSpy = sinon.spy(Blockly.Toast, 'show');
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.called(toastSpy);
      assert.include(toastSpy.args[0][1]['message'], 'Copied. Press');
      toastSpy.restore();
    });

    test('Shows a toast when copying a workspace comment', function () {
      setSelectedComment(workspace);
      const toastSpy = sinon.spy(Blockly.Toast, 'show');
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.called(toastSpy);
      assert.include(toastSpy.args[0][1]['message'], 'Copied. Press');
      toastSpy.restore();
    });
  });

  suite('Cut', function () {
    let block: Blockly.BlockSvg;
    let copySpy: sinon.SinonSpy;
    let hideChaffSpy: sinon.SinonSpy;
    let disposeSpy: sinon.SinonSpy;
    setup(function () {
      block = setSelectedBlock(workspace);
      copySpy = sinon.spy(block, 'toCopyData');
      disposeSpy = sinon.spy(block, 'dispose');
      hideChaffSpy = sinon.spy(Blockly.WorkspaceSvg.prototype, 'hideChaff');
    });
    const keyEvent = createKeyDownEvent(Blockly.utils.KeyCodes.X, [
      Blockly.utils.KeyCodes.CTRL_CMD,
    ]);
    // Cut a block.
    test('Simple', function () {
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.calledOnce(copySpy);
      sinon.assert.calledOnce(disposeSpy);
      sinon.assert.calledOnce(hideChaffSpy);
    });
    // Do not cut a block if a workspace is in readonly mode.
    test('Not called when readOnly is true', function () {
      workspace.setIsReadOnly(true);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(disposeSpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    // Do not cut a block if a drag is in progress.
    test('Drag in progress', function () {
      sinon.stub(workspace, 'isDragging').returns(true);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(disposeSpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    // Do not cut a block if is is not deletable.
    test('Block is not deletable', function () {
      sinon.stub(block, 'isOwnDeletable').returns(false);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(disposeSpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    // Do not cut a block if it is not movable.
    test('Block is not movable', function () {
      sinon.stub(block, 'isOwnMovable').returns(false);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(disposeSpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    test('Not called when connection is focused', function () {
      setSelectedConnection(workspace);
      hideChaffSpy.resetHistory();
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.C, [
        Blockly.utils.KeyCodes.CTRL,
      ]);
      workspace.getInjectionDiv().dispatchEvent(event);
      sinon.assert.notCalled(copySpy);
      sinon.assert.notCalled(disposeSpy);
      sinon.assert.notCalled(hideChaffSpy);
    });

    // Cut a comment.
    test('Workspace comment', function () {
      const comment = setSelectedComment(workspace);
      copySpy = sinon.spy(comment, 'toCopyData');
      disposeSpy = sinon.spy(comment, 'dispose');

      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      clock.runAll();

      const deleteEvents = workspace
        .getUndoStack()
        .filter((e) => e.type === 'comment_delete');
      assert(deleteEvents[0].group !== ''); // Group string is not empty
      sinon.assert.calledOnce(copySpy);
      sinon.assert.calledOnce(disposeSpy);
    });

    test('Shows a toast when cutting a block', function () {
      const toastSpy = sinon.spy(Blockly.Toast, 'show');
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.called(toastSpy);
      assert.include(toastSpy.args[0][1]['message'], 'Cut. Press');
      toastSpy.restore();
    });

    test('Shows a toast when cutting a workspace comment', function () {
      setSelectedComment(workspace);
      const toastSpy = sinon.spy(Blockly.Toast, 'show');
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.called(toastSpy);
      assert.include(toastSpy.args[0][1]['message'], 'Cut. Press');
      toastSpy.restore();
    });
  });

  suite('Paste', function () {
    test('Disabled when nothing has been copied', function () {
      const pasteShortcut =
        Blockly.ShortcutRegistry.registry.getRegistry()[
          Blockly.ShortcutItems.names.PASTE
        ];

      class Uncopyable implements Blockly.ICopyable<Blockly.ICopyData> {
        id = '1234';
        workspace = workspace;

        toCopyData() {
          return null;
        }

        select() {}
        unselect() {}
        onNodeFocus() {}
        onNodeBlur() {}
        canBeFocused() {
          return false;
        }
        getFocusableElement(): HTMLElement {
          throw new Error();
        }
        getFocusableTree(): Blockly.IFocusableTree {
          throw new Error();
        }
      }

      const purger = new Uncopyable();
      Blockly.clipboard.copy(purger);

      const isPasteEnabled = pasteShortcut.preconditionFn?.(workspace, {
        workspace,
      });
      assert.isFalse(isPasteEnabled);
    });

    test('Hides cut/copy toasts', function () {
      setSelectedBlock(workspace);
      const copyEvent = createKeyDownEvent(Blockly.utils.KeyCodes.C, [
        Blockly.utils.KeyCodes.CTRL_CMD,
      ]);
      workspace.getInjectionDiv().dispatchEvent(copyEvent);
      clock.runAll();

      const toastSpy = sinon.spy(Blockly.Toast, 'hide');

      const pasteEvent = createKeyDownEvent(Blockly.utils.KeyCodes.V, [
        Blockly.utils.KeyCodes.CTRL_CMD,
      ]);
      workspace.getInjectionDiv().dispatchEvent(pasteEvent);

      sinon.assert.calledWith(toastSpy, workspace, 'cutHint');
      sinon.assert.calledWith(toastSpy, workspace, 'copiedHint');
      toastSpy.restore();
    });

    test('Pastes near focused block instead of copy origin', function () {
      workspace.clear();
      const blockA = setSelectedBlock(workspace);

      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.C, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );

      const blockB = Blockly.serialization.blocks.append(
        {type: 'stack_block', x: 300, y: 300},
        workspace,
      );
      assert.instanceOf(blockB, Blockly.BlockSvg);
      Blockly.getFocusManager().focusNode(blockB);

      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.V, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );

      const pastedBlock = workspace
        .getAllBlocks(false)
        .find((b) => ![blockA, blockB].includes(b));
      assert.isDefined(pastedBlock);

      const pastedXY = pastedBlock.getRelativeToSurfaceXY();
      // Check that the pasted block is closer to blockB than blockA, which means
      // it used the focus location instead of the copy origin.
      assert.isBelow(
        Blockly.utils.Coordinate.distance(
          pastedXY,
          blockB.getRelativeToSurfaceXY(),
        ),
        Blockly.utils.Coordinate.distance(
          pastedXY,
          blockA.getRelativeToSurfaceXY(),
        ),
      );
    });

    test('Uses copy origin when workspace has focus', function () {
      const blockA = setSelectedBlock(workspace);
      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.C, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );

      Blockly.getFocusManager().focusNode(workspace);
      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.V, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );

      const pastedBlock = workspace
        .getAllBlocks(false)
        .find((b) => b.id !== blockA.id);
      assert.isDefined(pastedBlock);

      const copyOrigin = blockA.getRelativeToSurfaceXY();
      const pastedXY = pastedBlock.getRelativeToSurfaceXY();
      assert.isBelow(
        Blockly.utils.Coordinate.distance(pastedXY, copyOrigin),
        Blockly.utils.Coordinate.distance(
          pastedXY,
          new Blockly.utils.Coordinate(300, 300),
        ),
      );
    });
  });

  suite('Undo', function () {
    let hideChaffSpy: sinon.SinonSpy;
    let undoSpy: sinon.SinonSpy;
    setup(function () {
      undoSpy = sinon.spy(workspace, 'undo');
      hideChaffSpy = sinon.spy(Blockly.WorkspaceSvg.prototype, 'hideChaff');
    });
    const keyEvent = createKeyDownEvent(Blockly.utils.KeyCodes.Z, [
      Blockly.utils.KeyCodes.CTRL_CMD,
    ]);
    // Undo.
    test('Simple', function () {
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.calledOnce(undoSpy);
      sinon.assert.calledOnce(hideChaffSpy);
    });
    // Do not undo if a drag is in progress.
    test('Drag in progress', function () {
      sinon.stub(workspace, 'isDragging').returns(true);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(undoSpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    // Do not undo if the workspace is in readOnly mode.
    test('Not called when readOnly is true', function () {
      runReadOnlyTest(workspace, hideChaffSpy, keyEvent);
    });
  });

  suite('Redo', function () {
    let hideChaffSpy: sinon.SinonSpy;
    let redoSpy: sinon.SinonSpy;
    setup(function () {
      redoSpy = sinon.spy(workspace, 'redo');
      hideChaffSpy = sinon.spy(Blockly.WorkspaceSvg.prototype, 'hideChaff');
    });
    const keyEvent = createKeyDownEvent(Blockly.utils.KeyCodes.Z, [
      Blockly.utils.KeyCodes.CTRL_CMD,
      Blockly.utils.KeyCodes.SHIFT,
    ]);
    // Redo.
    test('Simple', function () {
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.calledOnce(redoSpy);
      sinon.assert.calledOnce(hideChaffSpy);
    });
    // Do not redo if a drag is in progress.
    test('Drag in progress', function () {
      sinon.stub(workspace, 'isDragging').returns(true);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      sinon.assert.notCalled(redoSpy);
      sinon.assert.notCalled(hideChaffSpy);
    });
    // Do not undo if the workspace is in readOnly mode.
    test('Not called when readOnly is true', function () {
      runReadOnlyTest(workspace, hideChaffSpy, keyEvent);
    });
  });

  suite('UndoWindows', function () {
    let hideChaffSpy: sinon.SinonSpy;
    let undoSpy: sinon.SinonSpy;
    let ctrlYEvent: Event;
    setup(function () {
      ctrlYEvent = createKeyDownEvent(Blockly.utils.KeyCodes.Y, [
        Blockly.utils.KeyCodes.CTRL,
      ]);
      undoSpy = sinon.spy(workspace, 'undo');
      hideChaffSpy = sinon.spy(Blockly.WorkspaceSvg.prototype, 'hideChaff');
    });
    test('Simple', function () {
      workspace.getInjectionDiv().dispatchEvent(ctrlYEvent);
      sinon.assert.calledOnce(undoSpy);
      sinon.assert.calledWith(undoSpy, true);
      sinon.assert.calledOnce(hideChaffSpy);
    });
    test('Not called when a drag is in progress', function () {
      sinon.stub(workspace, 'isDragging').returns(true);
      workspace.getInjectionDiv().dispatchEvent(ctrlYEvent);
      sinon.assert.notCalled(undoSpy);
      sinon.assert.notCalled(hideChaffSpy);
    });

    test('Read only', function () {
      runReadOnlyTest(
        workspace,
        hideChaffSpy,
        createKeyDownEvent(Blockly.utils.KeyCodes.Y, [
          Blockly.utils.KeyCodes.CTRL,
        ]),
      );
    });
  });

  suite('Show context menu', function () {
    const contextMenuKeyEvent = createKeyDownEvent(
      Blockly.utils.KeyCodes.ENTER,
      [Blockly.utils.KeyCodes.CTRL_CMD],
    );

    const shiftF10KeyEvent = createKeyDownEvent(Blockly.utils.KeyCodes.F10, [
      Blockly.utils.KeyCodes.SHIFT,
    ]);

    const menuKeyEvent = createKeyDownEvent(
      Blockly.utils.KeyCodes.CONTEXT_MENU,
    );

    test('Displays context menu on a block using Ctrl/Cmd+Enter', function () {
      const block = setSelectedBlock(workspace);
      workspace.getInjectionDiv().dispatchEvent(contextMenuKeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');

      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {block, focusedNode: block},
          contextMenuKeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('Displays context menu on the workspace using Ctrl/Cmd+Enter', function () {
      Blockly.getFocusManager().focusNode(workspace);
      workspace.getInjectionDiv().dispatchEvent(contextMenuKeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');
      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {workspace: workspace, focusedNode: workspace},
          contextMenuKeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('Displays context menu on a workspace comment using Ctrl/Cmd+Enter', function () {
      Blockly.ContextMenuItems.registerCommentOptions();
      const comment = setSelectedComment(workspace);
      workspace.getInjectionDiv().dispatchEvent(contextMenuKeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');
      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {comment, focusedNode: comment},
          contextMenuKeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('Displays context menu on a block using Shift+F10', function () {
      const block = setSelectedBlock(workspace);
      workspace.getInjectionDiv().dispatchEvent(shiftF10KeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');

      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {block, focusedNode: block},
          shiftF10KeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('Displays context menu on the workspace using Shift+F10', function () {
      Blockly.getFocusManager().focusNode(workspace);
      workspace.getInjectionDiv().dispatchEvent(shiftF10KeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');
      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {workspace: workspace, focusedNode: workspace},
          shiftF10KeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('Displays context menu on a workspace comment using Shift+F10', function () {
      Blockly.ContextMenuItems.registerCommentOptions();
      const comment = setSelectedComment(workspace);
      workspace.getInjectionDiv().dispatchEvent(shiftF10KeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');
      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {comment, focusedNode: comment},
          shiftF10KeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('Displays context menu on a block using the menu button', function () {
      const block = setSelectedBlock(workspace);
      workspace.getInjectionDiv().dispatchEvent(menuKeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');

      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {block, focusedNode: block},
          menuKeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('Displays context menu on the workspace using the menu button', function () {
      Blockly.getFocusManager().focusNode(workspace);
      workspace.getInjectionDiv().dispatchEvent(menuKeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');
      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {workspace: workspace, focusedNode: workspace},
          menuKeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('Displays context menu on a workspace comment using the menu button', function () {
      Blockly.ContextMenuItems.registerCommentOptions();
      const comment = setSelectedComment(workspace);
      workspace.getInjectionDiv().dispatchEvent(menuKeyEvent);

      const menu = Blockly.ContextMenu.getMenu();
      assert.instanceOf(menu, Blockly.Menu, 'Context menu should be shown');
      const menuOptions =
        Blockly.ContextMenuRegistry.registry.getContextMenuOptions(
          {comment, focusedNode: comment},
          menuKeyEvent,
        );
      for (const option of menuOptions) {
        assert.notInstanceOf(option.text, HTMLElement);
        assert.include(menu.getElement()?.textContent, option.text);
      }
    });

    test('First menu item is highlighted when context menu is shown via keyboard shortcut', function () {
      setSelectedBlock(workspace);
      workspace.getInjectionDiv().dispatchEvent(contextMenuKeyEvent);

      const menuEl = Blockly.ContextMenu.getMenu()?.getElement();
      const firstMenuItem = menuEl?.querySelector('.blocklyMenuItem');
      assert.isTrue(
        firstMenuItem?.classList.contains('blocklyMenuItemHighlight'),
      );
    });

    test('Context menu is not shown when shortcut is invoked while a field is focused', function () {
      const block = workspace.newBlock('math_arithmetic');
      block.initSvg();
      const field = block.getField('OP');
      assert.exists(field);
      Blockly.getFocusManager().focusNode(field);
      workspace.getInjectionDiv().dispatchEvent(contextMenuKeyEvent);

      assert.isNull(
        Blockly.ContextMenu.getMenu(),
        'Context menu should not be triggered when a field is focused',
      );
    });
  });

  suite('Focus Workspace (W)', function () {
    function testFocusChange(
      startingElement: Blockly.IFocusableNode | null | undefined,
    ) {
      assert.exists(startingElement);
      Blockly.getFocusManager().focusNode(startingElement);
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        startingElement,
      );
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.W);
      workspace.getInjectionDiv().dispatchEvent(event);
      // Focusing the workspace lands on its focus target, which announces the
      // stack count, rather than on the workspace region itself.
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        workspace.getWorkspaceFocusTarget(),
      );
    }

    test('Does not change focus when workspace is already focused', function () {
      testFocusChange(workspace.getWorkspaceFocusTarget());
    });

    test('Focuses workspace when toolbox is focused', function () {
      const toolbox = workspace.getToolbox();
      assert.instanceOf(toolbox, Blockly.Toolbox);
      testFocusChange(toolbox);
    });

    test('Focuses workspace when flyout is focused', function () {
      const item = workspace.getToolbox()?.getToolboxItems()[1];
      assert.exists(item);
      Blockly.getFocusManager().focusNode(item);
      const flyoutWorkspace = workspace
        .getToolbox()
        ?.getFlyout()
        ?.getWorkspace();
      testFocusChange(flyoutWorkspace);
    });

    test('Focuses workspace when a block is focused', function () {
      const block = workspace.newBlock('controls_if');
      testFocusChange(block);
    });

    suite('With mutator', function () {
      test('Focuses root workspace when a mutator block is focused', async function () {
        const block = workspace.newBlock('controls_if');
        const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
        const visible = icon?.setBubbleVisible(true);
        clock.runAll();
        await visible;
        const mutatorWorkspace = icon?.getWorkspace();
        testFocusChange(mutatorWorkspace?.getAllBlocks()[0]);
      });

      test("Focuses workspace when a mutator's flyout is focused", async function () {
        const block = workspace.newBlock('controls_if');
        const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
        const visible = icon?.setBubbleVisible(true);
        clock.runAll();
        await visible;
        const mutatorFlyoutWorkspace = icon
          ?.getWorkspace()
          ?.getFlyout()
          ?.getWorkspace();
        testFocusChange(mutatorFlyoutWorkspace);
      });
    });
  });

  suite('Information (I)', function () {
    let liveRegion: Element;

    function assertAnnouncement(expected: string) {
      const keyEvent = createKeyDownEvent(Blockly.utils.KeyCodes.I);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      // Wait for the live region to update after the event.
      clock.runAll();
      // The announcement may include an additional non-breaking space.
      assert.include(liveRegion.textContent, expected);
    }

    setup(function () {
      const liveRegion_ = document.getElementById('blocklyAriaAnnounce');
      assert.exists(liveRegion_);
      liveRegion = liveRegion_;
    });

    test('Empty workspace', function () {
      // Start with empty workspace.
      Blockly.getFocusManager().focusNode(workspace);
      assertAnnouncement('No blocks in workspace.');
    });

    test('One block', function () {
      workspace.newBlock('stack_block');
      Blockly.getFocusManager().focusNode(workspace);
      assertAnnouncement('One stack of blocks in workspace.');
    });

    test('Two blocks', function () {
      workspace.newBlock('stack_block');
      workspace.newBlock('stack_block');
      Blockly.getFocusManager().focusNode(workspace);
      assertAnnouncement('2 stacks of blocks in workspace.');
    });

    test('One comment', function () {
      workspace.newComment();
      Blockly.getFocusManager().focusNode(workspace);
      assertAnnouncement('No blocks and one comment in workspace.');
    });

    test('Two comments', function () {
      workspace.newComment();
      workspace.newComment();
      Blockly.getFocusManager().focusNode(workspace);
      assertAnnouncement('No blocks and 2 comments in workspace.');
    });

    test('One block, one comment', function () {
      workspace.newBlock('stack_block');
      workspace.newComment();
      Blockly.getFocusManager().focusNode(workspace);
      assertAnnouncement('One stack of blocks and one comment in workspace.');
    });

    test('Two blocks, two comments', function () {
      workspace.newBlock('stack_block');
      workspace.newBlock('stack_block');
      workspace.newComment();
      workspace.newComment();
      Blockly.getFocusManager().focusNode(workspace);
      assertAnnouncement('2 stacks of blocks and 2 comments in workspace.');
    });

    test('Block', function () {
      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();
      Blockly.getFocusManager().focusNode(block);
      assertAnnouncement(
        'Begin stack, if, Empty, do, First category, has input',
      );
    });

    test('Icon', function () {
      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();
      const icon = block.getIcon(Blockly.icons.IconType.MUTATOR);
      assert.exists(icon);
      Blockly.getFocusManager().focusNode(icon);
      assertAnnouncement(
        'Begin stack, if, Empty, do, First category, has input',
      );
    });

    test('Field', function () {
      const block = workspace.newBlock('logic_boolean');
      block.initSvg();
      block.render();
      const field = block.getField('BOOL');
      assert.exists(field);
      Blockly.getFocusManager().focusNode(field);
      assertAnnouncement('Begin stack, dropdown: true');
    });

    test('Connection', function () {
      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();
      const connection = block.getInput('DO0')?.connection;
      assert.instanceOf(connection, Blockly.RenderedConnection);
      Blockly.getFocusManager().focusNode(connection);
      assertAnnouncement(
        'Begin stack, if, Empty, do, First category, has input',
      );
    });
  });

  suite('Extended Information (Shift + I)', function () {
    let liveRegion: Element;

    function assertAnnouncement(expected: string) {
      const keyEvent = createKeyDownEvent(Blockly.utils.KeyCodes.I, [
        Blockly.utils.KeyCodes.SHIFT,
      ]);
      workspace.getInjectionDiv().dispatchEvent(keyEvent);
      // Wait for the live region to update after the event.
      clock.runAll();
      assert.include(liveRegion.textContent, expected);
    }

    setup(function () {
      const liveRegion_ = document.getElementById('blocklyAriaAnnounce');
      assert.exists(liveRegion_);
      liveRegion = liveRegion_;
    });

    test('Top level statement block', function () {
      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();
      Blockly.getFocusManager().focusNode(block);
      assertAnnouncement('Current block has no parent');
    });

    test('Top level value block', function () {
      const block = workspace.newBlock('logic_negate');
      block.initSvg();
      block.render();
      Blockly.getFocusManager().focusNode(block);
      assertAnnouncement('Current block has no parent');
    });

    test('Nested statement block', function () {
      const ifBlock = workspace.newBlock('controls_if');
      const repeatBlock = workspace.newBlock('controls_repeat_ext');
      const printBlock = workspace.newBlock('text_print');
      for (const block of [ifBlock, repeatBlock, printBlock]) {
        block.initSvg();
        block.render();
      }
      let targetConnection = repeatBlock.getInput('DO')?.connection;
      assert.exists(targetConnection);
      printBlock.previousConnection?.connect(targetConnection);
      targetConnection = ifBlock.getInput('DO0')?.connection;
      assert.exists(targetConnection);
      repeatBlock.previousConnection?.connect(targetConnection);

      Blockly.getFocusManager().focusNode(printBlock);
      assertAnnouncement(
        'Parent blocks: if, do,repeat, times, do,Current block: print',
      );
    });

    test('Nested value block', function () {
      const andBlock = workspace.newBlock('logic_operation');
      const notBlock = workspace.newBlock('logic_negate');
      const trueBlock = workspace.newBlock('logic_boolean');
      for (const block of [andBlock, notBlock, trueBlock]) {
        block.initSvg();
        block.render();
      }
      let targetConnection = andBlock.getInput('B')?.connection;
      assert.exists(targetConnection);
      notBlock.outputConnection?.connect(targetConnection);
      targetConnection = notBlock.getInput('BOOL')?.connection;
      assert.exists(targetConnection);
      trueBlock.outputConnection?.connect(targetConnection);

      Blockly.getFocusManager().focusNode(trueBlock);
      assertAnnouncement('Parent blocks: and, not, true');
    });
  });

  suite('Focus Toolbox (T)', function () {
    test('Does not change focus when toolbox item is already focused', function () {
      const item = workspace.getToolbox()?.getToolboxItems()[1];
      assert.exists(item);
      Blockly.getFocusManager().focusNode(item);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.T);
      workspace.getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), item);
    });

    test('Focuses toolbox when workspace is focused', function () {
      Blockly.getFocusManager().focusTree(workspace);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.T);
      workspace.getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedTree(),
        workspace.getToolbox(),
      );
    });

    test('Focuses mutator flyout when mutator workspace is focused', async function () {
      const block = workspace.newBlock('controls_if');
      const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      const visible = icon?.setBubbleVisible(true);
      clock.runAll();
      await visible;
      const mutatorWorkspace = icon?.getWorkspace();
      assert.exists(mutatorWorkspace);
      Blockly.getFocusManager().focusTree(mutatorWorkspace);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.T);
      workspace.getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedTree(),
        mutatorWorkspace.getFlyout()?.getWorkspace(),
      );
    });
  });

  suite('Disconnect Block (X)', function () {
    let blockA: Blockly.BlockSvg;
    let blockB: Blockly.BlockSvg;
    let blockC: Blockly.BlockSvg;
    let blockD: Blockly.BlockSvg;
    let blockE: Blockly.BlockSvg;
    let blockF: Blockly.BlockSvg;
    let blockG: Blockly.BlockSvg;
    let blockH: Blockly.BlockSvg;

    setup(function () {
      blockA = workspace.newBlock('stack_block');
      blockB = workspace.newBlock('stack_block');
      blockC = workspace.newBlock('stack_block');
      blockD = workspace.newBlock('stack_block');

      assert.exists(blockC.previousConnection);
      blockB.nextConnection?.connect(blockC.previousConnection);
      assert.exists(blockD.previousConnection);
      blockC.nextConnection?.connect(blockD.previousConnection);

      blockE = workspace.newBlock('row_block');
      blockF = workspace.newBlock('row_block');
      blockG = workspace.newBlock('row_block');
      blockH = workspace.newBlock('row_block');
      for (const block of [blockE, blockF, blockG, blockH]) {
        block.setInputsInline(false);
      }

      assert.exists(blockG.outputConnection);
      blockF.inputList[0].connection?.connect(blockG.outputConnection);
      assert.exists(blockH.outputConnection);
      blockG.inputList[0].connection?.connect(blockH.outputConnection);

      for (const block of workspace.getAllBlocks()) {
        block.initSvg();
        block.render();
      }
    });
    test('Does nothing for single top-level stack block', function () {
      Blockly.getFocusManager().focusNode(blockA);
      const bounds = blockA.getBoundingRectangle();

      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.X));

      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), blockA);
      assert.deepEqual(bounds, blockA.getBoundingRectangle());
    });

    test('Does nothing for single top-level value block', function () {
      Blockly.getFocusManager().focusNode(blockE);
      const bounds = blockE.getBoundingRectangle();

      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.X));

      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), blockE);
      assert.deepEqual(bounds, blockE.getBoundingRectangle());
    });

    test('Does nothing for a shadow block', function () {
      blockH.setShadow(true);
      Blockly.getFocusManager().focusNode(blockH);
      assert.isTrue(blockH.outputConnection?.isConnected());

      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.X));

      // The shadow should remain connected to its parent input.
      assert.isTrue(blockH.outputConnection?.isConnected());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), blockH);
    });

    test('Disconnects child blocks when triggered on top stack block', function () {
      Blockly.getFocusManager().focusNode(blockB);
      assert.isTrue(blockB.nextConnection?.isConnected());
      assert.isTrue(blockC.previousConnection?.isConnected());

      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.X));

      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), blockB);
      // Blocks B and C should have been disconnected.
      assert.isFalse(blockB.nextConnection?.isConnected());
      assert.isFalse(blockC.previousConnection?.isConnected());

      // Blocks C and D should remain connected.
      assert.isTrue(blockC.nextConnection?.isConnected());
      assert.isTrue(blockD.previousConnection?.isConnected());
    });

    test('Disconnects and heals stack when triggered on mid-stack block', function () {
      Blockly.getFocusManager().focusNode(blockC);
      assert.isTrue(blockC.nextConnection?.isConnected());
      assert.isTrue(blockC.previousConnection?.isConnected());

      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.X));

      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), blockC);
      // Block C should be disconnected
      assert.isFalse(blockC.nextConnection?.isConnected());
      assert.isFalse(blockC.previousConnection?.isConnected());

      // Blocks B and D should be connected to each other due to stack healing.
      assert.isTrue(blockB.nextConnection?.isConnected());
      assert.isTrue(blockD.previousConnection?.isConnected());
      assert.strictEqual(blockB.nextConnection?.targetBlock(), blockD);
      assert.strictEqual(blockD.previousConnection?.targetBlock(), blockB);
    });

    test('Disconnects and heals stack when triggered on mid-row value block', function () {
      Blockly.getFocusManager().focusNode(blockG);
      assert.isTrue(blockF.inputList[0].connection?.isConnected());
      assert.isTrue(blockG.outputConnection?.isConnected());

      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.X));

      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), blockG);
      // Block G should be disconnected
      assert.isFalse(blockG.outputConnection?.isConnected());
      assert.isFalse(blockG.inputList[0].connection?.isConnected());

      // Blocks F and H should be connected to each other due to stack healing.
      assert.isTrue(blockF.inputList[0].connection?.isConnected());
      assert.isTrue(blockH.outputConnection?.isConnected());
      assert.strictEqual(blockF.inputList[0].connection?.targetBlock(), blockH);
      assert.strictEqual(blockH.outputConnection?.targetBlock(), blockF);
    });

    test('Includes subsequent stack blocks when triggered with Shift', function () {
      Blockly.getFocusManager().focusNode(blockC);
      assert.isTrue(blockC.nextConnection?.isConnected());
      assert.isTrue(blockC.previousConnection?.isConnected());

      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.X, [
            Blockly.utils.KeyCodes.SHIFT,
          ]),
        );

      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), blockC);
      // Block C should be disconnected from block B but still connected to
      // Block D.
      assert.isFalse(blockB.nextConnection?.isConnected());
      assert.isFalse(blockC.previousConnection?.isConnected());
      assert.isTrue(blockC.nextConnection?.isConnected());
      assert.strictEqual(blockC.nextConnection?.targetBlock(), blockD);
      assert.strictEqual(blockD.previousConnection?.targetBlock(), blockC);
    });

    test('Includes subsequent value blocks when triggered with Shift', function () {
      Blockly.getFocusManager().focusNode(blockG);
      assert.isTrue(blockF.inputList[0].connection?.isConnected());
      assert.isTrue(blockG.outputConnection?.isConnected());

      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.X, [
            Blockly.utils.KeyCodes.SHIFT,
          ]),
        );

      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), blockG);
      // Block G should be disconnected from block F but still connected to
      // Block H.
      assert.isFalse(blockF.inputList[0].connection?.isConnected());
      assert.isFalse(blockG.outputConnection?.isConnected());
      assert.isTrue(blockG.inputList[0].connection?.isConnected());
      assert.strictEqual(blockG.inputList[0].connection?.targetBlock(), blockH);
      assert.strictEqual(blockH.outputConnection?.targetBlock(), blockG);
    });
  });

  suite('Stack navigation (N / B)', function () {
    const keyNextStack = () => createKeyDownEvent(Blockly.utils.KeyCodes.N);
    const keyPrevStack = () => createKeyDownEvent(Blockly.utils.KeyCodes.B);
    let block1: Blockly.BlockSvg;
    let block2: Blockly.BlockSvg;
    let block3: Blockly.BlockSvg;
    let comment1: Blockly.comments.RenderedWorkspaceComment;
    let comment2: Blockly.comments.RenderedWorkspaceComment;

    setup(function () {
      block1 = workspace.newBlock('controls_if');
      block2 = workspace.newBlock('logic_compare');
      block3 = workspace.newBlock('stack_block');
      block2.moveBy(0, 100);
      block3.moveBy(0, 400);

      for (const block of [block1, block2, block3]) {
        block.initSvg();
        block.render();
      }

      const comment1_ = workspace.newComment();
      assert.instanceOf(comment1_, Blockly.comments.RenderedWorkspaceComment);
      comment1 = comment1_;
      const comment2_ = workspace.newComment();
      assert.instanceOf(comment2_, Blockly.comments.RenderedWorkspaceComment);
      comment2 = comment2_;
      comment1.moveBy(0, 200);
      comment2.moveBy(0, 300);
    });

    test('First stack navigating back is a no-op', function () {
      workspace.getNavigator().setNavigationLoops(false);
      Blockly.getFocusManager().focusNode(block1);
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block1);
    });

    test('First stack navigating back loops', function () {
      workspace.getNavigator().setNavigationLoops(true);
      Blockly.getFocusManager().focusNode(block1);
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block3);
    });

    test('Last stack navigating forward is a no-op', function () {
      workspace.getNavigator().setNavigationLoops(false);
      Blockly.getFocusManager().focusNode(block3);
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block3);
    });

    test('Last stack navigating forward loops', function () {
      workspace.getNavigator().setNavigationLoops(true);
      Blockly.getFocusManager().focusNode(block3);
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block1);
    });

    test('Block forward to block', function () {
      Blockly.getFocusManager().focusNode(block1);
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block2);
    });

    test('Block back to block', function () {
      Blockly.getFocusManager().focusNode(block2);
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block1);
    });

    test('Block forward to workspace comment', function () {
      Blockly.getFocusManager().focusNode(block2);
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), comment1);
    });

    test('Block back to workspace comment', function () {
      Blockly.getFocusManager().focusNode(block3);
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), comment2);
    });

    test('Workspace comment forward to workspace comment', function () {
      Blockly.getFocusManager().focusNode(comment1);
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), comment2);
    });

    test('Workspace comment back to workspace comment', function () {
      Blockly.getFocusManager().focusNode(comment2);
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), comment1);
    });

    test('Workspace comment forward to block', function () {
      Blockly.getFocusManager().focusNode(comment2);
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block3);
    });

    test('Workspace comment back to block', function () {
      Blockly.getFocusManager().focusNode(comment1);
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block2);
    });

    test('Block forward to block in mutator workspace', async function () {
      const icon = block1.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await icon?.setBubbleVisible(true);
      clock.runAll();
      const mutatorWorkspace = icon?.getWorkspace();
      assert.exists(mutatorWorkspace);
      const stack1 = mutatorWorkspace.newBlock('controls_if_elseif');
      const stack2 = mutatorWorkspace.newBlock('controls_if_elseif');
      stack1.initSvg();
      stack2.initSvg();
      stack1.render();
      stack2.render();
      stack1.moveBy(0, 100);
      stack2.moveBy(0, 200);
      Blockly.getFocusManager().focusNode(stack1);
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), stack2);
    });

    test('Block back to block in mutator workspace', async function () {
      const icon = block1.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await icon?.setBubbleVisible(true);
      clock.runAll();
      const mutatorWorkspace = icon?.getWorkspace();
      assert.exists(mutatorWorkspace);
      const stack1 = mutatorWorkspace.newBlock('controls_if_elseif');
      const stack2 = mutatorWorkspace.newBlock('controls_if_elseif');
      stack1.initSvg();
      stack2.initSvg();
      stack1.render();
      stack2.render();
      stack1.moveBy(0, 100);
      stack2.moveBy(0, 200);
      Blockly.getFocusManager().focusNode(stack2);
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), stack1);
    });

    test('Next stack from nested element', async function () {
      const icon = block1.getIcon(Blockly.icons.MutatorIcon.TYPE);
      assert.exists(icon);
      Blockly.getFocusManager().focusNode(icon);
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block2);
    });

    test('Navigating forward is inhibited when widgetdiv is visible', function () {
      Blockly.getFocusManager().focusNode(block2);
      block2.showContextMenu(new PointerEvent('pointerdown'));
      assert.isTrue(Blockly.WidgetDiv.isVisible());
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block2);
    });

    test('Navigating forward is inhibited when dropdowndiv is visible', function () {
      Blockly.getFocusManager().focusNode(block2);
      block2.getField('OP')?.showEditor();
      assert.isTrue(Blockly.DropDownDiv.isVisible());
      workspace.getInjectionDiv().dispatchEvent(keyNextStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block2);
    });

    test('Navigating backward is inhibited when widgetdiv is visible', function () {
      Blockly.getFocusManager().focusNode(block2);
      block2.showContextMenu(new PointerEvent('pointerdown'));
      assert.isTrue(Blockly.WidgetDiv.isVisible());
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block2);
    });

    test('Navigating backward is inhibited when dropdowndiv is visible', function () {
      Blockly.getFocusManager().focusNode(block2);
      block2.getField('OP')?.showEditor();
      assert.isTrue(Blockly.DropDownDiv.isVisible());
      workspace.getInjectionDiv().dispatchEvent(keyPrevStack());
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block2);
    });
  });

  suite('Perform Action (Enter)', function () {
    test('Shows a toast with navigation hints on the workspace', function () {
      const toastSpy = sinon.spy(Blockly.Toast, 'show');

      Blockly.getFocusManager().focusNode(workspace);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      sinon.assert.calledWith(toastSpy, workspace, {
        id: 'workspaceNavigationHint',
        message: Blockly.Msg['KEYBOARD_NAV_WORKSPACE_NAVIGATION_HINT'],
      });

      toastSpy.restore();
    });

    test('Inserts blocks from the flyout in move mode', function () {
      const first = workspace.newBlock('stack_block');
      first.initSvg();
      first.render();

      workspace.getToolbox()?.selectItemByPosition(0);
      const flyoutWorkspace = workspace.getFlyout()?.getWorkspace();
      assert.exists(flyoutWorkspace);
      const block = workspace.getNavigator().getFirstChild(flyoutWorkspace);
      assert.instanceOf(block, Blockly.BlockSvg);
      Blockly.getFocusManager().focusNode(block);
      first.moveTo(new Blockly.utils.Coordinate(500, 500));

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);
      const event2 = createKeyDownEvent(Blockly.utils.KeyCodes.UP);
      workspace.getInjectionDiv().dispatchEvent(event2);

      const movingBlock = Blockly.getFocusManager().getFocusedNode();
      assert.notEqual(block, movingBlock);
      assert.instanceOf(movingBlock, Blockly.BlockSvg);
      assert.isTrue(movingBlock.isDragging());
      assert.isFalse(movingBlock.workspace.isFlyout);

      const hasInsertionMarker = workspace
        .getTopBlocks()
        .flatMap((b) => b.getConnections_(true))
        .some((c) => !!c.getInsertionMarker());
      assert.isTrue(hasInsertionMarker);

      Blockly.KeyboardMover.mover.abortMove();
    });

    test('Shows a toast with navigation hints for navigable blocks', function () {
      const toastSpy = sinon.spy(Blockly.Toast, 'show');

      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();
      Blockly.getFocusManager().focusNode(block);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      sinon.assert.calledWith(toastSpy, workspace, {
        id: 'blockNavigationHint',
        message: Blockly.Msg['KEYBOARD_NAV_BLOCK_NAVIGATION_HINT'].replace(
          '%1',
          '→',
        ),
      });
      toastSpy.restore();
    });

    test('Shows a toast with RTL navigation hints for navigable blocks', function () {
      const toolbox = document.getElementById('toolbox-test');
      assert.exists(toolbox);
      const ws = Blockly.inject('blocklyDiv', {
        ...DEFAULT_INJECT_OPTIONS,
        toolbox,
        renderer: 'zelos',
        rtl: true,
      });
      const toastSpy = sinon.spy(Blockly.Toast, 'show');

      const block = ws.newBlock('controls_if');
      block.initSvg();
      block.render();
      Blockly.getFocusManager().focusNode(block);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      ws.getInjectionDiv().dispatchEvent(event);

      sinon.assert.calledWith(toastSpy, ws, {
        id: 'blockNavigationHint',
        message: Blockly.Msg['KEYBOARD_NAV_BLOCK_NAVIGATION_HINT'].replace(
          '%1',
          '←',
        ),
      });
      toastSpy.restore();
      ws.dispose();
    });

    test('Shows a toast with navigation hints for flyout labels', function () {
      const ws = Blockly.inject('blocklyDiv', {
        ...DEFAULT_INJECT_OPTIONS,
        toolbox: {
          kind: 'flyoutToolbox',
          contents: [
            {kind: 'label', text: 'A heading'},
            {kind: 'block', type: 'stack_block'},
          ],
        },
      });
      const toastSpy = sinon.spy(Blockly.Toast, 'show');

      const label = ws
        .getFlyout()
        ?.getContents()
        .map((item) => item.getElement())
        .find(
          (element) =>
            element instanceof Blockly.FlyoutButton && element.isLabel(),
        );
      assert.exists(label, 'Expected a flyout label in the test fixture');
      Blockly.getFocusManager().focusNode(label);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      ws.getInjectionDiv().dispatchEvent(event);

      sinon.assert.calledWith(toastSpy, ws, {
        id: 'flyoutLabelHint',
        message: Blockly.Msg['KEYBOARD_NAV_FLYOUT_LABEL_HINT'].replace(
          '%1',
          'H',
        ),
      });
      toastSpy.restore();
      ws.dispose();
    });

    // Reenable this tests once the shortcut listing shortcut has been added.
    test.skip('Shows a toast with instructions to view help for non-navigable blocks', function () {
      const toastSpy = sinon.spy(Blockly.Toast, 'show');

      const block = workspace.newBlock('test_align_dummy_right');
      block.initSvg();
      block.render();
      Blockly.getFocusManager().focusNode(block);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      sinon.assert.calledWith(toastSpy, workspace, {
        id: 'helpHint',
        message: Blockly.Msg['HELP_PROMPT'].replace('%1', ''),
      });
      toastSpy.restore();
    });

    test('Focuses field editor for blocks with full-block fields', function () {
      const block = workspace.newBlock('math_number');
      block.initSvg();
      block.render();
      Blockly.getFocusManager().focusNode(block);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.isTrue(Blockly.WidgetDiv.isVisible());
    });

    test('Focuses field editor for fields', function () {
      const block = workspace.newBlock('logic_compare');
      block.initSvg();
      block.render();
      const field = block.getField('OP');
      assert.exists(field);
      Blockly.getFocusManager().focusNode(field);

      assert.isFalse(Blockly.DropDownDiv.isVisible());

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.isTrue(Blockly.DropDownDiv.isVisible());
    });

    test('Expands and focuses workspace comment editors', function () {
      const comment = workspace.newComment();
      assert.instanceOf(comment, Blockly.comments.RenderedWorkspaceComment);
      comment.setCollapsed(true);
      Blockly.getFocusManager().focusNode(comment);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        comment.getEditorFocusableNode(),
      );
      assert.isFalse(comment.view?.isCollapsed());
    });

    test('Focuses mutator workspace for mutator bubble', async function () {
      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();
      const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await icon?.setBubbleVisible(true);
      const bubble = icon?.getBubble();
      assert.exists(bubble);
      Blockly.getFocusManager().focusNode(bubble);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.strictEqual(
        Blockly.getFocusManager().getFocusedTree(),
        icon?.getWorkspace(),
      );
    });

    test('Focuses comment editor for block comment bubble', async function () {
      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();
      block.setCommentText('Hello');
      const icon = block.getIcon(Blockly.icons.CommentIcon.TYPE);
      assert.exists(icon);
      const visible = icon.setBubbleVisible(true);
      clock.runAll();
      await visible;
      const bubble = icon?.getBubble();
      assert.instanceOf(bubble, Blockly.bubbles.TextInputBubble);
      Blockly.getFocusManager().focusNode(bubble);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        bubble.getEditor(),
      );
    });

    test('Focuses bubble for icons', async function () {
      const block = workspace.newBlock('controls_if');
      block.initSvg();
      block.render();

      block.setCommentText('Hello world');
      block.setWarningText('Danger!');

      const iconTypes = [
        Blockly.icons.CommentIcon.TYPE,
        Blockly.icons.WarningIcon.TYPE,
        Blockly.icons.MutatorIcon.TYPE,
      ];

      for (const iconType of iconTypes) {
        const icon = block.getIcon(iconType);
        assert.exists(icon);
        Blockly.getFocusManager().focusNode(icon);

        const eventListener = sinon.spy();
        workspace.addChangeListener(eventListener);

        const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
        workspace.getInjectionDiv().dispatchEvent(event);

        await clock.runAllAsync();

        assert.isTrue(
          eventListener
            .getCalls()
            .some(({args}) => args[0].type === Blockly.Events.BUBBLE_OPEN),
        );
        assert.strictEqual(
          Blockly.getFocusManager().getFocusedNode(),
          icon?.getBubble(),
        );

        workspace.removeChangeListener(eventListener);
      }
    });

    test('Triggers flyout button actions', function () {
      const toolbox = workspace.getToolbox();
      toolbox?.selectItemByPosition(3);
      const button = workspace.getFlyout()?.getContents()[0].getElement();
      assert.instanceOf(button, Blockly.FlyoutButton);
      Blockly.getFocusManager().focusNode(button);

      const oldCallback = workspace.getButtonCallback('CREATE_VARIABLE');
      let called = false;
      workspace.registerButtonCallback('CREATE_VARIABLE', () => {
        called = true;
      });

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.isTrue(called);
      assert.exists(oldCallback);
      workspace.registerButtonCallback('CREATE_VARIABLE', oldCallback);
    });

    test('Is inhibited when dropdowndiv is visible', function () {
      const block = workspace.newBlock('logic_compare');
      block.initSvg();
      block.render();
      const field = block.getField('OP');
      assert.exists(field);
      Blockly.getFocusManager().focusNode(field);
      field.showEditor();

      assert.isTrue(Blockly.DropDownDiv.isVisible());

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.isTrue(Blockly.DropDownDiv.isVisible());
    });

    test('Is inhibited when widgetdiv is visible', function () {
      const block = workspace.newBlock('logic_compare');
      block.initSvg();
      block.render();
      const field = block.getField('OP');
      block.showContextMenu(new PointerEvent('pointerdown'));
      assert.exists(field);
      Blockly.getFocusManager().focusNode(field);

      assert.isTrue(Blockly.WidgetDiv.isVisible());

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.ENTER);
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.isTrue(Blockly.WidgetDiv.isVisible());
    });
  });

  suite('Duplicate (D)', function () {
    test('Can duplicate blocks', function () {
      const block = workspace.newBlock('controls_if');
      Blockly.getFocusManager().focusNode(block);
      assert.equal(workspace.getTopBlocks().length, 1);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.D);
      workspace.getInjectionDiv().dispatchEvent(event);
      const topBlocks = workspace.getTopBlocks(true);
      assert.equal(topBlocks.length, 2);
      assert.notEqual(topBlocks[1], block);
      assert.equal(topBlocks[1].type, block.type);
    });

    test('Can duplicate workspace comments', function () {
      const comment = workspace.newComment();
      comment.setText('Hello');
      assert.instanceOf(comment, Blockly.comments.RenderedWorkspaceComment);
      Blockly.getFocusManager().focusNode(comment);
      assert.equal(workspace.getTopComments().length, 1);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.D);
      workspace.getInjectionDiv().dispatchEvent(event);
      const topComments = workspace.getTopComments(true);
      assert.equal(topComments.length, 2);
      assert.notEqual(topComments[1], comment);
      assert.equal(topComments[1].getText(), comment.getText());
    });

    test('Does not duplicate blocks on a readonly workspace', function () {
      const block = workspace.newBlock('controls_if');
      workspace.setIsReadOnly(true);
      Blockly.getFocusManager().focusNode(block);
      assert.equal(workspace.getTopBlocks().length, 1);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.D);
      workspace.getInjectionDiv().dispatchEvent(event);
      assert.equal(workspace.getTopBlocks().length, 1);
    });

    test('Does not duplicate blocks that are not duplicatable', function () {
      const block = workspace.newBlock('controls_if');
      workspace.options.maxBlocks = 1;
      assert.isFalse(block.isDuplicatable());
      assert.equal(workspace.getTopBlocks().length, 1);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.D);
      workspace.getInjectionDiv().dispatchEvent(event);
      assert.equal(workspace.getTopBlocks().length, 1);
    });

    test('Does not duplicate workspace comments on a readonly workspace', function () {
      const comment = workspace.newComment();
      comment.setText('Hello');
      workspace.setIsReadOnly(true);
      assert.instanceOf(comment, Blockly.comments.RenderedWorkspaceComment);
      Blockly.getFocusManager().focusNode(comment);
      assert.equal(workspace.getTopComments().length, 1);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.D);
      workspace.getInjectionDiv().dispatchEvent(event);
      assert.equal(workspace.getTopComments().length, 1);
    });

    test('Is idempotent when a contextual menu is open', function () {
      const comment = workspace.newComment();
      comment.setText('Hello');
      assert.instanceOf(comment, Blockly.comments.RenderedWorkspaceComment);
      Blockly.getFocusManager().focusNode(comment);
      comment.showContextMenu(new PointerEvent('pointerdown'));
      assert.equal(workspace.getTopComments().length, 1);
      const event = createKeyDownEvent(Blockly.utils.KeyCodes.D);
      // The WidgetDiv (used by the dropdown menu) registers the global shortcut
      // handler for its own div, since it may live outside of the injection
      // div. Ensure that it also prevents event bubbling to the main shortcut
      // handler, which could cause shortcuts like Duplicate to be invoked
      // multiple times from one keypress. See #10250.
      Blockly.WidgetDiv.getDiv()?.dispatchEvent(event);
      assert.equal(workspace.getTopComments().length, 2);
    });
  });

  suite('Clean up workspace (C)', function () {
    test('Arranges all blocks in a vertical column', function () {
      workspace.newBlock('controls_if');
      const block2 = workspace.newBlock('controls_if');
      block2.moveBy(300, 20);
      const block3 = workspace.newBlock('controls_if');
      block3.moveBy(-75, -60);

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.C);
      workspace.getInjectionDiv().dispatchEvent(event);

      for (const block of workspace.getTopBlocks()) {
        assert.equal(block.relativeCoords.x, 0);
      }
    });

    test('Does nothing on a readonly workspace', function () {
      workspace.newBlock('controls_if');
      const block2 = workspace.newBlock('controls_if');
      block2.moveBy(300, 20);
      const block3 = workspace.newBlock('controls_if');
      block3.moveBy(-75, -60);

      workspace.setIsReadOnly(true);

      const oldBounds = workspace
        .getTopBlocks(true)
        .map((b) => b.getBoundingRectangle());

      const event = createKeyDownEvent(Blockly.utils.KeyCodes.C);
      workspace.getInjectionDiv().dispatchEvent(event);

      const newBounds = workspace
        .getTopBlocks(true)
        .map((b) => b.getBoundingRectangle());
      assert.deepEqual(oldBounds, newBounds);
    });
  });

  suite('Show tooltip (Ctrl/Cmd+J)', function () {
    const event = createKeyDownEvent(Blockly.utils.KeyCodes.J, [
      Blockly.utils.KeyCodes.CTRL_CMD,
    ]);

    test('Displays tooltip on a block using the keyboard shortcut', function () {
      const block = workspace.newBlock('controls_if');
      Blockly.getFocusManager().focusNode(block);
      block.setTooltip('Tooltip Text');
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.isTrue(Blockly.Tooltip.isVisible());
    });

    test('Displays new tooltip on a block using the keyboard shortcut if tooltip for another block is already displayed', function () {
      workspace.getInjectionDiv().style.visibility = 'visible';
      const block1 = workspace.newBlock('controls_if');
      const block2 = workspace.newBlock('logic_compare');
      for (const block of [block1, block2]) {
        block.initSvg();
        block.render();
      }

      block1.setTooltip('block1');
      block2.setTooltip('block2');

      // Set focus to block1 and show its tooltip
      Blockly.getFocusManager().focusNode(block1);
      workspace.getInjectionDiv().dispatchEvent(event);

      // We have block1 focused; we should see block1's tooltip
      assert.isTrue(Blockly.Tooltip.isVisible());
      assert.isTrue(Blockly.Tooltip.getDiv()?.innerText === 'block1');

      // Set focus to block2 and show its tooltip
      Blockly.getFocusManager().focusNode(block2);
      workspace.getInjectionDiv().dispatchEvent(event);

      // Now we have block2 focused; we should see block2's tooltip
      assert.isTrue(Blockly.Tooltip.isVisible());
      assert.isTrue(Blockly.Tooltip.getDiv()?.innerText === 'block2');
      workspace.getInjectionDiv().style.visibility = 'hidden';
    });

    test('Do not show tooltip if drag in progress', function () {
      sinon.stub(workspace, 'isDragging').returns(true);
      workspace.getInjectionDiv().dispatchEvent(event);

      const block = workspace.newBlock('controls_if');
      Blockly.getFocusManager().focusNode(block);
      block.setTooltip('Tooltip Text');
      workspace.getInjectionDiv().dispatchEvent(event);

      assert.isFalse(Blockly.Tooltip.isVisible());
    });
  });

  suite('Toggle screenreader mode (Alt+Shift+A / Option+Shift+A)', function () {
    let liveRegion: Element;

    const event = createKeyDownEvent(Blockly.utils.KeyCodes.A, [
      Blockly.utils.KeyCodes.ALT,
      Blockly.utils.KeyCodes.SHIFT,
    ]);

    setup(function () {
      const liveRegion_ = document.getElementById('blocklyAriaAnnounce');
      assert.exists(liveRegion_);
      liveRegion = liveRegion_;
    });

    test('Can be toggled', function () {
      assert.isTrue(workspace.getNavigator().getNavigationLoops());
      assert.isTrue(
        workspace.getToolbox()?.getNavigator().getNavigationLoops(),
      );
      assert.isTrue(
        workspace
          .getFlyout()
          ?.getWorkspace()
          .getNavigator()
          .getNavigationLoops(),
      );
      assert.isFalse(
        Blockly.keyboardNavigationController.getScopeChangeAudioCuesEnabled(),
      );

      workspace.getInjectionDiv().dispatchEvent(event);
      clock.runAll();

      assert.isFalse(workspace.getNavigator().getNavigationLoops());
      assert.isFalse(
        workspace.getToolbox()?.getNavigator().getNavigationLoops(),
      );
      assert.isFalse(
        workspace
          .getFlyout()
          ?.getWorkspace()
          .getNavigator()
          .getNavigationLoops(),
      );
      assert.isTrue(
        Blockly.keyboardNavigationController.getScopeChangeAudioCuesEnabled(),
      );
      assert.include(liveRegion.textContent, 'Screenreader mode is on');

      workspace.getInjectionDiv().dispatchEvent(event);
      clock.runAll();

      assert.isTrue(workspace.getNavigator().getNavigationLoops());
      assert.isTrue(
        workspace.getToolbox()?.getNavigator().getNavigationLoops(),
      );
      assert.isTrue(
        workspace
          .getFlyout()
          ?.getWorkspace()
          .getNavigator()
          .getNavigationLoops(),
      );
      assert.isFalse(
        Blockly.keyboardNavigationController.getScopeChangeAudioCuesEnabled(),
      );
      assert.include(liveRegion.textContent, 'Screenreader mode is off');
    });
  });
  const blockJson = {
    'blocks': {
      'languageVersion': 0,
      'blocks': [
        {
          'type': 'controls_repeat_ext',
          'id': 'controls_repeat_1',
          'x': 63,
          'y': 88,
          'inputs': {
            'TIMES': {
              'shadow': {
                'type': 'math_number',
                'id': 'math_number_1',
                'fields': {
                  'NUM': 10,
                },
              },
            },
            'DO': {
              'block': {
                'type': 'controls_forEach',
                'id': 'controls_forEach_1',
                'fields': {
                  'VAR': {
                    'id': '/wU7DoTDScBz~6hbq-[E',
                  },
                },
                'inputs': {
                  'LIST': {
                    'block': {
                      'type': 'lists_repeat',
                      'id': 'lists_repeat_1',
                      'inputs': {
                        'ITEM': {
                          'block': {
                            'type': 'lists_getIndex',
                            'id': 'lists_getIndex_1',
                            'fields': {
                              'MODE': 'GET',
                              'WHERE': 'FROM_START',
                            },
                            'inputs': {
                              'VALUE': {
                                'block': {
                                  'type': 'variables_get',
                                  'id': 'Lhk_B9iVsV%BhhJ%h]m$',
                                  'fields': {
                                    'VAR': {
                                      'id': '.*~ZjUJ#Sua{h6xyVp7`',
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                        'NUM': {
                          'shadow': {
                            'type': 'math_number',
                            'id': 'math_number_2',
                            'fields': {
                              'NUM': 5,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        {
          'type': 'controls_forEach',
          'id': 'controls_forEach_2',
          'x': 63,
          'y': 288,
          'fields': {
            'VAR': {
              'id': '+rcR|2HqfZ=vK}N8L{RU',
            },
          },
          'inputs': {
            'DO': {
              'block': {
                'type': 'controls_repeat_ext',
                'id': 'controls_repeat_2',
                'inputs': {
                  'TIMES': {
                    'shadow': {
                      'type': 'math_number',
                      'id': 'math_number_3',
                      'fields': {
                        'NUM': 10,
                      },
                    },
                  },
                },
                'next': {
                  'block': {
                    'type': 'text_print',
                    'id': 'text_print_1',
                    'inputs': {
                      'TEXT': {
                        'block': {
                          'type': 'text',
                          'id': 'text_1',
                          'fields': {
                            'TEXT': 'last block inside a loop',
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          'next': {
            'block': {
              'type': 'text_print',
              'id': 'text_print_2',
              'inputs': {
                'TEXT': {
                  'block': {
                    'type': 'text',
                    'id': 'text_2',
                    'fields': {
                      'TEXT': 'last block on workspace',
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  };

  suite('Jump shortcuts', function () {
    setup(function () {
      Blockly.serialization.workspaces.load(blockJson, workspace);
    });

    suiteSetup(function () {
      Blockly.ShortcutItems.registerNavigationShortcuts();
    });

    suiteTeardown(function () {
      for (const shortcut of [
        'jump_to_top_of_stack',
        'jump_to_bottom_of_stack',
        'jump_to_block_start',
        'jump_to_block_end',
        'jump_to_first_block',
        'jump_to_last_block',
        'jump_to_previous_page',
        'jump_to_next_page',
        'scroll_left',
        'scroll_right',
        'scroll_up',
        'scroll_down',
      ]) {
        Blockly.ShortcutRegistry.registry.unregister(shortcut);
      }
    });

    test('Home focuses current block if block is focused', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      assert.exists(inListBlock);
      Blockly.getFocusManager().focusNode(inListBlock);
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.HOME));
      assert.equal(Blockly.getFocusManager().getFocusedNode(), inListBlock);
    });

    test('Home focuses owning block if field is focused', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      const fieldToFocus = inListBlock?.getField('MODE');
      assert.exists(fieldToFocus);
      Blockly.getFocusManager().focusNode(fieldToFocus);
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.HOME));
      assert.equal(Blockly.getFocusManager().getFocusedNode(), inListBlock);
    });

    test('End focuses last input on owning block', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      const fieldToFocus = inListBlock?.getField('MODE');
      assert.exists(fieldToFocus);
      Blockly.getFocusManager().focusNode(fieldToFocus);
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.END));
      const expectedFocus = inListBlock?.getInput('AT')?.connection;
      assert.instanceOf(expectedFocus, Blockly.RenderedConnection);
      assert.equal(Blockly.getFocusManager().getFocusedNode(), expectedFocus);
    });

    test('End has no effect if block has no inputs', function () {
      const textBlock = workspace.getBlockById('text_1');
      assert.exists(textBlock);
      Blockly.getFocusManager().focusNode(textBlock);
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.END));
      assert.equal(Blockly.getFocusManager().getFocusedNode(), textBlock);
    });

    test('CtrlHome focuses top block in workspace if block is focused', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      assert.exists(inListBlock);
      Blockly.getFocusManager().focusNode(inListBlock);
      const topBlock = workspace.getBlockById('controls_repeat_1');
      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.HOME, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );
      assert.equal(Blockly.getFocusManager().getFocusedNode(), topBlock);
    });

    test('CtrlHome focuses top block in workspace if field is focused', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      const fieldToFocus = inListBlock?.getField('MODE');
      assert.exists(fieldToFocus);
      Blockly.getFocusManager().focusNode(fieldToFocus);
      const topBlock = workspace.getBlockById('controls_repeat_1');
      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.HOME, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );
      assert.equal(Blockly.getFocusManager().getFocusedNode(), topBlock);
    });

    test('CtrlHome focuses top block in workspace if workspace is focused', function () {
      Blockly.getFocusManager().focusNode(workspace);
      const topBlock = workspace.getBlockById('controls_repeat_1');
      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.HOME, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );
      assert.equal(Blockly.getFocusManager().getFocusedNode(), topBlock);
    });

    test('CtrlEnd focuses last block in workspace if block is focused', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      assert.exists(inListBlock);
      Blockly.getFocusManager().focusNode(inListBlock);
      const lastBlock = workspace.getBlockById('text_2');
      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.END, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );
      assert.equal(Blockly.getFocusManager().getFocusedNode(), lastBlock);
    });

    test('CtrlEnd focuses last block in workspace if field is focused', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      const fieldToFocus = inListBlock?.getField('MODE');
      assert.exists(fieldToFocus);
      Blockly.getFocusManager().focusNode(fieldToFocus);
      const lastBlock = workspace.getBlockById('text_2');
      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.END, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );
      assert.equal(Blockly.getFocusManager().getFocusedNode(), lastBlock);
    });

    test('CtrlEnd focuses last block in workspace if workspace is focused', function () {
      Blockly.getFocusManager().focusNode(workspace);
      const lastBlock = workspace.getBlockById('text_2');
      workspace
        .getInjectionDiv()
        .dispatchEvent(
          createKeyDownEvent(Blockly.utils.KeyCodes.END, [
            Blockly.utils.KeyCodes.CTRL_CMD,
          ]),
        );
      assert.equal(Blockly.getFocusManager().getFocusedNode(), lastBlock);
    });

    test('PageUp focuses on first block in stack', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      const fieldToFocus = inListBlock?.getField('MODE');
      assert.exists(fieldToFocus);
      Blockly.getFocusManager().focusNode(fieldToFocus);
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.PAGE_UP));
      const expectedFocus = workspace.getBlockById('controls_repeat_1');
      assert.equal(Blockly.getFocusManager().getFocusedNode(), expectedFocus);
    });

    test('PageDown focuses on last block in stack with nested row blocks', function () {
      const inListBlock = workspace.getBlockById('lists_getIndex_1');
      const fieldToFocus = inListBlock?.getField('MODE');
      assert.exists(fieldToFocus);
      Blockly.getFocusManager().focusNode(fieldToFocus);
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.PAGE_DOWN));
      const expectedFocus = workspace.getBlockById('math_number_2');
      assert.equal(Blockly.getFocusManager().getFocusedNode(), expectedFocus);
    });

    test('PageDown focuses on last block in stack with many stack blocks', function () {
      const blockToFocus = workspace.getBlockById('text_1');
      assert.exists(blockToFocus);
      Blockly.getFocusManager().focusNode(blockToFocus);
      workspace
        .getInjectionDiv()
        .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.PAGE_DOWN));
      const expectedFocus = workspace.getBlockById('text_2');
      assert.equal(Blockly.getFocusManager().getFocusedNode(), expectedFocus);
    });

    suite('in flyout', function () {
      let firstFlyoutItem: Blockly.IFocusableNode;
      let lastFlyoutItem: Blockly.IFocusableNode;

      setup(function () {
        workspace.getToolbox()?.selectItemByPosition(0);
        const flyout = workspace.getFlyout();
        assert.exists(flyout);
        const flyoutWorkspace = flyout.getWorkspace();
        const flyoutItems = [
          ...flyoutWorkspace
            .getNavigator()
            .getNavigableItems(flyoutWorkspace.getRootFocusableNode()),
        ];
        firstFlyoutItem = flyoutItems[0];
        lastFlyoutItem = flyoutItems[flyoutItems.length - 1];
        assert.notEqual(firstFlyoutItem, lastFlyoutItem);
      });

      test('Home has no effect', function () {
        Blockly.getFocusManager().focusNode(lastFlyoutItem);
        workspace
          .getInjectionDiv()
          .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.HOME));
        assert.equal(
          Blockly.getFocusManager().getFocusedNode(),
          lastFlyoutItem,
        );
      });
      test('End has no effect', function () {
        Blockly.getFocusManager().focusNode(firstFlyoutItem);
        workspace
          .getInjectionDiv()
          .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.END));
        assert.equal(
          Blockly.getFocusManager().getFocusedNode(),
          firstFlyoutItem,
        );
      });
      test('CtrlHome focuses top item in flyout workspace', function () {
        Blockly.getFocusManager().focusNode(lastFlyoutItem);
        workspace
          .getInjectionDiv()
          .dispatchEvent(
            createKeyDownEvent(Blockly.utils.KeyCodes.HOME, [
              Blockly.utils.KeyCodes.CTRL_CMD,
            ]),
          );
        assert.equal(
          Blockly.getFocusManager().getFocusedNode(),
          firstFlyoutItem,
        );
      });
      test('CtrlEnd focuses last item in flyout workspace', function () {
        Blockly.getFocusManager().focusNode(firstFlyoutItem);
        workspace
          .getInjectionDiv()
          .dispatchEvent(
            createKeyDownEvent(Blockly.utils.KeyCodes.END, [
              Blockly.utils.KeyCodes.CTRL_CMD,
            ]),
          );
        assert.equal(
          Blockly.getFocusManager().getFocusedNode(),
          lastFlyoutItem,
        );
      });
    });
  });
});

suite('Workspace scroll shortcuts', function () {
  suiteSetup(function () {
    Blockly.ShortcutItems.registerNavigationShortcuts();
  });

  let workspace: Blockly.WorkspaceSvg;
  let liveRegion: Element;
  let clock: sinon.SinonFakeTimers;

  suiteTeardown(function () {
    for (const shortcut of [
      'jump_to_top_of_stack',
      'jump_to_bottom_of_stack',
      'jump_to_block_start',
      'jump_to_block_end',
      'jump_to_first_block',
      'jump_to_last_block',
      'jump_to_previous_page',
      'jump_to_next_page',
      'scroll_left',
      'scroll_right',
      'scroll_up',
      'scroll_down',
    ]) {
      Blockly.ShortcutRegistry.registry.unregister(shortcut);
    }
  });

  /**
   * Dispatches Ctrl/Cmd + the given arrow key and flushes timers.
   *
   * @param workspace The workspace whose injection div receives the event.
   * @param keyCode Arrow key code.
   */
  function pressScroll(workspace: Blockly.WorkspaceSvg, keyCode: number) {
    workspace
      .getInjectionDiv()
      .dispatchEvent(
        createKeyDownEvent(keyCode, [Blockly.utils.KeyCodes.CTRL_CMD]),
      );
    clock.runAll();
  }

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    workspace = Blockly.inject('blocklyDiv', {
      ...DEFAULT_INJECT_OPTIONS,
      move: {scrollbars: true},
    });
    const liveRegion_ = document.getElementById('blocklyAriaAnnounce');
    assert.exists(liveRegion_);
    liveRegion = liveRegion_;
    workspace.scrollCenter();
    Blockly.getFocusManager().focusNode(workspace);
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  test('Cmd+Right scrolls the workspace to the right', function () {
    const startX = workspace.scrollX;
    pressScroll(workspace, Blockly.utils.KeyCodes.RIGHT);
    assert.isBelow(workspace.scrollX, startX);
  });

  test('Cmd+Left scrolls the workspace to the left', function () {
    const startX = workspace.scrollX;
    pressScroll(workspace, Blockly.utils.KeyCodes.LEFT);
    assert.isAbove(workspace.scrollX, startX);
  });

  test('Cmd+Down scrolls the workspace down', function () {
    const startY = workspace.scrollY;
    pressScroll(workspace, Blockly.utils.KeyCodes.DOWN);
    assert.isBelow(workspace.scrollY, startY);
  });

  test('Cmd+Up scrolls the workspace up', function () {
    const startY = workspace.scrollY;
    pressScroll(workspace, Blockly.utils.KeyCodes.UP);
    assert.isAbove(workspace.scrollY, startY);
  });

  test('Announces when the workspace is scrolled', function () {
    const startX = workspace.scrollX;
    pressScroll(workspace, Blockly.utils.KeyCodes.RIGHT);
    assert.include(liveRegion.textContent, 'Scrolled right.');
    assert.isBelow(workspace.scrollX, startX);
  });

  test('Does not scroll past the edge', function () {
    const metrics = workspace.getMetrics();
    workspace.scroll(-metrics.scrollLeft, workspace.scrollY);
    const startX = workspace.scrollX;
    pressScroll(workspace, Blockly.utils.KeyCodes.LEFT);
    assert.equal(workspace.scrollX, startX);
    assert.include(liveRegion.textContent, "Can't scroll further.");
  });

  test('Does not scroll while a keyboard move is in progress', function () {
    const block = workspace.newBlock('logic_boolean');
    block.initSvg();
    block.render();
    Blockly.getFocusManager().focusNode(block);
    workspace
      .getInjectionDiv()
      .dispatchEvent(createKeyDownEvent(Blockly.utils.KeyCodes.M));
    assert.isTrue(Blockly.KeyboardMover.mover.isMoving());
    const startX = workspace.scrollX;
    pressScroll(workspace, Blockly.utils.KeyCodes.RIGHT);
    assert.equal(workspace.scrollX, startX);
    Blockly.KeyboardMover.mover.abortMove();
  });
});
