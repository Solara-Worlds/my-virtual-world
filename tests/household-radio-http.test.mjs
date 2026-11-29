// My Virtual World — Copyright (c) 2026 My Virtual World. Licensed under the PolyForm Noncommercial License 1.0.0 (see LICENSE).
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer, ownerSession, httpClient, tempDir } from '../tools/lib/testserver.mjs';
import { checkItem, levelConnected } from '../shared/edit.js';

test('receiver settings validate server station, reject shared scope, persist after move and restart', async () => {
  const data = tempDir('mvw-household-radio-');
  let s = await startServer({data,population:20,agents:0});
  let b,f,id,pw,station,otherPosition;
  const settings = () => ({on:true,station,volume:35});
  try {
    const owner = await ownerSession(s); pw=owner.password;
    const W=(await owner.get('/api/world')).json.world;
    station=(await owner.get('/api/radio/state')).json.stations[0].id;
    let chosen;
    for (const B of W.buildings) {
      if (!B || B.gone || B.type !== 'office' || B.floors < 2) continue;
      const floor=1,L=W.levels[B.lv[floor]];
      if (W.buildings.some(other => other && !other.gone && other !== B && other.lv?.includes(B.lv[floor]))) continue;
      const spots=[];
      for(let x=-B.w/2+1;x<B.w/2-1 && spots.length<2;x+=0.8) for(let z=-B.d/2+1;z<B.d/2-1 && spots.length<2;z+=0.8) {
        const it={t:'household_radio',x,z,r:0};
        if (!checkItem(B,floor,L,it) && levelConnected(B,floor,{...L,items:[...L.items,it]})) spots.push({x,z,r:0});
      }
      if(spots.length===2){chosen={B,floor,spots};break;}
    }
    assert.ok(chosen,'synthetic city has two valid furniture positions');
    b=chosen.B.idx; f=chosen.floor; otherPosition=chosen.spots[1];
    const edit=op=>owner.post('/api/edit',{ops:[{b,f,...op}]});
    let r=await edit({op:'item.add',t:'household_radio',...chosen.spots[0]});
    assert.equal(r.status,200,r.text); id=r.json.results[0].id;
    const before=(await owner.get('/api/world')).json.world;
    const live=w=>w.levels[w.buildings[b].lv[f]].items.find(i=>i.id===id);
    assert.equal(live(before).radio,undefined,'new receiver defaults off');
    for(const op of [{radio:{...settings(),station:'missing-station'}},{radio:{...settings(),volume:101}},{radio:settings(),scope:'all'}]){
      r=await edit({op:'item.radio',id,...op}); assert.notEqual(r.status,200,r.text);
      const after=(await owner.get('/api/world')).json.world;
      assert.equal(after.buildings[b].lv[f],before.buildings[b].lv[f]);
      assert.deepEqual(live(after),live(before));
    }
    r=await edit({op:'item.radio',id,radio:settings()});assert.equal(r.status,200,r.text);
    r=await edit({op:'item.move',id,...otherPosition});assert.equal(r.status,200,r.text);
    const after=(await owner.get('/api/world')).json.world;
    assert.deepEqual(live(after).radio,settings());
  } finally { await s.stop(); }
  s=await startServer({data,population:20,agents:0});
  try {
    const owner=httpClient(s.url);await owner.signIn('owner',pw);
    const W=(await owner.get('/api/world')).json.world;
    assert.deepEqual(W.levels[W.buildings[b].lv[f]].items.find(i=>i.id===id).radio,settings());
    const r=await owner.post('/api/edit',{ops:[{op:'item.del',b,f,id}]});assert.equal(r.status,200,r.text);
    const after=(await owner.get('/api/world')).json.world;
    assert.ok(!after.levels[after.buildings[b].lv[f]].items.some(i=>i.id===id));
  } finally { await s.stop(); }
});
