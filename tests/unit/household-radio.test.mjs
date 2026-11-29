// My Virtual World — Copyright (c) 2026 My Virtual World. Licensed under the PolyForm Noncommercial License 1.0.0 (see LICENSE).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, TYPE_LIST, FORK_FURNITURE_TYPES } from '../../shared/catalog.js';
import { EDIT_TYPES, checkItem } from '../../shared/edit.js';
import { GOODS_LIB } from '../../shared/goods-items.js';
import { NATIVE_SUB } from '../../shared/goods-tags.js';

const type = 'household_radio';
const building = { idx: 0, type: 'apartment', name: 'Synthetic home', x: 0, z: 0,
  w: 20, d: 16, rot: 0, floors: 1, door: { x: 0, w: 2.4 } };
const item = (x, z, r = 0) => ({ t: type, x, z, r });
const level = (items = [], walls = []) => ({ items, walls });

test('radio is an appended, recolorable, native floor furniture item', () => {
  const d = CATALOG[type];
  assert.equal(d.name, 'Household Radio');
  assert.equal(d.cat, 'Lounge');
  assert.equal(d.sub, 'Audio');
  assert.equal(d.size, 'floor');
  assert.deepEqual(d.tags, ['electronics']);
  assert.equal(d.tint, true);
  assert.deepEqual(d.slots, []); // no implicit AI use
  assert.ok(EDIT_TYPES.includes(type));
  assert.equal(TYPE_LIST.filter(t => t === type).length, 1);
  assert.ok(NATIVE_SUB.Lounge.Audio.split(' ').includes(type));
  assert.deepEqual(TYPE_LIST.slice(7842, 7842 + GOODS_LIB.length), GOODS_LIB.map(g => g.t));
  assert.deepEqual(TYPE_LIST.slice(7842 + GOODS_LIB.length), FORK_FURNITURE_TYPES);
});

test('radio uses shared placement rules and never blocks entrances', () => {
  assert.equal(checkItem(building, 0, level(), item(3, 2)), null);
  assert.equal(checkItem(building, 0, level(), item(3, 2, Math.PI / 2)), null);
  assert.equal(checkItem(building, 0, level(), item(NaN, 2)), 'Bad position');
  assert.equal(checkItem(building, 0, level(), item(20, 2)), 'Outside the floor');
  assert.equal(checkItem(building, 0, level(), item(0, 7.2)), 'Blocks the entrance');
  assert.equal(checkItem(building, 0, level([{ ...item(3, 2), id: 1 }]), item(3, 2)), 'Overlaps the household radio');
  assert.equal(checkItem(building, 0, level([{ ...item(3, 2), id: 1 }]), item(3, 2), 1), null);
  assert.equal(checkItem(building, 0, level([], [[2, 2, 4, 2, 0]]), item(3, 2)), 'Overlaps a wall');
  assert.equal(checkItem({ ...building, type: 'park' }, 0, level(), item(3, 2)), 'Household radios belong indoors');
});
