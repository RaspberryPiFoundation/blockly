/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {assert} from 'chai';
import sinon from 'sinon';
import {
  createRenderedBlock,
  defineMutatorBlocks,
} from './test_helpers/block_definitions.ts';
import {assertEventFired, assertEventNotFired} from './test_helpers/events.js';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Mutator', function () {
  const eventListener = sinon.spy();

  setup(function () {
    sharedTestSetup.call(this);
  });

  suite('Firing change event', function () {
    setup(function () {
      this.workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      defineMutatorBlocks();
      this.workspace.addChangeListener(eventListener);
    });

    teardown(function () {
      Blockly.Extensions.unregister('xml_mutator');
      Blockly.Extensions.unregister('jso_mutator');
      this.workspace.removeChangeListener(eventListener);
      eventListener.resetHistory();
      sharedTestTeardown.call(this);
    });

    test('No change', async function () {
      const block = createRenderedBlock(this.workspace, 'xml_block');
      const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await icon.setBubbleVisible(true);
      const mutatorWorkspace = icon.getWorkspace();
      // Trigger mutator change listener.
      createRenderedBlock(mutatorWorkspace, 'checkbox_block');
      assertEventNotFired(
        this.clock,
        eventListener,
        Blockly.Events.BlockChange,
        {element: 'mutation'},
      );
    });

    test('XML', async function () {
      const block = createRenderedBlock(this.workspace, 'xml_block');
      const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await icon.setBubbleVisible(true);
      const mutatorWorkspace = icon.getWorkspace();
      mutatorWorkspace
        .getBlockById('check_block')
        .setFieldValue('TRUE', 'CHECK');
      this.clock.runAll();
      assert.isTrue(
        eventListener
          .getCalls()
          .some(
            ({args}) =>
              args[0].type === Blockly.Events.BLOCK_CHANGE &&
              args[0].element === 'mutation' &&
              /<mutation.*><\/mutation>/.test(args[0].newValue),
          ),
      );
    });

    test('JSO', async function () {
      const block = createRenderedBlock(this.workspace, 'jso_block');
      const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await icon.setBubbleVisible(true);
      const mutatorWorkspace = icon.getWorkspace();
      mutatorWorkspace
        .getBlockById('check_block')
        .setFieldValue('TRUE', 'CHECK');
      this.clock.runAll();
      assertEventFired(
        eventListener,
        Blockly.Events.BlockChange,
        {
          element: 'mutation',
          newValue: '{"hasInput":true}',
        },
        this.workspace.id,
        block.id,
      );
    });
  });
  suite('ARIA', function () {
    setup(async function () {
      this.workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      const block = createRenderedBlock(this.workspace, 'controls_if');
      this.icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await this.icon.setBubbleVisible(true);
      this.bubble = this.icon.getBubble();
    });

    function getFocusableAriaLabel(iFocusable) {
      return iFocusable.getFocusableElement().getAttribute('aria-label');
    }

    teardown(function () {
      sharedTestTeardown.call(this);
    });

    test('Bubble has working ARIA label provider', function () {
      const label = getFocusableAriaLabel(this.bubble);
      assert.equal(label, 'Block editor workspace');
    });
    test('Bubble has ARIA role of group', function () {
      assert.equal(
        this.bubble.getFocusableElement().getAttribute('role'),
        'group',
      );
    });
    test('Bubble uses function provider ARIA label when provided', function () {
      this.bubble.setAriaLabelProvider(() => 'Custom mutator label');
      const label = getFocusableAriaLabel(this.bubble);
      assert.equal(label, 'Custom mutator label');
    });
    test('Bubble uses string provider ARIA label when provided', function () {
      this.bubble.setAriaLabelProvider('Custom mutator label');
      const label = getFocusableAriaLabel(this.bubble);
      assert.equal(label, 'Custom mutator label');
    });
    test('Mutator icon label changes when bubble is opened', async function () {
      const openLabel = getFocusableAriaLabel(this.icon);
      assert.equal(openLabel, 'Close block editor');
      const visible = this.icon.setBubbleVisible(false);
      await this.clock.runAllAsync();
      await visible;
      const closedLabel = getFocusableAriaLabel(this.icon);
      assert.equal(closedLabel, 'Edit this block');
    });
    test('Bubble uses default ARIA label when no provider is set', function () {
      this.bubble.setAriaLabelProvider(null);
      const label = getFocusableAriaLabel(this.bubble);
      assert.equal(label, 'Bubble');
    });
  });

  suite('Disposing the block', function () {
    setup(function () {
      this.workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      this.block = createRenderedBlock(this.workspace, 'controls_if');
      this.icon = this.block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      this.workspace.addChangeListener(eventListener);
    });

    teardown(function () {
      this.workspace.removeChangeListener(eventListener);
      eventListener.resetHistory();
      sharedTestTeardown.call(this);
    });

    test('while the bubble is opening does not open it', async function () {
      const opening = this.icon.setBubbleVisible(true);
      this.block.dispose();
      await opening;

      assert.isFalse(this.icon.bubbleIsVisible());
      assertEventNotFired(
        this.clock,
        eventListener,
        Blockly.Events.BubbleOpen,
        {},
        this.workspace.id,
        this.block.id,
      );
    });

    test('while the bubble is closing does not fire a close event', async function () {
      await this.icon.setBubbleVisible(true);
      const closing = this.icon.setBubbleVisible(false);
      this.clock.runAll();
      this.block.dispose();
      await closing;

      assertEventNotFired(
        this.clock,
        eventListener,
        Blockly.Events.BubbleOpen,
        {isOpen: false},
        this.workspace.id,
        this.block.id,
      );
    });
  });
});
