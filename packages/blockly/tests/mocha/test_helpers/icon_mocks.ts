/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';

export class MockFocusable implements Blockly.IFocusableNode {
  getFocusableElement(): SVGElement | HTMLElement {
    throw new Error('Unsupported operation in mock.');
  }
  getFocusableTree(): Blockly.IFocusableTree {
    throw new Error('Unsupported operation in mock.');
  }
  onNodeFocus() {}
  onNodeBlur() {}
  canBeFocused() {
    return true;
  }
}

if (!Blockly.isFocusableNode(new MockFocusable())) {
  throw new TypeError('MockFocusable not an IFocuableNode');
}

export class MockIcon extends MockFocusable {
  getType() {
    return new Blockly.icons.IconType('mock icon');
  }

  initView() {}

  dispose() {}

  getWeight() {
    return 0;
  }

  getSize() {
    return new Blockly.utils.Size(0, 0);
  }

  applyColour() {}

  hideForInsertionMarker() {}

  updateEditable() {}

  updateCollapsed() {}

  isShownWhenCollapsed() {
    return true;
  }

  setOffsetInBlock() {}

  onLocationChange() {}

  onClick() {}
}

if (!Blockly.isIcon(new MockIcon())) {
  throw new TypeError('MockIcon not an IIcon');
}

export class MockSerializableIcon extends MockIcon {
  private state = '';

  getType() {
    return new Blockly.icons.IconType('serializable icon');
  }

  getWeight() {
    return 1;
  }

  saveState() {
    return 'some state';
  }

  loadState(state: string) {
    this.state = state;
  }
}

if (!Blockly.isSerializable(new MockSerializableIcon())) {
  throw new TypeError('MockSerializableIcon not an ISerializable');
}

export class MockBubbleIcon extends MockIcon {
  private visible = false;

  getType() {
    return new Blockly.icons.IconType('bubble icon');
  }

  updateCollapsed() {}

  bubbleIsVisible() {
    return this.visible;
  }

  setBubbleVisible(visible: boolean) {
    this.visible = visible;
  }

  getBubble() {
    return null;
  }
}

if (!Blockly.hasBubble(new MockBubbleIcon())) {
  throw new TypeError('MockBubbleIcon not an IHasBubble');
}
