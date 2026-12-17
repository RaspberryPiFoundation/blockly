/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
  workspaceTeardown,
} from './test_helpers/setup_teardown.js';

suite('NavigationFunctions', function () {
  let workspace: Blockly.WorkspaceSvg;
  let blocks: {
    statementInput1: Blockly.BlockSvg;
    statementInput2: Blockly.BlockSvg;
    statementInput3: Blockly.BlockSvg;
    statementInput4: Blockly.BlockSvg;
    fieldWithOutput: Blockly.BlockSvg;
    valueInput: Blockly.BlockSvg;
    doubleValueInput: Blockly.BlockSvg;
    noNextConnection: Blockly.BlockSvg;
    fieldAndInputs: Blockly.BlockSvg;
    twoFields: Blockly.BlockSvg;
    fieldAndInputs2: Blockly.BlockSvg;
    noPrevConnection: Blockly.BlockSvg;
    hiddenField: Blockly.BlockSvg;
    hiddenInput: Blockly.BlockSvg;
    dummyInput: Blockly.BlockSvg;
    dummyInputValue: Blockly.BlockSvg;
    fieldWithOutput2: Blockly.BlockSvg;
    secondBlock: Blockly.BlockSvg;
    outputNextBlock: Blockly.BlockSvg;
    buttonBlock: Blockly.BlockSvg;
    buttonInput1: Blockly.BlockSvg;
    buttonInput2: Blockly.BlockSvg;
    buttonNext: Blockly.BlockSvg;
  };
  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
    Blockly.defineBlocksWithJsonArray([
      {
        'type': 'input_statement',
        'message0': '%1 %2 %3 %4',
        'args0': [
          {
            'type': 'field_input',
            'name': 'NAME1',
            'text': 'default',
          },
          {
            'type': 'field_input',
            'name': 'NAME2',
            'text': 'default',
          },
          {
            'type': 'input_value',
            'name': 'NAME3',
          },
          {
            'type': 'input_statement',
            'name': 'NAME4',
          },
        ],
        'previousStatement': null,
        'nextStatement': null,
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'value_input',
        'message0': '%1',
        'args0': [
          {
            'type': 'input_value',
            'name': 'NAME',
          },
        ],
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'field_input',
        'message0': '%1',
        'args0': [
          {
            'type': 'field_input',
            'name': 'NAME',
            'text': 'default',
          },
        ],
        'output': null,
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'double_value_input',
        'message0': '%1 %2',
        'args0': [
          {
            'type': 'input_value',
            'name': 'NAME1',
          },
          {
            'type': 'input_value',
            'name': 'NAME2',
          },
        ],
      },
      {
        'type': 'top_connection',
        'message0': '',
        'previousStatement': null,
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'start_block',
        'message0': '',
        'nextStatement': null,
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'fields_and_input',
        'message0': '%1 hi %2 %3 %4',
        'args0': [
          {
            'type': 'field_input',
            'name': 'NAME',
            'text': 'default',
          },
          {
            'type': 'input_dummy',
          },
          {
            'type': 'field_input',
            'name': 'NAME',
            'text': 'default',
          },
          {
            'type': 'input_value',
            'name': 'NAME',
          },
        ],
        'previousStatement': null,
        'nextStatement': null,
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'two_fields',
        'message0': '%1 hi',
        'args0': [
          {
            'type': 'field_input',
            'name': 'NAME',
            'text': 'default',
          },
        ],
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'hidden_field',
        'message0': '%1 %2 %3',
        'args0': [
          {
            'type': 'field_input',
            'name': 'ONE',
            'text': 'default',
          },
          {
            'type': 'field_input',
            'name': 'TWO',
            'text': 'default',
          },
          {
            'type': 'field_input',
            'name': 'THREE',
            'text': 'default',
          },
        ],
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'fields_and_input2',
        'message0': '%1 %2 %3 %4 bye',
        'args0': [
          {
            'type': 'input_value',
            'name': 'NAME',
          },
          {
            'type': 'field_input',
            'name': 'NAME',
            'text': 'default',
          },
          {
            'type': 'input_value',
            'name': 'NAME',
          },
          {
            'type': 'input_statement',
            'name': 'NAME',
          },
        ],
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'dummy_input',
        'message0': 'Hello',
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'dummy_inputValue',
        'message0': 'Hello %1  %2',
        'args0': [
          {
            'type': 'input_dummy',
          },
          {
            'type': 'input_value',
            'name': 'NAME',
          },
        ],
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'output_next',
        'message0': '',
        'output': null,
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
        'nextStatement': null,
      },
      {
        'type': 'hidden_input',
        'message0': '%1 hi %2 %3 %4 %5 %6',
        'args0': [
          {
            'type': 'field_input',
            'name': 'ONE',
            'text': 'default',
          },
          {
            'type': 'input_dummy',
          },
          {
            'type': 'field_input',
            'name': 'TWO',
            'text': 'default',
          },
          {
            'type': 'input_value',
            'name': 'SECOND',
          },
          {
            'type': 'field_input',
            'name': 'THREE',
            'text': 'default',
          },
          {
            'type': 'input_value',
            'name': 'THIRD',
          },
        ],
        'previousStatement': null,
        'nextStatement': null,
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
      {
        'type': 'buttons',
        'message0': 'If %1 %2 Then %3 %4 more %5 %6 %7',
        'args0': [
          {
            'type': 'field_image',
            'name': 'BUTTON1',
            'src': 'https://www.gstatic.com/codesite/ph/images/star_on.gif',
            'width': 30,
            'height': 30,
            'alt': '*',
          },
          {
            'type': 'input_value',
            'name': 'VALUE1',
            'check': '',
          },
          {
            'type': 'field_image',
            'name': 'BUTTON2',
            'src': 'https://www.gstatic.com/codesite/ph/images/star_on.gif',
            'width': 30,
            'height': 30,
            'alt': '*',
          },
          {
            'type': 'input_dummy',
            'name': 'DUMMY1',
            'check': '',
          },
          {
            'type': 'input_value',
            'name': 'VALUE2',
            'check': '',
          },
          {
            'type': 'input_statement',
            'name': 'STATEMENT1',
            'check': 'Number',
          },
          {
            'type': 'field_image',
            'name': 'BUTTON3',
            'src': 'https://www.gstatic.com/codesite/ph/images/star_on.gif',
            'width': 30,
            'height': 30,
            'alt': '*',
          },
        ],
        'previousStatement': null,
        'nextStatement': null,
        'colour': 230,
        'tooltip': '',
        'helpUrl': '',
      },
    ]);
    workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
    const statementInput1 = workspace.newBlock('input_statement');
    const statementInput2 = workspace.newBlock('input_statement');
    const statementInput3 = workspace.newBlock('input_statement');
    const statementInput4 = workspace.newBlock('input_statement');
    const fieldWithOutput = workspace.newBlock('field_input');
    const doubleValueInput = workspace.newBlock('double_value_input');
    const valueInput = workspace.newBlock('value_input');

    assert.exists(statementInput2.previousConnection);
    statementInput1.nextConnection?.connect(statementInput2.previousConnection);
    assert.exists(fieldWithOutput.outputConnection);
    statementInput1.inputList[0].connection?.connect(
      fieldWithOutput.outputConnection,
    );
    assert.exists(statementInput3.previousConnection);
    statementInput2.inputList[1].connection?.connect(
      statementInput3.previousConnection,
    );

    const noNextConnection = workspace.newBlock('top_connection');
    const fieldAndInputs = workspace.newBlock('fields_and_input');
    const twoFields = workspace.newBlock('two_fields');
    const fieldAndInputs2 = workspace.newBlock('fields_and_input2');
    const noPrevConnection = workspace.newBlock('start_block');
    const hiddenField = workspace.newBlock('hidden_field');
    const hiddenInput = workspace.newBlock('hidden_input');

    hiddenField.inputList[0].fieldRow[1].setVisible(false);
    hiddenInput.inputList[1].setVisible(false);

    const dummyInput = workspace.newBlock('dummy_input');
    const dummyInputValue = workspace.newBlock('dummy_inputValue');
    const fieldWithOutput2 = workspace.newBlock('field_input');

    const secondBlock = workspace.newBlock('input_statement');
    const outputNextBlock = workspace.newBlock('output_next');

    const buttonBlock = workspace.newBlock('buttons', 'button_block');
    const buttonInput1 = workspace.newBlock('field_input', 'button_input1');
    const buttonInput2 = workspace.newBlock('field_input', 'button_input2');
    const buttonNext = workspace.newBlock('input_statement', 'button_next');
    assert.exists(buttonInput1.outputConnection);
    buttonBlock.inputList[0].connection?.connect(buttonInput1.outputConnection);
    assert.exists(buttonInput2.outputConnection);
    buttonBlock.inputList[2].connection?.connect(buttonInput2.outputConnection);
    assert.exists(buttonNext.previousConnection);
    buttonBlock.nextConnection?.connect(buttonNext.previousConnection);
    // Make buttons by adding a click handler
    const clickHandler = function () {
      return;
    };
    for (const fieldName of ['BUTTON1', 'BUTTON2', 'BUTTON3']) {
      const field = buttonBlock.getField(fieldName);
      assert.instanceOf(field, Blockly.FieldImage);
      field.setOnClickHandler(clickHandler);
    }

    blocks = {
      statementInput1,
      statementInput2,
      statementInput3,
      statementInput4,
      fieldWithOutput,
      valueInput,
      doubleValueInput,
      noNextConnection,
      fieldAndInputs,
      twoFields,
      fieldAndInputs2,
      noPrevConnection,
      hiddenField,
      hiddenInput,
      dummyInput,
      dummyInputValue,
      fieldWithOutput2,
      secondBlock,
      outputNextBlock,
      buttonBlock,
      buttonInput1,
      buttonInput2,
      buttonNext,
    };

    // Blocks have to be rendered for their connections
    // to be focusable.
    workspace.getAllBlocks().forEach((block) => {
      block.initSvg();
      block.render();
    });

    workspace.cleanUp();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  suite('Next', function () {
    test('fromPreviousToBlock', function () {
      const prevConnection = blocks.statementInput1.previousConnection;
      assert.exists(prevConnection);
      const nextNode = workspace.getNavigator().getNextSibling(prevConnection);
      assert.equal(nextNode, blocks.statementInput1);
    });
    test('fromBlockToNextBlock', function () {
      const nextNode = workspace
        .getNavigator()
        .getNextSibling(blocks.statementInput1);
      assert.equal(nextNode, blocks.statementInput2);
    });
    test('fromNextToPrevious', function () {
      const nextConnection = blocks.statementInput1.nextConnection;
      const prevConnection = blocks.statementInput2.previousConnection;
      assert.instanceOf(nextConnection, Blockly.RenderedConnection);
      const nextNode = workspace.getNavigator().getNextSibling(nextConnection);
      assert.equal(nextNode, prevConnection?.getSourceBlock());
    });
    test('fromInputToInput', function () {
      const input = blocks.doubleValueInput.inputList[0];
      const inputConnection = blocks.doubleValueInput.inputList[1].connection;
      assert.instanceOf(input.connection, Blockly.RenderedConnection);
      assert.instanceOf(inputConnection, Blockly.RenderedConnection);
      const nextNode = workspace
        .getNavigator()
        .getNextSibling(input.connection);
      assert.equal(nextNode, inputConnection);
    });
    test('fromInputToField', function () {
      const input = blocks.fieldAndInputs2.inputList[0];
      const field = blocks.fieldAndInputs2.inputList[1].fieldRow[0];
      assert.instanceOf(input.connection, Blockly.RenderedConnection);
      const nextNode = workspace
        .getNavigator()
        .getNextSibling(input.connection);
      assert.equal(nextNode, field);
    });
    test('fromInputToNull', function () {
      const input = blocks.fieldAndInputs2.inputList[2];
      assert.instanceOf(input.connection, Blockly.RenderedConnection);
      const nextNode = workspace
        .getNavigator()
        .getNextSibling(input.connection);
      assert.isNull(nextNode);
    });
    test('fromOutputToBlock', function () {
      const output = blocks.fieldWithOutput.outputConnection;
      assert.exists(output);
      const nextNode = workspace.getNavigator().getNextSibling(output);
      assert.equal(nextNode, blocks.fieldWithOutput);
    });
    test('fromFieldToNestedBlock', function () {
      const field = blocks.statementInput1.inputList[0].fieldRow[1];
      const nextNode = workspace.getNavigator().getNextSibling(field);
      assert.equal(nextNode, blocks.fieldWithOutput);
    });
    test('fromFieldToField', function () {
      const field = blocks.fieldAndInputs.inputList[0].fieldRow[0];
      const field2 = blocks.fieldAndInputs.inputList[1].fieldRow[0];
      const nextNode = workspace.getNavigator().getNextSibling(field);
      assert.equal(nextNode, field2);
    });
    test('fromFieldToNull', function () {
      const field = blocks.twoFields.inputList[0].fieldRow[0];
      const nextNode = workspace.getNavigator().getNextSibling(field);
      assert.isNull(nextNode);
    });
    test('skipsHiddenField', function () {
      const field = blocks.hiddenField.inputList[0].fieldRow[0];
      const field2 = blocks.hiddenField.inputList[0].fieldRow[2];
      const nextNode = workspace.getNavigator().getNextSibling(field);
      assert.equal(nextNode, field2);
    });
    test('skipsHiddenInput', function () {
      const field = blocks.hiddenInput.inputList[0].fieldRow[0];
      const nextNode = workspace.getNavigator().getNextSibling(field);
      assert.equal(nextNode, blocks.hiddenInput.inputList[2].fieldRow[0]);
    });
    test('from icon to icon', function () {
      blocks.statementInput1.setCommentText('test');
      blocks.statementInput1.setWarningText('test');
      const icons = blocks.statementInput1.getIcons();
      const nextNode = workspace.getNavigator().getNextSibling(icons[0]);
      assert.equal(nextNode, icons[1]);
    });
    test('from icon to field', function () {
      blocks.statementInput1.setCommentText('test');
      blocks.statementInput1.setWarningText('test');
      const icons = blocks.statementInput1.getIcons();
      const nextNode = workspace.getNavigator().getNextSibling(icons[1]);
      assert.equal(nextNode, blocks.statementInput1.inputList[0].fieldRow[0]);
    });
    test('from icon to null', function () {
      blocks.dummyInput.setCommentText('test');
      const icons = blocks.dummyInput.getIcons();
      const nextNode = workspace.getNavigator().getNextSibling(icons[0]);
      assert.isNull(nextNode);
    });
    test('fromBlockToFieldInNextInput', function () {
      const field = blocks.buttonBlock.getField('BUTTON2');
      const nextNode = workspace
        .getNavigator()
        .getNextSibling(blocks.buttonInput1);
      assert.equal(nextNode, field);
    });
    test('skipsChildrenOfCollapsedBlocks', function () {
      blocks.buttonBlock.setCollapsed(true);
      const nextNode = workspace
        .getNavigator()
        .getNextSibling(blocks.buttonBlock);
      assert.equal(nextNode, blocks.buttonNext);
    });
    test('fromFieldSkipsHiddenInputs', function () {
      blocks.buttonBlock.inputList[2].setVisible(false);
      blocks.buttonBlock.inputList[3].setVisible(false);
      const fieldStart = blocks.buttonBlock.getField('BUTTON2');
      const fieldEnd = blocks.buttonBlock.getField('BUTTON3');
      assert.exists(fieldStart);
      const nextNode = workspace.getNavigator().getNextSibling(fieldStart);
      assert.equal(nextNode, fieldEnd);
    });
  });

  suite('Previous', function () {
    test('fromPreviousToPriorBlock', function () {
      const prevConnection = blocks.statementInput2.previousConnection;
      assert.exists(prevConnection);
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(prevConnection);
      const nextConnection = blocks.statementInput1.nextConnection;
      assert.equal(prevNode, nextConnection?.getSourceBlock());
    });
    test('fromPreviousToInput', function () {
      const prevConnection = blocks.statementInput3.previousConnection;
      assert.exists(prevConnection);
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(prevConnection);
      assert.instanceOf(
        blocks.statementInput2.inputList[0].connection,
        Blockly.RenderedConnection,
      );
      assert.equal(prevNode, blocks.statementInput2.inputList[0].connection);
    });
    test('fromBlockToPrevious', function () {
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(blocks.statementInput2);
      const previousBlock = blocks.statementInput1;
      assert.equal(prevNode, previousBlock);
    });
    test('fromOutputBlockToPreviousField', function () {
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(blocks.fieldWithOutput);
      assert.equal(prevNode, [...blocks.statementInput1.getFields()][1]);
    });
    test('fromNextToBlock', function () {
      const nextConnection = blocks.statementInput1.nextConnection;
      assert.exists(nextConnection);
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(nextConnection);
      assert.equal(prevNode, blocks.statementInput1);
    });
    test('fromInputToField', function () {
      // Disconnect the block that was connected to the input we're testing,
      // because we only navigate to/from empty input connections (if they're
      // connected navigation targets the connected block, bypassing the
      // connection).
      blocks.fieldWithOutput.outputConnection?.disconnect();
      const input = blocks.statementInput1.inputList[0];
      assert.instanceOf(input.connection, Blockly.RenderedConnection);
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(input.connection);
      assert.equal(prevNode, input.fieldRow[1]);
    });
    test('fromInputToNull', function () {
      const input = blocks.fieldAndInputs2.inputList[0];
      assert.instanceOf(input.connection, Blockly.RenderedConnection);
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(input.connection);
      assert.isNull(prevNode);
    });
    test('fromInputToInput', function () {
      const input = blocks.doubleValueInput.inputList[1];
      const inputConnection = blocks.doubleValueInput.inputList[0].connection;
      assert.instanceOf(input.connection, Blockly.RenderedConnection);
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(input.connection);
      assert.instanceOf(inputConnection, Blockly.RenderedConnection);
      assert.equal(prevNode, inputConnection);
    });
    test('fromOutputToField', function () {
      const output = blocks.fieldWithOutput.outputConnection;
      assert.exists(output);
      const prevNode = workspace.getNavigator().getPreviousSibling(output);
      const field: Blockly.IFocusableNode | null =
        blocks.statementInput1.getField('NAME2');
      assert.equal(field, prevNode);
    });
    test('fromFieldToNull', function () {
      const field = blocks.statementInput1.inputList[0].fieldRow[0];
      const prevNode = workspace.getNavigator().getPreviousSibling(field);
      assert.isNull(prevNode);
    });
    test('fromFieldToInput', function () {
      const outputBlock = workspace.newBlock('field_input');
      assert.exists(outputBlock.outputConnection);
      blocks.fieldAndInputs2.inputList[0].connection?.connect(
        outputBlock.outputConnection,
      );

      const field = blocks.fieldAndInputs2.inputList[1].fieldRow[0];
      const prevNode = workspace.getNavigator().getPreviousSibling(field);
      assert.equal(prevNode, outputBlock);
    });
    test('fromFieldToField', function () {
      const field = blocks.fieldAndInputs.inputList[1].fieldRow[0];
      const field2 = blocks.fieldAndInputs.inputList[0].fieldRow[0];
      const prevNode = workspace.getNavigator().getPreviousSibling(field);
      assert.equal(prevNode, field2);
    });
    test('skipsHiddenField', function () {
      const field = blocks.hiddenField.inputList[0].fieldRow[2];
      const field2 = blocks.hiddenField.inputList[0].fieldRow[0];
      const prevNode = workspace.getNavigator().getPreviousSibling(field);
      assert.equal(prevNode, field2);
    });
    test('skipsHiddenInput', function () {
      const field = blocks.hiddenInput.inputList[2].fieldRow[0];
      const nextNode = workspace.getNavigator().getPreviousSibling(field);
      assert.equal(nextNode, blocks.hiddenInput.inputList[0].fieldRow[0]);
    });
    test('from icon to icon', function () {
      blocks.statementInput1.setCommentText('test');
      blocks.statementInput1.setWarningText('test');
      const icons = blocks.statementInput1.getIcons();
      const prevNode = workspace.getNavigator().getPreviousSibling(icons[1]);
      assert.equal(prevNode, icons[0]);
    });
    test('from field to icon', function () {
      blocks.statementInput1.setCommentText('test');
      blocks.statementInput1.setWarningText('test');
      const icons = blocks.statementInput1.getIcons();
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(blocks.statementInput1.inputList[0].fieldRow[0]);
      assert.equal(prevNode, icons[1]);
    });
    test('from icon to null', function () {
      blocks.dummyInput.setCommentText('test');
      const icons = blocks.dummyInput.getIcons();
      const prevNode = workspace.getNavigator().getPreviousSibling(icons[0]);
      assert.isNull(prevNode);
    });
    test('fromBlockToFieldInSameInput', function () {
      const field = blocks.buttonBlock.getField('BUTTON1');
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(blocks.buttonInput1);
      assert.equal(prevNode, field);
    });
    test('fromBlockToFieldInPrevInput', function () {
      const field = blocks.buttonBlock.getField('BUTTON2');
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(blocks.buttonInput2);
      assert.equal(prevNode, field);
    });
    test('skipsChildrenOfCollapsedBlocks', function () {
      blocks.buttonBlock.setCollapsed(true);
      const prevNode = workspace
        .getNavigator()
        .getPreviousSibling(blocks.buttonNext);
      assert.equal(prevNode, blocks.buttonBlock);
    });
    test('fromFieldSkipsHiddenInputs', function () {
      blocks.buttonBlock.inputList[2].setVisible(false);
      blocks.buttonBlock.inputList[3].setVisible(false);
      const fieldStart = blocks.buttonBlock.getField('BUTTON3');
      assert.exists(fieldStart);
      const fieldEnd = blocks.buttonBlock.getField('BUTTON2');
      const nextNode = workspace.getNavigator().getPreviousSibling(fieldStart);
      assert.equal(nextNode, fieldEnd);
    });
  });

  suite('In', function () {
    let emptyWorkspace: Blockly.WorkspaceSvg;

    setup(function () {
      emptyWorkspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
    });
    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, emptyWorkspace);
    });

    test('fromInputToNull', function () {
      const input = blocks.statementInput2.inputList[0];
      const connection = input.connection;
      assert.instanceOf(connection, Blockly.RenderedConnection);
      const inNode = workspace.getNavigator().getFirstChild(connection);
      assert.isNull(inNode);
    });
    test('fromBlockToInput', function () {
      const connection = blocks.valueInput.inputList[0].connection;
      const inNode = workspace.getNavigator().getFirstChild(blocks.valueInput);
      assert.instanceOf(connection, Blockly.RenderedConnection);
      assert.equal(inNode, connection);
    });
    test('fromBlockToField', function () {
      const inNode = workspace
        .getNavigator()
        .getFirstChild(blocks.statementInput1);
      const field = blocks.statementInput1.inputList[0].fieldRow[0];
      assert.equal(inNode, field);
    });
    test('fromBlockToNull_DummyInput', function () {
      const inNode = workspace.getNavigator().getFirstChild(blocks.dummyInput);
      assert.isNull(inNode);
    });
    test('fromBlockToInput_DummyInputValue', function () {
      const inNode = workspace
        .getNavigator()
        .getFirstChild(blocks.dummyInputValue);
      const connection = blocks.dummyInputValue.inputList[1].connection;
      assert.instanceOf(connection, Blockly.RenderedConnection);
      assert.equal(inNode, connection);
    });
    test('fromOuputToNull', function () {
      const output = blocks.fieldWithOutput.outputConnection;
      assert.exists(output);
      const inNode = workspace.getNavigator().getFirstChild(output);
      assert.isNull(inNode);
    });
    test('fromFieldToNull', function () {
      const field = blocks.statementInput1.inputList[0].fieldRow[0];
      const inNode = workspace.getNavigator().getFirstChild(field);
      assert.isNull(inNode);
    });
    test('fromWorkspaceToBlock', function () {
      const inNode = workspace.getNavigator().getFirstChild(workspace);
      assert.equal(inNode, workspace.getTopBlocks(true)[0]);
    });
    test('fromWorkspaceToNull', function () {
      const inNode = workspace.getNavigator().getFirstChild(emptyWorkspace);
      assert.isNull(inNode);
    });
    test('from block to icon', function () {
      blocks.dummyInput.setCommentText('test');
      const icons = blocks.dummyInput.getIcons();
      const inNode = workspace.getNavigator().getFirstChild(blocks.dummyInput);
      assert.equal(inNode, icons[0]);
    });
    test('from icon to null', function () {
      blocks.dummyInput.setCommentText('test');
      const icons = blocks.dummyInput.getIcons();
      const inNode = workspace.getNavigator().getFirstChild(icons[0]);
      assert.isNull(inNode);
    });
    test('skipsChildrenOfCollapsedBlocks', function () {
      blocks.buttonBlock.setCollapsed(true);
      const inNode = workspace.getNavigator().getFirstChild(blocks.buttonBlock);
      assert.isNull(inNode);
    });
    test('reachesClickableFieldOnCollapsedInput', function () {
      // Models a pattern where a clickable field is appended to
      // COLLAPSED_INPUT_NAME when the block collapses.
      const block = blocks.buttonBlock;
      block.setCollapsed(true);
      const input = block.getInput(Blockly.constants.COLLAPSED_INPUT_NAME);
      const expandButton = new Blockly.FieldImage(
        'https://www.gstatic.com/codesite/ph/images/star_on.gif',
        16,
        16,
        'expand',
        () => {},
      );
      input?.appendField(expandButton);

      const inNode = workspace.getNavigator().getInNode(block);
      assert.equal(inNode, expandButton);
    });
    test('skipsIconsHiddenWhenCollapsed', function () {
      // Comment icons are hidden when the block is collapsed, so they
      // should not be navigable.
      const block = blocks.statementInput1;
      block.setCommentText('comment');
      block.setCollapsed(true);
      assert.isNull(workspace.getNavigator().getInNode(block));
    });
    test('reachesIconsShownWhenCollapsed', function () {
      // Warning icons remain shown when the block is collapsed, so they
      // should still be navigable.
      const block = blocks.statementInput1;
      block.setWarningText('warning');
      block.setCollapsed(true);
      assert.equal(
        workspace.getNavigator().getInNode(block),
        block.getIcon(Blockly.icons.IconType.WARNING),
      );
    });
  });

  suite('Out', function () {
    setup(function () {
      const secondBlock = blocks.secondBlock;
      const outputNextBlock = blocks.outputNextBlock;
      assert.exists(secondBlock.previousConnection);
      blocks.noPrevConnection.nextConnection?.connect(
        secondBlock.previousConnection,
      );
      assert.exists(outputNextBlock.outputConnection);
      secondBlock.inputList[0]?.connection?.connect(
        outputNextBlock.outputConnection,
      );
    });

    test('fromInputToBlock', function () {
      const input = blocks.statementInput1.inputList[0];
      assert.instanceOf(input.connection, Blockly.RenderedConnection);
      const outNode = workspace.getNavigator().getParent(input.connection);
      assert.equal(outNode, blocks.statementInput1);
    });
    test('fromOutputToBlock', function () {
      const output = blocks.fieldWithOutput.outputConnection;
      assert.exists(output);
      const outNode = workspace.getNavigator().getParent(output);
      assert.equal(outNode, blocks.fieldWithOutput);
    });
    test('fromOutputToBlock', function () {
      const output = blocks.fieldWithOutput2.outputConnection;
      assert.exists(output);
      const outNode = workspace.getNavigator().getParent(output);
      assert.equal(outNode, blocks.fieldWithOutput2);
    });
    test('fromFieldToBlock', function () {
      const field = blocks.statementInput1.inputList[0].fieldRow[0];
      const outNode = workspace.getNavigator().getParent(field);
      assert.equal(outNode, blocks.statementInput1);
    });
    test('fromPreviousToBlock', function () {
      const previous = blocks.statementInput2.previousConnection;
      assert.exists(previous);
      const outNode = workspace.getNavigator().getParent(previous);
      assert.equal(outNode, blocks.statementInput2);
    });
    test('fromNextToBlock', function () {
      const next = blocks.statementInput2.nextConnection;
      assert.exists(next);
      const outNode = workspace.getNavigator().getParent(next);
      assert.equal(outNode, blocks.statementInput2);
    });
    test('fromNextToBlock_NoPreviousConnection', function () {
      const next = blocks.secondBlock.nextConnection;
      assert.exists(next);
      const outNode = workspace.getNavigator().getParent(next);
      assert.equal(outNode, blocks.secondBlock);
    });
    /**
     * This is where there is a block with both an output connection and a
     * next connection attached to an input.
     */
    test('fromNextToBlock_OutputAndPreviousConnection', function () {
      const next = blocks.outputNextBlock.nextConnection;
      assert.exists(next);
      const outNode = workspace.getNavigator().getParent(next);
      assert.equal(outNode, blocks.outputNextBlock);
    });
    test('fromBlockToWorkspace', function () {
      const outNode = workspace
        .getNavigator()
        .getParent(blocks.statementInput2);
      assert.equal(outNode, workspace);
    });
    test('fromBlockToEnclosingStatement', function () {
      const enclosingStatement = blocks.statementInput2;
      const outNode = workspace
        .getNavigator()
        .getParent(blocks.statementInput3);
      assert.equal(outNode, enclosingStatement);
    });
    test('fromTopBlockToWorkspace', function () {
      const outNode = workspace
        .getNavigator()
        .getParent(blocks.statementInput1);
      assert.equal(outNode, workspace);
    });
    test('fromOutputBlockToWorkspace', function () {
      const outNode = workspace
        .getNavigator()
        .getParent(blocks.fieldWithOutput2);
      assert.equal(outNode, workspace);
    });
    test('fromOutputNextBlockToWorkspace', function () {
      const inputConnection = blocks.secondBlock;
      const outNode = workspace
        .getNavigator()
        .getParent(blocks.outputNextBlock);
      assert.equal(outNode, inputConnection);
    });
    test('from icon to block', function () {
      blocks.dummyInput.setCommentText('test');
      const icons = blocks.dummyInput.getIcons();
      const outNode = workspace.getNavigator().getParent(icons[0]);
      assert.equal(outNode, blocks.dummyInput);
    });
  });
});
