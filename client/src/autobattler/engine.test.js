import {act,newRun,CARDS,SUPPORT,simulate,unit,shopFor,enemyFor,SETS,HEROES} from './engine';
const readyRun=seed=>act(newRun(seed),{type:'chooseFaction',faction:'rumin'});
const card=f=>CARDS.find(c=>c.faction===f&&c.tier===1);
const filled=(f,n=6)=>Array.from({length:6},(_,i)=>i<n?unit(card(f),'u'+i):null);

test('successful purchases redraw all seven offers without charging a refresh fee',()=>{
  const s=act(act(newRun(8),{type:'chooseSet',setId:'initiative'}),{type:'chooseHero',heroId:'rumin-commander'});
  const bought=act({...s,frozen:true},{type:'buy',index:0});
  expect(bought.gold).toBe(s.gold-s.shop[0].card.tier);
  expect(bought.shop).toHaveLength(7);expect(bought.shop.every(Boolean)).toBe(true);
  expect(bought.shop).not.toEqual(s.shop);expect(bought.rolls).toBe(s.rolls+1);expect(bought.frozen).toBe(false);
  const full={...s,bench:Array.from({length:6},(_,i)=>unit(card('rumin'),'full'+i))};
  const rejected=act(full,{type:'buy',index:0});
  expect(rejected.gold).toBe(full.gold);expect(rejected.shop).toEqual(full.shop);expect(rejected.rolls).toBe(full.rolls);
});
test('level upgrades immediately redraw the shop, unlock the next tier, and gate support cards',()=>{
  let s={...readyRun(44),setId:'initiative',gold:100};
  for(let level=2;level<=5;level++){
    s=act(s,{type:'level'});expect(s.level).toBe(level);expect(s.shop[0].card.tier).toBe(level);
    expect(s.shop.every(o=>o.card.tier<=level)).toBe(true);
  }
  for(const set of SETS)for(let level=1;level<=5;level++)expect(shopFor(level,99,set.factionIds[0],set.id).every(o=>o.card.tier<=level)).toBe(true);
});

test('sets restrict every hero, shop refresh, support and enemy pool',()=>{
  for(const set of SETS){
    const s=act(newRun(88),{type:'chooseSet',setId:set.id});
    const hero=HEROES.find(h=>set.factionIds.includes(h.faction));
    const foreign=HEROES.find(h=>!set.factionIds.includes(h.faction));
    expect(act(s,{type:'chooseHero',heroId:foreign.id})).toBe(s);
    const ready=act(s,{type:'chooseHero',heroId:hero.id});
    expect(ready.heroId).toBe(hero.id);expect(ready.board.every(u=>!u)).toBe(true);
    for(let seed=0;seed<50;seed++)for(let tier=1;tier<=5;tier++){
      expect(shopFor(tier,seed,hero.faction,set.id).every(o=>set.factionIds.includes(o.card.faction))).toBe(true);
      expect(enemyFor(tier*2,seed,set.id).filter(Boolean).every(u=>set.factionIds.includes(u.faction))).toBe(true);
    }
    for(const next of [act(ready,{type:'refresh'}),act({...ready,phase:'result'},{type:'next'})])expect(next.shop.every(o=>set.factionIds.includes(o.card.faction))).toBe(true);
  }
});
test('hero bonuses apply once and survive recruitment and round progression',()=>{
  const start=act(newRun(9),{type:'chooseSet',setId:'initiative'});
  const general=act(start,{type:'chooseHero',heroId:'rumin-general'});
  expect(general.life).toBe(40);expect(general.gold).toBe(15);
  expect(act(general,{type:'chooseHero',heroId:'rumin-general'})).toBe(general);
  const leader=act(start,{type:'chooseHero',heroId:'rumin-commander'});
  const bought=act(leader,{type:'buy',index:0});
  expect(bought.bench[0].attack).toBe(leader.shop[0].card.attack+1);
  expect(act({...bought,phase:'result'},{type:'next'}).heroId).toBe(leader.heroId);
});
test('new runs require a faction and never preselect recruits',()=>{
  const start=newRun(123);
  expect(start.phase).toBe('choose');expect(start.faction).toBeNull();
  expect(start.board.filter(Boolean)).toHaveLength(0);expect(start.bench.filter(Boolean)).toHaveLength(0);expect(start.shop.filter(Boolean)).toHaveLength(0);
  for(const type of ['buy','fight','refresh','level'])expect(act(start,{type,index:0})).toBe(start);
  expect(act(start,{type:'chooseFaction',faction:'unknown'})).toBe(start);
  const ready=act(start,{type:'chooseFaction',faction:'sheen'});
  expect(ready.phase).toBe('recruit');expect(ready.faction).toBe('sheen');expect(ready.gold).toBe(12);
  expect(ready.board.every(u=>u===null)&&ready.bench.every(u=>u===null)).toBe(true);
  expect(ready.shop.slice(0,3).every(o=>o.card.faction==='sheen')).toBe(true);
  expect(act(ready,{type:'chooseFaction',faction:'rumin'})).toBe(ready);
  expect(act(ready,{type:'refresh'}).shop.slice(0,3).every(o=>o.card.faction==='sheen')).toBe(true);
  expect(act({...ready,phase:'result'},{type:'next'}).shop.slice(0,3).every(o=>o.card.faction==='sheen')).toBe(true);
  expect(act(ready,{type:'new'}).phase).toBe('choose');
});
test('recruitment charges the cost, deploys, and merges three copies',()=>{
  let s=readyRun(25);const c=card('rumin');
  for(let i=0;i<3;i++){s={...s,shop:[{kind:'unit',card:c}]};s=act(s,{type:'buy',index:0});}
  expect(s.gold).toBe(9);expect(s.bench.filter(Boolean)).toHaveLength(1);expect(s.bench[0].stars).toBe(2);expect(s.bench[0].attack).toBe(c.attack*2);
  s=act(s,{type:'move',from:{area:'bench',index:0},to:{area:'board',index:3}});expect(s.board[3].stars).toBe(2);expect(s.bench[0]).toBeNull();
});
test('support purchases are atomic and temporary buffs expire after battle',()=>{
  let s={...readyRun(3),board:filled('rumin',1),shop:[{kind:'support',card:SUPPORT.find(c=>c.id==='ambush')}]};
  const rejected=act(s,{type:'buy',index:0});expect(rejected.gold).toBe(s.gold);expect(rejected.shop[0]).toBeTruthy();
  s=act(s,{type:'buy',index:0,target:{area:'board',index:0}});expect(s.board[0].temp.attack).toBe(4);
  s=act(s,{type:'fight'});s=act(s,{type:'finish',result:{winner:'player',growth:[]}});expect(s.board[0].temp).toEqual({});expect(s.wins).toBe(1);
  expect(act(s,{type:'finish',result:{winner:'player',growth:[]}}).wins).toBe(1);
});
test('shop tiers gate leaders and enemies are reproducible',()=>{
  for(let seed=0;seed<100;seed++)expect(shopFor(1,seed).filter(o=>o.kind==='unit').every(o=>o.card.tier===1)).toBe(true);
  expect(CARDS.filter(c=>c.role==='Commander').every(c=>c.tier===4)).toBe(true);
  expect(CARDS.filter(c=>c.role==='General').every(c=>c.tier===5)).toBe(true);
  expect(enemyFor(8,42)).toEqual(enemyFor(8,42));
});
test('round progression pays capped interest and mines, keeps frozen offers, and heals',()=>{
  const s={...newRun(1),round:2,phase:'result',gold:20,mines:2,frozen:true};
  const next=act(s,{type:'next'});expect(next.gold).toBe(40);expect(next.level).toBe(2);expect(next.shop).toEqual(s.shop);expect(next.frozen).toBe(false);
});
test('all faction battles terminate without mutating permanent armies',()=>{
  for(const f of ['rumin','sheen','bizi','frumo','gracus','mekan','zynarth','voltari']){
    const a=filled(f),b=filled('zynarth').map(u=>({...u,uid:'e'+u.uid}));const before=JSON.stringify(a);const r=simulate(a,b);
    expect(['player','enemy','draw']).toContain(r.winner);expect(r.frames.length).toBeLessThanOrEqual(422);expect(JSON.stringify(a)).toBe(before);
    expect(r.frames.every(frame=>frame.units.every(u=>Number.isFinite(u.hp)&&u.hp>=0))).toBe(true);
  }
});
test('Frumo target the backline and Sheen growth persists only once',()=>{
  const r=simulate(filled('frumo',1),filled('rumin').map(u=>({...u,uid:'e'+u.uid})));
  expect(r.frames[1].target).toBe('eu3');
  let s={...newRun(4),board:filled('sheen',1),phase:'combat'};const hp=s.board[0].health;
  s=act(s,{type:'finish',result:{winner:'player',growth:['u0']}});expect(s.board[0].health).toBe(hp+2);
});
test('final round completes and depleted life loses the run',()=>{
  expect(act({...newRun(1),phase:'combat',round:10},{type:'finish',result:{winner:'player',growth:[]}}).phase).toBe('victory');
  expect(act({...newRun(1),phase:'combat',life:1},{type:'finish',result:{winner:'enemy',growth:[]}}).phase).toBe('defeat');
});
test('commanders buff allies, Brood hatches tokens, and Voltari discharge',()=>{
  const commander=unit(CARDS.find(c=>c.faction==='rumin'&&c.role==='Commander'),'commander');
  const a=filled('rumin',1);a[3]=commander;
  const aura=simulate(a,filled('sheen'));expect(aura.frames[0].units.find(u=>u.uid==='u0'&&u.side==='player').attack).toBe(card('rumin').attack+3);
  const swarm=simulate(filled('zynarth'),filled('rumin').map(u=>({...u,uid:'e'+u.uid})));
  expect(swarm.frames.some(f=>f.units.some(u=>u.name==='Underling'))).toBe(true);
  expect(swarm.frames.every(f=>['player','enemy'].every(side=>f.units.filter(u=>u.side===side&&u.hp>0).length<=12))).toBe(true);
  const energy=simulate(filled('voltari'),filled('sheen').map(u=>({...u,uid:'e'+u.uid,health:200})));
  expect(energy.frames.some(f=>f.text.includes('ION DISCHARGE'))).toBe(true);
});
