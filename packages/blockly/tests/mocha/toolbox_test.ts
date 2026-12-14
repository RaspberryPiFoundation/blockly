/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {
  defineBasicBlockWithField,
  defineStackBlock,
} from './test_helpers/block_definitions.ts';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
  workspaceTeardown,
} from './test_helpers/setup_teardown.js';
import {
  getBasicToolbox,
  getCategoryJSON,
  getCollapsibleItem,
  getDeeplyNestedJSON,
  getInjectedToolbox,
  getNonCollapsibleItem,
  getSeparator,
  getSimpleJson,
  getXmlArray,
} from './test_helpers/toolbox_definitions.ts';

suite('Toolbox', function () {
  let toolbox: Blockly.Toolbox;
  let workspace: Blockly.WorkspaceSvg;

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
    const toolbox_ = getInjectedToolbox();
    assert.instanceOf(toolbox_, Blockly.Toolbox);
    toolbox = toolbox_;
    workspace = toolbox.getWorkspace();
    defineStackBlock();
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  suite('init', function () {
    test('Init called -> HtmlDiv is created', function () {
      assert.isDefined(toolbox.HtmlDiv);
    });
    test('Init called -> HtmlDiv is inserted before parent node', function () {
      const toolboxDiv = workspace.getInjectionDiv().children[0];
      assert.equal(toolboxDiv.className, 'blocklyToolbox');
    });
    test('Init called -> Toolbox is subscribed to background and foreground colour', function () {
      const themeManager = toolbox.getWorkspace().getThemeManager();
      const themeManagerSpy = sinon.spy(themeManager, 'subscribe');
      const componentManager = toolbox.getWorkspace().getComponentManager();
      sinon.stub(componentManager, 'addComponent');
      toolbox.dispose(); // Dispose of the old toolbox so that it can be reinited.
      toolbox.init();
      const htmlDiv = toolbox.HtmlDiv;
      assert.exists(htmlDiv);
      sinon.assert.calledWith(
        themeManagerSpy,
        htmlDiv,
        'toolboxBackgroundColour',
        'background-color',
      );
      sinon.assert.calledWith(
        themeManagerSpy,
        htmlDiv,
        'toolboxForegroundColour',
        'color',
      );
    });
    test('Init called -> Render is called', function () {
      const renderSpy = sinon.spy(toolbox, 'render');
      const componentManager = toolbox.getWorkspace().getComponentManager();
      sinon.stub(componentManager, 'addComponent');
      toolbox.dispose(); // Dispose of the old toolbox so that it can be reinited.
      toolbox.init();
      sinon.assert.calledOnce(renderSpy);
    });
    test('Init called -> Flyout is initialized', function () {
      const componentManager = toolbox.getWorkspace().getComponentManager();
      sinon.stub(componentManager, 'addComponent');
      toolbox.dispose(); // Dispose of the old toolbox so that it can be reinited.
      toolbox.init();
      assert.isDefined(toolbox.getFlyout());
    });
  });

  suite('render', function () {
    test('Render called with valid toolboxDef -> Contents are created', function () {
      const positionStub = sinon.stub(toolbox, 'position');
      toolbox.render({
        'contents': [
          {'kind': 'category', 'contents': []},
          {'kind': 'category', 'contents': []},
        ],
      });
      assert.equal(toolbox.getToolboxItems().length, 2);
      sinon.assert.called(positionStub);
    });
    // TODO: Uncomment once implemented.
    test.skip('Toolbox definition with both blocks and categories -> Should throw an error', function () {
      const badToolboxDef = [
        {
          'kind': 'block',
        },
        {
          'kind': 'category',
        },
      ];
      assert.throws(function () {
        toolbox.render({'contents': badToolboxDef});
      }, 'Toolbox cannot have both blocks and categories in the root level.');
    });
    test('JSON toolbox definition -> Should create toolbox with contents', function () {
      const jsonDef = {
        'contents': [
          {
            'kind': 'category',
            'contents': [
              {
                'kind': 'block',
                'blockxml':
                  '<block xmlns="http://www.w3.org/1999/xhtml" type="basic_block"><field name="TEXT">FirstCategory-FirstBlock</field></block>',
              },
              {
                'kind': 'label',
                'text': 'Input/Output:',
                'web-class': 'ioLabel',
              },
              {
                'kind': 'button',
                'text': 'insert',
                'callbackkey': 'insertConnectionStacks',
                'web-class': 'ioLabel',
              },
              {
                'kind': 'sep',
                'gap': '7',
              },
            ],
          },
        ],
      };
      toolbox.render(jsonDef);
      assert.equal(toolbox.getToolboxItems().length, 1);
    });
    test('multiple icon classes can be applied', function () {
      const jsonDef = {
        'contents': [
          {
            'kind': 'category',
            'cssConfig': {
              'icon': 'customIcon customIconEvents',
            },
            'contents': [
              {
                'kind': 'block',
                'blockxml':
                  '<block xmlns="http://www.w3.org/1999/xhtml" type="basic_block"><field name="TEXT">FirstCategory-FirstBlock</field></block>',
              },
            ],
          },
        ],
      };
      assert.doesNotThrow(() => {
        toolbox.render(jsonDef);
      });
      assert.equal(toolbox.getToolboxItems().length, 1);
    });
  });

  suite('separator accessibility', function () {
    test('Separator is presentational and not focusable via tabindex', function () {
      const separator = getSeparator(toolbox);
      const separatorDiv = separator?.getDiv();
      assert.equal(separatorDiv?.getAttribute('role'), 'none');
      assert.isFalse(separatorDiv?.hasAttribute('tabindex'));
      assert.isFalse(separator?.canBeFocused());
    });
  });

  suite('focus management', function () {
    test('Losing focus hides autoclosing flyout', function () {
      // Focus the toolbox and select a category to open the flyout.
      const target = toolbox.HtmlDiv?.querySelector('.blocklyToolboxCategory');
      Blockly.getFocusManager().focusNode(toolbox);
      target?.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
        }),
      );
      assert.isTrue(toolbox.getFlyout()?.isVisible());

      // Focus the workspace to trigger the toolbox to close the flyout.
      Blockly.getFocusManager().focusNode(toolbox.getWorkspace());
      assert.isFalse(toolbox.getFlyout()?.isVisible());
    });

    test('Losing focus does not hide non-autoclosing flyout', function () {
      // Make the toolbox's flyout non-autoclosing.
      const flyout = toolbox.getFlyout();
      assert.instanceOf(flyout, Blockly.VerticalFlyout);
      flyout.setAutoClose(false);

      // Focus the toolbox and select a category to open the flyout.
      const target = toolbox.HtmlDiv?.querySelector('.blocklyToolboxCategory');
      Blockly.getFocusManager().focusNode(toolbox);
      target?.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
        }),
      );
      assert.isTrue(toolbox.getFlyout()?.isVisible());

      // Focus the workspace; this should *not* trigger the toolbox to close the
      // flyout, which should remain visible.
      Blockly.getFocusManager().focusNode(toolbox.getWorkspace());
      assert.isTrue(toolbox.getFlyout()?.isVisible());
    });

    test('Focusing an item scrolls it into view', function () {
      const item = getNonCollapsibleItem(toolbox);
      assert.exists(item);
      const focusableElement = item.getFocusableElement();
      assert.exists(focusableElement);
      const scrollIntoView = sinon.spy(focusableElement, 'scrollIntoView');

      Blockly.getFocusManager().focusNode(item);

      // Focus is taken with preventScroll, so an item outside the visible area
      // of a scrolling toolbox would otherwise stay out of sight.
      sinon.assert.calledWith(scrollIntoView, {
        block: 'nearest',
        inline: 'nearest',
      });
    });

    test('Tab order follows toolbox, flyout, workspace DOM order', function () {
      const injectionDiv = toolbox.getWorkspace().getInjectionDiv();
      const children = Array.from(injectionDiv.children);
      const htmlDiv = toolbox.HtmlDiv;
      assert.exists(htmlDiv);
      const toolboxIndex = children.indexOf(htmlDiv);
      const flyoutElement = injectionDiv.querySelector('.blocklyFlyout');
      assert.exists(flyoutElement);
      const flyoutIndex = children.indexOf(flyoutElement);
      const workspaceIndex = children.indexOf(
        toolbox.getWorkspace().getParentSvg(),
      );

      assert.isAtLeast(toolboxIndex, 0);
      assert.isAtLeast(flyoutIndex, 0);
      assert.isAtLeast(workspaceIndex, 0);

      assert.isBelow(toolboxIndex, flyoutIndex);
      assert.isBelow(flyoutIndex, workspaceIndex);
    });
  });

  suite('onClick_', function () {
    test('Toolbox clicked -> Should close flyout', function () {
      const hideChaffStub = sinon.stub(
        Blockly.WorkspaceSvg.prototype,
        'hideChaff',
      );
      const evt = new PointerEvent('pointerdown', {});
      toolbox.HtmlDiv?.dispatchEvent(evt);
      sinon.assert.calledOnce(hideChaffStub);
    });
    test('Category clicked -> Should select category', function () {
      const item = toolbox.getToolboxItems()[0];
      const categoryXml = item.getClickTarget();
      const setSelectedSpy = sinon.spy(toolbox, 'setSelectedItem');
      assert.instanceOf(item, Blockly.ToolboxCategory);
      const onClickSpy = sinon.spy(item, 'onClick');
      categoryXml?.dispatchEvent(
        new PointerEvent('pointerdown', {bubbles: true}),
      );
      sinon.assert.calledOnce(setSelectedSpy);
      sinon.assert.calledOnce(onClickSpy);
    });
    suite('collapsible category with flyout', function () {
      let flyout: Blockly.IFlyout;
      let parentCategory: Blockly.CollapsibleToolboxCategory;

      setup(function () {
        const collapsibleCategoryWithFlyout = {
          kind: 'categoryToolbox',
          contents: [
            {
              kind: 'category',
              name: 'Parent',
              categorystyle: 'text_category',
              contents: [
                {
                  kind: 'block',
                  type: 'text',
                },
                {
                  kind: 'category',
                  name: 'Child',
                  categorystyle: 'text_category',
                  contents: [
                    {
                      kind: 'block',
                      type: 'text_join',
                    },
                  ],
                },
              ],
            },
          ],
        };
        toolbox.render(collapsibleCategoryWithFlyout);
        const flyout_ = toolbox.getFlyout();
        assert.exists(flyout_);
        flyout = flyout_;
        const parentCategory_ = toolbox.getToolboxItems()[0];
        assert.instanceOf(parentCategory_, Blockly.CollapsibleToolboxCategory);
        parentCategory = parentCategory_;
      });
      function clickCategory(category: Blockly.IToolboxItem) {
        const target = category.getClickTarget();
        const event = new PointerEvent('pointerdown', {bubbles: true});
        target?.dispatchEvent(event);
      }
      test('if category collapsed and flyout hidden, click should uncollapse and open flyout', function () {
        parentCategory.setExpanded(false);
        clickCategory(parentCategory);

        assert.isTrue(parentCategory.isExpanded());
        assert.isTrue(flyout.isVisible());
      });
      test('if category expanded and flyout hidden, click should open flyout', function () {
        parentCategory.setExpanded(true);
        flyout.hide();
        clickCategory(parentCategory);

        assert.isTrue(parentCategory.isExpanded());
        assert.isTrue(flyout.isVisible());
      });
      test('category expanded and flyout visible, click should collapse and close', function () {
        // Click in to expand, then click again to close
        clickCategory(parentCategory);
        clickCategory(parentCategory);

        assert.isFalse(parentCategory.isExpanded());
        assert.isFalse(flyout.isVisible());
      });
      test('resizing a toolbox item with an auto-closing flyout visible should not offset the workspace by the flyout size', function () {
        clickCategory(parentCategory);
        assert.isTrue(flyout.isVisible());
        assert.isAbove(flyout.getWidth(), 0);

        const workspace = toolbox.getWorkspace();
        const translateSpy = sinon.spy(workspace, 'translate');
        toolbox.handleToolboxItemResize();

        const expectedX =
          workspace.scrollX +
          (toolbox.HtmlDiv?.getBoundingClientRect().width ?? 0);
        assert.deepEqual(translateSpy.firstCall.args, [
          expectedX,
          workspace.scrollY,
        ]);
      });
    });
  });

  suite('on key down', function () {
    test('Down arrow should select next item', function () {
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[0]);
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.DOWN,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      assert.equal(oldIndex + 1, newIndex);
    });

    test('Down arrow should skip separators', function () {
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[1]);
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.DOWN,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      // Item at index 2 is a separator, new index should have incremented by
      // 2 instead of 1 to bypass it.
      assert.equal(oldIndex + 2, newIndex);
    });

    test('Down arrow should skip children of collapsed item', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      Blockly.getFocusManager().focusNode(collapsibleItem);
      assert.isFalse(collapsibleItem.isExpanded());
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.DOWN,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      // Collapsible item is not expanded, so down should skip its child item
      // and advance to the next regular item.
      assert.equal(oldIndex + 2, newIndex);
    });

    test('Down arrow should go to first child of expanded item', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      Blockly.getFocusManager().focusNode(collapsibleItem);
      collapsibleItem.setExpanded(true);
      assert.isTrue(collapsibleItem.isExpanded());
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.DOWN,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      // Collapsible item is expanded, so down should focus its child item.
      assert.equal(oldIndex + 1, newIndex);
    });

    test('Down arrow on last item should be a no-op', function () {
      toolbox.getNavigator().setNavigationLoops(false);
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[6]);
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.DOWN,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      assert.equal(oldIndex, newIndex);
    });

    test('Up arrow should select previous item', function () {
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[1]);
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.UP,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      assert.equal(oldIndex - 1, newIndex);
    });

    test('Up arrow should skip separators', function () {
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[3]);
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.UP,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      // Item at index 2 is a separator, new index should have decremented by
      // 2 instead of 1 to bypass it.
      assert.equal(oldIndex - 2, newIndex);
    });

    test('Up arrow should skip children of collapsed item', function () {
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[6]);
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.UP,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      // Collapsible item is not expanded, so up should skip its child item
      // and advance to it directly.
      assert.equal(oldIndex - 2, newIndex);
    });

    test('Up arrow should go to parent from child item', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      collapsibleItem.setExpanded(true);
      Blockly.getFocusManager().focusNode(items[5]);
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.UP,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      // Collapsible item is expanded, so up from its child should go to it.
      assert.equal(oldIndex - 1, newIndex);
    });

    test('Up arrow on first item should be a no-op', function () {
      toolbox.getNavigator().setNavigationLoops(false);
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[0]);
      let selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const oldIndex = items.indexOf(selectedItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.UP,
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      selectedItem = toolbox.getSelectedItem();
      assert.exists(selectedItem);
      const newIndex = items.indexOf(selectedItem);
      assert.equal(oldIndex, newIndex);
    });

    test('Left arrow should collapse expanded item', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      Blockly.getFocusManager().focusNode(collapsibleItem);
      collapsibleItem.setExpanded(true);
      assert.isTrue(collapsibleItem.isExpanded());
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.LEFT,
        key: 'ArrowLeft',
      });
      workspace
        .getInjectionDiv()
        .querySelector('.blocklyToolboxCategoryGroup')
        ?.dispatchEvent(event);
      assert.isFalse(collapsibleItem.isExpanded());
    });

    test('Left arrow from normal item should be a no-op', function () {
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[0]);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.LEFT,
        key: 'ArrowLeft',
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), items[0]);
    });

    test('Left arrow from collapsed item should be a no-op', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      collapsibleItem.setExpanded(true);
      Blockly.getFocusManager().focusNode(collapsibleItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.LEFT,
        key: 'ArrowLeft',
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedNode(),
        collapsibleItem,
      );
    });

    test('Left arrow from child item should be a no-op', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      collapsibleItem.setExpanded(true);
      Blockly.getFocusManager().focusNode(items[5]);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.LEFT,
        key: 'ArrowLeft',
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), items[5]);
    });

    test('Right arrow should expand collapsed item', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      Blockly.getFocusManager().focusNode(collapsibleItem);
      assert.isFalse(collapsibleItem.isExpanded());
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.RIGHT,
        key: 'ArrowRight',
      });
      workspace
        .getInjectionDiv()
        .querySelector('.blocklyToolboxCategoryGroup')
        ?.dispatchEvent(event);
      assert.isTrue(collapsibleItem.isExpanded());
    });

    test('Right arrow from normal item should focus flyout', function () {
      const items = toolbox.getToolboxItems();
      Blockly.getFocusManager().focusNode(items[0]);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.RIGHT,
        key: 'ArrowRight',
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedTree(),
        toolbox.getFlyout()?.getWorkspace(),
      );
    });

    test('Right arrow from expanded item should focus flyout', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      collapsibleItem.setExpanded(true);
      Blockly.getFocusManager().focusNode(collapsibleItem);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.RIGHT,
        key: 'ArrowRight',
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedTree(),
        toolbox.getFlyout()?.getWorkspace(),
      );
    });

    test('Right arrow from child item should focus flyout', function () {
      const items = toolbox.getToolboxItems();
      const collapsibleItem = items[4];
      assert.instanceOf(collapsibleItem, Blockly.CollapsibleToolboxCategory);
      collapsibleItem.setExpanded(true);
      Blockly.getFocusManager().focusNode(items[5]);
      const event = new KeyboardEvent('keydown', {
        keyCode: Blockly.utils.KeyCodes.RIGHT,
        key: 'ArrowRight',
      });
      toolbox.getWorkspace().getInjectionDiv().dispatchEvent(event);
      assert.strictEqual(
        Blockly.getFocusManager().getFocusedTree(),
        toolbox.getFlyout()?.getWorkspace(),
      );
    });
  });

  suite('setSelectedItem', function () {
    function setupSetSelected(
      toolbox: Blockly.Toolbox,
      newItem: Blockly.ToolboxCategory,
    ) {
      const newItemStub = sinon.stub(newItem, 'setSelected');
      toolbox.setSelectedItem(newItem);
      return newItemStub;
    }

    test('Selected item and new item are null -> Should not show the flyout', function () {
      toolbox.setSelectedItem(null);
      const flyout = toolbox.getFlyout();
      assert.exists(flyout);
      const updateFlyoutStub = sinon.stub(flyout, 'show');
      sinon.assert.notCalled(updateFlyoutStub);
    });
    test('New item is not selectable -> Should not show the flyout', function () {
      const separator = getSeparator(toolbox);
      const flyout = toolbox.getFlyout();
      assert.exists(flyout);
      const updateFlyoutStub = sinon.stub(flyout, 'show');
      toolbox.setSelectedItem(separator);
      sinon.assert.notCalled(updateFlyoutStub);
    });
    test('Select an item with no children -> Should select item', function () {
      const oldItem = getCollapsibleItem(toolbox);
      assert.instanceOf(oldItem, Blockly.ToolboxCategory);
      toolbox.setSelectedItem(oldItem);
      const oldItemStub = sinon.stub(oldItem, 'setSelected');
      const newItem = getNonCollapsibleItem(toolbox);
      assert.instanceOf(newItem, Blockly.ToolboxCategory);
      const newItemStub = setupSetSelected(toolbox, newItem);
      sinon.assert.calledWith(oldItemStub, false);
      sinon.assert.calledWith(newItemStub, true);
    });
    test('Select previously selected item with no children -> Should deselect', function () {
      const newItem = getNonCollapsibleItem(toolbox);
      assert.instanceOf(newItem, Blockly.ToolboxCategory);
      toolbox.setSelectedItem(newItem);
      const newItemStub = setupSetSelected(toolbox, newItem);
      sinon.assert.calledWith(newItemStub, false);
    });
    test('Select collapsible item -> Should select item', function () {
      const newItem = getCollapsibleItem(toolbox);
      toolbox.setSelectedItem(null);
      assert.instanceOf(newItem, Blockly.ToolboxCategory);
      const newItemStub = setupSetSelected(toolbox, newItem);
      sinon.assert.calledWith(newItemStub, true);
    });
    test('Select previously selected collapsible item -> Should not deselect', function () {
      const newItem = getCollapsibleItem(toolbox);
      assert.instanceOf(newItem, Blockly.ToolboxCategory);
      toolbox.setSelectedItem(newItem);
      const newItemStub = setupSetSelected(toolbox, newItem);
      sinon.assert.notCalled(newItemStub);
    });
  });

  suite('updateFlyout_', function () {
    function testHideFlyout(
      toolbox: Blockly.Toolbox,
      oldItem: Blockly.IToolboxItem | null,
      newItem: Blockly.IToolboxItem | null,
    ) {
      toolbox.setSelectedItem(oldItem);
      const flyout = toolbox.getFlyout();
      assert.exists(flyout);
      const hideFlyoutStub = sinon.stub(flyout, 'hide');
      toolbox.setSelectedItem(newItem);
      sinon.assert.called(hideFlyoutStub);
    }

    test('Select previously selected item -> Should close flyout', function () {
      const newItem = getNonCollapsibleItem(toolbox);
      assert.exists(newItem);
      testHideFlyout(toolbox, newItem, newItem);
    });
    test('No new item -> Should close flyout', function () {
      toolbox.setSelectedItem(null);
      const flyout = toolbox.getFlyout();
      assert.exists(flyout);
      const hideFlyoutStub = sinon.stub(flyout, 'hide');
      const showFlyoutStub = sinon.stub(flyout, 'show');
      // Transitioning from a null item to a null item should not hide or show
      // the flyout.
      toolbox.setSelectedItem(null);
      sinon.assert.notCalled(hideFlyoutStub);
      sinon.assert.notCalled(showFlyoutStub);
    });
    test('Old item but no new item -> Should close flyout', function () {
      const oldItem = getNonCollapsibleItem(toolbox);
      assert.exists(oldItem);
      testHideFlyout(toolbox, oldItem, null);
    });
    test('Select collapsible item -> Should close flyout', function () {
      const newItem = getCollapsibleItem(toolbox);
      assert.exists(newItem);
      testHideFlyout(toolbox, null, newItem);
    });
    test('Select selectable item -> Should open flyout', function () {
      const flyout = toolbox.getFlyout();
      assert.exists(flyout);
      const showFlyoutstub = sinon.stub(flyout, 'show');
      const scrollToStartFlyout = sinon.stub(flyout, 'scrollToStart');
      const newItem = getNonCollapsibleItem(toolbox);
      assert.exists(newItem);
      toolbox.setSelectedItem(newItem);
      sinon.assert.called(showFlyoutstub);
      sinon.assert.called(scrollToStartFlyout);
    });
  });

  suite('position', function () {
    let horizontalToolbox: Blockly.Toolbox;
    setup(function () {
      toolbox = getBasicToolbox();
      const horizontalWorkspace = new Blockly.WorkspaceSvg(
        new Blockly.Options({
          ...DEFAULT_INJECT_OPTIONS,
          horizontalLayout: true,
        }),
      );
      horizontalToolbox = new Blockly.Toolbox(horizontalWorkspace);
      horizontalToolbox.HtmlDiv = document.createElement('div');
    });

    teardown(function (this: Mocha.Context) {
      workspaceTeardown.call(this, toolbox.getWorkspace());
      workspaceTeardown.call(this, horizontalToolbox.getWorkspace());
    });

    function checkHorizontalToolbox(toolbox: Blockly.Toolbox) {
      assert.equal(toolbox.HtmlDiv?.style.left, '0px', 'Check left position');
      assert.equal(toolbox.HtmlDiv?.style.height, 'auto', 'Check height');
      assert.equal(toolbox.HtmlDiv?.style.width, '100%', 'Check width');
      assert.equal(
        toolbox.getHeight(),
        toolbox.HtmlDiv?.offsetHeight,
        'Check height',
      );
    }
    function checkVerticalToolbox(toolbox: Blockly.Toolbox) {
      assert.equal(toolbox.HtmlDiv?.style.height, '100%', 'Check height');
      assert.equal(
        toolbox.getWidth(),
        toolbox.HtmlDiv?.offsetWidth,
        'Check width',
      );
    }
    test('HtmlDiv is not created -> Should not resize', function () {
      horizontalToolbox.HtmlDiv = null;
      horizontalToolbox.position();
      assert.equal(horizontalToolbox.getHeight(), 0);
    });
    test('Horizontal toolbox at top -> Should anchor horizontal toolbox to top', function () {
      horizontalToolbox.toolboxPosition = Blockly.utils.toolbox.Position.TOP;
      horizontalToolbox.position();
      checkHorizontalToolbox(horizontalToolbox);
      assert.equal(horizontalToolbox.HtmlDiv?.style.top, '0px', 'Check top');
    });
    test('Horizontal toolbox at bottom -> Should anchor horizontal toolbox to bottom', function () {
      horizontalToolbox.toolboxPosition = Blockly.utils.toolbox.Position.BOTTOM;
      horizontalToolbox.position();
      checkHorizontalToolbox(horizontalToolbox);
      assert.equal(
        horizontalToolbox.HtmlDiv?.style.bottom,
        '0px',
        'Check bottom',
      );
    });
    test('Vertical toolbox at right -> Should anchor to right', function () {
      toolbox.toolboxPosition = Blockly.utils.toolbox.Position.RIGHT;
      toolbox.position();
      assert.equal(toolbox.HtmlDiv?.style.right, '0px', 'Check right');
      checkVerticalToolbox(toolbox);
    });
    test('Vertical toolbox at left -> Should anchor to left', function () {
      toolbox.toolboxPosition = Blockly.utils.toolbox.Position.LEFT;
      toolbox.position();
      assert.equal(toolbox.HtmlDiv?.style.left, '0px', 'Check left');
      checkVerticalToolbox(toolbox);
    });
  });

  suite('setVisible', function () {
    /** How wide the toolbox is laid out while it's visible, in pixels. */
    const TOOLBOX_WIDTH = 100;

    setup(function () {
      const div = toolbox.HtmlDiv;
      assert.exists(div);
      // jsdom does no layout, so every element measures 0 wide. Measure the
      // toolbox's div as a browser would: its width while shown, and nothing
      // once it's hidden with display: none.
      Object.defineProperty(div, 'offsetWidth', {
        get: () => (div.style.display === 'none' ? 0 : TOOLBOX_WIDTH),
      });
      workspace.resize();
    });

    test('Visible -> Workspace starts after the toolbox', function () {
      assert.equal(toolbox.getWidth(), TOOLBOX_WIDTH);
      assert.equal(
        workspace.getMetricsManager().getAbsoluteMetrics().left,
        TOOLBOX_WIDTH,
      );
    });
    test('Hidden -> Workspace takes the toolbox width back', function () {
      toolbox.setVisible(false);

      assert.equal(toolbox.getWidth(), 0);
      assert.equal(workspace.getMetricsManager().getAbsoluteMetrics().left, 0);
    });
    test('Hidden then shown -> Workspace starts after the toolbox again', function () {
      toolbox.setVisible(false);
      toolbox.setVisible(true);

      assert.equal(toolbox.getWidth(), TOOLBOX_WIDTH);
      assert.equal(
        workspace.getMetricsManager().getAbsoluteMetrics().left,
        TOOLBOX_WIDTH,
      );
    });
  });

  suite('parseMethods', function () {
    function checkValue(
      actual: Blockly.utils.toolbox.StaticCategoryInfo,
      expected: Blockly.utils.toolbox.StaticCategoryInfo,
      value: 'kind' | 'name',
    ) {
      const actualVal = actual[value];
      const expectedVal = expected[value];
      assert.equal(
        actualVal?.toUpperCase(),
        expectedVal?.toUpperCase(),
        'Checking value for: ' + value,
      );
    }
    function checkContents(
      actualContents: Blockly.utils.toolbox.ToolboxItemInfo[],
      expectedContents: Blockly.utils.toolbox.ToolboxItemInfo[],
    ) {
      assert.equal(actualContents.length, expectedContents.length);
      for (let i = 0; i < actualContents.length; i++) {
        // TODO: Check the values as well as all the keys.
        assert.containsAllKeys(
          actualContents[i],
          Object.keys(expectedContents[i]),
        );
      }
    }
    function checkCategory(
      actual: Blockly.utils.toolbox.StaticCategoryInfo,
      expected: Blockly.utils.toolbox.StaticCategoryInfo,
    ) {
      checkValue(actual, expected, 'kind');
      checkValue(actual, expected, 'name');
      assert.deepEqual(actual['cssconfig'], expected['cssconfig']);
      checkContents(actual.contents, expected.contents);
    }
    function checkCategoryToolbox(
      actual: Blockly.utils.toolbox.ToolboxInfo,
      expected: Blockly.utils.toolbox.ToolboxInfo,
    ) {
      const actualContents = actual['contents'];
      const expectedContents = expected['contents'];
      assert.equal(actualContents.length, expectedContents.length);
      for (let i = 0; i < expectedContents.length; i++) {
        const a = actualContents[i];
        const b = expectedContents[i];
        if (
          'custom' in a ||
          'custom' in b ||
          !('contents' in a && 'contents' in b)
        ) {
          assert.fail();
        }
        checkCategory(a, b);
      }
    }
    function checkSimpleToolbox(
      actual: Blockly.utils.toolbox.ToolboxInfo,
      expected: Blockly.utils.toolbox.ToolboxInfo,
    ) {
      checkContents(actual['contents'], expected['contents']);
    }

    suite('parseToolbox', function () {
      test('Category Toolbox: JSON', function () {
        const toolboxDef =
          Blockly.utils.toolbox.convertToolboxDefToJson(getCategoryJSON());
        assert.isNotNull(toolboxDef);
        checkCategoryToolbox(toolboxDef, getCategoryJSON());
      });
      test('Simple Toolbox: JSON', function () {
        const toolboxDef =
          Blockly.utils.toolbox.convertToolboxDefToJson(getSimpleJson());
        assert.isNotNull(toolboxDef);
        checkSimpleToolbox(toolboxDef, getSimpleJson());
      });
      test('Category Toolbox: xml', function () {
        const toolboxXml = document.getElementById('toolbox-categories');
        const toolboxDef =
          Blockly.utils.toolbox.convertToolboxDefToJson(toolboxXml);
        assert.isNotNull(toolboxDef);
        checkCategoryToolbox(toolboxDef, getCategoryJSON());
      });
      test('Simple Toolbox: xml', function () {
        const toolboxXml = document.getElementById('toolbox-simple');
        const toolboxDef =
          Blockly.utils.toolbox.convertToolboxDefToJson(toolboxXml);
        assert.isNotNull(toolboxDef);
        checkSimpleToolbox(toolboxDef, getSimpleJson());
      });
      test('Simple Toolbox: string', function () {
        let toolbox = '<xml>';
        toolbox += '  <block type="controls_if"></block>';
        toolbox += '  <block type="controls_whileUntil"></block>';
        toolbox += '</xml>';

        const toolboxJson = {
          'contents': [
            {
              'kind': 'block',
              'type': 'controls_if',
            },
            {
              'kind': 'block',
              'type': 'controls_if',
            },
          ],
        };

        const toolboxDef =
          Blockly.utils.toolbox.convertToolboxDefToJson(toolbox);
        assert.isNotNull(toolboxDef);
        checkSimpleToolbox(toolboxDef, toolboxJson);
      });
      test('Category Toolbox: string', function () {
        let toolbox = '<xml>';
        toolbox += '  <category name="a"></category>';
        toolbox += '  <category name="b"></category>';
        toolbox += '</xml>';

        const toolboxJson = {
          'contents': [
            {
              'kind': 'category',
              'name': 'a',
            },
            {
              'kind': 'category',
              'name': 'b',
            },
          ],
        };

        const toolboxDef =
          Blockly.utils.toolbox.convertToolboxDefToJson(toolbox);
        assert.isNotNull(toolboxDef);
        checkSimpleToolbox(toolboxDef, toolboxJson);
      });
    });
    suite('parseFlyout', function () {
      test('Array of Nodes', function () {
        const xmlList = getXmlArray();
        const flyoutDef =
          Blockly.utils.toolbox.convertFlyoutDefToJsonArray(xmlList);
        checkContents(flyoutDef, getSimpleJson()['contents']);
      });
      test('NodeList', function () {
        const nodeList = document.getElementById('toolbox-simple')?.childNodes;
        assert.exists(nodeList);
        const flyoutDef =
          Blockly.utils.toolbox.convertFlyoutDefToJsonArray(nodeList);
        checkContents(flyoutDef, getSimpleJson()['contents']);
      });
      test('List of json', function () {
        const jsonList = getSimpleJson()['contents'];
        const flyoutDef =
          Blockly.utils.toolbox.convertFlyoutDefToJsonArray(jsonList);
        checkContents(flyoutDef, getSimpleJson()['contents']);
      });
      test('Json', function () {
        const flyoutDef =
          Blockly.utils.toolbox.convertFlyoutDefToJsonArray(getSimpleJson());
        checkContents(flyoutDef, getSimpleJson()['contents']);
      });
    });
  });
  suite('Nested Categories', function () {
    test('Child categories visible if all ancestors expanded', function () {
      toolbox.render(getDeeplyNestedJSON());
      const items = toolbox.getToolboxItems();
      const outerCategory = items[0];
      const middleCategory = items[1];
      const innerCategory = items[2];
      assert.instanceOf(outerCategory, Blockly.CollapsibleToolboxCategory);
      assert.instanceOf(middleCategory, Blockly.CollapsibleToolboxCategory);
      assert.instanceOf(innerCategory, Blockly.ToolboxCategory);

      outerCategory.toggleExpanded();
      middleCategory.toggleExpanded();
      innerCategory.show();

      assert.isTrue(
        innerCategory.isVisible(),
        'All ancestors are expanded, so category should be visible',
      );
    });
    test('Child categories not visible if any ancestor not expanded', function () {
      toolbox.render(getDeeplyNestedJSON());
      const items = toolbox.getToolboxItems();
      const middleCategory = items[1];
      const innerCategory = items[2];
      assert.instanceOf(middleCategory, Blockly.CollapsibleToolboxCategory);
      assert.instanceOf(innerCategory, Blockly.ToolboxCategory);

      // Don't expand the outermost category
      // Even though the direct parent of inner is expanded, it shouldn't be visible
      // because all ancestor categories need to be visible, not just parent
      middleCategory.toggleExpanded();
      innerCategory.show();

      assert.isFalse(
        innerCategory.isVisible(),
        'Not all ancestors are expanded, so category should not be visible',
      );
    });
  });
  suite('delete area', function () {
    test('Keyboard drag - wouldDelete returns false', function () {
      // Create a deletable block
      defineBasicBlockWithField();
      const block = toolbox.getWorkspace().newBlock('test_field_block');
      block.initSvg();
      block.render();

      // Stub KeyboardMover.mover.isMoving() to return true
      const isMovingStub = sinon
        .stub(Blockly.KeyboardMover.mover, 'isMoving')
        .returns(true);

      try {
        const result = toolbox.wouldDelete(block);
        assert.isFalse(
          result,
          'wouldDelete should return false during keyboard move',
        );
      } finally {
        isMovingStub.restore();
      }
    });
  });
});
