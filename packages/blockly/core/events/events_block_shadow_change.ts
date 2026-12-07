/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import type {Block} from '../block.js';
import * as registry from '../registry.js';
import type {State} from '../serialization/blocks.js';
import type {Workspace} from '../workspace.js';
import type {BlockBaseJson} from './events_block_base.js';
import {BlockBase} from './events_block_base.js';
import {EventType} from './type.js';

/**
 * Notifies listeners when the shadow state of one of a block's input
 * connections, or of its next connection, has changed.
 */
export class BlockShadowChange extends BlockBase {
  override type = EventType.BLOCK_SHADOW_CHANGE;

  /**
   * The name of the input whose shadow changed, or null if the shadow on the
   * block's next connection changed.
   */
  inputName: string | null = null;

  /** The previous shadow state, or null if there was no shadow. */
  oldState: State | null = null;

  /** The new shadow state, or null if the shadow was removed. */
  newState: State | null = null;

  /**
   * @param block The block that owns the connection. Undefined for a blank
   *     event.
   * @param inputName The name of the input whose shadow changed, or null for
   *     the next connection.
   * @param oldState The previous shadow state.
   * @param newState The new shadow state.
   */
  constructor(
    block?: Block,
    inputName: string | null = null,
    oldState: State | null = null,
    newState: State | null = null,
  ) {
    super(block);
    if (!block) return; // Blank event to be populated by fromJson.

    this.inputName = inputName;
    this.oldState = oldState;
    this.newState = newState;
  }

  /**
   * Encodes the event as JSON.
   *
   * @returns JSON representation.
   */
  override toJson(): BlockShadowChangeJson {
    const json = super.toJson() as BlockShadowChangeJson;
    json['inputName'] = this.inputName;
    json['oldState'] = this.oldState;
    json['newState'] = this.newState;
    return json;
  }

  /**
   * Deserializes the JSON event.
   *
   * @param event The event to append new properties to. Should be a subclass
   *     of BlockShadowChange, but we can't specify that due to the fact that
   *     parameters to static methods in subclasses must be supertypes of
   *     parameters to static methods in superclasses.
   * @internal
   */
  static fromJson(
    json: BlockShadowChangeJson,
    workspace: Workspace,
    event?: any,
  ): BlockShadowChange {
    const newEvent = super.fromJson(
      json,
      workspace,
      event ?? new BlockShadowChange(),
    ) as BlockShadowChange;
    newEvent.inputName = json['inputName'];
    newEvent.oldState = json['oldState'];
    newEvent.newState = json['newState'];
    return newEvent;
  }

  /**
   * Does this event record any change of state?
   *
   * @returns False if something changed.
   */
  override isNull(): boolean {
    // Both states come from Connection.getShadowState(true), which serializes
    // with a stable key order, so comparing the strings compares by value.
    return JSON.stringify(this.oldState) === JSON.stringify(this.newState);
  }

  /**
   * Runs the event.
   *
   * @param forward True if run forward, false if run backward (undo).
   */
  override run(forward: boolean) {
    const block = this.blockId
      ? this.getEventWorkspace_().getBlockById(this.blockId)
      : null;
    if (!block) {
      throw new Error(
        'The associated block is undefined. Either pass a block to the ' +
          'constructor, or call fromJson.',
      );
    }

    const connection =
      this.inputName === null
        ? block.nextConnection
        : block.getInput(this.inputName)?.connection;
    if (!connection) {
      console.warn(
        "Can't set the shadow of a non-existent connection: " +
          (this.inputName ?? 'next connection'),
      );
      return;
    }
    connection.setShadowState(forward ? this.newState : this.oldState);
  }
}

export interface BlockShadowChangeJson extends BlockBaseJson {
  inputName: string | null;
  oldState: State | null;
  newState: State | null;
}

registry.register(
  registry.Type.EVENT,
  EventType.BLOCK_SHADOW_CHANGE,
  BlockShadowChange,
);
