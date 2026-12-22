import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCHEMA } from '../src/schema.js';

test('the tables created on first use match the migration', () => {
  const sql = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/^--.*$/gm, '');
  assert.deepEqual(SCHEMA, sql.split(';').map((s) => s.trim()).filter(Boolean));
});
