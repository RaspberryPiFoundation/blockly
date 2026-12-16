/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {EventType} from '#core/events/type.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {defineBasicBlockWithField} from './test_helpers/block_definitions.ts';
import {assertEventFired, assertEventNotFired} from './test_helpers/events.js';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';
import {getProperSimpleJson} from './test_helpers/toolbox_definitions.ts';
import {dispatchPointerEvent} from './test_helpers/user_input.ts';

suite('Gesture', function () {
  const eventListener = sinon.spy();
  let clock;

  function testGestureIsFieldClick(block, isFieldClick, eventListener) {
    const field = block.getField('NAME');
    const eventTarget = field.getClickTarget_();
    assert.exists(eventTarget, 'Precondition: missing click target for field');

    eventListener.resetHistory();
    dispatchPointerEvent(eventTarget, 'pointerdown');

    const fieldWorkspace = field.sourceBlock_.workspace;
    // Gestures triggered on flyouts are stored on targetWorkspace.
    const gestureWorkspace = fieldWorkspace.targetWorkspace || fieldWorkspace;
    const gesture = gestureWorkspace.currentGesture_;
    assert.exists(gesture, 'Gesture exists after pointerdown.');
    const isFieldClickSpy = sinon.spy(gesture, 'isFieldClick');

    dispatchPointerEvent(eventTarget, 'pointerup');
    dispatchPointerEvent(eventTarget, 'click');
    clock.runAll();
    sinon.assert.called(isFieldClickSpy);
    assert.isTrue(isFieldClickSpy.alwaysReturned(isFieldClick));

    assertEventFired(
      eventListener,
      Blockly.Events.Selected,
      {newElementId: block.id, type: EventType.SELECTED},
      fieldWorkspace.id,
    );
    assertEventNotFired(clock, eventListener, Blockly.Events.Click, {
      type: EventType.CLICK,
    });
  }

  function getTopFlyoutBlock(flyout) {
    return flyout.workspace_.getTopBlocks(false)[0];
  }

  setup(function () {
    ({clock} = sharedTestSetup.call(this));
    defineBasicBlockWithField();
    const toolbox = getProperSimpleJson();
    toolbox.contents.unshift({
      'kind': 'block',
      'type': 'test_field_block',
    });
    this.workspace = Blockly.inject('blocklyDiv', {
      ...DEFAULT_INJECT_OPTIONS,
      toolbox,
    });
    this.workspace.addChangeListener(eventListener);
  });

  teardown(function () {
    this.workspace.removeChangeListener(eventListener);
    eventListener.resetHistory();
    sharedTestTeardown.call(this);
  });

  test('Constructor', function () {
    const e = {id: 'dummy_test_event'};
    const gesture = new Blockly.Gesture(e, this.workspace);
    assert.equal(gesture.mostRecentEvent, e);
    assert.equal(gesture.creatorWorkspace, this.workspace);
  });

  test('Field click - Click in workspace', function () {
    const block = this.workspace.newBlock('test_field_block');
    block.initSvg();
    block.render();

    testGestureIsFieldClick(block, true, eventListener);
  });

  test('Field click - Auto close flyout', function () {
    const flyout = this.workspace.getFlyout(true);
    assert.exists(flyout, 'Precondition: missing flyout');
    flyout.autoClose = true;

    const block = getTopFlyoutBlock(flyout);
    this.workspace.getFlyout().getWorkspace().addChangeListener(eventListener);
    testGestureIsFieldClick(block, false, eventListener);
    this.workspace
      .getFlyout()
      .getWorkspace()
      .removeChangeListener(eventListener);
  });

  test('Field click - Always open flyout', function () {
    const flyout = this.workspace.getFlyout(true);
    assert.exists(flyout, 'Precondition: missing flyout');
    flyout.autoClose = false;

    const block = getTopFlyoutBlock(flyout);
    this.workspace.getFlyout().getWorkspace().addChangeListener(eventListener);
    testGestureIsFieldClick(block, true, eventListener);
    this.workspace
      .getFlyout()
      .getWorkspace()
      .removeChangeListener(eventListener);
  });

  test('Clicking on shadow block does not select it', function () {
    const flyout = this.workspace.getFlyout(true);
    const blockData = Blockly.serialization.blocks.save(
      flyout.getWorkspace().getBlocksByType('logic_compare')[0],
    );
    Blockly.serialization.blocks.append(blockData, this.workspace);
    const block = this.workspace.getBlocksByType('logic_compare')[0];
    const shadowBlock = block.getInput('A').connection.targetBlock();

    eventListener.resetHistory();
    const eventTarget = shadowBlock.getSvgRoot();
    dispatchPointerEvent(eventTarget, 'pointerdown');
    dispatchPointerEvent(eventTarget, 'pointerup');
    dispatchPointerEvent(eventTarget, 'click');

    // The shadow block should not be selected, even though it was clicked.
    assertEventNotFired(
      clock,
      eventListener,
      Blockly.Events.Selected,
      {newElementId: shadowBlock.id, type: EventType.SELECTED},
      this.workspace.id,
    );

    // Its parent block should be selected, however.
    assertEventFired(
      eventListener,
      Blockly.Events.Selected,
      {newElementId: block.id, type: EventType.SELECTED},
      this.workspace.id,
    );
  });

  test('Duplicate pointerdown (missed pointerup) does not lock the workspace', function () {
    const target = this.workspace.getSvgGroup();
    dispatchPointerEvent(target, 'pointerdown', {pointerId: 1});
    assert.isTrue(
      Blockly.Gesture.inProgress(),
      'Precondition: first pointerdown must start a gesture.',
    );
    // Duplicate pointerdown for the same pointer id (missed pointerup).
    dispatchPointerEvent(target, 'pointerdown', {pointerId: 1});
    // Releasing the pointer should end the gesture.
    dispatchPointerEvent(document, 'pointerup', {pointerId: 1});

    assert.isFalse(
      Blockly.Gesture.inProgress(),
      'Gesture should not remain in progress after the pointer is released.',
    );
  });
});
