const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {Server}=require('socket.io');
const {io:client}=require('socket.io-client');
const {attachAutobattlerTables}=require('../autobattlerTables');

test('two real socket clients draft, fight, reconnect and continue a card table',async t=>{
  const server=http.createServer(),io=new Server(server);attachAutobattlerTables(io);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url=`http://127.0.0.1:${server.address().port}`,clients=[];
  t.after(async()=>{clients.forEach(c=>c.disconnect());await new Promise(resolve=>io.close(resolve));});
  const connect=async()=>{const s=client(url,{transports:['websocket'],forceNew:true});clients.push(s);await new Promise(resolve=>s.once('connect',resolve));return s;};
  const emit=(s,event,payload={})=>new Promise((resolve,reject)=>s.timeout(2500).emit(event,payload,(err,r)=>err?reject(err):r.ok?resolve(r):reject(new Error(r.error))));
  const state=(s,predicate=()=>true)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>{s.off('ab:state',listener);reject(new Error('Timed out waiting for table state'));},3000);const listener=v=>{if(predicate(v)){clearTimeout(timer);s.off('ab:state',listener);resolve(v);}};s.on('ab:state',listener);});
  const a=await connect(),b=await connect();
  const first=await emit(a,'ab:create',{playerName:'Alice',capacity:2,variant:'cards'});
  const second=await emit(b,'ab:join',{code:first.code,playerName:'Bob'});
  await emit(a,'ab:action',{type:'chooseFaction',faction:'rumin'});await emit(b,'ab:action',{type:'chooseFaction',faction:'sheen'});
  const start=state(a,v=>v.phase==='draft');await emit(a,'ab:action',{type:'start'});const startView=await start;assert.equal(startView.phase,'draft');
  for(const s of [a,b]){await emit(s,'ab:action',{type:'buy',index:0});await emit(s,'ab:action',{type:'move',from:{area:'bench',index:0},to:{area:'board',index:0}});}
  await emit(a,'ab:action',{type:'ready'});const combatA=state(a,v=>v.phase==='results'),combatB=state(b,v=>v.phase==='results');await emit(b,'ab:action',{type:'ready'});
  const [va,vb]=await Promise.all([combatA,combatB]);assert.equal(va.phase,'results');assert.equal(vb.phase,'results');assert.equal(va.battle.frames.length,vb.battle.frames.length);
  b.disconnect();const replacement=await connect(),resume=state(replacement);await emit(replacement,'ab:resume',{token:second.token});const resumed=await resume;assert.equal(resumed.you,vb.you);assert.equal(resumed.state.gold,vb.state.gold);
  await emit(a,'ab:action',{type:'continue'});const next=state(replacement,v=>v.round===2);await emit(replacement,'ab:action',{type:'continue'});const round=await next;assert.equal(round.round,2);assert.equal(round.state.phase,'recruit');
  await assert.rejects(emit(replacement,'ab:action',{type:'finish',result:{winner:'player'}}),/Unsupported/);
});
