# @blockly/plugin-lesson-authoring [![Built on Blockly](https://tinyurl.com/built-on-blockly)](https://github.com/RaspberryPiFoundation/blockly)

Tools for authoring Blockly lessons

> **Prototype.** This package is private and its API and artifact format will change
> without notice. Lesson files written by earlier versions may not load.

## Installation

### Yarn

```
yarn add @blockly/plugin-lesson-authoring
```

### npm

```
npm install @blockly/plugin-lesson-authoring --save
```

## Usage

```js
import * as Blockly from 'blockly';
import {findMissingRequirements} from '@blockly/plugin-lesson-authoring';

const artifact = JSON.parse(lessonJson);
const missing = findMissingRequirements(artifact, {
  blockTypes: Object.keys(Blockly.Blocks),
});
if (missing.blockTypes.length) {
  throw new Error(`Missing blocks: ${missing.blockTypes.join(', ')}`);
}
```

## API

### `LessonArtifact`

A lesson as portable JSON, currently:

- `title`: the lesson title.
- `toolbox`: a standard JSON toolbox definition (`ToolboxInfo`).
- `initialWorkspaceState`: the starter workspace, as saved by
  `Blockly.serialization.workspaces.save`.

### `getRequirements(artifact)`

Returns the `LessonRequirements` an artifact depends on: currently `blockTypes`,
a sorted list of every block type used in the toolbox and initial workspace state.
Throws if the toolbox contains `blockxml` entries; only JSON block state is supported.

### `findMissingRequirements(artifact, supported)`

Returns the requirements of `artifact` that are not in `supported`. Hosts typically
pass `{blockTypes: Object.keys(Blockly.Blocks)}` (or a smaller subset of types).

### `registerLessonAuthoringContextMenuOptions()`

Adds context menu items for setting up a lesson's blocks.

On a block:

- **Make block (un)deletable**, **(un)editable** and **(im)movable**. Making a
  block (un)editable does the same to its shadows.
- **Make block a shadow**, for a block in a value input whose descendants are all
  shadows and which has no variable fields.
- **Make shadow blocks real**, for a block with visible shadows in its inputs.
- **Remove shadow blocks**, for a block with shadows in its inputs, whether they
  are shown or covered.

On the workspace, **Make all blocks (un)deletable**, **(un)editable** and
**(im)movable**.

`unregisterLessonAuthoringContextMenuOptions()` removes them again.

### `BlockStateIndicators`

```js
import {BlockStateIndicators} from '@blockly/plugin-lesson-authoring';

const indicators = new BlockStateIndicators(workspace);
indicators.setEnabled(false);
```

Shows an icon on each block that can't be deleted, edited or moved, with a glyph for
each permission and a tooltip. Shadows only show whether they can be edited. The
icons stay up to date as blocks are added and their permissions change.

The glyphs are drawn in the block's text colour, so they are white or black to
contrast with the block, as `Blockly.config.textContrast` or `.increasedTextContrast`
sets.

Pass `{enabled: false}` to start with the icons hidden.

## Playground

`npm start` in this directory opens a playground with the context menu items.
Block Permissions Icons can switched on and off under **Actions**. The **Contrast**
folder sets `textContrast` and `increasedTextContrast`.

## License

Apache 2.0
