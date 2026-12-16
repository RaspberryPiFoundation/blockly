/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {createRenderedBlock} from './test_helpers/block_definitions.ts';
import {
  createChangeListenerSpy,
  createMockEvent,
} from './test_helpers/events.js';
import {MockBubbleIcon, MockIcon} from './test_helpers/icon_mocks.ts';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
  workspaceTeardown,
} from './test_helpers/setup_teardown.js';

suite('Blocks', function () {
  let workspace: Blockly.Workspace;
  let clock: sinon.SinonFakeTimers;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    workspace = new Blockly.Workspace();
    Blockly.defineBlocksWithJsonArray([
      {
        'type': 'empty_block',
        'message0': '',
      },
      {
        'type': 'stack_block',
        'message0': '',
        'previousStatement': null,
        'nextStatement': null,
      },
      {
        'type': 'row_block',
        'message0': '%1',
        'args0': [
          {
            'type': 'input_value',
            'name': 'INPUT',
          },
        ],
        'output': null,
      },
      {
        'type': 'statement_block',
        'message0': '%1',
        'args0': [
          {
            'type': 'input_statement',
            'name': 'STATEMENT',
          },
        ],
        'previousStatement': null,
        'nextStatement': null,
      },
    ]);
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  type TestBlocks = {A: Blockly.Block; B: Blockly.Block; C: Blockly.Block};
  type RenderedTestBlocks = {
    A: Blockly.BlockSvg;
    B: Blockly.BlockSvg;
    C: Blockly.BlockSvg;
  };

  function createTestBlocks(
    workspace: Blockly.WorkspaceSvg,
    isRow: boolean,
  ): RenderedTestBlocks;
  function createTestBlocks(
    workspace: Blockly.Workspace,
    isRow: boolean,
  ): TestBlocks;
  function createTestBlocks(
    workspace: Blockly.Workspace,
    isRow: boolean,
  ): TestBlocks {
    const blockType = isRow ? 'row_block' : 'stack_block';
    const blockA = workspace.newBlock(blockType, 'a');
    const blockB = workspace.newBlock(blockType, 'b');
    const blockC = workspace.newBlock(blockType, 'c');

    if (isRow && blockB.outputConnection && blockC.outputConnection) {
      blockA.inputList[0].connection?.connect(blockB.outputConnection);
      blockB.inputList[0].connection?.connect(blockC.outputConnection);
    } else if (blockB.previousConnection && blockC.previousConnection) {
      blockA.nextConnection?.connect(blockB.previousConnection);
      blockB.nextConnection?.connect(blockC.previousConnection);
    }

    assert.equal(blockC.getParent(), blockB);

    return {
      A: blockA /* Parent */,
      B: blockB /* Middle */,
      C: blockC /* Child */,
    };
  }

  suite('Unplug', function () {
    function assertUnpluggedNoheal(blocks: TestBlocks) {
      // A has nothing connected to it.
      assert.equal(blocks.A.getChildren(false).length, 0);
      // B and C are still connected.
      assert.equal(blocks.C.getParent(), blocks.B);
      // B is the top of its stack.
      assert.isNull(blocks.B.getParent());
    }
    function assertUnpluggedHealed(blocks: TestBlocks) {
      // A and C are connected.
      assert.equal(blocks.A.getChildren(false).length, 1);
      assert.equal(blocks.C.getParent(), blocks.A);
      // B has nothing connected to it.
      assert.equal(blocks.B.getChildren(false).length, 0);
      // B is the top of its stack.
      assert.isNull(blocks.B.getParent());
    }
    function assertUnpluggedHealFailed(blocks: TestBlocks) {
      // A has nothing connected to it.
      assert.equal(blocks.A.getChildren(false).length, 0);
      // B has nothing connected to it.
      assert.equal(blocks.B.getChildren(false).length, 0);
      // B is the top of its stack.
      assert.isNull(blocks.B.getParent());
      // C is the top of its stack.
      assert.isNull(blocks.C.getParent());
    }

    suite('Row', function () {
      let blocks: TestBlocks;
      setup(function () {
        blocks = createTestBlocks(workspace, true);
      });

      test("Don't heal", function () {
        blocks.B.unplug(false);
        assertUnpluggedNoheal(blocks);
      });
      test('Heal', function () {
        blocks.B.unplug(true);
        // Each block has only one input, and the types work.
        assertUnpluggedHealed(blocks);
      });
      test('Heal with bad checks', function () {
        // A and C can't connect, but both can connect to B.
        blocks.A.inputList[0].connection?.setCheck('type1');
        blocks.C.outputConnection?.setCheck('type2');

        // Each block has only one input, but the types don't work.
        blocks.B.unplug(true);
        assertUnpluggedHealFailed(blocks);
      });
      test('Parent has multiple inputs', function () {
        // Add extra input to parent
        blocks.A.appendValueInput('INPUT').setCheck(null);
        blocks.B.unplug(true);
        assertUnpluggedHealed(blocks);
      });
      test('Middle has multiple inputs', function () {
        // Add extra input to middle block
        blocks.B.appendValueInput('INPUT').setCheck(null);
        blocks.B.unplug(true);
        assertUnpluggedHealed(blocks);
      });
      test('Child has multiple inputs', function () {
        // Add extra input to child block
        blocks.C.appendValueInput('INPUT').setCheck(null);
        // Child block input count doesn't matter.
        blocks.B.unplug(true);
        assertUnpluggedHealed(blocks);
      });
      test('Child is shadow', function () {
        blocks.C.setShadow(true);
        blocks.B.unplug(true);
        // Even though we're asking to heal, it will appear as if it has not
        // healed because shadows always stay with the parent.
        assertUnpluggedNoheal(blocks);
      });
    });
    suite('Stack', function () {
      let blocks: TestBlocks;
      setup(function () {
        blocks = createTestBlocks(workspace, false);
      });

      test("Don't heal", function () {
        blocks.B.unplug();
        assertUnpluggedNoheal(blocks);
      });
      test('Heal', function () {
        blocks.B.unplug(true);
        assertUnpluggedHealed(blocks);
      });
      test('Heal with bad checks', function () {
        // A and C can't connect, but both can connect to B.
        blocks.A.nextConnection?.setCheck('type1');
        blocks.C.previousConnection?.setCheck('type2');

        // The types don't work.
        blocks.B.unplug(true);

        assertUnpluggedHealFailed(blocks);
      });
      test('Disconnect top of stack with immovable sibling', function () {
        blocks.B.setMovable(false);
        blocks.A.unplug(true);
        assert.equal(blocks.A.nextConnection?.targetBlock(), blocks.B);
        assert.isNull(blocks.B.nextConnection?.targetBlock());
        assert.isNull(blocks.C.previousConnection?.targetBlock());
      });
      test('Heal with immovable sibling mid-stack', function () {
        const blockD = workspace.newBlock('stack_block', 'd');
        assert.isNotNull(blockD.previousConnection);
        blocks.C.nextConnection?.connect(blockD.previousConnection);
        blocks.C.setMovable(false);
        blocks.B.unplug(true);
        assert.equal(blocks.A.nextConnection?.targetBlock(), blockD);
        assert.equal(blocks.B.nextConnection?.targetBlock(), blocks.C);
        assert.isNull(blocks.C.nextConnection?.targetBlock());
      });
      test('Heal with immovable sibling and shadow sibling mid-stack', function () {
        const blockD = workspace.newBlock('stack_block', 'd');
        const blockE = workspace.newBlock('stack_block', 'e');
        assert.isNotNull(blockD.previousConnection);
        blocks.C.nextConnection?.connect(blockD.previousConnection);
        assert.isNotNull(blockE.previousConnection);
        blockD.nextConnection?.connect(blockE.previousConnection);
        blocks.C.setMovable(false);
        blockD.setShadow(true);
        blocks.B.unplug(true);
        assert.equal(blocks.A.nextConnection?.targetBlock(), blockE);
        assert.equal(blocks.B.nextConnection?.targetBlock(), blocks.C);
        assert.equal(blocks.C.nextConnection?.targetBlock(), blockD);
        assert.isNull(blockD.nextConnection?.targetBlock());
      });
      test('Child is shadow', function () {
        blocks.C.setShadow(true);
        blocks.B.unplug(true);
        // Even though we're asking to heal, it will appear as if it has not
        // healed because shadows always stay with the parent.
        assertUnpluggedNoheal(blocks);
      });
    });
  });

  suite('Disposal', function () {
    suite('calling destroy', function () {
      let block: Blockly.Block;

      setup(function () {
        Blockly.Blocks['destroyable_block'] = {
          init: function () {
            this.appendStatementInput('STATEMENT');
            this.setPreviousStatement(true);
            this.setNextStatement(true);
          },
          destroy: function () {},
        };
        block = workspace.newBlock('destroyable_block');
      });

      teardown(function () {
        delete Blockly.Blocks['destroyable_block'];
      });

      test('destroy is called', function () {
        const spy = sinon.spy(block, 'destroy');

        block.dispose();

        assert.isTrue(spy.calledOnce, 'Expected destroy to be called.');
      });

      test('disposing is set before destroy', function () {
        let disposing = null;
        block.destroy = function () {
          disposing = this.disposing;
        };

        block.dispose();

        assert.isTrue(
          disposing,
          'Expected disposing to be set to true before destroy is called.',
        );
      });

      test('disposed is not set before destroy', function () {
        let disposed = null;
        block.destroy = function () {
          disposed = this.disposed;
        };

        block.dispose();

        assert.isFalse(
          disposed,
          'Expected disposed to be false when destroy is called',
        );
      });

      test('events can be fired from destroy', function () {
        const mockEvent = createMockEvent(workspace);
        block.destroy = function () {
          Blockly.Events.fire(mockEvent);
        };
        const spy = createChangeListenerSpy(workspace);

        block.dispose();
        clock.runAll();

        assert.isTrue(
          spy.calledWith(mockEvent),
          'Expected to be able to fire events from destroy',
        );
      });

      test('child blocks can fire events from destroy', function () {
        const mockEvent = createMockEvent(workspace);
        const childBlock = workspace.newBlock('destroyable_block');
        const previousConnection = childBlock.previousConnection;
        assert.isNotNull(previousConnection);
        block.getInput('STATEMENT')?.connection?.connect(previousConnection);
        childBlock.destroy = function () {
          Blockly.Events.fire(mockEvent);
        };
        const spy = createChangeListenerSpy(workspace);

        block.dispose();
        clock.runAll();

        assert.isTrue(
          spy.calledWith(mockEvent),
          'Expected to be able to fire events from destroy',
        );
      });
    });

    suite('stack/row healing', function () {
      function assertDisposedNoheal(blocks: TestBlocks) {
        assert.isFalse(blocks.A.disposed);
        // A has nothing connected to it.
        assert.equal(blocks.A.getChildren(false).length, 0);
        // B is disposed.
        assert.isTrue(blocks.B.disposed);
        // And C is disposed.
        assert.isTrue(blocks.C.disposed);
      }

      function assertDisposedHealed(blocks: TestBlocks) {
        assert.isFalse(blocks.A.disposed);
        assert.isFalse(blocks.C.disposed);
        // A and C are connected.
        assert.equal(blocks.A.getChildren(false).length, 1);
        assert.equal(blocks.C.getParent(), blocks.A);
        // B is disposed.
        assert.isTrue(blocks.B.disposed);
      }

      function assertDisposedHealFailed(blocks: TestBlocks) {
        assert.isFalse(blocks.A.disposed);
        assert.isFalse(blocks.C.disposed);
        // A has nothing connected to it.
        assert.equal(blocks.A.getChildren(false).length, 0);
        // B is disposed.
        assert.isTrue(blocks.B.disposed);
        // C is the top of its stack.
        assert.isNull(blocks.C.getParent());
      }

      suite('Row', function () {
        let blocks: TestBlocks;
        setup(function () {
          blocks = createTestBlocks(workspace, true);
        });

        test("Don't heal", function () {
          blocks.B.dispose(false);
          assertDisposedNoheal(blocks);
        });

        test('Heal', function () {
          blocks.B.dispose(true);
          // Each block has only one input, and the types work.
          assertDisposedHealed(blocks);
        });

        test('Heal with bad checks', function () {
          // A and C can't connect, but both can connect to B.
          blocks.A.inputList[0].connection?.setCheck('type1');
          blocks.C.outputConnection?.setCheck('type2');

          // Each block has only one input, but the types don't work.
          blocks.B.dispose(true);
          assertDisposedHealFailed(blocks);
        });

        test('Parent has multiple inputs', function () {
          // Add extra input to parent
          blocks.A.appendValueInput('INPUT').setCheck(null);
          blocks.B.dispose(true);
          assertDisposedHealed(blocks);
        });

        test('Middle has multiple inputs', function () {
          // Add extra input to middle block
          blocks.B.appendValueInput('INPUT').setCheck(null);
          blocks.B.dispose(true);
          assertDisposedHealed(blocks);
        });

        test('Child has multiple inputs', function () {
          // Add extra input to child block
          blocks.C.appendValueInput('INPUT').setCheck(null);
          // Child block input count doesn't matter.
          blocks.B.dispose(true);
          assertDisposedHealed(blocks);
        });

        test('Child is shadow', function () {
          blocks.C.dispose();
          blocks.B.inputList[0].connection?.setShadowState({
            'type': 'row_block',
            'id': 'c',
          });

          blocks.B.dispose(true);

          // Even though we're asking to heal, it will appear as if it has not
          // healed because shadows always get destroyed.
          assertDisposedNoheal(blocks);
        });
      });

      suite('Stack', function () {
        let blocks: TestBlocks;
        setup(function () {
          blocks = createTestBlocks(workspace, false);
        });

        test("Don't heal", function () {
          blocks.B.dispose();
          assertDisposedNoheal(blocks);
        });

        test('Heal', function () {
          blocks.B.dispose(true);
          assertDisposedHealed(blocks);
        });

        test('Heal with bad checks', function () {
          // A and C can't connect, but both can connect to B.
          blocks.A.nextConnection?.setCheck('type1');
          blocks.C.previousConnection?.setCheck('type2');

          // The types don't work.
          blocks.B.dispose(true);

          assertDisposedHealFailed(blocks);
        });

        test('Child is shadow', function () {
          blocks.C.dispose();
          blocks.B.nextConnection?.setShadowState({
            'type': 'stack_block',
            'id': 'c',
          });

          blocks.B.dispose(true);

          // Even though we're asking to heal, it will appear as if it has not
          // healed because shadows always get destroyed.
          assertDisposedNoheal(blocks);
        });
      });
    });
  });

  suite('Remove Input', function () {
    setup(function () {
      Blockly.defineBlocksWithJsonArray([
        {
          'type': 'value_block',
          'message0': '%1',
          'args0': [
            {
              'type': 'input_value',
              'name': 'VALUE',
            },
          ],
        },
      ]);
    });

    suite('Value', function () {
      let blockA: Blockly.Block;
      setup(function () {
        blockA = workspace.newBlock('value_block');
      });

      test('No Connected', function () {
        blockA.removeInput('VALUE');
        assert.isNull(blockA.getInput('VALUE'));
      });
      test('Block Connected', function () {
        const blockB = workspace.newBlock('row_block');
        assert.isNotNull(blockB.outputConnection);
        blockA.getInput('VALUE')?.connection?.connect(blockB.outputConnection);

        blockA.removeInput('VALUE');
        assert.isFalse(blockB.disposed);
        assert.equal(blockA.getChildren(false).length, 0);
      });
      test('Shadow Connected', function () {
        const blockB = workspace.newBlock('row_block');
        blockB.setShadow(true);
        assert.isNotNull(blockB.outputConnection);
        blockA.getInput('VALUE')?.connection?.connect(blockB.outputConnection);

        blockA.removeInput('VALUE');
        assert.isTrue(blockB.disposed);
        assert.equal(blockA.getChildren(false).length, 0);
      });
    });
    suite('Statement', function () {
      let blockA: Blockly.Block;
      setup(function () {
        blockA = workspace.newBlock('statement_block');
      });

      test('No Connected', function () {
        blockA.removeInput('STATEMENT');
        assert.isNull(blockA.getInput('STATEMENT'));
      });
      test('Block Connected', function () {
        const blockB = workspace.newBlock('stack_block');
        assert.isNotNull(blockB.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);

        blockA.removeInput('STATEMENT');
        assert.isFalse(blockB.disposed);
        assert.equal(blockA.getChildren(false).length, 0);
      });
      test('Shadow Connected', function () {
        const blockB = workspace.newBlock('stack_block');
        blockB.setShadow(true);
        assert.isNotNull(blockB.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);

        blockA.removeInput('STATEMENT');
        assert.isTrue(blockB.disposed);
        assert.equal(blockA.getChildren(false).length, 0);
      });
    });
  });

  suite('Connection Tracking', function () {
    function getInputs() {
      const inputs: Blockly.Connection[] = [];
      const addInputs = (block: Blockly.Block) => {
        for (const input of block.inputList) {
          if (
            input.connection &&
            input.connection.type === Blockly.ConnectionType.INPUT_VALUE &&
            input.isVisible()
          ) {
            inputs.push(input.connection);
          }
        }

        if (!block.isCollapsed()) {
          for (const child of block.getChildren(false)) {
            addInputs(child);
          }
        }
      };
      for (const block of workspace.getTopBlocks(false)) {
        addInputs(block);
      }
      return inputs;
    }
    function getOutputs() {
      const outputs: Blockly.Connection[] = [];
      const addOutputs = (block: Blockly.Block) => {
        if (block.outputConnection) {
          outputs.push(block.outputConnection);
        }

        if (!block.isCollapsed()) {
          for (const child of block.getChildren(false)) {
            addOutputs(child);
          }
        }
      };
      for (const block of workspace.getTopBlocks(false)) {
        addOutputs(block);
      }
      return outputs;
    }
    function getNext() {
      const nexts: Blockly.Connection[] = [];
      const addNexts = (block: Blockly.Block) => {
        if (block.nextConnection) {
          nexts.push(block.nextConnection);
        }

        if (!block.isCollapsed()) {
          for (const input of block.inputList) {
            if (
              input.connection &&
              input.connection.type === Blockly.ConnectionType.NEXT_STATEMENT &&
              input.isVisible()
            ) {
              nexts.push(input.connection);
              if (input.connection.targetConnection) {
                addNexts(input.connection.targetConnection.getSourceBlock());
              }
            }
          }
        }

        if (block.nextConnection?.targetConnection) {
          addNexts(block.nextConnection.targetConnection.getSourceBlock());
        }
      };
      for (const block of workspace.getTopBlocks(false)) {
        addNexts(block);
      }
      return nexts;
    }
    function getPrevious() {
      const previouses: Blockly.Connection[] = [];
      const addPreviouses = (block: Blockly.Block) => {
        if (block.previousConnection) {
          previouses.push(block.previousConnection);
        }

        if (!block.isCollapsed()) {
          for (const input of block.inputList) {
            if (
              input.connection &&
              input.connection.type === Blockly.ConnectionType.NEXT_STATEMENT &&
              input.isVisible() &&
              input.connection.targetConnection
            ) {
              addPreviouses(input.connection.targetConnection.getSourceBlock());
            }
          }
        }

        if (block.nextConnection?.targetConnection) {
          addPreviouses(block.nextConnection.targetConnection.getSourceBlock());
        }
      };
      for (const block of workspace.getTopBlocks(false)) {
        addPreviouses(block);
      }
      return previouses;
    }

    function assertConnectionsEmpty() {
      assert.isEmpty(getInputs());
      assert.isEmpty(getOutputs());
      assert.isEmpty(getNext());
      assert.isEmpty(getPrevious());
    }

    let workspace: Blockly.WorkspaceSvg;

    setup(function () {
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
    });
    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, workspace);
    });

    suite('Deserialization', function () {
      function deserializationHelper(text: string) {
        assertConnectionsEmpty();
        const dom = Blockly.utils.xml.textToDom(text);
        Blockly.Xml.appendDomToWorkspace(dom, workspace);
        clock.runAll();
      }
      test('Stack', function () {
        deserializationHelper(
          '<xml>' + '  <block type="stack_block"/>' + '</xml>',
        );
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);
      });
      test('Multi-Stack', function () {
        deserializationHelper(
          '<xml>' +
            '  <block type="stack_block">' +
            '    <next>' +
            '      <block type="stack_block">' +
            '        <next>' +
            '          <block type="stack_block"/>' +
            '        </next>' +
            '      </block>' +
            '    </next>' +
            '  </block>' +
            '</xml>',
        );
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 3);
      });
      test('Collapsed Stack', function () {
        deserializationHelper(
          '<xml>' + '  <block type="stack_block" collapsed="true"/>' + '</xml>',
        );
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);
      });
      test('Collapsed Multi-Stack', function () {
        deserializationHelper(
          '<xml>' +
            '  <block type="stack_block" collapsed="true">' +
            '    <next>' +
            '      <block type="stack_block" collapsed="true">' +
            '        <next>' +
            '          <block type="stack_block" collapsed="true"/>' +
            '        </next>' +
            '      </block>' +
            '    </next>' +
            '  </block>' +
            '</xml>',
        );
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 3);
      });
      test('Row', function () {
        deserializationHelper(
          '<xml>' + '  <block type="row_block"/>' + '</xml>',
        );
        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 1);
      });
      test('Multi-Row', function () {
        deserializationHelper(
          '<xml>' +
            '  <block type="row_block">' +
            '    <value name="INPUT">' +
            '      <block type="row_block">' +
            '        <value name="INPUT">' +
            '          <block type="row_block"/>' +
            '        </value>' +
            '      </block>' +
            '    </value>' +
            '  </block>' +
            '</xml>',
        );
        assert.equal(getOutputs().length, 3);
        assert.equal(getInputs().length, 3);
      });
      test('Collapsed Row', function () {
        deserializationHelper(
          '<xml>' + '  <block type="row_block" collapsed="true"/>' + '</xml>',
        );
        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 0);
      });
      test('Collapsed Multi-Row', function () {
        deserializationHelper(
          '<xml>' +
            '  <block type="row_block" collapsed="true">' +
            '    <value name="INPUT">' +
            '      <block type="row_block">' +
            '        <value name="INPUT">' +
            '          <block type="row_block"/>' +
            '        </value>' +
            '      </block>' +
            '    </value>' +
            '  </block>' +
            '</xml>',
        );
        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 0);
      });
      test('Collapsed Multi-Row Middle', function () {
        assertConnectionsEmpty();
        Blockly.Xml.appendDomToWorkspace(
          Blockly.utils.xml.textToDom(
            '<xml>' +
              '  <block type="row_block">' +
              '    <value name="INPUT">' +
              '      <block type="row_block" collapsed="true">' +
              '        <value name="INPUT">' +
              '          <block type="row_block"/>' +
              '        </value>' +
              '      </block>' +
              '    </value>' +
              '  </block>' +
              '</xml>',
          ),
          workspace,
        );
        clock.runAll();
        assert.equal(getOutputs().length, 2);
        assert.equal(getInputs().length, 1);
      });
      test('Statement', function () {
        deserializationHelper(
          '<xml>' + '  <block type="statement_block"/>' + '</xml>',
        );
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 2);
      });
      test('Multi-Statement', function () {
        deserializationHelper(
          '<xml>' +
            '  <block type="statement_block">' +
            '    <statement name="STATEMENT">' +
            '      <block type="statement_block">' +
            '        <statement name="STATEMENT">' +
            '          <block type="statement_block"/>' +
            '        </statement>' +
            '      </block>' +
            '    </statement>' +
            '  </block>' +
            '</xml>',
        );
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 6);
      });
      test('Collapsed Statement', function () {
        deserializationHelper(
          '<xml>' +
            '  <block type="statement_block" collapsed="true"/>' +
            '</xml>',
        );
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);
      });
      test('Collapsed Multi-Statement', function () {
        deserializationHelper(
          '<xml>' +
            '  <block type="statement_block" collapsed="true">' +
            '    <statement name="STATEMENT">' +
            '      <block type="statement_block">' +
            '        <statement name="STATEMENT">' +
            '          <block type="statement_block"/>' +
            '        </statement>' +
            '      </block>' +
            '    </statement>' +
            '  </block>' +
            '</xml>',
        );
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);
      });
      test('Collapsed Multi-Statement Middle', function () {
        deserializationHelper(
          '<xml>' +
            '  <block type="statement_block">' +
            '    <statement name="STATEMENT">' +
            '      <block type="statement_block" collapsed="true">' +
            '        <statement name="STATEMENT">' +
            '          <block type="statement_block"/>' +
            '        </statement>' +
            '      </block>' +
            '    </statement>' +
            '  </block>' +
            '</xml>',
        );
        assert.equal(getPrevious().length, 2);
        assert.equal(getNext().length, 3);
      });
    });
    suite('Programmatic Block Creation', function () {
      test('Stack', function () {
        const block = workspace.newBlock('stack_block');
        block.initSvg();
        block.render();

        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);
      });
      test('Row', function () {
        const block = workspace.newBlock('row_block');
        block.initSvg();
        block.render();

        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 1);
      });
      test('Statement', function () {
        const block = workspace.newBlock('statement_block');
        block.initSvg();
        block.render();

        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 2);
      });
    });
    suite('setCollapsed', function () {
      test('Stack', function () {
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom('<block type="stack_block"/>'),
          workspace,
        );
        clock.runAll();
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);

        block.setCollapsed(true);
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);

        block.setCollapsed(false);
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);
      });
      test('Multi-Stack', function () {
        assertConnectionsEmpty();
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(
            '<block type="stack_block">' +
              '  <next>' +
              '    <block type="stack_block">' +
              '      <next>' +
              '        <block type="stack_block"/>' +
              '      </next>' +
              '    </block>' +
              '  </next>' +
              '</block>',
          ),
          workspace,
        );
        clock.runAll();
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 3);
        block.setCollapsed(true);
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 3);
        block.setCollapsed(false);
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 3);
      });
      test('Row', function () {
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom('<block type="row_block"/>'),
          workspace,
        );
        clock.runAll();
        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 1);

        block.setCollapsed(true);
        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 0);

        block.setCollapsed(false);
        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 1);
      });
      test('Multi-Row', function () {
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(
            '<block type="row_block">' +
              '  <value name="INPUT">' +
              '    <block type="row_block">' +
              '      <value name="INPUT">' +
              '        <block type="row_block"/>' +
              '      </value>' +
              '    </block>' +
              '  </value>' +
              '</block>',
          ),
          workspace,
        );
        clock.runAll();
        assert.equal(getOutputs().length, 3);
        assert.equal(getInputs().length, 3);

        block.setCollapsed(true);
        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 0);

        block.setCollapsed(false);
        assert.equal(getOutputs().length, 3);
        assert.equal(getInputs().length, 3);
      });
      test('Multi-Row Middle', function () {
        let block: Blockly.Block | null = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(
            '<block type="row_block">' +
              '  <value name="INPUT">' +
              '    <block type="row_block">' +
              '      <value name="INPUT">' +
              '        <block type="row_block"/>' +
              '      </value>' +
              '    </block>' +
              '  </value>' +
              '</block>',
          ),
          workspace,
        );
        clock.runAll();
        assert.equal(getOutputs().length, 3);
        assert.equal(getInputs().length, 3);

        block = block.getInputTargetBlock('INPUT');
        block?.setCollapsed(true);
        assert.equal(getOutputs().length, 2);
        assert.equal(getInputs().length, 1);

        block?.setCollapsed(false);
        assert.equal(getOutputs().length, 3);
        assert.equal(getInputs().length, 3);
      });
      test('Multi-Row Double Collapse', function () {
        // Collapse middle -> Collapse top ->
        // Uncollapse top -> Uncollapse middle
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(
            '<block type="row_block">' +
              '  <value name="INPUT">' +
              '    <block type="row_block">' +
              '      <value name="INPUT">' +
              '        <block type="row_block"/>' +
              '      </value>' +
              '    </block>' +
              '  </value>' +
              '</block>',
          ),
          workspace,
        );
        clock.runAll();
        assert.equal(getOutputs().length, 3);
        assert.equal(getInputs().length, 3);

        const middleBlock = block.getInputTargetBlock('INPUT');
        middleBlock?.setCollapsed(true);
        assert.equal(getOutputs().length, 2);
        assert.equal(getInputs().length, 1);

        block.setCollapsed(true);
        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 0);

        block.setCollapsed(false);
        assert.equal(getOutputs().length, 2);
        assert.equal(getInputs().length, 1);

        middleBlock?.setCollapsed(false);
        assert.equal(getOutputs().length, 3);
        assert.equal(getInputs().length, 3);
      });
      test('Statement', function () {
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom('<block type="statement_block"/>'),
          workspace,
        );
        clock.runAll();
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 2);

        block.setCollapsed(true);
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);

        block.setCollapsed(false);
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 2);
      });
      test('Multi-Statement', function () {
        assertConnectionsEmpty();
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(
            '<block type="statement_block">' +
              '  <statement name="STATEMENT">' +
              '    <block type="statement_block">' +
              '      <statement name="STATEMENT">' +
              '        <block type="statement_block"/>' +
              '      </statement>' +
              '    </block>' +
              '  </statement>' +
              '</block>',
          ),
          workspace,
        );

        clock.runAll();
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 6);

        block.setCollapsed(true);
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);

        block.setCollapsed(false);
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 6);
      });
      test('Multi-Statement Middle', function () {
        assertConnectionsEmpty();
        let block: Blockly.Block | null = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(
            '<block type="statement_block">' +
              '  <statement name="STATEMENT">' +
              '    <block type="statement_block">' +
              '      <statement name="STATEMENT">' +
              '        <block type="statement_block"/>' +
              '      </statement>' +
              '    </block>' +
              '  </statement>' +
              '</block>',
          ),
          workspace,
        );
        clock.runAll();
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 6);

        block = block.getInputTargetBlock('STATEMENT');
        block?.setCollapsed(true);
        assert.equal(getPrevious().length, 2);
        assert.equal(getNext().length, 3);

        block?.setCollapsed(false);
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 6);
      });
      test('Multi-Statement Double Collapse', function () {
        assertConnectionsEmpty();
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(
            '<block type="statement_block">' +
              '  <statement name="STATEMENT">' +
              '    <block type="statement_block">' +
              '      <statement name="STATEMENT">' +
              '        <block type="statement_block"/>' +
              '      </statement>' +
              '    </block>' +
              '  </statement>' +
              '</block>',
          ),
          workspace,
        );
        clock.runAll();
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 6);

        const middleBlock = block.getInputTargetBlock('STATEMENT');
        middleBlock?.setCollapsed(true);
        assert.equal(getPrevious().length, 2);
        assert.equal(getNext().length, 3);

        block.setCollapsed(true);
        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);

        block.setCollapsed(false);
        assert.equal(getPrevious().length, 2);
        assert.equal(getNext().length, 3);

        middleBlock?.setCollapsed(false);
        assert.equal(getPrevious().length, 3);
        assert.equal(getNext().length, 6);
      });
    });
    suite('Setting Parent Block', function () {
      let printBlock: Blockly.BlockSvg;
      let textJoinBlock: Blockly.BlockSvg;
      let textBlock: Blockly.BlockSvg;
      let extraTopBlock: Blockly.BlockSvg;
      let extraNestedBlock: Blockly.BlockSvg;
      setup(function () {
        const printBlock_ = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(
            '<block type="text_print">' +
              '  <value name="TEXT">' +
              '    <block type="text_join">' +
              '      <mutation items="2"></mutation>' +
              '      <value name="ADD0">' +
              '        <block type="text">' +
              '        </block>' +
              '      </value>' +
              '    </block>' +
              '  </value>' +
              '</block>',
          ),
          workspace,
        );
        assert.instanceOf(printBlock_, Blockly.BlockSvg);
        printBlock = printBlock_;
        const textJoinBlock_ = printBlock.getInputTargetBlock('TEXT');
        assert.instanceOf(textJoinBlock_, Blockly.BlockSvg);
        textJoinBlock = textJoinBlock_;
        const textBlock_ = textJoinBlock.getInputTargetBlock('ADD0');
        assert.instanceOf(textBlock_, Blockly.BlockSvg);
        textBlock = textBlock_;
        const extraTopBlock_ = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(`
            <block type="text_print">
              <value name="TEXT">
                <block type="text">
                  <field name="TEXT">drag me</field>
                </block>
              </value>
            </block>`),
          workspace,
        );
        assert.instanceOf(extraTopBlock_, Blockly.BlockSvg);
        extraTopBlock = extraTopBlock_;
        const extraNestedBlock_ = extraTopBlock.getInputTargetBlock('TEXT');
        assert.instanceOf(extraNestedBlock_, Blockly.BlockSvg);
        extraNestedBlock = extraNestedBlock_;
      });

      function assertBlockIsOnlyChild(
        parent: Blockly.Block,
        child: Blockly.Block,
        inputName: string,
      ) {
        assert.equal(parent.getChildren(false).length, 1);
        assert.equal(parent.getInputTargetBlock(inputName), child);
        assert.equal(child.getParent(), parent);
      }
      function assertNonParentAndOrphan(
        nonParent: Blockly.Block,
        orphan: Blockly.BlockSvg,
      ) {
        assert.equal(nonParent.getChildren(false).length, 0);
        assert.isNull(nonParent.getInputTargetBlock('TEXT'));
        assert.isNull(orphan.getParent());
        const parent_ = orphan.getSvgRoot().parentElement;
        assert.exists(parent_);
        const parent: Element = parent_;
        const canvas: Element = orphan.workspace.getCanvas();
        assert.equal(parent, canvas);
      }
      function assertOriginalSetup() {
        assertBlockIsOnlyChild(printBlock, textJoinBlock, 'TEXT');
        assertBlockIsOnlyChild(textJoinBlock, textBlock, 'ADD0');
      }

      test('Setting to connected parent', function () {
        assert.doesNotThrow(
          textJoinBlock.setParent.bind(textJoinBlock, printBlock),
        );
        assertOriginalSetup();
      });
      test('Setting to new parent after connecting to it', function () {
        textJoinBlock.outputConnection?.disconnect();
        const inputConnection = printBlock.getInput('TEXT')?.connection ?? null;
        assert.isNotNull(inputConnection);
        textBlock.outputConnection?.connect(inputConnection);
        assert.doesNotThrow(textBlock.setParent.bind(textBlock, printBlock));
        assertBlockIsOnlyChild(printBlock, textBlock, 'TEXT');
      });
      test('Setting to new parent while connected to other block', function () {
        // Setting to grandparent with no available input connection.
        assert.throws(textBlock.setParent.bind(textBlock, printBlock));
        textJoinBlock.outputConnection?.disconnect();
        // Setting to block with available input connection.
        assert.throws(textBlock.setParent.bind(textBlock, printBlock));
        assertNonParentAndOrphan(printBlock, textJoinBlock);
        assertBlockIsOnlyChild(textJoinBlock, textBlock, 'ADD0');
      });
      test('Setting to same parent after disconnecting from it', function () {
        textJoinBlock.outputConnection?.disconnect();
        assert.throws(textJoinBlock.setParent.bind(textJoinBlock, printBlock));
        assertNonParentAndOrphan(printBlock, textJoinBlock);
      });
      test('Setting to new parent when orphan', function () {
        textBlock.outputConnection?.disconnect();
        // When new parent has no available input connection.
        assert.throws(textBlock.setParent.bind(textBlock, printBlock));
        textJoinBlock.outputConnection?.disconnect();
        // When new parent has available input connection.
        assert.throws(textBlock.setParent.bind(textBlock, printBlock));

        assertNonParentAndOrphan(printBlock, textJoinBlock);
        assertNonParentAndOrphan(printBlock, textBlock);
        assertNonParentAndOrphan(textJoinBlock, textBlock);
      });
      test('Setting parent to null after disconnecting', function () {
        textBlock.outputConnection?.disconnect();
        assert.doesNotThrow(textBlock.setParent.bind(textBlock, null));
        assertNonParentAndOrphan(textJoinBlock, textBlock);
      });
      test('Setting parent to null with dragging block', function () {
        extraTopBlock.setDragging(true);
        textBlock.outputConnection?.disconnect();
        assert.doesNotThrow(textBlock.setParent.bind(textBlock, null));
        assertNonParentAndOrphan(textJoinBlock, textBlock);
        assert.equal(textBlock.getSvgRoot().nextSibling, null);
      });
      test('Setting parent to null with non-top dragging block', function () {
        extraNestedBlock.setDragging(true);
        textBlock.outputConnection?.disconnect();
        assert.doesNotThrow(textBlock.setParent.bind(textBlock, null));
        assertNonParentAndOrphan(textJoinBlock, textBlock);
        assert.equal(textBlock.getSvgRoot().nextSibling, null);
      });
      test('Setting parent to null without disconnecting', function () {
        assert.throws(textBlock.setParent.bind(textBlock, null));
        assertOriginalSetup();
      });
    });
    suite('Remove Connections Programmatically', function () {
      test('Output', function () {
        const block = createRenderedBlock(workspace, 'row_block');

        block.setOutput(false);

        assert.equal(getOutputs().length, 0);
        assert.equal(getInputs().length, 1);
      });
      test('Value', function () {
        const block = createRenderedBlock(workspace, 'row_block');

        block.removeInput('INPUT');

        assert.equal(getOutputs().length, 1);
        assert.equal(getInputs().length, 0);
      });
      test('Previous', function () {
        const block = createRenderedBlock(workspace, 'stack_block');

        block.setPreviousStatement(false);

        assert.equal(getPrevious().length, 0);
        assert.equal(getNext().length, 1);
      });
      test('Next', function () {
        const block = createRenderedBlock(workspace, 'stack_block');

        block.setNextStatement(false);

        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 0);
      });
      test('Statement', function () {
        const block = createRenderedBlock(workspace, 'statement_block');

        block.removeInput('STATEMENT');

        assert.equal(getPrevious().length, 1);
        assert.equal(getNext().length, 1);
      });
    });
    suite('Add Connections Programmatically', function () {
      test('Output', async function () {
        const block = createRenderedBlock(workspace, 'empty_block');

        block.setOutput(true);
        clock.runAll();

        clock.runAll();
        assert.equal(getOutputs().length, 1);
      });
      test('Value', function () {
        const block = createRenderedBlock(workspace, 'empty_block');

        block.appendValueInput('INPUT');

        clock.runAll();
        assert.equal(getInputs().length, 1);
      });
      test('Previous', function () {
        const block = createRenderedBlock(workspace, 'empty_block');

        block.setPreviousStatement(true);
        clock.runAll();

        clock.runAll();
        assert.equal(getPrevious().length, 1);
      });
      test('Next', function () {
        const block = createRenderedBlock(workspace, 'empty_block');

        block.setNextStatement(true);
        clock.runAll();

        clock.runAll();
        assert.equal(getNext().length, 1);
      });
      test('Statement', function () {
        const block = createRenderedBlock(workspace, 'empty_block');

        block.appendStatementInput('STATEMENT');

        clock.runAll();
        assert.equal(getNext().length, 1);
      });
    });
  });

  suite('Comments', function () {
    let calls: Blockly.Events.Abstract[] = [];
    const eventLogger = (e: Blockly.Events.Abstract) => calls.push(e);

    suite('Set/Get Text', function () {
      function assertCommentEvent(
        calls: Blockly.Events.Abstract[],
        oldValue: string | null,
        newValue: string | null,
      ) {
        const event = calls[calls.length - 1];
        assert.instanceOf(event, Blockly.Events.BlockChange);
        assert.equal(event.type, Blockly.Events.BLOCK_CHANGE);
        assert.equal(
          event.element,
          'comment',
          'Expected the element to be a comment',
        );
        assert.equal(
          event.oldValue,
          oldValue,
          'Expected the old values to match',
        );
        assert.equal(
          event.newValue,
          newValue,
          'Expected the new values to match',
        );
      }
      function assertNoCommentEvent(calls: Blockly.Events.Abstract[]) {
        if (calls.length === 0) return;
        const event = calls[calls.length - 1];
        assert.notEqual(event.type, Blockly.Events.BLOCK_CHANGE);
      }

      suite('Headless', function () {
        let block: Blockly.Block;

        setup(function () {
          block = Blockly.Xml.domToBlock(
            Blockly.utils.xml.textToDom('<block type="empty_block"/>'),
            workspace,
          );
          clock.runAll();
          calls = [];
          workspace.addChangeListener(eventLogger);
        });
        teardown(function () {
          workspace.removeChangeListener(eventLogger);
        });
        test('Text', function () {
          block.setCommentText('test text');
          clock.runAll();
          assert.equal(block.getCommentText(), 'test text');
          assertCommentEvent(calls, null, 'test text');
        });
        test('Text Empty', function () {
          block.setCommentText('');
          clock.runAll();
          assert.equal(block.getCommentText(), '');
          assertCommentEvent(calls, null, '');
        });
        test('Text Null', function () {
          block.setCommentText(null);
          clock.runAll();
          assert.isNull(block.getCommentText());
          assertNoCommentEvent(calls);
        });
        test('Text -> Null', function () {
          block.setCommentText('first text');
          clock.runAll();
          block.setCommentText(null);
          clock.runAll();
          assert.isNull(block.getCommentText());
          assertCommentEvent(calls, 'first text', null);
        });
      });
      suite('Rendered', function () {
        let block: Blockly.BlockSvg;
        setup(function () {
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
          clock.runAll();
          calls = [];
          workspace.addChangeListener(eventLogger);
        });
        teardown(function (this: Mocha.Context) {
          workspace.removeChangeListener(eventLogger);
          workspaceTeardown.call(this, workspace);
        });
        test('Text', function () {
          block.setCommentText('test text');
          assert.equal(block.getCommentText(), 'test text');
          clock.runAll();
          assertCommentEvent(calls, null, 'test text');
        });
        test('Text Empty', function () {
          block.setCommentText('');
          assert.equal(block.getCommentText(), '');
          clock.runAll();
          assertCommentEvent(calls, null, '');
        });
        test('Text Null', function () {
          block.setCommentText(null);
          assert.isNull(block.getCommentText());
          clock.runAll();
          assertNoCommentEvent(calls);
        });
        test('Text -> Null', function () {
          block.setCommentText('first text');
          clock.runAll();
          block.setCommentText(null);
          assert.isNull(block.getCommentText());
          clock.runAll();
          assertCommentEvent(calls, 'first text', null);
        });
        test('Set While Visible - Editable', function () {
          block.setCommentText('test1');
          const icon = block.getIcon(Blockly.icons.CommentIcon.TYPE);
          icon?.setBubbleVisible(true);
          clock.runAll();
          block.setCommentText('test2');
          assert.equal(block.getCommentText(), 'test2');
          clock.runAll();
          assertCommentEvent(calls, 'test1', 'test2');
        });
        test('Set While Visible - NonEditable', function () {
          block.setCommentText('test1');
          // Restored up by call to sinon.restore() in sharedTestTeardown()
          sinon.stub(block, 'isEditable').returns(false);
          const icon = block.getIcon(Blockly.icons.CommentIcon.TYPE);
          icon?.setBubbleVisible(true);
          clock.runAll();
          block.setCommentText('test2');
          assert.equal(block.getCommentText(), 'test2');
          clock.runAll();
          assertCommentEvent(calls, 'test1', 'test2');
        });
      });
    });

    suite('Constructing registered comment classes', function () {
      class MockComment extends MockBubbleIcon {
        getType() {
          return Blockly.icons.IconType.COMMENT;
        }

        setText() {}

        getText() {
          return '';
        }

        setBubbleSize() {}

        getBubbleSize() {
          return new Blockly.utils.Size(0, 0);
        }

        setBubbleLocation() {}

        getBubbleLocation() {}

        saveState() {
          return {};
        }

        loadState() {}
      }
      let block: Blockly.BlockSvg;

      setup(function () {
        workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);

        const block_ = workspace.newBlock('stack_block');
        assert.instanceOf(block_, Blockly.BlockSvg);
        block = block_;
        block.initSvg();
        block.render();
      });

      teardown(function (this: Mocha.Context) {
        workspaceTeardown.call(this, workspace);

        if (
          Blockly.registry.hasItem(
            Blockly.registry.Type.ICON,
            Blockly.icons.IconType.COMMENT.toString(),
          )
        ) {
          Blockly.icons.registry.unregister(
            Blockly.icons.IconType.COMMENT.toString(),
          );
        }
        Blockly.icons.registry.register(
          Blockly.icons.IconType.COMMENT,
          Blockly.icons.CommentIcon,
        );
      });

      test('setCommentText constructs the registered comment icon', function () {
        Blockly.icons.registry.unregister(
          Blockly.icons.IconType.COMMENT.toString(),
        );
        Blockly.icons.registry.register(
          Blockly.icons.IconType.COMMENT,
          MockComment,
        );

        block.setCommentText('test text');

        assert.instanceOf(
          block.getIcon(Blockly.icons.IconType.COMMENT),
          MockComment,
        );
      });

      test('setCommentText throws if no icon is registered', function () {
        Blockly.icons.registry.unregister(
          Blockly.icons.IconType.COMMENT.toString(),
        );

        assert.throws(() => {
          block.setCommentText('test text');
        }, 'No comment icon class is registered, so a comment cannot be set');
      });

      test('setCommentText throws if the icon is not an ICommentIcon', function () {
        Blockly.icons.registry.unregister(
          Blockly.icons.IconType.COMMENT.toString(),
        );
        Blockly.icons.registry.register(
          Blockly.icons.IconType.COMMENT,
          MockIcon,
        );

        assert.throws(() => {
          block.setCommentText('test text');
        }, 'The class registered as a comment icon does not conform to the ICommentIcon interface');
      });
    });
  });

  suite('Getting/Setting Field (Values)', function () {
    let block: Blockly.BlockSvg;
    setup(function () {
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      const block_ = Blockly.Xml.domToBlock(
        Blockly.utils.xml.textToDom(
          '<block type="text"><field name = "TEXT">test</field></block>',
        ),
        workspace,
      );
      assert.instanceOf(block_, Blockly.BlockSvg);
      block = block_;
    });

    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, workspace);
    });

    test('Getting Field', function () {
      assert.instanceOf(block.getField('TEXT'), Blockly.FieldTextInput);
    });
    test('Getting Field without Name', function () {
      assert.throws(block.getField.bind(block, undefined as any), TypeError);
    });
    test('Getting Value of Field without Name', function () {
      assert.throws(
        block.getFieldValue.bind(block, undefined as any),
        TypeError,
      );
    });
    test('Getting Field with Wrong Type', function () {
      const testFunction = function () {
        return 'TEXT';
      };
      const inputs = [
        1,
        null,
        testFunction,
        {toString: testFunction},
        ['TEXT'],
      ];
      for (let i = 0; i < inputs.length; i++) {
        assert.throws(block.getField.bind(block, inputs[i] as any), TypeError);
      }
    });
    test('Getting Value of Field with Wrong Type', function () {
      const testFunction = function () {
        return 'TEXT';
      };
      const inputs = [
        1,
        null,
        testFunction,
        {toString: testFunction},
        ['TEXT'],
      ];
      for (let i = 0; i < inputs.length; i++) {
        assert.throws(
          block.getFieldValue.bind(block, inputs[i] as any),
          TypeError,
        );
      }
    });
    test('Getting/Setting Field Value', function () {
      assert.equal(block.getFieldValue('TEXT'), 'test');
      block.setFieldValue('abc', 'TEXT');
      assert.equal(block.getFieldValue('TEXT'), 'abc');
    });
    test('Setting Field without Name', function () {
      assert.throws(block.setFieldValue.bind(block, 'test', undefined as any));
    });
    test('Setting Field with Wrong Type', function () {
      const testFunction = function () {
        return 'TEXT';
      };
      const inputs = [
        1,
        null,
        testFunction,
        {toString: testFunction},
        ['TEXT'],
      ];
      for (let i = 0; i < inputs.length; i++) {
        assert.throws(
          block.setFieldValue.bind(block, 'test', inputs[i] as any),
          TypeError,
        );
      }
    });
  });

  suite('Icon management', function () {
    class MockIconA extends MockIcon {
      getType() {
        return new Blockly.icons.IconType('A');
      }

      getWeight() {
        return 1;
      }
    }

    class MockIconB extends MockIcon {
      getType() {
        return new Blockly.icons.IconType('B');
      }

      getWeight() {
        return 2;
      }
    }

    suite('Adding icons', function () {
      let block: Blockly.BlockSvg;
      let renderSpy: sinon.SinonSpy;
      setup(function () {
        workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);

        const block_ = workspace.newBlock('stack_block');
        assert.instanceOf(block_, Blockly.BlockSvg);
        block = block_;
        block.initSvg();
        block.render();
        renderSpy = sinon.spy(block, 'queueRender');
      });

      teardown(function (this: Mocha.Context) {
        renderSpy.restore();
        workspaceTeardown.call(this, workspace);
      });

      test('icons get added to the block', function () {
        block.addIcon(new MockIconA());
        const iconType = new Blockly.icons.IconType('A');
        assert.isTrue(block.hasIcon(iconType), 'Expected the icon to be added');
      });

      test('adding two icons of the same type throws', function () {
        block.addIcon(new MockIconA());
        assert.throws(
          () => {
            block.addIcon(new MockIconA());
          },
          Error,
          '',
          'Expected adding an icon of the same type to throw',
        );
      });

      test('adding an icon triggers a render', function () {
        renderSpy.resetHistory();
        block.addIcon(new MockIconA());
        assert.isTrue(
          renderSpy.calledOnce,
          'Expected adding an icon to trigger a render',
        );
      });
    });

    suite('Removing icons', function () {
      let block: Blockly.BlockSvg;
      let renderSpy: sinon.SinonSpy;
      setup(function () {
        workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);

        const block_ = workspace.newBlock('stack_block');
        assert.instanceOf(block_, Blockly.BlockSvg);
        block = block_;
        block.initSvg();
        block.render();
        renderSpy = sinon.spy(block, 'queueRender');
      });

      teardown(function (this: Mocha.Context) {
        renderSpy.restore();
        workspaceTeardown.call(this, workspace);
      });

      test('icons get removed from the block', function () {
        block.addIcon(new MockIconA());
        const iconType = new Blockly.icons.IconType('A');
        assert.isTrue(
          block.removeIcon(iconType),
          'Expected removeIcon to return true',
        );
        assert.isFalse(
          block.hasIcon(iconType),
          'Expected the icon to be removed',
        );
      });

      test('removing an icon that does not exist returns false', function () {
        assert.isFalse(
          block.removeIcon(new Blockly.icons.IconType('B')),
          'Expected removeIcon to return false',
        );
      });

      test('removing an icon triggers a render', function () {
        block.addIcon(new MockIconA());
        renderSpy.resetHistory();
        block.removeIcon(new Blockly.icons.IconType('A'));
        assert.isTrue(
          renderSpy.calledOnce,
          'Expected removing an icon to trigger a render',
        );
      });
    });

    suite('Getting icons', function () {
      let block: Blockly.Block;

      setup(function () {
        block = workspace.newBlock('stack_block');
      });

      test('all icons are returned from getIcons, in order of weight', function () {
        const iconA = new MockIconA();
        const iconB = new MockIconB();
        block.addIcon(iconB);
        block.addIcon(iconA);
        assert.sameOrderedMembers(
          block.getIcons(),
          [iconA, iconB],
          'Expected getIcon to return both icons in order of weight',
        );
      });

      test('if there are no icons, getIcons returns an empty array', function () {
        assert.isEmpty(
          block.getIcons(),
          'Expected getIcons to return an empty array ' +
            'for a block with no icons',
        );
      });

      test('if there are no icons, getIcons returns an empty array', function () {
        assert.isEmpty(
          block.getIcons(),
          'Expected getIcons to return an empty array ' +
            'for a block with no icons',
        );
      });

      test('specific icons are returned from getIcon', function () {
        const iconA = new MockIconA();
        const iconB = new MockIconB();
        block.addIcon(iconA);
        block.addIcon(iconB);
        assert.equal(
          block.getIcon('B'),
          iconB,
          'Expected getIcon to return the icon with the given type',
        );
      });

      test('if there is no matching icon, getIcon returns undefined', function () {
        block.addIcon(new MockIconA());
        assert.isUndefined(
          block.getIcon('B'),
          'Expected getIcon to return null if there is no ' +
            'icon with a matching type',
        );
      });
    });

    suite('Warning icons', function () {
      let block: Blockly.BlockSvg;
      setup(function () {
        workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);

        const block_ = workspace.newBlock('stack_block');
        assert.instanceOf(block_, Blockly.BlockSvg);
        block = block_;
        block.initSvg();
        block.render();
      });

      teardown(function (this: Mocha.Context) {
        workspaceTeardown.call(this, workspace);
      });

      test('Block with no warning text does not have warning icon', function () {
        const icon = block.getIcon(Blockly.icons.WarningIcon.TYPE);

        assert.isUndefined(
          icon,
          'Block with no warning should not have warning icon',
        );
      });

      test('Set warning text creates new icon if none existed', function () {
        const text = 'Warning Text';

        block.setWarningText(text);

        const icon = block.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.exists(icon);
        assert.equal(
          icon.getText(),
          text,
          'Expected warning icon text to be set',
        );
      });

      test('Set warning text adds text to existing icon if needed', function () {
        const text1 = 'Warning Text 1';
        const text2 = 'Warning Text 2';

        block.setWarningText(text1, '1');
        block.setWarningText(text2, '2');

        const icon = block.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.exists(icon);
        assert.equal(icon.getText(), `${text1}\n${text2}`);
      });

      test('Clearing all warning text deletes the warning icon', function () {
        const text = 'Warning Text';
        block.setWarningText(text);

        block.setWarningText(null);

        const icon = block.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.isUndefined(
          icon,
          'Expected warning icon to be undefined after deleting all warning text',
        );
      });

      test('Clearing specific warning does not delete the icon if other warnings present', function () {
        const text1 = 'Warning Text 1';
        const text2 = 'Warning Text 2';

        block.setWarningText(text1, '1');
        block.setWarningText(text2, '2');
        block.setWarningText(null, '1');

        const icon = block.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.exists(icon);
        assert.equal(
          icon.getText(),
          text2,
          'Expected first warning text to be deleted',
        );
      });

      test('Clearing specific warning removes icon if it was only warning present', function () {
        const text1 = 'Warning Text 1';
        const text2 = 'Warning Text 2';

        block.setWarningText(text1, '1');
        block.setWarningText(text2, '2');
        block.setWarningText(null, '1');
        block.setWarningText(null, '2');

        const icon = block.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.isUndefined(
          icon,
          'Expected warning icon to be deleted after all warning text is cleared',
        );
      });

      test('disposing the block while the bubble is opening does not open it', async function () {
        block.setWarningText('Warning');
        const icon = block.getIcon(Blockly.icons.WarningIcon.TYPE);
        const opening = icon?.setBubbleVisible(true);
        block.dispose();
        // Run the frame that setBubbleVisible waits for.
        clock.runAll();
        await opening;

        assert.isFalse(icon?.bubbleIsVisible());
      });

      suite('ARIA', function () {
        let icon: Blockly.icons.WarningIcon;
        let bubble: Blockly.bubbles.Bubble;
        setup(async function () {
          block.setWarningText('Something went wrong');
          block.initSvg();
          block.render();
          const icon_ = block.getIcon(Blockly.icons.WarningIcon.TYPE);
          assert.instanceOf(icon_, Blockly.icons.WarningIcon);
          icon = icon_;
          await icon.setBubbleVisible(true);

          const bubble_ = icon.getBubble();
          assert.instanceOf(bubble_, Blockly.bubbles.TextBubble);
          bubble = bubble_;
        });
        function getFocusableAriaLabel(iFocusable: Blockly.IFocusableNode) {
          return iFocusable.getFocusableElement().getAttribute('aria-label');
        }
        test('Bubble has ARIA label', async function () {
          assert.isTrue(
            bubble.getFocusableElement().hasAttribute('aria-label'),
          );
        });
        test('Bubble has working ARIA label provider', function () {
          const label = getFocusableAriaLabel(bubble);
          assert.include(label, 'Warning');
          assert.include(label, 'Something went wrong');
        });
        test('Bubble has ARIA role of group', async function () {
          assert.equal(
            bubble.getFocusableElement().getAttribute('role'),
            'group',
          );
        });
        test('Bubble uses function provider ARIA label when provided', function () {
          bubble.setAriaLabelProvider(() => 'Custom warning label');
          const label = getFocusableAriaLabel(bubble);
          assert.equal(label, 'Custom warning label');
        });
        test('Bubble uses string provider ARIA label when provided', function () {
          bubble.setAriaLabelProvider('Custom warning label');
          const label = getFocusableAriaLabel(bubble);
          assert.equal(label, 'Custom warning label');
        });
        test('Mutator icon label changes when bubble is opened', async function () {
          const openLabel = getFocusableAriaLabel(icon);
          assert.equal(openLabel, 'Close Warning');
          await icon.setBubbleVisible(false);

          const closedLabel = getFocusableAriaLabel(icon);
          assert.equal(closedLabel, 'Open Warning');
        });
        test('Bubble uses default ARIA label when no provider is set', function () {
          bubble.setAriaLabelProvider(null);
          const label = getFocusableAriaLabel(bubble);
          assert.equal(label, 'Bubble');
        });
      });
    });

    suite('Warning icons and collapsing', function () {
      let parentBlock: Blockly.BlockSvg;
      let childBlock: Blockly.BlockSvg;
      let workspace: Blockly.WorkspaceSvg;
      setup(function () {
        workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
        const parentBlock_ = Blockly.serialization.blocks.append(
          {
            'type': 'statement_block',
            'inputs': {
              'STATEMENT': {
                'block': {
                  'type': 'statement_block',
                },
              },
            },
          },
          workspace,
        );
        assert.instanceOf(parentBlock_, Blockly.BlockSvg);
        parentBlock = parentBlock_;
        parentBlock.initSvg();
        parentBlock.render();

        const childBlock_ = parentBlock.getInputTargetBlock('STATEMENT');
        assert.instanceOf(childBlock_, Blockly.BlockSvg);
        childBlock = childBlock_;
        childBlock.initSvg();
        childBlock.render();
      });

      teardown(function (this: Mocha.Context) {
        workspaceTeardown.call(this, workspace);
      });

      test('Adding a warning to a child block does not affect the parent', function () {
        const text = 'Warning Text';
        childBlock.setWarningText(text);
        const icon = parentBlock.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.isUndefined(
          icon,
          "Setting a child block's warning should not add a warning to the parent",
        );
      });

      test('Warnings are added and removed when collapsing a stack with warnings', function () {
        const text = 'Warning Text';

        childBlock.setWarningText(text);

        parentBlock.setCollapsed(true);
        let icon = parentBlock.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.exists(icon?.getText(), 'Expected warning icon text to be set');

        parentBlock.setCollapsed(false);
        icon = parentBlock.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.isUndefined(
          icon,
          'Warning should be removed from parent after expanding',
        );
      });

      test('Collapsing a block should not inherit warnings from following siblings', function () {
        const nextBlock = createRenderedBlock(workspace, 'statement_block');
        assert.exists(nextBlock.previousConnection);
        childBlock.nextConnection?.connect(nextBlock.previousConnection);
        nextBlock.setWarningText('Warning Text');

        childBlock.setCollapsed(true);

        const icon = childBlock.getIcon(Blockly.icons.WarningIcon.TYPE);
        assert.isUndefined(
          icon,
          'Collapsed block should not show warnings from following siblings',
        );
      });
    });

    suite('Bubbles and collapsing', function () {
      setup(function () {
        workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      });

      teardown(function (this: Mocha.Context) {
        workspaceTeardown.call(this, workspace);
      });

      test("Collapsing the block closes its contained children's bubbles", function () {
        const parentBlock = Blockly.serialization.blocks.append(
          {
            'type': 'statement_block',
            'inputs': {
              'STATEMENT': {
                'block': {
                  'type': 'statement_block',
                },
              },
            },
          },
          workspace,
        );
        const childBlock = parentBlock.getInputTargetBlock('STATEMENT');
        const icon = new MockBubbleIcon();
        childBlock?.addIcon(icon);
        icon.setBubbleVisible(true);

        parentBlock.setCollapsed(true);

        assert.isFalse(
          icon.bubbleIsVisible(),
          "Expected collapsing the parent block to hide the child block's " +
            "icon's bubble",
        );
      });

      test("Collapsing a block does not close its following childrens' bubbles", function () {
        const parentBlock = Blockly.serialization.blocks.append(
          {
            'type': 'statement_block',
            'next': {
              'block': {
                'type': 'statement_block',
              },
            },
          },
          workspace,
        );
        const nextBlock = parentBlock.getNextBlock();
        const icon = new MockBubbleIcon();
        nextBlock?.addIcon(icon);
        icon.setBubbleVisible(true);

        parentBlock.setCollapsed(true);

        assert.isTrue(
          icon.bubbleIsVisible(),
          'Expected collapsing the parent block to not hide the next ' +
            "block's bubble",
        );
      });
    });
  });

  suite('Collapsing and Expanding', function () {
    function assertCollapsed(block: Blockly.Block, opt_string?: string) {
      assert.isTrue(block.isCollapsed());
      for (let i = 0, input; (input = block.inputList[i]); i++) {
        if (input.name == Blockly.Block.COLLAPSED_INPUT_NAME) {
          continue;
        }
        assert.isFalse(input.isVisible());
        for (let j = 0, field; (field = input.fieldRow[j]); j++) {
          assert.isFalse(field.isVisible());
        }
      }
      const icons = block.getIcons();
      for (let i = 0, icon; (icon = icons[i]); i++) {
        assert.isFalse(Blockly.hasBubble(icon) && icon.bubbleIsVisible());
      }

      const input = block.getInput(Blockly.Block.COLLAPSED_INPUT_NAME);
      assert.isNotNull(input);
      assert.isTrue(input.isVisible());
      const field = block.getField(Blockly.Block.COLLAPSED_FIELD_NAME);
      assert.isNotNull(field);
      assert.isTrue(field.isVisible());

      if (opt_string) {
        assert.equal(field.getText(), opt_string);
      }
    }
    function assertNotCollapsed(block: Blockly.Block) {
      assert.isFalse(block.isCollapsed());
      for (let i = 0, input; (input = block.inputList[i]); i++) {
        assert.isTrue(input.isVisible());
        for (let j = 0, field; (field = input.fieldRow[j]); j++) {
          assert.isTrue(field.isVisible());
        }
      }

      const input = block.getInput(Blockly.Block.COLLAPSED_INPUT_NAME);
      assert.isNull(input);
      const field = block.getField(Blockly.Block.COLLAPSED_FIELD_NAME);
      assert.isNull(field);
    }
    function isBlockHidden(block: Blockly.BlockSvg) {
      let node: Node | null = block.getSvgRoot();
      do {
        const visible =
          (node instanceof HTMLElement || node instanceof SVGElement) &&
          node.style.display != 'none';
        if (!visible) {
          return true;
        }
        node = node?.parentNode ?? null;
      } while (node != document);
      return false;
    }

    let workspace: Blockly.WorkspaceSvg;
    setup(function () {
      Blockly.Events.disable();
      // We need a visible workspace.
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      Blockly.defineBlocksWithJsonArray([
        {
          'type': 'variable_block',
          'message0': '%1',
          'args0': [
            {
              'type': 'field_variable',
              'name': 'NAME',
              'variable': 'x',
            },
          ],
        },
      ]);
    });
    teardown(function (this: Mocha.Context) {
      Blockly.Events.enable();
      workspaceTeardown.call(this, workspace);
    });
    suite('Connecting and Disconnecting', function () {
      test('Connect Block to Next', function () {
        const blockA = createRenderedBlock(workspace, 'stack_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');

        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.exists(blockB.previousConnection);
        blockA.nextConnection?.connect(blockB.previousConnection);
        assertNotCollapsed(blockB);
      });
      test('Connect Block to Value Input', function () {
        const blockA = createRenderedBlock(workspace, 'row_block');
        const blockB = createRenderedBlock(workspace, 'row_block');

        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.exists(blockB.outputConnection);
        blockA.getInput('INPUT')?.connection?.connect(blockB.outputConnection);
        assert.isTrue(isBlockHidden(blockB));
        blockA.setCollapsed(false);
        assertNotCollapsed(blockA);
        assert.isFalse(isBlockHidden(blockB));
      });
      test('Connect Block to Statement Input', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');

        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.exists(blockB.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);
        assert.isTrue(isBlockHidden(blockB));
        blockA.setCollapsed(false);
        assertNotCollapsed(blockA);
        assert.isFalse(isBlockHidden(blockB));
      });
      test('Connect Block to Child of Collapsed - Input', function () {
        const blockA = createRenderedBlock(workspace, 'row_block');
        const blockB = createRenderedBlock(workspace, 'row_block');
        const blockC = createRenderedBlock(workspace, 'row_block');

        assert.exists(blockB.outputConnection);
        assert.exists(blockC.outputConnection);
        blockA.getInput('INPUT')?.connection?.connect(blockB.outputConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        blockB.getInput('INPUT')?.connection?.connect(blockC.outputConnection);
        assert.isTrue(isBlockHidden(blockC));

        blockA.setCollapsed(false);
        assertNotCollapsed(blockA);
        assert.isFalse(isBlockHidden(blockB));
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Connect Block to Child of Collapsed - Next', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');
        const blockC = createRenderedBlock(workspace, 'stack_block');

        assert.exists(blockB.previousConnection);
        assert.exists(blockC.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        blockB.nextConnection?.connect(blockC.previousConnection);
        assert.isTrue(isBlockHidden(blockC));

        blockA.setCollapsed(false);
        assertNotCollapsed(blockA);
        assert.isFalse(isBlockHidden(blockB));
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Connect Block to Value Input Already Taken', function () {
        const blockA = createRenderedBlock(workspace, 'row_block');
        const blockB = createRenderedBlock(workspace, 'row_block');
        const blockC = createRenderedBlock(workspace, 'row_block');

        assert.exists(blockB.outputConnection);
        assert.exists(blockC.outputConnection);
        blockA.getInput('INPUT')?.connection?.connect(blockB.outputConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        blockA.getInput('INPUT')?.connection?.connect(blockC.outputConnection);
        assert.isTrue(isBlockHidden(blockC));
        // Still hidden after C is inserted between.
        assert.isTrue(isBlockHidden(blockB));

        blockA.setCollapsed(false);
        assertNotCollapsed(blockA);
        assert.isFalse(isBlockHidden(blockB));
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Connect Block to Statement Input Already Taken', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');
        const blockC = createRenderedBlock(workspace, 'stack_block');

        assert.exists(blockB.previousConnection);
        assert.exists(blockC.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockC.previousConnection);
        assert.isTrue(isBlockHidden(blockC));
        // Still hidden after C is inserted between.
        assert.isTrue(isBlockHidden(blockB));

        blockA.setCollapsed(false);
        assertNotCollapsed(blockA);
        assert.isFalse(isBlockHidden(blockB));
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Connect Block with Child - Input', function () {
        const blockA = createRenderedBlock(workspace, 'row_block');
        const blockB = createRenderedBlock(workspace, 'row_block');
        const blockC = createRenderedBlock(workspace, 'row_block');

        assert.exists(blockB.outputConnection);
        assert.exists(blockC.outputConnection);
        blockB.getInput('INPUT')?.connection?.connect(blockC.outputConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA.getInput('INPUT')?.connection?.connect(blockB.outputConnection);
        assert.isTrue(isBlockHidden(blockC));
        assert.isTrue(isBlockHidden(blockB));

        blockA.setCollapsed(false);
        assertNotCollapsed(blockA);
        assert.isFalse(isBlockHidden(blockB));
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Connect Block with Child - Statement', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');
        const blockC = createRenderedBlock(workspace, 'stack_block');

        assert.exists(blockB.previousConnection);
        assert.exists(blockC.previousConnection);
        blockB.nextConnection?.connect(blockC.previousConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);
        assert.isTrue(isBlockHidden(blockC));
        assert.isTrue(isBlockHidden(blockB));

        blockA.setCollapsed(false);
        assertNotCollapsed(blockA);
        assert.isFalse(isBlockHidden(blockB));
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Disconnect Block from Value Input', function () {
        const blockA = createRenderedBlock(workspace, 'row_block');
        const blockB = createRenderedBlock(workspace, 'row_block');

        assert.exists(blockB.outputConnection);
        blockA.getInput('INPUT')?.connection?.connect(blockB.outputConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        blockB.outputConnection?.disconnect();
        assert.isFalse(isBlockHidden(blockB));
      });
      test('Disconnect Block from Statement Input', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');

        assert.exists(blockB.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        blockB.previousConnection?.disconnect();
        assert.isFalse(isBlockHidden(blockB));
      });
      test('Disconnect Block from Child of Collapsed - Input', function () {
        const blockA = createRenderedBlock(workspace, 'row_block');
        const blockB = createRenderedBlock(workspace, 'row_block');
        const blockC = createRenderedBlock(workspace, 'row_block');

        assert.exists(blockB.outputConnection);
        assert.exists(blockC.outputConnection);
        blockA.getInput('INPUT')?.connection?.connect(blockB.outputConnection);
        blockB.getInput('INPUT')?.connection?.connect(blockC.outputConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        assert.isTrue(isBlockHidden(blockC));

        blockC.outputConnection?.disconnect();
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Disconnect Block from Child of Collapsed - Next', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');
        const blockC = createRenderedBlock(workspace, 'stack_block');

        assert.exists(blockB.previousConnection);
        assert.exists(blockC.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);
        blockB.nextConnection?.connect(blockC.previousConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        assert.isTrue(isBlockHidden(blockC));

        blockC.previousConnection?.disconnect();
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Disconnect Block with Child - Input', function () {
        const blockA = createRenderedBlock(workspace, 'row_block');
        const blockB = createRenderedBlock(workspace, 'row_block');
        const blockC = createRenderedBlock(workspace, 'row_block');

        assert.exists(blockB.outputConnection);
        assert.exists(blockC.outputConnection);
        blockB.getInput('INPUT')?.connection?.connect(blockC.outputConnection);
        blockA.getInput('INPUT')?.connection?.connect(blockB.outputConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockB));
        assert.isTrue(isBlockHidden(blockC));

        blockB.outputConnection?.disconnect();
        assert.isFalse(isBlockHidden(blockB));
        assert.isFalse(isBlockHidden(blockC));
      });
      test('Disconnect Block with Child - Statement', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');
        const blockC = createRenderedBlock(workspace, 'stack_block');

        assert.exists(blockC.previousConnection);
        blockB.nextConnection?.connect(blockC.previousConnection);
        assert.exists(blockB.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        assert.isTrue(isBlockHidden(blockC));
        assert.isTrue(isBlockHidden(blockB));

        blockB.previousConnection?.disconnect();
        assert.isFalse(isBlockHidden(blockB));
        assert.isFalse(isBlockHidden(blockC));
      });
    });
    suite('Adding and Removing Block Parts', function () {
      test('Add Previous Connection', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA.setPreviousStatement(true);
        assertCollapsed(blockA);
        assert.isNotNull(blockA.previousConnection);
      });
      test('Add Next Connection', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA.setNextStatement(true);
        assertCollapsed(blockA);
        assert.isNotNull(blockA.nextConnection);
      });
      test('Add Input', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        blockA.setCollapsed(true);

        blockA.appendDummyInput('NAME');

        clock.runAll();
        assertCollapsed(blockA);
        assert.isNotNull(blockA.getInput('NAME'));
      });
      test('Add Field', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        const input = blockA.appendDummyInput('NAME');
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        input.appendField(new Blockly.FieldLabel('test'), 'FIELD');
        assertCollapsed(blockA);
        const field = blockA.getField('FIELD');
        assert.isNotNull(field);
        assert.equal(field.getText(), 'test');
      });
      test('Add Icon', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA.setCommentText('test');
        assertCollapsed(blockA);
      });
      test('Remove Previous Connection', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        blockA.setPreviousStatement(true);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA.setPreviousStatement(false);
        assertCollapsed(blockA);
        assert.isNull(blockA.previousConnection);
      });
      test('Remove Next Connection', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        blockA.setNextStatement(true);
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA.setNextStatement(false);
        assertCollapsed(blockA);
        assert.isNull(blockA.nextConnection);
      });
      test('Remove Input', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        blockA.appendDummyInput('NAME');
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA.removeInput('NAME');
        assertCollapsed(blockA);
        assert.isNull(blockA.getInput('NAME'));
      });
      test('Remove Field', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        const input = blockA.appendDummyInput('NAME');
        input.appendField(new Blockly.FieldLabel('test'), 'FIELD');
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        input.removeField('FIELD');
        assertCollapsed(blockA);
        const field = blockA.getField('FIELD');
        assert.isNull(field);
      });
      test('Remove Icon', function () {
        const blockA = createRenderedBlock(workspace, 'empty_block');
        blockA.setCommentText('test');
        blockA.setCollapsed(true);
        assertCollapsed(blockA);
        blockA.setCommentText(null);
        assertCollapsed(blockA);
      });
    });

    suite('Renaming Vars', function () {
      test('Simple Rename', function () {
        const blockA = createRenderedBlock(workspace, 'variable_block');

        blockA.setCollapsed(true);
        const variable = workspace.getVariableMap().getVariable('x', '');
        assert.isNotNull(variable);
        workspace.getVariableMap().renameVariable(variable, 'y');

        clock.runAll();
        assertCollapsed(blockA, 'y');
      });
      test('Coalesce, Different Case', function () {
        const blockA = createRenderedBlock(workspace, 'variable_block');

        blockA.setCollapsed(true);
        const variable = workspace.getVariableMap().createVariable('y');
        workspace.getVariableMap().renameVariable(variable, 'X');

        clock.runAll();
        assertCollapsed(blockA, 'X');
      });
    });
    suite('Disabled Blocks', function () {
      test('Children of Collapsed Blocks Should Enable Properly', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');
        assert.exists(blockB.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);
        // Disable the block and collapse it.
        blockA.setDisabledReason(true, 'test reason');
        blockA.setCollapsed(true);

        // Enable the block before expanding it.
        blockA.setDisabledReason(false, 'test reason');
        blockA.setCollapsed(false);

        // The child blocks should be enabled.
        assert.isTrue(blockB.isEnabled());
        assert.isFalse(
          blockB.getSvgRoot().classList.contains('blocklyDisabled'),
        );
      });
      test('Disabled Children of Collapsed Blocks Should Stay Disabled', function () {
        const blockA = createRenderedBlock(workspace, 'statement_block');
        const blockB = createRenderedBlock(workspace, 'stack_block');
        assert.exists(blockB.previousConnection);
        blockA
          .getInput('STATEMENT')
          ?.connection?.connect(blockB.previousConnection);

        // Disable the child block.
        blockB.setDisabledReason(true, 'test reason');

        // Collapse and disable the parent block.
        blockA.setCollapsed(false);
        blockA.setDisabledReason(true, 'test reason');

        // Enable the parent block.
        blockA.setDisabledReason(false, 'test reason');
        blockA.setCollapsed(true);

        // Child blocks should stay disabled if they have been set.
        assert.isFalse(blockB.isEnabled());
      });
      test('Disabled blocks from JSON should have proper disabled status', function () {
        // Nested c-shaped blocks, inner block is disabled
        const blockJson = {
          'type': 'controls_if',
          'inputs': {
            'DO0': {
              'block': {
                'type': 'controls_if',
                'enabled': false,
              },
            },
          },
        };
        Blockly.serialization.blocks.append(blockJson, workspace);
        const innerBlock = workspace
          .getTopBlocks(false)[0]
          .getChildren(false)[0];
        assert.isFalse(
          innerBlock.isEnabled(),
          'block should be marked disabled because enabled json property was set to false',
        );
      });
      test('Disabled blocks from XML should have proper disabled status', function () {
        // Nested c-shaped blocks, inner block is disabled
        const blockXml = `<xml xmlns="https://developers.google.com/blockly/xml">
        <block type="controls_if" x="63" y="87">
          <statement name="DO0">
            <block type="controls_if" disabled="true"></block>
          </statement>
        </block>
      </xml>`;
        Blockly.Xml.domToWorkspace(
          Blockly.utils.xml.textToDom(blockXml),
          workspace,
        );
        const innerBlock = workspace
          .getTopBlocks(false)[0]
          .getChildren(false)[0];
        assert.isFalse(
          innerBlock.isEnabled(),
          'block should be marked disabled because enabled xml property was set to false',
        );
      });
      suite('Disabling blocks with children and neighbors', function () {
        let parent: Blockly.BlockSvg;
        let child1: Blockly.BlockSvg;
        let child2: Blockly.BlockSvg;
        let child3: Blockly.BlockSvg;
        let child4: Blockly.BlockSvg;
        setup(function () {
          // c-shape block with a stack of 4 blocks in the input
          const blockJson = {
            'type': 'controls_if',
            'id': 'parent',
            'inputs': {
              'DO0': {
                'block': {
                  'type': 'controls_repeat_ext',
                  'id': 'child1',
                  'next': {
                    'block': {
                      'type': 'controls_for',
                      'id': 'child2',
                      'enabled': false,
                      'next': {
                        'block': {
                          'type': 'controls_whileUntil',
                          'id': 'child3',
                          'next': {
                            'block': {
                              'type': 'controls_forEach',
                              'id': 'child4',
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          };
          Blockly.serialization.blocks.append(blockJson, workspace);
          parent = workspace.getBlockById('parent') as Blockly.BlockSvg;
          child1 = workspace.getBlockById('child1') as Blockly.BlockSvg;
          child2 = workspace.getBlockById('child2') as Blockly.BlockSvg;
          child3 = workspace.getBlockById('child3') as Blockly.BlockSvg;
          child4 = workspace.getBlockById('child4') as Blockly.BlockSvg;
        });
        test('Disabling parent block disables all descendants', async function () {
          parent.setDisabledReason(true, 'test reason');
          await Blockly.renderManagement.finishQueuedRenders();
          for (const child of parent.getChildren(false)) {
            assert.isTrue(
              child.getInheritedDisabled(),
              `block ${child.id} should be inherited disabled`,
            );
          }
        });
        test('Child blocks regain original status after parent is re-enabled', async function () {
          parent.setDisabledReason(true, 'test reason');
          await Blockly.renderManagement.finishQueuedRenders();
          parent.setDisabledReason(false, 'test reason');
          await Blockly.renderManagement.finishQueuedRenders();

          // child2 is disabled, rest should be enabled
          assert.isTrue(child1.isEnabled(), 'child1 should be enabled');
          assert.isFalse(
            child1.getInheritedDisabled(),
            'child1 should not be inherited disabled',
          );

          assert.isFalse(child2.isEnabled(), 'child2 should be disabled');
          assert.isFalse(
            child2.getInheritedDisabled(),
            'child2 should be not be inherited disabled',
          );

          assert.isTrue(child3.isEnabled(), 'child3 should be enabled');
          assert.isFalse(
            child3.getInheritedDisabled(),
            'child3 should not be inherited disabled',
          );

          assert.isTrue(child4.isEnabled(), 'child34 should be enabled');
          assert.isFalse(
            child4.getInheritedDisabled(),
            'child4 should not be inherited disabled',
          );
        });
      });
    });
  });

  suite('Style', function () {
    let block: Blockly.Block;
    suite('Headless', function () {
      setup(function () {
        block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom('<block type="empty_block"/>'),
          workspace,
        );
      });
      test('Set colour', function () {
        block.setColour('20');
        assert.equal(block.getColour(), '#a5745b');
        assert.equal(block.getHue(), 20);
      });
      test('Set style', function () {
        block.setStyle('styleOne');
        assert.equal(block.getStyleName(), 'styleOne');
        assert.isNull(block.getHue());
        // Calling setStyle does not update the colour on a headless block.
        assert.equal(block.getColour(), '#000000');
      });
    });
    suite('Rendered', function () {
      let workspace: Blockly.WorkspaceSvg;
      setup(function () {
        workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
        block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom('<block type="empty_block"/>'),
          workspace,
        );
        workspace.setTheme(
          new Blockly.Theme('test', {
            'styleOne': {
              'colourPrimary': '#000000',
              'colourSecondary': '#999999',
              'colourTertiary': '#4d4d4d',
              'hat': '',
            },
          }),
        );
      });
      teardown(function (this: Mocha.Context) {
        workspaceTeardown.call(this, workspace);
        // Clear all registered themes.
        const themes = Blockly.registry.getAllItems(
          Blockly.registry.Type.THEME,
        );
        if (themes) {
          for (const theme of Object.keys(themes)) {
            Blockly.registry.unregister(Blockly.registry.Type.THEME, theme);
          }
        }
      });
      test('Set colour hue', function () {
        block.setColour('20');
        assert.equal(block.getStyleName(), 'auto_#a5745b');
        assert.equal(block.getColour(), '#a5745b');
        assert.equal(block.getHue(), 20);
      });
      test('Set colour hex', function () {
        block.setColour('#000000');
        assert.equal(block.getStyleName(), 'auto_#000000');
        assert.equal(block.getColour(), '#000000');
        assert.isNull(block.getHue());
      });
      test('Set style', function () {
        block.setStyle('styleOne');
        assert.equal(block.getStyleName(), 'styleOne');
        assert.equal(block.getColour(), '#000000');
      });
    });
  });

  suite('toString', function () {
    const toStringTests = [
      {
        name: 'statement block',
        xml:
          '<block type="controls_repeat_ext">' +
          '<value name="TIMES">' +
          '<shadow type="math_number">' +
          '<field name="NUM">10</field>' +
          '</shadow>' +
          '</value>' +
          '</block>',
        toString: 'repeat 10 times do ?',
      },
      {
        name: 'nested statement blocks',
        xml:
          '<block type="controls_repeat_ext">' +
          '<value name="TIMES">' +
          '<shadow type="math_number">' +
          '<field name="NUM">10</field>' +
          '</shadow>' +
          '</value>' +
          '<statement name="DO">' +
          '<block type="controls_if"></block>' +
          '</statement>' +
          '</block>',
        toString: 'repeat 10 times do if ? do ?',
      },
      {
        name: 'nested Boolean output blocks',
        xml:
          '<block type="controls_if">' +
          '<value name="IF0">' +
          '<block type="logic_compare">' +
          '<field name="OP">EQ</field>' +
          '<value name="A">' +
          '<block type="logic_operation">' +
          '<field name="OP">AND</field>' +
          '</block>' +
          '</value>' +
          '</block>' +
          '</value>' +
          '</block>',
        toString: 'if ((? and ?) = ?) do ?',
      },
      {
        name: 'output block',
        xml:
          '<block type="math_single">' +
          '<field name="OP">ROOT</field>' +
          '<value name="NUM">' +
          '<shadow type="math_number">' +
          '<field name="NUM">9</field>' +
          '</shadow>' +
          '</value>' +
          '</block>',
        toString: 'square root 9',
      },
      {
        name: 'nested Number output blocks',
        xml:
          '<block type="math_arithmetic">' +
          '<field name="OP">ADD</field>' +
          '<value name="A">' +
          '<shadow type="math_number">' +
          '<field name="NUM">1</field>' +
          '</shadow>' +
          '<block type="math_arithmetic">' +
          '<field name="OP">MULTIPLY</field>' +
          '<value name="A">' +
          '<shadow type="math_number">' +
          '<field name="NUM">10</field>' +
          '</shadow>' +
          '</value>' +
          '<value name="B">' +
          '<shadow type="math_number">' +
          '<field name="NUM">5</field>' +
          '</shadow>' +
          '</value>' +
          '</block>' +
          '</value>' +
          '<value name="B">' +
          '<shadow type="math_number">' +
          '<field name="NUM">3</field>' +
          '</shadow>' +
          '</value>' +
          '</block>',
        toString: '(10 × 5) + 3',
      },
      {
        name: 'nested String output blocks',
        xml:
          '<block type="text_join">' +
          '<mutation items="2"></mutation>' +
          '<value name="ADD0">' +
          '<block type="text">' +
          '<field name="TEXT">Hello</field>' +
          '</block>' +
          '</value>' +
          '<value name="ADD1">' +
          '<block type="text">' +
          '<field name="TEXT">World</field>' +
          '</block>' +
          '</value>' +
          '</block>',
        toString: 'create text with “ Hello ” “ World ”',
      },
      {
        name: 'parentheses in string literal',
        xml:
          '<block type="text">' +
          '<field name="TEXT">foo ( bar ) baz</field>' +
          '</block>',
        toString: '“ foo ( bar ) baz ”',
      },
    ];
    // Create mocha test cases for each toString test.
    toStringTests.forEach(function (t) {
      test(t.name, function () {
        const block = Blockly.Xml.domToBlock(
          Blockly.utils.xml.textToDom(t.xml),
          workspace,
        );
        assert.equal(block.toString(), t.toString);
      });
    });
  });

  suite('Initialization', function () {
    setup(function () {
      Blockly.defineBlocksWithJsonArray([
        {
          'type': 'init_test_block',
          'message0': '',
        },
      ]);
    });
    test('recordUndo is reset even if init throws', function () {
      // The test could pass if init is never called,
      // so we assert init was called to be safe.
      let initCalled = false;
      let recordUndoDuringInit;
      Blockly.Blocks['init_test_block'].init = function () {
        initCalled = true;
        recordUndoDuringInit = Blockly.Events.getRecordUndo();
        throw new Error();
      };
      assert.throws(function () {
        workspace.newBlock('init_test_block');
      });
      assert.isFalse(
        recordUndoDuringInit,
        'recordUndo should be false during block init function',
      );
      assert.isTrue(
        Blockly.Events.getRecordUndo(),
        'recordUndo should be reset to true after init',
      );
      assert.isTrue(initCalled, 'expected init function to be called');
    });
  });

  suite('EndOfRow', function () {
    setup(function () {
      Blockly.defineBlocksWithJsonArray([
        {
          'type': 'end_row_test_block',
          'message0': 'Row1\nRow2',
          'inputsInline': true,
        },
      ]);
    });
    test('Newline is converted to an end-row input', function () {
      const block = workspace.newBlock('end_row_test_block');
      assert.equal(block.inputList[0].fieldRow[0].getValue(), 'Row1');
      assert.isTrue(
        block.inputList[0] instanceof Blockly.inputs.EndRowInput,
        'newline should be converted to an end-row input',
      );
      assert.equal(block.inputList[1].fieldRow[0].getValue(), 'Row2');
    });
  });

  suite('Dragging', function () {
    let workspace: Blockly.WorkspaceSvg;
    let blocks: RenderedTestBlocks;
    setup(function () {
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      blocks = createTestBlocks(workspace, false);
      for (const block of Object.values(blocks)) {
        block.initSvg();
        block.render();
      }
    });

    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, workspace);
    });

    test('Bubbles are moved to drag layer along with their blocks', async function () {
      blocks.A.setCommentText('a');
      blocks.B.setCommentText('b');
      blocks.C.setCommentText('c');
      const v1 = blocks.A.getIcon(
        Blockly.icons.IconType.COMMENT,
      )?.setBubbleVisible(true);
      const v2 = blocks.B.getIcon(
        Blockly.icons.IconType.COMMENT,
      )?.setBubbleVisible(true);
      const v3 = blocks.C.getIcon(
        Blockly.icons.IconType.COMMENT,
      )?.setBubbleVisible(true);

      clock.tick(1000);
      await Promise.all([v1, v2, v3]);

      blocks.B.startDrag();

      // Block A stays put and should have its comment stay on the bubble layer.
      assert.equal(
        blocks.A.getIcon(Blockly.icons.IconType.COMMENT)
          ?.getBubble()
          ?.getSvgRoot().parentElement,
        blocks.A.workspace.getLayerManager()?.getBubbleLayer() as Element,
      );

      // Block B moves to the drag layer and its comment should follow.
      assert.equal(
        blocks.B.getIcon(Blockly.icons.IconType.COMMENT)
          ?.getBubble()
          ?.getSvgRoot().parentElement,
        blocks.B.workspace.getLayerManager()?.getDragLayer() as Element,
      );
    });
  });

  suite('Disposal focus management', function () {
    let workspace: Blockly.WorkspaceSvg;
    setup(function () {
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      const firstBlock = workspace.newBlock('stack_block');
      firstBlock.moveBy(-500, -500);
    });

    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, workspace);
    });

    test('Deleting the sole block on the workspace focuses the workspace', function () {
      const block = workspace.getTopBlocks(false)[0];
      Blockly.getFocusManager().focusNode(block);
      block.dispose();
      clock.runAll();

      // Focus falls back to the workspace as a whole, which is represented by
      // its focus target (so screen readers announce the updated stack count).
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        workspace.getWorkspaceFocusTarget(),
        'Focus should move to the workspace when the focused block is deleted',
      );
    });

    test('Deleting a block with several adjacent blocks focuses the closest one', function () {
      workspace.newBlock('stack_block');
      const blockMiddle = workspace.newBlock('stack_block');
      const blockRight = workspace.newBlock('stack_block');
      blockMiddle.moveBy(60, 0);
      blockRight.moveBy(100, 0);

      Blockly.getFocusManager().focusNode(blockMiddle);
      blockMiddle.dispose();
      clock.runAll();

      const focused = Blockly.getFocusManager().getFocusedNode();
      assert.strictEqual(
        focused,
        blockRight,
        'Focus should move to the closest remaining block (blockRight at (100, 0))',
      );
    });

    test('Bulk deleting blocks does not focus another dying block', function () {
      const blocks = workspace.getTopBlocks(false);
      for (let i = 0; i < 5; i++) {
        blocks.push(workspace.newBlock('stack_block'));
      }

      // Focus the last block we added; clearing the workspace proceeds in block
      // creation order, so if we focused an earlier block, it would (correctly)
      // assign focus to a later-added block which is not yet dying, on down the
      // chain. If we focus the last block, by the time deletion gets to it, all
      // the other blocks will have already been marked as disposing, and should
      // thus be ineligible to be focused.
      Blockly.getFocusManager().focusNode(workspace.getTopBlocks(false)[5]);

      const spy = sinon.spy(Blockly.getFocusManager(), 'focusNode');

      workspace.clear();
      clock.runAll();

      for (const block of blocks) {
        assert.isFalse(spy.calledWith(block));
      }
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        workspace.getWorkspaceFocusTarget(),
        'Focus should move to the workspace, not a dying peer block',
      );

      spy.restore();
    });

    test('Deleting a block focuses its parent block', function () {
      const parent = workspace.newBlock('stack_block');
      const child = workspace.newBlock('stack_block');
      const previousConnection = child.previousConnection;
      assert.isNotNull(previousConnection);
      parent.nextConnection?.connect(previousConnection);

      Blockly.getFocusManager().focusNode(child);
      child.dispose();
      clock.runAll();

      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        parent,
        'Focus should move to the parent block when a connected child is deleted',
      );
    });

    test('Deleting an unfocused block does not change focus', function () {
      const a = workspace.getTopBlocks(false)[0];
      const b = workspace.newBlock('stack_block');
      workspace.newBlock('stack_block');

      Blockly.getFocusManager().focusNode(a);
      b.dispose();
      clock.runAll();

      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        a,
        'Focus should not change when an unfocused block is deleted',
      );
    });

    test('Disposing a workspace with a focused block succeeds', function () {
      Blockly.getFocusManager().focusNode(workspace.getTopBlocks(false)[0]);
      workspace.dispose();
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      clock.runAll();

      // No assert, this just shouldn't throw.
    });
  });

  suite('Duplication of mutator root blocks', function () {
    test('is prohibited', function () {
      const roots = [
        'lists_create_with_container',
        'controls_if_if',
        'procedures_mutatorcontainer',
        'text_create_join_container',
      ];
      for (const root of roots) {
        const block = workspace.newBlock(root);
        assert.isFalse(
          block.isDuplicatable(),
          `Block ${root} should not be duplicatable`,
        );
      }
    });
  });
});
