const crypto = require('node:crypto');
const {newRun,act,simulate,FACTIONS,SETS,HEROES,factionsFor} = require('../shared/autobattler-rules');

// The server owns gold, shops, units and combat. Clients send intentions only.
function createAutobattlerTables({now=Date.now,disconnectGrace=90000}={}) {
  const tables=new Map(),sessions=new Map();
  const fail=message=>{throw new Error(message);};
  const code=()=>crypto.randomBytes(4).toString('hex').toUpperCase();
  const get=(token)=>{const session=sessions.get(token);if(!session)fail('Your seat expired. Join a table again.');const table=tables.get(session.code);if(!table)fail('This table has closed.');return {table,seat:table.seats.find(s=>s.id===session.id)};};
  const list=()=>[...tables.values()].filter(t=>!t.private&&t.phase==='lobby').map(t=>({code:t.code,name:t.name,variant:t.variant,setId:t.setId,count:t.seats.length,capacity:t.capacity}));
  function join(table,name) {
    if(table.phase!=='lobby')fail('This table has already started.');
    if(table.seats.length>=table.capacity)fail('This table is full.');
    const token=crypto.randomBytes(24).toString('hex'),id=code();
    const seat={id,name:String(name||'Player').trim().slice(0,24)||'Player',token,connected:true,lastSeen:now(),ready:false,ack:false,eliminated:false,state:newRun(crypto.randomInt(1,1000000000),table.setId),battle:null};
    table.seats.push(seat);sessions.set(token,{code:table.code,id});table.updated=now();return {token,code:table.code};
  }
  function create({name,playerName,capacity=4,variant='arena',setId='initiative',private:privateTable=false}={}) {
    if(tables.size>=100)fail('All table slots are in use. Please try again later.');
    if(!SETS.some(s=>s.id===setId))fail('Invalid card set.');
    if(![2,4,8].includes(capacity)||!['arena','cards'].includes(variant))fail('Invalid table settings.');
    let id=code();while(tables.has(id))id=code();
    const table={code:id,name:String(name||'Convergence table').trim().slice(0,40)||'Convergence table',capacity,variant,setId,private:Boolean(privateTable),phase:'lobby',round:1,seats:[],updated:now(),message:'Choose a hero from this set. The host starts when everyone is ready.'};
    tables.set(id,table);return join(table,playerName);
  }
  function project(token) {
    const {table,seat}=get(token);
    return {code:table.code,name:table.name,variant:table.variant,setId:table.setId,capacity:table.capacity,phase:table.phase,round:table.round,message:table.message,hostId:table.seats[0]?.id,you:seat.id,ready:seat.ready,eliminated:seat.eliminated,ack:seat.ack,
      seats:table.seats.map(s=>({id:s.id,name:s.name,faction:s.state.faction,heroId:s.state.heroId,life:s.state.life,wins:s.state.wins,connected:s.connected,ready:s.ready,eliminated:s.eliminated})),state:seat.state,battle:seat.battle};
  }
  function finishRound(table) {
    const active=table.seats.filter(s=>!s.eliminated), rotated=[...active];
    // Rotate pairings each round. An odd player receives a no-damage bye.
    if(rotated.length>2){const anchor=rotated.shift();const shift=(table.round-1)%rotated.length;rotated.push(...rotated.splice(0,shift));rotated.unshift(anchor);}
    for(let i=0;i<Math.floor(rotated.length/2);i++) {
      const left=rotated[i],right=rotated[rotated.length-1-i];
      const result=simulate(left.state.board,right.state.board);
      const otherWinner=result.winner==='player'?'enemy':result.winner==='enemy'?'player':'draw';
      const other={winner:otherWinner,growth:result.frames.at(-1).units.filter(u=>u.side==='enemy'&&u.grown).map(u=>u.uid),frames:result.frames.map(f=>({...f,charge:{player:f.charge.enemy,enemy:f.charge.player},units:f.units.map(u=>({...u,side:u.side==='player'?'enemy':'player'})),text:f.text.replace('Your army wins the battle.',`${left.name} wins the battle.`).replace('The rival army wins the battle.',`${right.name} wins the battle.`)}))};
      left.state={...left.state,enemy:right.state.board};right.state={...right.state,enemy:left.state.board};
      for(const [seat,res,opponent] of [[left,result,right],[right,other,left]]) {
        seat.battle={...res,opponent:opponent.name};
        seat.state=act({...seat.state,phase:'combat'},{type:'finish',result:res});
        seat.eliminated=seat.state.life<=0;seat.state.phase='result';seat.ack=false;
      }
    }
    if(rotated.length%2){const bye=rotated[Math.floor(rotated.length/2)];bye.state={...bye.state,phase:'result',message:'You have a bye this round. No life lost; your army rests.'};bye.battle=null;bye.ack=false;}
    const survivors=table.seats.filter(s=>!s.eliminated);
    table.phase=survivors.length<=1||table.round>=10?'finished':'results';
    if(table.phase==='finished') {
      const scores=[...table.seats].sort((a,b)=>b.state.life-a.state.life||b.state.wins-a.state.wins);
      const winners=scores.filter(s=>s.state.life===scores[0].state.life&&s.state.wins===scores[0].state.wins);
      table.message=`${winners.map(s=>s.name).join(' & ')} ${winners.length>1?'share the victory':'wins the table'}!`;
    }else table.message=`Round ${table.round} complete. Continue when you have reviewed the battle.`;
  }
  function advance(table) {
    if(table.phase!=='results'||!table.seats.filter(s=>!s.eliminated).every(s=>s.ack))return;
    table.round++;table.phase='draft';table.message='Draft your army, then lock your formation. Combat starts when every remaining player is ready.';
    for(const seat of table.seats){seat.battle=null;seat.ready=false;seat.ack=false;if(!seat.eliminated)seat.state={...act({...seat.state,phase:'result'},{type:'next'}),enemy:Array(6).fill(null)};}
  }
  function command(token,action) {
    const {table,seat}=get(token);table.updated=now();
    if(!action||typeof action.type!=='string')fail('Invalid action.');
    if(action.type==='chooseHero'||action.type==='chooseFaction') {
      const hero=HEROES.find(h=>action.type==='chooseHero'?h.id===action.heroId:h.faction===action.faction&&h.role==='Commander');
      if(table.phase!=='lobby'||!hero||!factionsFor(table.setId).includes(hero.faction))fail('Choose a hero from this table’s set before it starts.');
      seat.state={...act(newRun(seat.state.seed,table.setId),{type:'chooseHero',heroId:hero.id}),enemy:Array(6).fill(null)};return;
    }
    if(action.type==='start') {
      if(seat!==table.seats[0])fail('Only the host can start this table.');
      if(table.phase!=='lobby'||table.seats.length<2||!table.seats.every(s=>s.state.heroId&&s.connected))fail('At least two connected players must choose heroes and factions first.');
      table.phase='draft';table.message='Draft your army, then lock your formation. All players must be ready before battle.';return;
    }
    if(action.type==='continue') {if(table.phase!=='results'||seat.eliminated)fail('There is no next round to enter.');seat.ack=true;advance(table);return;}
    if(table.phase!=='draft'||seat.eliminated)fail('Recruitment is closed.');
    if(action.type==='ready') {
      if(!seat.state.board.some(Boolean))fail('Deploy at least one unit before locking your formation.');
      seat.ready=true;if(table.seats.filter(s=>!s.eliminated).every(s=>s.ready))finishRound(table);return;
    }
    if(action.type==='unready'){seat.ready=false;return;}
    if(seat.ready)fail('Unlock your formation before making changes.');
    if(!['buy','move','sell','refresh','freeze','level'].includes(action.type))fail('Unsupported table action.');
    const validSlot=s=>s&&['board','bench'].includes(s.area)&&Number.isInteger(s.index)&&s.index>=0&&s.index<6;
    if(action.type==='buy'&&(!Number.isInteger(action.index)||action.index<0||action.index>6))fail('Invalid shop slot.');
    if(action.target&&!validSlot(action.target))fail('Invalid unit selection.');
    if(action.type==='sell'&&!validSlot(action.target))fail('Select a unit to sell.');
    if(action.type==='move'&&(!validSlot(action.from)||!validSlot(action.to)))fail('Invalid formation slot.');
    seat.state=act(seat.state,action);
    for(const area of ['board','bench'])seat.state[area]=seat.state[area].map(u=>u?{...u,uid:u.uid.startsWith(`${seat.id}:`)?u.uid:`${seat.id}:${u.uid}`}:null);
  }
  function leave(token) {
    const {table,seat}=get(token);sessions.delete(token);
    if(table.phase==='lobby'){table.seats=table.seats.filter(s=>s!==seat);if(!table.seats.length)tables.delete(table.code);}
    else {seat.connected=false;seat.eliminated=true;seat.state.life=0;seat.ready=true;seat.ack=true;
      const remaining=table.seats.filter(s=>!s.eliminated);
      if(table.phase!=='finished'&&remaining.length<=1){table.phase='finished';table.message=remaining.length?`${remaining[0].name} wins the table!`:'The table has ended.';}
      if(table.phase==='draft'&&table.seats.filter(s=>!s.eliminated).every(s=>s.ready))finishRound(table);
      if(table.phase==='results')advance(table);
      if(!table.seats.some(s=>sessions.has(s.token)))tables.delete(table.code);
    }
  }
  function connected(token,value){const {seat}=get(token);seat.connected=value;seat.lastSeen=now();}
  function sweep(){for(const [token] of sessions){const {seat}=get(token);if(!seat.connected&&now()-seat.lastSeen>disconnectGrace)leave(token);}for(const t of tables.values())if(now()-t.updated>4*60*60*1000){t.seats.forEach(s=>sessions.delete(s.token));tables.delete(t.code);}}
  return {create,join:(id,name)=>{const table=tables.get(String(id).toUpperCase());if(!table)fail('Table not found. Check the code.');return join(table,name);},list,project,command,leave,connected,sweep,tables,sessions};
}

function attachAutobattlerTables(io,options) {
  const service=createAutobattlerTables(options),bindings=new Map();
  const publish=changedCode=>{io.emit('ab:tables',service.list());for(const [token,socket] of bindings)try{if(!changedCode||service.sessions.get(token)?.code===changedCode)socket.emit('ab:state',service.project(token));}catch{socket.emit('ab:expired');bindings.delete(token);}};
  io.on('connection',socket=>{
    let token=null,budget=0,windowStart=Date.now();
    const bind=t=>{service.connected(t,true);const old=bindings.get(t);if(old&&old!==socket)old.emit('ab:expired');bindings.set(t,socket);token=t;};
    const on=(event,fn)=>socket.on(event,(payload,ack)=>{
      if(typeof ack!=='function')return;
      if(Date.now()-windowStart>1000){budget=0;windowStart=Date.now();}
      if(++budget>25){ack({ok:false,error:'Please slow down.'});return;}
      try{const previousCode=service.sessions.get(token)?.code;const result=fn(payload||{});ack({ok:true,...result});if(event!=='ab:list')publish(service.sessions.get(token)?.code||previousCode);}catch(error){ack({ok:false,error:error.message});}
    });
    on('ab:list',()=>({tables:service.list()}));
    on('ab:create',p=>{if(token&&bindings.get(token)===socket)throw new Error('Leave your current table first.');const r=service.create(p);bind(r.token);return r;});
    on('ab:join',p=>{if(token&&bindings.get(token)===socket)throw new Error('Leave your current table first.');const r=service.join(p.code,p.playerName);bind(r.token);return r;});
    on('ab:resume',p=>{if(token&&token!==p.token&&bindings.get(token)===socket)throw new Error('Already seated at another table.');bind(p.token);return {token};});
    on('ab:action',p=>{if(bindings.get(token)!==socket)throw new Error('Reconnect to your seat first.');service.command(token,p);});
    on('ab:leave',()=>{if(bindings.get(token)===socket){service.leave(token);bindings.delete(token);}token=null;});
    socket.on('disconnect',()=>{if(token&&bindings.get(token)===socket){bindings.delete(token);try{service.connected(token,false);}catch{}publish();}});
  });
  const timer=setInterval(()=>{const count=service.sessions.size;service.sweep();if(service.sessions.size!==count)publish();},10000);timer.unref?.();
  io.engine.on('close',()=>clearInterval(timer));
  return service;
}
module.exports={createAutobattlerTables,attachAutobattlerTables};
