/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import type sinon from 'sinon';
import {
  defineRowBlock,
  defineStackBlock,
} from './test_helpers/block_definitions.ts';
import {
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Block Shadow Change Event', function () {
  const shadowState = {'type': 'row_block', 'id': 'shadow_id'};
  let clock: sinon.SinonFakeTimers;
  let workspace: Blockly.Workspace;
  let block: Blockly.Block;
  let connection: Blockly.Connection;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    defineRowBlock();
    defineStackBlock();
    workspace = new Blockly.Workspace();
    block = Blockly.serialization.blocks.append(
      {
        'type': 'row_block',
        'id': 'block_id',
        'inputs': {'INPUT': {'shadow': shadowState}},
      },
      workspace,
    );
    const inputConnection = block.getInput('INPUT')?.connection;
    assert.exists(inputConnection);
    connection = inputConnection;
    workspace.clearUndo();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  test('Fires a shadow change event', function () {
    const events: Blockly.Events.Abstract[] = [];
    workspace.addChangeListener((e) => events.push(e));
    connection.setShadowState(null);
    clock.runAll();

    const shadowEvents = events.filter(
      (e) => e instanceof Blockly.Events.BlockShadowChange,
    );
    assert.lengthOf(shadowEvents, 1);
    const event = shadowEvents[0];
    assert.equal(event.inputName, 'INPUT');
    assert.equal(event.oldState?.['id'], 'shadow_id');
    assert.isNull(event.newState);
  });

  test('Undo and redo a removed shadow', function () {
    connection.setShadowState(null);
    clock.runAll();
    assert.isNull(connection.targetBlock());

    workspace.undo(false);
    assert.equal(connection.targetBlock()?.id, 'shadow_id');
    assert.isTrue(connection.targetBlock()?.isShadow());

    workspace.undo(true);
    assert.isNull(connection.targetBlock());
    assert.isNull(connection.getShadowState());
  });

  test('Undo and redo a replaced shadow', function () {
    connection.setShadowState({'type': 'row_block', 'id': 'new_id'});
    clock.runAll();

    workspace.undo(false);
    assert.equal(connection.targetBlock()?.id, 'shadow_id');

    workspace.undo(true);
    assert.equal(connection.targetBlock()?.id, 'new_id');
  });

  test('Undo a shadow removed under a real block', function () {
    const realBlock = workspace.newBlock('row_block');
    assert.exists(realBlock.outputConnection);
    connection.connect(realBlock.outputConnection);
    workspace.clearUndo();

    connection.setShadowState(null);
    clock.runAll();
    workspace.undo(false);
    assert.equal(connection.targetBlock(), realBlock);
    assert.equal(connection.getShadowState()?.['id'], 'shadow_id');

    realBlock.unplug();
    assert.equal(connection.targetBlock()?.id, 'shadow_id');
  });

  test('Undo a shadow set with setShadowDom', function () {
    connection.setShadowDom(null);
    clock.runAll();

    workspace.undo(false);
    assert.equal(connection.targetBlock()?.id, 'shadow_id');
  });

  test('Undo a next connection shadow', function () {
    const stackBlock = workspace.newBlock('stack_block');
    const nextConnection = stackBlock.nextConnection;
    assert.exists(nextConnection);
    workspace.clearUndo();
    nextConnection.setShadowState({'type': 'stack_block', 'id': 'next_id'});
    clock.runAll();
    assert.equal(stackBlock.getNextBlock()?.id, 'next_id');

    workspace.undo(false);
    assert.isNull(stackBlock.getNextBlock());
    assert.isNull(nextConnection.getShadowState());
  });

  test('Loading a block with a shadow fires no shadow event', function () {
    const events: Blockly.Events.Abstract[] = [];
    workspace.addChangeListener((e) => events.push(e));
    Blockly.serialization.blocks.append(
      {
        'type': 'row_block',
        'inputs': {'INPUT': {'shadow': {'type': 'row_block'}}},
      },
      workspace,
    );
    assert.isFalse(
      events.some((e) => e instanceof Blockly.Events.BlockShadowChange),
    );
  });

  test('Setting the same shadow is a null event', function () {
    const event = new Blockly.Events.BlockShadowChange(
      block,
      'INPUT',
      {...shadowState},
      {...shadowState},
    );
    assert.isTrue(event.isNull());
  });

  test('Events round-trip through JSON', function () {
    const origEvent = new Blockly.Events.BlockShadowChange(block, null, null, {
      'type': 'row_block',
      'id': 'next_id',
    });

    const json = origEvent.toJson();
    const newEvent = Blockly.Events.fromJson(json, workspace);

    assert.deepEqual(newEvent, origEvent);
  });
});
