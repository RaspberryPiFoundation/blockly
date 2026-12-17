/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {
  defineRowBlock,
  defineStackBlock,
  defineStatementBlock,
} from './test_helpers/block_definitions.ts';
import {
  MockParameterModel,
  MockProcedureModel,
} from './test_helpers/procedures.ts';
import {
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('JSO Serialization', function () {
  let workspace: Blockly.Workspace;
  let sandbox: sinon.SinonSandbox;

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
    workspace = new Blockly.Workspace();
    sandbox = sinon.createSandbox();

    defineStackBlock();
    defineRowBlock();
    defineStatementBlock();
  });

  teardown(function (this: Mocha.Context) {
    sandbox.restore();
    sharedTestTeardown.call(this, workspace);
  });

  function assertProperty(
    obj:
      | Blockly.serialization.blocks.State
      | Blockly.serialization.workspaceComments.State
      | null,
    property: string,
    value: string | number | boolean | object | undefined,
  ) {
    assert.exists(obj);
    if (property in obj) {
      assert.deepEqual((obj as Record<string, unknown>)[property], value);
    } else {
      assert.isUndefined(value);
    }
  }

  function assertNoProperty(
    obj:
      | Blockly.serialization.blocks.State
      | Blockly.serialization.workspaceComments.State
      | null,
    property: string,
  ) {
    assert.exists(obj);
    assertProperty(obj, property, undefined);
  }

  suite('Blocks', function () {
    test('Null on insertionMarkers', function () {
      const block = workspace.newBlock('row_block');
      block.setInsertionMarker(true);
      const jso = Blockly.serialization.blocks.save(block);
      assert.isNull(jso);
    });

    test('Basic', function () {
      const block = workspace.newBlock('row_block');
      const jso = Blockly.serialization.blocks.save(block);
      assertProperty(jso, 'type', 'row_block');
      assertProperty(jso, 'id', block.id);
    });

    test('saveId false', function () {
      const block = workspace.newBlock('row_block');
      const jso = Blockly.serialization.blocks.save(block, {saveIds: false});
      assertProperty(jso, 'id', undefined);
    });

    suite('Attributes', function () {
      suite('Collapsed', function () {
        test('True', function () {
          const block = workspace.newBlock('row_block');
          block.setCollapsed(true);
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'collapsed', true);
        });

        test('False', function () {
          const block = workspace.newBlock('row_block');
          block.setCollapsed(false);
          const jso = Blockly.serialization.blocks.save(block);
          assertNoProperty(jso, 'collapsed');
        });
      });

      suite('DisabledReasons', function () {
        test('One reason', function () {
          const block = workspace.newBlock('row_block');
          block.setDisabledReason(true, 'test reason');
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'disabledReasons', ['test reason']);
        });

        test('Zero reasons', function () {
          const block = workspace.newBlock('row_block');
          block.setDisabledReason(false, 'test reason');
          const jso = Blockly.serialization.blocks.save(block);
          assertNoProperty(jso, 'disabledReasons');
        });

        test('Multiple reasons', function () {
          const block = workspace.newBlock('row_block');
          block.setDisabledReason(true, 'test reason 1');
          block.setDisabledReason(true, 'test reason 2');
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'disabledReasons', [
            'test reason 1',
            'test reason 2',
          ]);
        });
      });

      suite('Inline', function () {
        test('True', function () {
          const block = workspace.newBlock('statement_block');
          block.setInputsInline(true);
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'inline', true);
        });

        test('False', function () {
          const block = workspace.newBlock('statement_block');
          block.setInputsInline(false);
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'inline', false);
        });

        test('undefined', function () {
          const block = workspace.newBlock('statement_block');
          const jso = Blockly.serialization.blocks.save(block);
          assertNoProperty(jso, 'inline');
        });

        test('True, matching default', function () {
          const block = workspace.newBlock('statement_block');
          block.setInputsInline(true);
          block.inputsInlineDefault = true;
          const jso = Blockly.serialization.blocks.save(block);
          assertNoProperty(jso, 'inline');
        });

        test('False, matching default', function () {
          const block = workspace.newBlock('statement_block');
          block.setInputsInline(false);
          block.inputsInlineDefault = false;
          const jso = Blockly.serialization.blocks.save(block);
          assertNoProperty(jso, 'inline');
        });
      });

      suite('Data', function () {
        test('No data', function () {
          const block = workspace.newBlock('row_block');
          const jso = Blockly.serialization.blocks.save(block);
          assertNoProperty(jso, 'data');
        });

        test('With data', function () {
          const block = workspace.newBlock('row_block');
          block.data = 'some data';
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'data', 'some data');
        });
      });
    });

    suite('Coords', function () {
      test('No coordinates', function () {
        const block = workspace.newBlock('row_block');
        const jso = Blockly.serialization.blocks.save(block);
        assertNoProperty(jso, 'x');
        assertNoProperty(jso, 'y');
      });

      test('Simple', function () {
        const block = workspace.newBlock('row_block');
        block.moveBy(42, 42);
        const jso = Blockly.serialization.blocks.save(block, {
          addCoordinates: true,
        });
        assertProperty(jso, 'x', 42);
        assertProperty(jso, 'y', 42);
      });

      test('Negative', function () {
        const block = workspace.newBlock('row_block');
        block.moveBy(-42, -42);
        const jso = Blockly.serialization.blocks.save(block, {
          addCoordinates: true,
        });
        assertProperty(jso, 'x', -42);
        assertProperty(jso, 'y', -42);
      });

      test('Zero', function () {
        const block = workspace.newBlock('row_block');
        const jso = Blockly.serialization.blocks.save(block, {
          addCoordinates: true,
        });
        assertProperty(jso, 'x', 0);
        assertProperty(jso, 'y', 0);
      });
    });

    // Mutators.
    suite('Extra state', function () {
      test('Simple value', function () {
        const block = workspace.newBlock('row_block');
        block.saveExtraState = function () {
          return 'some extra state';
        };
        const jso = Blockly.serialization.blocks.save(block);
        assertProperty(jso, 'extraState', 'some extra state');
      });

      test('Object', function () {
        const block = workspace.newBlock('row_block');
        block.saveExtraState = function () {
          return {
            'extra1': 'state1',
            'extra2': 42,
            'extra3': true,
          };
        };
        const jso = Blockly.serialization.blocks.save(block);
        assertProperty(jso, 'extraState', {
          'extra1': 'state1',
          'extra2': 42,
          'extra3': true,
        });
      });

      test('Array', function () {
        const block = workspace.newBlock('row_block');
        block.saveExtraState = function () {
          return ['state1', 42, true];
        };
        const jso = Blockly.serialization.blocks.save(block);
        assertProperty(jso, 'extraState', ['state1', 42, true]);
      });

      test('Xml hooks', function () {
        const block = workspace.newBlock('row_block');
        block.mutationToDom = function () {
          const container = Blockly.utils.xml.createElement('mutation');
          container.setAttribute('value', 'some value');
          return container;
        };
        const jso = Blockly.serialization.blocks.save(block);
        assertProperty(
          jso,
          'extraState',
          '<mutation value="some value"></mutation>',
        );
      });
    });

    suite('Icons', function () {
      suite('Comment', function () {
        test('Basic', function () {
          const block = workspace.newBlock('row_block');
          block.setCommentText('test');
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'icons', {
            'comment': {
              'text': 'test',
              'pinned': false,
              'height': 80,
              'width': 160,
            },
          });
        });

        test('Pinned', function () {
          const block = workspace.newBlock('row_block');
          block.setCommentText('test');
          block.getIcon(Blockly.icons.CommentIcon.TYPE)?.setBubbleVisible(true);
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'icons', {
            'comment': {
              'text': 'test',
              'pinned': true,
              'height': 80,
              'width': 160,
            },
          });
        });

        test('Size', function () {
          const block = workspace.newBlock('row_block');
          block.setCommentText('test');
          block
            .getIcon(Blockly.icons.CommentIcon.TYPE)
            ?.setBubbleSize(new Blockly.utils.Size(320, 40));
          const jso = Blockly.serialization.blocks.save(block);
          assertProperty(jso, 'icons', {
            'comment': {
              'text': 'test',
              'pinned': false,
              'height': 40,
              'width': 320,
            },
          });
        });
      });
    });

    suite('Fields', function () {
      class StringStateField extends Blockly.Field {
        constructor(value: string, validator = undefined, config = undefined) {
          super(value, validator, config);
          this.SERIALIZABLE = true;
        }

        saveState() {
          return 'some state';
        }
      }

      class ObjectStateField extends Blockly.Field {
        constructor(value: string, validator = undefined, config = undefined) {
          super(value, validator, config);
          this.SERIALIZABLE = true;
        }

        saveState() {
          return {
            'prop1': 'state1',
            'prop2': 42,
            'prop3': true,
          };
        }
      }

      class ArrayStateField extends Blockly.Field {
        constructor(value: string, validator = undefined, config = undefined) {
          super(value, validator, config);
          this.SERIALIZABLE = true;
        }

        saveState() {
          return ['state1', 42, true];
        }
      }

      test('Simple value', function () {
        const block = workspace.newBlock('row_block');
        block.getInput('INPUT')?.appendField(new StringStateField(''), 'FIELD');
        const jso = Blockly.serialization.blocks.save(block);
        assertProperty(jso, 'fields', {'FIELD': 'some state'});
      });

      test('Object', function () {
        const block = workspace.newBlock('row_block');
        block.getInput('INPUT')?.appendField(new ObjectStateField(''), 'FIELD');
        const jso = Blockly.serialization.blocks.save(block);
        assertProperty(jso, 'fields', {
          'FIELD': {
            'prop1': 'state1',
            'prop2': 42,
            'prop3': true,
          },
        });
      });

      test('Array', function () {
        const block = workspace.newBlock('row_block');
        block.getInput('INPUT')?.appendField(new ArrayStateField(''), 'FIELD');
        const jso = Blockly.serialization.blocks.save(block);
        assertProperty(jso, 'fields', {'FIELD': ['state1', 42, true]});
      });
    });

    suite('Connected blocks', function () {
      function assertInput(
        jso: Blockly.serialization.blocks.State | null,
        name: string,
        value: object,
      ) {
        assert.exists(jso);
        assert.deepInclude(jso['inputs']?.[name], value);
      }

      function createBlockWithChild(blockType: string, inputName: string) {
        const block = workspace.newBlock(blockType);
        const childBlock = workspace.newBlock(blockType);
        const targetConnection =
          childBlock.outputConnection || childBlock.previousConnection;
        assert.exists(targetConnection);
        block.getInput(inputName)?.connection?.connect(targetConnection);
        return {block, childBlock};
      }

      function createBlockWithShadow(blockType: string, inputName: string) {
        const block = workspace.newBlock(blockType);
        block
          .getInput(inputName)
          ?.connection?.setShadowDom(
            Blockly.utils.xml.textToDom(
              '<shadow type="' + blockType + '" id="test"></shadow>',
            ),
          );
        return block;
      }

      function createBlockWithShadowAndChild(
        blockType: string,
        inputName: string,
      ) {
        const block = workspace.newBlock(blockType);
        const childBlock = workspace.newBlock(blockType);
        const targetConnection =
          childBlock.outputConnection || childBlock.previousConnection;
        assert.exists(targetConnection);
        block.getInput(inputName)?.connection?.connect(targetConnection);
        block
          .getInput(inputName)
          ?.connection?.setShadowDom(
            Blockly.utils.xml.textToDom(
              '<shadow type="' + blockType + '" id="test"></shadow>',
            ),
          );
        return {block, childBlock};
      }

      function assertChild(blockType: string, inputName: string) {
        const {block, childBlock} = createBlockWithChild(blockType, inputName);
        const jso = Blockly.serialization.blocks.save(block);
        assertInput(jso, inputName, {
          'block': {'type': blockType, 'id': childBlock.id},
        });
      }

      function assertShadow(blockType: string, inputName: string) {
        const block = createBlockWithShadow(blockType, inputName);
        const jso = Blockly.serialization.blocks.save(block);
        assertInput(jso, inputName, {
          'shadow': {'type': blockType, 'id': 'test'},
        });
      }

      function assertOverwrittenShadow(blockType: string, inputName: string) {
        const {block, childBlock} = createBlockWithShadowAndChild(
          blockType,
          inputName,
        );
        const jso = Blockly.serialization.blocks.save(block);
        assertInput(jso, inputName, {
          'block': {
            'type': blockType,
            'id': childBlock.id,
          },
          'shadow': {
            'type': blockType,
            'id': 'test',
          },
        });
      }

      function assertNoChild(blockType: string, inputName: string) {
        const {block} = createBlockWithChild(blockType, inputName);
        const jso = Blockly.serialization.blocks.save(block, {
          addInputBlocks: false,
        });
        assert.isUndefined(jso?.['inputs']);
      }

      function assertNoShadow(blockType: string, inputName: string) {
        const block = createBlockWithShadow(blockType, inputName);
        const jso = Blockly.serialization.blocks.save(block, {
          addInputBlocks: false,
        });
        assert.isUndefined(jso?.['inputs']);
      }

      function assertNoOverwrittenShadow(blockType: string, inputName: string) {
        const {block} = createBlockWithShadowAndChild(blockType, inputName);
        const jso = Blockly.serialization.blocks.save(block, {
          addInputBlocks: false,
        });
        assert.isUndefined(jso?.['inputs']);
      }

      suite('Editing shadow value', function () {
        test('Not overwritten', function () {
          const block = workspace.newBlock('text_print');
          block.getInput('TEXT')?.connection?.setShadowState({
            'type': 'text',
            'id': 'id',
          });
          block.getInputTargetBlock('TEXT')?.setFieldValue('new value', 'TEXT');
          const jso = Blockly.serialization.blocks.save(block);
          assertInput(jso, 'TEXT', {
            'shadow': {
              'type': 'text',
              'id': 'id',
              'fields': {
                'TEXT': 'new value',
              },
            },
          });
        });

        test('Overwritten', function () {
          const block = workspace.newBlock('text_print');
          block.getInput('TEXT')?.connection?.setShadowState({
            'type': 'text',
            'id': 'id',
          });
          block.getInputTargetBlock('TEXT')?.setFieldValue('new value', 'TEXT');
          const childBlock = workspace.newBlock('text');
          assert.exists(childBlock.outputConnection);
          block
            .getInput('TEXT')
            ?.connection?.connect(childBlock.outputConnection);
          const jso = Blockly.serialization.blocks.save(block);
          assertInput(jso, 'TEXT', {
            'shadow': {
              'type': 'text',
              'id': 'id',
              'fields': {
                'TEXT': 'new value',
              },
            },
            'block': {
              'type': 'text',
              'id': childBlock.id,
              'fields': {
                'TEXT': '',
              },
            },
          });
        });
      });

      suite('Value', function () {
        suite('With serialization', function () {
          test('Child', function () {
            assertChild('row_block', 'INPUT');
          });

          test('Shadow', function () {
            assertShadow('row_block', 'INPUT');
          });

          test('Overwritten shadow', function () {
            assertOverwrittenShadow('row_block', 'INPUT');
          });
        });

        suite('Without serialization', function () {
          test('Child', function () {
            assertNoChild('row_block', 'INPUT');
          });

          test('Shadow', function () {
            assertNoShadow('row_block', 'INPUT');
          });

          test('Overwritten shadow', function () {
            assertNoOverwrittenShadow('row_block', 'INPUT');
          });
        });
      });

      suite('Statement', function () {
        suite('With serialization', function () {
          test('Child', function () {
            assertChild('statement_block', 'NAME');
          });

          test('Shadow', function () {
            assertShadow('statement_block', 'NAME');
          });

          test('Overwritten shadow', function () {
            assertOverwrittenShadow('statement_block', 'NAME');
          });

          test('Child with next blocks', function () {
            const block = workspace.newBlock('statement_block');
            const childBlock = workspace.newBlock('stack_block');
            const grandChildBlock = workspace.newBlock('stack_block');
            assert.exists(childBlock.previousConnection);
            block
              .getInput('NAME')
              ?.connection?.connect(childBlock.previousConnection);
            assert.exists(grandChildBlock.previousConnection);
            childBlock.nextConnection?.connect(
              grandChildBlock.previousConnection,
            );
            const jso = Blockly.serialization.blocks.save(block);
            assertInput(jso, 'NAME', {
              'block': {
                'type': 'stack_block',
                'id': childBlock.id,
                'next': {
                  'block': {
                    'type': 'stack_block',
                    'id': grandChildBlock.id,
                  },
                },
              },
            });
          });
        });

        suite('Without serialization', function () {
          test('Child', function () {
            assertNoChild('statement_block', 'NAME');
          });

          test('Shadow', function () {
            assertNoShadow('statement_block', 'NAME');
          });

          test('Overwritten shadow', function () {
            assertNoOverwrittenShadow('statement_block', 'NAME');
          });
        });
      });

      suite('Next', function () {
        function createNextWithChild() {
          const block = workspace.newBlock('stack_block');
          const childBlock = workspace.newBlock('stack_block');
          assert.exists(childBlock.previousConnection);
          block.nextConnection?.connect(childBlock.previousConnection);
          return {block, childBlock};
        }

        function createNextWithShadow() {
          const block = workspace.newBlock('stack_block');
          block.nextConnection?.setShadowDom(
            Blockly.utils.xml.textToDom(
              '<shadow type="stack_block" id="test"></shadow>',
            ),
          );
          return block;
        }

        function createNextWithShadowAndChild() {
          const block = workspace.newBlock('stack_block');
          const childBlock = workspace.newBlock('stack_block');
          assert.exists(childBlock.previousConnection);
          block.nextConnection?.connect(childBlock.previousConnection);
          block.nextConnection?.setShadowDom(
            Blockly.utils.xml.textToDom(
              '<shadow type="stack_block" id="test"></shadow>',
            ),
          );
          return {block, childBlock};
        }

        suite('With serialization', function () {
          test('Child', function () {
            const {block, childBlock} = createNextWithChild();
            const jso = Blockly.serialization.blocks.save(block);
            assert.deepInclude(jso?.['next'], {
              'block': {'type': 'stack_block', 'id': childBlock.id},
            });
          });

          test('Shadow', function () {
            const block = createNextWithShadow();
            const jso = Blockly.serialization.blocks.save(block);
            assert.deepInclude(jso?.['next'], {
              'shadow': {'type': 'stack_block', 'id': 'test'},
            });
          });

          test('Overwritten shadow', function () {
            const {block, childBlock} = createNextWithShadowAndChild();
            const jso = Blockly.serialization.blocks.save(block);
            assert.deepInclude(jso?.['next'], {
              'block': {
                'type': 'stack_block',
                'id': childBlock.id,
              },
              'shadow': {
                'type': 'stack_block',
                'id': 'test',
              },
            });
          });

          test('Next block with inputs', function () {
            const block = workspace.newBlock('stack_block');
            const childBlock = workspace.newBlock('statement_block');
            const grandChildBlock = workspace.newBlock('stack_block');
            assert.exists(childBlock.previousConnection);
            block.nextConnection?.connect(childBlock.previousConnection);
            assert.exists(grandChildBlock.previousConnection);
            childBlock
              .getInput('NAME')
              ?.connection?.connect(grandChildBlock.previousConnection);
            const jso = Blockly.serialization.blocks.save(block);
            assert.deepInclude(jso?.['next'], {
              'block': {
                'type': 'statement_block',
                'id': childBlock.id,
                'inputs': {
                  'NAME': {
                    'block': {
                      'type': 'stack_block',
                      'id': grandChildBlock.id,
                    },
                  },
                },
              },
            });
          });
        });

        suite('Without serialization', function () {
          test('Child', function () {
            const {block} = createNextWithChild();
            const jso = Blockly.serialization.blocks.save(block, {
              addNextBlocks: false,
            });
            assert.isUndefined(jso?.['next']);
          });

          test('Shadow', function () {
            const block = createNextWithShadow();
            const jso = Blockly.serialization.blocks.save(block, {
              addNextBlocks: false,
            });
            assert.isUndefined(jso?.['next']);
          });

          test('Overwritten shadow', function () {
            const {block} = createNextWithShadowAndChild();
            const jso = Blockly.serialization.blocks.save(block, {
              addNextBlocks: false,
            });
            assert.isUndefined(jso?.['next']);
          });
        });
      });
    });

    suite('Do full serialization', function () {
      suite('True', function () {
        test('Single block', function () {
          const block = workspace.newBlock('variables_get');
          const jso = Blockly.serialization.blocks.save(block);
          assert.exists(jso);
          assert.deepEqual(jso['fields']?.['VAR'], {
            'id': workspace.getVariableMap().getVariable('item')?.getId(),
            'name': 'item',
            'type': '',
          });
        });

        test('Input block', function () {
          const block = workspace.newBlock('row_block');
          const childBlock = workspace.newBlock('variables_get');
          assert.exists(childBlock.outputConnection);
          block
            .getInput('INPUT')
            ?.connection?.connect(childBlock.outputConnection);
          const jso = Blockly.serialization.blocks.save(block);
          assert.exists(jso);
          assert.deepEqual(
            jso['inputs']?.['INPUT']?.['block']?.['fields']?.['VAR'],
            {
              'id': workspace.getVariableMap().getVariable('item')?.getId(),
              'name': 'item',
              'type': '',
            },
          );
        });

        test('Next block', function () {
          const block = workspace.newBlock('stack_block');
          const childBlock = workspace.newBlock('variables_set');
          assert.exists(childBlock.previousConnection);
          block.nextConnection?.connect(childBlock.previousConnection);
          const jso = Blockly.serialization.blocks.save(block);
          assert.exists(jso);
          assert.deepEqual(jso['next']?.['block']?.['fields']?.['VAR'], {
            'id': workspace.getVariableMap().getVariable('item')?.getId(),
            'name': 'item',
            'type': '',
          });
        });
      });

      suite('False', function () {
        test('Single block', function () {
          const block = workspace.newBlock('variables_get');
          const jso = Blockly.serialization.blocks.save(block, {
            doFullSerialization: false,
          });
          assert.exists(jso);
          assert.deepEqual(jso['fields']?.['VAR'], {
            'id': block.getField('VAR')?.getValue(),
          });
          assert.isUndefined(jso['fields']?.['VAR']['name']);
          assert.isUndefined(jso['fields']?.['VAR']['type']);
        });

        test('Input block', function () {
          const block = workspace.newBlock('row_block');
          const childBlock = workspace.newBlock('variables_get');
          assert.exists(childBlock.outputConnection);
          block
            .getInput('INPUT')
            ?.connection?.connect(childBlock.outputConnection);
          const jso = Blockly.serialization.blocks.save(block, {
            doFullSerialization: false,
          });
          assert.exists(jso);
          assert.deepEqual(
            jso['inputs']?.['INPUT']?.['block']?.['fields']?.['VAR'],
            {
              'id': childBlock.getField('VAR')?.getValue(),
            },
          );
          assert.isUndefined(
            jso['inputs']?.['INPUT']?.['block']?.['fields']?.['VAR']['name'],
          );
          assert.isUndefined(
            jso['inputs']?.['INPUT']?.['block']?.['fields']?.['VAR']['type'],
          );
        });

        test('Next block', function () {
          const block = workspace.newBlock('stack_block');
          const childBlock = workspace.newBlock('variables_set');
          assert.exists(childBlock.previousConnection);
          block.nextConnection?.connect(childBlock.previousConnection);
          const jso = Blockly.serialization.blocks.save(block, {
            doFullSerialization: false,
          });
          assert.exists(jso);
          assert.deepEqual(jso['next']?.['block']?.['fields']?.['VAR'], {
            'id': childBlock.getField('VAR')?.getValue(),
          });
          assert.isUndefined(
            jso['next']?.['block']?.['fields']?.['VAR']['name'],
          );
          assert.isUndefined(
            jso['next']?.['block']?.['fields']?.['VAR']['type'],
          );
        });
      });
    });
  });

  suite('Variables', function () {
    test('Without type', function () {
      workspace.getVariableMap().createVariable('testVar', '', 'testId');
      const jso = Blockly.serialization.workspaces.save(workspace);
      const variable = jso['variables'][0];
      assertProperty(variable, 'name', 'testVar');
      assertProperty(variable, 'id', 'testId');
      assertNoProperty(variable, 'type');
    });

    test('With type', function () {
      workspace
        .getVariableMap()
        .createVariable('testVar', 'testType', 'testId');
      const jso = Blockly.serialization.workspaces.save(workspace);
      const variable = jso['variables'][0];
      assertProperty(variable, 'name', 'testVar');
      assertProperty(variable, 'id', 'testId');
      assertProperty(variable, 'type', 'testType');
    });
  });

  suite('Procedures', function () {
    let serializer: Blockly.serialization.procedures.ProcedureSerializer<
      MockProcedureModel,
      MockParameterModel
    >;
    setup(function () {
      serializer = new Blockly.serialization.procedures.ProcedureSerializer(
        MockProcedureModel,
        MockParameterModel,
      );
    });

    test('save is called on the procedure model', function () {
      const proc = new MockProcedureModel(workspace);
      workspace.getProcedureMap().set('test', proc);
      const spy = sandbox.spy(proc, 'saveState');

      serializer.save(workspace);

      assert.isTrue(
        spy.calledOnce,
        'Expected the saveState method to be called on the procedure model',
      );
    });

    test('save is called on each parameter model', function () {
      const proc = new MockProcedureModel(workspace);
      const param1 = new MockParameterModel(workspace);
      const param2 = new MockParameterModel(workspace);
      proc.insertParameter(param1, 0);
      proc.insertParameter(param2, 1);
      workspace.getProcedureMap().set('test', proc);
      const spy1 = sandbox.spy(param1, 'saveState');
      const spy2 = sandbox.spy(param2, 'saveState');

      serializer.save(workspace);

      assert.isTrue(
        spy1.calledOnce,
        'Expected the saveState method to be called on the first parameter model',
      );
      assert.isTrue(
        spy2.calledOnce,
        'Expected the saveState method to be called on the first parameter model',
      );
    });
  });

  suite('Workspace comments', function () {
    suite('IDs', function () {
      test('IDs are saved by default', function () {
        const comment = new Blockly.comments.WorkspaceComment(
          workspace,
          'testID',
        );

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertProperty(json, 'id', 'testID');
      });

      test('saving IDs can be disabled', function () {
        const comment = new Blockly.comments.WorkspaceComment(
          workspace,
          'testID',
        );

        const json = Blockly.serialization.workspaceComments.save(comment, {
          saveIds: false,
        });

        assertNoProperty(json, 'id');
      });
    });

    suite('Coordinates', function () {
      test('coordinates are not saved by default', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.moveTo(new Blockly.utils.Coordinate(42, 1337));

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertNoProperty(json, 'x');
        assertNoProperty(json, 'y');
      });

      test('saving coordinates can be enabled', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.moveTo(new Blockly.utils.Coordinate(42, 1337));

        const json = Blockly.serialization.workspaceComments.save(comment, {
          addCoordinates: true,
        });

        assertProperty(json, 'x', 42);
        assertProperty(json, 'y', 1337);
      });
    });

    suite('Text', function () {
      test('the empty string is not saved', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setText('');

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertNoProperty(json, 'text');
      });

      test('text is saved', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setText('test text');

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertProperty(json, 'text', 'test text');
      });
    });

    test('size is saved', function () {
      const comment = new Blockly.comments.WorkspaceComment(workspace);
      comment.setSize(new Blockly.utils.Size(42, 1337));

      const json = Blockly.serialization.workspaceComments.save(comment);

      assertProperty(json, 'width', 42);
      assertProperty(json, 'height', 1337);
    });

    suite('Collapsed', function () {
      test('collapsed is not saved if false', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setCollapsed(false);

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertNoProperty(json, 'collapsed');
      });

      test('collapsed is saved if true', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setCollapsed(true);

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertProperty(json, 'collapsed', true);
      });
    });

    suite('Editable', function () {
      test('editable is not saved if true', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setEditable(true);

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertNoProperty(json, 'editable');
      });

      test('editable is saved if false', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setEditable(false);

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertProperty(json, 'editable', false);
      });
    });

    suite('Movable', function () {
      test('movable is not saved if true', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setMovable(true);

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertNoProperty(json, 'movable');
      });

      test('movable is saved if false', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setMovable(false);

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertProperty(json, 'movable', false);
      });
    });

    suite('Deletable', function () {
      test('deletable is not saved if true', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setDeletable(true);

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertNoProperty(json, 'deletable');
      });

      test('deletable is saved if false', function () {
        const comment = new Blockly.comments.WorkspaceComment(workspace);
        comment.setDeletable(false);

        const json = Blockly.serialization.workspaceComments.save(comment);

        assertProperty(json, 'deletable', false);
      });
    });
  });
});
