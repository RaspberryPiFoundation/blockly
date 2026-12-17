/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {
  assertEventEquals,
  assertNthCallEventArgEquals,
  createChangeListenerSpy,
} from './test_helpers/events.js';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
  workspaceTeardown,
} from './test_helpers/setup_teardown.js';
import {assertVariableValues} from './test_helpers/variables.ts';

suite('Events', function () {
  let workspace: Blockly.Workspace;
  let clock: sinon.SinonFakeTimers;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    workspace = new Blockly.Workspace();
    Blockly.defineBlocksWithJsonArray([
      {
        'type': 'field_variable_test_block',
        'message0': '%1',
        'args0': [
          {
            'type': 'field_variable',
            'name': 'VAR',
            'variable': 'item',
          },
        ],
      },
      {
        'type': 'simple_test_block',
        'message0': 'simple test block',
      },
      {
        'type': 'inputs_test_block',
        'message0': 'first %1 second %2',
        'args0': [
          {
            'type': 'input_statement',
            'name': 'STATEMENT1',
          },
          {
            'type': 'input_statement',
            'name': 'STATEMENT2',
          },
        ],
      },
      {
        'type': 'statement_test_block',
        'message0': '',
        'previousStatement': null,
        'nextStatement': null,
      },
    ]);
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  function createSimpleTestBlock(
    workspace: Blockly.WorkspaceSvg,
    blockId?: string,
  ): Blockly.BlockSvg;
  function createSimpleTestBlock(
    workspace: Blockly.Workspace,
    blockId?: string,
  ): Blockly.Block;
  function createSimpleTestBlock(
    workspace: Blockly.Workspace,
    blockId?: string,
  ) {
    // Disable events while constructing the block: this is a test of the
    // Blockly.Event constructors, not the block constructors.
    // Set the group id to avoid an extra call to genUid.
    Blockly.Events.disable();
    let block;
    try {
      Blockly.Events.setGroup('unused');
      block = workspace.newBlock('simple_test_block', blockId);
    } finally {
      Blockly.Events.setGroup(false);
    }
    Blockly.Events.enable();
    return block;
  }

  suite('Constructors', function () {
    test('UI event without block', function () {
      const event = new Blockly.Events.UiBase(workspace.id);
      assertEventEquals(
        event,
        '',
        workspace.id,
        null,
        {
          'recordUndo': false,
          'group': '',
        },
        true,
      );
    });

    test('Click without block', function () {
      const event = new Blockly.Events.Click(
        null,
        workspace.id,
        Blockly.Events.ClickTarget.WORKSPACE,
      );
      assertEventEquals(
        event,
        Blockly.Events.CLICK,
        workspace.id,
        null,
        {
          'targetType': 'workspace',
          'recordUndo': false,
          'group': '',
        },
        true,
      );
    });

    suite('With simple blocks', function () {
      let block: Blockly.Block;
      let TEST_BLOCK_ID: string;
      setup(function () {
        block = createSimpleTestBlock(workspace);
        TEST_BLOCK_ID = block.id;
      });

      test('Block base', function () {
        const event = new Blockly.Events.BlockBase(block);
        assertEventEquals(event, '', workspace.id, TEST_BLOCK_ID, {
          'recordUndo': true,
          'group': '',
        });
      });

      test('Block create', function () {
        const event = new Blockly.Events.BlockCreate(block);
        assertEventEquals(
          event,
          Blockly.Events.BLOCK_CREATE,
          workspace.id,
          TEST_BLOCK_ID,
          {
            'recordUndo': true,
            'group': '',
          },
        );
      });

      test('Block delete', function () {
        const event = new Blockly.Events.BlockDelete(block);
        assertEventEquals(
          event,
          Blockly.Events.BLOCK_DELETE,
          workspace.id,
          TEST_BLOCK_ID,
          {
            'recordUndo': true,
            'group': '',
          },
        );
      });

      test('Click with block', function () {
        const TEST_GROUP_ID = 'testGroup';
        Blockly.Events.setGroup(TEST_GROUP_ID);
        const event = new Blockly.Events.Click(
          block,
          null,
          Blockly.Events.ClickTarget.BLOCK,
        );
        Blockly.Events.setGroup(false);
        assertEventEquals(
          event,
          Blockly.Events.CLICK,
          workspace.id,
          TEST_BLOCK_ID,
          {
            'targetType': 'block',
            'recordUndo': false,
            'group': TEST_GROUP_ID,
          },
          true,
        );
      });

      suite('Block Move', function () {
        test('by coordinate', function () {
          const coordinate = new Blockly.utils.Coordinate(3, 4);
          block.moveBy(3, 4);

          const event = new Blockly.Events.BlockMove(block);
          assertEventEquals(
            event,
            Blockly.Events.BLOCK_MOVE,
            workspace.id,
            TEST_BLOCK_ID,
            {
              'oldParentId': undefined,
              'oldInputName': undefined,
              'oldCoordinate': coordinate,
              'recordUndo': true,
              'group': '',
            },
          );
        });

        test('by parent', function () {
          const parentBlock = workspace.newBlock('logic_negate');
          const childBlock = workspace.newBlock('logic_negate');
          const parentId = parentBlock.id;
          assert.exists(childBlock.outputConnection);
          parentBlock
            .getInput('BOOL')
            ?.connection?.connect(childBlock.outputConnection);
          parentBlock.moveBy(3, 4);
          const event = new Blockly.Events.BlockMove(childBlock);
          assertEventEquals(
            event,
            Blockly.Events.BLOCK_MOVE,
            workspace.id,
            childBlock.id,
            {
              'oldParentId': parentId,
              'oldInputName': 'BOOL',
              'oldCoordinate': undefined,
              'recordUndo': true,
              'group': '',
            },
          );
        });
      });
    });

    suite('With shadow blocks', function () {
      let block: Blockly.Block;
      let TEST_BLOCK_ID: string;
      setup(function () {
        block = createSimpleTestBlock(workspace);
        block.setShadow(true);
        TEST_BLOCK_ID = block.id;
      });

      test('Block base', function () {
        const event = new Blockly.Events.BlockBase(block);
        assertEventEquals(event, '', workspace.id, TEST_BLOCK_ID, {
          'varId': undefined,
          'recordUndo': true,
          'group': '',
        });
      });

      test('Block change', function () {
        const event = new Blockly.Events.BlockChange(
          block,
          'field',
          'FIELD_NAME',
          'old',
          'new',
        );
        assertEventEquals(
          event,
          Blockly.Events.BLOCK_CHANGE,
          workspace.id,
          TEST_BLOCK_ID,
          {
            'varId': undefined,
            'element': 'field',
            'name': 'FIELD_NAME',
            'oldValue': 'old',
            'newValue': 'new',
            'recordUndo': true,
            'group': '',
          },
        );
      });

      test('Block create', function () {
        const event = new Blockly.Events.BlockCreate(block);
        assertEventEquals(
          event,
          Blockly.Events.BLOCK_CREATE,
          workspace.id,
          TEST_BLOCK_ID,
          {
            'recordUndo': false,
            'group': '',
          },
        );
      });

      test('Block delete', function () {
        const event = new Blockly.Events.BlockDelete(block);
        assertEventEquals(
          event,
          Blockly.Events.BLOCK_DELETE,
          workspace.id,
          TEST_BLOCK_ID,
          {
            'recordUndo': false,
            'group': '',
          },
        );
      });

      test('Block move', function () {
        const parentBlock = workspace.newBlock('logic_negate');
        const parentId = parentBlock.id;
        parentBlock
          .getInput('BOOL')
          ?.connection?.setShadowState({type: 'logic_negate'});
        const childBlock = parentBlock
          .getInput('BOOL')
          ?.connection?.targetConnection?.getSourceBlock();
        assert.exists(childBlock);
        parentBlock.moveBy(3, 4);
        const event = new Blockly.Events.BlockMove(childBlock);
        assertEventEquals(
          event,
          Blockly.Events.BLOCK_MOVE,
          workspace.id,
          childBlock.id,
          {
            'oldParentId': parentId,
            'oldInputName': 'BOOL',
            'oldCoordinate': undefined,
            'recordUndo': false,
            'group': '',
          },
        );
      });
    });

    suite('With variable getter blocks', function () {
      let block: Blockly.Block;
      let TEST_BLOCK_ID: string;
      setup(function () {
        // Disabling events when creating a block with variable can cause issues
        // at workspace dispose.
        block = new Blockly.Block(workspace, 'field_variable_test_block');
        TEST_BLOCK_ID = block.id;
      });

      test('Block change', function () {
        const event = new Blockly.Events.BlockChange(
          block,
          'field',
          'VAR',
          'id1',
          'id2',
        );
        assertEventEquals(
          event,
          Blockly.Events.BLOCK_CHANGE,
          workspace.id,
          TEST_BLOCK_ID,
          {
            'element': 'field',
            'name': 'VAR',
            'oldValue': 'id1',
            'newValue': 'id2',
            'recordUndo': true,
            'group': '',
          },
        );
      });
    });
  });

  suite('Serialization', function () {
    let renderedWorkspace: Blockly.WorkspaceSvg;
    setup(function () {
      renderedWorkspace = Blockly.inject('blocklyDiv', {
        ...DEFAULT_INJECT_OPTIONS,
      });
    });

    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, renderedWorkspace);
    });

    const safeStringify = (json: object) => {
      const cache: object[] = [];
      return JSON.stringify(json, (key, value) => {
        if (typeof value == 'object' && value != null) {
          if (cache.includes(value)) {
            // Discard duplicate reference.
            return undefined;
          }
          cache.push(value);
          return value;
        }
        return value;
      });
    };

    type EventClass = new (...args: any[]) => Blockly.Events.Abstract;

    /**
     * Objects the test cases build their events from. Each suite's setup only
     * populates the ones its own test cases read.
     */
    interface JsonTestFixture {
      workspace: Blockly.WorkspaceSvg;
      block: Blockly.BlockSvg;
      shadowBlock: Blockly.BlockSvg;
      variable: Blockly.IVariableModel<Blockly.IVariableState>;
      comment: Blockly.comments.RenderedWorkspaceComment;
    }

    interface JsonTestCase<C extends EventClass = EventClass> {
      title: string;
      class: C;
      getArgs: (fixture: JsonTestFixture) => [...ConstructorParameters<C>];
      getExpectedJson: (fixture: JsonTestFixture) => object;
    }

    interface JsonTestSuite {
      title: string;
      testCases: JsonTestCase[];
      setup: (fixture: JsonTestFixture) => void;
    }

    /**
     * Identity function that infers C for each test case individually, so
     * getArgs is checked against that event class's constructor rather than
     * against any[].
     */
    function jsonTestCase<C extends EventClass>(testCase: JsonTestCase<C>) {
      return testCase;
    }

    const variableEventTestCases: JsonTestCase[] = [
      jsonTestCase({
        title: 'Var create',
        class: Blockly.Events.VarCreate,
        getArgs: (fixture) => [fixture.variable],
        getExpectedJson: () => ({
          type: 'var_create',
          group: '',
          varId: 'id1',
          varType: 'type1',
          varName: 'name1',
        }),
      }),
      jsonTestCase({
        title: 'Var delete',
        class: Blockly.Events.VarDelete,
        getArgs: (fixture) => [fixture.variable],
        getExpectedJson: () => ({
          type: 'var_delete',
          group: '',
          varId: 'id1',
          varType: 'type1',
          varName: 'name1',
        }),
      }),
      jsonTestCase({
        title: 'Var rename',
        class: Blockly.Events.VarRename,
        getArgs: (fixture) => [fixture.variable, 'name2'],
        getExpectedJson: () => ({
          type: 'var_rename',
          group: '',
          varId: 'id1',
          oldName: 'name1',
          newName: 'name2',
        }),
      }),
    ];
    const uiEventTestCases: JsonTestCase[] = [
      jsonTestCase({
        title: 'Bubble open',
        class: Blockly.Events.BubbleOpen,
        getArgs: (fixture) => [
          fixture.block,
          true,
          Blockly.Events.BubbleType.MUTATOR,
        ],
        getExpectedJson: (fixture) => ({
          type: 'bubble_open',
          group: '',
          isOpen: true,
          bubbleType: 'mutator',
          blockId: fixture.block.id,
        }),
      }),
      jsonTestCase({
        title: 'Block click',
        class: Blockly.Events.Click,
        getArgs: (fixture) => [
          fixture.block,
          null,
          Blockly.Events.ClickTarget.BLOCK,
        ],
        getExpectedJson: (fixture) => ({
          type: 'click',
          group: '',
          targetType: 'block',
          blockId: fixture.block.id,
        }),
      }),
      jsonTestCase({
        title: 'Workspace click',
        class: Blockly.Events.Click,
        getArgs: (fixture) => [
          null,
          fixture.workspace.id,
          Blockly.Events.ClickTarget.WORKSPACE,
        ],
        getExpectedJson: () => ({
          type: 'click',
          group: '',
          targetType: 'workspace',
        }),
      }),
      jsonTestCase({
        title: 'Drag start',
        class: Blockly.Events.BlockDrag,
        getArgs: (fixture) => [fixture.block, true, [fixture.block]],
        getExpectedJson: (fixture) => ({
          type: 'drag',
          group: '',
          isStart: true,
          blockId: fixture.block.id,
          blocks: [fixture.block],
        }),
      }),
      jsonTestCase({
        title: 'Drag end',
        class: Blockly.Events.BlockDrag,
        getArgs: (fixture) => [fixture.block, false, [fixture.block]],
        getExpectedJson: (fixture) => ({
          type: 'drag',
          group: '',
          isStart: false,
          blockId: fixture.block.id,
          blocks: [fixture.block],
        }),
      }),
      jsonTestCase({
        title: 'Field Edit Intermediate Change',
        class: Blockly.Events.BlockFieldIntermediateChange,
        getArgs: (fixture) => [fixture.block, 'test', 'old value', 'new value'],
        getExpectedJson: (fixture) => ({
          type: 'block_field_intermediate_change',
          group: '',
          blockId: fixture.block.id,
          name: 'test',
          oldValue: 'old value',
          newValue: 'new value',
        }),
      }),
      jsonTestCase({
        title: 'Selected',
        class: Blockly.Events.Selected,
        getArgs: (fixture) => [null, fixture.block.id, fixture.workspace.id],
        getExpectedJson: (fixture) => ({
          type: 'selected',
          group: '',
          newElementId: fixture.block.id,
        }),
      }),
      jsonTestCase({
        title: 'Selected (deselect)',
        class: Blockly.Events.Selected,
        getArgs: (fixture) => [fixture.block.id, null, fixture.workspace.id],
        getExpectedJson: (fixture) => ({
          type: 'selected',
          group: '',
          oldElementId: fixture.block.id,
        }),
      }),
      jsonTestCase({
        title: 'Theme Change',
        class: Blockly.Events.ThemeChange,
        getArgs: (fixture) => ['classic', fixture.workspace.id],
        getExpectedJson: () => ({
          type: 'theme_change',
          group: '',
          themeName: 'classic',
        }),
      }),
      jsonTestCase({
        title: 'Toolbox item select',
        class: Blockly.Events.ToolboxItemSelect,
        getArgs: (fixture) => ['Math', 'Loops', fixture.workspace.id],
        getExpectedJson: () => ({
          type: 'toolbox_item_select',
          group: '',
          oldItem: 'Math',
          newItem: 'Loops',
        }),
      }),
      jsonTestCase({
        title: 'Toolbox item select (no previous)',
        class: Blockly.Events.ToolboxItemSelect,
        getArgs: (fixture) => [null, 'Loops', fixture.workspace.id],
        getExpectedJson: () => ({
          type: 'toolbox_item_select',
          group: '',
          newItem: 'Loops',
        }),
      }),
      jsonTestCase({
        title: 'Toolbox item select (deselect)',
        class: Blockly.Events.ToolboxItemSelect,
        getArgs: (fixture) => ['Math', null, fixture.workspace.id],
        getExpectedJson: () => ({
          type: 'toolbox_item_select',
          group: '',
          oldItem: 'Math',
        }),
      }),
      jsonTestCase({
        title: 'Trashcan open',
        class: Blockly.Events.TrashcanOpen,
        getArgs: (fixture) => [true, fixture.workspace.id],
        getExpectedJson: () => ({
          type: 'trashcan_open',
          group: '',
          isOpen: true,
        }),
      }),
      jsonTestCase({
        title: 'Viewport change',
        class: Blockly.Events.ViewportChange,
        getArgs: (fixture) => [2.666, 1.333, 1.2, fixture.workspace.id, 1],
        getExpectedJson: () => ({
          type: 'viewport_change',
          group: '',
          viewTop: 2.666,
          viewLeft: 1.333,
          scale: 1.2,
          oldScale: 1,
        }),
      }),
      jsonTestCase({
        title: 'Viewport change (0,0)',
        class: Blockly.Events.ViewportChange,
        getArgs: (fixture) => [0, 0, 1.2, fixture.workspace.id, 1],
        getExpectedJson: () => ({
          type: 'viewport_change',
          group: '',
          viewTop: 0,
          viewLeft: 0,
          scale: 1.2,
          oldScale: 1,
        }),
      }),
    ];
    const blockEventTestCases: JsonTestCase[] = [
      jsonTestCase({
        title: 'Block change',
        class: Blockly.Events.BlockChange,
        getArgs: (fixture) => [fixture.block, 'collapsed', null, false, true],
        getExpectedJson: (fixture) => ({
          type: 'change',
          group: '',
          blockId: fixture.block.id,
          element: 'collapsed',
          oldValue: false,
          newValue: true,
        }),
      }),
      jsonTestCase({
        title: 'Block create',
        class: Blockly.Events.BlockCreate,
        getArgs: (fixture) => [fixture.block],
        getExpectedJson: (fixture) => ({
          type: 'create',
          group: '',
          blockId: fixture.block.id,
          ids: [fixture.block.id],
          json: {
            'type': 'simple_test_block',
            'id': 'testBlockId1',
            'x': 0,
            'y': 0,
          },
        }),
      }),
      jsonTestCase({
        title: 'Block create (shadow)',
        class: Blockly.Events.BlockCreate,
        getArgs: (fixture) => [fixture.shadowBlock],
        getExpectedJson: (fixture) => ({
          type: 'create',
          group: '',
          blockId: fixture.shadowBlock.id,
          ids: [fixture.shadowBlock.id],
          json: {
            'type': 'simple_test_block',
            'id': 'testBlockId2',
            'x': 0,
            'y': 0,
          },
          recordUndo: false,
        }),
      }),
      jsonTestCase({
        title: 'Block delete',
        class: Blockly.Events.BlockDelete,
        getArgs: (fixture) => [fixture.block],
        getExpectedJson: (fixture) => ({
          type: 'delete',
          group: '',
          blockId: fixture.block.id,
          ids: [fixture.block.id],
          wasShadow: false,
          oldJson: {
            'type': 'simple_test_block',
            'id': 'testBlockId1',
            'x': 0,
            'y': 0,
          },
        }),
      }),
      jsonTestCase({
        title: 'Block delete (shadow)',
        class: Blockly.Events.BlockDelete,
        getArgs: (fixture) => [fixture.shadowBlock],
        getExpectedJson: (fixture) => ({
          type: 'delete',
          group: '',
          blockId: fixture.shadowBlock.id,
          ids: [fixture.shadowBlock.id],
          wasShadow: true,
          oldJson: {
            'type': 'simple_test_block',
            'id': 'testBlockId2',
            'x': 0,
            'y': 0,
          },
          recordUndo: false,
        }),
      }),
      jsonTestCase({
        title: 'Block move',
        class: Blockly.Events.BlockMove,
        getArgs: (fixture) => [fixture.block],
        getExpectedJson: (fixture) => ({
          type: 'move',
          group: '',
          blockId: fixture.block.id,
          oldCoordinate: '0, 0',
        }),
      }),
      jsonTestCase({
        title: 'Block move (shadow)',
        class: Blockly.Events.BlockMove,
        getArgs: (fixture) => [fixture.shadowBlock],
        getExpectedJson: (fixture) => ({
          type: 'move',
          group: '',
          blockId: fixture.shadowBlock.id,
          oldCoordinate: '0, 0',
          recordUndo: false,
        }),
      }),
    ];
    const workspaceCommentEventTestCases: JsonTestCase[] = [
      jsonTestCase({
        title: 'Comment change',
        class: Blockly.Events.CommentChange,
        getArgs: (fixture) => [fixture.comment, 'bar', 'foo'],
        getExpectedJson: (fixture) => ({
          type: 'comment_change',
          group: '',
          commentId: fixture.comment.id,
          oldContents: 'bar',
          newContents: 'foo',
        }),
      }),
      jsonTestCase({
        title: 'Comment create',
        class: Blockly.Events.CommentCreate,
        getArgs: (fixture) => [fixture.comment],
        getExpectedJson: (fixture) => ({
          type: 'comment_create',
          group: '',
          commentId: fixture.comment.id,
          json: {
            height: 100,
            width: 120,
            id: 'comment id',
            x: 0,
            y: 0,
            text: 'test text',
          },
        }),
      }),
      jsonTestCase({
        title: 'Comment delete',
        class: Blockly.Events.CommentDelete,
        getArgs: (fixture) => [fixture.comment],
        getExpectedJson: (fixture) => ({
          type: 'comment_delete',
          group: '',
          commentId: fixture.comment.id,
          json: {
            height: 100,
            width: 120,
            id: 'comment id',
            x: 0,
            y: 0,
            text: 'test text',
          },
        }),
      }),
      jsonTestCase({
        title: 'Comment drag start',
        class: Blockly.Events.CommentDrag,
        getArgs: (fixture) => [fixture.comment, true],
        getExpectedJson: (fixture) => ({
          type: 'comment_drag',
          group: '',
          isStart: true,
          commentId: fixture.comment.id,
        }),
      }),
      jsonTestCase({
        title: 'Comment drag end',
        class: Blockly.Events.CommentDrag,
        getArgs: (fixture) => [fixture.comment, false],
        getExpectedJson: (fixture) => ({
          type: 'comment_drag',
          group: '',
          isStart: false,
          commentId: fixture.comment.id,
        }),
      }),
    ];
    const testSuites: JsonTestSuite[] = [
      {
        title: 'Variable events',
        testCases: variableEventTestCases,
        setup: (fixture) => {
          fixture.variable = fixture.workspace
            .getVariableMap()
            .createVariable('name1', 'type1', 'id1');
        },
      },
      {
        title: 'UI events',
        testCases: uiEventTestCases,
        setup: (fixture) => {
          fixture.block = createSimpleTestBlock(fixture.workspace);
        },
      },
      {
        title: 'Block events',
        testCases: blockEventTestCases,
        setup: (fixture) => {
          fixture.block = createSimpleTestBlock(
            fixture.workspace,
            'testBlockId1',
          );
          fixture.shadowBlock = createSimpleTestBlock(
            fixture.workspace,
            'testBlockId2',
          );
          fixture.shadowBlock.setShadow(true);
        },
      },
      {
        title: 'WorkspaceComment events',
        testCases: workspaceCommentEventTestCases,
        setup: (fixture) => {
          fixture.comment = new Blockly.comments.RenderedWorkspaceComment(
            fixture.workspace,
            'comment id',
          );
          fixture.comment.setText('test text');
        },
      },
    ];
    testSuites.forEach((testSuite) => {
      suite(testSuite.title, function () {
        let fixture: JsonTestFixture;
        setup(function () {
          // Only workspace is common to every suite; testSuite.setup fills in
          // the rest of what its own test cases need.
          fixture = {workspace: renderedWorkspace} as JsonTestFixture;
          testSuite.setup(fixture);
        });
        suite('fromJson', function () {
          testSuite.testCases.forEach((testCase) => {
            test(testCase.title, function () {
              const event = new testCase.class(...testCase.getArgs(fixture));
              const json = event.toJson();
              const event2 = Blockly.Events.fromJson(json, workspace);

              assert.equal(safeStringify(event2.toJson()), safeStringify(json));
            });
          });
        });
        suite('toJson', function () {
          testSuite.testCases.forEach((testCase) => {
            test(testCase.title, function () {
              const event = new testCase.class(...testCase.getArgs(fixture));
              const json = event.toJson();
              const expectedJson = testCase.getExpectedJson(fixture);

              assert.equal(safeStringify(json), safeStringify(expectedJson));
            });
          });
        });
      });
    });
  });

  suite('Variable events', function () {
    let variableMap: Blockly.IVariableMap<
      Blockly.IVariableModel<Blockly.IVariableState>
    >;
    let variable: Blockly.IVariableModel<Blockly.IVariableState>;
    setup(function () {
      variableMap = workspace.getVariableMap();
      variable = variableMap.createVariable('name1', 'type1', 'id1');
    });

    /**
     * Check if a variable with the given values exists.
     *
     * @param variableMap The variableMap
     *     the checked variable belongs to.
     * @param name The expected name of the variable.
     * @param type The expected type of the variable.
     * @param id The expected id of the variable.
     */
    function checkVariableValues(
      variableMap: Blockly.IVariableMap<
        Blockly.IVariableModel<Blockly.IVariableState>
      >,
      name: string,
      type: string,
      id: string,
    ) {
      const variable = variableMap.getVariableById(id);
      assert.exists(variable);
      assert.equal(name, variable.getName());
      assert.equal(type, variable.getType());
      assert.equal(id, variable.getId());
    }

    suite('Constructors', function () {
      test('Var base', function () {
        const event = new Blockly.Events.VarBase(variable);
        assertEventEquals(event, '', workspace.id, null, {
          'varId': 'id1',
          'recordUndo': true,
          'group': '',
        });
      });

      test('Var create', function () {
        const event = new Blockly.Events.VarCreate(variable);
        assertEventEquals(
          event,
          Blockly.Events.VAR_CREATE,
          workspace.id,
          null,
          {
            'varId': 'id1',
            'varType': 'type1',
            'varName': 'name1',
            'recordUndo': true,
            'group': '',
          },
        );
      });

      test('Var delete', function () {
        const event = new Blockly.Events.VarDelete(variable);
        assertEventEquals(
          event,
          Blockly.Events.VAR_DELETE,
          workspace.id,
          null,
          {
            'varId': 'id1',
            'varType': 'type1',
            'varName': 'name1',
            'recordUndo': true,
            'group': '',
          },
        );
      });

      test('Var rename', function () {
        const event = new Blockly.Events.VarRename(variable, 'name2');
        assertEventEquals(
          event,
          Blockly.Events.VAR_RENAME,
          workspace.id,
          null,
          {
            'varId': 'id1',
            'oldName': 'name1',
            'newName': 'name2',
            'recordUndo': true,
            'group': '',
          },
        );
      });
    });

    suite('Run Forward', function () {
      test('Var create', function () {
        const json = {
          type: 'var_create',
          varId: 'id2',
          varType: 'type2',
          varName: 'name2',
        };
        const event = Blockly.Events.fromJson(json, workspace);
        const x = variableMap.getVariableById('id2');
        assert.isNull(x);
        event.run(true);
        assertVariableValues(workspace, 'name2', 'type2', 'id2');
      });

      test('Var delete', function () {
        const event = new Blockly.Events.VarDelete(variable);
        assert.isNotNull(variableMap.getVariableById('id1'));
        event.run(true);
        assert.isNull(variableMap.getVariableById('id1'));
      });

      test('Var rename', function () {
        const event = new Blockly.Events.VarRename(variable, 'name2');
        event.run(true);
        assert.isNull(variableMap.getVariable('name1'));
        checkVariableValues(variableMap, 'name2', 'type1', 'id1');
      });
    });
    suite('Run Backward', function () {
      test('Var create', function () {
        const event = new Blockly.Events.VarCreate(variable);
        assert.isNotNull(variableMap.getVariableById('id1'));
        event.run(false);
      });

      test('Var delete', function () {
        const json = {
          type: 'var_delete',
          varId: 'id2',
          varType: 'type2',
          varName: 'name2',
        };
        const event = Blockly.Events.fromJson(json, workspace);
        assert.isNull(variableMap.getVariableById('id2'));
        event.run(false);
        assertVariableValues(variableMap, 'name2', 'type2', 'id2');
      });

      test('Var rename', function () {
        const event = new Blockly.Events.VarRename(variable, 'name2');
        event.run(false);
        assert.isNull(variableMap.getVariable('name2'));
        checkVariableValues(variableMap, 'name1', 'type1', 'id1');
      });
    });
  });

  suite('Event firing and reordering', function () {
    function newDisconnectEvent(
      parent: Blockly.Block,
      child: Blockly.Block,
      inputName: string,
      workspaceId: string,
    ) {
      const event = new Blockly.Events.BlockMove(child);
      event.workspaceId = workspaceId;
      event.oldParentId = parent.id;
      event.oldInputName = inputName;
      event.oldCoordinate = undefined;
      event.newParentId = undefined;
      event.newInputName = undefined;
      event.newCoordinate = new Blockly.utils.Coordinate(0, 0);
      return event;
    }

    function newConnectEvent(
      parent: Blockly.Block,
      child: Blockly.Block,
      inputName: string,
      workspaceId: string,
    ) {
      const event = new Blockly.Events.BlockMove(child);
      event.workspaceId = workspaceId;
      event.oldParentId = undefined;
      event.oldInputName = undefined;
      event.oldCoordinate = new Blockly.utils.Coordinate(0, 0);
      event.newParentId = parent.id;
      event.newInputName = inputName;
      event.newCoordinate = undefined;
      return event;
    }

    function newMutationEvent(block: Blockly.Block, workspaceId: string) {
      const event = new Blockly.Events.BlockChange(block);
      event.workspaceId = workspaceId;
      event.element = 'mutation';
      event.oldValue = 'foo';
      event.newValue = 'bar';
      return event;
    }

    const eventListener = sinon.spy();

    setup(function () {
      workspace.addChangeListener(eventListener);
    });

    teardown(function () {
      workspace.removeChangeListener(eventListener);
      eventListener.resetHistory();
    });

    test('Events are fired', function () {
      // Disable events during block creation to avoid firing BlockCreate
      // events.
      Blockly.Events.disable();
      const block = workspace.newBlock('simple_test_block', '1');
      Blockly.Events.enable();

      assert.equal(eventListener.callCount, 0);
      const events = [
        new Blockly.Events.BlockCreate(block),
        new Blockly.Events.BlockMove(block),
        new Blockly.Events.Click(block),
      ];
      events.forEach((e) => Blockly.Events.fire(e));
      clock.runAll();

      assert.equal(eventListener.callCount, events.length, 'Fired event count');
      for (let i = 0; i < events.length; i++) {
        assert.equal(
          eventListener.getCall(i).args[0],
          events[i],
          `Fired event ${i}`,
        );
      }
    });

    test('BlockChange event reordered', function () {
      Blockly.Events.disable();
      const parent = workspace.newBlock('inputs_test_block', 'parent');
      const child1 = workspace.newBlock('statement_test_block', 'child1');
      const child2 = workspace.newBlock('statement_test_block', 'child2');
      Blockly.Events.enable();

      assert.equal(eventListener.callCount, 0);
      const events = [
        newDisconnectEvent(parent, child1, 'STATEMENT1', workspace.id),
        newDisconnectEvent(parent, child2, 'STATEMENT2', workspace.id),
        newConnectEvent(parent, child1, 'STATEMENT1', workspace.id),
        newConnectEvent(parent, child2, 'STATEMENT2', workspace.id),
        newMutationEvent(parent, workspace.id),
      ];
      events.forEach((e) => Blockly.Events.fire(e));
      clock.runAll();

      assert.equal(eventListener.callCount, events.length, 'Fired event count');
      assert.equal(
        eventListener.getCall(0).args[0],
        events[0],
        'Fired event 0',
      );
      assert.equal(
        eventListener.getCall(1).args[0],
        events[1],
        'Fired event 1',
      );
      assert.equal(
        eventListener.getCall(2).args[0],
        events[4],
        'Fired event 2',
      );
      assert.equal(
        eventListener.getCall(3).args[0],
        events[2],
        'Fired event 3',
      );
      assert.equal(
        eventListener.getCall(4).args[0],
        events[3],
        'Fired event 4',
      );
    });

    test('BlockChange event for other workspace not reordered', function () {
      const workspace2 = new Blockly.Workspace();
      workspace2.addChangeListener(eventListener);

      Blockly.Events.disable();
      const parent = workspace.newBlock('inputs_test_block', 'parent');
      const child = workspace.newBlock('statement_test_block', 'child');
      const child2 = workspace.newBlock('statement_test_block', 'child2');
      Blockly.Events.enable();

      assert.equal(eventListener.callCount, 0);
      const events = [
        newDisconnectEvent(parent, child, 'STATEMENT1', workspace.id),
        newConnectEvent(parent, child2, 'STATEMENT1', workspace.id),
        newMutationEvent(parent, workspace2.id),
      ];
      events.forEach((e) => Blockly.Events.fire(e));
      clock.runAll();

      assert.equal(eventListener.callCount, events.length, 'Fired event count');
      for (let i = 0; i < events.length; i++) {
        assert.equal(
          eventListener.getCall(i).args[0],
          events[i],
          `Fired event ${i}`,
        );
      }

      workspace2.removeChangeListener(eventListener);
      workspace2.dispose();
    });

    test('BlockChange event for other group not reordered', function () {
      Blockly.Events.disable();
      const parent = workspace.newBlock('inputs_test_block', 'parent');
      const child = workspace.newBlock('statement_test_block', 'child');
      const child2 = workspace.newBlock('statement_test_block', 'child2');
      Blockly.Events.enable();

      assert.equal(eventListener.callCount, 0);
      const events = [];
      Blockly.Events.setGroup('group1');
      events.push(
        newDisconnectEvent(parent, child, 'STATEMENT1', workspace.id),
      );
      events.push(newConnectEvent(parent, child2, 'STATEMENT1', workspace.id));
      Blockly.Events.setGroup('group2');
      events.push(newMutationEvent(parent, workspace.id));
      events.forEach((e) => Blockly.Events.fire(e));
      clock.runAll();
      Blockly.Events.setGroup(false);
      assert.equal(eventListener.callCount, events.length, 'Fired event count');
      for (let i = 0; i < events.length; i++) {
        assert.equal(
          eventListener.getCall(i).args[0],
          events[i],
          `Fired event ${i}`,
        );
      }
    });

    test('BlockChange event for other parent not reordered', function () {
      Blockly.Events.disable();
      const parent1 = workspace.newBlock('inputs_test_block', 'parent1');
      const parent2 = workspace.newBlock('inputs_test_block', 'parent2');
      const child = workspace.newBlock('statement_test_block', 'child');
      const child2 = workspace.newBlock('statement_test_block', 'child2');
      Blockly.Events.enable();

      assert.equal(eventListener.callCount, 0);
      const events = [
        newDisconnectEvent(parent1, child, 'STATEMENT1', workspace.id),
        newConnectEvent(parent1, child2, 'STATEMENT1', workspace.id),
        newMutationEvent(parent2, workspace.id),
      ];
      events.forEach((e) => Blockly.Events.fire(e));
      clock.runAll();

      assert.equal(eventListener.callCount, events.length, 'Fired event count');
      for (let i = 0; i < events.length; i++) {
        assert.equal(
          eventListener.getCall(i).args[0],
          events[i],
          `Fired event ${i}`,
        );
      }
    });
  });

  suite('Filters', function () {
    function addMoveEvent(
      events: Blockly.Events.Abstract[],
      block: Blockly.Block,
      newX: number,
      newY: number,
    ) {
      const event = new Blockly.Events.BlockMove(block);
      events.push(event);
      const origin = block.getRelativeToSurfaceXY();
      block.moveBy(newX - origin.x, newY - origin.y);
      event.recordNew();
    }

    function addMoveEventParent(
      events: Blockly.Events.Abstract[],
      block: Blockly.Block,
      parent: Blockly.Block | null,
    ) {
      const event = new Blockly.Events.BlockMove(block);
      events.push(event);
      block.setParent(parent);
      event.recordNew();
    }

    test('No removed, order unchanged', function () {
      const block = workspace.newBlock('field_variable_test_block', '1');
      const events = [
        new Blockly.Events.BlockCreate(block),
        new Blockly.Events.BlockMove(block),
        new Blockly.Events.BlockChange(block, 'field', 'VAR', 'id1', 'id2'),
        new Blockly.Events.Click(block),
      ];
      const filteredEvents = Blockly.Events.filter(events);
      assert.equal(filteredEvents.length, 4); // no event should have been removed.
      // test that the order hasn't changed
      assert.instanceOf(filteredEvents[0], Blockly.Events.BlockCreate);
      assert.instanceOf(filteredEvents[1], Blockly.Events.BlockMove);
      assert.instanceOf(filteredEvents[2], Blockly.Events.BlockChange);
      assert.instanceOf(filteredEvents[3], Blockly.Events.Click);
    });

    test('Different blocks no removed', function () {
      const block1 = workspace.newBlock('field_variable_test_block', '1');
      const block2 = workspace.newBlock('field_variable_test_block', '2');
      const events = [
        new Blockly.Events.BlockCreate(block1),
        new Blockly.Events.BlockMove(block1),
        new Blockly.Events.BlockCreate(block2),
        new Blockly.Events.BlockMove(block2),
      ];
      const filteredEvents = Blockly.Events.filter(events);
      assert.equal(filteredEvents.length, 4); // no event should have been removed.
    });

    test('Forward', function () {
      const block = workspace.newBlock('field_variable_test_block', '1');
      const events = [new Blockly.Events.BlockCreate(block)];
      addMoveEvent(events, block, 1, 1);
      addMoveEvent(events, block, 2, 2);
      addMoveEvent(events, block, 3, 3);
      const filteredEvents = Blockly.Events.filter(events);
      assert.equal(filteredEvents.length, 2); // duplicate moves should have been removed.
      // test that the order hasn't changed
      assert.instanceOf(filteredEvents[0], Blockly.Events.BlockCreate);
      assert.instanceOf(filteredEvents[1], Blockly.Events.BlockMove);
      assert.equal(filteredEvents[1].newCoordinate?.x, 3);
      assert.equal(filteredEvents[1].newCoordinate?.y, 3);
    });

    test('Merge block move events', function () {
      const block = workspace.newBlock('field_variable_test_block', '1');
      const events: Blockly.Events.Abstract[] = [];
      addMoveEvent(events, block, 0, 0);
      addMoveEvent(events, block, 1, 1);
      const filteredEvents = Blockly.Events.filter(events);
      assert.equal(filteredEvents.length, 1); // second move event merged into first
      assert.instanceOf(filteredEvents[0], Blockly.Events.BlockMove);
      assert.equal(filteredEvents[0].newCoordinate?.x, 1);
      assert.equal(filteredEvents[0].newCoordinate?.y, 1);
    });

    test('Merge block change events', function () {
      const block1 = workspace.newBlock('field_variable_test_block', '1');
      const events = [
        new Blockly.Events.BlockChange(block1, 'field', 'VAR', 'item', 'item1'),
        new Blockly.Events.BlockChange(
          block1,
          'field',
          'VAR',
          'item1',
          'item2',
        ),
      ];
      const filteredEvents = Blockly.Events.filter(events);
      assert.equal(filteredEvents.length, 1); // second change event merged into first
      assert.instanceOf(filteredEvents[0], Blockly.Events.BlockChange);
      assert.equal(filteredEvents[0].oldValue, 'item');
      assert.equal(filteredEvents[0].newValue, 'item2');
    });

    test('Merge viewport change events', function () {
      const events = [
        new Blockly.Events.ViewportChange(1, 2, 3, workspace.id, 4),
        new Blockly.Events.ViewportChange(5, 6, 7, workspace.id, 8),
      ];
      const filteredEvents = Blockly.Events.filter(events);
      assert.equal(filteredEvents.length, 1); // second change event merged into first
      assert.instanceOf(filteredEvents[0], Blockly.Events.ViewportChange);
      assert.equal(filteredEvents[0].viewTop, 5);
      assert.equal(filteredEvents[0].viewLeft, 6);
      assert.equal(filteredEvents[0].scale, 7);
      assert.equal(filteredEvents[0].oldScale, 8);
    });

    test('Merge ui events', function (this: Mocha.Context) {
      const workspaceSvg = Blockly.inject('blocklyDiv', {
        ...DEFAULT_INJECT_OPTIONS,
      });

      const block1 = workspaceSvg.newBlock('field_variable_test_block', '1');
      const block2 = workspaceSvg.newBlock('field_variable_test_block', '2');
      const block3 = workspaceSvg.newBlock('field_variable_test_block', '3');
      const events = [
        new Blockly.Events.BubbleOpen(
          block1,
          true,
          Blockly.Events.BubbleType.COMMENT,
        ),
        new Blockly.Events.Click(block1),
        new Blockly.Events.BubbleOpen(
          block2,
          true,
          Blockly.Events.BubbleType.MUTATOR,
        ),
        new Blockly.Events.Click(block2),
        new Blockly.Events.BubbleOpen(
          block3,
          true,
          Blockly.Events.BubbleType.WARNING,
        ),
        new Blockly.Events.Click(block3),
      ];
      const filteredEvents = Blockly.Events.filter(events);
      // click event merged into corresponding *Open event
      assert.equal(filteredEvents.length, 3);
      assert.instanceOf(filteredEvents[0], Blockly.Events.BubbleOpen);
      assert.instanceOf(filteredEvents[1], Blockly.Events.BubbleOpen);
      assert.instanceOf(filteredEvents[2], Blockly.Events.BubbleOpen);
      assert.equal(filteredEvents[0].bubbleType, 'comment');
      assert.equal(filteredEvents[1].bubbleType, 'mutator');
      assert.equal(filteredEvents[2].bubbleType, 'warning');

      workspaceTeardown.call(this, workspaceSvg);
    });

    test('Colliding events not dropped', function () {
      // Tests that events that collide on a (event, block, workspace) tuple
      // but cannot be merged do not get dropped during filtering.
      const block = workspace.newBlock('field_variable_test_block', '1');
      const events = [
        new Blockly.Events.Click(block),
        new Blockly.Events.BlockDrag(block, true),
      ];
      const filteredEvents = Blockly.Events.filter(events);
      // click and stackclick should both exist
      assert.equal(filteredEvents.length, 2);
      assert.instanceOf(filteredEvents[0], Blockly.Events.Click);
      assert.instanceOf(filteredEvents[1], Blockly.Events.BlockDrag);
      assert.equal(filteredEvents[1].isStart, true);
    });

    test('Merging null operations dropped', function () {
      // Mutator composition could result in move events for blocks
      // connected to the mutated block that were null operations. This
      // leads to events in the undo/redo queue that do nothing, requiring
      // an extra undo/redo to proceed to the next event. This test ensures
      // that two move events that do get merged (disconnecting and
      // reconnecting a block in response to a mutator change) are filtered
      // from the queue.
      const block = workspace.newBlock('field_variable_test_block', '1');
      block.setParent(null);
      const events: Blockly.Events.Abstract[] = [];
      addMoveEventParent(events, block, null);
      addMoveEventParent(events, block, null);
      const filteredEvents = Blockly.Events.filter(events);
      // The two events should be merged, but because nothing has changed
      // they will be filtered out.
      assert.equal(filteredEvents.length, 0);
    });

    test('Move events different blocks not merged', function () {
      // Move events should only merge if they refer to the same block and are
      // consecutive.
      // See github.com/google/blockly/pull/1892 for a worked example showing
      // how merging non-consecutive events can fail when replacing a shadow
      // block.
      const block1 = createSimpleTestBlock(workspace);
      const block2 = createSimpleTestBlock(workspace);

      const events: Blockly.Events.Abstract[] = [];
      addMoveEvent(events, block1, 1, 1);
      addMoveEvent(events, block2, 1, 1);
      events.push(new Blockly.Events.BlockDelete(block2));
      addMoveEvent(events, block1, 2, 2);

      const filteredEvents = Blockly.Events.filter(events);
      // Nothing should have merged.
      assert.equal(filteredEvents.length, 4);
      // test that the order hasn't changed
      assert.isTrue(filteredEvents[0] instanceof Blockly.Events.BlockMove);
      assert.isTrue(filteredEvents[1] instanceof Blockly.Events.BlockMove);
      assert.isTrue(filteredEvents[2] instanceof Blockly.Events.BlockDelete);
      assert.isTrue(filteredEvents[3] instanceof Blockly.Events.BlockMove);
    });
  });

  suite('Firing', function () {
    let changeListenerSpy: sinon.SinonSpy;
    setup(function () {
      changeListenerSpy = createChangeListenerSpy(workspace);
    });

    test('Block dispose triggers Delete', function (this: Mocha.Context) {
      let workspaceSvg;
      try {
        const toolbox = document.getElementById('toolbox-categories');
        assert.exists(toolbox);
        workspaceSvg = Blockly.inject('blocklyDiv', {
          ...DEFAULT_INJECT_OPTIONS,
          toolbox: toolbox,
        });

        const block = workspaceSvg.newBlock('');
        block.initSvg();
        block.setCommentText('test comment');
        const expectedId = block.id;

        // Run all queued events.
        clock.runAll();

        const changeListenerSpy = createChangeListenerSpy(workspaceSvg);
        block.dispose();

        // Run all queued events.
        clock.runAll();

        assertNthCallEventArgEquals(
          changeListenerSpy,
          0,
          Blockly.Events.BlockDelete,
          {group: ''},
          workspaceSvg.id,
          expectedId,
        );

        // Expect the workspace to not have a variable with the block's ID.
        assert.isNull(workspace.getVariableMap().getVariableById(block.id));
      } finally {
        workspaceTeardown.call(this, workspaceSvg);
      }
    });

    test('New block new var', function () {
      const TEST_GROUP_ID = 'test_group_id';
      Blockly.Events.setGroup(TEST_GROUP_ID);
      const block = workspace.newBlock('field_variable_test_block');
      const TEST_VAR_ID = block.getField('VAR')?.getValue();
      const TEST_BLOCK_ID = block.id;
      const TEST_VAR_NAME = 'item'; //  As defined in block's json.

      // Run all queued events.
      clock.runAll();

      Blockly.Events.setGroup(false);

      // Expect both events to trigger change listener.
      sinon.assert.calledTwice(changeListenerSpy);
      // Both events should be on undo stack
      assert.equal(workspace.getUndoStack().length, 2, 'Undo stack length');

      assertNthCallEventArgEquals(
        changeListenerSpy,
        0,
        Blockly.Events.VarCreate,
        {group: TEST_GROUP_ID, varId: TEST_VAR_ID, varName: TEST_VAR_NAME},
        workspace.id,
        undefined,
      );
      assertNthCallEventArgEquals(
        changeListenerSpy,
        1,
        Blockly.Events.BlockCreate,
        {group: TEST_GROUP_ID},
        workspace.id,
        TEST_BLOCK_ID,
      );

      // Expect the workspace to have a variable with ID 'test_var_id'.
      assert.isNotNull(workspace.getVariableMap().getVariableById(TEST_VAR_ID));
    });

    test('New block new var xml', function () {
      const dom = Blockly.utils.xml.textToDom(
        '<xml xmlns="https://developers.google.com/blockly/xml">' +
          '  <block type="field_variable_test_block" id="test_block_id" x="0" y="0">' +
          '    <field name="VAR" id="test_var_id">name1</field>' +
          '  </block>' +
          '</xml>',
      );
      Blockly.Xml.domToWorkspace(dom, workspace);
      const TEST_BLOCK_ID = 'test_block_id';
      const TEST_VAR_ID = 'test_var_id';
      const TEST_VAR_NAME = 'name1';

      // Run all queued events.
      clock.runAll();

      // When block is created using domToWorkspace, 5 events are fired:
      // 1. varCreate (events disabled)
      // 2. varCreate
      // 3. block create
      // 4. move (no-op, is filtered out)
      // 5. finished loading
      // The first varCreate and move event should have been ignored.
      sinon.assert.callCount(changeListenerSpy, 3);
      // Expect two events on undo stack: varCreate and block create.
      assert.equal(workspace.getUndoStack().length, 2, 'Undo stack length');

      assertNthCallEventArgEquals(
        changeListenerSpy,
        0,
        Blockly.Events.VarCreate,
        {varId: TEST_VAR_ID, varName: TEST_VAR_NAME},
        workspace.id,
        undefined,
      );
      const group1 = changeListenerSpy.getCall(0).firstArg.group;
      assertNthCallEventArgEquals(
        changeListenerSpy,
        1,
        Blockly.Events.BlockCreate,
        {},
        workspace.id,
        TEST_BLOCK_ID,
      );
      const group2 = changeListenerSpy.getCall(1).firstArg.group;

      assert.notEqual(group1, '');
      assert.equal(group1, group2);

      // Finished loading event should not be part of event group.
      assertNthCallEventArgEquals(
        changeListenerSpy,
        2,
        Blockly.Events.FinishedLoading,
        {group: ''},
        workspace.id,
        undefined,
      );

      // Expect the workspace to have a variable with ID 'test_var_id'.
      assert.isNotNull(workspace.getVariableMap().getVariableById(TEST_VAR_ID));
    });
  });
  suite('Disable orphans', function () {
    let workspace: Blockly.WorkspaceSvg;
    setup(function () {
      // disableOrphans needs a WorkspaceSVG
      const toolbox = document.getElementById('toolbox-categories');
      assert.exists(toolbox);
      workspace = Blockly.inject('blocklyDiv', {
        ...DEFAULT_INJECT_OPTIONS,
        toolbox: toolbox,
      });
    });
    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, workspace);
    });
    test('Created orphan block is disabled', function () {
      workspace.addChangeListener(Blockly.Events.disableOrphans);
      const block = workspace.newBlock('controls_for');
      block.initSvg();
      block.render();

      // Fire all events
      clock.runAll();

      assert.isFalse(
        block.isEnabled(),
        'Expected orphan block to be disabled after creation',
      );
    });
    test('Created procedure block is enabled', function () {
      workspace.addChangeListener(Blockly.Events.disableOrphans);

      // Procedure block is never an orphan
      const functionBlock = workspace.newBlock('procedures_defnoreturn');
      functionBlock.initSvg();
      functionBlock.render();

      // Fire all events
      clock.runAll();

      assert.isTrue(
        functionBlock.isEnabled(),
        'Expected top-level procedure block to be enabled',
      );
    });
    test('Moving a block to top-level disables it', function () {
      workspace.addChangeListener(Blockly.Events.disableOrphans);
      const functionBlock = workspace.newBlock('procedures_defnoreturn');
      functionBlock.initSvg();
      functionBlock.render();

      const block = workspace.newBlock('controls_for');
      block.initSvg();
      block.render();

      // Connect the block to the function block input stack
      assert.exists(block.previousConnection);
      functionBlock.inputList[1].connection?.connect(block.previousConnection);

      // Disconnect it again
      block.unplug(false);

      // Fire all events
      clock.runAll();

      assert.isFalse(
        block.isEnabled(),
        'Expected disconnected block to be disabled',
      );
    });
    test('Giving block a parent enables it', function () {
      workspace.addChangeListener(Blockly.Events.disableOrphans);
      const functionBlock = workspace.newBlock('procedures_defnoreturn');
      functionBlock.initSvg();
      functionBlock.render();

      const block = workspace.newBlock('controls_for');
      block.initSvg();
      block.render();

      // Connect the block to the function block input stack
      assert.exists(block.previousConnection);
      functionBlock.inputList[1].connection?.connect(block.previousConnection);

      // Fire all events
      clock.runAll();

      assert.isTrue(
        block.isEnabled(),
        'Expected block to be enabled after connecting to parent',
      );
    });
    test('disableOrphans events are not undoable', function () {
      workspace.addChangeListener(Blockly.Events.disableOrphans);
      const functionBlock = workspace.newBlock('procedures_defnoreturn');
      functionBlock.initSvg();
      functionBlock.render();

      const block = workspace.newBlock('controls_for');
      block.initSvg();
      block.render();

      // Connect the block to the function block input stack
      assert.exists(block.previousConnection);
      functionBlock.inputList[1].connection?.connect(block.previousConnection);

      // Disconnect it again
      block.unplug(false);

      // Fire all events
      clock.runAll();

      const disabledEvents = workspace
        .getUndoStack()
        .filter(
          (e) =>
            e instanceof Blockly.Events.BlockChange && e.element === 'disabled',
        );
      assert.isEmpty(
        disabledEvents,
        'Undo stack should not contain any disabled events',
      );
    });
    test('Orphan is disabled by end-of-drag event', function () {
      workspace.addChangeListener(Blockly.Events.disableOrphans);

      // Simulate a drag/move being in progress, as happens when a block is
      // inserted from the flyout via the keyboard. The block-create event
      // fires while dragging, so its orphan-disabling branch is skipped.
      const isDraggingStub = sinon.stub(workspace, 'isDragging').returns(true);
      const block = workspace.newBlock('controls_for');
      block.initSvg();
      block.render();

      clock.runAll();

      assert.isTrue(
        block.isEnabled(),
        'Block should not be disabled while a drag is in progress',
      );

      // The drag ends with no further move event (e.g. the block was
      // committed in place). The end-of-drag event should disable the orphan.
      isDraggingStub.returns(false);
      Blockly.Events.fire(
        new Blockly.Events.BlockDrag(block, false, block.getDescendants(false)),
      );

      clock.runAll();

      assert.isFalse(
        block.isEnabled(),
        'Expected orphan block to be disabled after the drag ends',
      );
    });
  });
});
