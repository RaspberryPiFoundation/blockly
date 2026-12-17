/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import sinon from 'sinon';
import {
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Field Registry', function () {
  interface FromJsonOptions extends Blockly.FieldConfig {
    value: string;
  }

  class CustomFieldType extends Blockly.Field<string> {
    constructor(value: string) {
      super(value);
    }

    static fromJson(options: FromJsonOptions) {
      return new CustomFieldType(options['value']);
    }
  }

  setup(function (this: Mocha.Context) {
    sharedTestSetup.call(this);
  });
  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this);
    if (
      Blockly.registry.hasItem(Blockly.registry.Type.FIELD, 'field_custom_test')
    ) {
      Blockly.registry.unregister(
        Blockly.registry.Type.FIELD,
        'field_custom_test',
      );
    }
  });

  suite('Registration', function () {
    test('Simple', function () {
      Blockly.fieldRegistry.register('field_custom_test', CustomFieldType);
    });
    test('fromJson as Key', function () {
      assert.throws(function () {
        Blockly.fieldRegistry.register(
          CustomFieldType.fromJson as any,
          CustomFieldType,
        );
      }, 'Invalid name');
    });
    test('No fromJson', function () {
      class IncorrectField {}
      assert.throws(function () {
        Blockly.fieldRegistry.register(
          'field_custom_test',
          IncorrectField as any,
        );
      }, 'must have a fromJson function');
    });
    test('fromJson not a function', function () {
      const fromJson = CustomFieldType.fromJson;
      CustomFieldType.fromJson = true as any;
      assert.throws(function () {
        Blockly.fieldRegistry.register('field_custom_test', CustomFieldType);
      }, 'must have a fromJson function');
      CustomFieldType.fromJson = fromJson;
    });
  });
  suite('Retrieval', function () {
    test('Simple', function () {
      Blockly.fieldRegistry.register('field_custom_test', CustomFieldType);

      const json = {
        type: 'field_custom_test',
        value: 'ok',
      };

      const field = Blockly.fieldRegistry.fromJson(json);

      assert.isNotNull(field);
      assert.equal(field.getValue(), 'ok');
    });
    test('Not Registered', function () {
      const json = {
        type: 'field_custom_test',
        value: 'ok',
      };

      const spy = sinon.stub(console, 'warn');
      const field = Blockly.fieldRegistry.fromJson(json);
      assert.isNull(field);
      assert.isTrue(spy.called);
      spy.restore();
    });
    test('Case Different', function () {
      Blockly.fieldRegistry.register('field_custom_test', CustomFieldType);

      const json = {
        type: 'FIELD_CUSTOM_TEST',
        value: 'ok',
      };

      const field = Blockly.fieldRegistry.fromJson(json);

      assert.isNotNull(field);
      assert.equal(field.getValue(), 'ok');
    });
    test('Did not override fromJson', function () {
      // This class will have a fromJson method, so it can be registered
      // but it doesn't override the abstract class's method so it throws
      class IncorrectField extends Blockly.Field {}

      Blockly.fieldRegistry.register('field_custom_test', IncorrectField);

      const json = {
        type: 'field_custom_test',
        value: 'ok',
      };

      assert.throws(function () {
        Blockly.fieldRegistry.fromJson(json);
      }, 'Attempted to instantiate a field from the registry');
    });
  });
});
