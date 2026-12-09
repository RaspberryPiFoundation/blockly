/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import {FocusableTreeImpl} from './test_helpers/focusable_tree.ts';
import {
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('FocusableTreeTraverser', function () {
  let testFocusableTree1: FocusableTreeImpl;
  let testFocusableTree1Node1: Blockly.IFocusableNode;
  let testFocusableTree1Node1Child1: Blockly.IFocusableNode;
  let testFocusableTree1Node2: Blockly.IFocusableNode;
  let testFocusableNestedTree4: FocusableTreeImpl;
  let testFocusableNestedTree4Node1: Blockly.IFocusableNode;
  let testFocusableNestedTree5: FocusableTreeImpl;
  let testFocusableNestedTree5Node1: Blockly.IFocusableNode;
  let testFocusableTree2: FocusableTreeImpl;
  let testFocusableTree2Node1: Blockly.IFocusableNode;

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);

    const createFocusableTree = function (
      rootElementId: string,
      nestedTrees: Blockly.IFocusableTree[],
    ) {
      const element = document.getElementById(rootElementId);
      assert.exists(element);
      return new FocusableTreeImpl(element, nestedTrees || []);
    };
    const createFocusableNode = function (
      tree: FocusableTreeImpl,
      elementId: string,
    ) {
      const element = document.getElementById(elementId);
      assert.exists(element);
      return tree.addNode(element);
    };

    testFocusableTree1 = createFocusableTree('testFocusableTree1', []);
    testFocusableTree1Node1 = createFocusableNode(
      testFocusableTree1,
      'testFocusableTree1.node1',
    );
    testFocusableTree1Node1Child1 = createFocusableNode(
      testFocusableTree1,
      'testFocusableTree1.node1.child1',
    );
    testFocusableTree1Node2 = createFocusableNode(
      testFocusableTree1,
      'testFocusableTree1.node2',
    );
    testFocusableNestedTree4 = createFocusableTree(
      'testFocusableNestedTree4',
      [],
    );
    testFocusableNestedTree4Node1 = createFocusableNode(
      testFocusableNestedTree4,
      'testFocusableNestedTree4.node1',
    );
    testFocusableNestedTree5 = createFocusableTree(
      'testFocusableNestedTree5',
      [],
    );
    testFocusableNestedTree5Node1 = createFocusableNode(
      testFocusableNestedTree5,
      'testFocusableNestedTree5.node1',
    );
    testFocusableTree2 = createFocusableTree('testFocusableTree2', [
      testFocusableNestedTree4,
      testFocusableNestedTree5,
    ]);
    testFocusableTree2Node1 = createFocusableNode(
      testFocusableTree2,
      'testFocusableTree2.node1',
    );
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this);

    const removeFocusIndicators = function (elementId: string) {
      const element = document.getElementById(elementId);
      assert.exists(element);
      element.classList.remove(
        Blockly.FocusManager.ACTIVE_FOCUS_NODE_CSS_CLASS_NAME,
        Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME,
      );
    };

    // Ensure all node CSS styles are reset so that state isn't leaked between tests.
    removeFocusIndicators('testFocusableTree1');
    removeFocusIndicators('testFocusableTree1.node1');
    removeFocusIndicators('testFocusableTree1.node1.child1');
    removeFocusIndicators('testFocusableTree1.node2');
    removeFocusIndicators('testFocusableTree2');
    removeFocusIndicators('testFocusableTree2.node1');
    removeFocusIndicators('testFocusableNestedTree4');
    removeFocusIndicators('testFocusableNestedTree4.node1');
    removeFocusIndicators('testFocusableNestedTree5');
    removeFocusIndicators('testFocusableNestedTree5.node1');
  });

  suite('findFocusedNode()', function () {
    test('for tree with no highlights returns null', function () {
      const tree = testFocusableTree1;

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.isNull(finding);
    });

    test('for tree with root active highlight returns root node', function () {
      const tree = testFocusableTree1;
      const rootNode = tree.getRootFocusableNode();
      rootNode
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.ACTIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, rootNode);
    });

    test('for tree with root passive highlight returns root node', function () {
      const tree = testFocusableTree1;
      const rootNode = tree.getRootFocusableNode();
      rootNode
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, rootNode);
    });

    test('for tree with node active highlight returns node', function () {
      const tree = testFocusableTree1;
      const node = testFocusableTree1Node1;
      node
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.ACTIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, node);
    });

    test('for tree with node passive highlight returns node', function () {
      const tree = testFocusableTree1;
      const node = testFocusableTree1Node1;
      node
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, node);
    });

    test('for tree with nested node active highlight returns node', function () {
      const tree = testFocusableTree1;
      const node = testFocusableTree1Node1Child1;
      node
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.ACTIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, node);
    });

    test('for tree with nested node passive highlight returns node', function () {
      const tree = testFocusableTree1;
      const node = testFocusableTree1Node1Child1;
      node
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, node);
    });

    test('for tree with nested tree root active no parent highlights returns root', function () {
      const tree = testFocusableNestedTree4;
      const rootNode = testFocusableNestedTree4.getRootFocusableNode();
      rootNode
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.ACTIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, rootNode);
    });

    test('for tree with nested tree root passive no parent highlights returns root', function () {
      const tree = testFocusableNestedTree4;
      const rootNode = testFocusableNestedTree4.getRootFocusableNode();
      rootNode
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, rootNode);
    });

    test('for tree with nested tree node active no parent highlights returns node', function () {
      const tree = testFocusableNestedTree4;
      const node = testFocusableNestedTree4Node1;
      node
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.ACTIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, node);
    });

    test('for tree with nested tree root passive no parent highlights returns null', function () {
      const tree = testFocusableNestedTree4;
      const node = testFocusableNestedTree4Node1;
      node
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding = Blockly.FocusableTreeTraverser.findFocusedNode(tree);

      assert.strictEqual(finding, node);
    });

    test('for tree with nested tree root active parent node passive returns parent node', function () {
      const rootNode = testFocusableNestedTree4.getRootFocusableNode();
      testFocusableTree2Node1
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);
      rootNode
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.ACTIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding =
        Blockly.FocusableTreeTraverser.findFocusedNode(testFocusableTree2);

      assert.strictEqual(finding, testFocusableTree2Node1);
    });

    test('for tree with nested tree root passive parent node passive returns parent node', function () {
      const rootNode = testFocusableNestedTree4.getRootFocusableNode();
      testFocusableTree2Node1
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);
      rootNode
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding =
        Blockly.FocusableTreeTraverser.findFocusedNode(testFocusableTree2);

      assert.strictEqual(finding, testFocusableTree2Node1);
    });

    test('for tree with nested tree node active parent node passive returns parent node', function () {
      const node = testFocusableNestedTree4Node1;
      testFocusableTree2Node1
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);
      node
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.ACTIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding =
        Blockly.FocusableTreeTraverser.findFocusedNode(testFocusableTree2);

      assert.strictEqual(finding, testFocusableTree2Node1);
    });

    test('for tree with nested tree node passive parent node passive returns parent node', function () {
      const node = testFocusableNestedTree4Node1;
      testFocusableTree2Node1
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);
      node
        .getFocusableElement()
        .classList.add(Blockly.FocusManager.PASSIVE_FOCUS_NODE_CSS_CLASS_NAME);

      const finding =
        Blockly.FocusableTreeTraverser.findFocusedNode(testFocusableTree2);

      assert.strictEqual(finding, testFocusableTree2Node1);
    });
  });

  suite('findFocusableNodeFor()', function () {
    test('for element without ID returns null', function () {
      const tree = testFocusableTree1;
      const rootNode = tree.getRootFocusableNode();
      const rootElem = rootNode.getFocusableElement();
      const oldId = rootElem.id;
      // Normally it's not valid to miss an ID, but it can realistically happen.
      rootElem.removeAttribute('id');

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        rootElem,
        tree,
      );
      // Restore the ID for other tests.
      rootElem.setAttribute('id', oldId);

      assert.isNull(finding);
    });

    test('for element with null ID returns null', function () {
      const tree = testFocusableTree1;
      const rootNode = tree.getRootFocusableNode();
      const rootElem = rootNode.getFocusableElement();
      const oldId = rootElem.id;
      // Normally it's not valid to miss an ID, but it can realistically happen.
      rootElem.removeAttribute('id');

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        rootElem,
        tree,
      );
      // Restore the ID for other tests.
      rootElem.setAttribute('id', oldId);

      assert.isNull(finding);
    });

    test('for element with null ID string returns null', function () {
      const tree = testFocusableTree1;
      const rootNode = tree.getRootFocusableNode();
      const rootElem = rootNode.getFocusableElement();
      const oldId = rootElem.id;
      // This is a quirky version of the null variety above that's actually
      // functionallity equivalent (since 'null' is converted to a string).
      rootElem.setAttribute('id', 'null');

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        rootElem,
        tree,
      );
      // Restore the ID for other tests.
      rootElem.setAttribute('id', oldId);

      assert.isNull(finding);
    });

    test('for element with empty ID returns null', function () {
      const tree = testFocusableTree1;
      const rootNode = tree.getRootFocusableNode();
      const rootElem = rootNode.getFocusableElement();
      const oldId = rootElem.id;
      // An empty ID is invalid since it will potentially conflict with other
      // elements, and element IDs must be unique for focus management.
      rootElem.setAttribute('id', '');

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        rootElem,
        tree,
      );
      // Restore the ID for other tests.
      rootElem.setAttribute('id', oldId);

      assert.isNull(finding);
    });

    test('for root element returns root', function () {
      const tree = testFocusableTree1;
      const rootNode = tree.getRootFocusableNode();
      const rootElem = rootNode.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        rootElem,
        tree,
      );

      assert.strictEqual(finding, rootNode);
    });

    test('for element for different tree root returns null', function () {
      const tree = testFocusableTree1;
      const rootNode = testFocusableTree2.getRootFocusableNode();
      const rootElem = rootNode.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        rootElem,
        tree,
      );

      assert.isNull(finding);
    });

    test('for element for different tree node returns null', function () {
      const tree = testFocusableTree1;
      const nodeElem = testFocusableTree2Node1.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        nodeElem,
        tree,
      );

      assert.isNull(finding);
    });

    test('for node element in tree returns node', function () {
      const tree = testFocusableTree1;
      const nodeElem = testFocusableTree1Node1.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        nodeElem,
        tree,
      );

      assert.strictEqual(finding, testFocusableTree1Node1);
    });

    test('for non-node element in tree returns root', function () {
      const tree = testFocusableTree1;
      const unregElem = document.getElementById(
        'testFocusableTree1.node2.unregisteredChild1',
      );
      assert.exists(unregElem);

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        unregElem,
        tree,
      );

      // An unregistered element should map to the closest node.
      assert.strictEqual(finding, testFocusableTree1Node2);
    });

    test('for unregistered tab stop in tree returns null', function () {
      const tree = testFocusableTree1;
      const unregElem = document.getElementById(
        'testFocusableTree1.node2.unregisteredChild1',
      );
      assert.exists(unregElem);
      unregElem.setAttribute('tabindex', '0');

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        unregElem,
        tree,
      );

      assert.isNull(finding);
    });

    test('for unregistered tabindex -1 element in tree returns closest node', function () {
      const tree = testFocusableTree1;
      const unregElem = document.getElementById(
        'testFocusableTree1.node2.unregisteredChild1',
      );
      assert.exists(unregElem);
      unregElem.setAttribute('tabindex', '-1');

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        unregElem,
        tree,
      );

      assert.strictEqual(finding, testFocusableTree1Node2);
    });

    test('for nested node element in tree returns node', function () {
      const tree = testFocusableTree1;
      const nodeElem = testFocusableTree1Node1Child1.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        nodeElem,
        tree,
      );

      // The nested node should be returned.
      assert.strictEqual(finding, testFocusableTree1Node1Child1);
    });

    test('for nested node element in tree returns node', function () {
      const tree = testFocusableTree1;
      const unregElem = document.getElementById(
        'testFocusableTree1.node1.child1.unregisteredChild1',
      );
      assert.exists(unregElem);

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        unregElem,
        tree,
      );

      // An unregistered element should map to the closest node.
      assert.strictEqual(finding, testFocusableTree1Node1Child1);
    });

    test('for nested node element in tree returns node', function () {
      const tree = testFocusableTree1;
      const unregElem = document.getElementById(
        'testFocusableTree1.unregisteredChild1',
      );
      assert.exists(unregElem);

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        unregElem,
        tree,
      );

      // An unregistered element should map to the closest node (or root).
      assert.strictEqual(finding, tree.getRootFocusableNode());
    });

    test('for nested tree root returns nested tree root', function () {
      const tree = testFocusableNestedTree4;
      const rootNode = tree.getRootFocusableNode();
      const rootElem = rootNode.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        rootElem,
        tree,
      );

      assert.strictEqual(finding, rootNode);
    });

    test('for nested tree node returns nested tree node', function () {
      const tree = testFocusableNestedTree4;
      const nodeElem = testFocusableNestedTree4Node1.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        nodeElem,
        tree,
      );

      // The node of the nested tree should be returned.
      assert.strictEqual(finding, testFocusableNestedTree4Node1);
    });

    test('for nested element in nested tree node returns nearest nested node', function () {
      const tree = testFocusableNestedTree4;
      const unregElem = document.getElementById(
        'testFocusableNestedTree4.node1.unregisteredChild1',
      );
      assert.exists(unregElem);

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        unregElem,
        tree,
      );

      // An unregistered element should map to the closest node.
      assert.strictEqual(finding, testFocusableNestedTree4Node1);
    });

    test('for nested tree node under root with different tree base returns null', function () {
      const tree = testFocusableTree2;
      const nodeElem = testFocusableNestedTree5Node1.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        nodeElem,
        tree,
      );

      // The nested node hierarchically sits below the outer tree, but using
      // that tree as the basis should yield null since it's not a direct child.
      assert.isNull(finding);
    });

    test('for nested tree node under node with different tree base returns null', function () {
      const tree = testFocusableTree2;
      const nodeElem = testFocusableNestedTree4Node1.getFocusableElement();

      const finding = Blockly.FocusableTreeTraverser.findFocusableNodeFor(
        nodeElem,
        tree,
      );

      // The nested node hierarchically sits below the outer tree, but using
      // that tree as the basis should yield null since it's not a direct child.
      assert.isNull(finding);
    });
  });
});
