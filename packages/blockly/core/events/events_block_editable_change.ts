/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import type {Block} from '../block.js';
import * as registry from '../registry.js';
import type {Workspace} from '../workspace.js';
import type {BlockPermissionBaseJson} from './events_block_permission_base.js';
import {BlockPermissionBase} from './events_block_permission_base.js';
import {EventType} from './type.js';

/** Notifies listeners when a block's own editable state has changed. */
export class BlockEditableChange extends BlockPermissionBase {
  override type = EventType.BLOCK_EDITABLE_CHANGE;

  /**
   * Sets whether the given block is editable.
   *
   * @param block The block to change.
   * @param value True if the block should be editable.
   * @internal
   */
  protected override setPermission(block: Block, value: boolean) {
    block.setEditable(value);
  }

  /**
   * Deserializes the JSON event.
   *
   * @param event The event to append new properties to. Should be a subclass
   *     of BlockEditableChange, but we can't specify that due to the fact that
   *     parameters to static methods in subclasses must be supertypes of
   *     parameters to static methods in superclasses.
   * @internal
   */
  static fromJson(
    json: BlockPermissionBaseJson,
    workspace: Workspace,
    event?: any,
  ): BlockEditableChange {
    return super.fromJson(
      json,
      workspace,
      event ?? new BlockEditableChange(),
    ) as BlockEditableChange;
  }
}

registry.register(
  registry.Type.EVENT,
  EventType.BLOCK_EDITABLE_CHANGE,
  BlockEditableChange,
);
