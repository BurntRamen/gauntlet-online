import {SETS,HEROES,FACTIONS} from './engine';

export function SetPicker({value,onChange,disabled=false}) {
  return <section className="ab-set-picker" aria-label="Choose a set">{SETS.map(set=><button key={set.id} disabled={disabled} aria-pressed={value===set.id} onClick={()=>onChange(set.id)}><small>SET {set.number}</small><h3>{set.name}</h3><p>{set.factionIds.map(id=>FACTIONS[id].name).join(' · ')}</p><span>{value===set.id?'Selected ✓':'Choose set →'}</span></button>)}</section>;
}

export default function HeroPicker({setId,selected,onChoose,disabled=false}) {
  const set=SETS.find(s=>s.id===setId);
  return <section className="ab-faction-grid ab-hero-grid" aria-label="Choose your hero">{HEROES.filter(h=>set?.factionIds.includes(h.faction)).map(hero=><button key={hero.id} className="ab-faction-choice" disabled={disabled} aria-pressed={selected===hero.id} aria-label={`Choose hero ${hero.name}`} style={{'--faction':FACTIONS[hero.faction].color}} onClick={()=>onChoose(hero.id)}><div className="ab-faction-portrait">{hero.art&&<img src={hero.art} alt=""/>}<span>{FACTIONS[hero.faction].icon}</span></div><div className="ab-faction-copy"><small>{FACTIONS[hero.faction].name} · {hero.role}</small><h3>{hero.name}</h3><strong>{hero.powerName}</strong><p>{hero.text}</p><small>{12+hero.bonusGold} starting Gold · {35+hero.bonusLife} life</small><span className="ab-faction-choose">{selected===hero.id?'Your hero ✓':'Lead this army →'}</span></div></button>)}</section>;
}
