/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import type {Block} from '../block.js';
import type {Workspace} from '../workspace.js';
import type {BlockBaseJson} from './events_block_base.js';
import {BlockBase} from './events_block_base.js';

/**
 * Abstract base class for events that change one of a block's own
 * permissions, such as whether it is deletable, editable, or movable.
 */
export abstract class BlockPermissionBase extends BlockBase {
  /** The previous value of the permission. */
  oldValue = false;

  /** The new value of the permission. */
  newValue = false;

  /**
   * @param block The changed block. Undefined for a blank event.
   * @param oldValue The previous value of the permission.
   * @param newValue The new value of the permission.
   */
  constructor(block?: Block, oldValue = false, newValue = false) {
    super(block);
    if (!block) return; // Blank event to be populated by fromJson.

    this.oldValue = oldValue;
    this.newValue = newValue;
  }

  /**
   * Applies a value of this event's permission to the given block.
   *
   * @param block The block to change.
   * @param value The value to set the permission to.
   * @internal
   */
  protected abstract setPermission(block: Block, value: boolean): void;

  /**
   * Encodes the event as JSON.
   *
   * @returns JSON representation.
   */
  override toJson(): BlockPermissionBaseJson {
    const json = super.toJson() as BlockPermissionBaseJson;
    json['oldValue'] = this.oldValue;
    json['newValue'] = this.newValue;
    return json;
  }

  /**
   * Deserializes the JSON event.
   *
   * @param event The event to append new properties to. Should be a subclass
   *     of BlockPermissionBase, but we can't specify that due to the fact that
   *     parameters to static methods in subclasses must be supertypes of
   *     parameters to static methods in superclasses.
   * @internal
   */
  static fromJson(
    json: BlockPermissionBaseJson,
    workspace: Workspace,
    event?: any,
  ): BlockPermissionBase {
    const newEvent = super.fromJson(
      json,
      workspace,
      event,
    ) as BlockPermissionBase;
    newEvent.oldValue = json['oldValue'];
    newEvent.newValue = json['newValue'];
    return newEvent;
  }

  /**
   * Does this event record any change of state?
   *
   * @returns False if something changed.
   */
  override isNull(): boolean {
    return this.oldValue === this.newValue;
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
    this.setPermission(block, forward ? this.newValue : this.oldValue);
  }
}

export interface BlockPermissionBaseJson extends BlockBaseJson {
  oldValue: boolean;
  newValue: boolean;
}
