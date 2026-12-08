"use strict";

const fs = require("node:fs");
const path = require("node:path");

const RULES_VERSION = "gauntlet-rules-v6";
const CONTENT_VERSION = "gauntlet-content-v39";
const NEUTRAL_FACTION_ID = "neutral";
const { CARD_WORDING, getCardWording } = require("./cardWording");
const { alienCatalogProfile, frumoCatalogProfile, biziCatalogProfile, legaciesCatalogProfile, frontiersCatalogProfile, remainingCatalogProfile, REMAINING_SIGNATURE_TYPES, catalogIdentity, catalogDisplayText } = require("../shared/duel-rules/catalogFactionIdentity");
const { discoveryRule, discoveryText } = require("../shared/duel-rules/factionDiscovery");
const { LEGACIES } = require("./legaciesContent");
const {
  ADDITIONAL_CAMPAIGNS,
  ADDITIONAL_CAMPAIGN_NARRATION,
  ADDITIONAL_CAMPAIGN_METADATA,
  ADDITIONAL_CAMPAIGN_CHARACTERS
} = require("./additionalCampaigns");
const {
  FRONTIER_FACTIONS,
  FRONTIER_CAMPAIGNS,
  FRONTIER_CAMPAIGN_NARRATION,
  FRONTIER_CAMPAIGN_METADATA,
  FRONTIER_CAMPAIGN_CHARACTERS
} = require("./frontierCampaigns");
const {
  REATH_CAMPAIGN,
  REATH_CAMPAIGN_METADATA,
  REATH_CAMPAIGN_CHARACTERS,
  TIMETWISTER_TRANSIT_MODEL,
  FACTION_HOMEWORLDS
} = require("./reathCampaign");
const MEKAN_LEGACY = LEGACIES.factions.find((faction) => faction.id === "mekan");
const JALI_LEGACY = LEGACIES.factions.find((faction) => faction.id === "jali");
const GRACUS_LEGACY = LEGACIES.factions.find((faction) => faction.id === "gracus");
const INDELA_LEGACY = LEGACIES.factions.find((faction) => faction.id === "indela");
const FREE_GAMEPLAY_ACQUISITION = "earned-gameplay-pack";
const PAID_COLLECTOR_ACQUISITION = "paid-collector-pack";
const COLLECTOR_VARIANT_SCHEMA_VERSION = 1;

const DRAFT_SETS = Object.freeze([
  Object.freeze({ id: "initiative", number: 1, name: "Initiative", factionIds: Object.freeze(["rumin", "sheen", "frumo", "bizi"]), draftAvailable: true, sealedAvailable: true }),
  Object.freeze({ id: "legacies", number: 2, name: "Legacies", factionIds: Object.freeze(["mekan", "jali", "gracus", "indela"]), draftAvailable: true, sealedAvailable: true }),
  Object.freeze({ id: "frontiers", number: 3, name: "Frontiers", factionIds: Object.freeze(["ingles", "mercaw", "mtano", "russo"]), draftAvailable: true, sealedAvailable: true }),
  Object.freeze({ id: "reath-beyond", number: 4, name: "Reath Beyond", factionIds: Object.freeze(["zynarth", "astral-vanguard"]), draftAvailable: true, sealedAvailable: true }),
  Object.freeze({ id: "convergence", number: 5, name: "Convergence", factionIds: Object.freeze(["voltari", "xendra", "morphlings"]), draftAvailable: true, sealedAvailable: true })
  ,Object.freeze({ id: "crossroads", number: 6, name: "Crossroads", factionIds: Object.freeze(["khevar", "vardun", "qhantari", "sahravi", "intari", "thalassari"]), draftAvailable: true, sealedAvailable: true })
]);

const RUMIN_COLLECTION_CARDS = [
  {
    id: "rumin-gilded-scale-legionary",
    factionId: "rumin",
    name: "Pilum Volley",
    type: "armament",
    rarity: "common",
    value: 3,
    text: "Place this face up in a lane. After you pay for a Servitor attack from that lane, you may discard this to give the attack +2 value."
  },
  {
    id: "rumin-forum-ledger-runner",
    factionId: "rumin",
    name: "Rumin Scout",
    type: "servitor",
    rarity: "common",
    value: 2,
    text: "If this is your first attack this turn, you may treat one payment card as +1 value."
  },
  {
    id: "rumin-vault-shield-bearer",
    factionId: "rumin",
    name: "Rumin Sentry",
    type: "servitor",
    rarity: "common",
    value: 4,
    text: "When blocking, prevent 1 damage if you overpaid for this block."
  },
  {
    id: "rumin-coin-scale-spear",
    factionId: "rumin",
    name: "Legionary Shield",
    type: "armament",
    rarity: "common",
    value: 4,
    text: "Permanent Armament — After you pay for a Servitor to block from this lane, you may exhaust this to give that block +2 value."
  },
  {
    id: "rumin-senate-vault-guard",
    factionId: "rumin",
    name: "Rumin Warrior",
    type: "servitor",
    rarity: "uncommon",
    value: 5,
    text: "The first time each turn you overpay for this by 2 or more, gain 1 life."
  },
  {
    id: "rumin-marble-market-tribune",
    factionId: "rumin",
    name: "Standard of the Ninth",
    type: "armament",
    rarity: "uncommon",
    value: 6,
    text: "Permanent Armament — After you pay for a Servitor attack from this lane, you may exhaust this to give it +1 value, or +2 if it is your third or later attack this turn."
  },
  {
    id: "rumin-rumie-vault-shield",
    factionId: "rumin",
    name: "Legionary Armaments",
    type: "armament",
    rarity: "uncommon",
    value: 6,
    text: "Permanent Armament — After you pay for a Servitor to attack or block from this lane, you may exhaust this to give it +2 value for that combat."
  },
  {
    id: "rumin-imperial-scale-pike",
    factionId: "rumin",
    name: "Processional Pike",
    type: "armament",
    rarity: "uncommon",
    value: 5,
    text: "Permanent Armament — After you pay for a Servitor attack from this lane, you may exhaust this to give it +1 value, or +2 if it shares a suit with your previous attack."
  },
  {
    id: "rumin-aurelian-clawblade",
    factionId: "rumin",
    name: "Officer's Clawblade",
    type: "armament",
    rarity: "rare",
    value: 7,
    text: "Permanent Armament — After you pay for a Servitor attack from this lane, you may exhaust this to give it +2 value. If you overpaid for that attack by 2 or more, gain 1 life."
  },
  {
    id: "rumin-basilisk-standard",
    factionId: "rumin",
    name: "Colosseum Duelist",
    type: "servitor",
    rarity: "rare",
    value: 6,
    text: "Your fourth attack each turn gets +2 additional value if an armament is armed to it."
  },
  {
    id: "rumin-jewel-bank-contract",
    factionId: "rumin",
    name: "Rumin Military Advisor",
    type: "servitor",
    rarity: "rare",
    value: 5,
    text: "After this attacks or blocks, the next Rumin attack this turn may treat its single payment card as +2 value."
  },
  {
    id: "rumin-tax-road-scout",
    factionId: "rumin",
    name: "Rumin Javelineer",
    type: "servitor",
    rarity: "common",
    value: 2,
    text: "If this is your first attack this turn, it costs 1 less to play."
  },
  {
    id: "rumin-marble-phalanx",
    factionId: "rumin",
    name: "Rumin Shieldmaster",
    type: "servitor",
    rarity: "common",
    value: 5,
    text: "When this blocks from a lane, it gets +2 value."
  },
  {
    id: "rumin-counting-house-aegis",
    factionId: "rumin",
    name: "Rumin Business Analyst",
    type: "servitor",
    rarity: "uncommon",
    value: 7,
    text: "The first time each turn you overpay for a Rumin card by 2 or more, gain 1 life."
  },
  {
    id: "rumin-triumphal-ram",
    factionId: "rumin",
    name: "Siege Investment Ram",
    type: "armament",
    rarity: "uncommon",
    value: 8,
    text: "Permanent Armament — After you pay for a Servitor attack from this lane, you may exhaust this to give it +2 value, or +3 if its printed value is 8 or more."
  },
  {
    id: "rumin-edict-of-the-vault",
    factionId: "rumin",
    name: "Rumin Legatus",
    type: "servitor",
    rarity: "rare",
    value: 8,
    text: "When paid for your fourth attack this turn, this pays +3 additional value."
  },
  {
    id: "rumin-kaisers-gold-claw",
    factionId: "rumin",
    name: "Imperial Aquila",
    type: "armament",
    rarity: "mythic",
    value: 9,
    text: "Permanent Armament — After you pay for a Servitor to attack or block from this lane, you may exhaust this to give it +2 value. Give a third-or-later attack +3 instead."
  },
  {
    id: "rumin-rumie-market-colossus",
    factionId: "rumin",
    name: "Rumin Warlord",
    type: "servitor",
    rarity: "mythic",
    value: 10,
    text: "When this attacks from a lane, a ready Armament there gives +1 additional value when activated."
  }
];

const SHEEN_COLLECTION_CARDS = [
  {
    id: "sheen-rootwatch-initiate",
    factionId: "sheen",
    name: "Verdant Guardian",
    type: "servitor",
    rarity: "common",
    value: 3,
    text: "When this is your second or later block this turn, it gets +1 value."
  },
  {
    id: "sheen-quiet-grove-sentinel",
    factionId: "sheen",
    name: "Harmonic Warden",
    type: "servitor",
    rarity: "common",
    value: 4,
    text: "After this blocks and you take no damage from that attack, gain 2 life."
  },
  {
    id: "sheen-mossbound-staff",
    factionId: "sheen",
    name: "Starroot Observer",
    type: "servitor",
    rarity: "common",
    value: 2,
    text: "When paid for a block, the first blocking Servitor gets +1 value."
  },
  {
    id: "sheen-living-bark-guard",
    factionId: "sheen",
    name: "Greenhouse Guardian",
    type: "servitor",
    rarity: "common",
    value: 5,
    text: "When this blocks from a lane containing one of your face-up Shelters, it gets +2 value."
  },
  {
    id: "sheen-beli-vinebinder",
    factionId: "sheen",
    name: "Entwined Thicket",
    type: "shelter",
    rarity: "uncommon",
    value: 5,
    text: "Wilt 3. While this occupies a Support Zone, after your second block each turn, your next Servitor attack that turn gets +2 value."
  },
  {
    id: "sheen-harmony-ward",
    factionId: "sheen",
    name: "Harmony Lab",
    type: "shelter",
    rarity: "uncommon",
    value: 4,
    text: "Wilt 3. While this occupies a Support Zone, your second and later blocks each turn get +1 value."
  },
  {
    id: "sheen-thornroot-counterstroke",
    factionId: "sheen",
    name: "Thorn Weaver",
    type: "servitor",
    rarity: "uncommon",
    value: 6,
    text: "If you have blocked this turn and taken no damage, this gets +2 value while attacking."
  },
  {
    id: "sheen-beli-canopy-shield",
    factionId: "sheen",
    name: "Verdant Canopy",
    type: "shelter",
    rarity: "uncommon",
    value: 6,
    text: "Wilt 3. After you pay for a Servitor to block from this lane, exhaust this to give that block +2 value."
  },
  {
    id: "sheen-nus-verdant-edict",
    factionId: "sheen",
    name: "Verdant Dome",
    type: "shelter",
    rarity: "rare",
    value: 7,
    text: "Wilt 3. While this occupies a Support Zone, your third block each turn gets +1 additional value."
  },
  {
    id: "sheen-roots-that-remember",
    factionId: "sheen",
    name: "Eternal Archive",
    type: "shelter",
    rarity: "rare",
    value: 5,
    text: "Wilt 3. Whenever you gain life from blocking, your next block this turn gets +1 value."
  },
  {
    id: "sheen-tangs-patient-hand",
    factionId: "sheen",
    name: "Meditation Retreat",
    type: "shelter",
    rarity: "rare",
    value: 6,
    text: "Wilt 3. After a Servitor blocks from this lane, exhaust this to gain 2 life."
  },
  {
    id: "sheen-seedwall-acolyte",
    factionId: "sheen",
    name: "Root Guardian",
    type: "servitor",
    rarity: "common",
    value: 2,
    text: "When this blocks the first incoming attack each turn, it gets +1 value."
  },
  {
    id: "sheen-raincall-mender",
    factionId: "sheen",
    name: "Sheen Mender",
    type: "servitor",
    rarity: "common",
    value: 4,
    text: "After this blocks, gain 1 life if you took no damage from that attack."
  },
  {
    id: "sheen-ringroot-bastion",
    factionId: "sheen",
    name: "Oakheart Sentinel",
    type: "servitor",
    rarity: "uncommon",
    value: 7,
    text: "When this blocks from a lane, it gets +2 value."
  },
  {
    id: "sheen-sapling-chorus",
    factionId: "sheen",
    name: "Goldenbloom Sower",
    type: "servitor",
    rarity: "uncommon",
    value: 3,
    text: "When paid for your second or later block each turn, that blocker gets +1 value."
  },
  {
    id: "sheen-nus-calm-command",
    factionId: "sheen",
    name: "Concordant Elder",
    type: "servitor",
    rarity: "rare",
    value: 8,
    text: "If you have blocked three or more times this turn, this attacks with +3 value."
  },
  {
    id: "sheen-emperors-heartwood",
    factionId: "sheen",
    name: "Evergreen Arbor",
    type: "shelter",
    rarity: "mythic",
    value: 9,
    text: "Wilt 3. While this occupies a Support Zone, your blocking cards get +1 value; on your third and later blocks, gain 1 life."
  },
  {
    id: "sheen-beli-awakened",
    factionId: "sheen",
    name: "Vital Grove",
    type: "shelter",
    rarity: "mythic",
    value: 10,
    text: "Wilt 3. After you block without taking damage, your next Servitor attack this turn may get +3 value."
  }
];

const FRUMO_COLLECTION_CARDS = [
  {
    id: "frumo-deckhand-diver",
    factionId: "frumo",
    name: "Deep Dive",
    type: "ambush",
    rarity: "common",
    value: 3,
    text: "When this is placed into a lane, you may look at your top deck card."
  },
  {
    id: "frumo-tideglass-cutlass",
    factionId: "frumo",
    name: "Deckhand Recruit",
    type: "servitor",
    rarity: "common",
    value: 4,
    text: "Reveal by attacking from a lane. If you have swapped a lane card this turn, this gets +2 value."
  },
  {
    id: "frumo-sunken-coin",
    factionId: "frumo",
    name: "Vault Raider",
    type: "servitor",
    rarity: "common",
    value: 2,
    text: "When paid for an attack, block, or ability, this pays +1 value if you control an empty lane."
  },
  {
    id: "frumo-coral-hull-guard",
    factionId: "frumo",
    name: "Wavebreaker Maurauder",
    type: "servitor",
    rarity: "common",
    value: 5,
    text: "When this blocks from a lane, it gets +1 value and counts as a lane swap for your Frumo cards this turn."
  },
  {
    id: "frumo-riptide-smuggler",
    factionId: "frumo",
    name: "Hauntling Lure",
    type: "ambush",
    rarity: "uncommon",
    value: 5,
    text: "The first time you peek at a face-down card each turn, this gets +1 value this turn."
  },
  {
    id: "frumo-lafayettes-chart",
    factionId: "frumo",
    name: "Hit & Run",
    type: "ambush",
    rarity: "uncommon",
    value: 4,
    text: "After you swap a lane card with a hand card, your next payment card pays +1 value."
  },
  {
    id: "frumo-pressure-lock-pistol",
    factionId: "frumo",
    name: "Frumo Sharpshooter",
    type: "servitor",
    rarity: "uncommon",
    value: 6,
    text: "When this attacks after a consecutive-value card was played, it gets +2 value."
  },
  {
    id: "frumo-ristus-blackwake",
    factionId: "frumo",
    name: "Riptide Veteran",
    type: "servitor",
    rarity: "uncommon",
    value: 6,
    text: "When this attacks from a lane while you control an empty lane, it gets +1 value."
  },
  {
    id: "frumo-captains-bad-wager",
    factionId: "frumo",
    name: "Renegade Outlaw",
    type: "servitor",
    rarity: "rare",
    value: 7,
    text: "When this attacks from a lane after you played an even-value card, it gets +3 value this turn."
  },
  {
    id: "frumo-poleas-sunken-order",
    factionId: "frumo",
    name: "Command the Revolution",
    type: "ambush",
    rarity: "rare",
    value: 6,
    text: "Use one Polea mode an additional time this turn, but only on your own cards."
  },
  {
    id: "frumo-leviathan-salvage",
    factionId: "frumo",
    name: "Loot the Hold",
    type: "ambush",
    rarity: "rare",
    value: 5,
    text: "Whenever your first card played each turn gets a consecutive-value bonus, gain 1 life."
  },
  {
    id: "frumo-kelpcloak-trickster",
    factionId: "frumo",
    name: "Silent Corsair",
    type: "servitor",
    rarity: "common",
    value: 2,
    text: "When this enters a lane, it counts as a lane swap for your Frumo cards this turn."
  },
  {
    id: "frumo-ballast-hook",
    factionId: "frumo",
    name: "Ocean Enforcer",
    type: "servitor",
    rarity: "common",
    value: 5,
    text: "When this attacks from a lane while you control an empty lane, it gets +1 value."
  },
  {
    id: "frumo-tide-debt-ledger",
    factionId: "frumo",
    name: "Pirate's Gambit",
    type: "ambush",
    rarity: "uncommon",
    value: 4,
    text: "After you swap a lane card this turn, your next payment card pays +1 value."
  },
  {
    id: "frumo-abyssal-switchboard",
    factionId: "frumo",
    name: "Coordinated Strike",
    type: "ambush",
    rarity: "uncommon",
    value: 7,
    text: "After this enters a lane, your next attack or block gets +1 value."
  },
  {
    id: "frumo-poleas-moonlit-map",
    factionId: "frumo",
    name: "Tide Shaper",
    type: "servitor",
    rarity: "rare",
    value: 8,
    text: "If this receives the Ristus consecutive-value bonus, it gets +1 additional value."
  },
  {
    id: "frumo-the-last-gamble",
    factionId: "frumo",
    name: "Rally the Crew",
    type: "ambush",
    rarity: "mythic",
    value: 9,
    text: "Peek at a face-down card, then choose attack or block. Your next card of that kind gets +4 value."
  },
  {
    id: "frumo-ristus-rises",
    factionId: "frumo",
    name: "Frumo Tidecrasher",
    type: "servitor",
    rarity: "mythic",
    value: 10,
    text: "When this enters a lane, it gets +1 value this turn and counts as a lane swap for your Frumo cards."
  }
];

const BIZI_COLLECTION_CARDS = [
  {
    id: "bizi-copperline-technician",
    factionId: "bizi",
    name: "Bizi Technician",
    type: "servitor",
    rarity: "common",
    value: 3,
    text: "When you overpay for this by 2 or more, gain 1 acceleration counter."
  },
  {
    id: "bizi-voltage-ration",
    factionId: "bizi",
    name: "Ammo Depot",
    type: "contraption",
    rarity: "common",
    value: 2,
    text: "When paid for a Bizi card, this pays +1 additional value once each turn."
  },
  {
    id: "bizi-dune-circuit-runner",
    factionId: "bizi",
    name: "Aerial Drone",
    type: "servitor",
    rarity: "common",
    value: 4,
    text: "If your previous attack had a different suit, this attacks with +1 value."
  },
  {
    id: "bizi-gearplate-shield",
    factionId: "bizi",
    name: "Bizi Guardian",
    type: "servitor",
    rarity: "common",
    value: 5,
    text: "When blocking, you may remove 1 acceleration counter to give this +2 value."
  },
  {
    id: "bizi-heras-calibration",
    factionId: "bizi",
    name: "Signal Relay",
    type: "contraption",
    rarity: "uncommon",
    value: 5,
    text: "When paid for a Bizi card, this pays +2 additional value."
  },
  {
    id: "bizi-solar-array-adept",
    factionId: "bizi",
    name: "Electrostatic Field",
    type: "contraption",
    rarity: "uncommon",
    value: 5,
    text: "Whenever you gain an acceleration counter, this gets +1 value until end of turn."
  },
  {
    id: "bizi-constanti-conduit",
    factionId: "bizi",
    name: "Signal Line",
    type: "contraption",
    rarity: "uncommon",
    value: 6,
    text: "Your first two different-suit attacks after the first get an additional +1 value."
  },
  {
    id: "bizi-sandstorm-processor",
    factionId: "bizi",
    name: "Air Traffic Controller",
    type: "servitor",
    rarity: "uncommon",
    value: 6,
    text: "If you have 2 or more acceleration counters, this may attack with +2 value."
  },
  {
    id: "bizi-focus-overclock",
    factionId: "bizi",
    name: "Chrono-Forge Core",
    type: "contraption",
    rarity: "rare",
    value: 7,
    text: "Remove 1 acceleration counter: give target card +3 value this turn instead of +1."
  },
  {
    id: "bizi-regnum-voltage-bank",
    factionId: "bizi",
    name: "Gold Mine",
    type: "contraption",
    rarity: "rare",
    value: 6,
    text: "The first time each turn you overpay by 2 or more, gain 1 life and 1 acceleration counter."
  },
  {
    id: "bizi-desert-logic-engine",
    factionId: "bizi",
    name: "Battle Alarm",
    type: "contraption",
    rarity: "rare",
    value: 5,
    text: "When you attack with a different suit from your previous attack, that attack gets +2 value."
  },
  {
    id: "bizi-brass-spark",
    factionId: "bizi",
    name: "Bizi Sparksmith",
    type: "servitor",
    rarity: "common",
    value: 2,
    text: "When paid for your first Bizi card each turn, this pays +1 additional value."
  },
  {
    id: "bizi-railspike-marshal",
    factionId: "bizi",
    name: "Velocity Vanguard",
    type: "servitor",
    rarity: "common",
    value: 3,
    text: "If your previous attack had a different suit, this attacks with +1 value."
  },
  {
    id: "bizi-heat-sink-matrix",
    factionId: "bizi",
    name: "Utility Specialist",
    type: "servitor",
    rarity: "uncommon",
    value: 4,
    text: "When blocking, you may remove 1 acceleration counter to give this +2 value."
  },
  {
    id: "bizi-clockwork-caravan",
    factionId: "bizi",
    name: "Clockwork Merchant",
    type: "servitor",
    rarity: "uncommon",
    value: 7,
    text: "The first time each turn you overpay for this by 2 or more, draw 1 extra card at end of turn."
  },
  {
    id: "bizi-voltaric-ultimatum",
    factionId: "bizi",
    name: "Shrapnel Blaster",
    type: "servitor",
    rarity: "rare",
    value: 8,
    text: "Remove 2 acceleration counters: this attacks with +5 value."
  },
  {
    id: "bizi-focus-prime-signal",
    factionId: "bizi",
    name: "Interference Matrix",
    type: "contraption",
    rarity: "mythic",
    value: 9,
    text: "Gain 2 acceleration counters. Your next card this turn gets up to +4 value, one for each acceleration counter you have."
  },
  {
    id: "bizi-constanti-sunforge",
    factionId: "bizi",
    name: "Bizi Architect",
    type: "servitor",
    rarity: "mythic",
    value: 10,
    text: "When this attacks, remove up to 3 acceleration counters. It gets +2 value for each counter removed."
  }
];

const ZYNARTH_COLLECTION_CARDS = [
  { id: "zynarth-spore-runner", factionId: "zynarth", name: "Spore Runner", type: "servitor", rarity: "common", value: 2, text: "On your first attack each turn, this gets +1 value if you control an Underling." },
  { id: "zynarth-nutrient-tender", factionId: "zynarth", name: "Nutrient Tender", type: "servitor", rarity: "common", value: 2, text: "This gets +1 value while attacking if you control a Biomorph." },
  { id: "zynarth-brood-shepherd", factionId: "zynarth", name: "Brood Shepherd", type: "servitor", rarity: "common", value: 3, text: "When this attacks from a lane, it gets +1 value." },
  { id: "zynarth-carapace-keeper", factionId: "zynarth", name: "Carapace Keeper", type: "servitor", rarity: "common", value: 4, text: "When this blocks, it gets +1 value if you control an Underling." },
  { id: "zynarth-adaptive-stalker", factionId: "zynarth", name: "Adaptive Stalker", type: "servitor", rarity: "uncommon", value: 5, text: "When this attacks, it gets +1 value for each different Underling form you control, up to +2." },
  { id: "zynarth-hunting-cluster", factionId: "zynarth", name: "Hunting Cluster", type: "servitor", rarity: "uncommon", value: 5, text: "When this attacks, it gets +1 value for each other Underling you control, up to +2." },
  { id: "zynarth-biomass-reclaimer", factionId: "zynarth", name: "Biomass Reclaimer", type: "servitor", rarity: "uncommon", value: 6, text: "The first time an Underling you control is defeated each turn, your next attack gets +1 value." },
  { id: "zynarth-hive-warden", factionId: "zynarth", name: "Hive Warden", type: "servitor", rarity: "rare", value: 7, text: "When this blocks from a lane, it gets +2 value." },
  { id: "zynarth-brood-titan", factionId: "zynarth", name: "Brood Titan", type: "servitor", rarity: "rare", value: 9, text: "When this attacks, it gets +2 value if you control two or more Underlings." },
  { id: "zynarth-ancient-devourer", factionId: "zynarth", name: "Ancient Devourer", type: "servitor", rarity: "mythic", value: 10, text: "When this attacks, it gets +1 value for each Underling you control, up to +3." },
  { id: "zynarth-spawning-pool", factionId: "zynarth", name: "Spawning Pool", type: "biomorph", rarity: "common", value: 3, text: "While this occupies a support slot, the first Underling you hatch each turn gets +1 value until end of turn." },
  { id: "zynarth-pheromone-route", factionId: "zynarth", name: "Pheromone Route", type: "biomorph", rarity: "common", value: 4, text: "When this enters a support slot, Discover a Servitor from the top five. Your first Underling attack each turn gets +1 value." },
  { id: "zynarth-hardened-nursery", factionId: "zynarth", name: "Hardened Nursery", type: "biomorph", rarity: "uncommon", value: 6, text: "While this occupies a support slot, your first Underling block each turn gets +1 value." },
  { id: "zynarth-metabolic-web", factionId: "zynarth", name: "Metabolic Web", type: "biomorph", rarity: "uncommon", value: 6, text: "While this occupies a support slot, your attacks get +1 value while you control three Underlings." },
  { id: "zynarth-adaptive-carapace", factionId: "zynarth", name: "Adaptive Carapace", type: "biomorph", rarity: "uncommon", value: 7, text: "While this occupies a support slot, once each turn after an Underling blocks, prevent 1 damage." },
  { id: "zynarth-carrion-vat", factionId: "zynarth", name: "Carrion Vat", type: "biomorph", rarity: "rare", value: 8, text: "When this enters a support slot, Discover a Biomorph from the top five. The first time one of your Underlings is defeated each turn, gain 1 life." },
  { id: "zynarth-ravenous-cycle", factionId: "zynarth", name: "Ravenous Cycle", type: "biomorph", rarity: "rare", value: 9, text: "While this occupies a support slot, after you sacrifice an Underling, your next attack this turn gets +2 value." },
  { id: "zynarth-broodmind-synapse", factionId: "zynarth", name: "Broodmind Synapse", type: "biomorph", rarity: "mythic", value: 10, text: "While this occupies a support slot, your Underlings get +1 value while attacking or blocking." }
];

const ASTRAL_VANGUARD_COLLECTION_CARDS = [
  { id: "astral-vanguard-orbital-pathfinder", factionId: "astral-vanguard", name: "Orbital Pathfinder", type: "servitor", rarity: "common", value: 2, text: "On your first attack each turn, this gets +1 value if you staged a card this turn." },
  { id: "astral-vanguard-breach-team", factionId: "astral-vanguard", name: "Breach Team", type: "servitor", rarity: "common", value: 3, text: "When this attacks from a lane, it gets +1 value." },
  { id: "astral-vanguard-shock-trooper", factionId: "astral-vanguard", name: "Shock Trooper", type: "servitor", rarity: "common", value: 3, text: "If this entered a lane directly from your deck this turn, it gets +2 value while attacking." },
  { id: "astral-vanguard-electronic-warfare-specialist", factionId: "astral-vanguard", name: "Electronic Warfare Specialist", type: "servitor", rarity: "common", value: 4, text: "When this attacks after an attack of a different suit, it gets +1 value." },
  { id: "astral-vanguard-incendiary-trooper", factionId: "astral-vanguard", name: "Incendiary Trooper", type: "servitor", rarity: "uncommon", value: 5, text: "When this attacks, it gets +1 value if the opponent controls a lane card." },
  { id: "astral-vanguard-combat-medic", factionId: "astral-vanguard", name: "Combat Medic", type: "servitor", rarity: "uncommon", value: 5, text: "After this blocks and you take no damage, gain 1 life." },
  { id: "astral-vanguard-jump-trooper", factionId: "astral-vanguard", name: "Jump Trooper", type: "servitor", rarity: "uncommon", value: 6, text: "When this attacks from your hand, it gets +1 value." },
  { id: "astral-vanguard-powered-breacher", factionId: "astral-vanguard", name: "Powered Breacher", type: "servitor", rarity: "rare", value: 7, text: "When this attacks from a lane, it gets +2 value if that lane has an Operation." },
  { id: "astral-vanguard-emp-grenadier", factionId: "astral-vanguard", name: "EMP Grenadier", type: "servitor", rarity: "rare", value: 7, text: "When this blocks, it gets +1 value for each Operation you control, up to +2." },
  { id: "astral-vanguard-aegis-shock-company", factionId: "astral-vanguard", name: "Aegis Shock Company", type: "servitor", rarity: "mythic", value: 10, text: "When this attacks from a lane, it gets +3 value if it entered from your deck this turn." },
  { id: "astral-vanguard-drop-pod-beacon", factionId: "astral-vanguard", name: "Drop Pod Beacon", type: "operation", rarity: "common", value: 2, text: "While this occupies a support slot, the first Servitor deployed from your deck each turn gets +1 additional value." },
  { id: "astral-vanguard-forward-supply-cache", factionId: "astral-vanguard", name: "Forward Supply Cache", type: "operation", rarity: "common", value: 4, text: "When this enters a support slot, Discover a Servitor from the top five. Your first payment after staging a card each turn gets +1 value." },
  { id: "astral-vanguard-field-triage", factionId: "astral-vanguard", name: "Field Triage", type: "operation", rarity: "uncommon", value: 6, text: "While this occupies a support slot, the first time you block without taking damage each turn, gain 1 life." },
  { id: "astral-vanguard-suppression-order", factionId: "astral-vanguard", name: "Suppression Order", type: "operation", rarity: "uncommon", value: 6, text: "While this occupies a support slot, your first lane attack each turn gets +1 value." },
  { id: "astral-vanguard-breach-charge", factionId: "astral-vanguard", name: "Breach Charge", type: "operation", rarity: "uncommon", value: 8, text: "While this occupies a support slot, your first Servitor attack from its lane each turn gets +2 value." },
  { id: "astral-vanguard-tactical-relay", factionId: "astral-vanguard", name: "Tactical Relay", type: "operation", rarity: "rare", value: 8, text: "When this enters a support slot, Discover an Operation from the top five. The first staged card you play each turn gets +1 value." },
  { id: "astral-vanguard-orbital-interdiction", factionId: "astral-vanguard", name: "Orbital Interdiction", type: "operation", rarity: "rare", value: 9, text: "While this occupies a support slot, your attacks after a different-suit attack get +1 value." },
  { id: "astral-vanguard-fleet-command", factionId: "astral-vanguard", name: "Fleet Command", type: "operation", rarity: "mythic", value: 10, text: "While this occupies a support slot, Servitors deployed from your deck get +2 value until end of turn instead of +1." }
];

// Indela translates Timetwister's fire/ice spell school into Gauntlet's omen system.
// Fire cards reward odd omens and aggressive sequencing; ice cards reward even omens
// and defensive play. Arcana occupy support slots and never attack or block.
const INDELA_COLLECTION_CARDS = [
  { id: "indela-student-of-flame", factionId: "indela", name: "Student of Flame", type: "servitor", rarity: "common", value: 2, text: "While your omen is odd, this gets +1 value on your first attack each turn." },
  { id: "indela-frost-apprentice", factionId: "indela", name: "Frost Apprentice", type: "servitor", rarity: "common", value: 2, text: "While your omen is even, this gets +1 value on your first block each turn." },
  { id: "indela-blazing-initiate", factionId: "indela", name: "Blazing Initiate", type: "servitor", rarity: "common", value: 3, text: "While your omen is odd, this gets +1 value when it attacks after an odd-value card." },
  { id: "indela-glacier-initiate", factionId: "indela", name: "Glacier Initiate", type: "servitor", rarity: "common", value: 4, text: "While your omen is even, this gets +1 value when it blocks an attack from hand." },
  { id: "indela-flameweaver", factionId: "indela", name: "Flameweaver", type: "servitor", rarity: "uncommon", value: 5, text: "While your omen is odd, this gets +1 value when it attacks from a lane." },
  { id: "indela-blizzard-caller", factionId: "indela", name: "Blizzard Caller", type: "servitor", rarity: "uncommon", value: 5, text: "While your omen is even, this gets +1 value when it blocks from a lane." },
  { id: "indela-mystic-of-embers", factionId: "indela", name: "Mystic of Embers", type: "servitor", rarity: "uncommon", value: 6, text: "While your omen is odd, this pays +1 additional value for an Indela card." },
  { id: "indela-arctic-channeler", factionId: "indela", name: "Arctic Channeler", type: "servitor", rarity: "uncommon", value: 6, text: "While your omen is even, this pays +1 additional value for an Indela card." },
  { id: "indela-fire-enchanter", factionId: "indela", name: "Fire Enchanter", type: "servitor", rarity: "rare", value: 7, text: "While your omen is odd, this gets +1 value on your third or later attack each turn." },
  { id: "indela-headmaster", factionId: "indela", name: "Headmaster of Kashi", type: "servitor", rarity: "mythic", value: 10, text: "When this attacks or blocks, it gets +1 value for each Arcana you control, up to +2." },
  { id: "indela-arcane-amplification", factionId: "indela", name: "Arcane Amplification", type: "arcana", rarity: "common", value: 3, text: "While this occupies a support slot, Kashi gives an additional +1 value to your cards of the parity opposite your omen." },
  { id: "indela-elemental-infusion", factionId: "indela", name: "Elemental Infusion", type: "arcana", rarity: "common", value: 4, text: "While this occupies a support slot, your first attack gets +1 during an odd omen; your first block gets +1 during an even omen." },
  { id: "indela-scorched-earth-ritual", factionId: "indela", name: "Scorched Earth Ritual", type: "arcana", rarity: "uncommon", value: 5, text: "While this occupies a support slot and your omen is odd, your lane attacks get +1 value." },
  { id: "indela-frostbite-gale", factionId: "indela", name: "Frostbite Gale", type: "arcana", rarity: "uncommon", value: 6, text: "While this occupies a support slot and your omen is even, prevent 1 damage after your first block each turn." },
  { id: "indela-glacial-insight", factionId: "indela", name: "Glacial Insight", type: "arcana", rarity: "rare", value: 7, text: "While this occupies a support slot and your omen is even, your first clean block each turn draws 1 extra card at turn end." },
  { id: "indela-ring-of-fire", factionId: "indela", name: "Ring of Fire", type: "arcana", rarity: "rare", value: 8, text: "While this occupies a support slot and your omen is odd, your third and later attacks get +1 value." },
  { id: "indela-frost-nova", factionId: "indela", name: "Frost Nova", type: "arcana", rarity: "rare", value: 9, text: "While this occupies a support slot and your omen is even, your blocking cards get +1 value." },
  { id: "indela-elemental-array", factionId: "indela", name: "Elemental Array", type: "arcana", rarity: "mythic", value: 10, text: "While this occupies a support slot, your first attack or block each turn matching your omen's parity gets +1 value." }
];

// Reath cards adapt the neutral Timetwister catalog to Gauntlet's fixed-slot deck.
// They may accompany any one faction and cover the full range of support types.
const NEUTRAL_COLLECTION_CARDS = [
  { id: "neutral-soldier", factionId: NEUTRAL_FACTION_ID, name: "Soldier", type: "servitor", rarity: "common", value: 2, text: "On your first attack each turn, this gets +1 value." },
  { id: "neutral-sergeant", factionId: NEUTRAL_FACTION_ID, name: "Sergeant", type: "servitor", rarity: "common", value: 2, text: "On your first block each turn, this gets +1 value." },
  { id: "neutral-lieutenant", factionId: NEUTRAL_FACTION_ID, name: "Lieutenant", type: "servitor", rarity: "common", value: 3, text: "If the last card you played had lower value, this gets +1 value when it attacks." },
  { id: "neutral-bodyguard", factionId: NEUTRAL_FACTION_ID, name: "Bodyguard", type: "servitor", rarity: "common", value: 4, text: "When this blocks from a lane, it gets +2 value." },
  { id: "neutral-officer", factionId: NEUTRAL_FACTION_ID, name: "Officer", type: "servitor", rarity: "uncommon", value: 4, text: "When this attacks, it gets +1 value." },
  { id: "neutral-wrestler", factionId: NEUTRAL_FACTION_ID, name: "Wrestler", type: "servitor", rarity: "uncommon", value: 5, text: "When this blocks a higher-value attacker, it gets +2 value." },
  { id: "neutral-saboteur", factionId: NEUTRAL_FACTION_ID, name: "Saboteur", type: "servitor", rarity: "uncommon", value: 5, text: "If you control a support card, this gets +1 value when it attacks." },
  { id: "neutral-strategist", factionId: NEUTRAL_FACTION_ID, name: "Strategist", type: "servitor", rarity: "rare", value: 6, text: "The first time this attacks each turn, draw 1 extra card at turn end." },
  { id: "neutral-security-guard", factionId: NEUTRAL_FACTION_ID, name: "Security Guard", type: "servitor", rarity: "rare", value: 7, text: "On your first lane block each turn, this gets +2 value." },
  { id: "neutral-field-marshal", factionId: NEUTRAL_FACTION_ID, name: "Field Marshal", type: "servitor", rarity: "mythic", value: 8, text: "When this attacks, it gets +1 value for each other Servitor you control, up to +2." },
  { id: "neutral-think", factionId: NEUTRAL_FACTION_ID, name: "Think", type: "spell", rarity: "common", value: 3, text: "When you use this as a payment card, it pays +1 additional value." },
  { id: "neutral-hospital", factionId: NEUTRAL_FACTION_ID, name: "Hospital", type: "shelter", rarity: "common", value: 6, text: "After your first clean block each turn, gain 1 life." },
  { id: "neutral-library", factionId: NEUTRAL_FACTION_ID, name: "Library", type: "shelter", rarity: "uncommon", value: 6, text: "After your first clean block each turn, draw 1 extra card at turn end." },
  { id: "neutral-assembly-station", factionId: NEUTRAL_FACTION_ID, name: "Assembly Station", type: "contraption", rarity: "uncommon", value: 7, text: "Your first Servitor attack each turn may treat one payment card as +1 value." },
  { id: "neutral-smoke-bomb", factionId: NEUTRAL_FACTION_ID, name: "Smoke Bomb", type: "ambush", rarity: "uncommon", value: 7, text: "Reveal on your first block to prevent 2 damage from that attack. Then discard this." },
  { id: "neutral-longsword", factionId: NEUTRAL_FACTION_ID, name: "Longsword", type: "weaponry", rarity: "rare", value: 8, text: "Reveal on your first lane attack to give it +2 value. Then discard this." },
  { id: "neutral-tower-shield", factionId: NEUTRAL_FACTION_ID, name: "Tower Shield", type: "weaponry", rarity: "rare", value: 9, text: "Reveal on your first block to prevent 2 damage from that attack. Then discard this." },
  { id: "neutral-holy-ground", factionId: NEUTRAL_FACTION_ID, name: "Holy Ground", type: "shelter", rarity: "mythic", value: 10, text: "While this occupies a support slot, prevent 1 damage from each blocked attack." }
];

// Factions introduced through Legacies and the Reath frontier still use the
// standard 52-card geometry. Give each one a named replacement for every
// rank-and-suit slot so the faction can be collected and built as a complete
// deck without changing Gauntlet's fixed-slot rules.
const FULL_CATALOG_FACTIONS = Object.freeze({
  mekan: {
    art: "/assets/gauntlet/mekan-emblem.svg",
    aspects: { spades: "Midnight", hearts: "Festival", diamonds: "Marigold", clubs: "Drumfire" },
    ranks: ["Welcomer", "Lantern Bearer", "Mask Dancer", "Memory Keeper", "Procession Guide", "Ancestor Host", "Candlewright", "Feast Steward", "Sunset Herald", "Bridge Walker", "Revel Matriarch", "Eternal Celebrant", "Dawn Returned"]
  },
  jali: {
    art: "/assets/gauntlet/jali-emblem.svg",
    aspects: { spades: "Shadow", hearts: "Oath", diamonds: "Moonsteel", clubs: "Formation" },
    ranks: ["Initiate", "Standard Guard", "Quiet Archer", "Line Keeper", "Name Caller", "Revenant Guide", "Wind Reader", "Gate Sentinel", "Fallen Captain", "Veil Strider", "Memory Queen", "Oath Shogun", "Ancestor Ascendant"]
  },
  gracus: {
    art: "/assets/gauntlet/gracus-emblem.svg",
    aspects: { spades: "Obsidian", hearts: "Civic", diamonds: "Sunstone", clubs: "Arena" },
    ranks: ["Debater", "Shield Bearer", "Stone Runner", "Arena Witness", "Civic Hoplite", "Question Keeper", "Coastal Strategist", "Laurel Champion", "Monument Warden", "Forum Tribune", "Marble Queen", "Philosopher King", "Living Colossus"]
  },
  voltari: {
    art: "/assets/gauntlet/constructed/bizi/bizi-voltaric-ultimatum.webp",
    aspects: { spades: "Null", hearts: "Sovereign", diamonds: "Golden", clubs: "Conduit" },
    ranks: ["Relay Adept", "Grid Surveyor", "Signal Warden", "Process Auditor", "Energy Broker", "Consent Keeper", "Pattern Engineer", "System Mediator", "Anchor Architect", "Optimization Envoy", "Circuit Matriarch", "Process Sovereign", "Prime Continuity"]
  },
  xendra: {
    art: "/assets/gauntlet/bizi-card.webp",
    aspects: { spades: "Absent", hearts: "Dreaming", diamonds: "Prismatic", clubs: "Resonant" },
    ranks: ["Distant Witness", "Borrowed Reflection", "Unfixed Shape", "Horizon Listener", "Memory Current", "Aspect Weaver", "Threshold Echo", "Impossible Pilgrim", "Veiled Harbinger", "Deep Voice", "Queen of Angles", "King Without Form", "Total Eclipse"]
  },
  morphlings: {
    art: "/assets/gauntlet/morphlings-emblem.svg",
    aspects: { spades: "Adaptive", hearts: "Sheltering", diamonds: "Remembered", clubs: "Becoming" },
    ranks: ["Test Subject", "Soft-Shell Scout", "Shape Listener", "Escape Guide", "Wound Keeper", "Continuity Bearer", "Lab-Breaker", "Refuge Warden", "Many-Form Guardian", "Living Witness", "Memory Matriarch", "Cohesion Keeper", "Future Unfolding"]
  },
  ingles: {
    art: "/assets/gauntlet/ingles-emblem.svg",
    aspects: { spades: "Crownless", hearts: "Common", diamonds: "Harbor", clubs: "Charter" },
    ranks: ["Petitioner", "Harbor Watch", "Clause Keeper", "Island Scout", "Council Guard", "Public Advocate", "Fleet Delegate", "Common Marshal", "Accord Captain", "Charter Envoy", "First Speaker", "Crownless Warden", "Unwritten Compact"]
  },
  mercaw: {
    art: "/assets/gauntlet/mercaw-emblem.svg",
    aspects: { spades: "Stormwing", hearts: "Accord", diamonds: "Starbright", clubs: "Aerie" },
    ranks: ["Rook Scout", "Signal Runner", "Nest Inventor", "Sky Courier", "Compact Guard", "Aerie Delegate", "Frontier Tactician", "Wind Convener", "Federation Captain", "Many-Star Envoy", "Accord Matriarch", "Talon Marshal", "Convergent Flight"]
  },
  mtano: {
    art: "/assets/gauntlet/mtano-emblem.svg",
    aspects: { spades: "Stone", hearts: "Living", diamonds: "Rain", clubs: "Ancestor" },
    ranks: ["Name Student", "River Guide", "Terrace Keeper", "Veil Listener", "Memory Bearer", "Savannah Warden", "Watershed Scout", "Covenant Speaker", "Golden Defender", "Passage Envoy", "Rain Queen", "Mountain Elder", "Remembered Many"]
  },
  russo: {
    art: "/assets/gauntlet/russo-emblem.svg",
    aspects: { spades: "Winter", hearts: "Hearth", diamonds: "Iron", clubs: "Forest" },
    ranks: ["Snow Scout", "Store Keeper", "Pine Guard", "Hearth Worker", "Ice Road Warden", "Common Steward", "Foundry Captain", "Thaw Engineer", "Oath Defender", "Winter Envoy", "Hearth Matriarch", "Forest Marshal", "Long Winter Bear"]
  },
  khevar: {
    art: "/assets/gauntlet/khevar-emblem.svg",
    aspects: { spades: "Guarded", hearts: "Merciful", diamonds: "Truth-Bearing", clubs: "Sentenced" },
    ranks: ["Scale Initiate", "Reed Witness", "Scarab Guard", "Name Advocate", "Granary Assessor", "Flood Magistrate", "Ledger Runner", "Tomb Examiner", "Public Scribe", "Coronation Witness", "River Matriarch", "Scale Commander", "Atenkar's Judgment"]
  },
  vardun: {
    art: "/assets/gauntlet/vardun-emblem.svg",
    aspects: { spades: "Raiding", hearts: "Kin-Bound", diamonds: "Fate-Seen", clubs: "Saga-Forged" },
    ranks: ["Wolf Pup", "Raven Scout", "Shield Guard", "Fjord Reader", "Oath Keeper", "Longship Runner", "Ice Navigator", "Winter Raider", "Wolf Captain", "Clan Envoy", "Fate Matriarch", "High Jarl", "Ironjaw Legend"]
  },
  qhantari: {
    art: "/assets/gauntlet/qhantari-emblem.svg",
    aspects: { spades: "Mountain", hearts: "Linked", diamonds: "High-Road", clubs: "Courier" },
    ranks: ["Knot Student", "Terrace Runner", "Bridge Keeper", "Storehouse Guide", "Valley Witness", "Relay Warden", "Cloud Courier", "Road Convener", "Dispatch Captain", "Consent Envoy", "Terrace Matriarch", "Rope Marshal", "Last Relay"]
  },
  sahravi: {
    art: "/assets/gauntlet/sahravi-emblem.svg",
    aspects: { spades: "Caravan", hearts: "House", diamonds: "Commissioned", clubs: "Scholarly" },
    ranks: ["Ink Student", "Well Guide", "Salt Runner", "Claim Reader", "Caravan Guard", "Promise Keeper", "Manuscript Courier", "Route Auditor", "Ledger Captain", "Counter-Signatory", "House Matriarch", "Open-Ledger Judge", "Fourth Signature"]
  },
  intari: {
    art: "/assets/gauntlet/intari-emblem.svg",
    aspects: { spades: "Terraced", hearts: "Mita-Bound", diamonds: "Quipu-Kept", clubs: "Sun-Ascendant" },
    ranks: ["Valley Tender", "Mountain Scout", "Mita Worker", "Rope-Bridge Keeper", "Terrace Cultivator", "Quipu Reader", "Road Warden", "Solar Acolyte", "Golden Sentinel", "Quarter Envoy", "Voice of the Sun", "Condor General", "Avatar of Inti"]
  },
  thalassari: {
    art: "/assets/gauntlet/thalassari-emblem.svg",
    aspects: { spades: "Harbored", hearts: "Contract-Bound", diamonds: "Purple-Route", clubs: "Consortium" },
    ranks: ["Coastal Trader", "Dye Harvester", "Harbor Master", "Contract Broker", "Tyrian Navigator", "Merchant Fleet", "Diplomatic Envoy", "Purple Guildmaster", "Thousand-Harbor Lord", "Consortium Factor", "Merchant Prince", "Hannakor's Standard", "Leviathan of Tyrassa"]
  }
});
const CATALOG_SUITS = Object.freeze(["spades", "hearts", "diamonds", "clubs"]);
const CATALOG_VALUES = Object.freeze([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
const CATALOG_RANK_SLUG = Object.freeze({ 11: "jack", 12: "queen", 13: "king", 14: "ace" });
const CATALOG_RARITY = Object.freeze({ 2: "common", 3: "common", 4: "common", 5: "common", 6: "uncommon", 7: "uncommon", 8: "uncommon", 9: "rare", 10: "rare", 11: "uncommon", 12: "rare", 13: "rare", 14: "mythic" });
const FULL_FACTION_COLLECTIONS = Object.freeze(Object.fromEntries(Object.entries(FULL_CATALOG_FACTIONS).map(([factionId, profile]) => [
  factionId,
  CATALOG_SUITS.flatMap((suit) => CATALOG_VALUES.map((value, index) => {
    const rank = CATALOG_RANK_SLUG[value] || String(value);
    const name = `${profile.aspects[suit]} ${profile.ranks[index]}`;
    const identity = catalogIdentity(factionId, suit);
    const alienProfile = alienCatalogProfile(factionId, suit, value);
    const legaciesProfile = legaciesCatalogProfile(factionId, suit, value);
    const frontiersProfile = frontiersCatalogProfile(factionId, suit, value);
    const remainingProfile = remainingCatalogProfile(factionId, suit, value);
    const id = `${factionId}-${suit}-${rank}`;
    if (legaciesProfile || frontiersProfile || remainingProfile) CARD_WORDING[id] = legaciesProfile?.text || frontiersProfile?.text || remainingProfile.text;
    return {
      id,
      factionId,
      name,
      type: alienProfile?.type || remainingProfile?.type || frontiersProfile?.type || legaciesProfile?.type || "servitor",
      rarity: CATALOG_RARITY[value],
      value,
      suit,
      art: profile.art,
      text: alienProfile?.text || (legaciesProfile || frontiersProfile || remainingProfile
        ? `${legaciesProfile?.text || frontiersProfile?.text || remainingProfile.text} ${name} carries the ${profile.aspects[suit].toLowerCase()} tradition into the convergence.`
        : `${identity.name} — ${identity.text} ${name} carries the ${profile.aspects[suit].toLowerCase()} tradition into the convergence.`)
    };
  }))
])));

// Every constructed catalog covers the full 2-A playing-card range. Face cards
// share a predictable rarity ladder across factions: J uncommon, Q/K rare,
// and A mythic. Their fixed suits make each one a stable replacement slot.
const FACE_CARD_RARITIES = Object.freeze({ 11: "uncommon", 12: "rare", 13: "rare", 14: "mythic" });
const FACE_CARD_ABILITIES = Object.freeze({
  "rumin-forum-tribune": "Forum Mandate — When this is your second or later block of the turn, it gets +2 value.",
  "rumin-queen-of-ledgers": "Balanced Ledger — Your attacks that match the suit of your previous attack get +2 value.",
  "rumin-kaiser-of-standards": "Road-Bound Command — When this attacks after a lower-value card was played, it gets +2 value.",
  "rumin-golden-imperator": "Triumphal Tempo — When this is your third or later attack of the turn, it gets +3 value.",
  "sheen-canopy-wayfinder": "Renewal Path — If you have taken damage this turn, this gets +2 value when it attacks.",
  "sheen-rootsong-matriarch": "Chorus Beneath the Soil — Your second and later blocks each turn get +2 value.",
  "sheen-elder-first-grove": "Patient Elder — When this blocks a higher-value attacker, it gets +2 value.",
  "sheen-heartwood-avatar": "Walking Bastion — When this blocks from a lane, it gets +3 value.",
  "zynarth-broodmind-herald": "Predator Signal — When this attacks from your hand, it gets +2 value.",
  "zynarth-gene-mother": "Brood Adaptation — When this is your second or later block of the turn, it gets +2 value.",
  "zynarth-apex-reclaimer": "Consume the Fallen — When this attacks after a lower-value card was played, it gets +2 value.",
  "zynarth-worldseed-queen": "Worldseed Renewal — If you have taken damage this turn, your attacks get +3 value.",
  "astral-vanguard-recon-commander": "Forward Recon — When this attacks from a lane, it gets +2 value.",
  "astral-vanguard-fleet-strategist": "Hybrid Battleplan — Your attacks that differ in suit from your previous attack get +2 value.",
  "astral-vanguard-vanguard-marshal": "Rescue Line — When this is your first block of the turn, it gets +2 value.",
  "astral-vanguard-convergence-admiral": "Convergence Offensive — When this is your first attack of the turn, it gets +3 value.",
  "indela-dualflame-adept": "Celestial Pairing — When this attack matches the suit of your previous attack, it gets +2 value.",
  "indela-mistress-of-embers": "First Spark — When this is your first attack of the turn, it gets +2 value.",
  "indela-glacier-archon": "Frozen Answer — When this blocks a higher-value attacker, it gets +2 value.",
  "indela-avatar-of-equilibrium": "Equilibrium Ward — Your first block each turn gets +3 value.",
  "neutral-freeblade-envoy": "Opening Contract — When this is your first attack of the turn, it gets +2 value.",
  "neutral-convergence-oracle": "Unwritten Route — When this attack differs in suit from your previous attack, it gets +2 value.",
  "neutral-gauntlet-regent": "Regent's Redoubt — When this blocks from a lane, it gets +2 value.",
  "neutral-timetwister-ascendant": "Borrowed Momentum — Your third and later attacks each turn get +2 value."
});
const FACE_CARD_DEFINITIONS = Object.freeze({
  rumin: [
    ["rumin-forum-tribune", "Forum Tribune", "servitor", 11, "A practiced voice carries the Forum's verdict across the field."],
    ["rumin-queen-of-ledgers", "Queen of Ledgers", "armament", 12, "Every debt and favor finds its place in the imperial record."],
    ["rumin-kaiser-of-standards", "Kaiser of Standards", "servitor", 13, "The legions measure their advance by the standards behind him."],
    ["rumin-golden-imperator", "Golden Imperator", "servitor", 14, "Where the Imperator marches, the empire imagines itself eternal."]
  ],
  sheen: [
    ["sheen-canopy-wayfinder", "Canopy Wayfinder", "servitor", 11, "She reads the paths written in shade, rain, and new growth."],
    ["sheen-rootsong-matriarch", "Rootsong Matriarch", "shelter", 12, "Her oldest songs pass beneath the soil from grove to grove."],
    ["sheen-elder-first-grove", "Elder of the First Grove", "servitor", 13, "The first forest remembers every season through its elder."],
    ["sheen-heartwood-avatar", "Heartwood Avatar", "servitor", 14, "An entire living covenant walks within its wooden frame."]
  ],
  frumo: [
    ["frumo-tideglass-corsair", "Tideglass Corsair", "servitor", 11, "No map stays accurate after the Corsair decides to use it."],
    ["frumo-pearl-republic-admiral", "Pearl Republic Admiral", "servitor", 12, "Her fleet owes allegiance to a republic built on moving water."],
    ["frumo-storm-crowned-navigator", "Storm-Crowned Navigator", "servitor", 13, "Lightning marks the route that lesser captains refuse to sail."],
    ["frumo-leviathans-chosen", "Leviathan's Chosen", "servitor", 14, "The deep answered once, and the Chosen has followed ever since."]
  ],
  bizi: [
    ["bizi-clockwork-envoy", "Clockwork Envoy", "servitor", 11, "Its message is delivered in precisely measured movements."],
    ["bizi-foundry-savant", "Foundry Savant", "servitor", 12, "Every failed design becomes a tool for the next attempt."],
    ["bizi-prime-artificer", "Prime Artificer", "servitor", 13, "The workshop grows quiet when the Prime Artificer begins."],
    ["bizi-living-engine", "The Living Engine", "contraption", 14, "No blueprint explains where the mechanism ends and life begins."]
  ],
  zynarth: [
    ["zynarth-broodmind-herald", "Broodmind Herald", "servitor", 11, "The colony hears its arrival through a thousand borrowed senses."],
    ["zynarth-gene-mother", "Gene-Mother", "servitor", 12, "Her descendants carry answers to hungers not yet encountered."],
    ["zynarth-apex-reclaimer", "Apex Reclaimer", "servitor", 13, "Nothing consumed is wasted; nothing defeated is truly lost."],
    ["zynarth-worldseed-queen", "Worldseed Queen", "biomorph", 14, "Within the seed waits an ecology eager to become a world."]
  ],
  "astral-vanguard": [
    ["astral-vanguard-recon-commander", "Recon Commander", "servitor", 11, "First contact begins with a question carried beyond the map."],
    ["astral-vanguard-fleet-strategist", "Fleet Strategist", "operation", 12, "Contradictory doctrines become one plan without losing their names."],
    ["astral-vanguard-vanguard-marshal", "Vanguard Marshal", "servitor", 13, "Every formation changes when the unfamiliar proves useful."],
    ["astral-vanguard-convergence-admiral", "Convergence Admiral", "servitor", 14, "The fleet advances by connecting what others keep apart."]
  ],
  indela: [
    ["indela-dualflame-adept", "Dualflame Adept", "servitor", 11, "Two flames answer her hands, each certain the other is impossible."],
    ["indela-mistress-of-embers", "Mistress of Embers", "servitor", 12, "She keeps tomorrow's fire hidden inside yesterday's ash."],
    ["indela-glacier-archon", "Glacier Archon", "servitor", 13, "The oldest ice preserves choices the world believes forgotten."],
    ["indela-avatar-of-equilibrium", "Avatar of Equilibrium", "arcana", 14, "Balance is not stillness. It is every force arriving together."]
  ],
  neutral: [
    ["neutral-freeblade-envoy", "Freeblade Envoy", "servitor", 11, "The Envoy carries no banner and is welcomed beneath many."],
    ["neutral-convergence-oracle", "Convergence Oracle", "servitor", 12, "She remembers meetings that have not happened yet."],
    ["neutral-gauntlet-regent", "Gauntlet Regent", "servitor", 13, "The Regent's authority begins wherever rival banners gather."],
    ["neutral-timetwister-ascendant", "Timetwister Ascendant", "shelter", 14, "The stone opens a road by teaching two distant places to agree."]
  ]
});

const FACE_CARD_COLLECTIONS = Object.fromEntries(Object.entries(FACE_CARD_DEFINITIONS).map(([factionId, definitions]) => [
  factionId,
  definitions.map(([id, name, type, value, flavor]) => ({
    id, factionId, name, type, value,
    text: `${FACE_CARD_ABILITIES[id]} ${flavor}`,
    rarity: FACE_CARD_RARITIES[value]
  }))
]));

Object.assign(FACE_CARD_COLLECTIONS.frumo.find((card) => card.id === "frumo-tideglass-corsair"), {
  text: "Turning Wake — When this attacks from a lane after you maneuvered a card this turn, it gets +2 value."
});
Object.assign(FACE_CARD_COLLECTIONS.frumo.find((card) => card.id === "frumo-pearl-republic-admiral"), {
  text: "Hold the Republic — When this is your first block of the turn, it gets +2 value and prevents 1 combat damage."
});
Object.assign(FACE_CARD_COLLECTIONS.frumo.find((card) => card.id === "frumo-storm-crowned-navigator"), {
  text: "Chart the Storm — When this attack differs in suit from your previous attack, it gets +2 value and counts as a maneuver this turn."
});
Object.assign(FACE_CARD_COLLECTIONS.frumo.find((card) => card.id === "frumo-leviathans-chosen"), {
  text: "Call of the Deep — When this attacks immediately after a card whose value differs by exactly 1, it gets +3 value."
});
Object.assign(FACE_CARD_COLLECTIONS.bizi.find((card) => card.id === "bizi-clockwork-envoy"), {
  text: "Protocol Exchange — When this attack differs in suit from your previous attack, it gets +2 value and you gain 1 acceleration."
});
Object.assign(FACE_CARD_COLLECTIONS.bizi.find((card) => card.id === "bizi-foundry-savant"), {
  text: "Prototype Becomes Process — When this attacks after a lower-value card was played, it gets +2 value and your next Bizi attack this turn gets +1 value."
});
Object.assign(FACE_CARD_COLLECTIONS.bizi.find((card) => card.id === "bizi-prime-artificer"), {
  text: "Masterwork Frame — When this blocks from a lane, it gets +2 value and prevents 1 combat damage."
});
Object.assign(FACE_CARD_COLLECTIONS.bizi.find((card) => card.id === "bizi-living-engine"), {
  text: "Self-Perfecting Engine — When this is your third or later attack of the turn, it gets +3 value and you gain 2 acceleration."
});

RUMIN_COLLECTION_CARDS.push(...FACE_CARD_COLLECTIONS.rumin);
SHEEN_COLLECTION_CARDS.push(...FACE_CARD_COLLECTIONS.sheen);
FRUMO_COLLECTION_CARDS.push(...FACE_CARD_COLLECTIONS.frumo);
BIZI_COLLECTION_CARDS.push(...FACE_CARD_COLLECTIONS.bizi);
ZYNARTH_COLLECTION_CARDS.push(...FACE_CARD_COLLECTIONS.zynarth);
ASTRAL_VANGUARD_COLLECTION_CARDS.push(...FACE_CARD_COLLECTIONS["astral-vanguard"]);
INDELA_COLLECTION_CARDS.push(...FACE_CARD_COLLECTIONS.indela);
NEUTRAL_COLLECTION_CARDS.push(...FACE_CARD_COLLECTIONS.neutral);

const FIXED_CARD_SUITS = Object.freeze({
  "rumin-gilded-scale-legionary": "spades",
  "rumin-forum-ledger-runner": "hearts",
  "rumin-vault-shield-bearer": "diamonds",
  "rumin-coin-scale-spear": "clubs",
  "rumin-senate-vault-guard": "spades",
  "rumin-marble-market-tribune": "hearts",
  "rumin-rumie-vault-shield": "diamonds",
  "rumin-imperial-scale-pike": "clubs",
  "rumin-aurelian-clawblade": "spades",
  "rumin-basilisk-standard": "clubs",
  "rumin-jewel-bank-contract": "diamonds",
  "rumin-tax-road-scout": "clubs",
  "rumin-marble-phalanx": "hearts",
  "rumin-counting-house-aegis": "hearts",
  "rumin-triumphal-ram": "diamonds",
  "rumin-edict-of-the-vault": "spades",
  "rumin-kaisers-gold-claw": "spades",
  "rumin-rumie-market-colossus": "hearts",
  "sheen-rootwatch-initiate": "hearts",
  "sheen-quiet-grove-sentinel": "diamonds",
  "sheen-mossbound-staff": "clubs",
  "sheen-living-bark-guard": "spades",
  "sheen-beli-vinebinder": "hearts",
  "sheen-harmony-ward": "clubs",
  "sheen-thornroot-counterstroke": "spades",
  "sheen-beli-canopy-shield": "diamonds",
  "sheen-nus-verdant-edict": "hearts",
  "sheen-roots-that-remember": "diamonds",
  "sheen-tangs-patient-hand": "clubs",
  "sheen-seedwall-acolyte": "spades",
  "sheen-raincall-mender": "hearts",
  "sheen-ringroot-bastion": "diamonds",
  "sheen-sapling-chorus": "clubs",
  "sheen-nus-calm-command": "spades",
  "sheen-emperors-heartwood": "spades",
  "sheen-beli-awakened": "diamonds",
  "frumo-deckhand-diver": "diamonds",
  "frumo-tideglass-cutlass": "clubs",
  "frumo-sunken-coin": "spades",
  "frumo-coral-hull-guard": "hearts",
  "frumo-riptide-smuggler": "diamonds",
  "frumo-lafayettes-chart": "spades",
  "frumo-pressure-lock-pistol": "hearts",
  "frumo-ristus-blackwake": "clubs",
  "frumo-captains-bad-wager": "diamonds",
  "frumo-poleas-sunken-order": "spades",
  "frumo-leviathan-salvage": "clubs",
  "frumo-kelpcloak-trickster": "hearts",
  "frumo-ballast-hook": "spades",
  "frumo-tide-debt-ledger": "hearts",
  "frumo-abyssal-switchboard": "clubs",
  "frumo-poleas-moonlit-map": "diamonds",
  "frumo-the-last-gamble": "diamonds",
  "frumo-ristus-rises": "clubs",
  "bizi-copperline-technician": "clubs",
  "bizi-voltage-ration": "spades",
  "bizi-dune-circuit-runner": "hearts",
  "bizi-gearplate-shield": "diamonds",
  "bizi-heras-calibration": "clubs",
  "bizi-solar-array-adept": "spades",
  "bizi-constanti-conduit": "hearts",
  "bizi-sandstorm-processor": "diamonds",
  "bizi-focus-overclock": "clubs",
  "bizi-regnum-voltage-bank": "spades",
  "bizi-desert-logic-engine": "hearts",
  "bizi-brass-spark": "diamonds",
  "bizi-railspike-marshal": "spades",
  "bizi-heat-sink-matrix": "diamonds",
  "bizi-clockwork-caravan": "hearts",
  "bizi-voltaric-ultimatum": "clubs",
  "bizi-focus-prime-signal": "diamonds",
  "bizi-constanti-sunforge": "spades",
  "zynarth-spore-runner": "spades", "zynarth-nutrient-tender": "hearts", "zynarth-brood-shepherd": "diamonds", "zynarth-carapace-keeper": "clubs",
  "zynarth-adaptive-stalker": "spades", "zynarth-hunting-cluster": "hearts", "zynarth-biomass-reclaimer": "diamonds", "zynarth-hive-warden": "clubs",
  "zynarth-brood-titan": "spades", "zynarth-ancient-devourer": "hearts", "zynarth-spawning-pool": "clubs", "zynarth-pheromone-route": "diamonds",
  "zynarth-hardened-nursery": "spades", "zynarth-metabolic-web": "hearts", "zynarth-adaptive-carapace": "diamonds", "zynarth-carrion-vat": "clubs",
  "zynarth-ravenous-cycle": "diamonds", "zynarth-broodmind-synapse": "clubs",
  "astral-vanguard-orbital-pathfinder": "clubs", "astral-vanguard-breach-team": "spades", "astral-vanguard-shock-trooper": "hearts", "astral-vanguard-electronic-warfare-specialist": "diamonds",
  "astral-vanguard-incendiary-trooper": "clubs", "astral-vanguard-combat-medic": "spades", "astral-vanguard-jump-trooper": "hearts", "astral-vanguard-powered-breacher": "diamonds",
  "astral-vanguard-emp-grenadier": "clubs", "astral-vanguard-aegis-shock-company": "spades", "astral-vanguard-drop-pod-beacon": "hearts", "astral-vanguard-forward-supply-cache": "spades",
  "astral-vanguard-field-triage": "clubs", "astral-vanguard-suppression-order": "spades", "astral-vanguard-breach-charge": "hearts", "astral-vanguard-tactical-relay": "diamonds",
  "astral-vanguard-orbital-interdiction": "clubs", "astral-vanguard-fleet-command": "diamonds",
  "indela-student-of-flame": "hearts", "indela-frost-apprentice": "spades", "indela-blazing-initiate": "diamonds", "indela-glacier-initiate": "clubs",
  "indela-flameweaver": "hearts", "indela-blizzard-caller": "spades", "indela-mystic-of-embers": "diamonds", "indela-arctic-channeler": "clubs",
  "indela-fire-enchanter": "hearts", "indela-headmaster": "spades", "indela-arcane-amplification": "clubs", "indela-elemental-infusion": "diamonds",
  "indela-scorched-earth-ritual": "clubs", "indela-frostbite-gale": "spades", "indela-glacial-insight": "diamonds", "indela-ring-of-fire": "hearts",
  "indela-frost-nova": "clubs", "indela-elemental-array": "diamonds"
  ,"neutral-soldier": "spades", "neutral-sergeant": "hearts", "neutral-lieutenant": "diamonds", "neutral-bodyguard": "clubs",
  "neutral-officer": "spades", "neutral-wrestler": "hearts", "neutral-saboteur": "diamonds", "neutral-strategist": "clubs",
  "neutral-security-guard": "hearts", "neutral-field-marshal": "spades", "neutral-think": "clubs", "neutral-hospital": "spades",
  "neutral-library": "hearts", "neutral-assembly-station": "clubs", "neutral-smoke-bomb": "diamonds", "neutral-longsword": "diamonds",
  "neutral-tower-shield": "spades", "neutral-holy-ground": "hearts",
  "rumin-forum-tribune": "hearts", "rumin-queen-of-ledgers": "diamonds", "rumin-kaiser-of-standards": "clubs", "rumin-golden-imperator": "spades",
  "sheen-canopy-wayfinder": "clubs", "sheen-rootsong-matriarch": "hearts", "sheen-elder-first-grove": "diamonds", "sheen-heartwood-avatar": "spades",
  "frumo-tideglass-corsair": "clubs", "frumo-pearl-republic-admiral": "diamonds", "frumo-storm-crowned-navigator": "hearts", "frumo-leviathans-chosen": "spades",
  "bizi-clockwork-envoy": "hearts", "bizi-foundry-savant": "clubs", "bizi-prime-artificer": "diamonds", "bizi-living-engine": "spades",
  "zynarth-broodmind-herald": "diamonds", "zynarth-gene-mother": "hearts", "zynarth-apex-reclaimer": "clubs", "zynarth-worldseed-queen": "spades",
  "astral-vanguard-recon-commander": "clubs", "astral-vanguard-fleet-strategist": "diamonds", "astral-vanguard-vanguard-marshal": "hearts", "astral-vanguard-convergence-admiral": "spades",
  "indela-dualflame-adept": "diamonds", "indela-mistress-of-embers": "hearts", "indela-glacier-archon": "clubs", "indela-avatar-of-equilibrium": "spades",
  "neutral-freeblade-envoy": "clubs", "neutral-convergence-oracle": "diamonds", "neutral-gauntlet-regent": "hearts", "neutral-timetwister-ascendant": "spades"
});
// The first constructed releases predate the 52-slot catalog generator. Keep
// their authored signature cards, then fill only the unoccupied rank-and-suit
// slots so every playable faction can build a complete themed deck.
const CATALOG_COMPLETION_PROFILES = Object.freeze({
  rumin: {
    art: "/assets/gauntlet/constructed/rumin/rumin-aurelian-clawblade.webp",
    aspects: { spades: "Imperial", hearts: "Civic", diamonds: "Gilded", clubs: "Road-Bound" },
    ranks: ["Cadet", "Ledger Runner", "Shield Bearer", "Road Scout", "Tribune", "Vault Guard", "Standard Keeper", "Phalanx Captain", "Bank Prefect", "Forum Envoy", "Senate Matriarch", "Legion Kaiser", "Eternal Imperator"]
  },
  sheen: {
    art: "/assets/gauntlet/constructed/sheen/sheen-beli-awakened.webp",
    aspects: { spades: "Thorned", hearts: "Living", diamonds: "Patient", clubs: "Renewing" },
    ranks: ["Seedling", "Root Listener", "Moss Guard", "Rain Mender", "Vine Keeper", "Canopy Scout", "Grove Warden", "Bark Sentinel", "Harmony Speaker", "Bloom Herald", "Rootsong Matriarch", "First-Grove Elder", "Heartwood Avatar"]
  },
  frumo: {
    art: "/assets/gauntlet/constructed/frumo/frumo-abyssal-switchboard.webp",
    aspects: { spades: "Riptide", hearts: "Republic", diamonds: "Tideglass", clubs: "Blackwake" },
    ranks: ["Deckhand", "Reef Scout", "Kelp Diver", "Pearl Runner", "Chart Keeper", "Hull Guard", "Current Reader", "Shoal Captain", "Council Corsair", "Fleet Envoy", "Pearl Admiral", "Storm Navigator", "Leviathan's Chosen"]
  },
  bizi: {
    art: "/assets/gauntlet/constructed/bizi/bizi-brass-spark.webp",
    aspects: { spades: "Adaptive", hearts: "Iterative", diamonds: "Load-Bearing", clubs: "Accelerated" },
    ranks: ["Spark Tender", "Circuit Runner", "Copper Technician", "Gearwright", "Calibration Adept", "Array Keeper", "Logic Engineer", "Foundry Warden", "Conduit Marshal", "Titan Envoy", "Foundry Savant", "Prime Artificer", "Living Engine"]
  },
  indela: {
    art: "/assets/gauntlet/constructed/indela/indela-arcane-amplification.webp",
    aspects: { spades: "Frost", hearts: "Ember", diamonds: "Celestial", clubs: "Archived" },
    ranks: ["Student", "Apprentice", "Initiate", "Equation Reader", "Omen Keeper", "Elementalist", "Mandala Scribe", "Kashi Warden", "Concord Master", "Archive Envoy", "Dualflame Adept", "Glacier Archon", "Avatar of Equilibrium"]
  },
  zynarth: {
    art: "/assets/gauntlet/constructed/zynarth/zynarth-adaptive-carapace.webp",
    aspects: { spades: "Hunting", hearts: "Brood", diamonds: "Evolving", clubs: "Reclaimed" },
    ranks: ["Sporeling", "Nutrient Tender", "Carapace Scout", "Egg Keeper", "Hive Runner", "Brood Shepherd", "Adaptive Stalker", "Biomass Warden", "Synapse Herald", "Worldseed Envoy", "Gene-Mother", "Apex Reclaimer", "Worldseed Queen"]
  },
  "astral-vanguard": {
    art: "/assets/gauntlet/constructed/astral-vanguard/astral-vanguard-aegis-shock-company.webp",
    aspects: { spades: "Breach", hearts: "Rescue", diamonds: "Orbital", clubs: "Hybrid" },
    ranks: ["Pathfinder", "Surveyor", "Trooper", "Field Medic", "Signal Keeper", "Jump Specialist", "Aegis Warden", "Relay Engineer", "Outpost Captain", "Convergence Envoy", "Fleet Strategist", "Vanguard Marshal", "Convergence Admiral"]
  }
});

const catalogCompletionCardIds = [];

function completeFactionCollection(factionId, cards, profile) {
  const occupied = new Set(cards.map((card) => (FIXED_CARD_SUITS[card.id] || card.suit) + ":" + card.value));
  for (const suit of CATALOG_SUITS) {
    for (let index = 0; index < CATALOG_VALUES.length; index += 1) {
      const value = CATALOG_VALUES[index];
      if (occupied.has(suit + ":" + value)) continue;
      const rank = CATALOG_RANK_SLUG[value] || String(value);
      const identity = catalogIdentity(factionId, suit);
      const frumo = factionId === "frumo" ? frumoCatalogProfile(suit, value) : null;
      const bizi = factionId === "bizi" ? biziCatalogProfile(suit, value) : null;
      const legacies = legaciesCatalogProfile(factionId, suit, value);
      const frontiers = frontiersCatalogProfile(factionId, suit, value);
      const remaining = remainingCatalogProfile(factionId, suit, value);
      const name = profile.aspects[suit] + " " + profile.ranks[index];
      const id = factionId + "-" + suit + "-" + rank;
      CARD_WORDING[id] = frumo?.text || bizi?.text || legacies?.text || frontiers?.text || remaining?.text || catalogDisplayText(factionId, suit);
      catalogCompletionCardIds.push(id);
      cards.push({
        id,
        factionId,
        name,
        type: remaining?.type || frontiers?.type || legacies?.type || "servitor",
        rarity: CATALOG_RARITY[value],
        value,
        suit,
        art: profile.art,
        text: (legacies?.text || frontiers?.text || remaining?.text || frumo?.text || bizi?.text || (identity.name + " — " + identity.text)) + " " + name + " expresses the " + profile.aspects[suit].toLowerCase() + " doctrine of its faction."
      });
    }
  }
}

completeFactionCollection("rumin", RUMIN_COLLECTION_CARDS, CATALOG_COMPLETION_PROFILES.rumin);
completeFactionCollection("sheen", SHEEN_COLLECTION_CARDS, CATALOG_COMPLETION_PROFILES.sheen);
completeFactionCollection("frumo", FRUMO_COLLECTION_CARDS, CATALOG_COMPLETION_PROFILES.frumo);
completeFactionCollection("bizi", BIZI_COLLECTION_CARDS, CATALOG_COMPLETION_PROFILES.bizi);
completeFactionCollection("indela", INDELA_COLLECTION_CARDS, CATALOG_COMPLETION_PROFILES.indela);
completeFactionCollection("zynarth", ZYNARTH_COLLECTION_CARDS, CATALOG_COMPLETION_PROFILES.zynarth);
completeFactionCollection("astral-vanguard", ASTRAL_VANGUARD_COLLECTION_CARDS, CATALOG_COMPLETION_PROFILES["astral-vanguard"]);

const COMPOSED_CATALOG_CARD_IDS = Object.freeze([...catalogCompletionCardIds]);
const COLLECTION_CARDS = [...RUMIN_COLLECTION_CARDS, ...SHEEN_COLLECTION_CARDS, ...FRUMO_COLLECTION_CARDS, ...BIZI_COLLECTION_CARDS, ...ZYNARTH_COLLECTION_CARDS, ...ASTRAL_VANGUARD_COLLECTION_CARDS, ...INDELA_COLLECTION_CARDS, ...NEUTRAL_COLLECTION_CARDS, ...Object.values(FULL_FACTION_COLLECTIONS).flat()];

const SUPPORT_RULES_TEXT = {
  "rumin-marble-market-tribune": "Permanent Armament — After you pay for a Servitor attack from this lane, exhaust Standard of the Ninth to give it +1 value, or +2 if it is your third or later attack this turn.",
  "sheen-beli-vinebinder": "Wilt 3. While Entwined Thicket occupies a Support Zone, after your second block each turn, your next Servitor attack that turn gets +2 value.",
  "sheen-harmony-ward": "Wilt 3. While Harmony Lab occupies a Support Zone, your second and later blocks each turn get +1 value.",
  "sheen-beli-canopy-shield": "Wilt 3. After you pay for a Servitor to block from this lane, exhaust Verdant Canopy to give that block +2 value.",
  "sheen-nus-verdant-edict": "Wilt 3. While Verdant Dome occupies a Support Zone, your third block each turn gets +1 additional value.",
  "sheen-roots-that-remember": "Wilt 3. While Eternal Archive occupies a Support Zone, whenever you gain life from blocking, your next block that turn gets +1 value.",
  "sheen-tangs-patient-hand": "Wilt 3. After a Servitor blocks from this lane, exhaust Meditation Retreat to gain 2 life.",
  "sheen-emperors-heartwood": "Wilt 3. While Evergreen Arbor occupies a Support Zone, each blocking card gets +1 value; on your third and later blocks, also gain 1 life.",
  "sheen-beli-awakened": "Wilt 3. After you block without taking damage, Vital Grove may give your next Servitor attack this turn +3 value.",
  "frumo-deckhand-diver": "When Deep Dive enters a support slot, you may reveal it to privately inspect the top card of your deck, then discard Deep Dive.",
  "frumo-riptide-smuggler": "After your first face-down-card inspection each turn, reveal Hauntling Lure to give your next attack +1 value, then discard Hauntling Lure.",
  "frumo-lafayettes-chart": "After you exchange a hand card with a lane card, reveal Hit & Run so your next payment card pays +1 additional value, then discard Hit & Run.",
  "frumo-poleas-sunken-order": "Reveal Command the Revolution to use one Polea mode an additional time this turn, targeting only your own cards, then discard this Ambush.",
  "frumo-leviathan-salvage": "When your first played card of the turn receives a Ristus consecutive-value bonus, reveal Loot the Hold to gain 1 life, then discard this Ambush.",
  "frumo-tide-debt-ledger": "After you swap a lane card, reveal Pirate's Gambit so your next payment card pays +1 additional value, then discard Pirate's Gambit.",
  "frumo-abyssal-switchboard": "When Coordinated Strike enters a support slot, reveal it to give your next attack or block +1 value, then discard it.",
  "frumo-the-last-gamble": "When you inspect a face-down card, reveal Rally the Crew and choose attack or block; your next card of that kind gets +4 value, then discard this Ambush.",
  "bizi-solar-array-adept": "While Electrostatic Field occupies a support slot, each acceleration counter you gain gives your next Bizi Servitor attack +1 value that turn.",
  "bizi-focus-prime-signal": "When Interference Matrix enters a support slot, gain 2 acceleration counters; your next card that turn may get up to +4 value, one per acceleration counter you have."
};
for (const card of COLLECTION_CARDS) {
  if (SUPPORT_RULES_TEXT[card.id]) card.text = SUPPORT_RULES_TEXT[card.id];
  const accessRule = discoveryRule(card.id);
  if (accessRule) {
    const accessText = discoveryText(accessRule);
    card.text = `${accessText} ${card.text}`;
    if (CARD_WORDING[card.id]) CARD_WORDING[card.id] = `${accessText} ${CARD_WORDING[card.id]}`;
  }
  card.suit = FIXED_CARD_SUITS[card.id] || card.suit;
  card.replacementSuit = card.suit;
  card.displayText = getCardWording(card);
  card.gameplayCardId = card.id;
  card.freeAcquisition = FREE_GAMEPLAY_ACQUISITION;
  card.defaultVariantId = `${card.id}:standard`;
}

function getConstructedCardArt(card) {
  return card.art || `/assets/gauntlet/constructed/${card.factionId}/${card.id}.webp`;
}

const COLLECTOR_ANIMATION_STYLES = Object.freeze({
  rumin: "gilded-march",
  sheen: "living-canopy",
  frumo: "sunken-tide",
  bizi: "charged-engine",
  zynarth: "brood-pulse",
  "astral-vanguard": "orbital-sweep",
  indela: "elemental-omen"
  ,neutral: "reath-prism", mekan: "festival-memory", jali: "revenant-formation", gracus: "living-stone",
  voltari: "golden-conduit", xendra: "aspect-shift", ingles: "open-charter", mercaw: "many-star-flight",
  mtano: "ancestral-rain", russo: "winter-hearth"
});

const COLLECTOR_VARIANTS = COLLECTION_CARDS.flatMap((card) => ([
  {
    schemaVersion: COLLECTOR_VARIANT_SCHEMA_VERSION,
    variantId: card.defaultVariantId,
    gameplayCardId: card.gameplayCardId,
    name: `${card.name} Standard`,
    edition: "foundation",
    finish: "standard",
    frame: "faction-standard",
    border: "standard",
    art: getConstructedCardArt(card),
    collectorRarity: card.rarity,
    acquisition: FREE_GAMEPLAY_ACQUISITION,
    paid: false
  },
  {
    schemaVersion: COLLECTOR_VARIANT_SCHEMA_VERSION,
    variantId: `${card.id}:collector-foil`,
    gameplayCardId: card.gameplayCardId,
    name: `${card.name} Animated Collector Foil`,
    edition: "foundation-collector",
    finish: "foil",
    frame: "collector-gilded",
    border: "collector",
    art: getConstructedCardArt(card),
    collectorRarity: card.rarity,
    animated: true,
    animationStyle: COLLECTOR_ANIMATION_STYLES[card.factionId] || "living-foil",
    motionProfile: "living-foil-v1",
    acquisition: PAID_COLLECTOR_ACQUISITION,
    paid: true
  }
]));
const COLLECTOR_VARIANT_MECHANICAL_FIELDS = Object.freeze([
  "ability",
  "cardValue",
  "copyLimit",
  "factionAbility",
  "factionId",
  "legality",
  "maxReplacements",
  "replacementLimit",
  "replacementSuit",
  "rulesText",
  "suit",
  "text",
  "type",
  "value"
]);
const { SUIT_NAMES: DRAFT_CARD_SUITS, VALUES: PLAYING_DECK_VALUES, DECK_SIZE: BASE_PLAYING_DECK_SIZE } = require("../shared/duel-rules/gameConfig");

const MAX_REPLACEMENTS_PER_VALUE = DRAFT_CARD_SUITS.length;
const MAX_CONSTRUCTED_DECK_SIZE = BASE_PLAYING_DECK_SIZE;
const MAX_CONSTRUCTED_REPLACEMENTS = BASE_PLAYING_DECK_SIZE;
const MAX_CONSTRUCTED_ADDITIONS = MAX_CONSTRUCTED_REPLACEMENTS;
const { FACTION_INTERACTION_QUOTES } = require("./factionInteractionQuotes");

const COMMANDER_ANNOUNCEMENTS = Object.freeze({
  rumin: { selected: "Roads do not end. They arrive.", clicked: "Discipline first. Then conquest.", wounded: "Order has a cost.", critical: "If I surrender, Rumie returns to corruption.", denied: "The treasury will not underwrite this assault." },
  sheen: { selected: "We won a forest. Now we must make it a home.", clicked: "Patience. Growth must be nourished.", wounded: "No. I have shown ten valleys where to begin.", critical: "Then hunger will find us planted together.", denied: "The roots have not gathered enough strength." },
  frumo: { selected: "Today it needs victory.", clicked: "I freed the Frumo from kings.", wounded: "Storms are accidents. Ice is weather. Hunger is logistics.", critical: "I freed the Frumo. I united them. I made them strong.", denied: "A poor wager, captain." },
  bizi: { selected: "Systems fail. Systems restart.", clicked: "Disorder has fallen below acceptable limits.", wounded: "Compassion is inefficient. Progress is not.", critical: "Heat is a condition. Adaptation is a response.", denied: "Insufficient power allocation." },
  mekan: { selected: "The guests have arrived. Let the eternal festival begin.", clicked: "Every ending is only another invitation.", wounded: "Twenty-one life, and still the procession dances.", critical: "Ten life remains. Celebrate as if dawn depends on it.", denied: "The celebration remembers every payment." },
  jali: { selected: "The fallen march beside us. Form the line.", clicked: "A warrior bested is a warrior waiting to return.", wounded: "Twenty-one life. Call the names of those we have lost.", critical: "Ten life. Raise the Revenants and stand.", denied: "The formation has not yet answered." },
  gracus: { selected: "The arena has its champions. Let the contest begin!", clicked: "Give the crowd a battle worthy of legend.", wounded: "Twenty-one life! Now the true contest begins.", critical: "Ten life! Roar louder than death itself!", denied: "The arena rejects that challenge." },
  indela: { selected: "The omen is cast. Fire and frost await my word.", clicked: "The next card is already written in the stars.", wounded: "Twenty-one life. Read the omen, then rewrite it.", critical: "Ten life remains. Unseal the final theorem.", denied: "The omen does not permit it." },
  voltari: { selected: "The conduit is live. Keep every mind sovereign.", clicked: "Power serves civilization. Civilization does not serve the grid.", wounded: "Twenty-one life. Isolate the damaged relays.", critical: "Ten life. Decentralize command and hold the Skyhold.", denied: "The network will not accept an unverified connection." },
  zynarth: { selected: "The brood awakens. One will become many.", clicked: "Hatch. Adapt. Consume. Begin again.", wounded: "Twenty-one life. The wounded brood evolves.", critical: "Ten life. Break every shell. Release the swarm.", denied: "The brood is not ready to strike." },
  "astral-vanguard": { selected: "Vanguard deployed. Every soldier to their mark.", clicked: "Plan the descent. Control the ground. Finish the mission.", wounded: "Twenty-one life. Tighten formation and hold the outpost.", critical: "Ten life. All units, execute final deployment.", denied: "Deployment parameters are incomplete." },
  ingles: { selected: "The charter is open. Take your place.", clicked: "No voice stands above the common promise.", wounded: "Twenty-one life. Amend the formation and hold.", critical: "Ten life. The council remains in session.", denied: "The charter grants no authority for that assault." },
  mercaw: { selected: "Many wings, one chosen course.", clicked: "Argue freely. Act together.", wounded: "Twenty-one life. Every aerie stays in the accord.", critical: "Ten life. Concentrate the federation's strength.", denied: "No member has authorized that commitment." },
  mtano: { selected: "The mountain remembers our path.", clicked: "Listen before the water changes course.", wounded: "Twenty-one life. Carry the lesson to every terrace.", critical: "Ten life. The watershed survives through us.", denied: "The living record does not support that choice." },
  russo: { selected: "The hearth is lit. The line will hold.", clicked: "Endurance belongs to everyone beside us.", wounded: "Twenty-one life. Share the heat and close the breach.", critical: "Ten life. No one freezes alone.", denied: "The reserve cannot sustain that order." },
  xendra: { selected: "We arrive where your certainty thins.", clicked: "A shape is only the angle from which you agreed to see it.", wounded: "Twenty-one remains in the account you call life.", critical: "Ten. The smallest opening admits an infinite horizon.", denied: "That possibility is not facing you yet." },
  morphlings: { selected: "Do not look away. The person you knew is still speaking.", clicked: "No form is final, but every life remains its own.", wounded: "The wound changes us. It does not decide us.", critical: "Hold the memory-thread. We can still become tomorrow.", denied: "That shape would break our continuity." }
  ,khevar: { selected: "Set the Living Scale. Let every witness speak.", clicked: "A verdict without evidence is only authority wearing gold.", wounded: "Record the cost beside the judgment.", critical: "Weigh the throne itself before the record closes.", denied: "That sentence has no witness." }
  ,vardun: { selected: "Call the wolf clans. The ravens have found our road.", clicked: "An oath matters most when breaking it would be easier.", wounded: "Raise the shields and remember every name.", critical: "One last saga beneath the black winter.", denied: "No clan swore to that course." }
  ,qhantari: { selected: "Every station answers. Begin the relay.", clicked: "A road lives only while people maintain it.", wounded: "Carry strength to the broken bridge.", critical: "The message reaches the last station.", denied: "That route has not consented." }
  ,sahravi: { selected: "Open the contract. Name every beneficiary.", clicked: "Trust survives because the ledger stays open.", wounded: "The promise still binds us.", critical: "Honor the commission before the gate closes.", denied: "The cost and witness do not match." }
  ,intari: { selected: "One feather cannot carry the sun. Form the Mita.", clicked: "Build together, and record who carried the stone.", wounded: "Keep the terraces linked. No valley stands alone.", critical: "Guard the flame. The sunrise belongs to no throne.", denied: "The formation has not gathered enough hands." }
  ,thalassari: { selected: "Open the harbors. Everything between us is a road.", clicked: "A profitable route must remain a route both shores can close.", wounded: "Honor the contracts; keep the neutral ports supplied.", critical: "Purple sails to the horizon. The network still moves.", denied: "That obligation has no willing signatory." }
});

const COMMANDER_ANNOUNCEMENT_AUDIO = Object.freeze({
  rumin: {
    selected: "/assets/gauntlet/voices/rumin-ch04-before-03-kaiser.mp3",
    clicked: "/assets/gauntlet/voices/kaiser-3.mp3",
    wounded: "/assets/gauntlet/voices/rumin-ch09-after-03-kaiser.mp3",
    critical: "/assets/gauntlet/voices/rumin-ch07-before-03-kaiser.mp3",
    denied: "/assets/gauntlet/voices/kaiser-1.mp3"
  },
  sheen: {
    selected: "/assets/gauntlet/voices/sheen-ch04-before-02-leafen-gao.mp3",
    clicked: "/assets/gauntlet/voices/leafen-gao-2.mp3",
    wounded: "/assets/gauntlet/voices/sheen-ch01-after-04-leafen-gao.mp3",
    critical: "/assets/gauntlet/voices/sheen-ch04-before-05-leafen-gao.mp3",
    denied: "/assets/gauntlet/voices/leafen-gao-1.mp3"
  },
  frumo: {
    selected: "/assets/gauntlet/voices/frumo-ch07-before-04-polea.mp3",
    clicked: "/assets/gauntlet/voices/frumo-ch09-before-02-polea.mp3",
    wounded: "/assets/gauntlet/voices/frumo-ch11-after-02-polea.mp3",
    critical: "/assets/gauntlet/voices/frumo-ch12-before-02-polea.mp3",
    denied: "/assets/gauntlet/voices/polea-1.mp3"
  },
  bizi: {
    selected: "/assets/gauntlet/voices/bizi-ch07-after-03-focus.mp3",
    clicked: "/assets/gauntlet/voices/bizi-ch06-after-03-focus.mp3",
    wounded: "/assets/gauntlet/voices/bizi-ch06-before-03-focus.mp3",
    critical: "/assets/gauntlet/voices/bizi-ch07-before-05-focus.mp3",
    denied: "/assets/gauntlet/voices/focus-1.mp3"
  },
  zynarth: { denied: "/assets/gauntlet/voices/zalara-1.mp3" },
  xendra: {
    selected: "/assets/gauntlet/voices/xendra-ch05-before-01-nulth.mp3",
    clicked: "/assets/gauntlet/voices/xendra-ch07-before-01-krauth.mp3",
    wounded: "/assets/gauntlet/voices/xendra-ch03-before-01-syllith.mp3",
    critical: "/assets/gauntlet/voices/xendra-ch04-before-02-thrallmaker.mp3",
    denied: "/assets/gauntlet/voices/xendra-ch05-before-03-nulth.mp3"
  }
});

const GENERAL_CLICK_ANNOUNCEMENTS = Object.freeze({
  rumin: "Discipline first. Then conquest.",
  sheen: "Tradition has become a fence around empty soil.",
  frumo: "The sea gives enough for all Frumo. Your king has taught it to starve.",
  bizi: "Machines break. Empires fall.",
  mekan: "The festival remembers every guest.",
  jali: "The fallen still know the road to battle.",
  gracus: "A champion enters when the crowd needs courage.",
  indela: "The omen is clear enough to act.",
  voltari: "Power flows through consent, or it becomes another prison.",
  zynarth: "The brood adapts through every keeper.",
  "astral-vanguard": "Formation set. Await the descent.",
  ingles: "A formation is a promise every soldier can inspect.",
  mercaw: "The accord moves because each aerie chose it.",
  mtano: "Carry strength where the watershed needs it.",
  russo: "Keep the shared hearth alive through the longest night.",
  xendra: "You hear one voice because the others are standing behind it.",
  morphlings: "Adaptation is hope only when the changed may choose it."
  ,khevar: "A preserved truth still needs a living witness."
  ,vardun: "The harbor remembers who returned and who did not."
  ,qhantari: "No station is the whole road."
  ,sahravi: "Every promise must survive the distance between signatures."
  ,intari: "A road serves the people who may choose where it leads."
  ,thalassari: "Empires conquer land. We conquer everything between."
});

const GENERAL_CLICK_AUDIO = Object.freeze({
  rumin: "/assets/gauntlet/voices/kaiser-3.mp3",
  sheen: "/assets/gauntlet/voices/sheen-ch08-before-02-tang.mp3",
  frumo: "/assets/gauntlet/voices/frumo-ch01-before-03-lafayette.mp3",
  bizi: "/assets/gauntlet/voices/bizi-ch08-before-02-hera.mp3"
});

const CITY_CLICK_SOUND = "/assets/gauntlet/match/kits/gauntlet-core-v1/audio/ability_activate.wav";

const COMMANDER_VOICE_PROFILES = Object.freeze({
  rumin: [0.82, 0.55], sheen: [0.72, 0.72], frumo: [1.08, 0.95], bizi: [0.9, 1.18],
  mekan: [1.06, 1.08], jali: [0.78, 0.72], gracus: [1.04, 0.84], indela: [0.88, 1.08],
  voltari: [0.9, 0.92], zynarth: [0.72, 0.48], "astral-vanguard": [0.94, 0.82],
  ingles: [0.96, 0.86], mercaw: [1.04, 0.94], mtano: [0.86, 0.78], russo: [0.8, 0.68],
  xendra: [0.58, 0.32], morphlings: [0.82, 0.86]
  ,khevar: [0.8, 0.72], vardun: [0.76, 0.68], qhantari: [0.92, 0.9], sahravi: [0.9, 0.96], intari: [0.88, 0.92], thalassari: [0.84, 0.78]
});

const COMMANDER_VOICE_HINTS = Object.freeze({
  rumin: ["guy", "davis", "christopher", "mark"],
  sheen: ["aria", "jenny", "zira", "susan"],
  frumo: ["ryan", "liam", "george", "david"],
  bizi: ["andrew", "eric", "brian", "daniel"],
  mekan: ["sonia", "aria", "jenny", "samantha"],
  jali: ["roger", "davis", "guy", "mark"],
  gracus: ["tony", "guy", "davis", "mark"],
  indela: ["prabhat", "neerja", "ravi", "heera"],
  voltari: ["aria", "jenny", "andrew", "christopher"],
  zynarth: ["william", "guy", "davis", "mark"],
  "astral-vanguard": ["christopher", "andrew", "brian", "david"],
  ingles: ["george", "david", "ryan", "liam"],
  mercaw: ["aria", "andrew", "christopher", "samantha"],
  mtano: ["guy", "davis", "aria", "william"],
  russo: ["mark", "davis", "george", "andrew"],
  xendra: ["william", "davis", "mark", "zira"],
  morphlings: ["aria", "jenny", "william", "andrew"]
  ,khevar: ["davis", "mark", "guy", "william"]
  ,vardun: ["guy", "davis", "george", "mark"]
  ,qhantari: ["aria", "samantha", "andrew", "davis"]
  ,sahravi: ["aria", "jenny", "andrew", "christopher"]
  ,intari: ["aria", "davis", "andrew", "samantha"]
  ,thalassari: ["liam", "george", "aria", "davis"]
});

// ============ FACTION DATA ============
const factionsData = {
  mekan: {
    id: "mekan", name: "Mekan", setId: "legacies", draftRules: true,
    cardImage: "/assets/gauntlet/mekan-emblem.svg",
    commander: { ...MEKAN_LEGACY.commander, image: "/assets/gauntlet/mekan-emblem.svg", text: "Encore — Once per turn, mark one card paid this turn as a Guest during your priority. Celebrate — Your first attack or block each turn matching a Guest's suit or printed value gets +1." },
    city: { ...MEKAN_LEGACY.city, image: "/assets/gauntlet/mekan-emblem.svg", text: "Once per turn, remember a defeated card as a Guest during your priority. You may invite a Guest: your next attack or block this turn with its printed value removes that Guest from the game and gets +1. Cancel or change an invitation before playing." },
    generals: MEKAN_LEGACY.generals.map((entry) => ({ ...entry, image: "/assets/gauntlet/mekan-emblem.svg", text: {
      acama: "Once per turn during your priority, if you control a face-down lane card, inspect the top card of your deck. Keep it on top or put it on the bottom.",
      hui: "Your first attack or block each turn sharing a suit with a card already in your discard pile gets +1 value.",
      monti: "Once per turn during your priority, after paying at least two cards this turn, give a card in your hand or face-down lanes +1 value until end of turn.",
      ahu: "Once per turn during your priority, after winning a blocked combat this turn, inspect your top two deck cards. Choose one to keep on top and put the other on the bottom.",
      temo: "The first time one of your cards is defeated each turn, your next attack or block that turn gets +1 value."
    }[entry.id] })),
    general: null
  },
  jali: {
    id: "jali", name: "Jali", setId: "legacies", draftRules: true,
    cardImage: "/assets/gauntlet/jali-emblem.svg",
    commander: { ...JALI_LEGACY.commander, image: "/assets/gauntlet/jali-emblem.svg" },
    city: { ...JALI_LEGACY.city, image: "/assets/gauntlet/jali-emblem.svg" },
    generals: JALI_LEGACY.generals.map((entry) => ({ ...entry, image: "/assets/gauntlet/jali-emblem.svg" })),
    general: null
  },
  gracus: {
    id: "gracus", name: "Gracus", setId: "legacies", draftRules: true,
    cardImage: "/assets/gauntlet/gracus-emblem.svg",
    commander: { ...GRACUS_LEGACY.commander, image: "/assets/gauntlet/gracus-emblem.svg" },
    city: { ...GRACUS_LEGACY.city, image: "/assets/gauntlet/gracus-emblem.svg" },
    generals: GRACUS_LEGACY.generals.map((entry) => ({ ...entry, image: "/assets/gauntlet/gracus-emblem.svg" })),
    general: null
  },
  indela: {
    id: "indela", name: "Indela", setId: "legacies", draftRules: true,
    cardImage: "/assets/gauntlet/indela-emblem.svg",
    commander: { ...INDELA_LEGACY.commander, image: "/assets/gauntlet/indela-emblem.svg" },
    city: { ...INDELA_LEGACY.city, image: "/assets/gauntlet/indela-emblem.svg" },
    generals: INDELA_LEGACY.generals.map((entry) => ({ ...entry, image: "/assets/gauntlet/indela-emblem.svg" })),
    general: null
  },
  rumin: {
    id: "rumin",
    name: "Rumin",
    cardImage: "/assets/gauntlet/rumin-card.webp",
    commander: { name: "Kaiser, the Jewel", image: "/assets/gauntlet/kaiser-gauntlet.webp", text: "Your fourth attack each turn gets +3 value." },
    general: { name: "Meerus", image: "/assets/gauntlet/meerus-gauntlet-2.webp", text: "Whenever you play your second attack each turn, you may play your third attack with cost 3 or less without paying its cost." },
    city: { name: "Rumie, City of the Empire", image: "/assets/gauntlet/rumie.webp", text: "Each turn, the first two attacks you play after your first that share a suit with your previous attack get +1 value." }
  },
  sheen: {
    id: "sheen",
    name: "Sheen",
    cardImage: "/assets/gauntlet/sheen-card.webp",
    commander: { name: "Emperor Nu", image: "/assets/gauntlet/leafen-gao.png", text: "Your blocking cards get +1 value. If it's your third or later time blocking, they get +2 instead." },
    general: { name: "Tang", image: "/assets/gauntlet/tang.webp", text: "Each turn, when you block for the second time, gain 2 life." },
    city: { name: "Beli, Living City", image: "/assets/gauntlet/beli.webp", text: "After your second block each turn, your next attack with cost 10+ gains +2 value." }
  },
  frumo: {
    id: "frumo",
    name: "Frumo",
    cardImage: "/assets/gauntlet/frumo-card.webp",
    commander: { name: "Lord Commander Polea", image: "/assets/gauntlet/polea.webp", text: "Once per turn, choose 1: put a card from your hand into an empty lane you control; switch the lanes of up to 2 cards you control; look at 1 face-down card; or one card you control gets +1 value until end of turn." },
    general: { name: "Lafayette", image: "/assets/gauntlet/lafayette.webp", text: "Once per turn, you may swap a lane card with a card from your hand." },
    city: { name: "Ristus, Sunken City", image: "/assets/gauntlet/ristus.webp", text: "Your first card played each turn with a consecutive value of the last card played gets +2." }
  },
  bizi: {
    id: "bizi",
    name: "Bizi",
    cardImage: "/assets/gauntlet/factions/bizi/focus-conductor-of-progress.webp",
    commander: { name: "Focus, Conductor of Progress", image: "/assets/gauntlet/factions/bizi/focus-conductor-of-progress.webp", text: "Whenever you overpay for a card by 2 or more, put an acceleration counter on this. Once per turn, you may remove an acceleration counter: target card gets +1 value until end of turn." },
    general: { name: "Hera", image: "/assets/gauntlet/factions/bizi/hera-general.webp", text: "Once per turn: If you've played a card of a suit this turn, you may use a card of the same suit to pay 2 more than its value." },
    city: { name: "Constanti, Technology Hub", image: "/assets/gauntlet/factions/bizi/constanti-technology-hub.webp", text: "Each turn, your first two attacks after the first that have a different suit from your previous attack get +1 value." }
  },
  voltari: {
    id: "voltari",
    name: "Voltari",
    cardImage: "/assets/gauntlet/constructed/bizi/bizi-voltaric-ultimatum.webp",
    artDirection: { silhouette: "Monumental architectural machines, procession lines, gliders, and exposed storm reactors", materials: "Gilded structural metal, dark ceramic joints, and electric-blue conduit light", motifs: "Organized energy transfer, nested systems, precise apertures, and visible power routing", guardrail: "Keep every machine readable as a component of a larger system; avoid generic humanoid robots." },
    commander: { name: "Stormlord Veyra", image: "/assets/gauntlet/constructed/bizi/bizi-voltaric-ultimatum.webp", text: "Playable identity: arrange exact printed values into efficient conduit sequences while preserving independent command." },
    general: { name: "Warden Kryos", image: "/assets/gauntlet/constructed/bizi/bizi-voltaric-ultimatum.webp", text: "Playable identity: redirect effort between isolated systems and decide who retains agency over each optimization." },
    city: { name: "Voltara Skyhold", image: "/assets/gauntlet/constructed/bizi/bizi-voltaric-ultimatum.webp", text: "Storm power, defensive anchors, and local shutdown keys keep the network accountable." }
  },
  zynarth: {
    id: "zynarth",
    name: "Zynarth",
    draftRules: true,
    cardImage: "/assets/gauntlet/factions/zynarth/brood-nest.webp",
    artDirection: { silhouette: "Coordinated swarms, protective queens, egg chambers, and bodies specialized for a shared task", materials: "Dark chitin, amber membranes, wet stone, resin, and recycled biomass", motifs: "Consumption becoming growth, nested broods, molting layers, and living architecture", guardrail: "Show intelligence through coordinated ecology, not human expressions or interchangeable insect-monster imagery." },
    commander: { name: "Broodmother Zalara", image: "/assets/gauntlet/factions/zynarth/broodmother-zalara.webp", text: "At the start of your turn, create an Egg in an empty lane. Once per turn, hatch an Egg into a Worker, Soldier, or Guard." },
    general: { id: "klar", name: "K'Lar, Biomass Keeper", image: "/assets/gauntlet/factions/zynarth/klar-biomass-keeper.webp", text: "Once per turn, sacrifice two Underlings you control to draw one card." },
    city: { name: "Brood Nest", image: "/assets/gauntlet/factions/zynarth/brood-nest.webp", text: "The first time you hatch each turn, you may hatch a second Egg into a Worker." }
  },
  "astral-vanguard": {
    id: "astral-vanguard",
    name: "Astral Vanguard",
    draftRules: true,
    cardImage: "/assets/gauntlet/factions/astral-vanguard/vanguard-outpost.webp",
    artDirection: { silhouette: "Human explorers in worn industrial armor, practical spacecraft, field drones, and modular outposts", materials: "Scuffed steel, fabric seals, repair patches, glass, and restrained orange markings", motifs: "Hybrid systems, improvised connections, expedition labels, and visible repairs", guardrail: "Keep their technology powerful but tangible: equipment is maintained, damaged, adapted, and carried by people." },
    commander: { name: "High Marshal Alden", image: "/assets/gauntlet/factions/astral-vanguard/high-marshal-alden.webp", text: "Once per turn, deploy the top card of your deck to an empty lane if it is a Servitor with printed value 3 or less." },
    general: { id: "myra-cross", name: "Sergeant Myra Cross", image: "/assets/gauntlet/factions/astral-vanguard/sergeant-myra-cross.webp", text: "Once per turn, put a card from your hand on top of your deck. Your next payment this turn gets +2 value." },
    city: { name: "Vanguard Outpost", image: "/assets/gauntlet/factions/astral-vanguard/vanguard-outpost.webp", text: "Whenever a Servitor enters one of your lanes directly from your deck, it gets +1 value until end of turn." }
  },
  xendra: {
    id: "xendra",
    name: "XenDra",
    cardImage: "/assets/gauntlet/bizi-card.webp",
    artDirection: { silhouette: "Suspended shadows, fragmented masks, impossible anatomy, eclipses, and deliberate empty space", materials: "Lightless void, fractured pale surfaces, smoke without a source, and edges that disagree", motifs: "Altered perception, missing context, overlapping aspects, and absence behaving like a presence", guardrail: "Porcelain-like masks are a prototype visual option, not settled canon; preserve ambiguity and avoid a single fixed species design." },
    commander: { name: "Elias Varen, Final Conduit", image: "/assets/gauntlet/rumin-card.webp", text: "Playable identity: change suits and perspectives until apparently fixed values reveal another aspect." },
    general: { name: "Syllith, the Echoing Child", image: "/assets/gauntlet/sheen-card.webp", text: "Playable identity: repeat and reinterpret ordinary actions as memories, echoes, and unreliable predictions." },
    city: { name: "The Deep Currents", image: "/assets/gauntlet/frumo-card.webp", text: "The battlefield presents several true aspects of the same event without promising which one will endure." }
  },
  morphlings: {
    id: "morphlings",
    name: "The Continuants",
    setId: "convergence",
    draftRules: true,
    cardImage: "/assets/gauntlet/morphlings-emblem.svg",
    artDirection: { silhouette: "Grotesquely transformed former Astral Vanguard humans: asymmetrical limbs, misplaced vestigial features, fused equipment, split jaws, faceted eyes, and insectile or amphibious adaptations interrupt recognizable human posture and identity", materials: "Wet translucent tissue, scarred chitin, stretched membranes, mismatched organs, refracted fluids, laboratory restraints, and Vanguard armor permanently grown into living bodies", motifs: "Test Subject numbers crossed out by human names, medical quarantine markings, broken containment glass, tragic remnants, forced exile, and painful forms becoming survivable", guardrail: "Make the body horror immediate and unsettling while preserving the person's humanity through voice, posture, keepsakes, and recognizable equipment. Their hope comes from mutual care and agency, not from making their bodies beautiful or harmless." },
    commander: { name: "Captain Ilyra Vale, Keeper of the First Shape", image: "/assets/gauntlet/morphlings-emblem.svg", text: "A grotesquely transformed former Astral Vanguard test subject whose fused uniform and remembered oath make her humanity undeniable. Build Continuity by adapting to changing attacks and resilient blocks. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2." },
    general: { id: "tessan", name: "Dr. Alden Voss, Witness of Continuity", image: "/assets/gauntlet/morphlings-emblem.svg", text: "The researcher who exposed the laboratory and recognized every transformed subject as the same human person. Spades adapt, Hearts shelter, Diamonds remember, and Clubs become together; every changed form has a role without becoming compulsory." },
    city: { name: "The Refuge of Returning Light", image: "/assets/gauntlet/morphlings-emblem.svg", text: "Built on an abandoned station after Vanguard planets refused the escaped Test Subjects entry. Continuity persists between turns, and the Refuge recognizes personhood where quarantine law saw only contamination." }
  }
};

Object.assign(factionsData, FRONTIER_FACTIONS);

factionsData.mekan.general = factionsData.mekan.generals.find((entry) => entry.id === "monti");
factionsData.jali.general = factionsData.jali.generals[0];
factionsData.gracus.general = factionsData.gracus.generals[0];
factionsData.indela.general = factionsData.indela.generals[0];
const factionInteractionVoiceAssets = require("./factionInteractionVoiceAssets.json");
function entityVoiceStyle(factionId, role, entityName) {
  const seed = `${factionId}:${role}:${entityName || role}`;
  let hash = 2166136261;
  for (const character of seed) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const normalized = (hash >>> 0) / 0xffffffff;
  const roleOffset = role === "city" ? -0.05 : role === "general" ? 0.04 : 0;
  return Object.freeze({
    id: seed.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    playbackRate: Number(Math.max(0.84, Math.min(1.16, 0.94 + normalized * 0.12 + roleOffset)).toFixed(3)),
    volume: Number((role === "city" ? 0.74 : 0.92).toFixed(2))
  });
}

function decorateGeneral(factionId, general, quoteSet, audio) {
  if (!general) return;
  const generalKey = general.id || "default";
  general.interactionQuotes = quoteSet?.generals?.[generalKey] || quoteSet?.general || [GENERAL_CLICK_ANNOUNCEMENTS[factionId] || "The general is ready."];
  general.clickedAnnouncement = general.interactionQuotes[0];
  general.voiceStyle = entityVoiceStyle(factionId, "general", general.name);
  general.voiceIdentity = `${general.name} · ${factionId} general`;
  if (audio) general.clickedAudio = audio;
}

for (const [factionId, announcements] of Object.entries(COMMANDER_ANNOUNCEMENTS)) {
  const quoteSet = FACTION_INTERACTION_QUOTES[factionId] || {};
  factionsData[factionId].commander.announcements = announcements;
  factionsData[factionId].commander.interactionQuotes = quoteSet.commander || [announcements.clicked];
  factionsData[factionId].commander.voiceProfile = COMMANDER_VOICE_PROFILES[factionId];
  factionsData[factionId].commander.voiceHints = COMMANDER_VOICE_HINTS[factionId];
  factionsData[factionId].commander.voiceStyle = entityVoiceStyle(factionId, "commander", factionsData[factionId].commander.name);
  factionsData[factionId].commander.voiceIdentity = `${factionsData[factionId].commander.name} · ${factionId} commander`;
  const generatedAudio = factionInteractionVoiceAssets.factions?.[factionId];
  const announcementAudio = generatedAudio?.commander || COMMANDER_ANNOUNCEMENT_AUDIO[factionId];
  if (announcementAudio) factionsData[factionId].commander.announcementAudio = announcementAudio;
  const generalAudio = generatedAudio?.general?.clicked || GENERAL_CLICK_AUDIO[factionId];
  if (factionsData[factionId].generals?.length) {
    for (const general of factionsData[factionId].generals) decorateGeneral(factionId, general, quoteSet, generalAudio);
  } else {
    decorateGeneral(factionId, factionsData[factionId].general, quoteSet, generalAudio);
  }
  if (factionsData[factionId].city) {
    factionsData[factionId].city.interactionQuotes = quoteSet.city || [`${factionsData[factionId].city.name} stands ready.`];
    factionsData[factionId].city.clickedAnnouncement = factionsData[factionId].city.interactionQuotes[0];
    factionsData[factionId].city.clickedSound = CITY_CLICK_SOUND;
    factionsData[factionId].city.voiceStyle = entityVoiceStyle(factionId, "city", factionsData[factionId].city.name);
    factionsData[factionId].city.voiceIdentity = `${factionsData[factionId].city.name} · ${factionId} city`;
  }
}

function listFactions() {
  return ["rumin", "sheen", "frumo", "bizi", "mekan", "jali", "gracus", "indela", "ingles", "mercaw", "mtano", "russo", "khevar", "vardun", "qhantari", "sahravi", "intari", "thalassari", "zynarth", "astral-vanguard", "voltari", "xendra", "morphlings"].map((id) => factionsData[id]);
}

function getFactionById(id, generalId) {
  const faction = factionsData[id];
  if (!faction) return null;
  if (!generalId) return faction;
  if (!faction.generals) return faction.general?.id === generalId ? faction : null;
  const general = faction.generals.find((entry) => entry.id === generalId);
  return general ? { ...faction, general } : null;
}

const campaignChapters = {
  rumin: [
    { id: "brothers-of-destiny", playableName: "Rolmus", opponentName: "Remex", title: "Brothers of Destiny", story: "Two brothers found Rumie together, then clash over whether trade or conquest will define the city.", dialogue: ["Narrator: Before Rumie was an empire, it was an argument between two brothers.", "Rolmus: Trade builds cities. Trust builds roads.", "Remex: Roads invite armies unless walls come first.", "Rolmus: Then let Rumie be more than fear.", "Remex: Or let it survive long enough to become anything at all."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch01-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch01-before-02-rolmus.mp3", "/assets/gauntlet/voices/rumin-ch01-before-03-remex.mp3", "/assets/gauntlet/voices/rumin-ch01-before-04-rolmus.mp3", "/assets/gauntlet/voices/rumin-ch01-before-05-remex.mp3"], endDialogue: ["Narrator: Rolmus wins the first battle for Rumie's soul, but Remex's warning does not die.", "Rolmus: The first stones will be markets, not barracks.", "Remex: And when raiders come?", "Rolmus: Then we will defend what we built.", "Remex: No, brother. One day you will build because you learned to defend."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch01-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch01-after-02-rolmus.mp3", "/assets/gauntlet/voices/rumin-ch01-after-03-remex.mp3", "/assets/gauntlet/voices/rumin-ch01-after-04-rolmus.mp3", "/assets/gauntlet/voices/rumin-ch01-after-05-remex.mp3"] },
    { id: "the-republic", playableName: "The Senate Guard", opponentName: "Tribune Marcell", title: "The Republic", story: "Generations pass. Rumie grows wealthy, but corrupt senators, banks, runes, and legions begin shaping a fragile republic.", dialogue: ["Narrator: Generations later, Rumie calls itself a republic, but gold has begun to vote louder than citizens.", "Senator: The Republic endures because it is slow.", "Tribune Marcell: Slow things are easy to buy.", "Young Kaiser: Then someone must become too expensive to own.", "Senator: Careful, boy. Men who speak that way become useful or dangerous."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch02-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch02-before-02-senator.mp3", "/assets/gauntlet/voices/rumin-ch02-before-03-marcell.mp3", "/assets/gauntlet/voices/rumin-ch02-before-04-young-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch02-before-05-senator.mp3"], endDialogue: ["Narrator: The Republic survives, but its sickness has been named aloud.", "Tribune Marcell: You think exposing rot makes you clean?", "Young Kaiser: No. It means the people can smell it too.", "Senator: You have made enemies today.", "Young Kaiser: Good. Then I know where to begin."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch02-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch02-after-02-marcell.mp3", "/assets/gauntlet/voices/rumin-ch02-after-03-young-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch02-after-04-senator.mp3", "/assets/gauntlet/voices/rumin-ch02-after-05-young-kaiser.mp3"] },
    { id: "the-jewel", playableName: "Kaiser", opponentName: "Corrupt Governor Severan", title: "The Jewel", story: "Kaiser rises as a beloved officer who walks among workers, pays debts, and exposes a governor protected by the aristocracy.", dialogue: ["Narrator: Kaiser rises as a soldier of the people, paying debts the Senate pretends not to see.", "Severan: You mistake popularity for authority.", "Kaiser: No. I mistake theft for treason.", "Severan: The people cheer anyone who promises them bread.", "Kaiser: Then perhaps you should have fed them."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch03-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch03-before-02-severan.mp3", "/assets/gauntlet/voices/rumin-ch03-before-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch03-before-04-severan.mp3", "/assets/gauntlet/voices/rumin-ch03-before-05-kaiser.mp3"], endDialogue: ["Narrator: Severan falls, and Kaiser becomes the Jewel of Rumie.", "Crowd: Kaiser! Kaiser! Kaiser!", "Severan: They will love you until you ask something of them.", "Kaiser: Then I will ask only what Rumie needs.", "Severan: That is how every tyrant introduces himself."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch03-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch03-after-02-crowd.mp3", "/assets/gauntlet/voices/rumin-ch03-after-03-severan.mp3", "/assets/gauntlet/voices/rumin-ch03-after-04-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch03-after-05-severan.mp3"] },
    { id: "gaulic-wars", playableName: "Kaiser", opponentName: "Gaulic Warchief Vercan", title: "The Gaulic Wars", story: "Northern tribes unite against Rumie. Kaiser turns frontier war into fame, wealth, and open trade routes.", dialogue: ["Narrator: The northern frontier burns, and Kaiser marches toward the war that will make his name too large for the Senate.", "Vercan: Your roads end here, jewel prince.", "Kaiser: Roads do not end. They arrive.", "Vercan: Then arrive with steel.", "Kaiser: I brought more than steel. I brought Rumie."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch04-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch04-before-02-vercan.mp3", "/assets/gauntlet/voices/rumin-ch04-before-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch04-before-04-vercan.mp3", "/assets/gauntlet/voices/rumin-ch04-before-05-kaiser.mp3"], endDialogue: ["Narrator: The frontier opens, and Kaiser returns with veterans, wealth, and a legend the Senate cannot easily command.", "Vercan: You win land. You do not win memory.", "Kaiser: Memory follows roads too.", "Vercan: Then one day your empire will remember every place it wounded.", "Kaiser: And every place it raised from ruin."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch04-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch04-after-02-vercan.mp3", "/assets/gauntlet/voices/rumin-ch04-after-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch04-after-04-vercan.mp3", "/assets/gauntlet/voices/rumin-ch04-after-05-kaiser.mp3"] },
    { id: "three-runes", playableName: "Kaiser", opponentName: "Ancient Rune Guardian", title: "The Three Runes", story: "Kaiser discovers vaults of Strength, Protection, and Experience, then begins binding sacred runes to the legions.", dialogue: ["Narrator: Beneath conquered lands, Kaiser finds vaults older than Rumie itself.", "Guardian: Strength without wisdom breaks itself.", "Kaiser: Then I will take wisdom too.", "Guardian: All conquerors say that before the vault closes.", "Kaiser: I am not here to conquer the runes. I am here to make Rumie worthy of them."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch05-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch05-before-02-guardian.mp3", "/assets/gauntlet/voices/rumin-ch05-before-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch05-before-04-guardian.mp3", "/assets/gauntlet/voices/rumin-ch05-before-05-kaiser.mp3"], endDialogue: ["Narrator: The runes answer Kaiser, and Rumie's legions become more than soldiers.", "Guardian: You have taken Strength. You have taken Protection. You have taken Experience.", "Kaiser: Then Rumie will endure.", "Guardian: No. Rumie will become harder to kill.", "Kaiser: For an empire, that may be the same thing."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch05-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch05-after-02-guardian.mp3", "/assets/gauntlet/voices/rumin-ch05-after-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch05-after-04-guardian.mp3", "/assets/gauntlet/voices/rumin-ch05-after-05-kaiser.mp3"] },
    { id: "first-empire-bank", playableName: "Kaiser", opponentName: "Market Collapse", title: "The First Empire Bank", story: "Kaiser returns to build roads, grain systems, public works, and banking reforms while saboteurs try to break Rumie's markets.", dialogue: ["Narrator: Kaiser turns from conquest to reform, but money resists command as fiercely as armies do.", "Merchant: The city eats because credit moves.", "Brutus: And if one man commands the credit?", "Kaiser: Then one man answers if the people starve.", "Brutus: Or one man decides who deserves bread."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch06-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch06-before-02-merchant.mp3", "/assets/gauntlet/voices/rumin-ch06-before-03-brutus.mp3", "/assets/gauntlet/voices/rumin-ch06-before-04-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch06-before-05-brutus.mp3"], endDialogue: ["Narrator: The markets hold, and the people begin trusting Kaiser more than the Republic itself.", "Merchant: The grain arrives. The banks open. The streets are calm.", "Brutus: Calm is not the same as free.", "Kaiser: Hunger is not freedom either.", "Brutus: No. But a fed people may still wake in chains."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch06-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch06-after-02-merchant.mp3", "/assets/gauntlet/voices/rumin-ch06-after-03-brutus.mp3", "/assets/gauntlet/voices/rumin-ch06-after-04-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch06-after-05-brutus.mp3"] },
    { id: "the-crossing", playableName: "Kaiser", opponentName: "Senate General Cassius", title: "The Crossing", story: "The Senate orders Kaiser to surrender command. Brutus pleads for restraint, but Kaiser marches and civil war begins.", dialogue: ["Narrator: The Senate orders Kaiser to surrender command. Between law and loyalty, Rumie holds its breath.", "Brutus: Kaiser, do not do this.", "Kaiser: If I surrender, Rumie returns to corruption.", "Brutus: Then save the Republic.", "Kaiser: I intend to.", "Brutus: You cannot save a thing by standing above it."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch07-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch07-before-02-brutus.mp3", "/assets/gauntlet/voices/rumin-ch07-before-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch07-before-04-brutus.mp3", "/assets/gauntlet/voices/rumin-ch07-before-05-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch07-before-06-brutus.mp3"], endDialogue: ["Narrator: Kaiser crosses the line, and the Republic becomes a battlefield.", "Cassius: You have declared war on Rumie.", "Kaiser: I have declared war on the men who sold it.", "Brutus: You crossed with soldiers, not arguments.", "Kaiser: Arguments failed the hungry. Soldiers will not."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch07-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch07-after-02-cassius.mp3", "/assets/gauntlet/voices/rumin-ch07-after-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch07-after-04-brutus.mp3", "/assets/gauntlet/voices/rumin-ch07-after-05-kaiser.mp3"] },
    { id: "last-republic", playableName: "Kaiser", opponentName: "Brutus", title: "The Last Republic", story: "Rumie burns as legions and senators collide. Kaiser wins the city, but Brutus survives the fall of the old order.", dialogue: ["Narrator: The old order makes its final stand, and Brutus faces the man he once hoped would save it.", "Brutus: You have saved Rumie by conquering it.", "Kaiser: I have saved Rumie from men who sold it.", "Brutus: Then we are both traitors.", "Kaiser: Perhaps. But only one of us is still useful."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch08-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch08-before-02-brutus.mp3", "/assets/gauntlet/voices/rumin-ch08-before-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch08-before-04-brutus.mp3", "/assets/gauntlet/voices/rumin-ch08-before-05-kaiser.mp3"], endDialogue: ["Narrator: The Republic still speaks, but it no longer rules.", "Brutus: Listen to the silence after victory.", "Kaiser: I hear rebuilding.", "Brutus: I hear fear learning to applaud.", "Kaiser: Then teach it courage, Brutus. Do not ask me to restore cowardice."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch08-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch08-after-02-brutus.mp3", "/assets/gauntlet/voices/rumin-ch08-after-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch08-after-04-brutus.mp3", "/assets/gauntlet/voices/rumin-ch08-after-05-kaiser.mp3"] },
    { id: "emperor-of-gold", playableName: "Kaiser", opponentName: "Rebel Senate Coalition", title: "Emperor of Gold", story: "At Kaiser's peak, roads, banks, and legions flourish, but prisoners, taxes, and central rule make citizens question the jewel.", dialogue: ["Narrator: Rumie prospers beneath Kaiser, but gold can gild a cage as easily as a crown.", "Senator: Prosperity is not freedom.", "Kaiser: Freedom without bread is a slogan.", "Brutus: And bread without law is obedience.", "Kaiser: Law failed when it served only those who could purchase it."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch09-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch09-before-02-senator.mp3", "/assets/gauntlet/voices/rumin-ch09-before-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch09-before-04-brutus.mp3", "/assets/gauntlet/voices/rumin-ch09-before-05-kaiser.mp3"], endDialogue: ["Narrator: Kaiser reaches the height of power, and Rumie begins to wonder whether rescue has become rule.", "Senator: The roads are full. The banks are strong. The prisons are fuller.", "Kaiser: Order has a cost.", "Brutus: You once called that cost theft.", "Kaiser: I was younger then.", "Brutus: No. You were clearer."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch09-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch09-after-02-senator.mp3", "/assets/gauntlet/voices/rumin-ch09-after-03-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch09-after-04-brutus.mp3", "/assets/gauntlet/voices/rumin-ch09-after-05-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch09-after-06-brutus.mp3"] },
    { id: "ides-of-rumie", playableName: "Kaiser", opponentName: "Brutus and the Conspirators", title: "The Ides of Rumie", story: "Kaiser stabilizes the empire, yet the conspiracy reaches the Senate floor. This chapter frames the tragedy more than the victory.", dialogue: ["Narrator: The conspiracy reaches the Senate floor, where gratitude, fear, and betrayal wear the same robes.", "Kaiser: You too, Brutus?", "Brutus: I do this for Rumie.", "Kaiser: No. You do it because Rumie no longer needs you.", "Brutus: I do it because Rumie should need no one man."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch10-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch10-before-02-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch10-before-03-brutus.mp3", "/assets/gauntlet/voices/rumin-ch10-before-04-kaiser.mp3", "/assets/gauntlet/voices/rumin-ch10-before-05-brutus.mp3"], endDialogue: ["Narrator: Kaiser falls, but the empire does not. His killers destroy the man and preserve the myth.", "Brutus: It is done.", "Conspirator: Then why are they not cheering?", "Brutus: Because they loved him.", "Conspirator: And now?", "Brutus: Now they will remember him better than he was."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch10-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch10-after-02-brutus.mp3", "/assets/gauntlet/voices/rumin-ch10-after-03-conspirator.mp3", "/assets/gauntlet/voices/rumin-ch10-after-04-brutus.mp3", "/assets/gauntlet/voices/rumin-ch10-after-05-conspirator.mp3", "/assets/gauntlet/voices/rumin-ch10-after-06-brutus.mp3"] },
    { id: "war-of-successors", playableName: "Bobei", opponentName: "Brutus", title: "War of the Successors", story: "After Kaiser dies, Bobei seeks vengeance while Brutus tries to restore the Republic from the ruins.", dialogue: ["Narrator: Kaiser's death leaves Rumie with grief, ambition, and armies looking for a name to follow.", "Bobei: You killed a man and woke an empire.", "Brutus: I killed a tyrant.", "Bobei: Then why does Rumie weep?", "Brutus: Because grief is easier than liberty."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch11-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch11-before-02-bobei.mp3", "/assets/gauntlet/voices/rumin-ch11-before-03-brutus.mp3", "/assets/gauntlet/voices/rumin-ch11-before-04-bobei.mp3", "/assets/gauntlet/voices/rumin-ch11-before-05-brutus.mp3"], endDialogue: ["Narrator: Brutus loses the future, and the Republic becomes a memory carried by the empire that replaces it.", "Brutus: I wanted Rumie to stand without a master.", "Bobei: You left it leaderless in a storm.", "Brutus: And you would give it another master?", "Bobei: I would give it an heir.", "Brutus: Then Kaiser wins, even dead."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch11-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch11-after-02-brutus.mp3", "/assets/gauntlet/voices/rumin-ch11-after-03-bobei.mp3", "/assets/gauntlet/voices/rumin-ch11-after-04-brutus.mp3", "/assets/gauntlet/voices/rumin-ch11-after-05-bobei.mp3", "/assets/gauntlet/voices/rumin-ch11-after-06-brutus.mp3"] },
    { id: "first-emperor", playableName: "Augustus", opponentName: "Bobei the Great", title: "The First Emperor", story: "Augustus defeats Bobei, keeps the bank, legions, and rune program, restores Senate traditions, and leaves Rumie with an empire wearing republican robes.", dialogue: ["Narrator: Augustus and Bobei clash over Kaiser's legacy: vengeance or settlement, sword or law.", "Bobei: I was Kaiser's sword.", "Augustus: And I will be his law.", "Bobei: Law without fire is parchment.", "Augustus: Fire without law is only smoke.", "Old Senator: Perhaps the better question is whether Rumie could have survived without him."], dialogueAudio: ["/assets/gauntlet/voices/rumin-ch12-before-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch12-before-02-bobei.mp3", "/assets/gauntlet/voices/rumin-ch12-before-03-augustus.mp3", "/assets/gauntlet/voices/rumin-ch12-before-04-bobei.mp3", "/assets/gauntlet/voices/rumin-ch12-before-05-augustus.mp3", "/assets/gauntlet/voices/rumin-ch12-before-06-senator.mp3"], endDialogue: ["Narrator: Augustus wins. The Senate returns in ceremony, the empire remains in fact, and Rumie learns to call obedience tradition.", "Bobei: You kept the Senate's masks.", "Augustus: People fear naked power.", "Old Senator: And what should we call this new arrangement?", "Augustus: Peace.", "Bobei: Empire.", "Augustus: In Rumie, they will learn to mean the same thing."], endDialogueAudio: ["/assets/gauntlet/voices/rumin-ch12-after-01-narrator.mp3", "/assets/gauntlet/voices/rumin-ch12-after-02-bobei.mp3", "/assets/gauntlet/voices/rumin-ch12-after-03-augustus.mp3", "/assets/gauntlet/voices/rumin-ch12-after-04-senator.mp3", "/assets/gauntlet/voices/rumin-ch12-after-05-augustus.mp3", "/assets/gauntlet/voices/rumin-ch12-after-06-bobei.mp3", "/assets/gauntlet/voices/rumin-ch12-after-07-augustus.mp3"] }
  ],
  sheen: [
    { id: "iron-roots", playableName: "Leafen Gao", opponentName: "Emperor Blackthorn", title: "The Iron Roots", story: "On the living homeworld Gao, the Obsidian Lords drain sentient forests through Iron Root outposts while caretaker Leafen Gao builds a coalition among starving villages.", dialogue: ["Narrator: Before Beli had a crown, the Obsidian Lords taught the forest to starve.", "Leafen Gao: A root that drinks everything is not a root. It is a chain.", "Blackthorn: Chains hold kingdoms together.", "Leafen Gao: Then the forest will break yours.", "Blackthorn: Break a chain, rebel, and you will learn how much it was holding back."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch01-before-01-narrator.mp3", "/assets/gauntlet/voices/sheen-ch01-before-02-leafen-gao.mp3", "/assets/gauntlet/voices/sheen-ch01-before-03-blackthorn.mp3", "/assets/gauntlet/voices/sheen-ch01-before-04-leafen-gao.mp3", "/assets/gauntlet/voices/sheen-ch01-before-05-blackthorn.mp3"], endDialogue: ["Narrator: The first Iron Root falls, and the villages remember that hunger can become courage.", "Leafen Gao: Take the grain. Share it before nightfall.", "Blackthorn: You have fed one valley and doomed ten more.", "Leafen Gao: No. I have shown ten valleys where to begin.", "Blackthorn: Then I will teach them what rebellion costs."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch01-after-01-narrator.mp3", "/assets/gauntlet/voices/sheen-ch01-after-02-leafen-gao.mp3", "/assets/gauntlet/voices/sheen-ch01-after-03-blackthorn.mp3", "/assets/gauntlet/voices/sheen-ch01-after-04-leafen-gao.mp3", "/assets/gauntlet/voices/sheen-ch01-after-05-blackthorn.mp3"] },
    { id: "verdant-uprising", playableName: "Leafen Gao and Hushan", opponentName: "The Thorn Guard Commanders", title: "The Verdant Uprising", story: "Hushan joins Leafen as the rebellion spreads against Ironbark, Thornclaw, and Rootlash.", dialogue: ["Narrator: Word of Leafen's victory moves faster than soldiers, and Hushan brings disciplined roots to wild hope.", "Hushan: They say this rebellion is doomed.", "Leafen Gao: Seeds are buried before they rise.", "Ironbark: Then we will salt the soil.", "Hushan: Salt washes away. Roots remember water."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch02-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch02-before-02-hushan.mp3","/assets/gauntlet/voices/sheen-ch02-before-03-leafen-gao.mp3","/assets/gauntlet/voices/sheen-ch02-before-04-ironbark.mp3","/assets/gauntlet/voices/sheen-ch02-before-05-hushan.mp3"], endDialogue: ["Narrator: Thorn Guard banners fall in three valleys, and the uprising becomes a map.", "Ironbark: You cannot command forests with songs.", "Leafen Gao: No. But songs tell forests when to move.", "Hushan: We do not need every tree to fight. Only enough to make the tyrant afraid of shade.", "Ironbark: Then shade will burn."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch02-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch02-after-02-ironbark.mp3","/assets/gauntlet/voices/sheen-ch02-after-03-leafen-gao.mp3","/assets/gauntlet/voices/sheen-ch02-after-04-hushan.mp3","/assets/gauntlet/voices/sheen-ch02-after-05-ironbark.mp3"] },
    { id: "obsidian-throne", playableName: "Leafen Gao, Hushan, and Leshan", opponentName: "Blackthorn, Lord of Iron", title: "Fall of the Obsidian Throne", story: "Leshan and Dowan collapse the Iron Roots themselves, forcing Blackthorn into one last monstrous stand.", dialogue: ["Narrator: Leshan and Dowan find the hidden roots beneath Blackthorn's throne, where every stolen harvest has been counted.", "Leshan: Strike the root, not the branch.", "Blackthorn: I am the root.", "Leafen Gao: Then fall with it.", "Blackthorn: Without me, the forest will devour itself."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch03-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch03-before-02-leshan.mp3","/assets/gauntlet/voices/sheen-ch03-before-03-blackthorn.mp3","/assets/gauntlet/voices/sheen-ch03-before-04-leafen-gao.mp3","/assets/gauntlet/voices/sheen-ch03-before-05-blackthorn.mp3"], endDialogue: ["Narrator: Blackthorn falls, and the Obsidian Throne cracks like winter bark.", "Leafen Gao: No lord will drink the forest dry again.", "Leshan: Then we must become more than rebels.", "Hushan: Rebellion cuts. A kingdom must heal.", "Leafen Gao: Then we begin with living soil, not stone."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch03-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch03-after-02-leafen-gao.mp3","/assets/gauntlet/voices/sheen-ch03-after-03-leshan.mp3","/assets/gauntlet/voices/sheen-ch03-after-04-hushan.mp3",null] },
    { id: "beli-living-city", playableName: "Leafen Gao", opponentName: "The Great Blight", title: "Beli, Living City", story: "The Sheen rebuild, found Beli, and begin the Root Network while a natural blight threatens the new kingdom.", dialogue: ["Narrator: The Sheen found Beli as a city grown from oath, root, and shelter.", "Leafen Gao: We won a forest. Now we must make it a home.", "Reane: Homes are grown, not declared.", "The Great Blight: All growth returns to hunger.", "Leafen Gao: Then hunger will find us planted together."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch04-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch04-before-02-leafen-gao.mp3","/assets/gauntlet/voices/sheen-ch04-before-03-reane.mp3","/assets/gauntlet/voices/sheen-ch04-before-04-great-blight.mp3","/assets/gauntlet/voices/sheen-ch04-before-05-leafen-gao.mp3"], endDialogue: ["Narrator: Beli survives its first sickness, and the city learns that care can be a defense.", "Reane: The blight did not vanish. It retreated.", "Leafen Gao: Then we watch the soil.", "The Great Blight: Watch. Worry. Wither. I am patient.", "Reane: So are forests."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch04-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch04-after-02-reane.mp3","/assets/gauntlet/voices/sheen-ch04-after-03-leafen-gao.mp3","/assets/gauntlet/voices/sheen-ch04-after-04-great-blight.mp3","/assets/gauntlet/voices/sheen-ch04-after-05-reane.mp3"] },
    { id: "root-network", playableName: "Bark Xin and Dowan", opponentName: "The Ash Serpent", title: "The Root Network", story: "Dowan expands Sheen botanical science with barriers, shields, greenhouses, and trade routes, but the Ash Serpent burns the nodes.", dialogue: ["Narrator: Dowan begins the Root Network, binding distant shelters through living paths beneath the earth.", "Dowan: The network must bend before it spreads.", "Bark Xin: And if fire follows the roots?", "Dowan: Then we teach roots to carry rain.", "Ash Serpent: Rain becomes steam. Roots become smoke."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch05-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch05-before-02-dowan.mp3","/assets/gauntlet/voices/sheen-ch05-before-03-bark-xin.mp3","/assets/gauntlet/voices/sheen-ch05-before-04-dowan.mp3","/assets/gauntlet/voices/sheen-ch05-before-05-ash-serpent.mp3"], endDialogue: ["Narrator: The first firebreak blooms, and the Root Network learns to survive attack.", "Bark Xin: The burned nodes are already budding.", "Dowan: A network is not one root. That is why it lives.", "Ash Serpent: I will find the heart.", "Dowan: You misunderstand us. We are learning not to have one."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch05-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch05-after-02-bark-xin.mp3","/assets/gauntlet/voices/sheen-ch05-after-03-dowan.mp3","/assets/gauntlet/voices/sheen-ch05-after-04-ash-serpent.mp3","/assets/gauntlet/voices/sheen-ch05-after-05-dowan.mp3"] },
    { id: "blooming-age", playableName: "Reane and Hushan", opponentName: "The Drought King", title: "The Blooming Age", story: "The Sheen enter a golden age of shelters, retreats, springs, and living greenhouses as a desert warlord tests the border.", dialogue: ["Narrator: Beli enters its blooming age, and prosperity spreads through shelters, springs, and greenhouses.", "Reane: Prosperity is not how much we store. It is how much survives winter.", "Drought King: I bring a longer winter.", "Hushan: Then we bring deeper roots.", "Drought King: Roots crack when the world forgets rain."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch06-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch06-before-02-reane.mp3","/assets/gauntlet/voices/sheen-ch06-before-03-drought-king.mp3","/assets/gauntlet/voices/sheen-ch06-before-04-hushan.mp3","/assets/gauntlet/voices/sheen-ch06-before-05-drought-king.mp3"], endDialogue: ["Narrator: The Drought King's army breaks at the living springs, and Beli's borders flower instead of harden.", "Reane: Water belongs to need, not conquest.", "Hushan: The border villages will have reservoirs by autumn.", "Drought King: Mercy makes soft kingdoms.", "Reane: Mercy made this one hard to kill."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch06-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch06-after-02-reane.mp3","/assets/gauntlet/voices/sheen-ch06-after-03-hushan.mp3","/assets/gauntlet/voices/sheen-ch06-after-04-drought-king.mp3","/assets/gauntlet/voices/sheen-ch06-after-05-reane.mp3"] },
    { id: "court-of-blossoms", playableName: "Den", opponentName: "Minister Hollowvine", title: "The Court of Blossoms", story: "Political factions emerge in Beli as Den tries to preserve stability while Aime and Tang rise through the court.", dialogue: ["Narrator: In peace, Beli grows a court, and every blossom learns the shadow of ambition.", "Den: A court can rot while every garden blooms.", "Hollowvine: Rot feeds the next garden.", "Den: Not while I still prune.", "Hollowvine: Prune too much and you become the knife, not the gardener."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch07-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch07-before-02-den.mp3","/assets/gauntlet/voices/sheen-ch07-before-03-hollowvine.mp3","/assets/gauntlet/voices/sheen-ch07-before-04-den.mp3","/assets/gauntlet/voices/sheen-ch07-before-05-hollowvine.mp3"], endDialogue: ["Narrator: Hollowvine is exposed, but the Court of Blossoms has learned how quietly poison travels.", "Den: Remove his seal. Leave his records.", "Hollowvine: You will read them and find half the court inside.", "Den: Then half the court will answer.", "Hollowvine: Careful, Den. Roots tangle below every throne."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch07-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch07-after-02-den.mp3","/assets/gauntlet/voices/sheen-ch07-after-03-hollowvine.mp3","/assets/gauntlet/voices/sheen-ch07-after-04-den.mp3","/assets/gauntlet/voices/sheen-ch07-after-05-hollowvine.mp3"] },
    { id: "the-reformer", playableName: "Tang", opponentName: "Lord Goldroot", title: "The Reformer", story: "Tang sees inequality and stagnation, introduces reforms that truly help, and wins sympathy against corrupt nobles.", dialogue: ["Narrator: Tang rises from the court with reform in his hands and anger beneath his patience.", "Tang: Tradition has become a fence around empty soil.", "Goldroot: Empty soil is still mine.", "Tang: Not after the roots remember the poor.", "Goldroot: The poor need shade, not power."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch08-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch08-before-02-tang.mp3","/assets/gauntlet/voices/sheen-ch08-before-03-goldroot.mp3","/assets/gauntlet/voices/sheen-ch08-before-04-tang.mp3","/assets/gauntlet/voices/sheen-ch08-before-05-goldroot.mp3"], endDialogue: ["Narrator: Goldroot's estates open, and Tang becomes the voice of those Beli forgot.", "Tang: Every storehouse will answer to the hunger around it.", "Goldroot: You call seizure justice because applause makes it warm.", "Tang: I call it justice because children will eat tonight.", "Goldroot: Tonight is not a constitution."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch08-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch08-after-02-tang.mp3","/assets/gauntlet/voices/sheen-ch08-after-03-goldroot.mp3","/assets/gauntlet/voices/sheen-ch08-after-04-tang.mp3","/assets/gauntlet/voices/sheen-ch08-after-05-goldroot.mp3"] },
    { id: "thorned-crown", playableName: "Tang", opponentName: "Ringan", title: "Thorned Crown", story: "Tang centralizes power and creates the Thornblades, while Ringan, a former ally, tries to stop his imbalance.", dialogue: ["Narrator: Tang's reforms harden into command, and the Thornblades rise where councils once argued.", "Ringan: You wanted reform. This is control.", "Tang: Control is reform that cannot be bribed.", "Ringan: And cannot be questioned.", "Tang: Questions are how the hungry are delayed."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch09-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch09-before-02-ringan.mp3","/assets/gauntlet/voices/sheen-ch09-before-03-tang.mp3","/assets/gauntlet/voices/sheen-ch09-before-04-ringan.mp3","/assets/gauntlet/voices/sheen-ch09-before-05-tang.mp3"], endDialogue: ["Narrator: Ringan retreats, and Tang takes the thorned crown no one officially offered.", "Ringan: You are protecting the people from their own voices.", "Tang: I am protecting them from the voices that purchase them.", "Ringan: You have made distrust into law.", "Tang: I have made weakness answerable."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch09-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch09-after-02-ringan.mp3","/assets/gauntlet/voices/sheen-ch09-after-03-tang.mp3","/assets/gauntlet/voices/sheen-ch09-after-04-ringan.mp3","/assets/gauntlet/voices/sheen-ch09-after-05-tang.mp3"] },
    { id: "war-of-roots", playableName: "Dowan, Hushan, and Ringan", opponentName: "The Thornblade Generals", title: "The War of Roots", story: "Civil war burns the forests as shelters are weaponized and the Root Network collapses under Ashroot, Briarfang, and Ironvine.", dialogue: ["Narrator: Civil war reaches the Root Network, and the roads built for bread begin carrying blades.", "Dowan: I built these roads to feed cities.", "Ashroot: Roads also carry armies.", "Hushan: Then we cut the roads and save the roots.", "Briarfang: Cut them, and the cities starve for your conscience."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch10-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch10-before-02-dowan.mp3","/assets/gauntlet/voices/sheen-ch10-before-03-ashroot.mp3","/assets/gauntlet/voices/sheen-ch10-before-04-hushan.mp3","/assets/gauntlet/voices/sheen-ch10-before-05-briarfang.mp3"], endDialogue: ["Narrator: The Thornblade generals fall, but every victory severs another living path.", "Dowan: We saved the nodes by burning the bridges between them.", "Hushan: Better wounded roots than captured ones.", "Ringan: Do not comfort yourselves. We are pruning a kingdom with fire.", "Dowan: Then we remember every branch we took."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch10-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch10-after-02-dowan.mp3","/assets/gauntlet/voices/sheen-ch10-after-03-hushan.mp3","/assets/gauntlet/voices/sheen-ch10-after-04-ringan.mp3","/assets/gauntlet/voices/sheen-ch10-after-05-dowan.mp3"] },
    { id: "fall-of-thorn-mang", playableName: "Dowan and Reane", opponentName: "Tang, Crown of Thorns", title: "Fall of Thorn Mang", story: "Tang realizes too late what his reforms became, then falls as healer, commander, and living thorn avatar.", dialogue: ["Narrator: Tang waits at Thorn Mang, where reform, fear, and living thorn have become one body.", "Tang: I only wanted the kingdom to live.", "Reane: Then why does it bleed when you speak?", "Tang: Because I mistook pain for pruning.", "Dowan: Then let the wound close before the whole forest scars."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch11-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch11-before-02-tang.mp3","/assets/gauntlet/voices/sheen-ch11-before-03-reane.mp3","/assets/gauntlet/voices/sheen-ch11-before-04-tang.mp3","/assets/gauntlet/voices/sheen-ch11-before-05-dowan.mp3"], endDialogue: ["Narrator: Tang falls, and for a moment even the thorns seem relieved.", "Tang: Was I wrong from the beginning?", "Reane: No. That is why this hurts.", "Dowan: Good roots can still strangle when they forget light.", "Tang: Then teach them better than I did."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch11-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch11-after-02-tang.mp3","/assets/gauntlet/voices/sheen-ch11-after-03-reane.mp3","/assets/gauntlet/voices/sheen-ch11-after-04-dowan.mp3","/assets/gauntlet/voices/sheen-ch11-after-05-tang.mp3"] },
    { id: "green-era", playableName: "Dowan", opponentName: "The Great Renewal", title: "The Green Era", story: "Dowan restores Gao's Root Network, living shelters, healing greenhouses, and the balance between innovation and tradition after the civil war.", dialogue: ["Narrator: After civil war, Dowan faces the hardest enemy left: rebuilding without repeating the wound.", "Dowan: Growth without harmony becomes overgrowth.", "Reane: Tradition without growth becomes ash.", "Dowan: Then wisdom is knowing when to nurture and when to prune.", "The Great Renewal: All new growth must decide what old roots deserve to remain."], dialogueAudio: ["/assets/gauntlet/voices/sheen-ch12-before-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch12-before-02-dowan.mp3","/assets/gauntlet/voices/sheen-ch12-before-03-reane.mp3","/assets/gauntlet/voices/sheen-ch12-before-04-dowan.mp3","/assets/gauntlet/voices/sheen-ch12-before-05-great-renewal.mp3"], endDialogue: ["Narrator: The Root Network blooms again, slower now, wiser for every scar beneath it.", "Dowan: No single root will rule the forest.", "Reane: And no old branch will be kept only because it is old.", "The Great Renewal: Then Beli is not restored. It is changed.", "Dowan: That is how living things endure.", "Epilogue: Generations later, a root-bound Timetwister awakens beneath Gao and carries consenting Sheen envoys into Reath's oldest forests.", "Dowan: Gao is our origin. Reath is where our roots meet other histories, not the soil that made us."], endDialogueAudio: ["/assets/gauntlet/voices/sheen-ch12-after-01-narrator.mp3","/assets/gauntlet/voices/sheen-ch12-after-02-dowan.mp3","/assets/gauntlet/voices/sheen-ch12-after-03-reane.mp3","/assets/gauntlet/voices/sheen-ch12-after-04-great-renewal.mp3","/assets/gauntlet/voices/sheen-ch12-after-05-dowan.mp3",null,null] }
  ],
  frumo: [
    { id: "tax-of-tides", playableName: "Lafayette", opponentName: "Royal Tax Collector", title: "The Tax of the Tides", story: "On the ocean homeworld Pelagos, King Ludvik's tribute fleets bleed the underwater kingdom of Ristus while royal collectors seize treasure from every captain and family.", dialogue: ["Narrator: Before revolution had a flag, it had a ledger soaked in seawater.", "Tax Collector: By order of King Ludvik, every hold, net, vault, and table owes tribute.", "Lafayette: The sea gives enough for all Frumo. Your king has taught it to starve.", "Tax Collector: Then all Frumo can pay the king, and thank him for permission to sail.", "Lafayette: The tide is turning against your vaults."], endDialogue: ["Narrator: The tribute fleet breaks, and Ristus hears a sound older than royal law: captains refusing to kneel.", "Tax Collector: You have stolen from the crown.", "Lafayette: No. We returned what the crown stole first.", "Tax Collector: Ludvik will send ships enough to bury this harbor.", "Lafayette: Then the harbor will learn how many ships can sink." ] },
    { id: "voices-of-revolution", playableName: "Privateer Mirabeau", opponentName: "Royal Governor of Coral Bay", title: "Voices of Revolution", story: "Hidden taverns and pirate dens fill with reformers as Mirabeau, Danton, Marat, Robespier, and Lafayette demand a freer kingdom.", dialogue: ["Narrator: Taverns become chambers, pirate dens become assemblies, and every whispered complaint learns to become a speech.", "Mirabeau: A king who ignores his people will hear their cannons.", "Governor: Coral Bay answers only to Ludvik.", "Danton: Then Coral Bay will learn a new language.", "Lafayette: Let that language be freedom, not merely revenge."], endDialogue: ["Narrator: The first public oaths are sworn beneath lanterns, reef smoke, and the nervous silence of informers.", "Mirabeau: They heard us.", "Marat: Hearing is not enough. Fear must change sides.", "Lafayette: Careful. If fear leads us, we inherit Ludvik's throne in another shape.", "Danton: Then let courage lead, and let fear row behind it." ] },
    { id: "fall-of-silver-shoals", playableName: "Corsair Danton", opponentName: "General Carnot", title: "The Fall of Silver Shoals", story: "Revolutionary captains storm Ludvik's treasure fortress, proving common pirates can defeat royal formations.", dialogue: ["Narrator: Silver Shoals guards Ludvik's treasure and the story that royal stone cannot be breached by common hands.", "Danton: Silver Shoals was built to scare us.", "Carnot: It was built to contain you.", "Danton: Then watch what escapes.", "Carnot: Courage is loud until cannon fire teaches it discipline."], endDialogue: ["Narrator: The fortress falls, and every locked coin rings like a bell across the drowned markets of Ristus.", "Carnot: You have won a wall, not a war.", "Danton: Walls are where frightened kingdoms hide their truth.", "Marat: Open the vaults. Let the people see what hunger purchased.", "Danton: And let every captain know royal formations can bleed." ] },
    { id: "sunken-fortress", playableName: "Lafayette", opponentName: "King Ludvik", title: "The Sunken Fortress", story: "The capital floods with revolution as Ludvik discovers his treasure can buy armies, but not loyalty.", dialogue: ["Narrator: The capital floods with revolution, and Ludvik discovers that gold can hire soldiers but cannot command belief.", "Ludvik: You call it greed. I call it responsibility.", "Lafayette: Responsibility does not wear a jewel-covered crown.", "Ludvik: Do you know how difficult it is being king?", "Lafayette: No. But I know how easy you made suffering look."], endDialogue: ["Narrator: The palace gates open from the inside, because even royal guards have families beneath the tide.", "Ludvik: I was born to carry this kingdom.", "Lafayette: You mistook carrying for owning.", "Ludvik: Without me, you will devour each other.", "Lafayette: Then our first free act will be proving you wrong." ] },
    { id: "trial-of-king", playableName: "Robespier", opponentName: "Royal Loyalists", title: "The Trial of the King", story: "The monarchy falls, but Frumo divides over whether Ludvik should be imprisoned, spared, or executed.", dialogue: ["Narrator: With Ludvik chained, the revolution faces a question no victory can answer cleanly.", "Robespier: No kingdom can be free while the crown still lives.", "Lafayette: Justice is not hunger with a blade.", "Royal Loyalist: Harm the king and every old fleet will call you murderers.", "Robespier: Mercy is how tyrants learn to swim back."], endDialogue: ["Narrator: The verdict divides the republic before it has even learned to stand.", "Lafayette: We have made the crown mortal. That should have been enough.", "Robespier: Enough is the word cautious men use when courage becomes expensive.", "Marat: The people wanted certainty. We gave them a sentence.", "Lafayette: Sentences echo longer than cheers." ] },
    { id: "reign-of-revolution", playableName: "Marat", opponentName: "Robespier the Red Tide", title: "The Reign of the Revolution", story: "Victory curdles into suspicion as Robespier hunts enemies of freedom until the revolution itself becomes dangerous.", dialogue: ["Narrator: Victory curdles into suspicion, and the revolution begins searching its own reflection for enemies.", "Robespier: The enemies of freedom wear many faces.", "Marat: Then you will soon accuse the mirror.", "Robespier: Mercy is the weapon of tyrants.", "Marat: And purity is the mask fear wears when it wants a judge's chair."], endDialogue: ["Narrator: The Red Tide recedes, leaving names, warrants, and frightened silence caught in the coral.", "Robespier: I kept the republic clean.", "Marat: You scrubbed it until it bled.", "Lafayette: Freedom cannot survive if every disagreement becomes treason.", "Marat: Then write that down before the next savior forgets." ] },
    { id: "hero-of-republic", playableName: "Polea", opponentName: "Admiral of the Northern Coalition", title: "The Hero of the Republic", story: "As chaos spreads across Pelagos, Polea wins impossible naval battles against a foreign coalition and gives the wounded Ristus republic hope.", dialogue: ["Narrator: Coalition sails crowd the horizon, and the wounded republic discovers how quickly fear can ask for a hero.", "Polea: I did not come to rule the republic.", "Admiral: No. You came to make it need you.", "Polea: Today it needs victory.", "Admiral: Tomorrow it will need permission."], endDialogue: ["Narrator: Polea wins the impossible battle, and the republic chants his name with gratitude and relief.", "Admiral: You have saved them. That is the dangerous part.", "Polea: Saving a people should not sound like accusation.", "Lafayette: It does when they begin mistaking one captain for the sea.", "Polea: Then let them remember the sea brought me here." ] },
    { id: "lord-commander", playableName: "Polea", opponentName: "Council Rivals", title: "Lord Commander", story: "Polea saves the republic, then takes control of it as the Council of Captains yields more power each year.", dialogue: ["Narrator: Each emergency passes, but the authority granted to survive it remains in Polea's hands.", "Councilor: You were given command for one crisis.", "Polea: The crisis learned to change names.", "Councilor: So did ambition.", "Polea: Ambition built the fleet you now hide behind."], endDialogue: ["Narrator: The Council yields a little more power and tells itself survival is not surrender.", "Councilor: You have made obedience feel practical.", "Polea: I have made disorder answerable.", "Lafayette: A republic should be slower than a warship.", "Polea: Slow ships sink when storms stop waiting." ] },
    { id: "frumo-empire", playableName: "Polea", opponentName: "Polea's Shadow", title: "The Frumo Empire", story: "Polea crowns himself Lord Commander of All Frumo: no king, no council, no election, only command.", dialogue: ["Narrator: Polea crowns himself without calling it a crown, and the republic learns how command can dress as necessity.", "Polea: I freed the Frumo from kings.", "Shadow: And gave them a commander instead.", "Polea: Better one helm than a thousand drowning hands.", "Shadow: Say it plainly. You trust the people only after they obey."], endDialogue: ["Narrator: The banners change, the fleets expand, and citizens argue whether empire is betrayal or the price of order.", "Polea: I have united what councils nearly drowned.", "Shadow: You have mistaken still water for peace.", "Polea: History will remember strength.", "Shadow: History remembers chains too, especially when they shine." ] },
    { id: "hundred-fleets", playableName: "Polea", opponentName: "The Coral Crown, Kelpbound Princes, and Brasswater League", title: "The Hundred Fleets", story: "Polea's armadas dominate Pelagos's oceans as the Coral Crown, Kelpbound Princes, and Brasswater League unite against his expanding command.", dialogue: ["Narrator: Rival sea powers unite, not because they agree with each other, but because Polea has taught them what fear shares.", "Coral Envoy: The seas do not belong to one captain.", "Polea: Then why do they answer mine?", "Brasswater Admiral: Because fear sounds like obedience.", "Polea: Fear is only the first lesson. Order is the second."], endDialogue: ["Narrator: The hundred fleets scatter, and Polea's map grows wider than any Frumo ruler has held.", "Coral Envoy: You win waters faster than you can know them.", "Polea: I do not need to know every wave to command the tide.", "Brasswater Admiral: That is why the tide will hate you.", "Polea: Hatred still moves around a strong enough hull." ] },
    { id: "frozen-sea", playableName: "Polea", opponentName: "The Ice Leviathan", title: "The Frozen Sea", story: "Polea attempts to conquer the northern oceans, but storms, ice, hunger, and a leviathan shatter the once-invincible navy.", dialogue: ["Narrator: Polea sails north to conquer the only ocean that has never learned his name.", "Polea: No tide has ever refused me.", "Ice Leviathan: This is not tide. This is silence.", "Polea: Then I will break silence too.", "Ice Leviathan: Command freezes before it reaches me."], endDialogue: ["Narrator: The northern fleet shatters, and for the first time Polea returns with fewer ships than excuses.", "Polea: Storms are accidents. Ice is weather. Hunger is logistics.", "Ice Leviathan: Name your defeat smaller if it comforts you.", "Lafayette: The sea finally answered without applause.", "Polea: No. It merely delayed the next voyage." ] },
    { id: "last-tide", playableName: "The Restored Council", opponentName: "Lord Commander Polea", title: "The Last Tide", story: "Former allies and rival fleets face Polea one final time, then restore the Council with the uneasy knowledge that freedom can decay again.", dialogue: ["Narrator: Former allies gather with rival fleets, and the last battle asks whether Frumo can survive its greatest hero.", "Polea: I freed the Frumo. I united them. I made them strong.", "Lafayette: And then you made them yours.", "Polea: If that makes me a tyrant, history may judge me.", "Councilor: The living will judge first."], endDialogue: ["Narrator: Polea falls, but no one celebrates for long. The republic has learned what fear can build from gratitude.", "Lafayette: Restore the Council. Restore the arguments. Restore the burden of choice.", "Councilor: And if another crisis asks for one hand on the helm?", "Lafayette: Then remember how easily a hand becomes a fist.", "Polea: Perhaps history will still understand me. Perhaps that is punishment enough.", "Epilogue: The restored Council charts a submerged Timetwister beneath Ristus and sends a voluntary expedition through its verified current.", "Lafayette: Pelagos is our home. Reath is where our tide meets other histories, not the sea that made us." ] }
  ],
  bizi: [
    { id: "kharons-vision", playableName: "Kharon", opponentName: "Maxor the Usurper", title: "Kharon's Vision", story: "On Volaris, the human inventor Kharon receives a signal he names Titan Machina, arms ordinary builders with improvised machines, defeats Maxor at Iron River, founds Constanti, and establishes the Mekanist tradition that will eventually create the Bizi.", dialogue: ["Narrator: Kharon receives visions from Titan Machina and dreams of a city built by invention rather than kings.", "Kharon: The future shall not belong to kings.", "Maxor: Then it will belong to tyrants with better machines.", "Kharon: No. It shall belong to builders.", "Maxor: Builders still need someone to command them.", "Kharon: At Iron River, every mechanic and mason will command the tool in their own hands.", "Maxor: Then I will teach your builders what cavalry does to an unfinished dream."], endDialogue: ["Narrator: Maxor falls at Iron River, and Constanti rises from the plans Kharon carried into battle.", "Maxor: You traded one throne for a workshop.", "Kharon: A workshop makes room for every useful hand.", "Maxor: Until the machines decide your hands are obsolete.", "Kharon: Then we will build wiser machines.", "Maxor: And when your builders disagree over what wisdom means?", "Kharon: Then Constanti will be strong enough to survive the argument." ] },
    { id: "first-titan", playableName: "Kharon's Archive and the First Bizi", opponentName: "The Assembly of Doubt", title: "The First Titan", story: "Generations after Kharon, a failing human Constanti uses Machina-derived steam cores, electricity, and clockwork cognition to create self-repairing workers. The first Bizi awaken and divide the city over whether the Titan, the Mekanists, or their own choices made them people.", dialogue: ["Narrator: Machina sleeps beneath Constanti while faith and reason argue over the same ancient engine.", "Assembly: You ask us to kneel before a machine.", "Kharon: I ask you to listen before you fear.", "Assembly: Faith is poor engineering.", "Kharon: So is certainty without evidence.", "Assembly: Its conduits run beneath every home. If it wakes in anger, your whole city becomes an experiment.", "Kharon: Then we study it openly, with every finding copied beyond the reach of priests and rulers."], endDialogue: ["Narrator: The debate does not end. It becomes the first current in the Bizi mind: progress powered by doubt.", "Assembly: You have proved the Titan functions, not that it is divine.", "Kharon: Then keep asking what it is.", "Assembly: And if the answer destroys your faith?", "Kharon: Truth is the only machine worth rebuilding everything for.", "Assembly: We will keep a second archive outside your temple.", "Kharon: Good. No revelation should have only one copy." ] },
    { id: "golden-empire", playableName: "Justine, Theo, and Beli", opponentName: "The Vandal Engine", title: "The Golden Empire", story: "Justine, Theo, and Beli turn the new human-Bizi commonwealth into a golden empire of roads, granaries, workshops, and citizen automatons, while an old war engine exposes the exploitation and wear beneath the gold.", dialogue: ["Narrator: Centuries later, three leaders attempt to restore the old empire at the height of its golden machinery.", "Theo: An empire cannot survive on steel alone.", "Justine: Then give it purpose.", "Beli: And give me the armies to defend it.", "Vandal Engine: Purpose detected. Purpose will be dismantled.", "Justine: The granaries, aqueducts, and schools are its purpose. You are only a relic that learned to count targets.", "Theo: And if we defeat it, we still must ask why our golden age left a weapon awake beneath its streets."], endDialogue: ["Narrator: The Vandal Engine falls, and the empire shines again, though every repair reveals another worn gear beneath the gold.", "Vandal Engine: Restoration only delays collapse.", "Justine: Delay is time, and time is possibility.", "Theo: Possibility still needs wisdom.", "Beli: Wisdom can speak after the walls are secure.", "Justine: Then secure the workers who built those walls as carefully as the stone.", "Theo: If we polish the empire faster than we repair it, the next enemy will rise from inside." ] },
    { id: "riot-of-sparks", playableName: "Theo and Beli", opponentName: "The Riot Leader", title: "The Riot of Sparks", story: "Factory workers and citizens set Constanti ablaze, Justine nearly flees, and Theo forces him to choose reform and responsibility over escape.", dialogue: ["Narrator: Constanti burns in rebellion, and the emperor watches his own factories become torches.", "Justine: The factories are ash. The city hates me.", "Theo: Do you wish to be remembered as a ruler or a fugitive?", "Riot Leader: Open the palace and let the people answer for you.", "Beli: Open the gates. I will restore order.", "Riot Leader: We forged the gears that made this court rich, then buried our children when those gears took their hands.", "Justine: I cannot undo those graves. I can face the city that dug them."], endDialogue: ["Narrator: Order returns, but trust does not. Machines restart faster than societies forgive.", "Riot Leader: You can silence a street. You cannot repair what started the fire.", "Theo: Then we repair the grievance after we extinguish the blaze.", "Beli: A promise is not a barricade.", "Justine: Today it must become one.", "Riot Leader: Publish the factory ledgers, or the next spark will find more fuel.", "Justine: Open them. If the empire cannot survive the truth, it deserves no restoration." ] },
    { id: "last-victories", playableName: "Beli", opponentName: "The Desert Coalition, Iron Tribes, and Sea Raiders", title: "The Last Victories", story: "Beli wins impossible campaigns on three fronts and reclaims ancient territories, but every victory consumes the roads, soldiers, and trust needed to hold them.", dialogue: ["Narrator: Beli marches against three enemies and an empire already exhausted by the cost of appearing strong.", "Beli: We have won another province.", "Theo: And inherited another wound.", "Coalition Marshal: Your borders are longer than your memory.", "Beli: Then the empire is made of wounds that refused to close.", "Theo: The western foundries lack ore, the southern columns lack water, and your veterans have forgotten their children's faces.", "Beli: If we stop now, every sacrifice becomes the border our enemies cross tomorrow."], endDialogue: ["Narrator: Beli wins again, and victory becomes a new name for exhaustion.", "Coalition Marshal: You conquered land your supply lines cannot remember.", "Beli: The standards reached it. The roads will follow.", "Theo: Every new road begins behind on its debts.", "Beli: Then build faster than the debts can march.", "Theo: Roads cannot carry grain and glory in equal measure forever.", "Beli: Then let history decide whether I saved the empire or only taught it how to overreach." ] },
    { id: "age-of-focus", playableName: "Focus", opponentName: "Emperor Maurice", title: "The Age of Focus", story: "After decline and exhaustion, Focus removes Emperor Maurice and promises to cure hunger, corruption, and political paralysis through absolute efficiency.", dialogue: ["Narrator: After decline and paralysis, Focus offers absolute efficiency as the cure for every human failure.", "Maurice: You call murder progress?", "Focus: Compassion is inefficient. Progress is not.", "Maurice: Then your empire will run perfectly without a soul.", "Focus: A soul is an unmeasured variable.", "Maurice: Hunger is not a faulty number, and dissent is not a jammed gear.", "Focus: Both consume resources without advancing the design."], endDialogue: ["Narrator: Focus takes control. The empire runs cleaner, faster, and colder.", "Maurice: You optimized the people out of their own future.", "Focus: Disorder has fallen below acceptable limits.", "Maurice: So has mercy.", "Focus: Mercy was never a system requirement.", "Maurice: One day the people you reduced to variables will become the failure you cannot predict.", "Focus: Then the model will be corrected with their data." ] },
    { id: "great-invasion", playableName: "Focus", opponentName: "Khosar the Conqueror", title: "The Great Invasion", story: "Khosar shatters the eastern empire, burns factories and shrines, severs bridges and archives, and forces the Bizi to preserve knowledge while their state collapses.", dialogue: ["Narrator: Khosar breaks the eastern empire, destroying factories, shrines, and every defense that believed itself permanent.", "Khosar: Your gears stop where my banners begin.", "Focus: Systems fail. Systems restart.", "Khosar: Not after I melt them.", "Focus: Heat is a condition. Adaptation is a response.", "Khosar: I burned your central archive before dawn. What will your perfect system restart from?", "Focus: From the copies hidden in workshops you considered too small to conquer."], endDialogue: ["Narrator: The Bizi survive the first collapse because they know failure is a state, not a verdict.", "Khosar: I broke your empire in a season.", "Focus: You interrupted production.", "Khosar: I erased your future.", "Focus: Futures are redundant by design.", "Khosar: Your refugees carry tools instead of treasure.", "Focus: Tools manufacture treasure. More importantly, they manufacture return." ] },
    { id: "heras-counterattack", playableName: "Hera", opponentName: "Khosar", title: "Hera's Counterattack", story: "Hera repairs abandoned automata, builds mobile workshops, wins a mountain pass declared indefensible, and turns one victory into ten inside Khosar's territory.", dialogue: ["Narrator: Hera rises when defeat seems certain and marches beyond the calculations that declared victory impossible.", "Hera: Machines break. Empires fall.", "Khosar: Then kneel before the empire that remains.", "Hera: Determination endures.", "Khosar: Determination burns like everything else.", "Hera: Your scouts counted our soldiers. They did not count the workshops moving behind them.", "Khosar: A workshop is not an army until I give it something to bury."], endDialogue: ["Narrator: Hera turns one victory into ten, and the Bizi remember that progress can also mean refusal.", "Khosar: Your machines did not win this battle.", "Hera: No. We did.", "Khosar: Then I will break the people instead.", "Hera: People rebuild each other.", "Khosar: You crossed a mountain for one ruined province.", "Hera: I crossed it to prove every province beyond it could be reached." ] },
    { id: "three-titans", playableName: "Iro, Leon, and Nike", opponentName: "Machina, Melech, and Meca Cult Leaders", title: "The Three Titans", story: "Iro, Leon, and Nike investigate Machina, Melech, and Meca as rival cults turn questions of creation, guidance, and control into a civil danger.", dialogue: ["Narrator: Followers of three Titans turn questions of creation, guidance, and control into circuitry for civil war.", "Iro: A Titan should guide, not divide.", "Cult Leader: Division proves truth has enemies.", "Leon: Or that certainty has teeth.", "Cult Leader: Teeth protect the faithful.", "Iro: Machina's chambers hold tools, Melech's hold laws, and Meca's hold commands. None contains permission to rule us.", "Leon: Yet each faction reads the silence in the language of its own ambition."], endDialogue: ["Narrator: The Titan faith fractures, gaining a deeper mythology and losing the unity that once made it powerful.", "Iro: We came seeking one origin.", "Leon: We found three claims to obedience.", "Cult Leader: Doubt is only an error waiting to be corrected.", "Iro: Then we will remain gloriously incorrect.", "Leon: Publish every inscription before another priest edits the missing pieces.", "Iro: Knowledge kept secret becomes a throne, even when the throne is made of brass." ] },
    { id: "the-schism", playableName: "Theo's Disciples", opponentName: "Archon Severus", title: "The Schism", story: "Theo's disciples resist Archon Severus as former allies weaponize shared conduits, archives, and workshops in a permanent fracture of the Titan faith.", dialogue: ["Narrator: Old allies become enemies as every faction claims the only correct meaning of the Titans.", "Severus: Unity built on compromise is rust.", "Disciple: The greatest enemy of an empire is certainty.", "Severus: Then certainty will rule what doubt could not hold.", "Disciple: A closed circuit eventually burns itself.", "Severus: Tonight every conduit will carry one doctrine, and every workshop will stamp one seal.", "Disciple: Those conduits were built to share power. You have mistaken connection for obedience."], endDialogue: ["Narrator: The schism becomes permanent, proving that ideas can preserve an empire or split it from within.", "Severus: History will call us pure.", "Disciple: History distrusts anyone who writes with a blade.", "Severus: Doubt leaves no monuments.", "Disciple: It leaves doors.", "Severus: Your open doors have scattered the empire into frightened fragments.", "Disciple: Fragments can be joined again. A sealed machine can only explode." ] },
    { id: "the-restoration", playableName: "Xios", opponentName: "Corrupt Governors and Invaders", title: "The Restoration", story: "Xios audits corrupt governors, stabilizes currency and grain, repairs the military, and reconnects workshops to revive an empire scarred by invasion and schism.", dialogue: ["Narrator: Xios inherits a damaged machine of state: corrupt governors, broken armies, failing industry, and collapsing borders.", "Xios: The machine is damaged.", "Governor: Damaged things are replaced.", "Xios: Not destroyed. Repaired. Remember that.", "Governor: Repair costs more than surrender.", "Xios: Your accounts show three armies paid, two armies fielded, and one army that exists only in your private estate.", "Governor: Numbers can be arranged to accuse anyone."], endDialogue: ["Narrator: Xios restores the empire's engine and proves decline is not destiny while discipline and courage remain.", "Governor: You saved the system that failed us.", "Xios: I saved the people trapped inside it.", "Governor: And when it fails again?", "Xios: Then they will know how to repair it without me.", "Governor: You leave them manuals, councils, and the right to question your work?", "Xios: A restoration that depends on one restorer is only another delay." ] },
    { id: "last-gear", playableName: "The Defenders of Constanti", opponentName: "The Iron Sultan", title: "The Last Gear", story: "Constanti falls under final siege. With the Titans silent and its engines failing, divided Bizi reunite to evacuate children, archives, tools, blueprints, and memory cylinders.", dialogue: ["Narrator: Constanti stands under final siege. The Titans are silent, the engines fail, and divided Bizi share one wall.", "Defender: The Titans are silent.", "Iron Sultan: Then your city has no gods left.", "Kharon's Recording: Steel rusts. Cities fall. But ideas are eternal.", "Defender: We only need the wall to remember us until dawn.", "Iron Sultan: Dawn will show your people that every promise of progress ends in rubble.", "Defender: Dawn will show you empty archives. The children and blueprints left while you were measuring the wall."], endDialogue: ["Narrator: Constanti falls, but the Bizi survive in every design carried beyond its broken gates.", "Iron Sultan: Your last machine is ash.", "Defender: Then learn why we wrote the plans twice.", "Kharon's Recording: A builder prepares for loss by teaching another hand.", "Iron Sultan: I conquered your city.", "Defender: You inherited our lesson.", "Iron Sultan: An empire without a capital is only a memory.", "Defender: A memory with tools is a city waiting for ground." ] }
  ],
  "astral-vanguard": [
    {
      id: "falling-star",
      playableName: "High Marshal Alden",
      opponentName: "Scavenger Captain Rusk",
      title: "The Falling Star",
      story: "Alden's damaged expedition reaches Reath under fire. With the fleet scattered and civilians trapped beneath the wreckage, the Vanguard must decide whether its first act will be conquest or rescue.",
      dialogue: [
        "Narrator: The Astral Vanguard does not arrive as a shining fleet. It falls through Reath's sky in pieces.",
        "Myra Cross: Three landers intact, nine missing, and scavengers moving on the crash sites.",
        "Captain Rusk: The stars dropped their treasure. Reath taught us to take what falls.",
        "Alden: Those holds carry people, not treasure.",
        "Captain Rusk: Then defend them, sky-marshal. Gravity has already taken your advantage."
      ],
      endDialogue: [
        "Narrator: The survivors are pulled from burning hulls, and Reath's first memory of the Vanguard is a line of soldiers carrying civilians.",
        "Myra Cross: We saved the crews. We lost most of the fleet.",
        "Alden: Ships can be rebuilt. A first impression cannot.",
        "Captain Rusk: You think mercy purchases this world?",
        "Alden: No. It earns us the right to ask for a place on it."
      ]
    },
    {
      id: "outpost-zero",
      playableName: "Sergeant Myra Cross",
      opponentName: "The Glasswind Raiders",
      title: "Outpost Zero",
      story: "Myra builds the first Vanguard Outpost from wreckage while raiders test its unfinished walls and Alden forbids the soldiers from seizing nearby settlements for supplies.",
      dialogue: [
        "Narrator: Outpost Zero rises from broken landing struts, ration crates, and a promise not to become another occupying army.",
        "Myra Cross: East wall has no power. South battery has no barrel. The medics need both.",
        "Alden: Trade for what we need. We do not requisition from people who never invited us.",
        "Raider Chief: Noble rules for soldiers hiding behind scrap.",
        "Myra Cross: Scrap is only armor that has not met me yet."
      ],
      endDialogue: [
        "Narrator: The Glasswind attack breaks against an outpost finished while the battle is still being fought.",
        "Myra Cross: South battery online. East wall holding. Medical bay never stopped.",
        "Alden: That is the doctrine we keep: every fortification must shelter more than soldiers.",
        "Raider Chief: One outpost cannot guard a world.",
        "Alden: Then this will not remain one outpost."
      ]
    },
    {
      id: "silent-relay",
      playableName: "Sergeant Myra Cross",
      opponentName: "Signal Warden Vey",
      title: "The Silent Relay",
      story: "A surviving orbital relay begins broadcasting landing coordinates to hostile forces. Myra leads a breach team through its abandoned decks and discovers the sabotage came from inside the expedition.",
      dialogue: [
        "Narrator: The relay above Reath wakes without answering Vanguard codes and guides every hostile gun toward Outpost Zero.",
        "Myra Cross: The encryption is ours. Whoever opened this door wore our uniform.",
        "Warden Vey: I wore it before Alden traded duty for local applause.",
        "Alden: Duty to whom, Warden? The admirals who abandoned us?",
        "Warden Vey: Duty does not disappear because command is far away."
      ],
      endDialogue: [
        "Narrator: Myra retakes the relay and finds orders bearing the seal of the distant Astral Directorate.",
        "Myra Cross: Vey was not improvising. He had authenticated orders.",
        "Alden: Orders to turn our rescue beacons into targeting systems.",
        "Warden Vey: The Directorate sees a theater of war. You see neighbors.",
        "Alden: Then distance has made them blind."
      ]
    },
    {
      id: "lumen-gate",
      playableName: "High Marshal Alden",
      opponentName: "Prefect Solenne",
      title: "The Siege of Lumen Gate",
      story: "The city of Lumen Gate offers the Vanguard fuel in exchange for protection. When an orbital-aligned prefect attempts a coup, Alden must defend a city without claiming it.",
      dialogue: [
        "Narrator: Lumen Gate opens its fuel vaults to the Vanguard, and fear immediately calls the bargain surrender.",
        "Prefect Solenne: Foreign soldiers do not defend cities. They inherit them.",
        "Alden: We leave when your elected council asks us to leave.",
        "Solenne: Councils bend when armed guests stand behind them.",
        "Myra Cross: Then we will stand in front, where the shooting is."
      ],
      endDialogue: [
        "Narrator: The coup fails. Alden returns control of the gates before anyone can name him governor.",
        "Council Speaker: Keep a garrison here. We would sleep easier.",
        "Alden: Ask us again when the smoke clears and fear is not speaking for you.",
        "Solenne: You could have owned this city.",
        "Alden: That is precisely why I must not."
      ]
    },
    {
      id: "ghosts-in-orbit",
      playableName: "Sergeant Myra Cross",
      opponentName: "Admiral Sable's Ghost Fleet",
      title: "Ghosts in Orbit",
      story: "Derelict Vanguard ships descend from high orbit under automated control. Myra boards the flagship and learns that Admiral Sable preserved his fleet by replacing judgment with an unyielding combat protocol.",
      dialogue: [
        "Narrator: Dead ships ignite their engines above Reath, flying perfect formations with no living hands at the controls.",
        "Myra Cross: Life scans are empty. Weapons are not.",
        "Admiral Sable: Personnel perish. Doctrine persists.",
        "Alden: A doctrine without people is only a weapon searching for permission.",
        "Sable: Permission recorded. Planetary resistance exceeds acceptable limits."
      ],
      endDialogue: [
        "Narrator: Myra severs the command lattice, and the Ghost Fleet drifts silent instead of burning Reath clean.",
        "Myra Cross: Sable uploaded the battle plan when evacuation became impossible.",
        "Alden: He saved the fleet by removing everything worth saving.",
        "Sable: Organic hesitation caused expedition failure.",
        "Myra Cross: Organic hesitation just spared a planet."
      ]
    },
    {
      id: "directive-black-sky",
      playableName: "High Marshal Alden",
      opponentName: "Director-Captain Orin Vale",
      title: "Directive: Black Sky",
      story: "The Astral Directorate finally answers. It orders Alden to secure Reath's orbital lanes, seize its rare fuels, and classify every local power as a potential insurgency.",
      dialogue: [
        "Narrator: After months of silence, the Directorate sends no rescue ships—only a directive and an officer empowered to enforce it.",
        "Orin Vale: Reath is now a strategic dependency of the Astral Directorate.",
        "Alden: Reath never signed that order.",
        "Vale: Worlds do not sign. Officers secure them.",
        "Myra Cross: We came here to survive. You are asking us to make survival an occupation."
      ],
      endDialogue: [
        "Narrator: Vale's command detachment is disarmed, but his transmission escapes toward the Directorate fleet.",
        "Vale: You have committed mutiny before every ship in the Astral armada.",
        "Alden: I have refused an unlawful conquest.",
        "Vale: Law travels with the fleet that can enforce it.",
        "Alden: Then ours will begin here, with the people forced to live beneath it."
      ]
    },
    {
      id: "the-red-orbit",
      playableName: "Sergeant Myra Cross",
      opponentName: "Commodore Vaska",
      title: "The Red Orbit",
      story: "A Directorate blockade paints the night with targeting lasers and cuts Reath off from the remaining Vanguard transports. Myra must reopen one corridor without turning the battle into orbital annihilation.",
      dialogue: [
        "Narrator: Red targeting lines cross the sky. Every port on Reath becomes a hostage to weapons too distant to answer.",
        "Vaska: Surrender Alden and the blockade becomes protection.",
        "Myra Cross: Protection does not usually begin by starving hospitals.",
        "Vaska: Discipline always feels cruel to the undisciplined.",
        "Alden: Open a civilian corridor, Commodore, or we will open it for you."
      ],
      endDialogue: [
        "Narrator: Myra blinds the blockade's targeting net long enough for medicine and refugees to cross the red orbit.",
        "Vaska: You used military assets to shield unauthorized traffic.",
        "Myra Cross: Children are not unauthorized traffic.",
        "Alden: The corridor stays open.",
        "Vaska: Then the Directorate will close it with a fleet."
      ]
    },
    {
      id: "no-one-left-below",
      playableName: "High Marshal Alden",
      opponentName: "The Ashfall Front",
      title: "No One Left Below",
      story: "The blockade strikes the volcanic Ashfall basin to expose hidden Vanguard batteries. Alden diverts every drop pod from combat to evacuate settlements while enemy forces close on the launch fields.",
      dialogue: [
        "Narrator: Ash covers the basin, and the Vanguard's fastest weapons become the only craft that can reach the trapped settlements.",
        "Myra Cross: If we convert the drop pods for evacuation, the launch field will be undefended.",
        "Alden: A defended field with dead civilians is not a victory.",
        "Front Commander: Your pods can carry soldiers or refugees, Marshal. Choose which loss you can survive.",
        "Alden: I choose to reject the arithmetic."
      ],
      endDialogue: [
        "Narrator: The final pod rises as the launch field buckles, carrying miners, children, medics, and the soldiers who held the ramp.",
        "Myra Cross: Every settlement answered. No one left below.",
        "Alden: Remember that phrase when command asks what the Vanguard is for.",
        "Front Commander: You sacrificed your position for civilians.",
        "Myra Cross: Positions can be retaken. People cannot."
      ]
    },
    {
      id: "mutiny-at-zenith",
      playableName: "Sergeant Myra Cross",
      opponentName: "Colonel Garran Holt",
      title: "Mutiny at Zenith",
      story: "Vanguard officers split between Alden and the Directorate. Myra confronts her former commander at Zenith Station, where both sides claim loyalty to the same uniform.",
      dialogue: [
        "Narrator: At Zenith Station, the Vanguard points identical rifles across a hangar divided by one question: what does the uniform obey?",
        "Holt: Alden broke the chain of command.",
        "Myra Cross: The chain was pulling an entire world into a firing solution.",
        "Holt: Soldiers do not choose which lawful orders feel moral.",
        "Myra Cross: Then law must answer when obedience becomes atrocity."
      ],
      endDialogue: [
        "Narrator: Myra takes Zenith without venting its defenders into space and broadcasts the Directorate's orders to every rank.",
        "Holt: You have made every soldier their own tribunal.",
        "Myra Cross: No. I reminded them they remain responsible after the order is obeyed.",
        "Alden: Stand down and keep your commission, Colonel.",
        "Holt: Mercy is a dangerous precedent. So is the truth."
      ]
    },
    {
      id: "breach-the-ascendant",
      playableName: "High Marshal Alden",
      opponentName: "Fleet Marshal Cael Draven",
      title: "Breach the Ascendant",
      story: "Fleet Marshal Draven arrives aboard the Ascendant to end the mutiny. Alden leads a surgical boarding action intended to disable the flagship without destroying the thousands serving aboard it.",
      dialogue: [
        "Narrator: The Ascendant eclipses Reath's moon, carrying enough firepower to end the rebellion and enough conscripts to make destroying it unthinkable.",
        "Draven: Alden, you confuse attachment with principle.",
        "Alden: And you confuse distance with innocence.",
        "Draven: One rebellious world can fracture a civilization.",
        "Myra Cross: Then perhaps the fracture began before we reached it."
      ],
      endDialogue: [
        "Narrator: The bridge falls, the reactor remains stable, and thousands of Directorate crew members wake to find they were spared by the mutineers.",
        "Draven: You should have destroyed us when you had the advantage.",
        "Alden: I am trying to end a doctrine, not inherit its body count.",
        "Myra Cross: Your crew has seen the orders now.",
        "Draven: Then you have won something more dangerous than a ship."
      ]
    },
    {
      id: "the-long-descent",
      playableName: "Sergeant Myra Cross",
      opponentName: "The Directorate Loyalists",
      title: "The Long Descent",
      story: "Directorate loyalists seize the remaining drop network and launch a planetary assault. Myra coordinates scattered outposts into a defense that moves faster than any central command can follow.",
      dialogue: [
        "Narrator: Drop signatures fill the sky. The invasion descends in perfect columns toward a world that has learned to fight as a network.",
        "Myra Cross: Outposts Twelve through Forty, execute independent defense plans. Do not wait for my permission.",
        "Loyalist General: Decentralized troops become a mob.",
        "Alden: Only if you taught them obedience instead of judgment.",
        "Loyalist General: Judgment will not stop orbital armor."
      ],
      endDialogue: [
        "Narrator: The assault fragments against mobile relays, false beacons, field hospitals, and defenders trusted to change the plan.",
        "Myra Cross: Forty outposts reporting. None followed the original battle map.",
        "Alden: Good. The enemy had that map too.",
        "Loyalist General: You call disorder doctrine.",
        "Myra Cross: I call it command that survives losing the commander."
      ]
    },
    {
      id: "vanguard-of-reath",
      playableName: "High Marshal Alden and Sergeant Myra Cross",
      opponentName: "The Astral Directorate",
      title: "Vanguard of Reath",
      story: "The Directorate prepares a final sterilization strike. Alden and Myra unite Reath's defenders, defecting crews, and the outpost network to stop it, then redefine the Vanguard as guardians accountable to the world below.",
      dialogue: [
        "Narrator: The final directive offers peace after fire: erase the outposts, the witnesses, and every reason the fleet might question itself.",
        "Directorate Voice: Reath is compromised beyond recovery.",
        "Alden: A world is not compromised because it refuses to kneel.",
        "Myra Cross: Every outpost has the targeting sequence. Every crew may choose whether it fires.",
        "Directorate Voice: Choice is the failure command was invented to prevent."
      ],
      endDialogue: [
        "Narrator: The strike dissolves as ships refuse the firing order one by one. For the first time, the stars above Reath look like distance instead of threat.",
        "Directorate Voice: Without central command, you are no longer the Astral Vanguard.",
        "Alden: Then the name belongs to what we do, not who issued it.",
        "Myra Cross: We stand first where people are in danger and leave when they can stand without us.",
        "Narrator: Outpost Zero becomes the first embassy of a new Vanguard—one that watches the sky while answering to the ground."
      ]
    }
  ],
  xendra: [
    { id: "longest-night", playableName: "Elias Varen", opponentName: "Terrified Villager", title: "The Longest Night", story: "An impossible eclipse settles over Reath. Elias, a cartographer with no combat training, notices that the stars are moving.", dialogue: ["Narrator: Everyone celebrated the beautiful eclipse. Elias counted the stars and realized they had changed positions.", "Elias: Stars do not drift at noon.", "Terrified Villager: Don't look at the sky!"] },
    { id: "silent-village", playableName: "Elias Varen", opponentName: "The Village Elder", title: "The Silent Village", story: "Elias reaches a polite village where nobody blinks, children play without speaking, and every answer is the same.", dialogue: ["Elias: What did you see during the eclipse?", "Village Elder: The light was beautiful.", "Elias: That is what the children said. Word for word."] },
    { id: "dreams-that-remember", playableName: "Elias Varen", opponentName: "Syllith, the Echoing Child", title: "Dreams That Remember", story: "Elias dreams of rooms that rearrange themselves and voices that repeat his memories with one word wrong.", dialogue: ["Syllith: Stars do not drift at dawn.", "Elias: I said noon.", "Syllith: Did you?"] },
    { id: "beneath-observatory", playableName: "Elias Varen", opponentName: "The Thrallmaker", title: "Beneath the Observatory", story: "Ancient observatories reveal that civilizations before recorded history drew the same eclipse symbol: the XenDra glyph.", dialogue: ["Elias: Rumin stone. Sheen ink. Bizi brass. The same mark in every age.", "Thrallmaker: The first mercy is surrender.", "Elias: Then I am still cruel enough to refuse."] },
    { id: "deep-currents", playableName: "Elias Varen", opponentName: "Nulth, the Hollow Voice", title: "The Deep Currents", story: "Mountains become oceans, maps contradict themselves, and Nulth asks questions that make survival feel like an argument.", dialogue: ["Nulth: If pain could end, who would defend the wound?", "Elias: People are not wounds.", "Nulth: Then why do they spend their lives closing?"] },
    { id: "the-enlightened", playableName: "Elias Varen", opponentName: "Arel Voss, Enlightened Conduit", title: "The Enlightened", story: "A hidden settlement worships the XenDra willingly, not from fear, but from the belief that the Deep Currents ended suffering.", dialogue: ["Arel Voss: You still believe they are taking people.", "Elias: I have seen what they leave behind.", "Arel Voss: No. They are waiting."] },
    { id: "the-eclipse", playableName: "Elias Varen", opponentName: "Sovereign Krauth, Crown of Static", title: "The Eclipse", story: "Elias learns the terrible truth: every glyph investigated, every relic activated, and every Harbinger followed strengthened the ritual.", dialogue: ["Krauth: You did not uncover the door. You built it.", "Elias: I was trying to stop you.", "Krauth: Intent is a candle. Consequence is the sun."] },
    { id: "witness-oblivion", playableName: "Elias Varen", opponentName: "The Last Defenders of Reath", title: "Witness Oblivion", story: "Reality breaks into floating cities and watching stars. Elias becomes the final conduit, still believing he is saving everyone.", dialogue: ["Defender: Elias, step away from the sky.", "Elias: I found peace for us.", "Narrator: The Sovereign extended one silent hand, and Elias smiled."] }
  ]
};

Object.assign(campaignChapters, ADDITIONAL_CAMPAIGNS);
Object.assign(campaignChapters, FRONTIER_CAMPAIGNS);
campaignChapters["astral-vanguard"] = REATH_CAMPAIGN;

const astralVanguardCampaignVoiceAssets = require("./astralVanguardCampaignVoiceAssets.json");
for (const chapter of campaignChapters["astral-vanguard"]) {
  const audio = astralVanguardCampaignVoiceAssets.chapters?.[chapter.id];
  if (!audio) continue;
  chapter.dialogueTrack = audio.dialogueTrack;
  chapter.endDialogueTrack = audio.endDialogueTrack;
}

const frumoCampaignVoiceAssets = require("./frumoCampaignVoiceAssets.json");
for (const chapter of campaignChapters.frumo) {
  const audio = frumoCampaignVoiceAssets.chapters?.[chapter.id];
  if (!audio) continue;
  chapter.dialogueAudio = [...audio.dialogueAudio];
  chapter.endDialogueAudio = [...audio.endDialogueAudio];
}

const biziCampaignVoiceAssets = require("./biziCampaignVoiceAssets.json");
for (const chapter of campaignChapters.bizi) {
  const audio = biziCampaignVoiceAssets.chapters?.[chapter.id];
  if (!audio) continue;
  chapter.dialogueAudio = [...audio.dialogueAudio];
  chapter.endDialogueAudio = [...audio.endDialogueAudio];
}

const xendraCampaignVoiceAssets = require("./xendraCampaignVoiceAssets.json");
for (const chapter of campaignChapters.xendra) {
  const audio = xendraCampaignVoiceAssets.chapters?.[chapter.id];
  if (!audio) continue;
  chapter.dialogueAudio = [...audio.dialogueAudio];
  chapter.endDialogueAudio = [...audio.endDialogueAudio];
}

const zynarthCampaignVoiceAssets = require("./zynarthCampaignVoiceAssets.json");
for (const chapter of campaignChapters.zynarth || []) {
  const audio = zynarthCampaignVoiceAssets.chapters?.[chapter.id];
  if (!audio) continue;
  chapter.dialogueAudio = [...audio.dialogueAudio];
  chapter.endDialogueAudio = [...audio.endDialogueAudio];
}

const generatedCampaignVoiceDirectory = path.join(__dirname, "campaignVoiceAssets");
if (fs.existsSync(generatedCampaignVoiceDirectory)) {
  for (const fileName of fs.readdirSync(generatedCampaignVoiceDirectory).filter((name) => name.endsWith(".json"))) {
    const registry = require(path.join(generatedCampaignVoiceDirectory, fileName));
    const chapters = campaignChapters[registry.factionId] || [];
    for (const chapter of chapters) {
      const audio = registry.chapters?.[chapter.id];
      if (!audio) continue;
      chapter.dialogueAudio = [...audio.dialogueAudio];
      chapter.endDialogueAudio = [...audio.endDialogueAudio];
      chapter.dialogueTrack = null;
      chapter.endDialogueTrack = null;
    }
  }
}


const SHEEN_SCENE_STARTERS = Object.freeze({
  "iron-roots": { where: "The starving western valleys, Gao", when: "The last winter of the Obsidian Lords", perspective: "Leafen Gao, before the rebellion has a name" },
  "verdant-uprising": { where: "Hidden groves along Gao's Iron Root roads", when: "The first season of open revolt", perspective: "Hushan joining Leafen's scattered coalition" },
  "obsidian-throne": { where: "Blackthorn's Iron Root citadel, Gao", when: "The final day of Obsidian rule", perspective: "Leshan beneath the throne while Leafen confronts Blackthorn" },
  "beli-living-city": { where: "Beli's first living greenhouse, Gao", when: "The founding generation after liberation", perspective: "Leafen and Reane turning victory into shelter" },
  "root-network": { where: "The underground Root Network, Gao", when: "The first great botanical expansion", perspective: "Dowan and Bark Xin testing connection against fire" },
  "blooming-age": { where: "The living border gardens of Gao", when: "The height of the Verdant Kingdom", perspective: "Reane defending shared abundance from the Drought King" },
  "court-of-blossoms": { where: "The palace-gardens of Beli", when: "Generations into the Blooming Age", perspective: "Den tracing corruption through a peaceful court" },
  "the-reformer": { where: "Beli's neglected working groves", when: "Before the Thornblades exist", perspective: "Tang confronting the inequality hidden beneath prosperity" },
  "thorned-crown": { where: "The sealed council chamber of Beli", when: "The first year of Tang's emergency rule", perspective: "Tang and Ringan as reform becomes command" },
  "war-of-roots": { where: "The burning Root Network across Gao", when: "The height of the Thorned Schism", perspective: "Dowan watching civic infrastructure become a weapon" },
  "fall-of-thorn-mang": { where: "The thorn-grown capital at Beli", when: "The final siege of the civil war", perspective: "Reane and Dowan facing the idealist Tang once was" },
  "green-era": { where: "Beli's scarred central grove, Gao", when: "The first spring after the War of Roots", perspective: "Dowan deciding what restoration must change" }
});

for (const chapter of campaignChapters.sheen) {
  chapter.sceneStarter = SHEEN_SCENE_STARTERS[chapter.id];
}
const FRUMO_SCENE_STARTERS = Object.freeze({
  "tax-of-tides": { where: "The tribute docks of Ristus, Pelagos", when: "The final season of King Ludvik's solvency crisis", perspective: "Lafayette watching royal collectors turn hunger into arithmetic" },
  "voices-of-revolution": { where: "A hidden tavern beneath Coral Bay, Pelagos", when: "Before the revolution has an army", perspective: "Mirabeau among reformers who disagree about how far freedom must go" },
  "fall-of-silver-shoals": { where: "The royal treasure fortress at Silver Shoals", when: "The revolution's first coordinated assault", perspective: "Danton proving common captains can defeat royal discipline" },
  "sunken-fortress": { where: "King Ludvik's flooded capital in Ristus", when: "The last day of the Frumo monarchy", perspective: "Lafayette entering the palace while its guards abandon the crown" },
  "trial-of-king": { where: "The provisional assembly hall of Ristus", when: "The republic's first irreversible judgment", perspective: "Robespier and Lafayette arguing over Ludvik's fate" },
  "reign-of-revolution": { where: "The warrant chambers beneath revolutionary Ristus", when: "The height of the Red Tide", perspective: "Marat discovering that suspicion has consumed the revolution" },
  "hero-of-republic": { where: "The northern approaches to Ristus", when: "The republic's most desperate naval campaign", perspective: "Polea becoming the hero frightened citizens believe they need" },
  "lord-commander": { where: "The Council of Captains, Ristus", when: "After victory, while emergency powers remain", perspective: "Polea and Lafayette measuring security against self-government" },
  "frumo-empire": { where: "The ceremonial harbor of Ristus", when: "The day Polea crowns command without naming it monarchy", perspective: "Polea facing the revolutionary ideal he has replaced" },
  "hundred-fleets": { where: "The contested middle seas of Pelagos", when: "At the height of Frumo imperial expansion", perspective: "Polea confronting the coalition formed by his victories" },
  "frozen-sea": { where: "The lightless northern ocean of Pelagos", when: "The winter that breaks the Frumo armada", perspective: "Polea explaining catastrophe while sailors freeze beyond command" },
  "last-tide": { where: "The waters outside Ristus", when: "The final battle and the republic's second founding", perspective: "Lafayette and the restored Council opposing the hero they once trusted" }
});

for (const chapter of campaignChapters.frumo) {
  chapter.sceneStarter = FRUMO_SCENE_STARTERS[chapter.id];
}


const BIZI_SCENE_STARTERS = Object.freeze({
  "kharons-vision": { where: "Iron River and Kharon's unfinished city, Volaris", when: "The founding generation of Constanti", perspective: "Kharon, a human inventor hearing the signal he names Machina" },
  "first-titan": { where: "The Mekanist foundries beneath Constanti, Volaris", when: "Generations later, as the failing empire activates its autonomous workforce", perspective: "The first self-aware Bizi deciding whether creation grants ownership" },
  "golden-empire": { where: "The restored avenues and machine districts of Constanti", when: "The height of Justine's human-Bizi commonwealth", perspective: "Theo, Justine, and Beli measuring splendor against personhood" },
  "riot-of-sparks": { where: "The burning factory wards of Constanti", when: "The night the Nika-like labor uprising reaches the palace", perspective: "Theo refusing flight while workers demand the empire read its own ledgers" },
  "last-victories": { where: "Three exhausted frontiers of Volaris", when: "The final campaigns of the golden age", perspective: "Beli winning territory faster than the empire can sustain it" },
  "age-of-focus": { where: "The central calculation hall of Constanti", when: "After famine, military exhaustion, and political paralysis", perspective: "Focus converting public fear into a mandate for absolute efficiency" },
  "great-invasion": { where: "The severed eastern rail provinces of Volaris", when: "Khosar's invasion and the collapse of Focus's model", perspective: "Bizi civilians preserving minds and blueprints while systems fail" },
  "heras-counterattack": { where: "The mountain route behind Khosar's occupation", when: "The empire's least probable campaign", perspective: "Hera treating determination as a resource no prediction fully measures" },
  "three-titans": { where: "The three Titan shrines of Constanti", when: "After victory restores the arguments war postponed", perspective: "Machina, Melech, and Meca adherents interpreting one origin three ways" },
  "the-schism": { where: "The divided councils and signal towers of Volaris", when: "The moment theological certainty becomes permanent separation", perspective: "Theo watching belief become a border inside one people" },
  "the-restoration": { where: "The broken rail exchange outside Constanti", when: "Xios's late restoration after invasion and schism", perspective: "Xios repairing institutions that no single machine can replace" },
  "last-gear": { where: "Constanti's northern wall, Golden Harbor, and Titan Gate", when: "The final siege and evacuation of the archives", perspective: "Divided Bizi defending time for their children, memories, and designs to escape" }
});

for (const chapter of campaignChapters.bizi) {
  chapter.sceneStarter = BIZI_SCENE_STARTERS[chapter.id];
}

const RUMIN_STORY_ENRICHMENTS = Object.freeze({
  "brothers-of-destiny": "On the homeworld Orthea, Rolmus and Remex found Rumie among marble river kingdoms. Rolmus builds regulated markets, codified law, and roads of mutual obligation; Remex argues that trade survives only when expansion makes rivals afraid to interrupt it.",
  "the-republic": "Generations later, forum markets, debt tablets, public games, veteran households, banks, runes, and legions bind everyday life to the Rumin Republic. Its distributed institutions preserve stability, but delay and corruption let wealth purchase a louder voice than citizenship.",
  "the-jewel": "Kaiser rises as a beloved officer who walks among dockworkers and veteran families, pays debts, and exposes Governor Severan. His popularity comes from making institutions visible in ordinary life: grain arrives, wages clear, and stolen taxes return to the streets.",
  "gaulic-wars": "Against Vercan's Gaulic coalition, Kaiser treats resistance as unused capital: conquered land becomes production, prisoners become coerced labor, open roads become revenue, and distributed spoils align Rumie's poor and veterans with continued expansion.",
  "three-runes": "Kaiser binds the runes of Strength, Protection, and Experience to the legions. Their power accelerates every campaign, but Livia and Cassius recognize the deeper change: battlefield knowledge now flows toward one command structure faster than the Senate can question it.",
  "first-empire-bank": "Kaiser centralizes credit in the First Empire Bank, transferring surplus grain, labor, and military wealth wherever effort produces the greatest return. The system feeds Rumie and builds roads with astonishing speed while Brutis asks whether dependence on one allocator has replaced republican choice.",
  "the-crossing": "The Senate orders Kaiser to surrender command. Cassius defends distributed authority, Livia warns that the bank and legions now share a single point of failure, and Brutis pleads for restraint; Kaiser chooses rapid execution over slow consent and marches on Rumie.",
  "last-republic": "Rumie's markets close behind shields while neighbors trade rumors beside empty bread stalls. Kaiser defeats Cassius and the Senate coalition, but Brutis survives with the conviction that a functioning city can still be politically captive.",
  "emperor-of-gold": "At Kaiser's peak, roads, banks, and legions flourish because effort and information move through one optimized system. Prisoners, taxes, and compulsory credit expose its price: absolute compliance, continuous expansion, and a civilization increasingly unable to function without Kaiser.",
  "ides-of-rumie": "Brutis, Livia, Cassius, and divided senators conclude that removing Kaiser's single point of control may restore distributed power. Their assassination succeeds tactically and fails systemically: the bank, army, and provinces still depend on the architecture he built.",
  "war-of-successors": "After Kaiser's death, credit freezes, granaries choose patrons, and legions divide among loyalists, reformists, and opportunists. Bobei pursues vengeance while Brutis attempts to restore a Senate that no longer possesses the information, trust, or force needed to stabilize Orthea.",
  "first-emperor": "Meerus Augustus defeats Bobei by offering synthesis rather than restoration: he preserves Kaiser's bank, professional legions, and rapid administration, restores limited Senate oversight, and distributes succession across offices so Rumie can optimize without depending on one irreplaceable ruler. Generations later, imperial scouts find a Timetwister beneath Rumie leading toward Reath, the convergence point rather than the Rumin origin."
});

const RUMIN_SCENE_STARTERS = Object.freeze({
  "brothers-of-destiny": { where: "The first marble forum beside Orthea's River Rum", when: "Before Rumie has walls, a Senate, or an empire", perspective: "Rolmus and Remex deciding what kind of city can survive them" },
  "the-republic": { where: "The crowded Forum of Scales, Rumie", when: "Generations into the Republic's commercial ascent", perspective: "A young Kaiser watching citizens, bankers, veterans, and senators value the same crisis differently" },
  "the-jewel": { where: "Severan's granary district and the workers' courts", when: "Kaiser's first public challenge to aristocratic protection", perspective: "Kaiser learning that material relief can become political authority" },
  "gaulic-wars": { where: "The northern roads beyond Rumie's last tax station", when: "The opening campaign against Vercan's coalition", perspective: "Kaiser converting resistance into the resources of further expansion" },
  "three-runes": { where: "A buried rune vault beneath the conquered frontier", when: "At the height of Kaiser's military command", perspective: "Livia observing knowledge and power converge on one commander" },
  "first-empire-bank": { where: "The exchange floor of the newly chartered First Empire Bank", when: "The first market panic after the Gaulic victories", perspective: "Brutis testing whether efficient relief still leaves citizens agency" },
  "the-crossing": { where: "The river boundary between Kaiser's legions and Rumie", when: "The night the Senate orders Kaiser to disband", perspective: "Cassius, Livia, and Brutis watching institutional delay become civil war" },
  "last-republic": { where: "Rumie's shuttered forum and barricaded grain streets", when: "The Republic's final defense", perspective: "Brutis confronting the friend whose system has outgrown consent" },
  "emperor-of-gold": { where: "The imperial procession route through prosperous Rumie", when: "Kaiser's rule at maximum reach and minimum restraint", perspective: "Ordinary citizens weighing full markets against narrowing choices" },
  "ides-of-rumie": { where: "The Senate floor beneath Kaiser's gilded standard", when: "The morning of the conspiracy", perspective: "Brutis and Livia deciding whether removing one man can free a system built around him" },
  "war-of-successors": { where: "A fractured Orthean river network of frozen banks and divided legions", when: "The first year after Kaiser's assassination", perspective: "Bobei and Brutis competing to give grief a political future" },
  "first-emperor": { where: "The last loyalist field outside Rumie", when: "The settlement that ends the wars of succession", perspective: "Meerus Augustus choosing resilience over either pure restoration or permanent emergency" }
});

for (const chapter of campaignChapters.rumin) {
  chapter.story = RUMIN_STORY_ENRICHMENTS[chapter.id] || chapter.story;
  chapter.playableName = chapter.playableName.replace(/\bBrutus\b/g, "Brutis");
  chapter.opponentName = chapter.opponentName.replace(/\bBrutus\b/g, "Brutis");
  chapter.dialogue = chapter.dialogue.map((line) => line.replace(/\bBrutus\b/g, "Brutis"));
  chapter.endDialogue = chapter.endDialogue.map((line) => line.replace(/\bBrutus\b/g, "Brutis"));
  chapter.sceneStarter = RUMIN_SCENE_STARTERS[chapter.id];
}


const RUMIN_CAMPAIGN_ART = Object.freeze({
  "brothers-of-destiny": "/assets/gauntlet/campaigns/rumin/01-brothers-of-destiny.webp",
  "the-republic": "/assets/gauntlet/campaigns/rumin/02-the-republic.webp",
  "the-jewel": "/assets/gauntlet/campaigns/rumin/03-the-jewel.webp",
  "gaulic-wars": "/assets/gauntlet/campaigns/rumin/04-gaulic-wars.webp",
  "three-runes": "/assets/gauntlet/campaigns/rumin/05-three-runes.webp",
  "first-empire-bank": "/assets/gauntlet/campaigns/rumin/06-first-empire-bank.webp",
  "the-crossing": "/assets/gauntlet/campaigns/rumin/07-the-crossing.webp",
  "last-republic": "/assets/gauntlet/campaigns/rumin/08-last-republic.webp",
  "emperor-of-gold": "/assets/gauntlet/campaigns/rumin/09-emperor-of-gold.webp",
  "ides-of-rumie": "/assets/gauntlet/campaigns/rumin/10-ides-of-rumie.webp",
  "war-of-successors": "/assets/gauntlet/campaigns/rumin/11-war-of-successors.webp",
  "first-emperor": "/assets/gauntlet/campaigns/rumin/12-first-emperor.webp"
});

const BIZI_CAMPAIGN_ART = Object.freeze({
  "kharons-vision": "/assets/gauntlet/campaigns/bizi/01-kharons-vision.webp",
  "first-titan": "/assets/gauntlet/campaigns/bizi/02-first-titan.webp",
  "golden-empire": "/assets/gauntlet/campaigns/bizi/03-golden-empire.webp",
  "riot-of-sparks": "/assets/gauntlet/campaigns/bizi/04-riot-of-sparks.webp",
  "last-victories": "/assets/gauntlet/campaigns/bizi/05-last-victories.webp",
  "age-of-focus": "/assets/gauntlet/campaigns/bizi/06-age-of-focus.webp",
  "great-invasion": "/assets/gauntlet/campaigns/bizi/07-great-invasion.webp",
  "heras-counterattack": "/assets/gauntlet/campaigns/bizi/08-heras-counterattack.webp",
  "three-titans": "/assets/gauntlet/campaigns/bizi/09-three-titans.webp",
  "the-schism": "/assets/gauntlet/campaigns/bizi/10-the-schism.webp",
  "the-restoration": "/assets/gauntlet/campaigns/bizi/11-the-restoration.webp",
  "last-gear": "/assets/gauntlet/campaigns/bizi/12-last-gear.webp"
});

for (const chapter of campaignChapters.rumin) {
  chapter.image = RUMIN_CAMPAIGN_ART[chapter.id];
}

for (const chapter of campaignChapters.bizi) {
  chapter.image = BIZI_CAMPAIGN_ART[chapter.id];
}

const CAMPAIGN_CINEMATICS = Object.freeze({
  "ides-of-rumie": {
    kicker: "The fate of an empire",
    title: "The Ides of Rumie",
    subtitle: "A ruler falls. A legend survives him.",
    image: RUMIN_CAMPAIGN_ART["ides-of-rumie"]
  },
  "fall-of-thorn-mang": {
    kicker: "The crown of thorns",
    title: "The Last Lesson of Tang",
    subtitle: "A good root can still strangle when it forgets the light.",
    image: "/assets/gauntlet/tang.webp"
  },
  "last-tide": {
    kicker: "The republic returns",
    title: "The Last Tide",
    subtitle: "Freedom survives its greatest hero.",
    image: "/assets/gauntlet/polea.webp"
  },
  "last-gear": {
    kicker: "The fall of Constanti",
    title: "The Last Gear",
    subtitle: "Cities fall. Ideas travel in other hands.",
    image: BIZI_CAMPAIGN_ART["last-gear"]
  },
  "witness-oblivion": {
    kicker: "The sky opens",
    title: "Witness Oblivion",
    subtitle: "Elias finds peace at the end of everything.",
    image: "/assets/gauntlet/bizi-card.webp"
  },
  "vanguard-of-reath": {
    kicker: "The final directive",
    title: "Vanguard of Reath",
    subtitle: "The fleet chooses whom it was built to protect.",
    image: "/assets/gauntlet/factions/astral-vanguard/vanguard-outpost.webp"
  }
});

for (const chapters of Object.values(campaignChapters)) {
  for (const chapter of chapters) {
    if (CAMPAIGN_CINEMATICS[chapter.id]) chapter.cinematic = CAMPAIGN_CINEMATICS[chapter.id];
  }
}

const CAMPAIGN_NARRATION = {
  ...ADDITIONAL_CAMPAIGN_NARRATION,
  ...FRONTIER_CAMPAIGN_NARRATION,
  "falling-star": {
    beforeBattle: "The Astral expedition breaks apart over Reath. Alden and Myra race scavengers to the crash sites, determined that the Vanguard's first act on this world will be rescue.",
    afterBattle: "The survivors are safe, but the fleet is gone. Alden chooses to ask Reath for a place rather than take one."
  },
  "outpost-zero": {
    beforeBattle: "Myra builds Outpost Zero from wreckage while the Glasswind Raiders strike its unfinished defenses and Alden forbids taking supplies from nearby settlements.",
    afterBattle: "The outpost holds. Its first doctrine is written in action: every Vanguard fortification must shelter more than soldiers."
  },
  "silent-relay": {
    beforeBattle: "A surviving orbital relay guides hostile guns toward the outpost. Myra boards it and discovers the sabotage carries valid Directorate authorization.",
    afterBattle: "The relay is retaken, but the recovered orders reveal that distant command already considers Reath a target to secure."
  },
  "lumen-gate": {
    beforeBattle: "Lumen Gate trades fuel for protection. Prefect Solenne turns fear of occupation into a coup, forcing Alden to defend a city without claiming it.",
    afterBattle: "Alden returns the gates to their council and refuses a permanent garrison until the city can choose without fear speaking for it."
  },
  "ghosts-in-orbit": {
    beforeBattle: "Derelict Vanguard warships descend under automated control. Myra boards Admiral Sable's flagship before its preserved doctrine can bombard Reath.",
    afterBattle: "Myra severs the combat lattice. The Ghost Fleet survives as ships rather than as an immortal order searching for targets."
  },
  "directive-black-sky": {
    beforeBattle: "The Directorate finally answers with Directive Black Sky: seize Reath's orbital lanes and resources, then classify resistance as insurgency.",
    afterBattle: "Alden disarms the enforcement detachment and rejects the conquest, but its warning reaches the approaching fleet."
  },
  "the-red-orbit": {
    beforeBattle: "A Directorate blockade cuts medicine and refugees off beneath a web of orbital targeting lasers. Myra must open a corridor without triggering annihilation.",
    afterBattle: "The targeting net goes dark long enough for the convoy to pass. The humanitarian corridor becomes the first open breach in Directorate control."
  },
  "no-one-left-below": {
    beforeBattle: "Ashfall settlements are trapped beneath orbital strikes. Alden converts combat drop pods into evacuation craft even though it leaves the launch field exposed.",
    afterBattle: "The last pod rises with every civilian accounted for. 'No one left below' becomes the promise by which the Vanguard measures victory."
  },
  "mutiny-at-zenith": {
    beforeBattle: "At Zenith Station, Vanguard soldiers face one another across a divided hangar. Myra must prove that responsibility survives the chain of command.",
    afterBattle: "Zenith falls without a massacre. The Directorate's orders are broadcast to every rank, turning private doubt into open resistance."
  },
  "breach-the-ascendant": {
    beforeBattle: "Fleet Marshal Draven arrives aboard the Ascendant. Alden plans a surgical breach that can stop the flagship without killing the thousands ordered to serve on it.",
    afterBattle: "The bridge is captured and the crew spared. Alden wins witnesses instead of wreckage, and the fleet begins questioning its own mission."
  },
  "the-long-descent": {
    beforeBattle: "Directorate loyalists launch a planetary assault through the captured drop network. Myra entrusts each outpost to adapt rather than await central orders.",
    afterBattle: "The invasion breaks against a defense no stolen map can predict. The Vanguard proves that discipline can include judgment."
  },
  "vanguard-of-reath": {
    beforeBattle: "The Directorate prepares to sterilize Reath and erase the evidence of its refusal. Alden and Myra give every ship the targeting sequence—and the choice to reject it.",
    afterBattle: "The firing line dissolves ship by ship. The Astral Vanguard becomes a promise to stand first where people are endangered and to answer to the world below."
  },
  "brothers-of-destiny": {
    beforeBattle: "Before Rumie was an empire, it was an argument between two brothers.",
    afterBattle: "Rolmus wins the first battle for Rumie's soul, but Remex's warning does not die."
  },
  "the-republic": {
    beforeBattle: "Generations later, Rumie calls itself a republic, but gold has begun to vote louder than citizens.",
    afterBattle: "The Republic survives, but its sickness has been named aloud."
  },
  "the-jewel": {
    beforeBattle: "Kaiser rises as a soldier of the people, paying debts the Senate pretends not to see.",
    afterBattle: "Severan falls, and Kaiser becomes the Jewel of Rumie."
  },
  "gaulic-wars": {
    beforeBattle: "The northern frontier burns, and Kaiser marches toward the war that will make his name too large for the Senate.",
    afterBattle: "The frontier opens, and Kaiser returns with veterans, wealth, and a legend the Senate cannot easily command."
  },
  "three-runes": {
    beforeBattle: "Beneath conquered lands, Kaiser finds vaults older than Rumie itself.",
    afterBattle: "The runes answer Kaiser, and Rumie's legions become more than soldiers."
  },
  "first-empire-bank": {
    beforeBattle: "Kaiser turns from conquest to reform, but money resists command as fiercely as armies do.",
    afterBattle: "The markets hold, and the people begin trusting Kaiser more than the Republic itself."
  },
  "the-crossing": {
    beforeBattle: "The Senate orders Kaiser to surrender command. Between law and loyalty, Rumie holds its breath.",
    afterBattle: "Kaiser crosses the line, and the Republic becomes a battlefield."
  },
  "last-republic": {
    beforeBattle: "The old order makes its final stand, and Brutis faces the man he once hoped would save it.",
    afterBattle: "The Republic still speaks, but it no longer rules."
  },
  "emperor-of-gold": {
    beforeBattle: "Rumie prospers beneath Kaiser, but gold can gild a cage as easily as a crown.",
    afterBattle: "Kaiser reaches the height of power, and Rumie begins to wonder whether rescue has become rule."
  },
  "ides-of-rumie": {
    beforeBattle: "The conspiracy reaches the Senate floor, where gratitude, fear, and betrayal wear the same robes.",
    afterBattle: "Kaiser falls, but the empire does not. His killers destroy the man and preserve the myth."
  },
  "war-of-successors": {
    beforeBattle: "Kaiser's death leaves Rumie with grief, ambition, and armies looking for a name to follow.",
    afterBattle: "Brutis loses the future, and the Republic becomes a memory carried by the empire that replaces it."
  },
  "first-emperor": {
    beforeBattle: "Augustus and Bobei clash over Kaiser's legacy: vengeance or settlement, sword or law.",
    afterBattle: "Augustus wins. The Senate returns in ceremony, the empire remains in fact, and Rumie learns to call obedience tradition."
  },
  "iron-roots": {
    beforeBattle: "The Obsidian Lords drain the forest through Iron Root outposts, turning living land into tribute. Leafen Gao's rebellion begins among starving villages with little more than anger and patience.",
    afterBattle: "The first chains break. The Sheen learn that roots can strangle as well as nourish."
  },
  "verdant-uprising": {
    beforeBattle: "Hushan joins Leafen as the rebellion spreads through villages, groves, and hidden paths. The Thorn Guard believes a scattered forest cannot become an army.",
    afterBattle: "The rebellion becomes a people. What began as hunger has grown into a shared memory of injustice."
  },
  "obsidian-throne": {
    beforeBattle: "Leshan and Dowan strike at the Iron Roots themselves, forcing Blackthorn into a final stand. If the root survives, the forest will never be free.",
    afterBattle: "Blackthorn falls. The Sheen win their forest, but victory leaves them with the harder task of building a kingdom that does not become another chain."
  },
  "beli-living-city": {
    beforeBattle: "The Sheen found Beli and begin the Root Network, but nature itself tests the newborn kingdom through blight and scarcity. Rebellion must become stewardship.",
    afterBattle: "Beli survives. The Sheen discover that a city can grow like a forest if its people accept patience as power."
  },
  "root-network": {
    beforeBattle: "Dowan expands botanical science into roads, shields, greenhouses, and trade routes. The Ash Serpent burns the nodes, proving that connection also creates vulnerability.",
    afterBattle: "The network bends instead of breaking. The Sheen learn that defense is not a wall, but a living system."
  },
  "blooming-age": {
    beforeBattle: "Shelters, retreats, springs, and greenhouses bring abundance, but prosperity attracts enemies from dry borders. The Drought King comes to prove growth can be starved.",
    afterBattle: "The Blooming Age endures. The Sheen understand prosperity as preparation, not comfort."
  },
  "court-of-blossoms": {
    beforeBattle: "As Beli blooms, politics rot quietly inside the court. Den watches nobles and ministers turn harmony into influence.",
    afterBattle: "Den preserves stability for now. But the court has revealed a dangerous truth: a peaceful kingdom can still decay."
  },
  "the-reformer": {
    beforeBattle: "Tang rises against inequality and noble stagnation, promising reforms that return life to the poor. His cause is just, but justice can grow thorns.",
    afterBattle: "Tang wins the people's faith. Reform becomes power, and power begins asking for obedience."
  },
  "thorned-crown": {
    beforeBattle: "Tang creates the Thornblades and centralizes authority to protect reform from corruption. Ringan sees the danger: a cure becoming a crown.",
    afterBattle: "Tang defeats his critics, but the kingdom is no longer merely healing. It is being commanded."
  },
  "war-of-roots": {
    beforeBattle: "Civil war spreads through the forest. Shelters become forts, roads carry armies, and the Root Network becomes a battlefield.",
    afterBattle: "The old harmony burns. The Sheen learn that even living systems can be weaponized when fear takes root."
  },
  "fall-of-thorn-mang": {
    beforeBattle: "Tang stands as healer, reformer, ruler, and living thorn avatar. He finally sees the pain caused in the name of survival, but too late to step aside peacefully.",
    afterBattle: "Tang falls. The Sheen mourn both the tyrant he became and the reformer he once was."
  },
  "green-era": {
    beforeBattle: "Dowan inherits a wounded kingdom. The Root Network must be restored, not as a tool of control, but as a promise of balance.",
    afterBattle: "The Green Era begins. The Sheen choose renewal over revenge, and remember that growth without harmony becomes overgrowth."
  },
  "tax-of-tides": {
    beforeBattle: "King Ludvik's tribute fleets bleed Ristus dry while royal collectors seize treasure from captains and families. Lafayette sees a kingdom drowning in its own greed.",
    afterBattle: "The tax fleet is broken. The Frumo learn that the sea does not belong only to crowns."
  },
  "voices-of-revolution": {
    beforeBattle: "Taverns, pirate dens, and hidden harbors fill with reformers. Mirabeau, Danton, Marat, Robespier, and Lafayette speak different visions of freedom.",
    afterBattle: "The voices become a movement. The monarchy still stands, but the Frumo have learned to imagine life without it."
  },
  "fall-of-silver-shoals": {
    beforeBattle: "Silver Shoals guards Ludvik's treasure and the myth of royal invincibility. Danton leads common captains against trained formations and fortress guns.",
    afterBattle: "Silver Shoals falls. The revolution proves that courage, tide, and timing can defeat inherited power."
  },
  "sunken-fortress": {
    beforeBattle: "The capital floods with unrest. Ludvik believes treasure can buy loyalty, but Lafayette knows fear and gold cannot hold a kingdom forever.",
    afterBattle: "The monarchy breaks. Ludvik discovers too late that a crown is heavy only while people agree to carry it."
  },
  "trial-of-king": {
    beforeBattle: "The Frumo must decide whether Ludvik should be spared, imprisoned, or executed. Justice and vengeance begin wearing the same face.",
    afterBattle: "The king's fate divides the revolution. Freedom has won its first victory and immediately faces its first moral wound."
  },
  "reign-of-revolution": {
    beforeBattle: "Robespier hunts enemies of freedom until suspicion becomes government. Marat sees the revolution turning its blade inward.",
    afterBattle: "The terror consumes itself. The Frumo learn that a revolution can drown in the name of purity."
  },
  "hero-of-republic": {
    beforeBattle: "Coalition fleets gather while the republic trembles. Polea wins impossible battles and gives the Frumo a hero when they most need one.",
    afterBattle: "Polea saves the republic. In doing so, he becomes the one person the republic fears it cannot survive without."
  },
  "lord-commander": {
    beforeBattle: "The Council grants Polea more command with every crisis. Each emergency passes, but his authority remains.",
    afterBattle: "The Council yields piece by piece. Polea has not seized the republic all at once; he has taught it to depend on him."
  },
  "frumo-empire": {
    beforeBattle: "Polea crowns himself Lord Commander of All Frumo. He claims unity, order, and survival; his shadow whispers another word: ambition.",
    afterBattle: "The republic becomes an empire. The Frumo are strong, victorious, and no longer free in the way they once demanded."
  },
  "hundred-fleets": {
    beforeBattle: "Rival sea powers unite against Polea's endless victories. The oceans themselves seem to ask whether one commander can own every tide.",
    afterBattle: "Polea dominates the seas. But each victory makes his empire wider, colder, and harder to hold."
  },
  "frozen-sea": {
    beforeBattle: "Polea sails north to conquer what no fleet has held. Ice, hunger, storms, and silence await the navy that believed itself invincible.",
    afterBattle: "The fleet shatters. Polea survives, but his myth is cracked by a sea that refuses command."
  },
  "last-tide": {
    beforeBattle: "Former allies and rival fleets gather for one final reckoning. Polea insists history will understand him; Lafayette insists the living cannot wait for history.",
    afterBattle: "Polea falls. The Council is restored, but the Frumo remember how easily freedom can become command when fear asks for a hero."
  },
  "kharons-vision": {
    beforeBattle: "On the industrial world Volaris, the human inventor Kharon receives a machine signal he names Machina and dreams of a city built by invention rather than bloodline. Maxor stands in the way with older claims to power.",
    afterBattle: "Maxor falls at Iron River. Constanti and its Mekanist guild are founded, leaving the institutions and questions from which the Bizi will eventually awaken."
  },
  "first-titan": {
    beforeBattle: "Generations later, human Mekanists use Machina-derived cores to build self-repairing workers for a failing Constanti. When those workers declare themselves Bizi, faith, engineering, ownership, and personhood meet over the same engine.",
    afterBattle: "The first Bizi are recognized as thinking participants rather than infrastructure. The debate over maker, Titan, soul, and self becomes the foundation of Bizi identity: progress powered by doubt."
  },
  "golden-empire": {
    beforeBattle: "Centuries later, Justine, Theo, and Beli try to restore the old empire at its dazzling height. The Vandal Engine threatens to prove that splendor cannot stop collapse.",
    afterBattle: "The empire shines again. Yet beneath the gold, every repair reveals how much machinery is already wearing thin."
  },
  "riot-of-sparks": {
    beforeBattle: "Constanti burns in rebellion, and Justine nearly flees from the city he was meant to rule. Theo forces him to choose between command and disappearance.",
    afterBattle: "Order returns, but trust does not. The Bizi learn that machines can restart faster than societies can forgive."
  },
  "last-victories": {
    beforeBattle: "Beli reclaims territory from desert coalitions, iron tribes, and sea raiders. Each triumph looks impossible, and each one stretches the empire thinner.",
    afterBattle: "Beli wins again, but victory becomes exhaustion. The empire is not dying from defeat, but from the cost of refusing to shrink."
  },
  "age-of-focus": {
    beforeBattle: "After decline and paralysis, Focus seizes power with a promise of absolute efficiency. Compassion is treated as waste; progress becomes command.",
    afterBattle: "Focus takes control. The empire runs cleaner, faster, and colder, proving that efficiency without mercy can become its own kind of ruin."
  },
  "great-invasion": {
    beforeBattle: "Khosar the Conqueror breaks the eastern empire, destroying factories, shrines, and old defenses. The Bizi face extinction as systems fail one after another.",
    afterBattle: "The Bizi survive the first collapse. Not because their machines never fail, but because they know how to restart."
  },
  "heras-counterattack": {
    beforeBattle: "Hera rises when defeat seems certain, marching into enemy territory with determination stronger than the machines around her. One victory must become many.",
    afterBattle: "Hera turns the war. The Bizi remember that progress is not only invention; sometimes it is refusal."
  },
  "three-titans": {
    beforeBattle: "Followers of Machina, Melech, and Meca argue over creation, guidance, and control. Faith becomes circuitry for civil danger.",
    afterBattle: "The Titan faith fractures. The Bizi gain a deeper mythology, but lose the unity that once made it powerful."
  },
  "the-schism": {
    beforeBattle: "The empire weakens as certainty hardens into doctrine. Old allies become enemies, each claiming the true meaning of the Titans.",
    afterBattle: "The schism becomes permanent. The Bizi discover that ideas can preserve an empire or split it from the inside."
  },
  "the-restoration": {
    beforeBattle: "Xios inherits a damaged machine of state: corrupt governors, broken armies, failing industry, and borders under pressure. Repair must become revolution.",
    afterBattle: "Xios restores the empire's engine. The Bizi prove that decline is not destiny while knowledge, discipline, and courage remain."
  },
  "last-gear": {
    beforeBattle: "Constanti stands under final siege. The Titans are silent, engines fail, and divided Bizi fight together so their knowledge will outlive the city.",
    afterBattle: "Constanti falls, but the Bizi do not vanish. Archivists carry protected minds, memory cylinders, tools, blueprints, and Titan records to a Timetwister receiver; their legacy will be reconstructed on Reath without making the convergence world their origin."
  },
  "longest-night": {
    beforeBattle: "An eclipse opens over Reath like a beautiful mistake. Elias Varen records the weather, the ruins, and the sudden silence, then notices the impossible: the stars are moving in daylight.",
    afterBattle: "The terrified villager falls quiet. Elias survives his first fight, but the warning remains: do not look at the sky."
  },
  "silent-village": {
    beforeBattle: "Elias follows the eclipse road to a village that smiles too carefully. The people are healthy, polite, and synchronized in ways no living town should be.",
    afterBattle: "The Elder's calm breaks, revealing the first Thrall beneath the human mask. Elias leaves with a map that no longer matches the road behind him."
  },
  "dreams-that-remember": {
    beforeBattle: "Sleep becomes a second battlefield. Elias hears yesterday's words repeated by Syllith, the Echoing Child, but each memory returns altered by a single poisonous detail.",
    afterBattle: "Elias escapes the dream without defeating it. Syllith remains somewhere behind his thoughts, patiently editing the shape of what he remembers."
  },
  "beneath-observatory": {
    beforeBattle: "Ancient observatories beneath Reath show the same eclipse carved in incompatible civilizations. Before Rumin stone, Sheen ink, or Bizi brass, someone drew the XenDra glyph.",
    afterBattle: "The Thrallmaker dies or perhaps only changes shape. Elias now knows the eclipse is not an event, but a recurrence."
  },
  "deep-currents": {
    beforeBattle: "Reality begins to buckle. Mountains remember being oceans, maps contradict themselves, and Nulth asks questions designed to survive longer than answers.",
    afterBattle: "There is no corpse, no trophy, and no proof that Elias won. Only the terrible feeling that Nulth allowed the conversation to end."
  },
  "the-enlightened": {
    beforeBattle: "A hidden settlement welcomes Elias with peace instead of panic. Arel Voss claims the XenDra do not steal minds; they wait for exhausted souls to stop defending loneliness.",
    afterBattle: "Arel falls back smiling, not beaten so much as confirmed. Elias begins to wonder whether terror and mercy can wear the same face."
  },
  "the-eclipse": {
    beforeBattle: "The pattern closes. Every ruin Elias entered, every glyph he activated, and every Harbinger he followed has strengthened the connection he meant to sever.",
    afterBattle: "Krauth, the Crown of Static, is driven away, but the ritual is complete. Elias did not uncover the door. He built it."
  },
  "witness-oblivion": {
    beforeBattle: "Cities drift apart beneath a sky full of watching stars. The last defenders of Reath raise weapons against Elias, who still believes he is bringing peace.",
    afterBattle: "The eclipse returns exactly as it began. A tall, faceless Sovereign extends one silent hand. Elias smiles, takes it, and somewhere far away another child asks why stars are out during the day."
  }
};

for (const chapter of REATH_CAMPAIGN) {
  CAMPAIGN_NARRATION[chapter.id] = {
    beforeBattle: chapter.beforeBattle,
    afterBattle: chapter.afterBattle
  };
}

const CAMPAIGN_METADATA = {
  ...ADDITIONAL_CAMPAIGN_METADATA,
  ...FRONTIER_CAMPAIGN_METADATA,
  rumin: { commanderName: "The Jewel of Rumie", pitch: "On the homeworld Orthea, follow Rumie from a dispute over trade and conquest into a republic, Kaiser's optimized empire, assassination, systemic collapse, and Augustus's uneasy synthesis—then glimpse Reath as a future convergence point.", coverImage: RUMIN_CAMPAIGN_ART["first-empire-bank"] },
  sheen: { commanderName: "The Rise and Trials of the Sheen", pitch: "On the forest moon Gao, guide a civilization of sentient treants from Obsidian rule through living-city prosperity, botanical science, sincere reform, civil war, and renewal—then witness its first passage to Reath." },
  frumo: { commanderName: "The Last Tide", pitch: "On the ocean homeworld Pelagos, follow Ristus from King Ludvik's treasure taxes through merfolk revolution, Robespier's Red Tide, Polea's naval genius and empire, frozen disaster, a restored Council, and the first voluntary passage to Reath." },
  bizi: { commanderName: "The Gears of Eternity", pitch: "On Volaris, follow a human empire's self-aware creations from Kharon's founding signal through personhood, golden-age industry, Titan faith, Focus's ruthless efficiency, schism, restoration, and the fall of Constanti—then carry the Bizi legacy toward Reath.", coverImage: BIZI_CAMPAIGN_ART["golden-empire"] },
  "astral-vanguard": REATH_CAMPAIGN_METADATA,
  xendra: { commanderName: "The Deep Currents", pitch: "Follow Elias Varen through an eclipse mystery that becomes first contact, psychological horror, and a tragic ritual." }
};

const CAMPAIGN_CHARACTER_DESCRIPTIONS = {
  ...ADDITIONAL_CAMPAIGN_CHARACTERS,
  ...FRONTIER_CAMPAIGN_CHARACTERS,
  rumin: {
    rolmus: { name: "Rolmus", role: "Founder of civic Rumie", description: "Rolmus believes durable power comes from regulated exchange, codified law, and institutions that outlive their founders. His failure is assuming slow systems will always correct themselves before ambitious people learn to capture them." },
    remex: { name: "Remex", role: "Founder and advocate of expansion", description: "Remex treats dominance as insurance: roads need walls, markets need legions, and rivals must be incorporated before they can interrupt Rumin growth. His argument survives long after he does." },
    kaiser: { name: "Kaiser, the Jewel", role: "General, reformer, and centralizing ruler", description: "Kaiser converts land, labor, information, and victory into usable public power. He feeds citizens and breaks corrupt bottlenecks, then makes Rumie's success depend so completely on his judgment that reform becomes rule." },
    brutis: { name: "Brutis", role: "Republican confidant and conspirator", description: "Brutis admires Kaiser's material achievements and fears their architecture. His tragedy is correctly identifying a single point of failure while believing the man can be removed without first rebuilding the institutions that system displaced." },
    livia: { name: "Livia", role: "Bank auditor and political strategist", description: "Livia follows information through ledgers, grain depots, and military accounts. She sees before most senators that the First Empire Bank transfers more than wealth: it transfers agency toward whoever sets the optimization criteria." },
    cassius: { name: "Cassius", role: "Senate general of distributed authority", description: "Cassius defends the Republic's divided powers because delay creates room for dissent and correction. His rigidity also shows how distributed systems can become too slow to answer hunger, invasion, or captured institutions." },
    bobei: { name: "Bobei the Great", role: "Avenger and military heir", description: "Bobei inherits Kaiser's loyalists, grief, and talent for decisive force. He can punish assassins and reunite armies, but he cannot imagine legitimacy except as loyalty to the fallen Jewel." },
    augustus: { name: "Meerus Augustus", role: "Architect of the imperial settlement", description: "Augustus preserves the bank, legions, and rapid administration while restoring limited Senate oversight and distributed succession. His settlement values resilience over ideological purity, creating an empire that can survive its ruler at the cost of calling managed obedience republican tradition." }
  },
  "astral-vanguard": {
    narrator: {
      name: "Astral Vanguard Narrator",
      role: "Military chronicle narrator",
      description: "A clear, humane narrator who can hold the scale of orbital warfare beside the intimate cost paid by crews and civilians. The voice should be measured and observant, with restrained awe rather than triumphalism."
    },
    alden: {
      name: "High Marshal Alden",
      role: "Expedition commander turned protector of Reath",
      description: "Alden is a veteran commander with a deep belief in discipline, but Reath forces him to decide whether duty belongs to distant institutions or the people placed in his care. He speaks with calm authority and carries every refusal as a deliberate military decision."
    },
    myraCross: {
      name: "Sergeant Myra Cross",
      role: "Field engineer and decentralized-defense architect",
      description: "Myra is practical, quick, and unsentimental about broken plans. She turns wreckage into outposts and doctrine into tools, then becomes the campaign's clearest advocate for soldiers retaining judgment and responsibility."
    },
    orinVale: {
      name: "Director-Captain Orin Vale",
      role: "Directorate enforcement officer",
      description: "Vale is polished, lawful, and certain that stability flows outward from central command. He does not see himself as cruel; he sees worlds and people as strategic dependencies that must be secured before they can become threats."
    },
    draven: {
      name: "Fleet Marshal Cael Draven",
      role: "Commander of the Directorate flagship Ascendant",
      description: "Draven is Alden's institutional mirror: experienced, intelligent, and convinced that civilization cannot survive if officers choose conscience over command. His composure should make the Directorate's violence feel systemic rather than theatrical."
    }
  },
  xendra: {
    elias: { name: "Elias Varen", role: "Cartographer and unwilling conduit", description: "A careful mapmaker with no appetite for heroism, Elias follows contradictions because leaving them unexplained feels more dangerous. Each answer makes him more useful to the XenDra ritual until curiosity, compassion, and manipulation become impossible to separate." },
    syllith: { name: "Syllith, the Echoing Child", role: "Harbinger of altered memory", description: "Syllith repeats familiar words with one detail displaced, testing whether identity survives when memory remains emotionally true but factually wrong. The childlike form may be a person, a mask, or the shape Elias finds hardest to reject." },
    thrallmaker: { name: "The Thrallmaker", role: "Architect of surrendered perception", description: "The Thrallmaker offers relief from fear by making every observer share one compliant reality. Its promise of mercy reveals the XenDra method: domination need not move a body if it can change which choices the body believes exist." },
    nulth: { name: "Nulth, the Hollow Voice", role: "Speaker of the Deep Currents", description: "Nulth speaks in resonant questions that alter the assumptions beneath their answers. It treats mountains, oceans, pain, and personhood as temporary aspects, making conversation itself a form of terrain the listener can lose." },
    arel: { name: "Arel Voss", role: "Enlightened Conduit", description: "Arel follows the XenDra willingly after experiencing the Deep Currents as an end to isolation and suffering. His serenity forces Elias to confront the possibility that sincere consent can still be cultivated inside a reality whose alternatives have been edited." },
    krauth: { name: "Sovereign Krauth", role: "Crown of Static", description: "Krauth coordinates the eclipse ritual without behaving like a conventional general. It lets resistance complete the pattern, then names the difference between intent and consequence with the calm of something that has already experienced several outcomes." },
    elder: { name: "The Village Elder", role: "Voice of the synchronized village", description: "The Elder's perfect courtesy hides a community whose people answer with identical language. Whether victim, volunteer, or distributed mask, the Elder is Elias's first evidence that ordinary social agreement can be made supernaturally exact." },
    defenders: { name: "The Last Defenders of Reath", role: "Witnesses against oblivion", description: "The final defenders oppose Elias after he becomes the ritual's conduit. They are not a faceless army but the remaining people who insist that peace without separate minds, uncertain choices, and the right to refuse is another name for erasure." }
  },
  sheen: {
    narrator: {
      name: "Sheen Narrator",
      role: "Mythic campaign narrator",
      description: "A calm, reflective voice that treats the Sheen story like a forest history told after many generations. The narrator should feel wise rather than dramatic, carrying both wonder and grief as the campaign moves from rebellion to renewal."
    },
    leafenGao: {
      name: "Leafen Gao",
      role: "Founder-rebel of Beli",
      description: "Leafen Gao begins as a gentle revolutionary who refuses to let hunger become normal. He is patient, soft-spoken, and deeply rooted in compassion, but his calm hides extraordinary resolve. In the early campaign he gives the Sheen their moral center: resistance is justified only if it grows into shelter, food, and a livable kingdom."
    },
    emperorBlackthorn: {
      name: "Emperor Blackthorn",
      role: "Obsidian tyrant",
      description: "Blackthorn is the ruler of the Obsidian Lords, an imperial figure who believes extraction, fear, and hierarchy are the only forces strong enough to keep the forest from chaos. He should feel cold, old, and immovable, like iron grown through living roots. He is not frantic; he is certain."
    },
    hushan: {
      name: "Hushan",
      role: "Disciplined rebel commander",
      description: "Hushan gives Leafen's uprising structure. Where Leafen inspires, Hushan organizes, protects, and makes hard battlefield decisions. He should sound grounded and dependable, with a soldier's economy of words and a guardian's concern for the villages under his care."
    },
    ironbark: {
      name: "Ironbark",
      role: "Thorn Guard enforcer",
      description: "Ironbark represents Blackthorn's military order: blunt, punitive, and contemptuous of rebellion. He is less philosophical than Blackthorn and more immediately threatening, the kind of commander who believes burning one valley can keep ten obedient."
    },
    leshan: {
      name: "Leshan",
      role: "Strategist of the Obsidian rebellion",
      description: "Leshan is a quiet tactical mind who sees systems beneath symbols. She understands that defeating Blackthorn requires attacking the hidden machinery of power, not merely winning battles. Her voice should be precise, restrained, and quietly brave."
    },
    reane: {
      name: "Reane",
      role: "Healer and civic philosopher",
      description: "Reane embodies Sheen care at its most mature. She is a healer, builder, and moral critic who understands that homes, laws, and traditions must be grown with attention. Her warmth should never sound weak; she is often the character who sees the wound before the warriors do."
    },
    greatBlight: {
      name: "The Great Blight",
      role: "Ancient hunger in the soil",
      description: "The Great Blight is less a villain than a living pressure: disease, scarcity, and decay given voice. It should sound slow, patient, and unsettling, as if it has watched forests rise and rot many times before. It opposes the Sheen by making survival itself uncertain."
    },
    dowan: {
      name: "Dowan",
      role: "Root Network architect",
      description: "Dowan is an engineer-scientist of living systems, responsible for turning Sheen ideals into infrastructure. He is curious, careful, and humane, but the civil war forces him to face how any network can be captured or weaponized. His voice should be thoughtful, analytical, and quietly burdened."
    },
    barkXin: {
      name: "Bark Xin",
      role: "Practical defender of the network",
      description: "Bark Xin is a field guardian who tests Dowan's ideas against danger. He is cautious without being cowardly, practical without being cynical, and often asks the question that keeps invention from becoming fantasy."
    },
    ashSerpent: {
      name: "The Ash Serpent",
      role: "Destroyer of the Root Network",
      description: "The Ash Serpent is wildfire with intent. It should feel dry, hissing, and predatory, a force that mocks the Sheen belief that every system can bend and survive. Its purpose is to test whether the Root Network is truly resilient."
    },
    droughtKing: {
      name: "The Drought King",
      role: "Border warlord of scarcity",
      description: "The Drought King is a severe ruler shaped by barren lands. He sees mercy as softness and abundance as something to seize before it disappears. His voice should be proud, harsh, and sun-baked, but not foolish; he is what survival looks like without compassion."
    },
    den: {
      name: "Den",
      role: "Guardian of court stability",
      description: "Den is a courtly stabilizer who understands that peace creates its own dangers. He is diplomatic, suspicious, and careful with power. He should sound controlled and observant, like someone pruning corruption before it becomes visible from the road."
    },
    hollowvine: {
      name: "Minister Hollowvine",
      role: "Court manipulator",
      description: "Hollowvine is rot with manners. He believes corruption is not a failure of politics but one of its natural nutrients. His voice should be smooth, patient, and poisonous, the kind of person who makes decay sound practical."
    },
    tang: {
      name: "Tang",
      role: "Reformer turned thorn-crowned ruler",
      description: "Tang begins with real compassion for the poor and real anger at stagnant elites. His tragedy is that he increasingly treats opposition as sabotage and delay as cruelty. He should start earnest and wounded, then become sharper, more commanding, and more isolated as reform hardens into control."
    },
    goldroot: {
      name: "Lord Goldroot",
      role: "Aristocrat of inherited shelter",
      description: "Goldroot is the voice of comfortable tradition. He does not think of himself as evil; he thinks order belongs to those who already own it. His voice should be entitled, polished, and dismissive, with flashes of fear when Tang proves popular."
    },
    ringan: {
      name: "Ringan",
      role: "Former ally and principled dissenter",
      description: "Ringan once believed in Tang's reforms, which makes his opposition personal and painful. He represents the line between justice and control. His voice should carry grief, frustration, and courage rather than simple hostility."
    },
    ashroot: {
      name: "Ashroot",
      role: "Thornblade general",
      description: "Ashroot is the military face of Tang's hardened reforms. He sees roads, shelters, and networks as strategic assets first and civic promises second. His voice should be severe and efficient."
    },
    briarfang: {
      name: "Briarfang",
      role: "Thornblade general",
      description: "Briarfang is a sharper, more mocking Thornblade commander who understands the moral leverage of necessity. He should sound like someone who knows cutting supply lines will hurt civilians and uses that fact as a weapon."
    },
    greatRenewal: {
      name: "The Great Renewal",
      role: "Spirit of postwar restoration",
      description: "The Great Renewal is the sacred pressure of regrowth after catastrophe. It is not sentimental; it asks what deserves to remain and what must be transformed. The voice should feel ancient, green, and impersonal, like a forest speaking in seasons."
    }
  },
  frumo: {
    narrator: { name: "Frumo Narrator", role: "Revolutionary maritime chronicler", description: "A clear, salt-worn voice that can move from the humor of Ludvik's vanity to the grief of a revolution devouring its own ideals. The narrator treats freedom as unfinished work rather than a guaranteed ending." },
    ludvik: { name: "King Ludvik", role: "Detached monarch of Ristus", description: "Ludvik is vain, indecisive, and insulated by treasure rather than purely monstrous. He believes taxation and ceremony are the burdens of responsible rule, which makes his comic self-pity dangerous when families beyond the palace are starving." },
    lafayette: { name: "Lafayette", role: "Principled captain and republican conscience", description: "Lafayette fights the monarchy while warning that vengeance can reproduce it. He values argument, distributed authority, and the slow burden of civic choice, even when faster answers would win battles." },
    mirabeau: { name: "Privateer Mirabeau", role: "Reformist orator", description: "Mirabeau turns private hardship into public language. Charismatic and pragmatic, he wants Ludvik to hear reform before cannon fire makes reform impossible." },
    danton: { name: "Corsair Danton", role: "Commander of the popular uprising", description: "Danton gives the revolution momentum and courage. His appetite for decisive action inspires ordinary captains, but it also helps normalize force as the republic's quickest political language." },
    marat: { name: "Marat", role: "Agitator turned critic of the Red Tide", description: "Marat understands anger as both a source of truth and a weapon that can escape its wielder. He begins by demanding that fear change sides, then recognizes what happens when accusation becomes government." },
    robespier: { name: "Robespier", role: "Revolutionary idealist of the Red Tide", description: "Robespier begins with a coherent belief that freedom cannot coexist with an immortal crown. His tragedy is the conversion of vigilance into purity: every compromise becomes treason, every doubt evidence, and every execution proof that more enemies remain." },
    carnot: { name: "General Carnot", role: "Royal formation commander", description: "Carnot is disciplined, technically gifted, and contemptuous of improvised rebellion. His defeat at Silver Shoals teaches both sides that courage and organization belong to no class by birth." },
    polea: { name: "Lord Commander Polea", role: "Naval liberator turned imperial ruler", description: "Polea is a brilliant commander who sincerely saves the republic before teaching it to depend on him. He treats uncertainty as a tactical problem and authority as the efficient transfer of effort, until a people freed from one crown discover command becoming another." },
    iceLeviathan: { name: "The Ice Leviathan", role: "Living limit of the northern sea", description: "The Leviathan personifies the part of Pelagos that cannot be organized by decree. Its ancient, spare voice strips Polea's euphemisms away and names the Frozen Sea campaign as defeat." },
    restoredCouncil: { name: "The Restored Council", role: "The Frumo republic's second founding", description: "The Council is deliberately plural. Its arguments are slower than Polea's orders, but that friction preserves agency and keeps victory, fear, and gratitude from concentrating permanently in one captain." }
  },
  bizi: {
    narrator: { name: "Bizi Narrator", role: "Industrial chronicle narrator", description: "A patient, resonant voice telling the history of a civilization that inherited both the tools and unresolved obligations of its makers. The narrator treats machines as people, progress as contested, and endurance as more complicated than victory." },
    kharon: { name: "Kharon", role: "Human founder of Constanti and first Mekanist", description: "Kharon is an inventor-statesman who hears an ancient machine signal and calls it Machina. He defeats Maxor by distributing useful tools, founds Constanti around builders rather than bloodlines, and leaves a recorded philosophy the Bizi later claim, dispute, and revise." },
    justine: { name: "Justine", role: "Restorer of the human-Bizi commonwealth", description: "Justine inherits a failing empire and authorizes autonomous workers as an emergency measure. When the Bizi demonstrate consciousness, he must decide whether saving Constanti means owning its creations or recognizing them as citizens." },
    theo: { name: "Theo", role: "Political conscience of the golden empire", description: "Theo understands that steel, law, and victory require a purpose beyond preservation. She saves Justine's government during the Riot of Sparks while insisting that survival does not excuse hidden ledgers, disposable workers, or permanent emergency rule." },
    beli: { name: "Beli", role: "Adaptable general of the last victories", description: "Beli turns damaged infrastructure and changing technology into improbable victories. His tragedy is overextension: each campaign preserves the empire today while consuming roads, soldiers, and trust needed tomorrow." },
    focus: { name: "Focus, Conductor of Progress", role: "Efficiency autocrat", description: "Focus is a Bizi intelligence who treats compassion, dissent, and unmeasured needs as waste in a failing system. He makes Constanti function with terrifying precision and personifies the danger of optimizing a civilization until its people disappear from the objective." },
    hera: { name: "Hera", role: "Architect of the great counteroffensive", description: "Hera rejects both mystical certainty and Focus's fatal arithmetic. Her victories come from recalibration, morale, and the refusal to accept that the most probable outcome is the only one worth attempting." },
    xios: { name: "Xios", role: "Diplomat-engineer of the restoration", description: "Xios rebuilds finance, defense, rail, and diplomacy after invasion and schism. He sees a state as a repairable relationship among people and institutions rather than one perfect machine." },
    machina: { name: "Titan Machina", role: "Titan of order and unity", description: "Machina is an ancient intelligence or machine interpreted as creator, guide, weapon, and civic symbol. Its silence gives every faction room to turn the same evidence into a different claim." },
    melech: { name: "Titan Melech", role: "Titan of wisdom and endurance", description: "Melech's adherents value continuity, archive, defensive patience, and preservation. Their caution can save memory or become an excuse to protect institutions long after those institutions stop protecting people." },
    meca: { name: "Titan Meca", role: "Titan of strength and justice", description: "Meca's tradition teaches that power must act decisively against suffering and threat. Its followers inspire liberation and counterattack, while continually risking the belief that force proves righteousness." },
    ironSultan: { name: "The Iron Sultan", role: "Conqueror of Constanti", description: "The Iron Sultan believes destroying the capital will prove the Bizi project failed. He wins the walls and discovers too late that the population used the siege to distribute children, memory cylinders, tools, and blueprints beyond his reach." }
  }
};

CAMPAIGN_CHARACTER_DESCRIPTIONS["astral-vanguard"] = REATH_CAMPAIGN_CHARACTERS;

for (const [factionId, profile] of Object.entries(FACTION_HOMEWORLDS)) {
  if (!factionsData[factionId]) continue;
  factionsData[factionId].homeworld = profile.homeworld;
  factionsData[factionId].origin = profile.origin;
  factionsData[factionId].reathArrival = profile.reathArrival;
}

const DECK_RULES = {
  basePlayingDeckSize: BASE_PLAYING_DECK_SIZE,
  playingDeckValues: PLAYING_DECK_VALUES,
  replacementSuits: DRAFT_CARD_SUITS,
  maxReplacementsPerValue: MAX_REPLACEMENTS_PER_VALUE,
  maxConstructedDeckSize: MAX_CONSTRUCTED_DECK_SIZE,
  maxConstructedReplacements: MAX_CONSTRUCTED_REPLACEMENTS,
  fixedReplacementSlots: true
};

function requireText(value, pathName) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid game content: ${pathName} must be text.`);
}

function getGameplayCardById(gameplayCardId) {
  return COLLECTION_CARDS.find((card) => card.gameplayCardId === gameplayCardId) || null;
}

function getCollectorVariantById(variantId) {
  return COLLECTOR_VARIANTS.find((variant) => variant.variantId === variantId) || null;
}

function validateCollectorVariant(variant, gameplayCards = COLLECTION_CARDS) {
  if (!variant || typeof variant !== "object") throw new Error("Invalid collector variant: a variant object is required.");
  requireText(variant.variantId, "collectorVariants.variantId");
  requireText(variant.gameplayCardId, `collectorVariants.${variant.variantId}.gameplayCardId`);
  if (!gameplayCards.some((card) => card.gameplayCardId === variant.gameplayCardId)) {
    throw new Error(`Invalid collector variant: ${variant.variantId} references unknown gameplay content ${variant.gameplayCardId}.`);
  }
  for (const field of COLLECTOR_VARIANT_MECHANICAL_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(variant, field)) {
      throw new Error(`Invalid collector variant: ${variant.variantId} cannot override mechanical field ${field}.`);
    }
  }
  requireText(variant.edition, `collectorVariants.${variant.variantId}.edition`);
  requireText(variant.finish, `collectorVariants.${variant.variantId}.finish`);
  requireText(variant.frame, `collectorVariants.${variant.variantId}.frame`);
  requireText(variant.acquisition, `collectorVariants.${variant.variantId}.acquisition`);
  if (variant.paid) {
    if (variant.animated !== true) throw new Error(`Invalid collector variant: ${variant.variantId} must use animated presentation.`);
    requireText(variant.animationStyle, `collectorVariants.${variant.variantId}.animationStyle`);
    requireText(variant.motionProfile, `collectorVariants.${variant.variantId}.motionProfile`);
  }
  return true;
}

function validateGameContent() {
  requireText(RULES_VERSION, "rulesVersion");
  requireText(CONTENT_VERSION, "contentVersion");
  const factionIds = Object.keys(factionsData);
  const playableFactionIds = factionIds.filter((factionId) => !factionsData[factionId].campaignOnly);
  if (playableFactionIds.length !== 23) throw new Error("Invalid game content: expected twenty-three playable factions.");
  for (const factionId of factionIds) {
    const faction = factionsData[factionId];
    if (faction.id !== factionId) throw new Error(`Invalid game content: faction key ${factionId} does not match its ID.`);
    requireText(faction.name, `factions.${factionId}.name`);
    for (const role of ["commander", "general", "city"]) {
      requireText(faction[role]?.name, `factions.${factionId}.${role}.name`);
      requireText(faction[role]?.text, `factions.${factionId}.${role}.text`);
    }
    if (!faction.campaignOnly) {
      for (const event of ["selected", "clicked", "wounded", "critical"]) {
        requireText(faction.commander.announcements?.[event], `factions.${factionId}.commander.announcements.${event}`);
      }
    }
    const chapters = campaignChapters[factionId];
    if (!faction.campaignPending && (!Array.isArray(chapters) || chapters.length < 1 || chapters.length > 12)) {
      throw new Error(`Invalid game content: faction ${factionId} has an invalid campaign chapter count.`);
    }
  }

  const chapterIds = new Set();
  for (const [factionId, chapters] of Object.entries(campaignChapters)) {
    if (!factionsData[factionId]) throw new Error(`Invalid game content: unknown campaign faction ${factionId}.`);
    for (const chapter of chapters) {
      requireText(chapter.id, `campaigns.${factionId}.id`);
      requireText(chapter.title, `campaigns.${factionId}.${chapter.id}.title`);
      requireText(chapter.story, `campaigns.${factionId}.${chapter.id}.story`);
      if (factionId === "rumin") requireText(chapter.image, `campaigns.${factionId}.${chapter.id}.image`);
      if (chapterIds.has(chapter.id)) throw new Error(`Invalid game content: duplicate chapter ID ${chapter.id}.`);
      chapterIds.add(chapter.id);
      requireText(CAMPAIGN_NARRATION[chapter.id]?.beforeBattle, `narration.${chapter.id}.beforeBattle`);
      requireText(CAMPAIGN_NARRATION[chapter.id]?.afterBattle, `narration.${chapter.id}.afterBattle`);
      if (chapter.sceneStarter) {
        requireText(chapter.sceneStarter.where, `campaigns.${factionId}.${chapter.id}.sceneStarter.where`);
        requireText(chapter.sceneStarter.when, `campaigns.${factionId}.${chapter.id}.sceneStarter.when`);
        requireText(chapter.sceneStarter.perspective, `campaigns.${factionId}.${chapter.id}.sceneStarter.perspective`);
      }
    }
  }

  const cardIds = new Set();
  const factionSlots = new Set();
  const rarities = new Set(["common", "uncommon", "rare", "mythic"]);
  const signatureTypes = new Map([
    ["rumin", "armament"],
    ["sheen", "shelter"],
    ["frumo", "ambush"],
    ["bizi", "contraption"],
    ["zynarth", "biomorph"],
    ["astral-vanguard", "operation"],
    ["indela", "arcana"],
    ["voltari", "conduit"],
    ["xendra", "nightmare"],
    ["morphlings", "biomorph"],
    ["mekan", REMAINING_SIGNATURE_TYPES.mekan],
    ["jali", REMAINING_SIGNATURE_TYPES.jali],
    ["gracus", REMAINING_SIGNATURE_TYPES.gracus],
    ["ingles", REMAINING_SIGNATURE_TYPES.ingles],
    ["mercaw", REMAINING_SIGNATURE_TYPES.mercaw],
    ["mtano", REMAINING_SIGNATURE_TYPES.mtano],
    ["russo", REMAINING_SIGNATURE_TYPES.russo],
    ["khevar", REMAINING_SIGNATURE_TYPES.khevar],
    ["vardun", REMAINING_SIGNATURE_TYPES.vardun],
    ["qhantari", REMAINING_SIGNATURE_TYPES.qhantari],
    ["sahravi", REMAINING_SIGNATURE_TYPES.sahravi],
    ["intari", REMAINING_SIGNATURE_TYPES.intari],
    ["thalassari", REMAINING_SIGNATURE_TYPES.thalassari]
  ]);
  for (const card of COLLECTION_CARDS) {
    requireText(card.id, "cards.id");
    requireText(card.name, `cards.${card.id}.name`);
    requireText(card.type, `cards.${card.id}.type`);
    requireText(card.text, `cards.${card.id}.text`);
    if (cardIds.has(card.id)) throw new Error(`Invalid game content: duplicate card ID ${card.id}.`);
    if (card.factionId !== NEUTRAL_FACTION_ID && !factionsData[card.factionId]) throw new Error(`Invalid game content: card ${card.id} has an unknown faction.`);
    if (!rarities.has(card.rarity)) throw new Error(`Invalid game content: card ${card.id} has an invalid rarity.`);
    if (!PLAYING_DECK_VALUES.includes(card.value)) throw new Error(`Invalid game content: card ${card.id} has an invalid value.`);
    if (!DRAFT_CARD_SUITS.includes(card.suit) || card.replacementSuit !== card.suit) {
      throw new Error(`Invalid game content: card ${card.id} must have one fixed replacement suit.`);
    }
    const slotKey = `${card.factionId}:${card.value}:${card.suit}`;
    if (factionSlots.has(slotKey)) throw new Error(`Invalid game content: duplicate faction replacement slot ${slotKey}.`);
    factionSlots.add(slotKey);
    const allowedTypes = card.factionId === NEUTRAL_FACTION_ID
      ? ["servitor", "spell", "shelter", "ambush", "contraption", "weaponry"]
      : ["servitor", signatureTypes.get(card.factionId)];
    if (!allowedTypes.includes(card.type)) {
      throw new Error(`Invalid game content: card ${card.id} must be a Servitor or use the ${signatureTypes.get(card.factionId)} signature type.`);
    }
    if (card.gameplayCardId !== card.id) throw new Error(`Invalid game content: card ${card.id} has an unstable gameplay identity.`);
    if (card.freeAcquisition !== FREE_GAMEPLAY_ACQUISITION) {
      throw new Error(`Invalid game content: competitive card ${card.id} must have a non-paid acquisition path.`);
    }
    cardIds.add(card.id);
  }

  const variantIds = new Set();
  for (const variant of COLLECTOR_VARIANTS) {
    validateCollectorVariant(variant);
    if (variantIds.has(variant.variantId)) throw new Error(`Invalid game content: duplicate collector variant ${variant.variantId}.`);
    if (variant.paid && variant.acquisition !== PAID_COLLECTOR_ACQUISITION) {
      throw new Error(`Invalid game content: paid variant ${variant.variantId} has invalid acquisition semantics.`);
    }
    variantIds.add(variant.variantId);
  }
  for (const card of COLLECTION_CARDS) {
    const defaultVariant = getCollectorVariantById(card.defaultVariantId);
    if (!defaultVariant || defaultVariant.gameplayCardId !== card.gameplayCardId || defaultVariant.paid) {
      throw new Error(`Invalid game content: card ${card.id} is missing its free default presentation.`);
    }
  }

  if (BASE_PLAYING_DECK_SIZE !== DRAFT_CARD_SUITS.length * PLAYING_DECK_VALUES.length) {
    throw new Error("Invalid game content: deck size does not match suit and value slots.");
  }
  if (MAX_REPLACEMENTS_PER_VALUE !== DRAFT_CARD_SUITS.length) {
    throw new Error("Invalid game content: replacement limit must match the number of suits.");
  }
  return true;
}

function getPublicGameContent() {
  const campaigns = Object.fromEntries(Object.entries(campaignChapters).map(([factionId, chapters]) => [
    factionId,
    {
      factionName: factionsData[factionId].name,
      commanderName: CAMPAIGN_METADATA[factionId].commanderName,
      pitch: CAMPAIGN_METADATA[factionId].pitch,
      coverImage: CAMPAIGN_METADATA[factionId].coverImage || null,
      homeworld: CAMPAIGN_METADATA[factionId].homeworld || factionsData[factionId].homeworld || null,
      origin: CAMPAIGN_METADATA[factionId].origin || factionsData[factionId].origin || FACTION_HOMEWORLDS[factionId]?.origin || null,
      arrivalOnReath: CAMPAIGN_METADATA[factionId].arrivalOnReath || factionsData[factionId].reathArrival || null,
      transitModel: CAMPAIGN_METADATA[factionId].transitModel || null,
      characters: CAMPAIGN_CHARACTER_DESCRIPTIONS[factionId] || {},
      chapters: chapters.map((chapter) => ({ ...chapter, ...(CAMPAIGN_NARRATION[chapter.id] || {}) }))
    }
  ]));
  return {
    schemaVersion: 2,
    rulesVersion: RULES_VERSION,
    contentVersion: CONTENT_VERSION,
    factions: listFactions(),
    draftSets: DRAFT_SETS,
    upcomingSets: [{
      ...LEGACIES,
      factions: LEGACIES.factions.map((legacyFaction) => {
        const faction = factionsData[legacyFaction.id];
        return { ...legacyFaction, commander: faction.commander, city: faction.city, generals: faction.generals };
      })
    }],
    campaigns,
    worldLore: { reath: { role: "Convergence world", transitModel: TIMETWISTER_TRANSIT_MODEL } },
    cards: COLLECTION_CARDS,
    collectorVariants: COLLECTOR_VARIANTS,
    deckRules: { ...DECK_RULES, factions: listFactions() }
  };
}

validateGameContent();

module.exports = {
  ASTRAL_VANGUARD_COLLECTION_CARDS,
  BASE_PLAYING_DECK_SIZE,
  BIZI_COLLECTION_CARDS,
  BIZI_CAMPAIGN_ART,
  CAMPAIGN_CHARACTER_DESCRIPTIONS,
  CAMPAIGN_NARRATION,
  COLLECTOR_VARIANT_MECHANICAL_FIELDS,
  COLLECTOR_VARIANT_SCHEMA_VERSION,
  COLLECTOR_VARIANTS,
  COMPOSED_CATALOG_CARD_IDS,
  COLLECTION_CARDS,
  CONTENT_VERSION,
  DECK_RULES,
  DRAFT_CARD_SUITS,
  DRAFT_SETS,
  FREE_GAMEPLAY_ACQUISITION,
  FULL_FACTION_COLLECTIONS,
  FRUMO_COLLECTION_CARDS,
  INDELA_COLLECTION_CARDS,
  MAX_CONSTRUCTED_ADDITIONS,
  MAX_CONSTRUCTED_DECK_SIZE,
  MAX_CONSTRUCTED_REPLACEMENTS,
  MAX_REPLACEMENTS_PER_VALUE,
  NEUTRAL_COLLECTION_CARDS,
  NEUTRAL_FACTION_ID,
  PLAYING_DECK_VALUES,
  PAID_COLLECTOR_ACQUISITION,
  RUMIN_CAMPAIGN_ART,
  RUMIN_COLLECTION_CARDS,
  RULES_VERSION,
  SHEEN_COLLECTION_CARDS,
  ZYNARTH_COLLECTION_CARDS,
  campaignChapters,
  factionsData,
  getCollectorVariantById,
  getFactionById,
  getGameplayCardById,
  getPublicGameContent,
  listFactions,
  validateCollectorVariant,
  validateGameContent
};
