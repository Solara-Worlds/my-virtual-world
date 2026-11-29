// My Virtual World — Copyright (c) 2026 My Virtual World. Licensed under the PolyForm Noncommercial License 1.0.0 (see LICENSE).
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeReceiver, receiverState, audibleReceiver, DEFAULT_RECEIVER } from '../../shared/household-radio.js';
import { LotRights } from '../../server/lot-rights.js';

const known = s => s === 'sunday' || s === 'studio';
const state = (station = 'sunday', volume = 60) => ({ on: true, station, volume });
const radio = (id, x, z, radio = state()) => ({ t: 'household_radio', id, x, z, radio });
test('receiver settings are strict and fail closed on removed stations or missing state', () => {
  assert.deepEqual(normalizeReceiver(state(), known), state());
  assert.deepEqual(receiverState({}, known), DEFAULT_RECEIVER);
  assert.deepEqual(receiverState({ radio: state('removed') }, known), DEFAULT_RECEIVER);
  for (const v of [null, [], {...state(), on: 1}, {...state(), volume: -1}, {...state(), volume: 101},
    {...state(), volume: 1.5}, {...state(), volume: '50'}, {...state(), extra: true}, state(null), state('bad')])
    assert.throws(() => normalizeReceiver(v, known));
  assert.deepEqual(normalizeReceiver({on:false,station:null,volume:0}, known), {on:false,station:null,volume:0});
});
test('audibility falls with distance and never crosses a wall or a flat boundary', () => {
  const L = { items: [radio(1, 0, 0)], walls: [] };
  assert.equal(audibleReceiver(L, 0, 0, known).gain, 0.6);
  assert.equal(audibleReceiver(L, 4, 0, known).gain, 0.15);
  assert.equal(audibleReceiver(L, 8, 0, known), null);
  assert.equal(audibleReceiver({...L, walls: [[2,-2,2,2]]}, 4, 0, known), null);
  const units = [{x0:-1,z0:-1,x1:1,z1:1},{x0:2,z0:-1,x1:5,z1:1}];
  assert.equal(audibleReceiver({...L, units}, 4, 0, known), null);
  assert.equal(audibleReceiver({...L, units}, 1.5, 0, known), null);
  assert.equal(audibleReceiver({items:[radio(1,0,0,state('removed'))]}, 0, 0, known), null);
  assert.equal(audibleReceiver({items:[radio(1,0,0,state('sunday',0))]}, 0, 0, known), null);
  assert.equal(audibleReceiver({items:[radio(1,0,0,{...state(),on:false})]}, 0, 0, known), null);
});
test('select the strongest receiver deterministically without mixing duplicate broadcasts', () => {
  const a = radio(2, 1, 0), b = radio(1, -1, 0);
  assert.equal(audibleReceiver({items:[a,b]}, 0, 0, known).item.id, 1);
  assert.equal(audibleReceiver({items:[b,a]}, 0, 0, known).item.id, 1);
  assert.equal(audibleReceiver({items:[a, radio(1, -1,0,state('studio',10))]}, 0, 0, known).item.id, 2);
});
test('receiver changes require existing furnishing rights', () => {
  const lot = {id:'a'}, world = () => ({buildings:[{lot:'a'}]});
  const R = new LotRights({count:()=>1,get:()=>lot,can:(_actor,_lot,need)=>need === 'furnish'},world);
  const member = {admin:false,subject:{kind:'account',id:'1'}};
  assert.equal(R.check({op:'item.radio',b:0},member), null);
  const denied = new LotRights({count:()=>1,get:()=>lot,can:()=>false},world);
  assert.match(denied.check({op:'item.radio',b:0},member), /furnishing/);
});
