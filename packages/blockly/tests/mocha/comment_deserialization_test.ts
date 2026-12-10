/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import type sinon from 'sinon';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';
import {simulateClick} from './test_helpers/user_input.ts';

suite('Comment Deserialization', function () {
  let clock: sinon.SinonFakeTimers;
  let workspace: Blockly.WorkspaceSvg;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    Blockly.defineBlocksWithJsonArray([
      {
        'type': 'empty_block',
        'message0': '',
        'args0': [],
      },
    ]);
    const toolboxXml = `
    <xml>
      <category name="test">
        <block type="empty_block">
          <comment pinned="true" h="80" w="160">test toolbox text</comment>
        </block>
      </category>
    </xml>
    `;
    workspace = Blockly.inject('blocklyDiv', {
      ...DEFAULT_INJECT_OPTIONS,
      comments: true,
      scrollbars: true,
      trashcan: true,
      maxTrashcanContents: Infinity,
      toolbox: Blockly.utils.xml.textToDom(toolboxXml),
    });
  });
  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });
  suite('Pattern', function () {
    teardown(function () {
      // Delete all blocks.
      workspace.clear();
    });
    function createBlock(workspace: Blockly.WorkspaceSvg) {
      const block = Blockly.Xml.domToBlock(
        Blockly.utils.xml.textToDom('<block type="empty_block"/>'),
        workspace,
      );
      block.setCommentText('test text');
      assert.instanceOf(block, Blockly.BlockSvg);
      return block;
    }
    function assertComment(workspace: Blockly.WorkspaceSvg, text: string) {
      // Show comment.
      const block = workspace.getAllBlocks()[0];
      const icon = block.getIcon(Blockly.icons.CommentIcon.TYPE);
      assert.exists(icon);
      icon.setBubbleVisible(true);
      clock.runAll();
      // Check comment bubble size.
      const bubbleSize = icon.getBubbleSize();
      assert.isNotNaN(bubbleSize.width);
      assert.isNotNaN(bubbleSize.height);
      assert.equal(icon.getText(), text);
    }
    test('Trashcan', function () {
      // Create block.
      const block = createBlock(workspace);
      // Delete block.
      block.checkAndDelete();
      clock.runAll();
      assert.equal(workspace.getAllBlocks().length, 0);
      // Open trashcan.
      const trash = workspace.getSvgGroup().querySelector('.blocklyTrash');
      assert.exists(trash);
      simulateClick(trash);
      clock.runAll();
      // Place from trashcan.
      const trashedBlock = workspace.trashcan?.flyout
        ?.getWorkspace()
        .getTopBlocks(false)[0];
      assert.exists(trashedBlock);
      simulateClick(trashedBlock.getSvgRoot());
      assert.equal(workspace.getAllBlocks().length, 1);
      // Check comment.
      assertComment(workspace, 'test text');
    });
    test('Undo', function () {
      // Create block.
      const block = createBlock(workspace);
      // Delete block.
      block.checkAndDelete();
      clock.runAll();
      assert.equal(workspace.getAllBlocks().length, 0);
      // Undo.
      workspace.undo();
      assert.equal(workspace.getAllBlocks().length, 1);
      // Check comment.
      assertComment(workspace, 'test text');
    });
    test('Redo', function () {
      // Create block.
      createBlock(workspace);
      clock.runAll();
      // Undo & undo.
      workspace.undo();
      workspace.undo();
      clock.runAll();
      assert.equal(workspace.getAllBlocks().length, 0);
      // Redo & redo.
      workspace.redo();
      workspace.redo();
      clock.runAll();
      assert.equal(workspace.getAllBlocks().length, 1);
      // Check comment.
      assertComment(workspace, 'test text');
    });
    test('Toolbox', function () {
      // Place from toolbox.
      const toolbox = workspace.getToolbox();
      assert.instanceOf(toolbox, Blockly.Toolbox);
      const toolboxCategory = toolbox.getToolboxItems()[0].getClickTarget();
      assert.exists(toolboxCategory);
      simulateClick(toolboxCategory);
      const flyoutBlock = toolbox
        .getFlyout()
        ?.getWorkspace()
        .getTopBlocks(false)[0];
      assert.exists(flyoutBlock);
      simulateClick(flyoutBlock.getSvgRoot());
      assert.equal(workspace.getAllBlocks().length, 1);
      // Check comment.
      assertComment(workspace, 'test toolbox text');
    });
  });
});
