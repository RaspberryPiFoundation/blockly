/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {
  javascriptGenerator,
  Order as JavascriptOrder,
} from '#generators/javascript.js';
import {pythonGenerator, Order as PythonOrder} from '#generators/python.js';
import {assert} from 'chai';
import {
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Text generator single-quoted string literal detection', function () {
  const TEST_BLOCK_TYPE = 'test_raw_expression_block';

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
    this.workspace = new Blockly.Workspace();
    Blockly.Blocks[TEST_BLOCK_TYPE] = {
      init: function (this: Blockly.Block) {
        this.setOutput(true);
      },
    };
  });

  teardown(function (this: Mocha.Context) {
    delete Blockly.Blocks[TEST_BLOCK_TYPE];
    delete javascriptGenerator.forBlock[TEST_BLOCK_TYPE];
    delete pythonGenerator.forBlock[TEST_BLOCK_TYPE];
    sharedTestTeardown.call(this);
  });

  /**
   * Generates code for a single-item text_join block whose input emits rawCode.
   *
   * @param workspace The workspace to create the blocks in.
   * @param rawCode The raw expression emitted by the child block.
   * @param lang Target generator ('javascript' or 'python').
   * @returns The generated code for the text_join block.
   */
  function generateSingleJoin(
    workspace: Blockly.Workspace,
    rawCode: string,
    lang: 'javascript' | 'python',
  ): string {
    workspace.clear();
    const joinBlock = workspace.newBlock('text_join');
    joinBlock.loadExtraState?.({itemCount: 1});
    const exprBlock = workspace.newBlock(TEST_BLOCK_TYPE);
    joinBlock
      .getInput('ADD0')!
      .connection!.connect(exprBlock.outputConnection!);

    if (lang === 'javascript') {
      javascriptGenerator.forBlock[TEST_BLOCK_TYPE] = () => [
        rawCode,
        JavascriptOrder.ATOMIC,
      ];
      javascriptGenerator.init(workspace);
      return javascriptGenerator.blockToCode(joinBlock)[0];
    } else {
      pythonGenerator.forBlock[TEST_BLOCK_TYPE] = () => [
        rawCode,
        PythonOrder.ATOMIC,
      ];
      pythonGenerator.init(workspace);
      return pythonGenerator.blockToCode(joinBlock)[0];
    }
  }

  const validLiterals = [
    "''",
    "'hello'",
    "  'padded'  ",
    "'it\\'s'",
    "'C:\\\\'",
    "'C:\\\\\\\\'",
    "'line1\\nline2'",
  ];

  const invalidLiterals = [
    "'C:\\'",
    "'C:\\\\\\'",
    "'a' + 'b'",
    "'line1\nline2'",
    "'line1\rline2'",
    "'unterminated",
    'foo',
  ];

  suite('JavaScript', function () {
    for (const literal of validLiterals) {
      test(`leaves valid literal unwrapped: ${JSON.stringify(literal)}`, function (this: Mocha.Context) {
        assert.equal(
          generateSingleJoin(this.workspace, literal, 'javascript'),
          literal,
        );
      });
    }

    for (const expr of invalidLiterals) {
      test(`wraps non-literal expression in String(): ${JSON.stringify(expr)}`, function (this: Mocha.Context) {
        assert.equal(
          generateSingleJoin(this.workspace, expr, 'javascript'),
          `String(${expr})`,
        );
      });
    }
  });

  suite('Python', function () {
    for (const literal of validLiterals) {
      test(`leaves valid literal unwrapped: ${JSON.stringify(literal)}`, function (this: Mocha.Context) {
        assert.equal(
          generateSingleJoin(this.workspace, literal, 'python'),
          literal,
        );
      });
    }

    for (const expr of invalidLiterals) {
      test(`wraps non-literal expression in str(): ${JSON.stringify(expr)}`, function (this: Mocha.Context) {
        assert.equal(
          generateSingleJoin(this.workspace, expr, 'python'),
          `str(${expr})`,
        );
      });
    }
  });
});
