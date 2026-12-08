"use strict";

// These access cards complement the authored Set 4 discoveries and the Set 6
// Crossroads discoveries. Every playable faction gets a top-five access point,
// but the target follows its identity rather than using one universal tutor.
const DISCOVERY_RULES = Object.freeze({
  "rumin-queen-of-ledgers": Object.freeze({ targetType: "armament", depth: 5 }),
  "sheen-rootsong-matriarch": Object.freeze({ targetType: "servitor", depth: 5 }),
  "frumo-the-last-gamble": Object.freeze({ targetType: "ambush", depth: 5 }),
  "bizi-living-engine": Object.freeze({ targetType: "servitor", depth: 5 }),
  "mekan-spades-10": Object.freeze({ targetType: "pageant", depth: 5 }),
  "jali-spades-10": Object.freeze({ targetType: "servitor", depth: 5 }),
  "gracus-spades-10": Object.freeze({ targetType: "monument", depth: 5 }),
  "indela-elemental-array": Object.freeze({ targetType: "servitor", depth: 5 }),
  "ingles-spades-10": Object.freeze({ targetType: "institution", depth: 5 }),
  "mercaw-spades-10": Object.freeze({ targetType: "servitor", depth: 5 }),
  "mtano-spades-10": Object.freeze({ targetType: "memory", depth: 5 }),
  "russo-spades-10": Object.freeze({ targetType: "servitor", depth: 5 }),
  "voltari-spades-10": Object.freeze({ targetType: "conduit", depth: 5 }),
  "xendra-spades-10": Object.freeze({ targetType: "nightmare", depth: 5 }),
  "morphlings-spades-10": Object.freeze({ targetType: "servitor", depth: 5 })
});

function discoveryRule(cardId) {
  return DISCOVERY_RULES[String(cardId || "")] || null;
}

function typeName(type) {
  return String(type || "").split("-").map((part) => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
}

function discoveryText(rule) {
  if (!rule) return "";
  const name = typeName(rule.targetType);
  const article = /^[aeiou]/i.test(name) ? "an" : "a";
  const depth = rule.depth === 5 ? "five" : String(rule.depth);
  return `When played, Discover ${article} ${name} from the top ${depth}.`;
}

module.exports = { DISCOVERY_RULES, discoveryRule, discoveryText };
