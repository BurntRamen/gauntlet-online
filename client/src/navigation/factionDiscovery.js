export const FEATURED_FACTION_IDS = Object.freeze(["rumin", "sheen", "frumo", "bizi"]);

/**
 * Keep the first choice legible without hiding the published roster. The four
 * Initiative factions are the authored starting cast; test and preview content
 * without those ids still receives a useful four-item starting shelf.
 */
export function featuredFactionEntries(entries = [], limit = 4) {
  const featured = [];
  const others = [];
  for (const entry of entries) {
    const id = Array.isArray(entry) ? entry[0] : entry?.id;
    (FEATURED_FACTION_IDS.includes(id) ? featured : others).push(entry);
  }
  return [...featured, ...others].slice(0, Math.max(0, limit));
}

export function orderFactionEntries(entries = []) {
  const priority = new Map(FEATURED_FACTION_IDS.map((id, index) => [id, index]));
  return [...entries].sort((left, right) => {
    const leftId = Array.isArray(left) ? left[0] : left?.id;
    const rightId = Array.isArray(right) ? right[0] : right?.id;
    const leftPriority = priority.has(leftId) ? priority.get(leftId) : FEATURED_FACTION_IDS.length;
    const rightPriority = priority.has(rightId) ? priority.get(rightId) : FEATURED_FACTION_IDS.length;
    return leftPriority - rightPriority;
  });
}
