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
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
  workspaceTeardown,
} from './test_helpers/setup_teardown.js';

suite('Inputs', function () {
  let workspace: Blockly.WorkspaceSvg;
  let block: Blockly.BlockSvg;
  let renderStub: sinon.SinonStub;
  let dummy: Blockly.Input;

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
    Blockly.defineBlocksWithJsonArray([
      {
        'type': 'empty_block',
        'message0': '',
        'args0': [],
      },
    ]);

    workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
    const block_ = Blockly.Xml.domToBlock(
      Blockly.utils.xml.textToDom('<block type="empty_block"/>'),
      workspace,
    );
    assert.instanceOf(block_, Blockly.BlockSvg);
    block = block_;

    renderStub = sinon.stub(block, 'queueRender');

    dummy = block.appendDummyInput('DUMMY');
    block.appendValueInput('VALUE');
    block.appendStatementInput('STATEMENT');

    renderStub.resetHistory();
  });
  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });
  suite('Insert Field At', function () {
    suite('Index Bounds', function () {
      test('< 0', function () {
        const field = new Blockly.FieldLabel('field');
        assert.throws(function () {
          dummy.insertFieldAt(-1, field);
        });
      });
      test('> length', function () {
        const field = new Blockly.FieldLabel('field');
        assert.throws(function () {
          dummy.insertFieldAt(1, field);
        });
      });
    });
    suite('Values', function () {
      // We're mostly just testing that it doesn't throw errors.
      test('Field', function () {
        const field = new Blockly.FieldLabel('field');
        dummy.insertFieldAt(0, field);
        assert.equal(dummy.fieldRow[0], field);
      });
      test('String', function () {
        dummy.insertFieldAt(0, 'field');
        assert.instanceOf(dummy.fieldRow[0], Blockly.FieldLabel);
      });
      test('String w/ field_label overwritten', function () {
        Blockly.fieldRegistry.unregister('field_label');
        Blockly.fieldRegistry.register('field_label', Blockly.FieldNumber);

        dummy.insertFieldAt(0, '1');
        assert.instanceOf(dummy.fieldRow[0], Blockly.FieldNumber);

        Blockly.fieldRegistry.unregister('field_label');
        Blockly.fieldRegistry.register('field_label', Blockly.FieldLabel);
      });
      test('Empty String', function () {
        dummy.insertFieldAt(0, '');
        assert.isEmpty(dummy.fieldRow);
      });
      test('Empty String W/ Name', function () {
        dummy.insertFieldAt(0, '', 'NAME');
        assert.instanceOf(dummy.fieldRow[0], Blockly.FieldLabel);
      });
      test('Null', function () {
        dummy.insertFieldAt(0, null as any);
        assert.isEmpty(dummy.fieldRow);
      });
      test('Undefined', function () {
        dummy.insertFieldAt(0, undefined as any);
        assert.isEmpty(dummy.fieldRow);
      });
    });
    suite('Prefixes and Suffixes', function () {
      test('Prefix', function () {
        const field = new Blockly.FieldLabel('field');
        field.prefixField = 'prefix';

        dummy.appendField(field);
        assert.instanceOf(dummy.fieldRow[0], Blockly.FieldLabel);
        assert.equal(dummy.fieldRow[0].getValue(), 'prefix');
        assert.equal(dummy.fieldRow[1], field);
        assert.equal(dummy.fieldRow.length, 2);
      });
      test('Suffix', function () {
        const field = new Blockly.FieldLabel('field');
        field.suffixField = 'suffix';

        dummy.appendField(field);
        assert.instanceOf(dummy.fieldRow[1], Blockly.FieldLabel);
        assert.equal(dummy.fieldRow[1].getValue(), 'suffix');
        assert.equal(dummy.fieldRow[0], field);
        assert.equal(dummy.fieldRow.length, 2);
      });
      test('Prefix and Suffix', function () {
        const field = new Blockly.FieldLabel('field');
        field.prefixField = 'prefix';
        field.suffixField = 'suffix';

        dummy.appendField(field);
        assert.instanceOf(dummy.fieldRow[0], Blockly.FieldLabel);
        assert.equal(dummy.fieldRow[0].getValue(), 'prefix');
        assert.equal(dummy.fieldRow[1], field);
        assert.instanceOf(dummy.fieldRow[2], Blockly.FieldLabel);
        assert.equal(dummy.fieldRow[2].getValue(), 'suffix');
        assert.equal(dummy.fieldRow.length, 3);
      });
      test('Dropdown - Prefix', function () {
        const field = new Blockly.FieldDropdown([
          ['prefix option1', 'OPTION1'],
          ['prefix option2', 'OPTION2'],
        ]);

        dummy.appendField(field);
        assert.equal(dummy.fieldRow.length, 2);
      });
      test('Dropdown - Suffix', function () {
        const field = new Blockly.FieldDropdown([
          ['option1 suffix', 'OPTION1'],
          ['option2 suffix', 'OPTION2'],
        ]);

        dummy.appendField(field);
        assert.equal(dummy.fieldRow.length, 2);
      });
      test('Dropdown - Prefix and Suffix', function () {
        const field = new Blockly.FieldDropdown([
          ['prefix option1 suffix', 'OPTION1'],
          ['prefix option2 suffix', 'OPTION2'],
        ]);

        dummy.appendField(field);
        assert.equal(dummy.fieldRow.length, 3);
      });
    });
    suite('Field Initialization', function () {
      test('Rendered', function () {
        const field = new Blockly.FieldLabel('field');
        const setBlockSpy = sinon.spy(field, 'setSourceBlock');
        const initSpy = sinon.spy(field, 'init');

        dummy.insertFieldAt(0, field);
        sinon.assert.calledOnce(setBlockSpy);
        assert.equal(setBlockSpy.getCall(0).args[0], block);
        sinon.assert.calledOnce(initSpy);
        sinon.assert.calledOnce(renderStub);

        setBlockSpy.restore();
        initSpy.restore();
      });
      test('Headless', function (this: Mocha.Context) {
        const headlessWorkspace = new Blockly.Workspace();
        const headlessBlock = headlessWorkspace.newBlock('empty_block');
        headlessBlock.initModel();
        const headlessDummy = headlessBlock.appendDummyInput('DUMMY');
        const field = new Blockly.FieldLabel('field');
        const setBlockSpy = sinon.spy(field, 'setSourceBlock');
        const initModelSpy = sinon.spy(field, 'initModel');

        headlessDummy.insertFieldAt(0, field);
        sinon.assert.calledOnce(setBlockSpy);
        assert.equal(setBlockSpy.getCall(0).args[0], headlessBlock);
        sinon.assert.calledOnce(initModelSpy);

        setBlockSpy.restore();
        initModelSpy.restore();
        workspaceTeardown.call(this, headlessWorkspace);
      });
    });
  });
  suite('Remove Field', function () {
    test('Field Not Found', function () {
      assert.throws(function () {
        dummy.removeField('FIELD');
      });
    });
    test('Rendered', function () {
      const field = new Blockly.FieldLabel('field');
      const disposeSpy = sinon.spy(field, 'dispose');
      dummy.appendField(field, 'FIELD');

      renderStub.resetHistory();

      dummy.removeField('FIELD');
      sinon.assert.calledOnce(disposeSpy);
      sinon.assert.calledOnce(renderStub);
    });
    test('Headless', function (this: Mocha.Context) {
      const headlessWorkspace = new Blockly.Workspace();
      const headlessBlock = headlessWorkspace.newBlock('empty_block');
      headlessBlock.initModel();
      const headlessDummy = headlessBlock.appendDummyInput('DUMMY');
      const field = new Blockly.FieldLabel('field');
      const disposeSpy = sinon.spy(field, 'dispose');
      headlessDummy.appendField(field, 'FIELD');

      headlessDummy.removeField('FIELD');
      sinon.assert.calledOnce(disposeSpy);
      workspaceTeardown.call(this, headlessWorkspace);
    });
  });
  suite('Field Ordering/Manipulation', function () {
    let a: Blockly.FieldLabel;
    let b: Blockly.FieldLabel;
    let c: Blockly.FieldLabel;

    setup(function () {
      a = new Blockly.FieldLabel('a');
      b = new Blockly.FieldLabel('b');
      c = new Blockly.FieldLabel('c');
    });
    test('Append A, B, C', function () {
      dummy.appendField(a, 'A');
      dummy.appendField(b, 'B');
      dummy.appendField(c, 'C');

      assert.deepEqual(dummy.fieldRow, [a, b, c]);
    });
    test('Append B, C; Insert A at Start', function () {
      dummy.appendField(b, 'B');
      dummy.appendField(c, 'C');
      dummy.insertFieldAt(0, a, 'A');

      assert.deepEqual(dummy.fieldRow, [a, b, c]);
    });
    test('Append A, C; Insert B Between', function () {
      dummy.appendField(a, 'A');
      dummy.appendField(c, 'C');
      dummy.insertFieldAt(1, b, 'B');

      assert.deepEqual(dummy.fieldRow, [a, b, c]);
    });
    test('Append A, B; Insert C at End', function () {
      dummy.appendField(a, 'A');
      dummy.appendField(b, 'B');
      dummy.insertFieldAt(2, c, 'C');

      assert.deepEqual(dummy.fieldRow, [a, b, c]);
    });
    test('Append A, B, C; Remove A, B, C', function () {
      dummy.appendField(a, 'A');
      dummy.appendField(b, 'B');
      dummy.appendField(c, 'C');

      dummy.removeField('A');
      dummy.removeField('B');
      dummy.removeField('C');

      assert.isEmpty(dummy.fieldRow);
    });
    test('Append A, B, C; Remove A', function () {
      dummy.appendField(a, 'A');
      dummy.appendField(b, 'B');
      dummy.appendField(c, 'C');

      dummy.removeField('A');

      assert.deepEqual(dummy.fieldRow, [b, c]);
    });
    test('Append A, B, C; Remove B', function () {
      dummy.appendField(a, 'A');
      dummy.appendField(b, 'B');
      dummy.appendField(c, 'C');

      dummy.removeField('B');

      assert.deepEqual(dummy.fieldRow, [a, c]);
    });
    test('Append A, B, C; Remove C', function () {
      dummy.appendField(a, 'A');
      dummy.appendField(b, 'B');
      dummy.appendField(c, 'C');

      dummy.removeField('C');

      assert.deepEqual(dummy.fieldRow, [a, b]);
    });
    test('Append A, B; Remove A; Append C', function () {
      dummy.appendField(a, 'A');
      dummy.appendField(b, 'B');
      dummy.removeField('A');
      dummy.appendField(c, 'C');

      assert.deepEqual(dummy.fieldRow, [b, c]);
    });
  });
  suite('ARIA', function () {
    setup(function () {
      Blockly.defineBlocksWithJsonArray([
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
      ]);
    });
    // Temporarily skipping while we debate custom inputs aria behavior
    test.skip('Set input ARIA Label Provider', function () {
      const customLabel = 'custom ARIA label';
      // Using a text input as it will return a default ARIA label
      block
        .appendValueInput('NAME')
        .appendField(new Blockly.FieldTextInput('text'), 'NAME')
        .setAriaLabelProvider(() => customLabel);

      const label = block.getAriaLabel(Blockly.utils.aria.Verbosity.STANDARD);

      assert.include(label, customLabel);
      assert.notInclude(label, 'text');
    });
    test.skip('Set input ARIA Label Provider from JSON', function () {
      const customLabel = 'custom ARIA label';
      Blockly.defineBlocksWithJsonArray([
        {
          'type': 'input_aria_block',
          'message0': '%1 %2',
          'args0': [
            {
              'type': 'field_input',
              'name': 'NAME',
              'text': 'text',
            },
            {
              'type': 'input_value',
              'name': 'NAME',
              'ariaLabelText': customLabel,
            },
          ],
        },
      ]);

      block = workspace.newBlock('input_aria_block');
      const label = block.getAriaLabel(Blockly.utils.aria.Verbosity.STANDARD);

      assert.include(label, customLabel);
    });
    test('Set input ARIA Label Provider to null', function () {
      const blockA = createRenderedBlock(workspace, 'row_block');
      const blockB = createRenderedBlock(workspace, 'row_block');

      blockA
        .appendValueInput('NAME')
        .appendField(new Blockly.FieldTextInput('text'), 'NAME')
        .setAriaLabelProvider(null);
      blockB
        .appendValueInput('NAME')
        .appendField(new Blockly.FieldTextInput('text'), 'NAME');

      const labelA = blockA.getAriaLabel(Blockly.utils.aria.Verbosity.STANDARD);
      const labelB = blockB.getAriaLabel(Blockly.utils.aria.Verbosity.STANDARD);

      // The label should be the same between a block created with a null
      // AriaLabelProvider and without setting the provider (the default label)
      assert.equal(labelA, labelB);
    });
    test('Labels for fields are comma separated', function () {
      block
        .appendDummyInput()
        .appendField('first')
        .appendField(new Blockly.FieldNumber(0));

      const label = block.getAriaLabel(Blockly.utils.aria.Verbosity.STANDARD);

      assert.include(label, 'first, 0');
    });
    suite(
      'Adjacent labels for FieldLabels are combined into one field',
      function () {
        test('Value inputs are not combined', function () {
          block.appendDummyInput().appendField('first');
          block.appendValueInput('number').appendField('second');
          block.appendDummyInput().appendField('third').appendField('fourth');

          const label = block.getAriaLabel(
            Blockly.utils.aria.Verbosity.STANDARD,
          );

          assert.include(label, 'first second,');
          assert.include(label, 'third fourth');
        });
        test('Statement inputs are not combined', function () {
          const statementBlock = createRenderedBlock(workspace, 'empty_block');
          statementBlock.appendDummyInput().appendField('first');
          statementBlock
            .appendStatementInput('statement')
            .appendField('second');
          statementBlock
            .appendDummyInput()
            .appendField('third')
            .appendField('fourth');
          statementBlock.setPreviousStatement(true);
          statementBlock.setNextStatement(true);

          const label = statementBlock.getAriaLabel(
            Blockly.utils.aria.Verbosity.STANDARD,
          );

          assert.include(label, 'first, second, third fourth');
        });
        test('Dummy inputs on the same row are combined', function () {
          block.appendDummyInput().appendField('first');
          block.appendDummyInput().appendField('second');
          block.appendDummyInput().appendField('third').appendField('fourth');
          block.setInputsInline(true);

          const label = block.getAriaLabel(
            Blockly.utils.aria.Verbosity.STANDARD,
          );

          assert.include(label, 'first second third fourth');
        });
        test('Dummy inputs on different rows are not combined', function () {
          block.appendDummyInput().appendField('first');
          block.appendDummyInput().appendField('second');
          block.appendDummyInput().appendField('third').appendField('fourth');

          const label = block.getAriaLabel(
            Blockly.utils.aria.Verbosity.STANDARD,
          );

          assert.include(label, 'first, second, third fourth');
        });
        test('End row inputs are not combined', function () {
          block.appendDummyInput().appendField('first');
          block.appendEndRowInput('endRowInput').appendField('second');
          block.appendDummyInput().appendField('third').appendField('fourth');

          const label = block.getAriaLabel(
            Blockly.utils.aria.Verbosity.STANDARD,
          );

          assert.include(label, 'first second, third fourth');
        });
      },
    );
  });
});
