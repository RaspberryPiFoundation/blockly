/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as eventUtils from '#core/events/utils.js';
import {FocusManager} from '#core/focus_manager.js';
import sinon from 'sinon';

/**
 * Path to Blockly's media directory, relative to the test harness page
 * (tests/mocha/index.html).
 * @type {string}
 */
const TEST_MEDIA_PATH = '../../media/';

/**
 * Default options for Blockly.inject in tests. Media is loaded from the local
 * instance so that tests never fetch assets over the network. Spread this to
 * add or override options, e.g.
 *
 *     Blockly.inject('blocklyDiv', {...DEFAULT_INJECT_OPTIONS, rtl: true});
 */
export const DEFAULT_INJECT_OPTIONS = Object.freeze({
  media: TEST_MEDIA_PATH,
  scrollbars: true,
});

/**
 * Safely disposes of Blockly workspace, logging any errors.
 * Assumes that sharedTestSetup has also been called. This should be called
 * using workspaceTeardown.call(this).
 * @param {!Blockly.Workspace} workspace The workspace to dispose.
 */
export function workspaceTeardown(workspace) {
  try {
    this.clock.runAll(); // Run all queued setTimeout calls.
    workspace.dispose();
    this.clock.runAll(); // Run all remaining queued setTimeout calls.
  } catch (e) {
    const testRef = this.currentTest || this.test;
    console.error(testRef.fullTitle() + '\n', e);
  }
}

/**
 * Creates stub for Blockly.Events.fire that advances the clock forward after
 * the event fires so it is processed immediately instead of on a timeout.
 * @param {!SinonClock} clock The sinon clock.
 * @return {!SinonStub} The created stub.
 * @private
 */
function createEventsFireStubFireImmediately_(clock) {
  const stub = sinon.stub(eventUtils.TEST_ONLY, 'fireInternal');
  stub.callsFake(function (event) {
    // Call original method.
    stub.wrappedMethod.call(this, ...arguments);
    // Advance clock forward to run any queued events.
    clock.runAll();
  });
  return stub;
}

/**
 * Adds message to shared cleanup object so that it is cleaned from
 *    Blockly.Messages global in sharedTestTeardown.
 * @param {!Object} sharedCleanupObj The shared cleanup object created in
 *    sharedTestSetup.
 * @param {string} message The message to add to shared cleanup object.
 */
export function addMessageToCleanup(sharedCleanupObj, message) {
  sharedCleanupObj.messagesCleanup_.push(message);
}

/**
 * Adds block type to shared cleanup object so that it is cleaned from
 *    Blockly.Blocks global in sharedTestTeardown.
 * @param {!Object} sharedCleanupObj The shared cleanup object created in
 *    sharedTestSetup.
 * @param {string} blockType The block type to add to shared cleanup object.
 */
export function addBlockTypeToCleanup(sharedCleanupObj, blockType) {
  sharedCleanupObj.blockTypesCleanup_.push(blockType);
}

/**
 * Wraps Blockly.defineBlocksWithJsonArray using stub in order to keep track of
 * block types passed in to method on shared cleanup object so they are cleaned
 * from Blockly.Blocks global in sharedTestTeardown.
 * @param {!Object} sharedCleanupObj The shared cleanup object created in
 *    sharedTestSetup.
 * @private
 */
function wrapDefineBlocksWithJsonArrayWithCleanup_(sharedCleanupObj) {
  const stub = sinon.stub(
    Blockly.common.TEST_ONLY,
    'defineBlocksWithJsonArrayInternal',
  );
  stub.callsFake(function (jsonArray) {
    if (jsonArray) {
      jsonArray.forEach((jsonBlock) => {
        if (jsonBlock) {
          addBlockTypeToCleanup(sharedCleanupObj, jsonBlock['type']);
        }
      });
    }
    // Calls original method.
    stub.wrappedMethod.call(this, ...arguments);
  });
}

/**
 * The state sharedTestSetup() installs.
 * @typedef {{
 *   clock: import('sinon').SinonFakeTimers,
 *   eventsFireStub: (import('sinon').SinonStub),
 *   globalDocumentEventListeners: {type: string, listener: () => void}[],
 * }} SharedTestState
 */

/**
 * Shared setup method that sets up fake timer for clock so that pending
 * setTimeout calls can be cleared in test teardown along with other common
 * stubs. Should be called in setup of outermost suite using
 * sharedTestSetup.call(this).
 * The sinon fake timer defined on this.clock_ should not be reset in tests to
 * avoid causing issues with cleanup in sharedTestTeardown.
 *
 * Stubs created in this setup (unless disabled by options passed):
 *  - Blockly.Events.fire - this.eventsFireStub - wraps fire event to trigger
 *      fireNow_ call immediately, rather than on timeout
 *  - Blockly.defineBlocksWithJsonArray - thin wrapper that adds logic to keep
 *      track of block types defined so that they can be undefined in
 *      sharedTestTeardown and calls original method.
 *
 * @this {Mocha.Context}
 * @param {Object<string, boolean>} options Options to enable/disable setup
 *    of certain stubs.
 * @return {SharedTestState} The state this setup created.
 */
export function sharedTestSetup(options = {}) {
  this.sharedSetupCalled_ = true;
  // Sandbox created for greater control when certain stubs are cleared.
  this.sharedSetupSandbox_ = sinon.createSandbox();
  this.clock = this.sharedSetupSandbox_.useFakeTimers();
  if (options['fireEventsNow'] === undefined || options['fireEventsNow']) {
    // Stubs event firing unless passed option "fireEventsNow: false"
    this.eventsFireStub = createEventsFireStubFireImmediately_(this.clock);
  }
  this.sharedCleanup = {
    blockTypesCleanup_: [],
    messagesCleanup_: [],
  };
  this.blockTypesCleanup_ = this.sharedCleanup.blockTypesCleanup_;
  this.messagesCleanup_ = this.sharedCleanup.messagesCleanup_;

  // Set up FocusManager to run in isolation for this test.
  this.globalDocumentEventListeners = [];
  const testState = this;
  const addDocumentEventListener = function (type, listener) {
    testState.globalDocumentEventListeners.push({type, listener});
    document.addEventListener(type, listener);
  };
  const specificFocusManager = new FocusManager(addDocumentEventListener);
  this.oldGetFocusManager = FocusManager.getFocusManager;
  FocusManager.getFocusManager = () => specificFocusManager;

  wrapDefineBlocksWithJsonArrayWithCleanup_(this.sharedCleanup);
  return {
    clock: this.clock,
    eventsFireStub: this.eventsFireStub,
    globalDocumentEventListeners: this.globalDocumentEventListeners,
  };
}

/**
 * Shared cleanup method that clears up pending setTimeout calls, disposes of
 * workspace, and resets global variables. Should be called in the teardown of
 * the same suite that called sharedTestSetup, using
 * sharedTestTeardown.call(this, workspace).
 * Fails an otherwise passing test that leaves an event group open, events
 * disabled, or undo recording off.
 * @this {Mocha.Context}
 * @param {?import('#core/blockly.js').Workspace} [workspace] The workspace to
 *     dispose, defaulting to whatever is on the Mocha context. Should be
 *     explicitly passed by TS tests.
 */
export function sharedTestTeardown(workspace = this.workspace) {
  const testRef = this.currentTest || this.test;
  if (!this.sharedSetupCalled_) {
    console.error('"' + testRef.fullTitle() + '" did not call sharedTestSetup');
  }

  // Remove the globally registered listener from FocusManager to avoid state
  // being shared across test boundaries.
  for (const registeredListener of this.globalDocumentEventListeners) {
    document.removeEventListener(
      registeredListener.type,
      registeredListener.listener,
    );
  }
  this.globalDocumentEventListeners = [];

  let leakedEventState = [];
  try {
    if (workspace) {
      workspaceTeardown.call(this, workspace);
      this.workspace = null;
    } else {
      this.clock.runAll(); // Run all queued setTimeout calls.
    }
  } catch (e) {
    console.error(testRef.fullTitle() + '\n', e);
  } finally {
    // Checked after disposing the workspace, which closes any field editor or
    // keyboard move that the test left open.
    leakedEventState = [
      eventUtils.getGroup() && 'an event group open',
      !eventUtils.isEnabled() && 'events disabled',
      !eventUtils.getRecordUndo() && 'undo recording off',
    ].filter(Boolean);
    // Clear Blockly.Event state.
    eventUtils.setGroup(false);
    while (!eventUtils.isEnabled()) {
      eventUtils.enable();
    }
    eventUtils.setRecordUndo(true);
    if (eventUtils.TEST_ONLY.FIRE_QUEUE.length) {
      // If this happens, it may mean that some previous test is missing cleanup
      // (i.e. a previous test added an event to the queue on a timeout that
      // did not use a stubbed clock).
      eventUtils.TEST_ONLY.FIRE_QUEUE.length = 0;
      console.warn(
        '"' +
          testRef.fullTitle() +
          '" needed cleanup of Blockly.Events.TEST_ONLY.FIRE_QUEUE. This may ' +
          'indicate leakage from an earlier test',
      );
    }

    // Clear focus while the fake clock is still installed. While an element
    // has focus, JSDom starts its animation frame interval on any DOM change,
    // using whatever setInterval is current. If that happens after the
    // restore below, later tests' animation frames end up on a real timer
    // their fake clock cannot run, so their events arrive late.
    document.activeElement?.blur?.();
    this.clock.runAll();

    // Restore all stubbed methods.
    this.sharedSetupSandbox_.restore();
    sinon.restore();

    const blockTypes = this.sharedCleanup.blockTypesCleanup_;
    for (let i = 0; i < blockTypes.length; i++) {
      delete Blockly.Blocks[blockTypes[i]];
    }
    const messages = this.sharedCleanup.messagesCleanup_;
    for (let i = 0; i < messages.length; i++) {
      delete Blockly.Msg[messages[i]];
    }

    Blockly.WidgetDiv.testOnly_setDiv(null);

    FocusManager.getFocusManager = this.oldGetFocusManager;
  }

  // Throwing here would make Mocha skip the rest of the suite.
  if (leakedEventState.length && testRef.state === 'passed') {
    this.test.error(
      new Error(
        `"${testRef.fullTitle()}" left ${leakedEventState.join(' and ')}. ` +
          'Restore Blockly.Events state before the test ends.',
      ),
    );
  }
}

/**
 * Creates stub for Blockly.utils.idGenerator.genUid that returns the provided id or ids.
 * Recommended to also assert that the stub is called the expected number of
 * times.
 * @param {string|!Array<string>} returnIds The return values to use for the
 *    created stub. If a single value is passed, then the stub always returns
 *    that value.
 * @return {!SinonStub} The created stub.
 */
export function createGenUidStubWithReturns(returnIds) {
  const stub = sinon.stub(Blockly.utils.idGenerator.TEST_ONLY, 'genUid');
  if (Array.isArray(returnIds)) {
    for (let i = 0; i < returnIds.length; i++) {
      stub.onCall(i).returns(returnIds[i]);
    }
  } else {
    stub.returns(returnIds);
  }
  return stub;
}
