"use strict";

// Presentation only. Full rules and the duel engine remain authoritative.
const WORDING_VERSION = "card-wording-v6";
const CONVENTIONS = [
  "Every faction card has a fixed printed rank and suit and replaces the standard playing card with that exact rank and suit. Its suit cannot be reassigned during deckbuilding.",
  "Only Servitors and standard playing cards attack or block. Armaments, Weaponry, Spells, Shelters, Ambushes, Contraptions, Biomorphs, Operations, Arcana, Conduits, Nightmares, Pageants, Reliquaries, Monuments, Institutions, Accords, Memories, Storehouses, Verdicts, Oaths, Relays, Commissions, Terraces and Trade Routes enter a lane's support slot and remain there until their text or another rule removes them.",
  "Read each line as trigger or condition: effect. Attack, Block, Pay and Enter refer to this card unless another card is named. Enter means entering one of your lanes.",
  "First, second, third and fourth count your actions each turn. Second+ means second or later. Next effects expire at turn end. Once triggers on the first qualifying event each turn, unless an optional activation is stated.",
  "+N value is an additional bonus for the stated attack, block or payment. A bonus lasting longer says ‘this turn’. ‘Instead’ replaces a bonus; it does not add another one.",
  "May, choose and up to preserve your choices. A keyword never grants an extra action or changes when an ability can be used. Full rules remain available for every card."
];
const KEYWORDS = [
  { word: "Armament", example: "Exhaust: +2 value", meaning: "A face-up permanent in a lane's Support Zone. It benefits only a Servitor attacking or blocking from that lane, then exhausts. It readies when its controller next receives starting priority. An Armament does not defend a lane by itself." },
  { word: "Wilt", example: "Wilt 3", meaning: "This Sheen Shelter enters its lane with that many Wilt counters. At the start of its controller's turn it readies, then loses one Wilt. Discard it when its last Wilt is removed." },
  { word: "Heal", example: "Heal 1", meaning: "Gain the stated amount of life." },
  { word: "Ward", example: "Ward 1", meaning: "Prevent the stated amount of damage from the current attack." },
  { word: "Charge", example: "Charge 1", meaning: "Gain the stated number of acceleration counters. A ‘charge’ is an acceleration counter; this wording does not create a new resource." },
  { word: "Spend", example: "May spend 1: +2 value", meaning: "Remove that many acceleration counters to get the stated effect. ‘May’ keeps the choice optional; ‘up to’ lets you choose the amount." },
  { word: "Overpay", example: "Overpay 2", meaning: "Pay at least the stated amount more than the required cost. ‘Overpaid’ without a number means any positive excess. The card or action named on the card limits which payment qualifies." },
  { word: "Peek", example: "May peek at your top card", meaning: "Privately look at the specified card without moving or revealing it to your opponent." },
  { word: "Discover", example: "Discover a Biomorph from the top five", meaning: "Privately inspect the stated number of cards from the top of your deck, reveal the nearest matching card and put it into your hand. Put the other inspected cards on the bottom in their existing relative order." },
  { word: "Swap", example: "After a swap", meaning: "Exchange a lane card with a card in your hand, or switch two of your lane cards. ‘Hand–lane swap’ specifically requires the hand exchange. An effect that ‘counts as a swap’ triggers Frumo swap checks without exchanging cards." },
  { word: "Clean", example: "Clean block: Heal 1", meaning: "You blocked an attack and took no damage from that attack. It does not mean you took no damage during the entire turn." },
  { word: "Sequence", example: "Ristus sequence: +1 value", meaning: "A consecutive-value play: this card's value is exactly one above or below your last card played. ‘Ristus sequence’ specifically requires the Ristus bonus; it does not grant it again." }
];

const CARD_WORDING = {
  "rumin-gilded-scale-legionary": "Lane Servitor attack: may discard this for +2 value.",
  "rumin-forum-ledger-runner": "First attack: may add +1 to one payment card.",
  "rumin-vault-shield-bearer": "Block, if overpaid: Ward 1.",
  "rumin-coin-scale-spear": "Permanent Armament. Lane Servitor block, exhaust: +2 value.",
  "rumin-senate-vault-guard": "Overpay 2 for this: Heal 1. Once.",
  "rumin-marble-market-tribune": "Permanent Armament. Lane Servitor attack, exhaust: +1 value; third+ attack: +2 instead.",
  "rumin-rumie-vault-shield": "Permanent Armament. Lane Servitor attack or block, exhaust: +2 value.",
  "rumin-imperial-scale-pike": "Permanent Armament. Lane Servitor attack, exhaust: +1 value; matching previous attack suit: +2 instead.",
  "rumin-aurelian-clawblade": "Permanent Armament. Lane Servitor attack, exhaust: +2 value. Overpay 2: Heal 1.",
  "rumin-basilisk-standard": "Fourth attack, if armed: +2 value.",
  "rumin-jewel-bank-contract": "After attacking or blocking: next Rumin attack may add +2 to its lone payment card.",
  "rumin-tax-road-scout": "First attack: costs 1 less.",
  "rumin-marble-phalanx": "Lane block: +2 value.",
  "rumin-counting-house-aegis": "Overpay 2 for a Rumin card: Heal 1. Once.",
  "rumin-triumphal-ram": "Permanent Armament. Lane Servitor attack, exhaust: +2 value; printed value 8+: +3 instead.",
  "rumin-edict-of-the-vault": "Pay for fourth attack: pays +3.",
  "rumin-kaisers-gold-claw": "Permanent Armament. Lane Servitor attack or block, exhaust: +2 value; third+ attack: +3 instead.",
  "rumin-rumie-market-colossus": "Lane attack: an activated Armament there gives +1 additional value.",
  "sheen-rootwatch-initiate": "Second+ block: +1 value.",
  "sheen-quiet-grove-sentinel": "Clean block: Heal 2.",
  "sheen-mossbound-staff": "Pay for block: first Servitor blocker +1 value.",
  "sheen-living-bark-guard": "Lane block with a Shelter there: +2 value.",
  "sheen-beli-vinebinder": "Wilt 3. After your second block: next Servitor attack +2 value.",
  "sheen-harmony-ward": "Wilt 3. Your second+ block: +1 value.",
  "sheen-thornroot-counterstroke": "No damage taken this turn after a block: attack +2 value.",
  "sheen-beli-canopy-shield": "Wilt 3. Same-lane Servitor block: exhaust for +2 value.",
  "sheen-nus-verdant-edict": "Wilt 3. Your third block: +1 value.",
  "sheen-roots-that-remember": "Wilt 3. Heal from blocking: next block +1 value.",
  "sheen-tangs-patient-hand": "Wilt 3. Same-lane Servitor block: exhaust to Heal 2.",
  "sheen-seedwall-acolyte": "Block the first incoming attack: +1 value.",
  "sheen-raincall-mender": "Clean block: Heal 1.",
  "sheen-ringroot-bastion": "Lane block: +2 value.",
  "sheen-sapling-chorus": "Pay for second+ block: blocker +1 value.",
  "sheen-nus-calm-command": "After 3+ blocks: attack +3 value.",
  "sheen-emperors-heartwood": "Wilt 3. Your blocks: +1 value. Third+ block: Heal 1.",
  "sheen-beli-awakened": "Wilt 3. After a clean block: next Servitor attack may get +3 value.",
  "frumo-deckhand-diver": "Reveal on enter: may peek at your top deck card. Then discard this.",
  "frumo-tideglass-cutlass": "Lane attack, if you swapped this turn: +2 value.",
  "frumo-sunken-coin": "Pay, with an empty lane: pays +1.",
  "frumo-coral-hull-guard": "Lane block: +1 value. Counts as a swap this turn.",
  "frumo-riptide-smuggler": "Reveal after your first face-down peek each turn: next attack +1 value. Then discard this.",
  "frumo-lafayettes-chart": "Reveal after a hand–lane swap: next payment card pays +1. Then discard this.",
  "frumo-pressure-lock-pistol": "Sequence attack: +2 value.",
  "frumo-ristus-blackwake": "Lane attack, with an empty lane: +1 value.",
  "frumo-captains-bad-wager": "Lane attack after your even-value play: +3 value this turn.",
  "frumo-poleas-sunken-order": "Reveal to use one extra Polea mode this turn, on your cards only. Then discard this.",
  "frumo-leviathan-salvage": "Reveal when your first play gets a sequence bonus: Heal 1. Then discard this.",
  "frumo-kelpcloak-trickster": "Enter: counts as a swap this turn.",
  "frumo-ballast-hook": "Lane attack, with an empty lane: +1 value.",
  "frumo-tide-debt-ledger": "Reveal after a swap: next payment card pays +1. Then discard this.",
  "frumo-abyssal-switchboard": "Reveal on enter: next attack or block +1 value. Then discard this.",
  "frumo-poleas-moonlit-map": "Ristus sequence: +1 value.",
  "frumo-the-last-gamble": "Reveal when you peek at a face-down card. Choose attack or block: next of that kind +4 value. Then discard this.",
  "frumo-ristus-rises": "Enter: +1 value this turn. Counts as a swap.",
  "bizi-copperline-technician": "Overpay 2 for this: Charge 1.",
  "bizi-voltage-ration": "Pay for Bizi: pays +1. Once.",
  "bizi-dune-circuit-runner": "Attack, new suit: +1 value.",
  "bizi-gearplate-shield": "Block: may spend 1 for +2 value.",
  "bizi-heras-calibration": "Pay for Bizi: pays +2.",
  "bizi-solar-array-adept": "Each charge gained: next Bizi Servitor gets +1 value this turn.",
  "bizi-constanti-conduit": "Your first two new-suit attacks: +1 value.",
  "bizi-sandstorm-processor": "2+ charges: may attack with +2 value.",
  "bizi-focus-overclock": "Spend 1: target card +3 value this turn instead of +1.",
  "bizi-regnum-voltage-bank": "Overpay 2: Heal 1 and Charge 1. Once.",
  "bizi-desert-logic-engine": "Your new-suit attacks: +2 value.",
  "bizi-brass-spark": "Pay for your first Bizi card: pays +1.",
  "bizi-railspike-marshal": "Attack, new suit: +1 value.",
  "bizi-heat-sink-matrix": "Block: may spend 1 for +2 value.",
  "bizi-clockwork-caravan": "Overpay 2 for this: draw 1 extra at turn end. Once.",
  "bizi-voltaric-ultimatum": "May spend 2: attack +5 value.",
  "bizi-focus-prime-signal": "Enter: Charge 2. Next card: may add +1 per charge, up to +4 value.",
  "bizi-constanti-sunforge": "Attack: may spend up to 3. +2 value per charge spent.",
  "zynarth-spore-runner": "First attack, with an Underling: +1 value.",
  "zynarth-nutrient-tender": "Attack, while you control a Biomorph: +1 value.",
  "zynarth-brood-shepherd": "Lane attack: +1 value.",
  "zynarth-carapace-keeper": "Block, while you control an Underling: +1 value.",
  "zynarth-adaptive-stalker": "Attack: +1 per different Underling form, up to +2.",
  "zynarth-hunting-cluster": "Attack: +1 per other Underling, up to +2.",
  "zynarth-biomass-reclaimer": "First defeated Underling: next attack +1 value.",
  "zynarth-hive-warden": "Lane block: +2 value.",
  "zynarth-brood-titan": "Attack, with 2+ Underlings: +2 value.",
  "zynarth-ancient-devourer": "Attack: +1 per Underling, up to +3.",
  "zynarth-spawning-pool": "First hatch: that Underling +1 value this turn.",
  "zynarth-pheromone-route": "When played: Discover a Servitor from the top five. First Underling attack: +1 value.",
  "zynarth-hardened-nursery": "First Underling block: +1 value.",
  "zynarth-metabolic-web": "With 3 Underlings: your attacks +1 value.",
  "zynarth-adaptive-carapace": "After an Underling blocks: Ward 1. Once.",
  "zynarth-carrion-vat": "When played: Discover a Biomorph from the top five. First defeated Underling: Heal 1.",
  "zynarth-ravenous-cycle": "After a sacrifice: next attack +2 value.",
  "zynarth-broodmind-synapse": "Your Underlings attack and block with +1 value.",
  "astral-vanguard-orbital-pathfinder": "First attack, after staging: +1 value.",
  "astral-vanguard-breach-team": "Lane attack: +1 value.",
  "astral-vanguard-shock-trooper": "Deployed from deck this turn: attack +2 value.",
  "astral-vanguard-electronic-warfare-specialist": "Attack, new suit: +1 value.",
  "astral-vanguard-incendiary-trooper": "Attack, against an occupied lane: +1 value.",
  "astral-vanguard-combat-medic": "Clean block: Heal 1.",
  "astral-vanguard-jump-trooper": "Hand attack: +1 value.",
  "astral-vanguard-powered-breacher": "Lane attack with an Operation: +2 value.",
  "astral-vanguard-emp-grenadier": "Block: +1 per Operation, up to +2.",
  "astral-vanguard-aegis-shock-company": "Lane attack after deployment: +3 value.",
  "astral-vanguard-drop-pod-beacon": "First deck deployment: +1 extra value.",
  "astral-vanguard-forward-supply-cache": "When played: Discover a Servitor from the top five. First payment after staging: pays +1.",
  "astral-vanguard-field-triage": "First clean block: Heal 1.",
  "astral-vanguard-suppression-order": "First lane attack: +1 value.",
  "astral-vanguard-breach-charge": "First Servitor lane attack: +2 value.",
  "astral-vanguard-tactical-relay": "When played: Discover an Operation from the top five. First staged card played: +1 value.",
  "astral-vanguard-orbital-interdiction": "Your new-suit attacks: +1 value.",
  "astral-vanguard-fleet-command": "Deck deployments get +2 instead of +1.",
  "indela-student-of-flame": "Odd omen, first attack: +1 value.",
  "indela-frost-apprentice": "Even omen, first block: +1 value.",
  "indela-blazing-initiate": "Odd omen, attack after an odd-value play: +1 value.",
  "indela-glacier-initiate": "Even omen, block a hand attack: +1 value.",
  "indela-flameweaver": "Odd omen, lane attack: +1 value.",
  "indela-blizzard-caller": "Even omen, lane block: +1 value.",
  "indela-mystic-of-embers": "Odd omen, pay for Indela: pays +1.",
  "indela-arctic-channeler": "Even omen, pay for Indela: pays +1.",
  "indela-fire-enchanter": "Odd omen, third+ attack: +1 value.",
  "indela-headmaster": "Attack or block: +1 per Arcana you control, up to +2.",
  "indela-arcane-amplification": "Kashi gives +1 additional value.",
  "indela-elemental-infusion": "Odd omen, first attack: +1. Even omen, first block: +1.",
  "indela-scorched-earth-ritual": "Odd omen: your lane attacks +1 value.",
  "indela-frostbite-gale": "Even omen, first block: Ward 1.",
  "indela-glacial-insight": "Even omen, first clean block: draw 1 extra at turn end.",
  "indela-ring-of-fire": "Odd omen: your third+ attacks +1 value.",
  "indela-frost-nova": "Even omen: your blocks +1 value.",
  "indela-elemental-array": "First attack or block matching your omen parity: +1 value.",
  "neutral-soldier": "First attack: +1 value.",
  "neutral-sergeant": "First block: +1 value.",
  "neutral-lieutenant": "Attack after a lower-value play: +1 value.",
  "neutral-bodyguard": "Lane block: +2 value.",
  "neutral-officer": "Attack: +1 value.",
  "neutral-wrestler": "Block a higher-value attacker: +2 value.",
  "neutral-saboteur": "Attack, while you control a support: +1 value.",
  "neutral-strategist": "First attack: draw 1 extra at turn end.",
  "neutral-security-guard": "First lane block: +2 value.",
  "neutral-field-marshal": "Attack: +1 per other Servitor, up to +2.",
  "neutral-think": "Pay: pays +1.",
  "neutral-hospital": "First clean block: Heal 1.",
  "neutral-library": "First clean block: draw 1 extra at turn end.",
  "neutral-assembly-station": "First Servitor attack: one payment card pays +1.",
  "neutral-smoke-bomb": "First block: reveal for Ward 2. Then discard this.",
  "neutral-longsword": "First lane attack: reveal for +2 value. Then discard this.",
  "neutral-tower-shield": "First block: reveal for Ward 2. Then discard this.",
  "neutral-holy-ground": "Your blocked attacks: Ward 1."
};

for (const id of [
  "rumin-forum-tribune", "rumin-queen-of-ledgers", "rumin-kaiser-of-standards", "rumin-golden-imperator",
  "sheen-canopy-wayfinder", "sheen-rootsong-matriarch", "sheen-elder-first-grove", "sheen-heartwood-avatar",
  "frumo-tideglass-corsair", "frumo-pearl-republic-admiral", "frumo-storm-crowned-navigator", "frumo-leviathans-chosen",
  "bizi-clockwork-envoy", "bizi-foundry-savant", "bizi-prime-artificer", "bizi-living-engine",
  "zynarth-broodmind-herald", "zynarth-gene-mother", "zynarth-apex-reclaimer", "zynarth-worldseed-queen",
  "astral-vanguard-recon-commander", "astral-vanguard-fleet-strategist", "astral-vanguard-vanguard-marshal", "astral-vanguard-convergence-admiral",
  "indela-dualflame-adept", "indela-mistress-of-embers", "indela-glacier-archon", "indela-avatar-of-equilibrium",
  "neutral-freeblade-envoy", "neutral-convergence-oracle", "neutral-gauntlet-regent", "neutral-timetwister-ascendant"
]) CARD_WORDING[id] = "No additional ability.";

const CROSSROADS_WORDING = Object.freeze({
  khevar: Object.freeze({
    spades: "First block: +1 value.",
    hearts: "Second+ block: +1 value.",
    diamonds: "Same-suit attack: +1 value.",
    clubs: "Attack after a lower value: +1 value."
  }),
  vardun: Object.freeze({
    spades: "Lane attack: +1 value.",
    hearts: "First block: +1 value.",
    diamonds: "First attack: +1 value.",
    clubs: "Third+ attack: +1 value."
  }),
  qhantari: Object.freeze({
    spades: "Lane block: +1 value.",
    hearts: "Second+ block: +1 value.",
    diamonds: "Attack after a lower value: +1 value.",
    clubs: "New-suit attack: +1 value."
  }),
  sahravi: Object.freeze({
    spades: "New-suit attack: +1 value.",
    hearts: "First block: +1 value.",
    diamonds: "Same-suit attack: +1 value.",
    clubs: "Attack after a lower value: +1 value."
  }),
  intari: Object.freeze({
    spades: "Lane block: +1 value.",
    hearts: "Second+ block: +1 value.",
    diamonds: "Same-suit attack: +1 value.",
    clubs: "Third+ attack: +1 value."
  }),
  thalassari: Object.freeze({
    spades: "Lane block: +1 value.",
    hearts: "Second+ block: +1 value.",
    diamonds: "New-suit attack: +1 value.",
    clubs: "Attack after a lower value: +1 value."
  })
});

for (const factionId of ["mekan", "jali", "gracus", "voltari", "xendra", "morphlings", "ingles", "mercaw", "mtano", "russo", "khevar", "vardun", "qhantari", "sahravi", "intari", "thalassari"]) {
  for (const suit of ["spades", "hearts", "diamonds", "clubs"]) {
    for (const rank of ["2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king", "ace"]) {
      CARD_WORDING[`${factionId}-${suit}-${rank}`] = CROSSROADS_WORDING[factionId]?.[suit] || "No additional ability.";
    }
  }
}

// ‘New suit’ always compares attacks, never payments or other card plays.
CONVENTIONS.push("New suit means a different suit from your previous attack this turn. Your first attack has no previous suit, so it cannot qualify. ‘Empty lane’ means an empty lane you control.");

function getCardWording(card) {
  return CARD_WORDING[card.gameplayCardId || card.definitionId || card.id] || card.displayText || card.text || card.rulesText || "";
}

module.exports = { WORDING_VERSION, CONVENTIONS, KEYWORDS, CARD_WORDING, getCardWording };
