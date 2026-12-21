import {FACTIONS} from './engine';

export default function CardArena({frame,inspect=()=>({})}) {
  return <div className="ab-card-arena" aria-label="Automatic card battle">
    {['enemy','player'].map(side=><section key={side} className={`ab-card-side ${side}`} aria-label={side==='player'?'Your battlefield cards':'Opponent battlefield cards'}>
      <small>{side==='player'?'YOUR BATTLEFIELD':'OPPONENT BATTLEFIELD'}</small>
      <div className="ab-battle-cards">{(frame?.units||[]).filter(u=>u.side===side&&u.hp>0).map(u=><article {...inspect(u)} tabIndex={0} key={u.uid} className={`ab-fighter ${u.hp<=0?'defeated':''} ${frame.actor===u.uid?'attacking':''} ${frame.target===u.uid?'targeted':''}`} style={{'--faction':FACTIONS[u.faction].color}} aria-label={`${u.name}: ${u.hp} health`}>
        <div className="ab-fighter-art">{u.art?<img src={u.art} alt=""/>:<span>{FACTIONS[u.faction].icon}</span>}<b>{'★'.repeat(u.stars||1)}</b></div>
        <h3>{u.name}</h3><small>{FACTIONS[u.faction].name} · {u.role}</small><div className="ab-fighter-stats"><strong>⚔ {u.attack}</strong><strong>♥ {u.hp}/{u.maxHp}</strong></div><div className="ab-fighter-health"><i style={{width:`${100*u.hp/u.maxHp}%`}}/></div><p>{u.hp<=0?'Defeated':frame.actor===u.uid?'Attacking':frame.target===u.uid?'Taking damage':u.slot<3?'Front row':'Back row'}</p>
      </article>)}{!frame?.units.some(u=>u.side===side)&&<p className="ab-card-empty">{side==='player'?'Draft and deploy your cards here.':'Your opponent’s cards appear when combat begins.'}</p>}</div>
    </section>)}
  </div>;
}
