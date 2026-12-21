const identities = require('./catalog.json');
const SETS = require('./sets.json');

const FACTIONS = {
  jali: {name:'Jali', color:'#eca778', icon:'☀', title:'Solar resolve', text:'Jali recruits are resilient defenders. Commanders grant their faction +3 Attack and Power.'},
  indela: {name:'Indela', color:'#ab9bea', icon:'✧', title:'Arcane academy', text:'Every third attack casts for Power damage, then gains +1/2/3 Power for this battle.'},
  'astral-vanguard': {name:'Astral Vanguard', color:'#82c9e8', icon:'✦', title:'Orbital fire support', text:'Every third attack blasts an enemy for Power +2/4/6, ignoring armor.'},
  rumin: {name:'Rumin', color:'#e39d57', icon:'◆', title:'Legion formation', text:'Adjacent Rumin grant +1/2/3 armor at 2/4/6. Every fourth attack strikes twice.'},
  sheen: {name:'Sheen', color:'#87c99b', icon:'❧', title:'Living canopy', text:'First damage survived permanently grants +2 health. Every third attack heals the weakest ally for Power +2/4/6.'},
  bizi: {name:'Bizi', color:'#72bad8', icon:'⚙', title:'Calculation engine', text:'Every third attack blasts an enemy for Power +2/4/6, ignoring armor.'},
  frumo: {name:'Frumo', color:'#b698e1', icon:'⟡', title:'Backline ambush', text:'Target the back row first. At 2/4/6, gain +1/2/3 speed.'},
  gracus: {name:'Gracus', color:'#dfc48c', icon:'Ω', title:'Enlightenment', text:'Every third attack casts for Power damage, then gains +1/2/3 Power for this battle.'},
  mekan: {name:'Mekan', color:'#e78da7', icon:'✿', title:'Eternal festival', text:'Each allied death grants +1/2/3 attack. The first allied death calls one Guest per Mekan.'},
  zynarth: {name:'Zynarth', color:'#b6ca6e', icon:'⬡', title:'The brood awakens', text:'On death, hatch two Underlings. Summoning grants living Zynarth +1/2/3 attack.'},
  voltari: {name:'Voltari', color:'#f2d269', icon:'ϟ', title:'Charge network', text:'Each attack produces 1/2/3 Charge. At 8 Charge, discharge Power +8 damage to every enemy.'}
};
const profiles = {rumin:[7,23,4,2,2],sheen:[4,30,3,3,4],bizi:[4,20,4,2,7],frumo:[8,17,7,0,3],gracus:[4,23,4,2,7],mekan:[6,23,5,1,4],zynarth:[5,17,6,0,3],voltari:[5,23,5,2,6],jali:[5,28,4,3,3],indela:[4,20,4,1,8],'astral-vanguard':[6,23,5,2,6]};
const CARDS = identities.map(c => {
  const [a,h,s,r,p] = profiles[c.faction];
  return {...c, attack:a + 2*(c.tier-1), health:h + 6*(c.tier-1), speed:s, armor:r, power:p+c.tier-1,
    ability:c.role === 'Commander' ? 'Command aura: allied faction units start combat with +3 Attack and +3 Power.' : c.role === 'General' ? 'Grand strategy: every third attack also deals twice Power to the target.' : FACTIONS[c.faction].title};
});
const SUPPORT = [
  {id:'arcana', name:'Arcane Amplification', type:'Arcana', cost:3, text:'Give a selected unit +4 Power permanently.', effect:{power:4}, source:'indela-arcane-amplification', faction:'indela'},
  {id:'beacon', name:'Drop Pod Beacon', type:'Operation', cost:3, text:'Give a selected unit +6 Health and +1 Speed permanently.', effect:{health:6,speed:1}, source:'astral-vanguard-drop-pod-beacon', faction:'astral-vanguard'},
  {id:'spear', name:'Capital Investment Spear', type:'Armament', cost:3, text:'Give a selected unit +4 Attack permanently.', effect:{attack:4}, source:'rumin-gilded-scale-legionary', faction:'rumin'},
  {id:'canopy', name:'Verdant Canopy', type:'Shelter', cost:3, text:'Give a selected unit +8 Health and +1 Armor permanently.', effect:{health:8,armor:1}, source:'sheen-beli-canopy-shield', faction:'sheen'},
  {id:'relay', name:'Signal Relay', type:'Contraption', cost:3, text:'Give a selected unit +3 Power and +1 Speed permanently.', effect:{power:3,speed:1}, source:'bizi-heras-calibration', faction:'bizi'},
  {id:'ambush', name:'Hit & Run', type:'Ambush', cost:2, text:'Next battle: a selected unit targets the backline and gains +4 Attack.', temporary:true, effect:{attack:4,ambush:true}, source:'frumo-lafayettes-chart', faction:'frumo'},
  {id:'nursery', name:'Spawning Pool', type:'Biomorph', cost:3, text:'Give a selected unit Brood: on death summon two Underlings. Permanent; does not stack.', effect:{brood:true}, source:'zynarth-spawning-pool', faction:'zynarth'},
  {id:'mine', name:'Gold Mine', type:'Economy', cost:2, text:'Gain +2 Gold at the start of each remaining round. Maximum 3 mines.', economy:true, source:'bizi-regnum-voltage-bank', faction:'bizi'}
].map(s=>({...s,art:`/assets/gauntlet/constructed/${s.faction}/${s.source}.webp`}));

const recruitment = {rumin:{attack:1},sheen:{health:3},bizi:{power:2},frumo:{speed:1},gracus:{power:2},mekan:{attack:1},jali:{armor:1},indela:{power:2},zynarth:{health:3},'astral-vanguard':{attack:1}};
const HEROES = CARDS.filter(c=>['Commander','General'].includes(c.role)&&SETS.some(s=>s.factionIds.includes(c.faction))).map(c=>{
  const recruit=c.role==='Commander'?recruitment[c.faction]:null;
  return {id:c.id,name:c.name,faction:c.faction,art:c.art,role:c.role,recruit,
    bonusGold:c.role==='General'?3:0,bonusLife:c.role==='General'?5:0,
    powerName:recruit?'Lead by example':'Prepared for war',
    text:recruit?`Your ${FACTIONS[c.faction].name} recruits gain ${Object.entries(recruit).map(([k,v])=>'+'+v+' '+k).join(', ')} permanently when purchased.`:'Start with +3 Gold and +5 commander life.'};
});
const factionsFor=setId=>SETS.find(s=>s.id===setId)?.factionIds||Object.keys(FACTIONS);

function random(seed) { let n = seed >>> 0; return () => { n += 0x6D2B79F5; let t=n; t=Math.imul(t ^ (t >>> 15),t | 1); t^=t+Math.imul(t ^ (t >>> 7),t | 61); return ((t ^ (t >>> 14)) >>> 0)/4294967296; }; }
const pick = (list,rng) => list[Math.floor(rng()*list.length)];
function unit(card,uid) { return {...card, uid, stars:1, temp:{}}; }
function synergies(team) { const counts={}; team.filter(Boolean).forEach(u=>{if(!u.token) counts[u.faction]=(counts[u.faction]||0)+1;}); return counts; }
function shopFor(level,seed,faction=null,setId=null) {
  const allowed=factionsFor(setId),rng=random(seed), pool=CARDS.filter(c=>c.tier<=level&&allowed.includes(c.faction));
  const factionPool=pool.filter(c=>c.faction===faction);
  return [...Array.from({length:5},(_,i)=>({kind:'unit',card:pick(i<3&&factionPool.length?factionPool:pool,rng)})), ...Array.from({length:2},()=>({kind:'support',card:pick(SUPPORT.filter(c=>allowed.includes(c.faction)),rng)}))];
}
function enemyFor(round,seed,setId=null) {
  const rng=random(seed+round*971), faction=pick(factionsFor(setId),rng), second=pick(factionsFor(setId),rng);
  const tier=Math.min(5,1+Math.floor((round-1)/2));
  const pool=CARDS.filter(c=>c.tier<=tier && [faction,second].includes(c.faction));
  return Array.from({length:6},(_,i)=> i<Math.min(6,round+1) ? {...unit(pick(pool,rng),`enemy-${i}`), attack:pick([0,1,2],rng)+Math.floor(round/3), bonusEnemy:true} : null).map(u=>u?{...u,attack:CARDS.find(c=>c.id===u.id).attack+u.attack,health:u.health+round*2}:null);
}
function newRun(seed=Date.now()%1000000000,setId=null) {
  return {version:3,seed,setId,heroId:null,round:1,life:35,gold:12,level:1,mines:0,wins:0,faction:null,phase:'choose',board:Array(6).fill(null),bench:Array(6).fill(null),shop:Array(7).fill(null),rolls:0,nextId:1,frozen:false,enemy:Array(6).fill(null),message:'Choose a set and a hero to begin drafting your army.'};
}
function merge(team, bench) {
  for(let star=1;star<3;star++) {
    const all=[...team,...bench].filter(Boolean), groups={};
    all.filter(u=>u.stars===star).forEach(u=>(groups[u.id] ||= []).push(u));
    for(const units of Object.values(groups)) if(units.length>=3) {
      const chosen=units.slice(0,3), keep=chosen[0], remove=new Set(chosen.slice(1).map(u=>u.uid));
      const base=CARDS.find(c=>c.id===keep.id), factor=star===1?1:2;
      const upgraded={...keep,stars:star+1,attack:keep.attack+base.attack*factor,health:keep.health+base.health*factor,power:keep.power+base.power*factor};
      const update=u=>!u?null:remove.has(u.uid)?null:u.uid===keep.uid?upgraded:u;
      team=team.map(update); bench=bench.map(update);
    }
  }
  return {board:team,bench};
}
function act(state,action) {
  if(action.type==='new') return newRun(action.seed);
  if(action.type==='chooseSet')return state.phase==='choose'&&SETS.some(s=>s.id===action.setId)?{...state,setId:action.setId,heroId:null,faction:null}:state;
  if(action.type==='chooseHero') {
    const hero=HEROES.find(h=>h.id===action.heroId);
    if(state.phase!=='choose'||!state.setId||!hero||!factionsFor(state.setId).includes(hero.faction))return state;
    return {...state,heroId:hero.id,faction:hero.faction,life:35+hero.bonusLife,gold:12+hero.bonusGold,phase:'recruit',shop:shopFor(1,state.seed,hero.faction,state.setId),enemy:enemyFor(1,state.seed,state.setId),message:`${hero.name} leads your army. ${hero.text} Draft your first recruits.`};
  }
  // Preserve older clients' faction command while applying their set's restrictions.
  if(action.type==='chooseFaction') {
    if(state.phase!=='choose'||!Object.hasOwn(FACTIONS,action.faction)||!factionsFor(state.setId).includes(action.faction))return state;
    return {...state,faction:action.faction,phase:'recruit',shop:shopFor(1,state.seed,action.faction,state.setId),enemy:enemyFor(1,state.seed,state.setId),message:`You command ${FACTIONS[action.faction].name}. Draft your first recruits from the shop, then deploy them. Your army starts empty.`};
  }
  if(state.phase!=='recruit' && action.type!=='next' && action.type!=='finish') return state;
  const fail=message=>({...state,message});
  if(action.type==='buy') {
    const offer=state.shop[action.index]; if(!offer) return state;
    const c=offer.card, cost=c.cost||c.tier;
    if(state.gold<cost) return fail('Not enough Gold. Sell a unit or fight to earn more.');
    let next={...state,board:state.board.map(u=>u?{...u}:null),bench:state.bench.map(u=>u?{...u}:null),shop:state.shop.map((o,i)=>i===action.index?null:o),gold:state.gold-cost};
    if(offer.kind==='unit') {
      const index=next.bench.indexOf(null); if(index<0) return fail('Your reserve is full. Deploy or sell a unit first.');
      next.bench[index]=unit(c,`u-${state.nextId}`); next.nextId++;
      const hero=HEROES.find(h=>h.id===state.heroId);
      if(hero?.faction===c.faction&&hero.recruit)for(const [k,v] of Object.entries(hero.recruit))next.bench[index][k]+=v;
      next={...next,...merge(next.board,next.bench),message:`Recruited ${c.name}. Three identical units combine automatically.`};
    } else if(c.economy) {
      if(next.mines>=3) return fail('You already own the maximum of 3 Gold Mines.');
      next.mines++; next.message='Gold Mine built. +2 Gold every following round.';
    } else {
      const area=action.target?.area, index=action.target?.index;
      const target=['board','bench'].includes(area) ? next[area][index] : null;
      if(!target) return fail('Select a deployed or reserve unit before buying this support card.');
      if(c.effect.brood && (target.brood||target.faction==='zynarth')) return fail('This unit already has Brood. Choose another unit.');
      if(c.temporary) {target.temp={...target.temp}; for(const [k,v] of Object.entries(c.effect)) target.temp[k]=typeof v==='number'?(target.temp[k]||0)+v:v;}
      else for(const [k,v] of Object.entries(c.effect)) target[k]=typeof v==='number'?(target[k]||0)+v:v;
      next.message=`${c.name} applied to ${target.name}. ${c.temporary?'Lasts for the next battle.':'Permanent upgrade.'}`;
    }
    return next;
  }
  if(action.type==='move') {
    const {from,to}=action;
    if(!['board','bench'].includes(from?.area)||!['board','bench'].includes(to?.area)||![from.index,to.index].every(i=>Number.isInteger(i)&&i>=0&&i<6))return state;
    const next={...state,board:[...state.board],bench:[...state.bench]};
    [next[from.area][from.index],next[to.area][to.index]]=[next[to.area][to.index],next[from.area][from.index]];
    return {...next,message:'Formation updated. Front row absorbs attacks; Frumo seek the backline.'};
  }
  if(action.type==='sell') {
    const {area,index}=action.target||{}; const u=['board','bench'].includes(area)?state[area][index]:null;
    if(!u)return fail('Select a unit to sell.');
    return {...state,[area]:state[area].map((c,i)=>i===index?null:c),gold:state.gold+u.stars,message:`Sold ${u.name} for ${u.stars} Gold.`};
  }
  if(action.type==='refresh') return state.gold<2?fail('Refresh costs 2 Gold.'):{...state,gold:state.gold-2,rolls:state.rolls+1,shop:shopFor(state.level,state.seed+state.round*109+state.rolls+1,state.faction,state.setId),message:'New recruits have arrived.'};
  if(action.type==='freeze')return {...state,frozen:!state.frozen};
  if(action.type==='level')return state.level>=5?fail('Maximum shop tier reached.'):state.gold<5?fail('Shop upgrade costs 5 Gold.'):{...state,level:state.level+1,gold:state.gold-5,message:'Shop tier upgraded. Refresh to find stronger cards.'};
  if(action.type==='finish' && state.phase==='combat') {
    const result=action.result, life=Math.max(0,state.life-(result.winner==='enemy'?3+Math.ceil(state.round/2):result.winner==='draw'?2:0));
    return {...state,life,wins:state.wins+(result.winner==='player'?1:0),phase:life===0?'defeat':state.round===10?'victory':'result',board:state.board.map(u=>u?{...u,health:u.health+(result.growth.includes(u.uid)?2:0),temp:{}}:null),message:result.winner==='player'?'Victory! Your army holds the field.':result.winner==='draw'?'Stalemate. Both armies withdraw; lose 2 life.':`Defeat. Lose ${3+Math.ceil(state.round/2)} life. Your army returns for the next round.`};
  }
  if(action.type==='next' && state.phase==='result') {
    const round=state.round+1, interest=Math.min(3,Math.floor(state.gold/5)), income=10+Math.min(5,round)+state.mines*2+interest, level=Math.max(state.level,Math.min(5,1+Math.floor((round-1)/2)));
    return {...state,round,level,gold:state.gold+income,phase:'recruit',enemy:enemyFor(round,state.seed,state.setId),shop:state.frozen?state.shop:shopFor(level,state.seed+round*109,state.faction,state.setId),frozen:false,message:`Round ${round}: +${income} Gold (${interest} interest). Your units are fully healed.`};
  }
  if(action.type==='fight')return state.board.some(Boolean)?{...state,phase:'combat',message:'Battle underway. Your formation fights automatically.'}:fail('Deploy at least one unit before starting a battle.');
  return state;
}

function simulate(board,enemy) {
  const teams={player:[],enemy:[]}, counts={player:synergies(board),enemy:synergies(enemy)}, charge={player:0,enemy:0}, growth=new Set(), frames=[], events=[];
  let serial=0;
  const rank=u=>Math.max(1,Math.floor((counts[u.side][u.faction]||0)/2));
  for(const [side,source] of [['player',board],['enemy',enemy]]) source.forEach((u,slot)=>{
    if(!u)return; const c={...u,...u.temp,attack:u.attack+(u.temp?.attack||0),side,slot,hp:u.health,maxHp:u.health,attacks:0,next:1/u.speed,grown:false};
    const commanders=source.filter(v=>v?.role==='Commander'&&v.faction===u.faction).length;
    c.attack+=commanders*3; c.power+=commanders*3;
    if(c.faction==='rumin')c.armor+=source.filter((v,i)=>v?.faction==='rumin'&&Math.abs(Math.floor(i/3)-Math.floor(slot/3))+Math.abs(i%3-slot%3)===1).length*rank(c);
    if(c.faction==='frumo' && counts[side].frumo>=2)c.speed+=rank(c);
    teams[side].push(c);
  });
  const alive=side=>teams[side].filter(u=>u.hp>0);
  const snapshot=(text,actor=null,target=null)=>frames.push({units:[...teams.player,...teams.enemy].map(u=>({...u})),text,actor,target,charge:{...charge}});
  const summon=(owner,name,faction,number)=>{
    for(let i=0;i<number;i++) {
      if(alive(owner.side).length>=12)return;
      const token={...owner,uid:`token-${serial++}`,name,faction,role:'Token',art:'',token:true,brood:false,stars:1,attack:4,health:6,hp:6,maxHp:6,armor:0,power:1,speed:5,next:owner.next+0.5,attacks:0,slot:6+serial%6,temp:{}};
      teams[owner.side].push(token);
      alive(owner.side).filter(u=>u.faction==='zynarth'&&!u.token).forEach(u=>u.attack+=rank(u));
    }
  };
  const damage=(target,amount,magic=false)=>{
    if(!target||target.hp<=0)return;
    target.hp=Math.max(0,target.hp-Math.max(1,amount-(magic?0:target.armor)));
    if(target.hp>0&&target.faction==='sheen'&&!target.grown){target.grown=true;if(target.side==='player')growth.add(target.uid);}
    if(target.hp===0){
      events.push(`${target.name} falls`);
      const mourners=alive(target.side).filter(u=>u.faction==='mekan'&&!u.token);
      mourners.forEach(u=>{u.attack+=rank(u);if(!u.guestCalled){u.guestCalled=true;summon(u,'Festival Guest','mekan',1);}});
      if(!target.token&&(target.faction==='zynarth'||target.brood))summon(target,'Underling','zynarth',2);
    }
  };
  snapshot('The armies take their positions.');
  for(let turn=0;turn<420&&alive('player').length&&alive('enemy').length;turn++) {
    const actor=[...alive('player'),...alive('enemy')].sort((a,b)=>a.next-b.next||a.uid.localeCompare(b.uid))[0];
    const other=actor.side==='player'?'enemy':'player';
    const foes=alive(other).sort((a,b)=>{
      const priority=u=>(u.slot>=3&&u.slot<6?1:0);
      return (actor.faction==='frumo'||actor.ambush?priority(b)-priority(a):priority(a)-priority(b))||a.slot-b.slot;
    });
    const target=foes[0]; if(!target)break;
    events.length=0; actor.attacks++; actor.next+=4/Math.min(15,actor.speed);
    damage(target,actor.attack);
    if(actor.faction==='rumin'&&actor.attacks%4===0)damage(target,actor.attack);
    if(actor.attacks%3===0) {
      if(actor.faction==='sheen') {const ally=alive(actor.side).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(ally){ally.hp=Math.min(ally.maxHp,ally.hp+actor.power+rank(actor)*2);events.push(`${actor.name} heals ${ally.name}`);}}
      if(['bizi','gracus','indela','astral-vanguard'].includes(actor.faction)){const mage=['gracus','indela'].includes(actor.faction);damage(alive(other)[0],actor.power+(mage?0:rank(actor)*2),true);if(mage)actor.power+=rank(actor);events.push(`${actor.name} casts`);}
      if(actor.role==='General'){damage(alive(other)[0],actor.power*2,true);events.push('Grand strategy');}
    }
    if(actor.faction==='voltari') {charge[actor.side]+=rank(actor);if(charge[actor.side]>=8){charge[actor.side]-=8;alive(other).forEach(u=>damage(u,actor.power+8,true));events.push('ION DISCHARGE');}}
    snapshot(`${actor.name} attacks ${target.name}${events.length?' · '+events.join(' · '):''}`,actor.uid,target.uid);
  }
  const winner=alive('player').length&&!alive('enemy').length?'player':alive('enemy').length&&!alive('player').length?'enemy':'draw';
  snapshot(winner==='draw'?'Stalemate':`${winner==='player'?'Your army':'The rival army'} wins the battle.`);
  return {winner,frames,growth:[...growth]};
}

module.exports = {SETS,HEROES,factionsFor,FACTIONS,CARDS,SUPPORT,random,unit,synergies,shopFor,enemyFor,newRun,act,simulate};

