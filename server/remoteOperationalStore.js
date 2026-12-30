"use strict";
const {createRemoteRuntimeStore}=require("./remoteRuntimeStore");
const {digest}=require("./sqliteRuntimeSnapshot");
const CONTRACT="gauntlet.operational-systems.v1";
function createRemoteOperationalStore({request,stores,id="operational-systems"}) {
  const remote=createRemoteRuntimeStore({request,id,contract:CONTRACT});
  let retained={}, committed=null, committedProjections=null, initialized=false;
  const projections=new Map();
  const snapshot=()=>({schemaVersion:CONTRACT,stores:{...retained,...Object.fromEntries(Object.entries(stores).map(([name,store])=>[name,store.snapshot()]))}});
  const changeToken=store=>typeof store.changeToken==="function" ? store.changeToken() : null;
  function captureProjection(name,store,token) {
    const cached=projections.get(name);
    if(cached?.store===store && cached.token===token) return cached;
    const value=store.snapshot();
    const projection={store,token,value,fingerprint:digest(value)};
    projections.set(name,projection);
    return projection;
  }
  function comparisonState() {
    return Object.fromEntries(Object.entries(stores).map(([name,store])=>{
      const token=changeToken(store);
      // A rolled-back SQLite write changes the token but leaves the digest
      // intact. Only differences in persisted records should stop the writer.
      const state=typeof token==="string" ? {fingerprint:captureProjection(name,store,token).fingerprint} : {snapshot:store.snapshot()};
      return [name,state];
    }));
  }
  async function load() {
    if (initialized) throw new Error("Operational recovery is already initialized.");
    const value=await remote.load();
    if (value) {
      if (value.schemaVersion!==CONTRACT || !value.stores || Object.keys(value.stores).some(name=>!["gold","para"].includes(name))) throw new Error("Unsupported remote operational state.");
      retained=value.stores;
      for(const [name,store] of Object.entries(stores)) if(retained[name]) store.restore(retained[name]);
      committed=digest(value);
    }
    initialized=true;
    return {restored:!!value,scopes:Object.keys(retained),recoveryVerified:false};
  }
  async function save() {
    if(!initialized) throw new Error("Load authoritative operational state before accepting work.");
    // Capture these before requesting the checkpoint, as later local writes
    // must remain visible to the next save even while the current one is in flight.
    const captured=Object.entries(stores).map(([name,store])=>{
      const token=changeToken(store);
      return [name,typeof token==="string" ? captureProjection(name,store,token) : {value:store.snapshot()}];
    });
    if(committedProjections?.size===captured.length && captured.every(([name,projection])=>committedProjections.get(name)===projection)) return {unchanged:true};
    const records=Object.fromEntries(captured.map(([name,projection])=>[name,projection.value]));
    const value={schemaVersion:CONTRACT,stores:{...retained,...records}}, fingerprint=digest(value);
    if(fingerprint===committed) {
      committedProjections=new Map(captured);
      return {unchanged:true};
    }
    const receipt=await remote.save(value);
    committed=fingerprint;
    committedProjections=new Map(captured);
    retained=value.stores;
    return receipt;
  }
  return {load,save,snapshot,comparisonState,status:()=>({...remote.status(),configured:true,initialized,provider:"supabase",scopes:Object.keys(stores),recoveryVerified:false,description:"Remote committed operational records; SQLite is a disposable in-memory projection."})};
}
module.exports={createRemoteOperationalStore,CONTRACT};
