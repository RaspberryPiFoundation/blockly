/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import type sinon from 'sinon';
import {defineStackBlock} from './test_helpers/block_definitions.ts';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Block Permission Change Events', function () {
  const permissions: Array<{
    permission: string;
    eventClass: new (
      block: Blockly.Block,
      oldValue: boolean,
      newValue: boolean,
    ) => Blockly.Events.BlockPermissionBase;
    isPermitted: (block: Blockly.Block) => boolean;
    setPermitted: (block: Blockly.Block, value: boolean) => void;
  }> = [
    {
      permission: 'deletable',
      eventClass: Blockly.Events.BlockDeletableChange,
      isPermitted: (block) => block.isOwnDeletable(),
      setPermitted: (block, value) => block.setDeletable(value),
    },
    {
      permission: 'editable',
      eventClass: Blockly.Events.BlockEditableChange,
      isPermitted: (block) => block.isOwnEditable(),
      setPermitted: (block, value) => block.setEditable(value),
    },
    {
      permission: 'movable',
      eventClass: Blockly.Events.BlockMovableChange,
      isPermitted: (block) => block.isOwnMovable(),
      setPermitted: (block, value) => block.setMovable(value),
    },
  ];
  let clock: sinon.SinonFakeTimers;
  let workspace: Blockly.Workspace;
  let block: Blockly.Block;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    defineStackBlock();
    workspace = new Blockly.Workspace();
    block = workspace.newBlock('stack_block', 'block_id');
    clock.runAll();
    workspace.clearUndo();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  for (const {
    permission,
    eventClass,
    isPermitted,
    setPermitted,
  } of permissions) {
    suite(permission, function () {
      test('Fires a permission change event', function () {
        const events: Blockly.Events.Abstract[] = [];
        workspace.addChangeListener((e) => events.push(e));
        setPermitted(block, false);
        clock.runAll();

        assert.lengthOf(events, 1);
        const event = events[0];
        assert.instanceOf(event, eventClass);
        assert.isTrue(event.oldValue);
        assert.isFalse(event.newValue);
      });

      test('Setting the same value fires no event', function () {
        const events: Blockly.Events.Abstract[] = [];
        workspace.addChangeListener((e) => events.push(e));
        setPermitted(block, true);
        clock.runAll();
        assert.isEmpty(events);
      });

      test('Undo and redo', function () {
        setPermitted(block, false);
        clock.runAll();
        workspace.undo(false);
        assert.isTrue(isPermitted(block));
        workspace.undo(true);
        assert.isFalse(isPermitted(block));
      });

      test('Events round-trip through JSON', function () {
        const origEvent = new eventClass(block, true, false);

        const json = origEvent.toJson();
        const newEvent = Blockly.Events.fromJson(json, workspace);

        assert.instanceOf(newEvent, eventClass);
        assert.deepEqual(newEvent, origEvent);
      });
    });
  }

  test('Opening a mutator does not record permission changes', async function () {
    const svgWorkspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
    try {
      const ifBlock = Blockly.serialization.blocks.append(
        {'type': 'controls_if'},
        svgWorkspace,
      );
      const icon = ifBlock.getIcon(Blockly.icons.IconType.MUTATOR);
      assert.instanceOf(icon, Blockly.icons.MutatorIcon);
      await icon.setBubbleVisible(true);
      const miniWorkspace = icon.getWorkspace();
      assert.exists(miniWorkspace);

      assert.isFalse(miniWorkspace.getTopBlocks()[0].isOwnMovable());
      assert.isFalse(
        miniWorkspace
          .getUndoStack()
          .some((e) => e instanceof Blockly.Events.BlockPermissionBase),
      );
    } finally {
      svgWorkspace.dispose();
    }
  });
});
