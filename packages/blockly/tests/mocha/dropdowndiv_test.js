/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {Rect} from '#core/utils/rect.js';
import * as style from '#core/utils/style.js';
import {assert} from 'chai';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
  workspaceTeardown,
} from './test_helpers/setup_teardown.js';

suite('DropDownDiv', function () {
  setup(function () {
    sharedTestSetup.call(this);
    Blockly.common.setParentContainer(document.firstElementChild);
    Blockly.DropDownDiv.setBoundsElement(document.firstElementChild);
    this.workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
    this.setUpBlockWithField = function () {
      const blockJson = {
        'type': 'text',
        'id': 'block_id',
        'x': 10,
        'y': 20,
        'fields': {
          'TEXT': '',
        },
      };
      Blockly.serialization.blocks.append(blockJson, this.workspace);
      return this.workspace.getBlockById('block_id');
    };
    // The workspace needs to be visible for focus-specific tests.
    document.getElementById('blocklyDiv').style.visibility = 'visible';
  });
  teardown(function () {
    sharedTestTeardown.call(this);
    document.getElementById('blocklyDiv').style.visibility = 'hidden';
    Blockly.common.setParentContainer(null);
  });

  suite('Positioning', function () {
    let boundsElement;

    function getMetrics() {
      const ddd = document.querySelector('.blocklyDropDownDiv');
      const transform = Blockly.utils.svgMath.getRelativeXY(ddd);
      const arrow = document.querySelector('.blocklyDropDownArrow');
      const initialY = Number.parseInt(ddd.style.top);
      return {
        finalY: initialY + transform.y,
        initialY,
        arrowVisible: arrow.style.display !== 'none',
        arrowAtTop: arrow.style.transform.includes('45deg'),
      };
    }

    setup(function () {
      boundsElement = document.createElement('div');
      boundsElement.style.position = 'absolute';
      boundsElement.style.width = '100px';
      boundsElement.style.height = '100px';
      boundsElement.style.right = '100px';
      boundsElement.style.top = '0px';
      boundsElement.style.left = '0px';
      document.firstElementChild.appendChild(boundsElement);
      Blockly.DropDownDiv.setBoundsElement(boundsElement);
      const dropDownDiv = document.querySelector('.blocklyDropDownDiv');
      dropDownDiv.style.width = '60px';
      dropDownDiv.style.height = '60px';
      this.clientHeightStub = sinon
        .stub(document.documentElement, 'clientHeight')
        .get(function () {
          return 1000;
        });
      this.clientTopStub = sinon
        .stub(document.documentElement, 'clientTop')
        .get(function () {
          return 0;
        });
    });

    teardown(function () {
      boundsElement.remove();
      Blockly.DropDownDiv.setBoundsElement(null);
    });

    test('Below, in Bounds', function () {
      const block = this.setUpBlockWithField();
      Blockly.DropDownDiv.show(
        block.getField('TEXT'),
        false,
        50,
        0,
        50,
        -10,
        false,
      );
      this.clock.runAll();
      const metrics = getMetrics();
      // "Above" in value actually means below in render.
      assert.isAtLeast(metrics.initialY, 0);
      assert.isAbove(metrics.finalY, 0);
      assert.isTrue(metrics.arrowVisible);
      assert.isTrue(metrics.arrowAtTop);
    });
    test('Above, in Bounds', function () {
      const block = this.setUpBlockWithField();
      Blockly.DropDownDiv.show(
        block.getField('TEXT'),
        false,
        50,
        100,
        50,
        90,
        false,
      );
      this.clock.runAll();
      const metrics = getMetrics();
      // "Below" in value actually means above in render.
      assert.isAtMost(metrics.initialY, 100);
      assert.isBelow(metrics.finalY, 100);
      assert.isTrue(metrics.arrowVisible);
      assert.isFalse(metrics.arrowAtTop);
    });
    test('Below, out of Bounds', function () {
      const block = this.setUpBlockWithField();
      Blockly.DropDownDiv.show(
        block.getField('TEXT'),
        false,
        50,
        60,
        50,
        50,
        false,
      );
      this.clock.runAll();
      const metrics = getMetrics();
      // "Above" in value actually means below in render.
      assert.isAtLeast(metrics.initialY, 60);
      assert.isAbove(metrics.finalY, 60);
      assert.isTrue(metrics.arrowVisible);
      assert.isTrue(metrics.arrowAtTop);
    });
    test('Above, in Bounds', function () {
      const block = this.setUpBlockWithField();
      Blockly.DropDownDiv.show(
        block.getField('TEXT'),
        false,
        50,
        100,
        50,
        90,
        false,
      );
      this.clock.runAll();
      const metrics = getMetrics();
      // "Below" in value actually means above in render.
      assert.isAtMost(metrics.initialY, 100);
      assert.isBelow(metrics.finalY, 100);
      assert.isTrue(metrics.arrowVisible);
      assert.isFalse(metrics.arrowAtTop);
    });
    test('No Solution, Render At Top', function () {
      this.clientHeightStub.get(function () {
        return 100;
      });
      const block = this.setUpBlockWithField();
      Blockly.DropDownDiv.show(
        block.getField('TEXT'),
        false,
        50,
        60,
        50,
        50,
        false,
      );
      this.clock.runAll();
      const metrics = getMetrics();
      // "Above" in value actually means below in render.
      assert.equal(metrics.initialY, 0);
      assert.equal(metrics.finalY, 0);
      assert.isFalse(metrics.arrowVisible);
      assert.isFalse(metrics.arrowAtTop);
    });
  });

  suite('Keyboard Shortcuts', function () {
    setup(function () {
      this.workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
    });
    teardown(function () {
      workspaceTeardown.call(this, this.workspace);
    });
    test('Escape dismisses DropDownDiv', function () {
      let hidden = false;
      const block = this.setUpBlockWithField();
      Blockly.DropDownDiv.show(
        block.getField('TEXT'),
        false,
        0,
        0,
        0,
        0,
        false,
        () => {
          hidden = true;
        },
      );
      assert.isFalse(hidden);
      Blockly.DropDownDiv.getContentDiv().dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          keyCode: 27, // example values.
        }),
      );
      assert.isTrue(hidden);
    });
  });

  suite('show()', function () {
    test('without bounds set throws error', function () {
      Blockly.DropDownDiv.setBoundsElement(null);
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];

      assert.throws(() =>
        Blockly.DropDownDiv.show(field, false, 50, 60, 70, 80, false),
      );
    });

    test('sets the dropdowndiv as owned by the workspace', function () {
      // Set the bounds element explicitly rather than relying on a previous
      // test having set this module-global, so this test is order-independent.
      Blockly.DropDownDiv.setBoundsElement(document.body);
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];

      Blockly.DropDownDiv.show(field, false, 50, 60, 70, 80, false);
      assert.equal(
        Blockly.utils.aria.getState(
          Blockly.getMainWorkspace().getFocusableElement(),
          Blockly.utils.aria.State.OWNS,
        ),
        Blockly.DropDownDiv.getContentDiv().parentElement.id,
      );
      assert.isTrue(
        Blockly.getMainWorkspace()
          .getFocusableElement()
          .classList.contains('blocklyShowingDropDownDiv'),
      );
    });
  });

  suite('showPositionedByField()', function () {
    test('shows div near field', function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      const fieldBounds = field.getScaledBBox();

      Blockly.DropDownDiv.showPositionedByField(field);

      // The div should show below the field and centered horizontally.
      const dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
      const divWidth = style.getSize(dropDownDivElem).width;
      const expectedLeft = Math.floor(
        fieldBounds.left + fieldBounds.getWidth() / 2 - divWidth / 2,
      );
      const expectedTop = Math.floor(fieldBounds.bottom); // Should show beneath.
      assert.strictEqual(dropDownDivElem.style.opacity, '1');
      assert.strictEqual(dropDownDivElem.style.left, `${expectedLeft}px`);
      assert.strictEqual(dropDownDivElem.style.top, `${expectedTop}px`);
    });

    test('with hide callback does not call callback', function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      const onHideCallback = sinon.stub();

      Blockly.DropDownDiv.showPositionedByField(field, onHideCallback);

      // Simply showing the div should never call the hide callback.
      assert.strictEqual(onHideCallback.callCount, 0);
    });

    test('without managed ephemeral focus does not change focused node', function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      Blockly.getFocusManager().focusNode(block);

      Blockly.DropDownDiv.showPositionedByField(field, null, null, false);

      // Since managing ephemeral focus is disabled the current focused node shouldn't be changed.
      const blockFocusableElem = block.getFocusableElement();
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
      assert.strictEqual(document.activeElement, blockFocusableElem);
    });

    test('with managed ephemeral focus focuses drop-down div', function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      Blockly.getFocusManager().focusNode(block);

      Blockly.DropDownDiv.showPositionedByField(field, null, null, true);

      // Managing ephemeral focus won't change getFocusedNode() but will change the actual element
      // with DOM focus.
      const dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
      assert.strictEqual(document.activeElement, dropDownDivElem);
    });
  });

  suite('showPositionedByBlock()', function () {
    test('shows div near block', function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      // Note that the offset must be computed before showing the div since otherwise it can move
      // slightly after the div is shown.
      const blockOffset = style.getPageOffset(block.getSvgRoot());

      Blockly.DropDownDiv.showPositionedByBlock(field, block);

      // The div should show below the block and centered horizontally.
      const blockLocalBounds = block.getBoundingRectangle();
      const blockBounds = Rect.createFromPoint(
        blockOffset,
        blockLocalBounds.getWidth(),
        blockLocalBounds.getHeight(),
      );
      const dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
      const divWidth = style.getSize(dropDownDivElem).width;
      const expectedLeft = Math.floor(
        blockBounds.left + blockBounds.getWidth() / 2 - divWidth / 2,
      );
      const expectedTop = Math.floor(blockBounds.bottom); // Should show beneath.
      assert.strictEqual(dropDownDivElem.style.opacity, '1');
      assert.strictEqual(dropDownDivElem.style.left, `${expectedLeft}px`);
      assert.strictEqual(dropDownDivElem.style.top, `${expectedTop}px`);
    });

    test('with hide callback does not call callback', function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      const onHideCallback = sinon.stub();

      Blockly.DropDownDiv.showPositionedByBlock(field, block, onHideCallback);

      // Simply showing the div should never call the hide callback.
      assert.strictEqual(onHideCallback.callCount, 0);
    });

    test('without managed ephemeral focus does not change focused node', function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      Blockly.getFocusManager().focusNode(block);

      Blockly.DropDownDiv.showPositionedByBlock(
        field,
        block,
        null,
        null,
        false,
      );

      // Since managing ephemeral focus is disabled the current focused node shouldn't be changed.
      const blockFocusableElem = block.getFocusableElement();
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
      assert.strictEqual(document.activeElement, blockFocusableElem);
    });

    test('with managed ephemeral focus focuses drop-down div', function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      Blockly.getFocusManager().focusNode(block);

      Blockly.DropDownDiv.showPositionedByBlock(field, block, null, null, true);

      // Managing ephemeral focus won't change getFocusedNode() but will change the actual element
      // with DOM focus.
      const dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
      assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
      assert.strictEqual(document.activeElement, dropDownDivElem);
    });
  });

  suite('hideWithoutAnimation()', function () {
    test('when not showing drop-down div keeps opacity at 0', function () {
      Blockly.DropDownDiv.hideWithoutAnimation();

      const dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
      assert.strictEqual(dropDownDivElem.style.opacity, '0');
    });

    suite('for div positioned by field', function () {
      test('hides div', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        Blockly.DropDownDiv.showPositionedByField(field);

        Blockly.DropDownDiv.hideWithoutAnimation();

        // Technically this will trigger a CSS animation, but the property is still set to 0.
        const dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
        assert.strictEqual(dropDownDivElem.style.opacity, '0');
      });

      test('hide callback calls callback', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        const onHideCallback = sinon.stub();
        Blockly.DropDownDiv.showPositionedByField(field, onHideCallback);

        Blockly.DropDownDiv.hideWithoutAnimation();

        // Hiding the div should trigger the hide callback.
        assert.strictEqual(onHideCallback.callCount, 1);
      });

      test('without ephemeral focus does not change focus', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        Blockly.getFocusManager().focusNode(block);
        Blockly.DropDownDiv.showPositionedByField(field, null, null, false);

        Blockly.DropDownDiv.hideWithoutAnimation();

        // Hiding the div shouldn't change what would have already been focused.
        const blockFocusableElem = block.getFocusableElement();
        assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
        assert.strictEqual(document.activeElement, blockFocusableElem);
      });

      test('with ephemeral focus restores DOM focus', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        Blockly.getFocusManager().focusNode(block);
        Blockly.DropDownDiv.showPositionedByField(field, null, null, true);

        Blockly.DropDownDiv.hideWithoutAnimation();

        // Hiding the div should restore focus back to the block.
        const blockFocusableElem = block.getFocusableElement();
        assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
        assert.strictEqual(document.activeElement, blockFocusableElem);
      });

      test('clears ownership of the dropdowndiv by the workspace', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        Blockly.getFocusManager().focusNode(block);
        Blockly.DropDownDiv.showPositionedByField(field, null, null, true);
        Blockly.DropDownDiv.hideWithoutAnimation();

        assert.isNull(
          Blockly.utils.aria.getState(
            Blockly.getMainWorkspace().getFocusableElement(),
            Blockly.utils.aria.State.OWNS,
          ),
        );
        assert.isFalse(
          Blockly.getMainWorkspace()
            .getFocusableElement()
            .classList.contains('blocklyShowingDropDownDiv'),
        );
      });
    });

    suite('for div positioned by block', function () {
      test('hides div', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        Blockly.DropDownDiv.showPositionedByBlock(field, block);

        Blockly.DropDownDiv.hideWithoutAnimation();

        // Technically this will trigger a CSS animation, but the property is still set to 0.
        const dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
        assert.strictEqual(dropDownDivElem.style.opacity, '0');
      });

      test('hide callback calls callback', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        const onHideCallback = sinon.stub();
        Blockly.DropDownDiv.showPositionedByBlock(field, block, onHideCallback);

        Blockly.DropDownDiv.hideWithoutAnimation();

        // Hiding the div should trigger the hide callback.
        assert.strictEqual(onHideCallback.callCount, 1);
      });

      test('without ephemeral focus does not change focus', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        Blockly.getFocusManager().focusNode(block);
        Blockly.DropDownDiv.showPositionedByBlock(
          field,
          block,
          null,
          null,
          false,
        );

        Blockly.DropDownDiv.hideWithoutAnimation();

        // Hiding the div shouldn't change what would have already been focused.
        const blockFocusableElem = block.getFocusableElement();
        assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
        assert.strictEqual(document.activeElement, blockFocusableElem);
      });

      test('with ephemeral focus restores DOM focus', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        Blockly.getFocusManager().focusNode(block);
        Blockly.DropDownDiv.showPositionedByBlock(
          field,
          block,
          null,
          null,
          true,
        );

        Blockly.DropDownDiv.hideWithoutAnimation();

        // Hiding the div should restore focus back to the block.
        const blockFocusableElem = block.getFocusableElement();
        assert.strictEqual(Blockly.getFocusManager().getFocusedNode(), block);
        assert.strictEqual(document.activeElement, blockFocusableElem);
      });

      test('clears ownership of the dropdowndiv by the workspace', function () {
        const block = this.setUpBlockWithField();
        const field = Array.from(block.getFields())[0];
        Blockly.getFocusManager().focusNode(block);
        Blockly.DropDownDiv.showPositionedByBlock(
          field,
          block,
          null,
          null,
          true,
        );

        Blockly.DropDownDiv.hideWithoutAnimation();

        assert.isNull(
          Blockly.utils.aria.getState(
            Blockly.getMainWorkspace().getFocusableElement(),
            Blockly.utils.aria.State.OWNS,
          ),
        );
      });
    });
  });

  suite('focus loss outside of the injection div', function () {
    setup(function () {
      const block = this.setUpBlockWithField();
      const field = Array.from(block.getFields())[0];
      this.onHideCallback = sinon.stub();
      Blockly.getFocusManager().focusNode(block);
      Blockly.DropDownDiv.showPositionedByField(
        field,
        this.onHideCallback,
        null,
        true,
      );
      this.dropDownDivElem = document.querySelector('.blocklyDropDownDiv');
      this.outsideButton = document.createElement('button');
      document.body.appendChild(this.outsideButton);
    });
    teardown(function () {
      Blockly.WidgetDiv.hide();
      Blockly.DropDownDiv.hideWithoutAnimation();
      this.outsideButton.remove();
    });

    test('moving focus from the workspace into the div does not hide it', function () {
      // The parent container places the div outside of the injection div.
      assert.isFalse(
        this.workspace.getInjectionDiv().contains(this.dropDownDivElem),
      );
      assert.strictEqual(document.activeElement, this.dropDownDivElem);
      assert.strictEqual(this.onHideCallback.callCount, 0);
      assert.strictEqual(this.dropDownDivElem.style.opacity, '1');
    });

    test('moving focus into the WidgetDiv does not hide it', function () {
      Blockly.WidgetDiv.show(this, false, () => {}, this.workspace, false);
      const input = document.createElement('input');
      Blockly.WidgetDiv.getDiv().appendChild(input);

      input.focus();

      assert.strictEqual(document.activeElement, input);
      assert.strictEqual(this.onHideCallback.callCount, 0);
      assert.isTrue(Blockly.WidgetDiv.isVisible());
    });

    test('moving focus outside of Blockly hides it', function () {
      this.outsideButton.focus();

      assert.strictEqual(document.activeElement, this.outsideButton);
      assert.strictEqual(this.onHideCallback.callCount, 1);
    });

    test('moving focus outside of Blockly also hides the WidgetDiv', function () {
      Blockly.WidgetDiv.show(this, false, () => {}, this.workspace, false);
      const input = document.createElement('input');
      Blockly.WidgetDiv.getDiv().appendChild(input);
      input.focus();

      this.outsideButton.focus();

      assert.strictEqual(this.onHideCallback.callCount, 1);
      assert.isFalse(Blockly.WidgetDiv.isVisible());
    });
  });
});
