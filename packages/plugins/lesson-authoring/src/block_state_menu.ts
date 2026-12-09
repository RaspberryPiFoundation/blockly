/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */
/**
 * @fileoverview Context menu options for lesson authoring, including making blocks deletable, uneditable, and immovable.
 */

import * as Blockly from 'blockly/core';

/**
 * Runs a callback with its events in one group, so they undo as one step.
 * Joins the current group if there is one.
 *
 * @param callback The function whose events to group.
 */
function executeInEventGroup(callback: () => void) {
  const existingGroup = Blockly.Events.getGroup();
  if (!existingGroup) Blockly.Events.setGroup(true);
  try {
    callback();
  } finally {
    Blockly.Events.setGroup(existingGroup);
  }
}

/**
 * Returns all blocks in the workspace that are not shadows.
 *
 * @param workspace The workspace with blocks to filter.
 * @returns An array of non-shadow blocks.
 */
function getNonShadowBlocks(workspace: Blockly.Workspace) {
  return workspace.getAllBlocks().filter((block) => !block.isShadow());
}

/**
 * Option to make a block deletable.
 */
function registerDeletable() {
  const deletableOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (!block) {
        throw new Error('No block in scope for context menu item');
      }
      return block.isOwnDeletable()
        ? 'Make block undeletable'
        : 'Make block deletable';
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (block && !block.isInFlyout) {
        return 'enabled';
      }
      return 'hidden';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (!block) {
        throw new Error('No block in scope for context menu item');
      }
      block.setDeletable(!block.isOwnDeletable());
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    id: 'lessonBlockDeletable',
    weight: 8,
  };
  Blockly.ContextMenuRegistry.registry.register(deletableOption);
}

/**
 * Option to make all blocks deletable.
 */
function registerAllDeletable() {
  const deletableAllOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }
      if (
        getNonShadowBlocks(workspace).every((block) => !block.isOwnDeletable())
      ) {
        return 'Make all blocks deletable';
      }
      return 'Make all blocks undeletable';
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }
      if (workspace.getTopBlocks(false).length > 0) {
        return 'enabled';
      }
      return 'hidden';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }
      const allBlocks = getNonShadowBlocks(workspace);
      executeInEventGroup(() => {
        if (allBlocks.every((block) => !block.isOwnDeletable())) {
          allBlocks.forEach((block) => block.setDeletable(true));
        } else {
          allBlocks
            .filter((block) => block.isOwnDeletable())
            .forEach((block) => block.setDeletable(false));
        }
      });
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE,
    id: 'lessonAllBlocksDeletable',
    weight: 8,
  };
  Blockly.ContextMenuRegistry.registry.register(deletableAllOption);
}

/**
 * Option to make a block editable.
 */
function registerEditable() {
  const editableOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (!block) {
        throw new Error('No block in scope for context menu item');
      }
      return block.isOwnEditable()
        ? 'Make block uneditable'
        : 'Make block editable';
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      return 'enabled';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (!block) {
        throw new Error('No block in scope for context menu item');
      }
      const editable = !block.isOwnEditable();
      executeInEventGroup(() => {
        block.setEditable(editable);
        block
          .getChildren(false)
          .filter((child) => child.isShadow())
          .forEach((shadow) =>
            shadow
              .getDescendants(false)
              .forEach((descendant) => descendant.setEditable(editable)),
          );
      });
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    id: 'lessonBlockEditable',
    weight: 9,
  };
  Blockly.ContextMenuRegistry.registry.register(editableOption);
}

/**
 * Option to make all blocks editable.
 */
function registerAllEditable() {
  const editableAllOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }
      if (workspace.getAllBlocks().every((block) => !block.isOwnEditable())) {
        return 'Make all blocks editable';
      }
      return 'Make all blocks uneditable';
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }
      if (workspace.getTopBlocks(false).length > 0) {
        return 'enabled';
      }
      return 'hidden';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }

      const allBlocks = workspace.getAllBlocks();
      executeInEventGroup(() => {
        if (allBlocks.every((block) => !block.isOwnEditable())) {
          allBlocks.forEach((block) => block.setEditable(true));
        } else {
          allBlocks
            .filter((block) => block.isOwnEditable())
            .forEach((block) => block.setEditable(false));
        }
      });
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE,
    id: 'lessonAllBlocksEditable',
    weight: 9,
  };
  Blockly.ContextMenuRegistry.registry.register(editableAllOption);
}

/**
 * Option to make a block movable.
 */
function registerMovable() {
  const movableOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (!block) {
        throw new Error('No block in scope for context menu item');
      }
      return block.isOwnMovable()
        ? 'Make block immovable'
        : 'Make block movable';
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (block && !block.isInFlyout) {
        return 'enabled';
      }
      return 'hidden';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (!block) {
        throw new Error('No block in scope for context menu item');
      }
      block.setMovable(!block.isOwnMovable());
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    id: 'lessonBlockMovable',
    weight: 10,
  };
  Blockly.ContextMenuRegistry.registry.register(movableOption);
}

/**
 * Option to make all blocks movable.
 */
function registerAllMovable() {
  const movableAllOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }
      if (
        getNonShadowBlocks(workspace).every((block) => !block.isOwnMovable())
      ) {
        return 'Make all blocks movable';
      }
      return 'Make all blocks immovable';
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }
      if (workspace.getTopBlocks(false).length > 0) {
        return 'enabled';
      }
      return 'hidden';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const workspace = scope.workspace;
      if (!workspace) {
        throw new Error('No workspace in scope for context menu item');
      }

      const allBlocks = getNonShadowBlocks(workspace);
      executeInEventGroup(() => {
        if (allBlocks.every((block) => !block.isOwnMovable())) {
          allBlocks.forEach((block) => block.setMovable(true));
        } else {
          allBlocks
            .filter((block) => block.isOwnMovable())
            .forEach((block) => block.setMovable(false));
        }
      });
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE,
    id: 'lessonAllBlocksMovable',
    weight: 10,
  };
  Blockly.ContextMenuRegistry.registry.register(movableAllOption);
}

/**
 * Returns the value input connections of a block that have shadow state,
 * whether the shadow is visible or covered by a real block.
 *
 * @param block The parent block.
 * @returns The connections with shadow state.
 */
function getShadowInputConnections(block: Blockly.Block) {
  return block.inputList
    .map((input) => input.connection)
    .filter((connection) => !!connection)
    .filter(
      (connection) =>
        connection.type === Blockly.ConnectionType.INPUT_VALUE &&
        !!connection.getShadowState(true),
    );
}

/**
 * Returns the value input connections of a block whose shadow is visible, not
 * covered by a real block.
 *
 * @param block The parent block.
 * @returns The connections with a visible shadow.
 */
function getVisibleShadowConnections(block: Blockly.Block) {
  return getShadowInputConnections(block).filter(
    (connection) => !!connection.targetBlock()?.isShadow(),
  );
}

/**
 * Option to turn a block into a shadow of the input it is attached to.
 */
function registerMakeShadow() {
  const makeShadowOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText() {
      return 'Make block a shadow';
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (
        !block ||
        block.isInFlyout ||
        !block.outputConnection?.targetConnection
      ) {
        return 'hidden';
      }
      // Shadows cannot have real children, and variable fields cannot exist
      // on shadows. Descendants are already shadows, so cannot have them.
      const allDescendantsAreShadows = block
        .getDescendants(false)
        .slice(1)
        .every((descendant) => descendant.isShadow());
      const hasVariableField = block.inputList.some((input) =>
        input.fieldRow.some((field) => field instanceof Blockly.FieldVariable),
      );
      return allDescendantsAreShadows && !hasVariableField
        ? 'enabled'
        : 'hidden';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      const connection = block?.outputConnection?.targetConnection;
      if (!block || !connection) {
        return;
      }
      const state = Blockly.serialization.blocks.save(block, {
        addCoordinates: false,
        saveIds: false,
      });
      if (!state) {
        return;
      }
      executeInEventGroup(() => {
        connection.setShadowState(state);
        // Unplugging the block respawns the shadow in its place.
        block.dispose(false);
      });
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    id: 'lessonMakeShadow',
    weight: 11,
  };
  Blockly.ContextMenuRegistry.registry.register(makeShadowOption);
}

/**
 * Option to turn a block's visible shadows into real blocks, removing their
 * shadow state. Shadows covered by a real block are left as they are.
 */
function registerMakeShadowsReal() {
  const makeShadowsRealOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText(scope: Blockly.ContextMenuRegistry.Scope) {
      const count = scope.block
        ? getVisibleShadowConnections(scope.block).length
        : 0;
      return `Make ${count} shadow block${count === 1 ? '' : 's'} real`;
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (
        block &&
        !block.isInFlyout &&
        getVisibleShadowConnections(block).length
      ) {
        return 'enabled';
      }
      return 'hidden';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (!block) {
        return;
      }
      executeInEventGroup(() => {
        for (const connection of getVisibleShadowConnections(block)) {
          const state = connection.getShadowState(true);
          if (!state) {
            continue;
          }
          // Clearing the shadow state disposes the visible shadow, leaving the
          // input empty for the real block.
          connection.setShadowState(null);
          const realBlock = Blockly.serialization.blocks.append(
            state,
            block.workspace,
            {recordUndo: true},
          );
          const childConnection = realBlock.outputConnection;
          if (childConnection) {
            connection.connect(childConnection);
          }
        }
      });
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    id: 'lessonMakeShadowsReal',
    weight: 12,
  };
  Blockly.ContextMenuRegistry.registry.register(makeShadowsRealOption);
}

/**
 * Option to remove the shadows from a block's inputs, whether they are visible
 * or covered by a real block.
 */
function registerRemoveShadows() {
  const removeShadowsOption: Blockly.ContextMenuRegistry.RegistryItem = {
    displayText(scope: Blockly.ContextMenuRegistry.Scope) {
      const count = scope.block
        ? getShadowInputConnections(scope.block).length
        : 0;
      return `Remove ${count} shadow block${count === 1 ? '' : 's'}`;
    },
    preconditionFn(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (
        block &&
        !block.isInFlyout &&
        getShadowInputConnections(block).length
      ) {
        return 'enabled';
      }
      return 'hidden';
    },
    callback(scope: Blockly.ContextMenuRegistry.Scope) {
      const block = scope.block;
      if (!block) {
        return;
      }
      // Disposes a visible shadow, or forgets a covered one.
      executeInEventGroup(() =>
        getShadowInputConnections(block).forEach((connection) =>
          connection.setShadowState(null),
        ),
      );
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    id: 'lessonRemoveShadows',
    weight: 13,
  };
  Blockly.ContextMenuRegistry.registry.register(removeShadowsOption);
}

/**
 * Registers the lesson-authoring context menu options.
 */
export function registerLessonAuthoringContextMenuOptions() {
  registerDeletable();
  registerAllDeletable();
  registerEditable();
  registerAllEditable();
  registerMovable();
  registerAllMovable();
  registerMakeShadow();
  registerMakeShadowsReal();
  registerRemoveShadows();
}

/** The IDs of every option that registerLessonAuthoringContextMenuOptions adds. */
const MENU_ITEM_IDS = [
  'lessonBlockDeletable',
  'lessonAllBlocksDeletable',
  'lessonBlockEditable',
  'lessonAllBlocksEditable',
  'lessonBlockMovable',
  'lessonAllBlocksMovable',
  'lessonMakeShadow',
  'lessonMakeShadowsReal',
  'lessonRemoveShadows',
];

/**
 * Unregisters the lesson-authoring context menu options. Options that aren't
 * registered are skipped, so this is safe to call more than once.
 */
export function unregisterLessonAuthoringContextMenuOptions() {
  for (const id of MENU_ITEM_IDS) {
    if (Blockly.ContextMenuRegistry.registry.getItem(id)) {
      Blockly.ContextMenuRegistry.registry.unregister(id);
    }
  }
}
