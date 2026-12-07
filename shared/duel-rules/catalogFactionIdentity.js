"use strict";

// Most full-catalog factions use one modest combat identity per suit. Voltari
// and Xen'Dra use the same trigger vocabulary as secondary texture, but their
// cards are authored around Charge and Insanity instead of fifty-two copies of
// a conditional +1.
const TRIGGERS = Object.freeze({
  FIRST_ATTACK: 1,
  LANE_ATTACK: 2,
  HAND_ATTACK: 3,
  DIFFERENT_SUIT_ATTACK: 4,
  SAME_SUIT_ATTACK: 5,
  RISING_ATTACK: 6,
  LATE_ATTACK: 7,
  WOUNDED_ATTACK: 8,
  FIRST_BLOCK: 9,
  LANE_BLOCK: 10,
  BLOCK_HAND_ATTACK: 11,
  LATE_BLOCK: 12,
  BLOCK_HIGHER_ATTACKER: 13,
  MATCHING_SUIT_BLOCK: 14,
  DIFFERENT_SUIT_BLOCK: 15,
  GUEST_ECHO: 16,
  REVENANT_MOMENTUM: 17,
  TOWERING_FOLLOW_UP: 18,
  OPPOSING_OMEN: 19,
  MATCHING_OMEN: 20,
  INSTITUTIONAL_LINE: 21,
  FEDERATED_SIGNAL: 22,
  ANCESTRAL_MEMORY: 23,
  SHARED_RESERVE: 24
});

const CATALOG_FACTION_IDENTITIES = Object.freeze({
  rumin: Object.freeze({
    spades: [TRIGGERS.LATE_ATTACK, "Imperial Tempo", "When this is your third or later attack of the turn, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Civic Reserve", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.SAME_SUIT_ATTACK, "Gilded Standard", "When this attack matches the suit of your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.RISING_ATTACK, "Road of Conquest", "When this attacks after a lower-value card was played, it gets +1 value."]
  }),
  sheen: Object.freeze({
    spades: [TRIGGERS.LANE_BLOCK, "Thorned Canopy", "When this blocks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Living Chorus", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.BLOCK_HIGHER_ATTACKER, "Patient Growth", "When this blocks a higher-value attacker, it gets +1 value."],
    clubs: [TRIGGERS.WOUNDED_ATTACK, "Renewal Surge", "If you have taken damage this turn, this gets +1 value when it attacks."]
  }),
  frumo: Object.freeze({
    spades: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Changing Current", "When this attack differs in suit from your previous attack, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_BLOCK, "Crew's Compact", "When this is your first block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.HAND_ATTACK, "Hidden Cargo", "When this attacks from your hand, it gets +1 value."],
    clubs: [TRIGGERS.LANE_ATTACK, "Blackwake Ambush", "When this attacks from a lane, it gets +1 value."]
  }),
  bizi: Object.freeze({
    spades: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Adaptive Circuit", "When this attack differs in suit from your previous attack, it gets +1 value."],
    hearts: [TRIGGERS.RISING_ATTACK, "Iterative Design", "When this attacks after a lower-value card was played, it gets +1 value."],
    diamonds: [TRIGGERS.LANE_BLOCK, "Load-Bearing Frame", "When this blocks from a lane, it gets +1 value."],
    clubs: [TRIGGERS.LATE_ATTACK, "Accelerated Assembly", "When this is your third or later attack of the turn, it gets +1 value."]
  }),
  mekan: Object.freeze({
    spades: [TRIGGERS.LANE_ATTACK, "Procession", "When this attacks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Festival Chorus", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.SAME_SUIT_ATTACK, "Living Memory", "When this attack matches the suit of your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.LATE_ATTACK, "Drumfire", "When this is your third or later attack of the turn, it gets +1 value."]
  }),
  jali: Object.freeze({
    spades: [TRIGGERS.LANE_ATTACK, "Veil Strike", "When this attacks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_BLOCK, "Oathguard", "When this is your first block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.RISING_ATTACK, "Moonsteel Ascension", "When this attacks after a lower-value card was played, it gets +1 value."],
    clubs: [TRIGGERS.LATE_BLOCK, "Ancestor Formation", "When this is your second or later block of the turn, it gets +1 value."]
  }),
  gracus: Object.freeze({
    spades: [TRIGGERS.RISING_ATTACK, "Measured Advance", "When this attacks after a lower-value card was played, it gets +1 value."],
    hearts: [TRIGGERS.BLOCK_HIGHER_ATTACKER, "Civic Defiance", "When this blocks a higher-value attacker, it gets +1 value."],
    diamonds: [TRIGGERS.FIRST_ATTACK, "Sunstone Initiative", "When this is your first attack of the turn, it gets +1 value."],
    clubs: [TRIGGERS.LANE_BLOCK, "Arena Wall", "When this blocks from a lane, it gets +1 value."]
  }),
  indela: Object.freeze({
    spades: [TRIGGERS.FIRST_BLOCK, "Frost Omen", "When this is your first block of the turn, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_ATTACK, "Ember Omen", "When this is your first attack of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.SAME_SUIT_ATTACK, "Celestial Equation", "When this attack matches the suit of your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.BLOCK_HIGHER_ATTACKER, "Archive's Answer", "When this blocks a higher-value attacker, it gets +1 value."]
  }),
  voltari: Object.freeze({
    spades: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Null Revision", "When this attack differs in suit from your previous attack, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_BLOCK, "Sovereign Protocol", "When this is your first block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.LANE_ATTACK, "Golden Integration", "When this attacks from a lane, it gets +1 value."],
    clubs: [TRIGGERS.LATE_ATTACK, "Conduit Sequence", "When this is your third or later attack of the turn, it gets +1 value."]
  }),
  xendra: Object.freeze({
    spades: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Aspect Shift", "When this attack differs in suit from your previous attack, it gets +1 value."],
    hearts: [TRIGGERS.MATCHING_SUIT_BLOCK, "Dream Mirror", "When this matches the attacking card's suit, it gets +1 block value."],
    diamonds: [TRIGGERS.SAME_SUIT_ATTACK, "Prismatic Echo", "When this attack matches the suit of your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.BLOCK_HAND_ATTACK, "Resonant Distortion", "When this blocks an attack played from hand, it gets +1 value."]
  }),
  morphlings: Object.freeze({
    spades: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Adaptive Edge", "When this attack differs in suit from your previous attack, it gets +1 value."],
    hearts: [TRIGGERS.BLOCK_HIGHER_ATTACKER, "Sheltering Shape", "When this blocks a higher-value attacker, it gets +1 value."],
    diamonds: [TRIGGERS.RISING_ATTACK, "Remembered Form", "When this attacks after a lower-value card was played, it gets +1 value."],
    clubs: [TRIGGERS.LATE_BLOCK, "Becoming Together", "When this is your second or later block of the turn, it gets +1 value."]
  }),
  ingles: Object.freeze({
    spades: [TRIGGERS.FIRST_BLOCK, "Crownless Watch", "When this is your first block of the turn, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Common Cause", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.FIRST_ATTACK, "Harbor Initiative", "When this is your first attack of the turn, it gets +1 value."],
    clubs: [TRIGGERS.RISING_ATTACK, "Charter Precedent", "When this attacks after a lower-value card was played, it gets +1 value."]
  }),
  mercaw: Object.freeze({
    spades: [TRIGGERS.HAND_ATTACK, "Stormwing Dive", "When this attacks from your hand, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_BLOCK, "Accord Guard", "When this is your first block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.FIRST_ATTACK, "Starbright Signal", "When this is your first attack of the turn, it gets +1 value."],
    clubs: [TRIGGERS.LANE_ATTACK, "Aerie Launch", "When this attacks from a lane, it gets +1 value."]
  }),
  mtano: Object.freeze({
    spades: [TRIGGERS.RISING_ATTACK, "Stone Remembers", "When this attacks after a lower-value card was played, it gets +1 value."],
    hearts: [TRIGGERS.LANE_BLOCK, "Living Covenant", "When this blocks from a lane, it gets +1 value."],
    diamonds: [TRIGGERS.SAME_SUIT_ATTACK, "Rain Cycle", "When this attack matches the suit of your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.LATE_BLOCK, "Ancestor Chorus", "When this is your second or later block of the turn, it gets +1 value."]
  }),
  russo: Object.freeze({
    spades: [TRIGGERS.LANE_BLOCK, "Winter Redoubt", "When this blocks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_BLOCK, "Hearth Guard", "When this is your first block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.LANE_ATTACK, "Iron Advance", "When this attacks from a lane, it gets +1 value."],
    clubs: [TRIGGERS.WOUNDED_ATTACK, "Forest Countermarch", "If you have taken damage this turn, this gets +1 value when it attacks."]
  }),
  zynarth: Object.freeze({
    spades: [TRIGGERS.HAND_ATTACK, "Hunting Adaptation", "When this attacks from your hand, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Brood Shelter", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.RISING_ATTACK, "Evolving Carapace", "When this attacks after a lower-value card was played, it gets +1 value."],
    clubs: [TRIGGERS.WOUNDED_ATTACK, "Returned Biomass", "If you have taken damage this turn, this gets +1 value when it attacks."]
  }),
  "astral-vanguard": Object.freeze({
    spades: [TRIGGERS.LANE_ATTACK, "Breach Doctrine", "When this attacks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_BLOCK, "Rescue Formation", "When this is your first block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.FIRST_ATTACK, "Orbital Initiative", "When this is your first attack of the turn, it gets +1 value."],
    clubs: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Hybrid Tactics", "When this attack differs in suit from your previous attack, it gets +1 value."]
  }),
  khevar: Object.freeze({
    spades: [TRIGGERS.FIRST_BLOCK, "Guard the Scale", "When this is your first block of the turn, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Merciful Stay", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.SAME_SUIT_ATTACK, "Truth in Accord", "When this attack matches the suit of your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.RISING_ATTACK, "Sentence of the River", "When this attacks after a lower-value card was played, it gets +1 value."]
  }),
  vardun: Object.freeze({
    spades: [TRIGGERS.LANE_ATTACK, "Longship Raid", "When this attacks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_BLOCK, "Shield the Kin", "When this is your first block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.FIRST_ATTACK, "Raven Foretelling", "When this is your first attack of the turn, it gets +1 value."],
    clubs: [TRIGGERS.LATE_ATTACK, "Complete the Saga", "When this is your third or later attack of the turn, it gets +1 value."]
  }),
  qhantari: Object.freeze({
    spades: [TRIGGERS.LANE_BLOCK, "Mountain Relay", "When this blocks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Linked Villages", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.RISING_ATTACK, "High Road", "When this attacks after a lower-value card was played, it gets +1 value."],
    clubs: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Courier Exchange", "When this attack differs in suit from your previous attack, it gets +1 value."]
  }),
  sahravi: Object.freeze({
    spades: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Caravan Bargain", "When this attack differs in suit from your previous attack, it gets +1 value."],
    hearts: [TRIGGERS.FIRST_BLOCK, "House Guarantee", "When this is your first block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.SAME_SUIT_ATTACK, "Commission", "When this attack matches the suit of your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.RISING_ATTACK, "Scholars' Account", "When this attacks after a lower-value card was played, it gets +1 value."]
  }),
  intari: Object.freeze({
    spades: [TRIGGERS.LANE_BLOCK, "Terrace Formation", "When this blocks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Mita Rotation", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.SAME_SUIT_ATTACK, "Quipu Coordination", "When this attack matches the suit of your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.LATE_ATTACK, "Solar Ascendance", "When this is your third or later attack of the turn, it gets +1 value."]
  }),
  thalassari: Object.freeze({
    spades: [TRIGGERS.LANE_BLOCK, "Harbor Defense", "When this blocks from a lane, it gets +1 value."],
    hearts: [TRIGGERS.LATE_BLOCK, "Binding Contract", "When this is your second or later block of the turn, it gets +1 value."],
    diamonds: [TRIGGERS.DIFFERENT_SUIT_ATTACK, "Trade Route", "When this attack differs in suit from your previous attack, it gets +1 value."],
    clubs: [TRIGGERS.RISING_ATTACK, "Commercial Supremacy", "When this attacks after a lower-value card was played, it gets +1 value."]
  })
});

const ALIEN_SUPPORT_VALUES = Object.freeze(new Set([10, 12, 14]));
const ALIEN_RESOURCE_CAPS = Object.freeze({ voltari: 6, xendra: 6, morphlings: 6 });

function alienCardType(factionId, value) {
  if (factionId === "voltari" && ALIEN_SUPPORT_VALUES.has(Number(value))) return "conduit";
  if (factionId === "xendra" && ALIEN_SUPPORT_VALUES.has(Number(value))) return "nightmare";
  if (factionId === "morphlings" && ALIEN_SUPPORT_VALUES.has(Number(value))) return "biomorph";
  return "servitor";
}

function alienEffectNumbers(factionId, suit, value) {
  const numericValue = Number(value);
  const support = ALIEN_SUPPORT_VALUES.has(numericValue);
  const highCombat = numericValue === 11 || numericValue === 13;
  const lowCombat = numericValue <= 5;
  const effect = { gain: 0, spend: 0, bonus: 0, prevent: 0, draw: 0, heal: 0, onPlayGain: 0 };

  if (factionId === "voltari") {
    if (support) {
      effect.onPlayGain = numericValue === 10 ? 2 : numericValue === 12 ? 1 : 2;
      effect.spend = numericValue === 10 ? 0 : numericValue === 12 ? 1 : 2;
      effect.draw = numericValue >= 12 ? 1 : 0;
      effect.bonus = numericValue === 14 ? 2 : numericValue === 12 ? 1 : 0;
    } else if (lowCombat) {
      effect.gain = 1;
    } else if (highCombat) {
      effect.gain = 1;
      effect.bonus = 1;
    } else {
      effect.spend = 1;
      effect.bonus = 2;
    }
  } else if (factionId === "xendra") {
    if (support) {
      effect.onPlayGain = numericValue === 10 ? 1 : numericValue === 12 ? 2 : 3;
      effect.spend = numericValue === 10 ? 0 : numericValue === 12 ? 2 : 3;
    } else if (lowCombat) {
      effect.gain = 1;
    } else if (highCombat) {
      effect.gain = 1;
    } else {
      effect.spend = 2;
    }

    const magnitude = support ? (numericValue === 14 ? 2 : 1) : (highCombat ? 1 : lowCombat ? 0 : 2);
    if (suit === "spades") effect.bonus = magnitude;
    if (suit === "hearts") effect.prevent = magnitude;
    if (suit === "diamonds") effect.draw = magnitude ? 1 : 0;
    if (suit === "clubs") effect.heal = magnitude;
  } else if (factionId === "morphlings") {
    if (support) {
      effect.onPlayGain = numericValue === 10 ? 2 : 1;
      effect.spend = numericValue === 14 ? 2 : numericValue === 12 ? 1 : 0;
    } else if (lowCombat || highCombat) {
      effect.gain = 1;
    } else {
      effect.spend = 1;
    }
    const magnitude = support ? (numericValue === 14 ? 2 : 1) : (lowCombat ? 0 : 1);
    if (suit === "spades") effect.bonus = magnitude;
    if (suit === "hearts") effect.prevent = magnitude;
    if (suit === "diamonds") effect.draw = magnitude ? 1 : 0;
    if (suit === "clubs") effect.heal = magnitude;
  }
  return effect;
}

function alienRulesText(factionId, suit, value, identity) {
  const type = alienCardType(factionId, value);
  const effect = alienEffectNumbers(factionId, suit, value);
  const combatTriggerText = identity.text.replace(/, it gets \+1 (block )?value\./, ".").replace(/, this gets \+1 value when it attacks\./, ".");
  const supportTriggerText = {
    spades: "Once each turn, when your attack differs in suit from your previous attack.",
    hearts: "Once each turn, when you declare your first block.",
    diamonds: "Once each turn, when one of your lane cards attacks.",
    clubs: "Once each turn, when you declare your third or later attack."
  }[suit];
  const triggerText = type === "servitor" ? combatTriggerText : supportTriggerText;
  const pieces = [];
  const resource = factionId === "voltari" ? "Charge" : factionId === "xendra" ? "Insanity" : "Continuity";
  const permanentName = type === "conduit" ? "Conduit" : type === "nightmare" ? "Nightmare" : "Biomorph";
  if (type !== "servitor") pieces.push(`${permanentName} — Permanent.`);
  if (effect.onPlayGain) pieces.push(`When played, gain ${effect.onPlayGain} ${resource}.`);
  pieces.push(triggerText);
  if (effect.gain) pieces.push(`Gain ${effect.gain} ${resource}.`);
  if (effect.spend) pieces.push(`If you have at least ${effect.spend}, spend ${effect.spend} ${resource}.`);
  if (effect.bonus) pieces.push(type === "servitor"
    ? `It gets +${effect.bonus} value.`
    : `The triggering card gets +${effect.bonus} value.`);
  if (effect.prevent) pieces.push(`Prevent ${effect.prevent} damage from that combat.`);
  if (effect.draw) pieces.push(`Draw 1 extra card at turn end.`);
  if (effect.heal) pieces.push(`Gain ${effect.heal} life.`);
  if (factionId === "xendra") pieces.push("At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity.");
  else if (factionId === "voltari") pieces.push("Charge persists between turns, to a maximum of 6.");
  else pieces.push("Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity.");
  return `${identity.name} — ${pieces.join(" ")}`;
}

function alienCatalogProfile(factionId, suit, value) {
  if (!Object.hasOwn(ALIEN_RESOURCE_CAPS, factionId)) return null;
  const identity = catalogIdentity(factionId, suit);
  return {
    type: alienCardType(factionId, value),
    trigger: identity.trigger,
    ...alienEffectNumbers(factionId, suit, value),
    text: alienRulesText(factionId, suit, value, identity)
  };
}

function catalogIdentity(factionId, suit) {
  const rule = CATALOG_FACTION_IDENTITIES[factionId]?.[suit];
  return rule ? { trigger: rule[0], name: rule[1], text: rule[2] } : null;
}

const LEGACIES_BANDS = Object.freeze([
  Object.freeze({ maximum: 4, bonus: 1 }),
  Object.freeze({ maximum: 7, bonus: 1 }),
  Object.freeze({ maximum: 10, bonus: 1 }),
  Object.freeze({ maximum: 14, bonus: 2 })
]);

// Set 2 keeps suits as a tendency, not a repeated rules template. Each rank
// band changes the decision the card asks while reinforcing its faction's
// central resource: Guests, Revenants, escalation, or omens.
const LEGACIES_CARD_PATTERNS = Object.freeze({
  mekan: Object.freeze({
    names: Object.freeze(["Invitation", "Procession", "Remembrance", "Grand Encore"]),
    spades: Object.freeze([TRIGGERS.LANE_ATTACK, TRIGGERS.GUEST_ECHO, TRIGGERS.LATE_ATTACK, TRIGGERS.GUEST_ECHO]),
    hearts: Object.freeze([TRIGGERS.FIRST_BLOCK, TRIGGERS.LATE_BLOCK, TRIGGERS.GUEST_ECHO, TRIGGERS.BLOCK_HIGHER_ATTACKER]),
    diamonds: Object.freeze([TRIGGERS.SAME_SUIT_ATTACK, TRIGGERS.GUEST_ECHO, TRIGGERS.RISING_ATTACK, TRIGGERS.GUEST_ECHO]),
    clubs: Object.freeze([TRIGGERS.FIRST_ATTACK, TRIGGERS.LATE_ATTACK, TRIGGERS.DIFFERENT_SUIT_ATTACK, TRIGGERS.GUEST_ECHO])
  }),
  jali: Object.freeze({
    names: Object.freeze(["Formation", "The Bested Return", "Counterstroke", "Ancestor Ascendant"]),
    spades: Object.freeze([TRIGGERS.LANE_ATTACK, TRIGGERS.REVENANT_MOMENTUM, TRIGGERS.WOUNDED_ATTACK, TRIGGERS.REVENANT_MOMENTUM]),
    hearts: Object.freeze([TRIGGERS.FIRST_BLOCK, TRIGGERS.REVENANT_MOMENTUM, TRIGGERS.BLOCK_HIGHER_ATTACKER, TRIGGERS.REVENANT_MOMENTUM]),
    diamonds: Object.freeze([TRIGGERS.RISING_ATTACK, TRIGGERS.REVENANT_MOMENTUM, TRIGGERS.SAME_SUIT_ATTACK, TRIGGERS.REVENANT_MOMENTUM]),
    clubs: Object.freeze([TRIGGERS.LANE_BLOCK, TRIGGERS.LATE_BLOCK, TRIGGERS.REVENANT_MOMENTUM, TRIGGERS.DIFFERENT_SUIT_BLOCK])
  }),
  gracus: Object.freeze({
    names: Object.freeze(["Opening Challenge", "Arena Answer", "Escalation", "Colossal Finish"]),
    spades: Object.freeze([TRIGGERS.RISING_ATTACK, TRIGGERS.FIRST_ATTACK, TRIGGERS.TOWERING_FOLLOW_UP, TRIGGERS.TOWERING_FOLLOW_UP]),
    hearts: Object.freeze([TRIGGERS.BLOCK_HIGHER_ATTACKER, TRIGGERS.LATE_BLOCK, TRIGGERS.LANE_BLOCK, TRIGGERS.BLOCK_HIGHER_ATTACKER]),
    diamonds: Object.freeze([TRIGGERS.FIRST_ATTACK, TRIGGERS.RISING_ATTACK, TRIGGERS.TOWERING_FOLLOW_UP, TRIGGERS.TOWERING_FOLLOW_UP]),
    clubs: Object.freeze([TRIGGERS.LANE_BLOCK, TRIGGERS.BLOCK_HIGHER_ATTACKER, TRIGGERS.LATE_BLOCK, TRIGGERS.LANE_ATTACK])
  }),
  indela: Object.freeze({
    names: Object.freeze(["Apprentice Reading", "Omen Craft", "Spellweaving", "Master's Equation"]),
    spades: Object.freeze([TRIGGERS.FIRST_BLOCK, TRIGGERS.MATCHING_OMEN, TRIGGERS.OPPOSING_OMEN, TRIGGERS.BLOCK_HIGHER_ATTACKER]),
    hearts: Object.freeze([TRIGGERS.FIRST_ATTACK, TRIGGERS.MATCHING_OMEN, TRIGGERS.OPPOSING_OMEN, TRIGGERS.LATE_ATTACK]),
    diamonds: Object.freeze([TRIGGERS.SAME_SUIT_ATTACK, TRIGGERS.OPPOSING_OMEN, TRIGGERS.RISING_ATTACK, TRIGGERS.MATCHING_OMEN]),
    clubs: Object.freeze([TRIGGERS.BLOCK_HIGHER_ATTACKER, TRIGGERS.MATCHING_OMEN, TRIGGERS.OPPOSING_OMEN, TRIGGERS.DIFFERENT_SUIT_BLOCK])
  })
});

const LEGACIES_TRIGGER_TEXT = Object.freeze({
  [TRIGGERS.FIRST_ATTACK]: "On your first attack each turn",
  [TRIGGERS.LANE_ATTACK]: "When this attacks from a lane",
  [TRIGGERS.HAND_ATTACK]: "When this attacks from your hand",
  [TRIGGERS.DIFFERENT_SUIT_ATTACK]: "When this attack differs in suit from your previous attack",
  [TRIGGERS.SAME_SUIT_ATTACK]: "When this attack matches the suit of your previous attack",
  [TRIGGERS.RISING_ATTACK]: "When this attacks after a lower-value card was played",
  [TRIGGERS.LATE_ATTACK]: "When this is your third or later attack of the turn",
  [TRIGGERS.WOUNDED_ATTACK]: "If you have taken damage this turn, when this attacks",
  [TRIGGERS.FIRST_BLOCK]: "On your first block each turn",
  [TRIGGERS.LANE_BLOCK]: "When this blocks from a lane",
  [TRIGGERS.BLOCK_HAND_ATTACK]: "When this blocks an attack played from hand",
  [TRIGGERS.LATE_BLOCK]: "When this is your second or later block of the turn",
  [TRIGGERS.BLOCK_HIGHER_ATTACKER]: "When this blocks a higher-value attacker",
  [TRIGGERS.MATCHING_SUIT_BLOCK]: "When this matches the attacking card's suit",
  [TRIGGERS.DIFFERENT_SUIT_BLOCK]: "When this blocks an attacker of a different suit",
  [TRIGGERS.GUEST_ECHO]: "When this attacks or blocks while it shares a suit or value with one of your Guests",
  [TRIGGERS.REVENANT_MOMENTUM]: "When this attacks or blocks while you have a Revenant or created one this turn",
  [TRIGGERS.TOWERING_FOLLOW_UP]: "When this attacks after a card at least 8 value lower",
  [TRIGGERS.OPPOSING_OMEN]: "When this attacks or blocks with parity opposite your omen",
  [TRIGGERS.MATCHING_OMEN]: "When this attacks or blocks with parity matching your omen",
  [TRIGGERS.INSTITUTIONAL_LINE]: "When this attacks or blocks while you occupy at least two lanes",
  [TRIGGERS.FEDERATED_SIGNAL]: "When this attacks or blocks while your lanes include both its suit and a different suit",
  [TRIGGERS.ANCESTRAL_MEMORY]: "When this attacks or blocks while your discard contains a card sharing its suit or value",
  [TRIGGERS.SHARED_RESERVE]: "When this attacks or blocks while a card in your hand shares its suit"
});

const SET_TWO_THREE_RANK_PALETTES = Object.freeze({
  mekan: Object.freeze([2, 3, 5, 16, 9, 12, 1, 4, 6, 7, 21, 22, 24]),
  jali: Object.freeze([2, 9, 8, 17, 10, 6, 5, 12, 13, 15, 23, 24, 21]),
  gracus: Object.freeze([6, 1, 2, 13, 12, 10, 4, 18, 5, 9, 7, 21, 22]),
  indela: Object.freeze([9, 1, 5, 6, 20, 19, 13, 15, 7, 2, 10, 22, 24]),
  ingles: Object.freeze([9, 12, 10, 1, 21, 2, 6, 4, 13, 5, 24, 22, 23]),
  mercaw: Object.freeze([3, 4, 9, 15, 22, 1, 6, 2, 13, 5, 21, 24, 23]),
  mtano: Object.freeze([6, 10, 5, 12, 23, 13, 4, 15, 1, 9, 24, 22, 21]),
  russo: Object.freeze([10, 9, 8, 2, 24, 13, 6, 7, 4, 15, 21, 23, 22])
});

const SET_TWO_THREE_ROLE_NAMES = Object.freeze({
  mekan: Object.freeze(["First Invitation", "Open Rehearsal", "Mirrored Step", "Guest Entrance", "Protective Chorus", "Second Procession", "Curtain Rise", "Changing Measure", "Building Ovation", "Grand Parade", "Civic Pageant", "Confluence Dance", "Final Encore"]),
  jali: Object.freeze(["Vanguard Formation", "Shield Kin", "Bested Warrior", "Revenant Return", "Ancestral Guard", "Rising Counterstroke", "Echoed Blow", "Second Rank", "Defiant Ancestor", "Flanking Memory", "Lineage Muster", "Held Name", "Ancestor Ascendant"]),
  gracus: Object.freeze(["Opening Challenge", "First Roar", "Arena Charge", "Underdog's Answer", "Second Bell", "Pit Guard", "Changing Opponent", "Towering Follow-Up", "Matched Contest", "Opening Guard", "Late Escalation", "Crowd's Champion", "Colossal Finish"]),
  indela: Object.freeze(["Frost Reading", "Ember Opening", "Paired Rune", "Rising Formula", "Concordant Omen", "Contrary Omen", "Glacial Reversal", "Prismatic Ward", "Late Conjunction", "Flame Advance", "Circle Defense", "Dualflame Equation", "Master's Reserve"]),
  ingles: Object.freeze(["Local Office", "Second Chamber", "District Guard", "Opening Motion", "Public Compact", "Civic Advance", "Growing Mandate", "Opposition Bench", "Emergency Session", "Party Line", "Shared Caucus", "Federal Signal", "Constitutional Legacy"]),
  mercaw: Object.freeze(["Independent Wing", "Changing Standard", "Border Guard", "Provincial Answer", "Relay Accord", "First Assembly", "Rising Delegation", "Regional Advance", "Minority Shield", "Matched Delegates", "Federal Formation", "Shared Reserve", "Many-Star Convergence"]),
  mtano: Object.freeze(["Spoken Name", "Living Witness", "Echoed Step", "Second Testimony", "Ancestral Memory", "Elder's Defense", "Changed Retelling", "Contrary Witness", "First Recitation", "Opening Remembrance", "Held Tradition", "Joined Lineage", "Thousand Ancestors"]),
  russo: Object.freeze(["Winter Line", "First Watch", "Scarred Veteran", "Road Patrol", "Shared Store", "Bear's Reversal", "Thawing Advance", "Late Muster", "Changing Front", "Countermarch", "Village Compact", "Remembered Winter", "Long-Thaw Reserve"])
});

function rankSensitiveProfile(factionId, suit, value) {
  const palette = SET_TWO_THREE_RANK_PALETTES[factionId];
  if (!palette) return null;
  const numericValue = Number(value);
  const valueIndex = Math.max(0, Math.min(12, numericValue - 2));
  const suitOffset = Math.max(0, ["spades", "hearts", "diamonds", "clubs"].indexOf(suit)) * 3;
  const trigger = palette[(valueIndex + suitOffset) % palette.length];
  const bonus = numericValue >= 11 ? 2 : 1;
  const name = SET_TWO_THREE_ROLE_NAMES[factionId][valueIndex];
  const supportType = CATALOG_SIGNATURE_TYPES[factionId];
  const type = supportType && SIGNATURE_SUPPORT_VALUES.has(numericValue) ? supportType : "servitor";
  const condition = LEGACIES_TRIGGER_TEXT[trigger];
  const typeName = type.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
  const text = type === "servitor"
    ? `${name} — ${condition}, this gets +${bonus} value.`
    : `${name} — Permanent ${typeName}. ${condition}, the triggering friendly card gets +${bonus} value.`;
  return { trigger, bonus, name, type, text };
}

function legaciesCatalogProfile(factionId, suit, value) {
  return rankSensitiveProfile(factionId, suit, value);
}

// Set 3 makes each frontier faction solve formation problems differently:
// Ingles establish institutions across lanes, Mercaw preserve diverse local
// signals, M'Tano consult remembered cards, and Russo keep a usable reserve.
const FRONTIERS_CARD_PATTERNS = Object.freeze({
  ingles: Object.freeze({
    names: Object.freeze(["Local Office", "Public Compact", "Living Institution", "Constitutional Legacy"]),
    spades: Object.freeze([TRIGGERS.FIRST_BLOCK, TRIGGERS.INSTITUTIONAL_LINE, TRIGGERS.LANE_BLOCK, TRIGGERS.INSTITUTIONAL_LINE]),
    hearts: Object.freeze([TRIGGERS.LATE_BLOCK, TRIGGERS.INSTITUTIONAL_LINE, TRIGGERS.BLOCK_HIGHER_ATTACKER, TRIGGERS.INSTITUTIONAL_LINE]),
    diamonds: Object.freeze([TRIGGERS.FIRST_ATTACK, TRIGGERS.LANE_ATTACK, TRIGGERS.INSTITUTIONAL_LINE, TRIGGERS.INSTITUTIONAL_LINE]),
    clubs: Object.freeze([TRIGGERS.RISING_ATTACK, TRIGGERS.INSTITUTIONAL_LINE, TRIGGERS.DIFFERENT_SUIT_ATTACK, TRIGGERS.LATE_ATTACK])
  }),
  mercaw: Object.freeze({
    names: Object.freeze(["Independent Wing", "Relay Accord", "Federal Formation", "Many-Star Convergence"]),
    spades: Object.freeze([TRIGGERS.HAND_ATTACK, TRIGGERS.DIFFERENT_SUIT_ATTACK, TRIGGERS.FEDERATED_SIGNAL, TRIGGERS.FEDERATED_SIGNAL]),
    hearts: Object.freeze([TRIGGERS.FIRST_BLOCK, TRIGGERS.DIFFERENT_SUIT_BLOCK, TRIGGERS.FEDERATED_SIGNAL, TRIGGERS.BLOCK_HIGHER_ATTACKER]),
    diamonds: Object.freeze([TRIGGERS.FIRST_ATTACK, TRIGGERS.FEDERATED_SIGNAL, TRIGGERS.RISING_ATTACK, TRIGGERS.FEDERATED_SIGNAL]),
    clubs: Object.freeze([TRIGGERS.LANE_ATTACK, TRIGGERS.FEDERATED_SIGNAL, TRIGGERS.LATE_ATTACK, TRIGGERS.FEDERATED_SIGNAL])
  }),
  mtano: Object.freeze({
    names: Object.freeze(["Spoken Name", "Living Witness", "Renewed Covenant", "Thousand Ancestors"]),
    spades: Object.freeze([TRIGGERS.RISING_ATTACK, TRIGGERS.ANCESTRAL_MEMORY, TRIGGERS.SAME_SUIT_ATTACK, TRIGGERS.ANCESTRAL_MEMORY]),
    hearts: Object.freeze([TRIGGERS.LANE_BLOCK, TRIGGERS.ANCESTRAL_MEMORY, TRIGGERS.BLOCK_HIGHER_ATTACKER, TRIGGERS.ANCESTRAL_MEMORY]),
    diamonds: Object.freeze([TRIGGERS.SAME_SUIT_ATTACK, TRIGGERS.ANCESTRAL_MEMORY, TRIGGERS.DIFFERENT_SUIT_ATTACK, TRIGGERS.ANCESTRAL_MEMORY]),
    clubs: Object.freeze([TRIGGERS.LATE_BLOCK, TRIGGERS.DIFFERENT_SUIT_BLOCK, TRIGGERS.ANCESTRAL_MEMORY, TRIGGERS.ANCESTRAL_MEMORY])
  }),
  russo: Object.freeze({
    names: Object.freeze(["Winter Ration", "Shared Store", "Enduring Line", "Long-Thaw Reserve"]),
    spades: Object.freeze([TRIGGERS.LANE_BLOCK, TRIGGERS.SHARED_RESERVE, TRIGGERS.LATE_BLOCK, TRIGGERS.SHARED_RESERVE]),
    hearts: Object.freeze([TRIGGERS.FIRST_BLOCK, TRIGGERS.SHARED_RESERVE, TRIGGERS.BLOCK_HIGHER_ATTACKER, TRIGGERS.SHARED_RESERVE]),
    diamonds: Object.freeze([TRIGGERS.LANE_ATTACK, TRIGGERS.SHARED_RESERVE, TRIGGERS.RISING_ATTACK, TRIGGERS.LATE_ATTACK]),
    clubs: Object.freeze([TRIGGERS.WOUNDED_ATTACK, TRIGGERS.SHARED_RESERVE, TRIGGERS.DIFFERENT_SUIT_ATTACK, TRIGGERS.SHARED_RESERVE])
  })
});

function frontiersCatalogProfile(factionId, suit, value) {
  return rankSensitiveProfile(factionId, suit, value);
}

const SIGNATURE_SUPPORT_VALUES = Object.freeze(new Set([10, 12, 14]));
const CROSSROADS_SIGNATURE_FACTIONS = Object.freeze(new Set(["khevar", "vardun", "qhantari", "sahravi", "intari", "thalassari"]));
// One carefully placed access card per Crossroads faction. These do not tutor
// the entire deck: they inspect only the top five and find the piece that best
// expresses how that faction builds a formation.
const CROSSROADS_DISCOVERY = Object.freeze({
  "khevar:spades:10": "servitor",
  "vardun:diamonds:10": "servitor",
  "qhantari:clubs:10": "relay",
  "sahravi:diamonds:10": "commission",
  "intari:hearts:10": "servitor",
  "thalassari:diamonds:10": "trade-route"
});
const CATALOG_SIGNATURE_TYPES = Object.freeze({
  mekan: "pageant",
  jali: "reliquary",
  gracus: "monument",
  ingles: "institution",
  mercaw: "accord",
  mtano: "memory",
  russo: "storehouse",
  zynarth: "biomorph",
  "astral-vanguard": "operation",
  khevar: "verdict",
  vardun: "oath",
  qhantari: "relay",
  sahravi: "commission",
  intari: "terrace",
  thalassari: "trade-route"
});
const REMAINING_SIGNATURE_TYPES = CATALOG_SIGNATURE_TYPES;

// Thirteen distinct decisions per suit. Each faction draws from a deliberately
// narrow vocabulary so the catalog varies card by card without losing its
// strategic center.
const REMAINING_TRIGGER_PALETTES = Object.freeze({
  zynarth: Object.freeze([3, 8, 6, 2, 7, 13, 5, 10, 4, 12, 17, 18, 23]),
  "astral-vanguard": Object.freeze([2, 9, 1, 4, 10, 6, 15, 7, 13, 3, 21, 22, 24]),
  khevar: Object.freeze([9, 13, 14, 15, 12, 5, 6, 1, 10, 19, 20, 21, 23]),
  vardun: Object.freeze([2, 9, 1, 7, 10, 6, 5, 12, 8, 13, 18, 21, 24]),
  qhantari: Object.freeze([10, 6, 4, 2, 15, 7, 12, 1, 13, 22, 21, 18, 24]),
  sahravi: Object.freeze([4, 9, 5, 6, 15, 1, 12, 13, 2, 20, 19, 22, 24]),
  intari: Object.freeze([10, 12, 5, 2, 9, 6, 7, 13, 1, 21, 22, 23, 24]),
  thalassari: Object.freeze([10, 12, 4, 6, 15, 2, 5, 7, 13, 22, 21, 24, 18])
});

const REMAINING_ROLE_NAMES = Object.freeze({
  zynarth: Object.freeze(["Forager", "Wound-Taster", "Rapid Adaptation", "Hunting Cluster", "Feeding Cycle", "Carapace Trial", "Pheromone Echo", "Brood Shelter", "Mutation Fork", "Nursery Response", "Returned Biomass", "Titan Growth", "Worldseed Memory"]),
  "astral-vanguard": Object.freeze(["Forward Team", "Rescue Screen", "Orbital Opening", "Hybrid Doctrine", "Anchor Guard", "Escalation Drill", "Crossfire Answer", "Combined Arms", "Adaptive Defense", "Drop Assault", "Joint Formation", "Coalition Signal", "Strategic Reserve"]),
  khevar: Object.freeze(["Opening Testimony", "Burden of Proof", "Concordant Evidence", "Contrary Witness", "Merciful Stay", "Corroboration", "Rising Case", "First Verdict", "Guard the Scale", "Counter-Omen", "Balanced Omen", "Public Court", "Ancestral Record"]),
  vardun: Object.freeze(["Longship Launch", "Shield Oath", "Raven's First Cry", "Saga's Climax", "Fjord Guard", "Rising Boast", "Repeated Vow", "Second Shieldwall", "Bloodied Promise", "Giant-Slayer", "Towering Deed", "Clan Muster", "Unspent Oath"]),
  qhantari: Object.freeze(["Mountain Station", "Uphill Dispatch", "Changed Courier", "Road Launch", "Cross-Valley Answer", "Late Relay", "Second Station", "First Arrival", "Bridge Rescue", "Many-Valley Signal", "Linked Storehouses", "Summit Handoff", "Waiting Courier"]),
  sahravi: Object.freeze(["New Bargain", "House Guarantee", "Matching Commission", "Growing Account", "Counter-Signature", "Opening Bid", "Second Witness", "Risk Assessor", "Caravan Dispatch", "Matched Omen", "Contrary Omen", "Market Network", "Held Consideration"]),
  intari: Object.freeze(["Terrace Wall", "Second Shift", "Quipu Accord", "Road Labor", "First Mita", "Rising Course", "Solar Culmination", "Burden Shared", "Dawn Muster", "Many-Terrace Work", "Valley Network", "Remembered Labor", "Stored Harvest"]),
  thalassari: Object.freeze(["Harbor Wall", "Binding Contract", "New Route", "Growing Market", "Counter-Contract", "Fleet Launch", "Repeat Customer", "Consortium Close", "Risk Underwriter", "Port Network", "Many Harbors", "Liquid Reserve", "Leviathan Exchange"])
});

function remainingCatalogProfile(factionId, suit, value) {
  const palette = REMAINING_TRIGGER_PALETTES[factionId];
  if (!palette) return null;
  const numericValue = Number(value);
  const valueIndex = Math.max(0, Math.min(12, numericValue - 2));
  const suitOffset = Math.max(0, ["spades", "hearts", "diamonds", "clubs"].indexOf(suit)) * 3;
  const trigger = palette[(valueIndex + suitOffset) % palette.length];
  const bonus = numericValue >= 11 ? 2 : 1;
  const name = REMAINING_ROLE_NAMES[factionId][valueIndex];
  // Zynarth and the Astral Vanguard already retain authored Biomorphs and
  // Operations. Their completed catalog slots stay combatants; the six
  // Crossroads factions receive the new support families introduced here.
  const type = CROSSROADS_SIGNATURE_FACTIONS.has(factionId) && SIGNATURE_SUPPORT_VALUES.has(numericValue)
    ? REMAINING_SIGNATURE_TYPES[factionId]
    : "servitor";
  const discoverType = CROSSROADS_DISCOVERY[`${factionId}:${suit}:${numericValue}`] || null;
  const signatureBonus = CROSSROADS_SIGNATURE_FACTIONS.has(factionId) && numericValue === 13 ? 1 : 0;
  const condition = LEGACIES_TRIGGER_TEXT[trigger];
  const typeName = type.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
  let text = type === "servitor"
    ? `${name} — ${condition}, this gets +${bonus} value.`
    : `${name} — Permanent ${typeName}. ${condition}, the triggering friendly card gets +${bonus} value.`;
  if (discoverType) {
    const discoveredName = discoverType.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
    const article = /^[aeiou]/i.test(discoveredName) ? "an" : "a";
    text = `${name} — Permanent ${typeName}. When played, Discover ${article} ${discoveredName} from the top five. ${condition}, the triggering friendly card gets +${bonus} value.`;
  }
  if (signatureBonus) {
    const signatureName = REMAINING_SIGNATURE_TYPES[factionId].split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
    const article = /^[aeiou]/i.test(signatureName) ? "an" : "a";
    text += ` If you control ${article} ${signatureName}, it gets +${signatureBonus} additional value when this condition is met.`;
  }
  return { trigger, bonus, name, type, text, discoverType, signatureBonus };
}

function frumoCatalogProfile(suit, value) {
  const numericValue = Number(value);
  const tier = numericValue <= 5 ? 1 : numericValue <= 10 ? 2 : 3;
  const rules = {
    spades: {
      doctrine: 1,
      name: "Changing Current",
      text: tier === 1
        ? "When this attack differs in suit from your previous attack, it gets +1 value."
        : tier === 2
          ? "When this attack differs in suit from your previous attack, it gets +1 value and counts as a maneuver this turn."
          : "When this attack differs in suit from your previous attack, it gets +2 value and counts as a maneuver this turn."
    },
    hearts: {
      doctrine: 2,
      name: "Crew's Compact",
      text: tier === 1
        ? "When this is your first block of the turn, it gets +1 value."
        : tier === 2
          ? "When this is your first block of the turn, it gets +1 value and prevents 1 combat damage."
          : "When this is your first block of the turn, it gets +2 value and prevents 1 combat damage."
    },
    diamonds: {
      doctrine: 3,
      name: "Hidden Cargo",
      text: tier === 1
        ? "When this attacks from your hand, it gets +1 value."
        : tier === 2
          ? "When this attacks from your hand, it gets +1 value and counts as a maneuver this turn."
          : "When this attacks from your hand, it gets +2 value and counts as a maneuver this turn."
    },
    clubs: {
      doctrine: 4,
      name: "Blackwake Ambush",
      text: tier === 1
        ? "When this attacks from a lane, it gets +1 value."
        : "When this attacks from a lane, it gets +1 value, or +2 while you control an empty lane."
    }
  };
  const rule = rules[suit];
  return rule ? { ...rule, tier, text: `${rule.name} — ${rule.text}` } : null;
}

function biziCatalogProfile(suit, value) {
  const numericValue = Number(value);
  const tier = numericValue <= 5 ? 1 : numericValue <= 10 ? 2 : 3;
  const rules = {
    spades: {
      doctrine: 1,
      name: "Adaptive Circuit",
      text: tier === 1
        ? "When this attack differs in suit from your previous attack, it gets +1 value."
        : tier === 2
          ? "When this attack differs in suit from your previous attack, it gets +1 value and you gain 1 acceleration."
          : "When this attack differs in suit from your previous attack, it gets +2 value and you gain 1 acceleration."
    },
    hearts: {
      doctrine: 2,
      name: "Iterative Design",
      text: tier === 1
        ? "When this attacks after a lower-value card was played, it gets +1 value."
        : tier === 2
          ? "When this attacks after a lower-value card was played, it gets +1 value and your next Bizi attack this turn gets +1 value."
          : "When this attacks after a lower-value card was played, it gets +2 value and your next Bizi attack this turn gets +1 value."
    },
    diamonds: {
      doctrine: 3,
      name: "Load-Bearing Frame",
      text: tier === 1
        ? "When this blocks from a lane, it gets +1 value."
        : tier === 2
          ? "When this blocks from a lane, it gets +1 value and prevents 1 combat damage."
          : "When this blocks from a lane, it gets +2 value and prevents 1 combat damage."
    },
    clubs: {
      doctrine: 4,
      name: "Accelerated Assembly",
      text: tier === 1
        ? "When this is your third or later attack of the turn, it gets +1 value."
        : tier === 2
          ? "When this is your third or later attack of the turn, it gets +1 value and you gain 1 acceleration."
          : "When this is your third or later attack of the turn, it gets +2 value and you gain 1 acceleration."
    }
  };
  const rule = rules[suit];
  return rule ? { ...rule, tier, text: `${rule.name} — ${rule.text}` } : null;
}

const CATALOG_TRIGGER_WORDING = Object.freeze({
  [TRIGGERS.FIRST_ATTACK]: "First attack: +1 value.",
  [TRIGGERS.LANE_ATTACK]: "Lane attack: +1 value.",
  [TRIGGERS.HAND_ATTACK]: "Hand attack: +1 value.",
  [TRIGGERS.DIFFERENT_SUIT_ATTACK]: "New-suit attack: +1 value.",
  [TRIGGERS.SAME_SUIT_ATTACK]: "Same-suit attack: +1 value.",
  [TRIGGERS.RISING_ATTACK]: "Attack after a lower value: +1 value.",
  [TRIGGERS.LATE_ATTACK]: "Third+ attack: +1 value.",
  [TRIGGERS.WOUNDED_ATTACK]: "After taking damage this turn: attack +1 value.",
  [TRIGGERS.FIRST_BLOCK]: "First block: +1 value.",
  [TRIGGERS.LANE_BLOCK]: "Lane block: +1 value.",
  [TRIGGERS.BLOCK_HAND_ATTACK]: "Block a hand attack: +1 value.",
  [TRIGGERS.LATE_BLOCK]: "Second+ block: +1 value.",
  [TRIGGERS.BLOCK_HIGHER_ATTACKER]: "Block a higher-value attacker: +1 value.",
  [TRIGGERS.MATCHING_SUIT_BLOCK]: "Same-suit block: +1 value.",
  [TRIGGERS.DIFFERENT_SUIT_BLOCK]: "New-suit block: +1 value."
});

function catalogDisplayText(factionId, suit) {
  const identity = catalogIdentity(factionId, suit);
  return identity ? CATALOG_TRIGGER_WORDING[identity.trigger] : "No additional ability.";
}

module.exports = { TRIGGERS, CATALOG_FACTION_IDENTITIES, CATALOG_TRIGGER_WORDING, ALIEN_RESOURCE_CAPS, REMAINING_SIGNATURE_TYPES, alienCatalogProfile, frumoCatalogProfile, biziCatalogProfile, legaciesCatalogProfile, frontiersCatalogProfile, remainingCatalogProfile, catalogIdentity, catalogDisplayText };
