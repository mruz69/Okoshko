import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATE_VARIABLES, TEMPLATE_VARIABLE_CHIPS, unknownTemplateVariables } from './templateVariables.js';

test('every server-supported template variable has an insertion chip', () => {
  assert.deepEqual(TEMPLATE_VARIABLE_CHIPS, TEMPLATE_VARIABLES);
  assert.ok(TEMPLATE_VARIABLE_CHIPS.includes('delay'));
});

test('unknown template variables are reported once', () => {
  assert.deepEqual(unknownTemplateVariables('Hi {client_name} {unknown} {unknown}'), ['unknown']);
});

test('all supported placeholders are accepted', () => {
  const body = TEMPLATE_VARIABLES.map((key) => `{${key}}`).join(' ');
  assert.deepEqual(unknownTemplateVariables(body), []);
});