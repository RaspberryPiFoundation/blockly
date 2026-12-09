/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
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
  let clock: sinon.SinonFakeTimers;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
  });

  suite('Firing change event', function () {
    let workspace: Blockly.WorkspaceSvg;

    setup(function () {
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      defineMutatorBlocks();
      workspace.addChangeListener(eventListener);
    });

    teardown(function (this: Mocha.Context) {
      Blockly.Extensions.unregister('xml_mutator');
      Blockly.Extensions.unregister('jso_mutator');
      workspace.removeChangeListener(eventListener);
      eventListener.resetHistory();
      sharedTestTeardown.call(this, workspace);
    });

    test('No change', async function () {
      const block = createRenderedBlock(workspace, 'xml_block');
      const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      assert.exists(icon);
      await icon.setBubbleVisible(true);
      const mutatorWorkspace = icon.getWorkspace();
      assert.exists(mutatorWorkspace);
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
      const block = createRenderedBlock(workspace, 'xml_block');
      const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      assert.exists(icon);
      await icon?.setBubbleVisible(true);
      const mutatorWorkspace = icon?.getWorkspace();
      mutatorWorkspace
        ?.getBlockById('check_block')
        ?.setFieldValue('TRUE', 'CHECK');
      clock.runAll();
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
      const block = createRenderedBlock(workspace, 'jso_block');
      const icon = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      await icon?.setBubbleVisible(true);
      const mutatorWorkspace = icon?.getWorkspace();
      mutatorWorkspace
        ?.getBlockById('check_block')
        ?.setFieldValue('TRUE', 'CHECK');
      clock.runAll();
      assertEventFired(
        eventListener,
        Blockly.Events.BlockChange,
        {
          element: 'mutation',
          newValue: '{"hasInput":true}',
        },
        workspace.id,
        block.id,
      );
    });
  });
  suite('ARIA', function () {
    let workspace: Blockly.WorkspaceSvg;
    let icon: Blockly.icons.MutatorIcon;
    let bubble: Blockly.bubbles.MiniWorkspaceBubble;

    setup(async function () {
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      const block = createRenderedBlock(workspace, 'controls_if');
      const icon_ = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      assert.exists(icon_);
      icon = icon_;
      await icon.setBubbleVisible(true);
      const bubble_ = icon.getBubble();
      assert.exists(bubble_);
      bubble = bubble_;
    });

    function getFocusableAriaLabel(iFocusable: Blockly.IFocusableNode) {
      return iFocusable.getFocusableElement().getAttribute('aria-label');
    }

    teardown(function (this: Mocha.Context) {
      sharedTestTeardown.call(this, workspace);
    });

    test('Bubble has working ARIA label provider', function () {
      const label = getFocusableAriaLabel(bubble);
      assert.equal(label, 'Block editor workspace');
    });
    test('Bubble has ARIA role of group', function () {
      assert.equal(bubble.getFocusableElement().getAttribute('role'), 'group');
    });
    test('Bubble uses function provider ARIA label when provided', function () {
      bubble.setAriaLabelProvider(() => 'Custom mutator label');
      const label = getFocusableAriaLabel(bubble);
      assert.equal(label, 'Custom mutator label');
    });
    test('Bubble uses string provider ARIA label when provided', function () {
      bubble.setAriaLabelProvider('Custom mutator label');
      const label = getFocusableAriaLabel(bubble);
      assert.equal(label, 'Custom mutator label');
    });
    test('Mutator icon label changes when bubble is opened', async function () {
      const openLabel = getFocusableAriaLabel(icon);
      assert.equal(openLabel, 'Close block editor');
      const visible = icon.setBubbleVisible(false);
      await clock.runAllAsync();
      await visible;
      const closedLabel = getFocusableAriaLabel(icon);
      assert.equal(closedLabel, 'Edit this block');
    });
    test('Bubble uses default ARIA label when no provider is set', function () {
      bubble.setAriaLabelProvider(null);
      const label = getFocusableAriaLabel(bubble);
      assert.equal(label, 'Bubble');
    });
  });

  suite('Disposing the block', function () {
    let workspace: Blockly.WorkspaceSvg;
    let block: Blockly.BlockSvg;
    let icon: Blockly.icons.MutatorIcon;

    setup(function () {
      workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
      block = createRenderedBlock(workspace, 'controls_if');
      const icon_ = block.getIcon(Blockly.icons.MutatorIcon.TYPE);
      assert.exists(icon_);
      icon = icon_;
      workspace.addChangeListener(eventListener);
    });

    teardown(function (this: Mocha.Context) {
      workspace.removeChangeListener(eventListener);
      eventListener.resetHistory();
      sharedTestTeardown.call(this, workspace);
    });

    test('while the bubble is opening does not open it', async function () {
      const opening = icon.setBubbleVisible(true);
      block.dispose();
      await opening;

      assert.isFalse(icon.bubbleIsVisible());
      assertEventNotFired(
        this.clock,
        eventListener,
        Blockly.Events.BubbleOpen,
        {},
        workspace.id,
        block.id,
      );
    });

    test('while the bubble is closing does not fire a close event', async function () {
      await icon.setBubbleVisible(true);
      const closing = icon.setBubbleVisible(false);
      clock.runAll();
      block.dispose();
      await closing;

      assertEventNotFired(
        this.clock,
        eventListener,
        Blockly.Events.BubbleOpen,
        {isOpen: false},
        workspace.id,
        block.id,
      );
    });
  });
});
