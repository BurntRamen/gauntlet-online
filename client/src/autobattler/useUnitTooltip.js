import {useState} from 'react';
import {createPortal} from 'react-dom';
import {FACTIONS} from './engine';

export default function useUnitTooltip(){
  const [detail,setDetail]=useState(null);
  const show=(event,unit)=>{if(!unit)return;const r=event.currentTarget.getBoundingClientRect(),canvas=event.currentTarget.tagName==='CANVAS';setDetail({unit,left:Math.max(12,Math.min(canvas?event.clientX:r.left,window.innerWidth-292)),top:Math.max(12,Math.min((canvas?event.clientY:r.bottom)+8,window.innerHeight-300))});};
  const hide=()=>setDetail(null);
  const bind=unit=>({onPointerEnter:e=>show(e,unit),onPointerLeave:hide,onFocus:e=>show(e,unit),onBlur:hide,onKeyDown:e=>{if(e.key==='Escape')hide();},'aria-description':unit?`${unit.name}. Attack ${unit.attack}, Health ${unit.hp??unit.health}, Speed ${unit.speed}, Armor ${unit.armor}, Power ${unit.power}. ${unit.ability||unit.text||''}`:undefined});
  const u=detail?.unit;
  const panel=u&&createPortal(<aside className="ab-unit-tooltip" role="tooltip" style={{left:detail.left,top:detail.top}}><small>{FACTIONS[u.faction]?.name} · {u.role||u.type}{u.tier?` · Tier ${u.tier}`:''}{u.stars?` · ${u.stars}★`:''}</small><h3>{u.name}</h3>{u.attack!==undefined&&<dl>{[['Attack',u.attack],['Health',u.hp===undefined?u.health:`${u.hp} / ${u.maxHp}`],['Speed',u.speed],['Armor',u.armor],['Power',u.power]].map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}<p>{u.ability||u.text}</p>{u.brood&&<p>Brood: summons two Underlings on death.</p>}{Object.keys(u.temp||{}).length>0&&<p>Next battle: {Object.entries(u.temp).map(([k,v])=>typeof v==='number'?`+${v} ${k}`:k).join(', ')}</p>}{u.prototype&&<small>Prototype recruit for this auto battler.</small>}</aside>,document.body);
  return {bind,panel,hide,show};
}
