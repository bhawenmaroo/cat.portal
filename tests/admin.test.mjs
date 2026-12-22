import test from 'node:test';
import assert from 'node:assert/strict';
import { isAdmin } from '../src/admin.js';

test('only the configured username is the owner', () => {
  assert.equal(isAdmin({}, { username: 'admin' }), false);
  assert.equal(isAdmin({ ADMIN_USERNAME: ' Boss ' }, { username: 'boss' }), true);
  assert.equal(isAdmin({ ADMIN_USERNAME: 'boss' }, { username: 'friend' }), false);
});
