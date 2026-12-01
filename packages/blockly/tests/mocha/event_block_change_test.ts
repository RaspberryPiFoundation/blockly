/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import {
  defineMutatorBlocks,
  defineRowBlock,
  defineStackBlock,
} from './test_helpers/block_definitions.js';
import {
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Block Change Event', function () {
  let workspace: Blockly.Workspace;

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
    workspace = new Blockly.Workspace();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  suite('Undo and Redo', function () {
    suite('Mutation', function () {
      setup(function () {
        defineMutatorBlocks();
      });

      teardown(function () {
        Blockly.Extensions.unregister('xml_mutator');
        Blockly.Extensions.unregister('jso_mutator');
      });

      suite('XML', function () {
        test('Undo', function () {
          const block = workspace.newBlock('xml_block', 'block_id');
          block.domToMutation?.(
            Blockly.utils.xml.textToDom('<mutation hasInput="true"/>'),
          );
          const blockChange = new Blockly.Events.BlockChange(
            block,
            'mutation',
            null,
            '',
            '<mutation hasInput="true"/>',
          );
          blockChange.run(false);
          assert.isFalse((block as any).hasInput);
        });

        test('Redo', function () {
          const block = workspace.newBlock('xml_block', 'block_id');
          const blockChange = new Blockly.Events.BlockChange(
            block,
            'mutation',
            null,
            '',
            '<mutation hasInput="true"/>',
          );
          blockChange.run(true);
          assert.isTrue((block as any).hasInput);
        });
      });

      suite('JSO', function () {
        test('Undo', function () {
          const block = workspace.newBlock('jso_block', 'block_id');
          block.loadExtraState?.({hasInput: true});
          const blockChange = new Blockly.Events.BlockChange(
            block,
            'mutation',
            null,
            '',
            '{"hasInput":true}',
          );
          blockChange.run(false);
          assert.isFalse((block as any).hasInput);
        });

        test('Redo', function () {
          const block = workspace.newBlock('jso_block', 'block_id');
          const blockChange = new Blockly.Events.BlockChange(
            block,
            'mutation',
            null,
            '',
            '{"hasInput":true}',
          );
          blockChange.run(true);
          assert.isTrue((block as any).hasInput);
        });
      });
    });

    suite('Shadow', function () {
      const shadowState = {'type': 'row_block', 'id': 'shadow_id'};
      let block: Blockly.Block;
      let connection: Blockly.Connection;

      setup(function () {
        defineRowBlock();
        defineStackBlock();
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

      test('Undo and redo a removed shadow', function () {
        connection.setShadowState(null);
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
        workspace.undo(false);
        assert.equal(connection.targetBlock(), realBlock);
        assert.equal(connection.getShadowState()?.['id'], 'shadow_id');

        realBlock.unplug();
        assert.equal(connection.targetBlock()?.id, 'shadow_id');
      });

      test('Undo a shadow set with setShadowDom', function () {
        connection.setShadowDom(null);

        workspace.undo(false);
        assert.equal(connection.targetBlock()?.id, 'shadow_id');
      });

      test('Undo a next connection shadow', function () {
        const stackBlock = workspace.newBlock('stack_block');
        const nextConnection = stackBlock.nextConnection;
        assert.exists(nextConnection);
        workspace.clearUndo();
        nextConnection.setShadowState({'type': 'stack_block', 'id': 'next_id'});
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
          events.some(
            (e) =>
              e instanceof Blockly.Events.BlockChange && e.element === 'shadow',
          ),
        );
      });

      test('Setting the same shadow is a null event', function () {
        const event = new Blockly.Events.BlockChange(
          block,
          'shadow',
          'INPUT',
          {...shadowState},
          {...shadowState},
        );
        assert.isTrue(event.isNull());
      });
    });
  });

  suite('Serialization', function () {
    setup(function () {
      defineMutatorBlocks();
    });

    teardown(function () {
      Blockly.Extensions.unregister('xml_mutator');
      Blockly.Extensions.unregister('jso_mutator');
    });

    test('events round-trip through JSON', function () {
      const block = workspace.newBlock('xml_block', 'block_id');
      block.domToMutation?.(
        Blockly.utils.xml.textToDom('<mutation hasInput="true"/>'),
      );
      const origEvent = new Blockly.Events.BlockChange(
        block,
        'mutation',
        null,
        '',
        '<mutation hasInput="true"/>',
      );

      const json = origEvent.toJson();
      const newEvent = Blockly.Events.fromJson(json, workspace);

      assert.deepEqual(newEvent, origEvent);
    });

    test('shadow events round-trip through JSON', function () {
      const block = workspace.newBlock('xml_block', 'block_id');
      const origEvent = new Blockly.Events.BlockChange(
        block,
        'shadow',
        'INPUT',
        null,
        {'type': 'xml_block', 'id': 'shadow_id'},
      );

      const json = origEvent.toJson();
      const newEvent = Blockly.Events.fromJson(json, workspace);

      assert.deepEqual(newEvent, origEvent);
    });
  });
});
