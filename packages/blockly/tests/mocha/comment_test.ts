/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {assertEventFired} from './test_helpers/events.js';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Comments', function () {
  let workspace: Blockly.WorkspaceSvg;
  let block: Blockly.BlockSvg;
  let comment: Blockly.icons.CommentIcon;
  let clock: sinon.SinonFakeTimers;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    Blockly.defineBlocksWithJsonArray([
      {
        'type': 'empty_block',
        'message0': '',
        'args0': [],
      },
    ]);
    workspace = Blockly.inject('blocklyDiv', {
      ...DEFAULT_INJECT_OPTIONS,
      comments: true,
      scrollbars: true,
    });
    const block_ = Blockly.Xml.domToBlock(
      Blockly.utils.xml.textToDom('<block type="empty_block"/>'),
      workspace,
    );
    assert.instanceOf(block_, Blockly.BlockSvg);
    block = block_;
    block.setCommentText('');
    const comment_ = block.getIcon(Blockly.icons.IconType.COMMENT);
    assert.instanceOf(comment_, Blockly.icons.CommentIcon);
    comment = comment_;
    clock.runAll();
  });
  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  async function setBubbleVisible(visible: boolean) {
    const visibilityChanged = comment.setBubbleVisible(visible);
    await clock.runAllAsync();
    await visibilityChanged;
  }

  suite('Visibility and Editability', function () {
    const eventListener = sinon.spy();
    setup(function () {
      block.setCommentText('test text');
      workspace.addChangeListener(eventListener);
    });

    teardown(function () {
      eventListener.resetHistory();
      workspace.removeChangeListener(eventListener);
    });

    function assertEditable(comment: Blockly.icons.CommentIcon) {
      const bubble = comment.getBubble();
      assert.instanceOf(bubble, Blockly.bubbles.TextInputBubble);
      assert.isOk(bubble);
      assert.isTrue(bubble.isEditable());
    }
    function assertNotEditable(comment: Blockly.icons.CommentIcon) {
      const bubble = comment.getBubble();
      assert.instanceOf(bubble, Blockly.bubbles.TextInputBubble);
      assert.isOk(bubble);
      assert.isFalse(bubble.isEditable());
    }
    test('Editable', async function () {
      const visible = comment.setBubbleVisible(true);
      await clock.runAllAsync();
      await visible;
      assert.isTrue(comment.bubbleIsVisible());
      assertEditable(comment);
      assertEventFired(
        eventListener,
        Blockly.Events.BubbleOpen,
        {bubbleType: 'comment', isOpen: true, type: Blockly.Events.BUBBLE_OPEN},
        workspace.id,
        block.id,
      );
    });
    test('Not Editable', async function () {
      sinon.stub(block, 'isEditable').returns(false);

      const visible = comment.setBubbleVisible(true);
      await clock.runAllAsync();
      await visible;

      assert.isTrue(comment.bubbleIsVisible());
      assertNotEditable(comment);
      assertEventFired(
        eventListener,
        Blockly.Events.BubbleOpen,
        {bubbleType: 'comment', isOpen: true, type: Blockly.Events.BUBBLE_OPEN},
        workspace.id,
        block.id,
      );
    });
    test('Editable -> Not Editable', async function () {
      const visible = comment.setBubbleVisible(true);
      await clock.runAllAsync();
      await visible;
      sinon.stub(block, 'isEditable').returns(false);

      await comment.updateEditable();

      assert.isTrue(comment.bubbleIsVisible());
      assertNotEditable(comment);
      assertEventFired(
        eventListener,
        Blockly.Events.BubbleOpen,
        {bubbleType: 'comment', isOpen: true, type: Blockly.Events.BUBBLE_OPEN},
        workspace.id,
        block.id,
      );
    });
    test('Not Editable -> Editable', async function () {
      const editableStub = sinon.stub(block, 'isEditable').returns(false);

      const visible = comment.setBubbleVisible(true);
      await clock.runAllAsync();
      await visible;

      editableStub.returns(true);

      await comment.updateEditable();
      assert.isTrue(comment.bubbleIsVisible());
      assertEditable(comment);
      assertEventFired(
        eventListener,
        Blockly.Events.BubbleOpen,
        {bubbleType: 'comment', isOpen: true, type: Blockly.Events.BUBBLE_OPEN},
        workspace.id,
        block.id,
      );
    });
  });
  suite('Set/Get Bubble Size', function () {
    teardown(function () {
      sinon.restore();
    });
    function assertBubbleSize(
      comment: Blockly.icons.CommentIcon,
      height: number,
      width: number,
    ) {
      const size = comment.getBubbleSize();
      assert.equal(size.height, height);
      assert.equal(size.width, width);
    }
    function assertBubbleSizeDefault(comment: Blockly.icons.CommentIcon) {
      assertBubbleSize(comment, 80, 160);
    }
    test('Set Size While Visible', async function () {
      await setBubbleVisible(true);

      assertBubbleSizeDefault(comment);
      comment.setBubbleSize(new Blockly.utils.Size(100, 100));
      assertBubbleSize(comment, 100, 100);

      await setBubbleVisible(false);
      assertBubbleSize(comment, 100, 100);
    });
    test('Set Size While Invisible', async function () {
      assertBubbleSizeDefault(comment);
      comment.setBubbleSize(new Blockly.utils.Size(100, 100));
      assertBubbleSize(comment, 100, 100);

      await setBubbleVisible(true);
      assertBubbleSize(comment, 100, 100);
    });
  });
  suite('Set/Get Bubble Location', function () {
    teardown(function () {
      sinon.restore();
    });
    function assertBubbleLocation(
      comment: Blockly.icons.CommentIcon,
      x: number,
      y: number,
    ) {
      const location = comment.getBubbleLocation();
      assert.equal(location?.x, x);
      assert.equal(location?.y, y);
    }
    test('Set Location While Visible', async function () {
      await setBubbleVisible(true);

      comment.setBubbleLocation(new Blockly.utils.Coordinate(100, 100));
      assertBubbleLocation(comment, 100, 100);

      await setBubbleVisible(false);
      assertBubbleLocation(comment, 100, 100);
    });
    test('Set Location While Invisible', async function () {
      comment.setBubbleLocation(new Blockly.utils.Coordinate(100, 100));
      assertBubbleLocation(comment, 100, 100);

      await setBubbleVisible(true);
      assertBubbleLocation(comment, 100, 100);
    });
  });
  suite('Undo/Redo', function () {
    test('Adding an empty comment can be undone', function () {
      const block = workspace.newBlock('empty_block');
      block.setCommentText('');
      clock.runAll();
      assert.isNotNull(block.getIcon(Blockly.icons.IconType.COMMENT));
      assert.equal(block.getCommentText(), '');

      workspace.undo();
      clock.runAll();

      assert.isUndefined(block.getIcon(Blockly.icons.IconType.COMMENT));
      assert.isNull(block.getCommentText());
    });

    test('Adding an empty comment can be redone', function () {
      const block = workspace.newBlock('empty_block');
      block.setCommentText('');
      clock.runAll();
      workspace.undo();
      workspace.redo();

      assert.isNotNull(block.getIcon(Blockly.icons.IconType.COMMENT));
      assert.equal(block.getCommentText(), '');
    });

    test('Adding a non-empty comment can be undone', function () {
      const block = workspace.newBlock('empty_block');
      block.setCommentText('hey there');
      clock.runAll();
      assert.isNotNull(block.getIcon(Blockly.icons.IconType.COMMENT));
      assert.equal(block.getCommentText(), 'hey there');

      workspace.undo();

      assert.isUndefined(block.getIcon(Blockly.icons.IconType.COMMENT));
      assert.isNull(block.getCommentText());
    });

    test('Adding a non-empty comment can be redone', function () {
      const block = workspace.newBlock('empty_block');
      block.setCommentText('hey there');
      clock.runAll();
      workspace.undo();
      workspace.redo();

      assert.isNotNull(block.getIcon(Blockly.icons.IconType.COMMENT));
      assert.equal(block.getCommentText(), 'hey there');
    });
  });
  suite('ARIA', function () {
    let bubble: Blockly.bubbles.TextInputBubble;

    setup(async function () {
      block.setCommentText('test text');
      const visible = comment.setBubbleVisible(true);
      clock.runAll();
      await visible;
      const bubble_ = comment.getBubble();
      assert.exists(bubble_);
      bubble = bubble_;
    });
    function getFocusableAriaLabel(iFocusable: Blockly.IFocusableNode) {
      return iFocusable.getFocusableElement().getAttribute('aria-label');
    }
    test('Bubble has ARIA label', function () {
      assert.isTrue(bubble.getFocusableElement().hasAttribute('aria-label'));
    });
    test('Bubble has working ARIA label provider', function () {
      const label = getFocusableAriaLabel(bubble);
      assert.include(label, 'Comment');
      assert.include(label, 'test text');
    });
    test('Bubble has ARIA role of group', function () {
      assert.equal(bubble.getFocusableElement().getAttribute('role'), 'group');
    });
    test('Bubble can use AriaLabelProvider function', function () {
      bubble.setAriaLabelProvider(() => 'comment aria label');
      assert.equal(getFocusableAriaLabel(bubble), 'comment aria label');
    });
    test('Bubble can use AriaLabelProvider string', function () {
      bubble.setAriaLabelProvider('comment aria label');
      assert.equal(getFocusableAriaLabel(bubble), 'comment aria label');
    });
    test('Icon label changes when bubble is opened', async function () {
      const openLabel = getFocusableAriaLabel(comment);
      assert.equal(openLabel, 'Close Comment');
      await comment.setBubbleVisible(false);

      const closedLabel = getFocusableAriaLabel(comment);
      assert.equal(closedLabel, 'Open Comment');
    });
    test('Bubble uses default ARIA label when no provider is set', function () {
      bubble.setAriaLabelProvider(null);
      const label = getFocusableAriaLabel(bubble);
      assert.equal(label, 'Bubble');
    });
    test('Bubble ARIA label updates when comment text changes', function () {
      const initialLabel = getFocusableAriaLabel(bubble);
      assert.include(initialLabel, 'test text');

      bubble.getEditor().setText('updated text');
      const updatedLabel = getFocusableAriaLabel(bubble);
      assert.include(updatedLabel, 'updated text');
    });
    suite('Comment Editor', function () {
      test('Has ARIA role textbox', function () {
        const editor = bubble.getEditor();
        assert.equal(
          editor.getFocusableElement().getAttribute('role'),
          'textbox',
        );
      });
      test('Parent is initialized', function () {
        const editor = bubble.getEditor();
        assert.exists(editor.getParent());
      });
    });
    suite('Comment View', function () {
      let workspaceComment: Blockly.comments.RenderedWorkspaceComment;
      setup(function () {
        // Create workspace comment to test comment view ARIA attributes, since block comments use bubbles.
        const workspaceComment_ = workspace.newComment();
        assert.instanceOf(
          workspaceComment_,
          Blockly.comments.RenderedWorkspaceComment,
        );
        workspaceComment = workspaceComment_;
        workspaceComment.setText('workspace comment');
      });
      test('Has ARIA role button', function () {
        const view = workspaceComment.view;
        assert.equal(view.getSvgRoot().getAttribute('role'), 'button');
      });
      test('Has ARIA roledescription of comment', function () {
        const view = workspaceComment.view;
        assert.equal(
          view.getSvgRoot().getAttribute('aria-roledescription'),
          'Comment',
        );
      });
      test('Comment view is labelled by comment editor', function () {
        const view = workspaceComment.view;
        const ownerId = view.getEditorFocusableNode().getFocusableElement().id;
        assert.equal(
          view.getSvgRoot().getAttribute('aria-labelledby'),
          ownerId,
        );
      });
    });
    suite('Comment Bar Buttons', function () {
      let view: Blockly.comments.CommentView;

      setup(function () {
        const workspaceComment = workspace.newComment();
        assert.instanceOf(
          workspaceComment,
          Blockly.comments.RenderedWorkspaceComment,
        );
        workspaceComment.setText('test comment');

        view = workspaceComment.view;
      });
      function getButtonLabel(button: Blockly.IFocusableNode) {
        return button.getFocusableElement().getAttribute('aria-label');
      }
      test('Buttons have ARIA role button', function () {
        for (const button of view.getCommentBarButtons()) {
          assert.equal(
            button.getFocusableElement().getAttribute('role'),
            'button',
          );
        }
      });
      test('Delete button has correct ARIA label', function () {
        const deleteButton = view.getCommentBarButtons()[1];
        assert.equal(getButtonLabel(deleteButton), 'Remove Comment');
      });
      test('Collapse button has initial ARIA label', function () {
        const foldoutButton = view.getCommentBarButtons()[0];
        assert.include(getButtonLabel(foldoutButton), 'Collapse Comment');
      });
      test('Collapse button updates ARIA label when toggled', function () {
        const foldoutButton = view.getCommentBarButtons()[0];
        const initial = getButtonLabel(foldoutButton);
        assert.include(initial, 'Collapse Comment');

        foldoutButton.performAction();

        const updated = getButtonLabel(foldoutButton);
        assert.include(updated, 'Expand Comment');
      });
      test('Buttons recompute ARIA context after creation', function () {
        for (const button of view.getCommentBarButtons()) {
          assert.isNotNull(
            button.getFocusableElement().getAttribute('aria-label'),
          );
        }
      });
    });
  });
});
