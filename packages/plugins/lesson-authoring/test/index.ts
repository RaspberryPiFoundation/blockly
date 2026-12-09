/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Plugin playground: the lesson authoring context menu and
 * permissions icons on a workspace of core blocks.
 */

import * as Blockly from 'blockly';
import {toolboxCategories, createPlayground} from '@blockly/dev-tools';
import {
  BlockStateIndicators,
  registerLessonAuthoringContextMenuOptions,
} from '../src/index';

registerLessonAuthoringContextMenuOptions();

/**
 * Whether the permissions icons are switched on, kept here so a workspace the
 * playground creates again after an option changes matches the checkbox.
 */
let iconsEnabled = true;

/**
 * Creates a workspace with the permissions icons, switched on or off as the
 * playground's checkbox says.
 *
 * @param blocklyDiv The blockly container div.
 * @param options The Blockly options.
 * @returns The created workspace.
 */
function createWorkspace(
  blocklyDiv: HTMLElement,
  options: Blockly.BlocklyOptions,
): Blockly.WorkspaceSvg {
  const workspace = Blockly.inject(blocklyDiv, options);
  new BlockStateIndicators(workspace, {enabled: iconsEnabled});
  return workspace;
}

document.addEventListener('DOMContentLoaded', function () {
  const defaultOptions: Blockly.BlocklyOptions = {
    toolbox: toolboxCategories,
  };
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error(`div with id 'root' not found`);
  }
  createPlayground(rootElement, createWorkspace, defaultOptions).then(
    (playground) => {
      playground.addCheckboxAction(
        'Block Permissions Icons',
        (workspace, enabled) => {
          iconsEnabled = enabled;
          // Replaces the indicators already on the workspace.
          new BlockStateIndicators(workspace, {enabled});
        },
        'Lesson Authoring',
        iconsEnabled,
      );

      // Show the contrast controls for the purposes of testing block
      // permission icon colour contrast.
      const contrastFolder = playground.getGUI().addFolder('Contrast');
      for (const key of ['textContrast', 'increasedTextContrast'] as const) {
        contrastFolder.add(Blockly.config, key, 1, 21, 0.1).onChange(() => {
          const workspace = playground.getWorkspace();
          // Refresh theme and recolour all blocks.
          workspace.setTheme(workspace.getTheme());
        });
      }
    },
  );
});
