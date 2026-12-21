// Copy EGGS identities and available artwork; combat values live in the new mode.
const fs = require('node:fs');
const path = require('node:path');
const { listFactions, COLLECTION_CARDS, DRAFT_SETS } = require('../server/gameContent');
const ids = ['rumin', 'sheen', 'bizi', 'frumo', 'gracus', 'mekan', 'zynarth', 'voltari', 'jali', 'indela', 'astral-vanguard'];
const fallback = {jali: ["Sun Guard", "Dawn Keeper", "Solar Champion"],gracus: ['Arena Initiate', 'Scroll Keeper', 'Minotaur'], mekan: ['Festival Guest', 'Ancestor Musician', 'Recursion Keeper'], voltari: ['Charge Drone', 'Golden Conduit', 'Voltari Colossus']};
const exists = p => p && fs.existsSync(path.join(__dirname, '../client/public', p));
const rows = [];
for (const id of ids) {
  const f = listFactions().find(f => f.id === id);
  const regular = COLLECTION_CARDS.filter(c => c.factionId === id && c.type === 'servitor').slice(0, 4);
  (regular.length ? regular : fallback[id].map((name, i) => ({id: `${id}-prototype-${i}`, name}))).forEach((c, i) => {
    const art = `/assets/gauntlet/constructed/${id}/${c.id}.webp`;
    rows.push({id:c.id, name:c.name, faction:id, tier:id === 'voltari' && i === 2 ? 5 : i + 1, role:'Unit', art:exists(art) ? art : exists(f?.commander.image) ? f.commander.image : '', prototype:!regular.length});
  });
  if (f) for (const role of ['commander','general']) rows.push({id:`${id}-${role}`, name:f[role].name, faction:id, tier:role === 'commander' ? 4 : 5, role:role === 'commander' ? 'Commander' : 'General', art:exists(f[role].image) ? f[role].image : ''});
}
fs.mkdirSync(path.join(__dirname, '../shared/autobattler-rules'), {recursive:true});
fs.writeFileSync(path.join(__dirname, '../shared/autobattler-rules/catalog.json'), JSON.stringify(rows,null,2)+'\n');

fs.writeFileSync(path.join(__dirname, '../shared/autobattler-rules/sets.json'), JSON.stringify(DRAFT_SETS.map(({id,number,name,factionIds})=>({id,number,name,factionIds})),null,2)+'\n');
