/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {DartGenerator} from '#generators/dart/dart_generator.js';
import {JavascriptGenerator} from '#generators/javascript/javascript_generator.js';
import {LuaGenerator} from '#generators/lua/lua_generator.js';
import {PhpGenerator} from '#generators/php/php_generator.js';
import {PythonGenerator} from '#generators/python/python_generator.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

type GenericGenerator =
  | DartGenerator
  | JavascriptGenerator
  | LuaGenerator
  | PhpGenerator
  | PythonGenerator;

suite('Generator', function () {
  let workspace: Blockly.Workspace;

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
    workspace = new Blockly.Workspace();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  suite('prefix', function () {
    let generator: Blockly.CodeGenerator;

    setup(function () {
      generator = new Blockly.CodeGenerator('INTERCAL');
    });

    test('Nothing', function () {
      assert.equal(generator.prefixLines('', ''), '');
    });

    test('One word', function () {
      assert.equal(generator.prefixLines('Hello', '@'), '@Hello');
    });

    test('One line', function () {
      assert.equal(generator.prefixLines('Hello\n', '12'), '12Hello\n');
    });

    test('Two lines', function () {
      assert.equal(
        generator.prefixLines('Hello\nWorld\n', '***'),
        '***Hello\n***World\n',
      );
    });
  });

  suite('blockToCode', function () {
    let rowBlock: Blockly.Block;
    let stackBlock: Blockly.Block;

    setup(function () {
      Blockly.defineBlocksWithJsonArray([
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
          'nextStatement': null,
        },
      ]);
      rowBlock = workspace.newBlock('row_block');
      stackBlock = workspace.newBlock('stack_block');
    });

    function blockToCodeTest(
      generator: GenericGenerator,
      blockDisabled: boolean,
      opt_thisOnly: boolean,
      expectedCode: string,
      opt_message?: string,
    ) {
      generator.forBlock['row_block'] = function () {
        return 'row_block';
      };
      generator.forBlock['stack_block'] = function () {
        return 'stack_block';
      };
      assert.exists(stackBlock.previousConnection);
      rowBlock.nextConnection?.connect(stackBlock.previousConnection);
      rowBlock.setDisabledReason(blockDisabled, 'test reason');

      const code = generator.blockToCode(rowBlock, opt_thisOnly);
      delete generator.forBlock['stack_block'];
      delete generator.forBlock['row_block'];
      assert.equal(code, expectedCode, opt_message);
    }

    const testCases: [GenericGenerator, string][] = [
      [new DartGenerator(), 'Dart'],
      [new JavascriptGenerator(), 'JavaScript'],
      [new LuaGenerator(), 'Lua'],
      [new PhpGenerator(), 'PHP'],
      [new PythonGenerator(), 'Python'],
    ];

    suite('Trivial', function () {
      testCases.forEach(function (testCase) {
        const generator = testCase[0];
        const name = testCase[1];
        test(name, function () {
          generator.init(workspace);
          blockToCodeTest(
            generator,
            /* blockDisabled = */ false,
            /* opt_thisOnly = */ true,
            'row_block',
          );
          blockToCodeTest(
            generator,
            /* blockDisabled = */ false,
            /* opt_thisOnly = */ false,
            'row_blockstack_block',
            'thisOnly=false',
          );
        });
      });
    });

    suite('Disabled block', function () {
      testCases.forEach(function (testCase) {
        const generator = testCase[0];
        const name = testCase[1];
        test(name, function () {
          blockToCodeTest(
            generator,
            /* blockDisabled = */ true,
            /* opt_thisOnly = */ true,
            '',
          );
          blockToCodeTest(
            generator,
            /* blockDisabled = */ true,
            /* opt_thisOnly = */ false,
            'stack_block',
            'thisOnly=false',
          );
        });
      });
    });

    suite('Nested block', function () {
      let blockA: Blockly.Block;
      let blockB: Blockly.Block;
      let blockC: Blockly.Block;
      setup(function () {
        Blockly.defineBlocksWithJsonArray([
          {
            'type': 'test_loop_block',
            'message0': 'Repeat Loop',
            'message1': '%1',
            'args1': [
              {
                'type': 'input_statement',
                'name': 'DO',
              },
            ],
            'previousStatement': null,
            'nextStatement': null,
          },
        ]);
        blockA = workspace.newBlock('test_loop_block');
        blockB = workspace.newBlock('test_loop_block');
        blockC = workspace.newBlock('test_loop_block');
      });

      function loopTest(
        generator: GenericGenerator,
        opt_thisOnly: boolean,
        expectedCode: string,
        opt_message?: string,
      ) {
        generator.forBlock['test_loop_block'] = function (
          block: Blockly.Block,
        ) {
          return '{' + generator.statementToCode(block, 'DO') + '}';
        };
        assert.exists(blockB.previousConnection);
        blockA.getInput('DO')?.connection?.connect(blockB.previousConnection);
        assert.exists(blockC.previousConnection);
        blockA.nextConnection?.connect(blockC.previousConnection);

        const code = generator.blockToCode(blockA, opt_thisOnly);
        assert.equal(code, expectedCode, opt_message);
      }

      testCases.forEach(function (testCase) {
        const generator = testCase[0];
        const name = testCase[1];
        test(name, function () {
          loopTest(generator, true, '{  {}}');
          loopTest(generator, false, '{  {}}{}', 'thisOnly=false');
        });
      });
    });

    suite('Names', function () {
      let generator: Blockly.CodeGenerator;

      setup(function () {
        class TestGenerator extends Blockly.CodeGenerator {
          init(workspace: Blockly.Workspace) {
            super.init(workspace);
            this.nameDB_ = sinon.createStubInstance(Blockly.Names, {
              getName: 'foo',
            });
          }
        }
        generator = new TestGenerator('test');
      });
      test('No nameDB_ initialized', function () {
        assert.throws(() => {
          generator.getVariableName('foo');
        });
      });

      test('Get variable name', function () {
        generator.init(workspace);

        assert.equal(generator.getVariableName('foo'), 'foo');
      });

      test('Get procedure name', function () {
        generator.init(workspace);

        assert.equal(generator.getProcedureName('foo'), 'foo');
      });
    });
  });
});
