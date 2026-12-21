const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createAutobattlerTables}=require('../autobattlerTables');
function setup(count=2,variant='arena') {
  const service=createAutobattlerTables();
  const first=service.create({name:'Test',playerName:'One',capacity:count<=2?2:4,variant});
  const seats=[first];for(let i=1;i<count;i++)seats.push(service.join(first.code,`Player ${i+1}`));
  seats.forEach((s,i)=>service.command(s.token,{type:'chooseFaction',faction:i%2?'sheen':'rumin'}));
  service.command(first.token,{type:'start'});
  return {service,seats};
}
function draft(service,seat){service.command(seat.token,{type:'buy',index:0});service.command(seat.token,{type:'move',from:{area:'bench',index:0},to:{area:'board',index:0}});}

test('table set is authoritative and rejects heroes from other sets',()=>{
  const s=createAutobattlerTables();
  assert.throws(()=>s.create({setId:'invented'}),/Invalid card set/);
  const a=s.create({setId:'reath-beyond',capacity:2}),b=s.join(a.code,'Guest');
  assert.equal(s.project(b.token).setId,'reath-beyond');
  assert.throws(()=>s.command(a.token,{type:'chooseHero',heroId:'rumin-commander'}),/this table/);
  s.command(a.token,{type:'chooseHero',heroId:'zynarth-commander'});
  s.command(b.token,{type:'chooseHero',heroId:'astral-vanguard-general'});
  s.command(a.token,{type:'start'});
  assert.equal(s.project(b.token).state.life,40);
  assert.ok(s.project(a.token).state.shop.every(o=>['zynarth','astral-vanguard'].includes(o.card.faction)));
  assert.throws(()=>s.command(a.token,{type:'chooseSet',setId:'initiative'}),/Unsupported/);
});
test('private tables, capacity, host start, faction choice and projection privacy',()=>{
  const s=createAutobattlerTables(),a=s.create({private:true,capacity:2,playerName:'Host'}),b=s.join(a.code,'Guest');
  assert.equal(s.list().length,0);assert.throws(()=>s.join(a.code,'Third'),/full/);
  assert.throws(()=>s.command(b.token,{type:'start'}),/host/);assert.throws(()=>s.command(a.token,{type:'start'}),/factions/);
  s.command(a.token,{type:'chooseFaction',faction:'bizi'});s.command(b.token,{type:'chooseFaction',faction:'frumo'});s.command(a.token,{type:'start'});
  const view=s.project(a.token);assert.equal(view.phase,'draft');assert.equal(view.state.board.filter(Boolean).length,0);
  assert.ok(view.state.enemy.every(u=>u===null));assert.ok(view.seats.every(p=>!p.token&&!p.state&&!p.shop));
});
test('server owns purchases, rejects forged combat and locks ready boards',()=>{
  const {service:s,seats:[a,b]}=setup();draft(s,a);draft(s,b);
  const view=s.project(a.token);assert.equal(view.state.gold,11);assert.match(view.state.board[0].uid,new RegExp(`^${view.you}:`));
  assert.throws(()=>s.command(a.token,{type:'finish',result:{winner:'player'}}),/Unsupported/);
  assert.throws(()=>s.command(a.token,{type:'buy',index:'__proto__'}),/Invalid/);
  s.command(a.token,{type:'ready'});assert.equal(s.project(a.token).phase,'draft');
  assert.throws(()=>s.command(a.token,{type:'sell',target:{area:'board',index:0}}),/Unlock/);
  s.command(b.token,{type:'ready'});
  const av=s.project(a.token),bv=s.project(b.token);assert.equal(av.phase,'results');
  assert.notEqual(av.battle.winner,bv.battle.winner);
  assert.deepEqual(av.battle.frames.at(-1).units.map(u=>u.hp),bv.battle.frames.at(-1).units.map(u=>u.hp));
  const bp=bv.battle.frames[0].units.filter(u=>u.side==='player');assert.equal(bp[0].uid,bv.state.board[0].uid);
  const enemyGrew=av.battle.frames.at(-1).units.find(u=>u.side==='enemy').grown;
  if(enemyGrew)assert.equal(bv.state.board[0].health,bv.battle.frames[0].units.find(u=>u.side==='player').health+2);
  s.command(a.token,{type:'continue'});assert.equal(s.project(a.token).round,1);
  s.command(b.token,{type:'continue'});assert.equal(s.project(a.token).round,2);assert.equal(s.project(a.token).phase,'draft');
  assert.ok(s.project(a.token).state.enemy.every(u=>u===null));
});
test('card tables support odd player byes and synchronized continuation',()=>{
  const {service:s,seats}=setup(3,'cards');seats.forEach(p=>draft(s,p));seats.forEach(p=>s.command(p.token,{type:'ready'}));
  const views=seats.map(p=>s.project(p.token));assert.equal(views.filter(v=>!v.battle).length,1);assert.equal(views[0].variant,'cards');
  seats.forEach(p=>s.command(p.token,{type:'continue'}));assert.ok(seats.every(p=>s.project(p.token).round===2));
});
test('disconnection grants a rejoin window, then forfeits without blocking the winner',()=>{
  let time=0;const s=createAutobattlerTables({now:()=>time,disconnectGrace:90});
  const a=s.create({capacity:2}),b=s.join(a.code,'Guest');for(const p of [a,b])s.command(p.token,{type:'chooseFaction',faction:'rumin'});s.command(a.token,{type:'start'});
  s.connected(b.token,false);time=50;s.sweep();assert.equal(s.project(a.token).phase,'draft');s.connected(b.token,true);
  s.connected(b.token,false);time=150;s.sweep();assert.equal(s.project(a.token).phase,'finished');assert.match(s.project(a.token).message,/wins/);assert.throws(()=>s.project(b.token),/expired/);
});
test('an eight-player table reaches a winner without eliminating players blocking progression',()=>{
  const s=createAutobattlerTables(),host=s.create({capacity:8,playerName:'Host'}),seats=[host];
  for(let i=1;i<8;i++)seats.push(s.join(host.code,`Guest ${i}`));
  const factions=require('../../shared/autobattler-rules').SETS[0].factionIds;
  seats.forEach((p,i)=>s.command(p.token,{type:'chooseFaction',faction:factions[i%factions.length]}));
  s.command(host.token,{type:'start'});seats.forEach(p=>draft(s,p));
  for(let round=1;round<=10;round++){
    for(const p of seats)if(!s.project(p.token).eliminated&&s.project(p.token).phase==='draft')s.command(p.token,{type:'ready'});
    const view=s.project(host.token);if(view.phase==='finished')break;
    assert.equal(view.phase,'results');
    for(const p of seats)if(!s.project(p.token).eliminated)s.command(p.token,{type:'continue'});
  }
  assert.equal(s.project(host.token).phase,'finished');assert.match(s.project(host.token).message,/wins|victory/);
});
