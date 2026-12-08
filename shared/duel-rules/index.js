const { bossAttackBase, bossAttackBonus } = require("./encounterContract");
const { cardEffect, hasCardEffect, cardParameter, factionMechanicId, factionParameter } = require("./effectRegistry");
"use strict";

const RULES_VERSION = "gauntlet-duel-v12";
const supportContract = require("./supportContract");
const mekan = require("./mekan");
const jali = require("./jali");
const gracus = require("./gracus");
const indela = require("./indela");
const zynarth = require("./zynarth");
const astralVanguard = require("./astralVanguard");
const effects = require("./effects");
const compositionContract = require("./compositionContract");
const compositionRuntime = require("./compositionRuntime");
const mechanicRuntime = require("./mechanicRuntime");
const mechanicContract = require("./mechanicContract");
const { remainingCatalogProfile, REMAINING_SIGNATURE_TYPES } = require("./catalogFactionIdentity");
const { discoveryRule } = require("./factionDiscovery");
const SCHEMA_VERSION = 2;
const COMMAND_SCHEMA_VERSION = 1;
const EVENT_SCHEMA_VERSION = 1;
const CARD_CONTENT_VERSION = "gauntlet-cards-v16";
const { STARTING_LIFE, HAND_SIZE, SUITS, VALUES, handSize, validateGameConfig } = require("./gameConfig");
const RANKS = { 11: "J", 12: "Q", 13: "K", 14: "A" };
const RUMIN_ARMABLE_EFFECT_IDS = new Set([
  "gilded-scale-legionary",
  "coin-scale-spear",
  "marble-market-tribune",
  "rumie-vault-shield",
  "imperial-scale-pike",
  "aurelian-clawblade",
  "triumphal-ram",
  "kaisers-gold-claw"
]);
const SUPPORT_TYPES = new Set(["armament", "weaponry", "spell", "shelter", "ambush", "contraption", "biomorph", "operation", "arcana", "conduit", "nightmare", "pageant", "reliquary", "monument", "institution", "accord", "memory", "storehouse", "verdict", "oath", "relay", "commission", "terrace", "trade-route"]);
const SUIT_KEYS = Object.freeze({
  "♠": "spades", spade: "spades", spades: "spades",
  "♥": "hearts", heart: "hearts", hearts: "hearts",
  "♦": "diamonds", diamond: "diamonds", diamonds: "diamonds",
  "♣": "clubs", club: "clubs", clubs: "clubs"
});

function suitKey(value) {
  return SUIT_KEYS[String(value || "").toLowerCase()] || String(value || "").toLowerCase();
}

function suitsMatch(left, right) {
  return !!left && !!right && suitKey(left) === suitKey(right);
}
const FACTION_PROFILES = {
  mekan: { id: "mekan", name: "Mekan", commander: "Allegro, Celebrator of Life", city: "San Mikal, Burial Ground", general: { id: "monti", name: "Monti, Keeper of the Eternal Festival" } },
  jali: { id: "jali", name: "Jali", commander: "Watane", city: "Katana, Floating City", general: { id: "basho", name: "Basho" } },
  gracus: { id: "gracus", name: "Gracus", commander: "Epicura, Voice of the Arena", city: "Athun, Coastline of Giants", general: { id: "platus", name: "Platus" } },
  indela: { id: "indela", name: "Indela", commander: "Katel, Magus Operandi", city: "Kashi, Academy of Omens", general: { id: "ramar", name: "Ramar" } },
  rumin: {
    id: "rumin",
    name: "Rumin",
    commander: "Kaiser, the Jewel",
    general: "Meerus",
    city: "Rumie, City of the Empire"
  },
  sheen: {
    id: "sheen",
    name: "Sheen",
    commander: "Emperor Nu",
    general: "Tang",
    city: "Beli, Living City"
  },
  frumo: {
    id: "frumo",
    name: "Frumo",
    commander: "Lord Commander Polea",
    general: "Lafayette",
    city: "Ristus, Sunken City"
  },
  bizi: {
    id: "bizi",
    name: "Bizi",
    commander: "Focus, Conductor of Progress",
    general: "Hera",
    city: "Constanti, Technology Hub"
  },
  zynarth: { id: "zynarth", name: "Zynarth", commander: "Broodmother Zalara", city: "Brood Nest", general: { id: "klar", name: "K'Lar, Biomass Keeper" } },
  "astral-vanguard": { id: "astral-vanguard", name: "Astral Vanguard", commander: "High Marshal Alden", city: "Vanguard Outpost", general: { id: "myra-cross", name: "Sergeant Myra Cross" } },
  voltari: { id: "voltari", name: "Voltari", commander: "Silicon Sovereign", city: "The Golden Conduit", general: { id: "consent-keeper", name: "Consent Keeper" } },
  xendra: { id: "xendra", name: "Xen’Dra", commander: "The Deep Currents", city: "Total Eclipse", general: { id: "distant-witness", name: "Distant Witness" } },
  morphlings: { id: "morphlings", name: "The Continuants", commander: "Captain Ilyra Vale, Keeper of the First Shape", city: "The Refuge of Returning Light", general: { id: "tessan", name: "Dr. Alden Voss, Witness of Continuity" } },
  ingles: { id: "ingles", name: "Ingles", commander: "First Speaker Elian Wren", city: "Crownless Haven", general: { id: "rowan-vale", name: "Marshal Rowan Vale" } },
  mercaw: { id: "mercaw", name: "Mercaw", commander: "Convener Mara Kest", city: "Accord Spire", general: { id: "rook-talon", name: "Rook Talon" } },
  mtano: { id: "mtano", name: "M'Tano", commander: "Rainkeeper Amari", city: "Mawingu Terraces", general: { id: "kito", name: "Pathfinder Kito" } },
  russo: { id: "russo", name: "Russo", commander: "Warden Irina Volkov", city: "Novaya Hearth", general: { id: "mikhail-saran", name: "Mikhail Saran" } },
  khevar: { id: "khevar", name: "Khejari", commander: "Pharaoh Atenkar", city: "Iru-Nemeth", general: { id: "meret", name: "Archivist Meret" } },
  vardun: { id: "vardun", name: "Varkyn", commander: "Ulfrik Ironjaw", city: "Skeldheim", general: { id: "veyra", name: "Veyra Fateweaver" } },
  qhantari: { id: "qhantari", name: "Qhantari", commander: "Courier-General Amaru", city: "The High Storehouse", general: { id: "killa", name: "Killa Ropekeeper" } },
  sahravi: { id: "sahravi", name: "Sahravi", commander: "Commander Naya", city: "Sahra Gate", general: { id: "idris", name: "Idris of the Open Ledger" } },
  intari: { id: "intari", name: "Intari", commander: "Sapa Intar", city: "Intiray", general: { id: "amaru-kuntur", name: "Amaru Kuntur" } },
  thalassari: { id: "thalassari", name: "Thalassari", commander: "King Hiramor", city: "Tyrassa", general: { id: "hannakor", name: "Hannakor" } }
};
const FACTION_ABILITY_INTENTS = Object.freeze({
  "polea-place": "Put a card from your hand into an empty lane you control.",
  "polea-swap": "Move one lane card to an empty lane, or switch two lane cards you control.",
  "polea-peek": "Privately look at one face-down lane card controlled by either player.",
  "polea-buff": "Give one card you control +1 value until end of turn.",
  "lafayette-swap": "Swap one card in your hand with one lane card you control.",
  "focus-buff": "Once per turn, spend one acceleration counter to give one card you control +1 value until end of turn.",
  "hera-payment": "Once per turn, optionally make one matching-suit payment card provide +2 additional value.",
  "jali:watane": "Spend one Revenant to give a hand or lane card +2 value until end of turn.",
  "jali:katana": "After creating a Revenant this turn, prepare one card with printed value 8 or less for +2 value.",
  "jali:basho": "Reveal your complete three-lane formation to create one Revenant.",
  "gracus:epicura": "Once per turn, create a 4-value Minotaur attacker, or use it to block an unblocked attack.",
  "mekan:encore": "After paying a non-Guest card, mark it as a Guest instead of losing it from the celebration.",
  "mekan:remember": "After a non-Guest is defeated, San Mikal remembers it as a Guest.",
  "mekan:invite": "Return one uninvited Guest from your discard pile to your hand.",
  "mekan:monti": "After paying at least two cards this turn, give one hand or lane card +1 value.",
  "zynarth:hatch": "Once per turn, hatch one Egg into a Worker, Soldier, or Guard; Brood Nest also hatches a second Egg into a Worker.",
  "zynarth:klar": "Sacrifice two hatched Underlings to draw one card.",
  "astral:stage": "Put one hand card on top of your deck; your next payment this turn gets +2 value.",
  "astral:deploy": "Deploy the top card of your deck to an empty lane if it is a Servitor with printed value 3 or less."
});
const CONSTRUCTED_CHOICE_INTENTS = Object.freeze({
  "forum-ledger-payment": "Choose one payment card to provide +1 on this first attack.",
  "jewel-bank-payment": "Use the readied effect on exactly one payment card.",
  "arm-rumin-weapons": "Choose which eligible Rumin lane armament arms to a hand attack.",
  "beli-awakened": "Use the readied +3 attack bonus.",
  "sandstorm-processor": "Attack with +2 while at least two acceleration counters are present.",
  "constanti-sunforge": "Choose zero through three acceleration counters to remove.",
  "voltaric-ultimatum": "Remove two acceleration counters for +5.",
  "focus-prime-signal": "Choose zero through the available next-card bonus.",
  "acceleration-blockers": "Choose which eligible blockers remove one acceleration for +2.",
  "deckhand-diver-peek": "Privately inspect the top deck card when placed.",
  "last-gamble-choice": "After the private peek, empower the next attack or block."
});

function clone(value) {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function otherPlayer(player) {
  return Number(player) === 1 ? 2 : 1;
}

function cardValue(card) {
  if (!card) return 0;
  if (card.rank === "A" || card.value === "A") return 14;
  if (card.rank === "K" || card.value === "K") return 13;
  if (card.rank === "Q" || card.value === "Q") return 12;
  if (card.rank === "J" || card.value === "J") return 11;
  return Number(card.value) || 0;
}

function cardDefinitionId(card) {
  return card?.definitionId || card?.catalogId || card?.id || null;
}



function cardHasType(card, type) {
  return String(card?.type || "").toLowerCase() === String(type || "").toLowerCase();
}

function isSupportCard(card) {
  return SUPPORT_TYPES.has(String(card?.type || "").toLowerCase());
}

function isCombatCard(card) {
  return Boolean(card) && !isSupportCard(card) && !card.zynarthEgg;
}

function hashSeed(input) {
  const text = String(input || "gauntlet");
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createSeededRandom(seed) {
  let value = hashSeed(seed) || 1;
  return function random() {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function createStandardDeck(player, factionId = "rumin") {
  return SUITS.flatMap((suit, suitIndex) => VALUES.map((value) => ({
    id: `p${player}-${suitIndex}-${RANKS[value] || value}`,
    value,
    rank: RANKS[value] || String(value),
    suit,
    name: `${RANKS[value] || value} of ${suit}`,
    faction: "Basic Gauntlet",
    factionId
  })));
}

function shuffleDeck(cards, random) {
  const deck = cards.map((card) => ({ ...card }));
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [deck[index], deck[target]] = [deck[target], deck[index]];
  }
  return deck;
}

function drawToHandSize(game, playerNumber, events) {
  const player = game.players[playerNumber];
  const drawn = [];
  while (player.hand.length < handSize(game) && player.deck.length > 0) {
    const card = player.deck.pop();
    player.hand.push(card);
    drawn.push(card.id);
  }
  events.push(event(game, "cards.drawn", { player: playerNumber, cardIds: drawn }));
}

function drawExtraCards(game, playerNumber, count, source, events) {
  const player = game.players[playerNumber];
  const drawn = [];
  for (let index = 0; index < count && player.deck.length > 0; index += 1) {
    const card = player.deck.pop();
    player.hand.push(card);
    drawn.push(card.id);
  }
  if (drawn.length) {
    events.push(event(game, "cards.drawn", {
      player: playerNumber,
      cardIds: drawn,
      source
    }));
  }
}

function discoverFromTop(game, playerNumber, sourceCard, targetType, events) {
  const player = game.players[playerNumber];
  const depth = Math.min(player.deck.length, Math.max(1, cardParameter(sourceCard, "peekDepth") || 5));
  const inspected = player.deck.splice(player.deck.length - depth).reverse();
  const matchIndex = inspected.findIndex((candidate) => cardHasType(candidate, targetType));
  const discovered = matchIndex >= 0 ? inspected.splice(matchIndex, 1)[0] : null;
  if (discovered) player.hand.push(discovered);
  // Preserve a deterministic order for replays while moving the unchosen
  // inspected cards below the portion of the deck that was not inspected.
  player.deck.unshift(...inspected.reverse());
  events.push(event(game, "card.discovered", {
    player: playerNumber,
    source: sourceCard.name,
    targetType,
    inspected: depth,
    card: discovered ? publicLogCard(discovered) : null
  }));
  return discovered;
}

function mechanicApi(game, events, player) {
  return { emit: (type, detail) => events.push(event(game, type, detail)),
    draw: (owner, amount, source) => drawExtraCards(game, owner, amount, source, events),
    acceleration: (owner, amount, source) => {
      if (amount > 0) gainAcceleration(game, owner, amount, source, null, events);
      else {
        const spent = Math.min(Number(game.players[owner].accelerationCounters || 0), -amount);
        game.players[owner].accelerationCounters -= spent;
        events.push(event(game, "acceleration.spent", { player: owner, amount: spent, source }));
      }
    },
    bonus: (card, amount, source, sourceId) => addTemporaryBonus(card, amount, source, game, sourceId),
    payment: (ids, required, excluded) => validatePayment(game.players[player], ids, required, excluded),
    pay: ids => removeCardsFromHand(game.players[player], ids, game.players[player].discard) };
}

function createTurnData() {
  return {
    attacksDeclaredThisTurn: 0,
    blocksDeclaredThisTurn: 0,
    damageTakenThisTurn: 0,
    previousAttackSuit: null,
    previousPlayedValue: null,
    suitsPlayedThisTurn: [],
    ruminMatchingSuitBonuses: 0,
    ruminFreeThirdReady: false,
    sheenLargeAttackReady: false,
    frumoConsecutiveUsed: false,
    poleaUsed: false,
    lafayetteUsed: false,
    focusUsed: false,
    heraUsed: false,
    biziDifferentSuitBonuses: 0,
    biziCardsPlayedThisTurn: 0,
    paymentSuitsThisTurn: [],
    ruminSenateVaultGuardUsed: false,
    ruminCountingHouseAegisUsed: false,
    ruminNextWeaponArmBonus: 0,
    ruminJewelBankAvailable: false,
    frumoLaneSwappedThisTurn: false,
    frumoNextPaymentBonus: 0,
    frumoNextActionBonus: 0,
    frumoNextActionKind: null,
    frumoRiptideSmugglerUsed: false,
    poleaSunkenOrderUsed: false,
    biziVoltageBonusUsed: false,
    biziFirstOverpayRewardUsed: false,
    biziClockworkCaravanUsed: false,
    biziEndTurnDraws: 0,
    biziPrimeSignalAvailable: 0,
    biziNextServitorBonus: 0,
    sheenNextAttackBonus: 0,
    sheenNextBlockBonus: 0,
    sheenEndTurnDraws: 0,
    beliCanopyShieldUsed: false,
    beliAwakenedReady: false,
    tangLifeGainUsed: false,
    zynarthHatched: false,
    zynarthKlarUsed: false,
    zynarthSacrificed: false,
    zynarthUnderlingAttackUsed: false,
    zynarthUnderlingBlockUsed: false,
    zynarthAdaptiveCarapaceUsed: false,
    zynarthCarrionVatUsed: false,
    zynarthWorkerCreated: false,
    zynarthWorkerPaymentBonus: 0,
    astralAldenUsed: false,
    astralMyraUsed: false,
    astralStaged: false,
    astralSupplyUsed: false,
    astralNextPaymentBonus: 0,
    astralLaneAttackUsed: false,
    astralCleanBlockUsed: false,
    indelaElementalArrayUsed: false,
    indelaFrostbiteGaleUsed: false,
    indelaGlacialInsightUsed: false,
    indelaEndTurnDraws: 0,
    alienEndTurnDraws: 0
  };
}

function makePlayer(number, name, deck, faction = null) {
  const sourceFaction = typeof faction === "string"
    ? FACTION_PROFILES[faction] || { id: faction, name: faction }
    : faction;
  const normalizedFaction = sourceFaction && typeof sourceFaction === "object"
    ? {
        id: sourceFaction.id || "rumin",
        name: sourceFaction.name || sourceFaction.id || "Basic Gauntlet",
        commander: sourceFaction.commander || null,
        general: sourceFaction.general || null,
        city: sourceFaction.city || null,
        ...(Object.hasOwn(sourceFaction, "mechanicFamily") ? { mechanicFamily: clone(sourceFaction.mechanicFamily), origin: sourceFaction.origin, campaignOnly: sourceFaction.campaignOnly } : {}),
        ...(Object.hasOwn(sourceFaction, "mechanics") ? { mechanics: clone(sourceFaction.mechanics) } : {})
      }
    : { id: "rumin", name: "Basic Gauntlet" };
  return {
    id: number,
    accountName: name,
    life: STARTING_LIFE,
    hand: [],
    deck,
    discard: [],
    revenants: 0,
    faction: normalizedFaction,
    connected: true,
    accelerationCounters: 0,
    chargeCounters: 0,
    insanityCounters: 0,
    ...(faction?.id === "morphlings" ? { continuityCounters: 0 } : {}),
    turnData: createTurnData()
  };
}

function event(game, type, detail = {}) {
  game.eventSequence += 1;
  return {
    id: `${game.matchId}-event-${game.eventSequence}`,
    sequence: game.eventSequence,
    revision: game.revision,
    turn: game.turn,
    phase: game.phase,
    publicTotals: Object.fromEntries(Object.entries(game.players).map(([id, player]) => [id, { life: player.life, handCount: player.hand.length, deckCount: player.deck.length, discardCount: player.discard.length }])),
    type,
    ...detail
  };
}

// Card receipts; concealed support entries are stripped by perspective projection.
function publicLogCard(card) {
  if (!card) return null;
  return { type: card.type || "playing-card", definitionId: card.definitionId || card.gameplayCardId || null, text: card.text || null, factionId: card.factionId || null, id: card.id, name: card.name || "", rank: card.rank || "", suit: card.suit || "", value: cardValue(card) };
}

function valueReceipt(entry) {
  return {
    card: publicLogCard(entry.card),
    baseValue: Number.isFinite(entry.logBaseValue) ? entry.logBaseValue : cardValue(entry.card),
    effectiveValue: Number(entry.effectiveValue || 0),
    notes: [...(entry.valueNotes || entry.notes || [])],
    prevention: Number(entry.preventDamage || 0),
    preventionNotes: (entry.notes || []).filter((note) => /prevents/i.test(note))
  };
}

function paymentReceipt(payment, notes = [], reductions = []) {
  return { cards: payment.cards.map(publicLogCard), total: payment.total, required: payment.required,
    notes: [...notes], reductions: reductions.map((reduction) => ({ ...reduction })) };
}

function appendHistory(game, player, label, events) {
  const entry = {
    id: `log-${game.eventSequence}-${game.actionHistory.length}`,
    turn: game.turn,
    player,
    label,
    eventTypes: events.map((entryEvent) => entryEvent.type)
  };
  game.actionHistory.push(entry);
  return entry;
}

function createMatch(options = {}) {
  if (options.config && !validateGameConfig(options.config)) throw new Error("Unsupported game configuration.");
  const seed = String(options.seed || "gauntlet-local");
  const random = options.random || createSeededRandom(seed);
  const startingPriority = options.startingPriority || (random() < 0.5 ? 1 : 2);
  const names = options.playerNames || { 1: "Player 1", 2: "Player 2" };
  const factions = options.factions || {};
  const gameMode = options.gameMode === "factions" ? "factions" : "basic";
  const factionOne = gameMode === "factions"
    ? (factions[1] || FACTION_PROFILES.rumin)
    : { id: "rumin", name: "Basic Gauntlet" };
  const factionTwo = gameMode === "factions"
    ? (factions[2] || FACTION_PROFILES.sheen)
    : { id: "rumin", name: "Basic Gauntlet" };
  const deckOne = options.decks?.[1]
    ? options.decks[1].map((card) => ({ ...card }))
    : shuffleDeck(createStandardDeck(1, factionOne.id), random);
  const deckTwo = options.decks?.[2]
    ? options.decks[2].map((card) => ({ ...card }))
    : shuffleDeck(createStandardDeck(2, factionTwo.id), random);
  const game = {
    ...(options.config ? { config: clone(options.config) } : {}),
    schemaVersion: SCHEMA_VERSION,
    snapshotSchemaVersion: SCHEMA_VERSION,
    commandSchemaVersion: COMMAND_SCHEMA_VERSION,
    eventSchemaVersion: EVENT_SCHEMA_VERSION,
    rulesVersion: RULES_VERSION,
    cardContentVersion: CARD_CONTENT_VERSION,
    matchId: options.matchId || `local-${hashSeed(seed).toString(36)}`,
    seed,
    gameMode,
    revision: 0,
    phase: "priority",
    turn: 1,
    priority: startingPriority,
    startingPriorityThisTurn: startingPriority,
    lastActivePlayer: startingPriority,
    mostRecentAttackDefender: null,
    priorityPassed: { 1: false, 2: false },
    players: {
      1: makePlayer(1, names[1] || "Player 1", deckOne, factionOne),
      2: makePlayer(2, names[2] || "Player 2", deckTwo, factionTwo)
    },
    lanes: [0, 1, 2].map(() => ({
      facedown: { 1: null, 2: null },
      support: { 1: null, 2: null },
      attack: null,
      block: []
    })),
    handAttacks: [],
    paymentLog: [],
    endPlacementLaneIndex: 0,
    endPlacementFirstPlayer: startingPriority,
    endPlacementStep: 0,
    endPlaced: { 1: [false, false, false], 2: [false, false, false] },
    winner: null,
    loser: null,
    lastCommandId: null,
    lastEvents: [],
    message: `Turn 1: Player ${startingPriority} has starting priority.`,
    eventSequence: 0,
    actionHistory: []
  };
  const events = [
    event(game, "match.created"),
    event(game, "deck.shuffled", { player: 1 }),
    event(game, "deck.shuffled", { player: 2 })
  ];
  if (options.ruleModifier) require("./ruleModifierContract").apply(game, options.ruleModifier, "test");
  drawToHandSize(game, 1, events);
  drawToHandSize(game, 2, events);
  indela.revealOmens(game, startingPriority, events, event);
  zynarth.startTurn(game, startingPriority, events, event);
  events.push(event(game, "match.started"), event(game, "priority.granted", { player: startingPriority }));
  appendHistory(game, null, `New deterministic match started with seed “${seed}”.`, events);
  game.lastEvents = events.map((entry) => ({ ...entry }));
  return {
    state: game,
    events,
    animationEvents: events,
    legalActions: getLegalActions(game, startingPriority)
  };
}

function unique(values) {
  return new Set(values).size === values.length;
}

function findHandCard(player, cardId) {
  return player.hand.find((card) => card.id === cardId) || null;
}

function removeCardsFromHand(player, cardIds, destination = null) {
  const removed = [];
  for (const cardId of cardIds) {
    const index = player.hand.findIndex((card) => card.id === cardId);
    if (index >= 0) removed.push(player.hand.splice(index, 1)[0]);
  }
  if (destination) destination.push(...removed);
  return removed;
}

function validatePayment(player, cardIds, required, excludedIds = [], bonus = 0) {
  const ids = Array.isArray(cardIds) ? cardIds : [];
  if (!unique(ids)) return { error: "Payment cards must be unique." };
  if (ids.some((id) => excludedIds.includes(id))) {
    return { error: "A committed card cannot also be used as payment." };
  }
  const cards = ids.map((id) => findHandCard(player, id));
  if (cards.some((card) => !card)) return { error: "Every payment card must be in the acting player’s hand." };
  const total = cards.reduce((sum, card) => sum + cardValue(card), 0) + Number(bonus || 0);
  if (total < required) return { error: `Need ${required} payment; selected cards provide ${total}.` };
  return { cards, cardIds: ids.slice(), total, required };
}

function factionId(player) {
  return factionMechanicId(player);
}

function temporaryBonus(card) {
  return Number(card?.temporaryValueBonus || 0);
}

function temporaryBonusNotes(card) {
  return card?.temporaryValueBonusNotes?.length ? [...card.temporaryValueBonusNotes]
    : temporaryBonus(card) ? [`Temporary value bonus +${temporaryBonus(card)} (source not recorded)`] : [];
}

function addTemporaryBonus(card, amount, source, game, sourceCardId) {
  effects.addTemporaryEffect(card, amount, { name: source, ...(sourceCardId ? { cardId: sourceCardId } : {}) }, game.turn);
}

function controlledLaneEntries(game, playerNumber) {
  return game.lanes.flatMap((lane, laneIndex) => {
    const card = lane.facedown[playerNumber];
    return card ? [{ card, laneIndex }] : [];
  });
}

function controlledSupportEntries(game, playerNumber) {
  return game.lanes.flatMap((lane, laneIndex) => {
    const support = lane.support?.[playerNumber] || null;
    const legacySupport = isSupportCard(lane.facedown?.[playerNumber]) ? lane.facedown[playerNumber] : null;
    return [
      ...(support ? [{ card: support, laneIndex, zone: "support" }] : []),
      ...(legacySupport ? [{ card: legacySupport, laneIndex, zone: "facedown" }] : [])
    ];
  });
}

function supportCards(game, playerNumber) {
  const cards = [
    ...controlledSupportEntries(game, playerNumber).map((entry) => entry.card),
    ...controlledLaneEntries(game, playerNumber).map((entry) => entry.card),
    ...game.handAttacks.filter((attack) => attack.player === playerNumber).map((attack) => attack.card),
    ...game.lanes.flatMap((lane) => lane.attack?.player === playerNumber ? [lane.attack.card] : [])
  ];
  return supportContract.enabled(game) ? [...new Map(cards.map(card => [card.id, card])).values()] : cards;
}

function controlledParameter(game, playerNumber, effectId, key) {
  const source = supportCards(game, playerNumber).find(card => hasCardEffect(card, effectId));
  return cardParameter(source, key);
}

function playerControlsEffect(game, playerNumber, definitionId) {
  return supportCards(game, playerNumber).some((card) => hasCardEffect(card, definitionId));
}

function controlledUnderlings(game, playerNumber) {
  return game.lanes.map((lane) => lane.facedown[playerNumber]).filter((card) => card?.zynarthUnderling);
}

function controlledSupportsOfType(game, playerNumber, type) {
  return controlledSupportEntries(game, playerNumber).filter((entry) => cardHasType(entry.card, type));
}

function isPrintedRuminArmament(card) {
  return card?.factionId === "rumin"
    && cardHasType(card, "armament")
    && RUMIN_ARMABLE_EFFECT_IDS.has(cardEffect(card)?.id);
}

function isPrintedSheenShelter(card) {
  return card?.factionId === "sheen" && cardHasType(card, "shelter") && Boolean(cardEffect(card)?.id);
}

function sheenShelterInLane(game, playerNumber, laneIndex, definitionId = null) {
  if (!Number.isInteger(laneIndex)) return null;
  const card = game.lanes[laneIndex]?.support?.[playerNumber] || null;
  if (!isPrintedSheenShelter(card)) return null;
  return definitionId && !hasCardEffect(card, definitionId) ? null : card;
}

function ruminArmamentSupports(card, kind) {
  const id = cardEffect(card)?.id;
  if (kind === "block") return ["coin-scale-spear", "rumie-vault-shield", "kaisers-gold-claw"].includes(id);
  return [
    "gilded-scale-legionary", "marble-market-tribune", "rumie-vault-shield",
    "imperial-scale-pike", "aurelian-clawblade", "triumphal-ram", "kaisers-gold-claw"
  ].includes(id);
}

function readyRuminArmaments(game, playerNumber, events) {
  for (const { card, laneIndex } of controlledSupportEntries(game, playerNumber)) {
    if (!isPrintedRuminArmament(card) || !card.supportState?.exhausted) continue;
    card.supportState.exhausted = false;
    events.push(event(game, "armament.readied", { player: playerNumber, laneIndex, cardId: card.id, card: publicLogCard(card) }));
  }
}

function tendSheenShelters(game, playerNumber, events) {
  for (const { card, laneIndex } of controlledSupportEntries(game, playerNumber)) {
    if (!isPrintedSheenShelter(card)) continue;
    card.supportState ||= {};
    if (card.supportState.exhausted) {
      card.supportState.exhausted = false;
      events.push(event(game, "shelter.readied", { player: playerNumber, laneIndex, cardId: card.id, card: publicLogCard(card) }));
    }
    const remaining = Math.max(0, Number(card.supportState.wiltCounters ?? 3) - 1);
    card.supportState.wiltCounters = remaining;
    events.push(event(game, "shelter.wilted", { player: playerNumber, laneIndex, cardId: card.id, remaining, card: publicLogCard(card) }));
    if (remaining > 0) continue;
    game.lanes[laneIndex].support[playerNumber] = null;
    game.players[playerNumber].discard.push(card);
    events.push(event(game, "support.discarded", {
      player: playerNumber, laneIndex, cardId: card.id, card: publicLogCard(card), reason: "wilt"
    }));
  }
}

function activateRuminArmament(game, playerNumber, laneIndex, combatCard, kind, combatNumber, command) {
  const selectedIds = Array.isArray(command.armWeaponCardIds) ? command.armWeaponCardIds : [];
  if (!unique(selectedIds)) return { error: "Each Armament must be selected once." };
  if (selectedIds.length > 1) return { error: "Only the Armament in this lane may be activated." };
  if (!selectedIds.length) return { bonus: 0, notes: [], usedCardIds: [], attachedCards: [] };
  if (!Number.isInteger(laneIndex)) return { error: "Persistent Armaments only support a Servitor fighting from their lane." };
  if (!cardHasType(combatCard, "servitor")) return { error: "Armaments can only support a Servitor." };
  const armament = game.lanes[laneIndex]?.support?.[playerNumber];
  if (!armament || armament.id !== selectedIds[0] || !isPrintedRuminArmament(armament)) {
    return { error: "Select the ready Rumin Armament in the Servitor's lane." };
  }
  if (armament.supportState?.exhausted) return { error: "That Armament is exhausted." };
  if (!ruminArmamentSupports(armament, kind)) return { error: `${armament.name || "That Armament"} cannot support this combat.` };

  const id = cardEffect(armament)?.id;
  let bonus = 2;
  if (["coin-scale-spear", "rumie-vault-shield", "aurelian-clawblade"].includes(id)) {
    bonus = cardParameter(armament, "armBonus");
  } else if (id === "marble-market-tribune") bonus = combatNumber >= 3 ? 2 : 1;
  else if (id === "imperial-scale-pike") {
    bonus = suitsMatch(game.players[playerNumber].turnData.previousAttackSuit, combatCard.suit) ? 2 : 1;
  } else if (id === "triumphal-ram") bonus = cardValue(combatCard) >= 8 ? 3 : 2;
  else if (id === "kaisers-gold-claw" && kind === "attack") bonus = combatNumber >= 3 ? 3 : 2;

  const attachedCards = [];
  if (id === "gilded-scale-legionary") {
    game.lanes[laneIndex].support[playerNumber] = null;
    armament.supportState.charges = 0;
    attachedCards.push(armament);
  } else {
    armament.supportState ||= {};
    armament.supportState.exhausted = true;
  }
  return {
    bonus,
    notes: [`${armament.name || "Rumin Armament"} ${id === "gilded-scale-legionary" ? "discarded" : "exhausted"} +${bonus}`],
    usedCardIds: [armament.id],
    attachedCards
  };
}

function currentIndelaOmenParity(player) {
  const value = Number(player?.turnData?.indelaRevealedValues?.[0]);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value % 2 === 0 ? "even" : "odd";
}

function cardMatchesIndelaOmen(player, card) {
  const parity = currentIndelaOmenParity(player);
  return parity ? (cardValue(card) % 2 === 0 ? "even" : "odd") === parity : false;
}

function consumeControlledSupport(game, playerNumber, definitionId, events, source, exactCardId = null) {
  for (const [laneIndex, lane] of game.lanes.entries()) {
    for (const zone of ["support", "facedown"]) {
      const card = lane[zone]?.[playerNumber];
      if (!hasCardEffect(card, definitionId)) continue;
      if (exactCardId && card.id !== exactCardId) continue;
      if (supportContract.enabled(game) && supportContract.definition(card)?.charges !== 1) continue;
      lane[zone][playerNumber] = null;
      card.revealed = true;
      if (card.supportState) card.supportState.charges = 0;
      game.players[playerNumber].discard.push(card);
      events.push(event(game, "support.triggered", {
        player: playerNumber,
        source: source || card.name || definitionId,
        card: publicLogCard(card)
      }));
      if (supportContract.enabled(game)) events.push(event(game, "support.discarded", {
        player: playerNumber, laneIndex, cardId: card.id, card: publicLogCard(card), reason: "printed-consumption"
      }));
      return card;
    }
  }
  return null;
}

function gainLifeFromBlocking(game, playerNumber, amount, source, notes, events) {
  const player = game.players[playerNumber];
  player.life += amount;
  notes.push(`${source} +${amount} life`);
  events.push(event(game, "life.gained", {
    player: playerNumber,
    amount,
    source
  }));
  if (playerControlsEffect(game, playerNumber, "roots-that-remember")) {
    const amount = controlledParameter(game, playerNumber, "roots-that-remember", "nextBlockBonus");
    player.turnData.sheenNextBlockBonus += amount;
    notes.push(`Eternal Archive next block +${amount}`);
  }
}

function gainAcceleration(game, playerNumber, amount, source, notes, events) {
  const player = game.players[playerNumber];
  player.accelerationCounters += amount;
  if (notes) notes.push(`${source} +${amount} acceleration`);
  events.push(event(game, "acceleration.gained", {
    player: playerNumber,
    amount,
    total: player.accelerationCounters,
    source
  }));
  if (playerControlsEffect(game, playerNumber, "solar-array-adept")) {
    const bonus = amount * controlledParameter(game, playerNumber, "solar-array-adept", "bonusPerAcceleration");
    player.turnData.biziNextServitorBonus += bonus;
    if (notes) notes.push(`Electrostatic Field readied +${bonus}`);
  }
}

function addPaymentSuits(player, cards) {
  for (const card of cards || []) {
    if (card?.suit && !player.turnData.paymentSuitsThisTurn.includes(card.suit)) {
      player.turnData.paymentSuitsThisTurn.push(card.suit);
    }
  }
}

function recordPlayedCard(player, card) {
  player.turnData.previousPlayedValue = cardValue(card);
  if (card?.suit && !player.turnData.suitsPlayedThisTurn.includes(card.suit)) {
    player.turnData.suitsPlayedThisTurn.push(card.suit);
  }
}

function constructedPaymentBonus(game, playerNumber, command, context, paymentCards) {
  const player = game.players[playerNumber];
  const notes = [];
  let bonus = 0;
  const consume = {
    jewelBank: false,
    frumoNextPayment: false,
    biziVoltage: false,
    astralPayment: false,
    zynarthWorkerPayment: false
  };
  const paymentIds = paymentCards.map((card) => card.id);
  const selectedForumCardId = command.forumLedgerPaymentCardId || null;

  if (paymentCards.some((card) => hasCardEffect(card, "neutral-think"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "neutral-think")), "paymentBonus");
    bonus += amount;
    notes.push(`Think payment +${amount}`);
  }
  const assemblyEligible = (
    context.action === "attack"
    && cardHasType(context.card, "servitor")
    && Number(player.turnData.attacksDeclaredThisTurn || 0) === 0
    && !player.turnData.neutralAssemblyUsed
    && playerControlsEffect(game, playerNumber, "neutral-assembly-station")
    && paymentCards.length
  );
  if (supportContract.enabled(game) && command.useAssemblyStation && !assemblyEligible) {
    return { error: "Assembly Station can enhance one payment on your first Servitor attack only." };
  }
  if (assemblyEligible && (!supportContract.enabled(game) || command.useAssemblyStation === true)) {
    const amount = controlledParameter(game, playerNumber, "neutral-assembly-station", "paymentBonus");
    bonus += amount;
    player.turnData.neutralAssemblyUsed = true;
    notes.push(`Assembly Station payment +${amount}`);
  }

  if (selectedForumCardId) {
    if (
      context.action !== "attack"
      || !hasCardEffect(context.card, "forum-ledger-runner")
      || Number(player.turnData.attacksDeclaredThisTurn || 0) !== 0
      || !paymentIds.includes(selectedForumCardId)
    ) {
      return { error: "Stockbroker's Gloves can enhance one selected payment card on its first attack only." };
    }
    const amount = cardParameter(context.card, "paymentBonus");
    bonus += amount;
    notes.push(`Stockbroker's Gloves payment +${amount}`);
  }

  if (command.useJewelBankBonus) {
    if (
      (supportContract.enabled(game) && context.action === "support")
      ||
      !player.turnData.ruminJewelBankAvailable
      || context.card?.factionId !== "rumin"
      || paymentCards.length !== 1
    ) {
      return { error: "Board of Directors' Insignia requires its pending effect and exactly one payment card for a Rumin card." };
    }
    bonus += player.turnData.ruminJewelBankAmount ?? 2;
    consume.jewelBank = true;
    notes.push(`Board of Directors' Insignia payment +${player.turnData.ruminJewelBankAmount ?? 2}`);
  }

  if (
    context.action === "attack"
    && Number(player.turnData.attacksDeclaredThisTurn || 0) === 3
    && paymentCards.some((card) => hasCardEffect(card, "edict-of-the-vault"))
  ) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "edict-of-the-vault")), "paymentBonus");
    bonus += amount;
    notes.push(`Battle Cry Horn payment +${amount}`);
  }
  if (
    context.action === "block"
    && Number(player.turnData.blocksDeclaredThisTurn || 0) >= 1
    && paymentCards.some((card) => hasCardEffect(card, "harmony-ward"))
  ) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "harmony-ward")), "paymentBonus");
    bonus += amount;
    notes.push(`Harmony Lab payment +${amount}`);
  }
  if (
    paymentCards.some((card) => hasCardEffect(card, "sunken-coin"))
    && game.lanes.some((lane) => !lane.facedown[playerNumber])
  ) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "sunken-coin")), "paymentBonus");
    bonus += amount;
    notes.push(`Collect Tribute payment +${amount}`);
  }
  if (Number(player.turnData.frumoNextPaymentBonus || 0) > 0) {
    bonus += player.turnData.frumoNextPaymentBonus;
    consume.frumoNextPayment = true;
    notes.push(`Frumo next payment +${player.turnData.frumoNextPaymentBonus}`);
  }
  const voltageRation = paymentCards.some((card) => hasCardEffect(card, "voltage-ration"));
  const brassSpark = (
    Number(player.turnData.biziCardsPlayedThisTurn || 0) === 0
    && paymentCards.some((card) => hasCardEffect(card, "brass-spark"))
  );
  if (
    !player.turnData.biziVoltageBonusUsed
    && context.card?.factionId === "bizi"
    && (voltageRation || brassSpark)
  ) {
    const voltageBonus = cardParameter(paymentCards.find(c => hasCardEffect(c, voltageRation ? "voltage-ration" : "brass-spark")), "paymentBonus");
    bonus += voltageBonus;
    consume.biziVoltage = true;
    notes.push(`Bizi payment card +${voltageBonus}`);
  }
  if (
    context.card?.factionId === "bizi"
    && paymentCards.some((card) => hasCardEffect(card, "heras-calibration"))
  ) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "heras-calibration")), "paymentBonus");
    bonus += amount;
    notes.push(`Signal Relay payment +${amount}`);
  }
  if (Number(player.turnData.astralNextPaymentBonus || 0) > 0 && paymentCards.length) {
    bonus += player.turnData.astralNextPaymentBonus;
    consume.astralPayment = true;
    notes.push(`Myra Cross payment +${player.turnData.astralNextPaymentBonus}`);
  }
  if (
    player.turnData.astralStaged
    && !player.turnData.astralSupplyUsed
    && paymentCards.length
    && playerControlsEffect(game, playerNumber, "astral-vanguard-forward-supply-cache")
  ) {
    const amount = controlledParameter(game, playerNumber, "astral-vanguard-forward-supply-cache", "paymentBonus");
    bonus += amount;
    consume.astralSupply = true;
    notes.push(`Forward Supply Cache payment +${amount}`);
  }
  if (Number(player.turnData.zynarthWorkerPaymentBonus || 0) > 0 && paymentCards.length) {
    bonus += 1;
    consume.zynarthWorkerPayment = true;
    notes.push("Worker payment +1");
  }
  const omenParity = currentIndelaOmenParity(player);
  if (
    context.card?.factionId === "indela"
    && omenParity === "odd"
    && paymentCards.some((card) => hasCardEffect(card, "indela-mystic-of-embers"))
  ) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "indela-mystic-of-embers")), "paymentBonus");
    bonus += amount;
    notes.push(`Mystic of Embers payment +${amount}`);
  }
  if (
    context.card?.factionId === "indela"
    && omenParity === "even"
    && paymentCards.some((card) => hasCardEffect(card, "indela-arctic-channeler"))
  ) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "indela-arctic-channeler")), "paymentBonus");
    bonus += amount;
    notes.push(`Arctic Channeler payment +${amount}`);
  }
  return { bonus, notes, consume };
}

function consumeConstructedPaymentBonus(player, consume) {
  if (consume?.jewelBank) player.turnData.ruminJewelBankAvailable = false;
  if (consume?.frumoNextPayment) player.turnData.frumoNextPaymentBonus = 0;
  if (consume?.biziVoltage) player.turnData.biziVoltageBonusUsed = true;
  if (consume?.astralPayment) player.turnData.astralNextPaymentBonus = 0;
  if (consume?.astralSupply) player.turnData.astralSupplyUsed = true;
  if (consume?.zynarthWorkerPayment) player.turnData.zynarthWorkerPaymentBonus = 0;
}

function calculateFrumoConsecutiveBonus(player, card) {
  if (
    factionId(player) !== "frumo"
    || player.turnData.frumoConsecutiveUsed
    || player.turnData.previousPlayedValue == null
    || Math.abs(cardValue(card) - player.turnData.previousPlayedValue) !== 1
  ) {
    return { bonus: 0, notes: [] };
  }
  player.turnData.frumoConsecutiveUsed = true;
  return { bonus: 2, notes: ["Ristus +2"] };
}

function attackPaymentRequirement(player, card, useMeerusFreeAttack = false, game = null) {
  const attackNumber = Number(player.turnData.attacksDeclaredThisTurn || 0) + 1;
  const meerusEligible = (
    factionId(player) === "rumin"
    && attackNumber === 3
    && player.turnData.ruminFreeThirdReady
    && cardValue(card) <= 3
  );
  if (useMeerusFreeAttack && !meerusEligible) {
    return { error: "Meerus can only make the eligible third attack of value 3 or less free." };
  }
  if (meerusEligible && useMeerusFreeAttack) {
    const indelaAdjustment = game ? indela.paymentAdjustment(game, player.id) : { amount: 0 };
    const platusTax = game ? gracus.attackTax(game, player.id) : 0;
    return { required: Math.max(0, indelaAdjustment.amount + platusTax), freeAttackUsed: true };
  }
  const taxRoadReduction = (
    Number(player.turnData.attacksDeclaredThisTurn || 0) === 0
    && hasCardEffect(card, "tax-road-scout")
  ) ? cardParameter(card, "costReduction") : 0;
  const indelaAdjustment = game ? indela.paymentAdjustment(game, player.id) : { amount: 0, reduction: 0, tax: 0 };
  const platusTax = game ? gracus.attackTax(game, player.id) : 0;
  return {
    required: Math.max(0, cardValue(card) - taxRoadReduction + indelaAdjustment.amount + platusTax - (game ? mechanicRuntime.paymentReduction(game, player.id, card) : 0)),
    freeAttackUsed: false,
    meerusEligible,
    reductions: [
      ...(game && mechanicRuntime.paymentReduction(game, player.id, card) ? [{ source: card.name, amount: mechanicRuntime.paymentReduction(game, player.id, card), mechanicId: card.effect.mechanicId }] : []),
      ...(taxRoadReduction ? [{ source: "Insider's Javelin", amount: taxRoadReduction }] : []),
      ...(indelaAdjustment.reduction ? [{ source: "Indela odd omen", amount: indelaAdjustment.reduction }] : [])
    ],
    taxes: [
      ...(indelaAdjustment.tax ? [{ source: "Indela even omen", amount: indelaAdjustment.tax }] : []),
      ...(platusTax ? [{ source: "Platus", amount: platusTax }] : [])
    ]
  };
}

function calculateFactionAttackBonus(player, card) {
  const notes = [];
  let bonus = temporaryBonus(card);
  const attackNumber = Number(player.turnData.attacksDeclaredThisTurn || 0) + 1;
  const previousSuit = player.turnData.previousAttackSuit;
  const id = factionId(player);

  if (bonus) notes.push(`Temporary +${bonus}`);
  if (id === "rumin") {
    if (attackNumber === 4) {
      bonus += factionParameter(player, "fourthAttackBonus");
      notes.push(`Kaiser +${factionParameter(player, "fourthAttackBonus")}`);
    }
    if (
      attackNumber > 1
      && previousSuit
      && suitsMatch(previousSuit, card.suit)
      && player.turnData.ruminMatchingSuitBonuses < 2
    ) {
      bonus += 1;
      player.turnData.ruminMatchingSuitBonuses += 1;
      notes.push("Rumie +1");
    }
  }
  if (id === "sheen" && player.turnData.sheenLargeAttackReady && cardValue(card) >= 10) {
    bonus += factionParameter(player, "largeAttackBonus");
    player.turnData.sheenLargeAttackReady = false;
    notes.push(`Beli +${factionParameter(player, "largeAttackBonus")}`);
  }
  if (id === "frumo") {
    const consecutive = calculateFrumoConsecutiveBonus(player, card);
    bonus += consecutive.bonus;
    notes.push(...consecutive.notes);
  }
  if (
    id === "bizi"
    && attackNumber > 1
    && previousSuit
    && !suitsMatch(previousSuit, card.suit)
    && player.turnData.biziDifferentSuitBonuses < 2
  ) {
    bonus += 1;
    player.turnData.biziDifferentSuitBonuses += 1;
    notes.push("Constanti +1");
  }
  return { bonus, notes };
}

function catalogTriggerActive(player, card, trigger, context) {
  const previousSuit = player.turnData.previousAttackSuit;
  const previousPlayedValue = player.turnData.previousPlayedValue;
  const guestEcho = trigger === 16 && (player.discard || []).some((guest) => guest.mekanGuest && (
    cardValue(guest) === cardValue(card) || suitsMatch(guest.suit, card.suit)
  ));
  const revenantMomentum = trigger === 17 && (Number(player.revenants || 0) > 0 || player.turnData.jaliRevenantCreated);
  const toweringFollowUp = trigger === 18 && previousPlayedValue != null && cardValue(card) >= Number(previousPlayedValue) + 8;
  const omens = player.turnData.indelaRevealedValues || [];
  const matchingOmen = omens.some((value) => Number(value) % 2 === cardValue(card) % 2);
  const opposingOmen = omens.some((value) => Number(value) % 2 !== cardValue(card) % 2);
  const controlledLaneCards = context.controlledLaneCards || [];
  const institutionalLine = trigger === 21 && controlledLaneCards.length >= 2;
  const laneSuits = controlledLaneCards.map((laneCard) => laneCard?.suit).filter(Boolean);
  const federatedSignal = trigger === 22
    && laneSuits.some((suit) => suitsMatch(suit, card.suit))
    && laneSuits.some((suit) => !suitsMatch(suit, card.suit));
  const ancestralMemory = trigger === 23 && (player.discard || []).some((remembered) => (
    cardValue(remembered) === cardValue(card) || suitsMatch(remembered.suit, card.suit)
  ));
  const reserveCards = context.reserveCards || player.hand || [];
  const sharedReserve = trigger === 24 && reserveCards.some((reserve) => (
    reserve.id !== card.id && suitsMatch(reserve.suit, card.suit)
  ));
  const factionCondition = guestEcho || revenantMomentum || toweringFollowUp
    || (trigger === 19 && opposingOmen) || (trigger === 20 && matchingOmen)
    || institutionalLine || federatedSignal || ancestralMemory || sharedReserve;
  if (context.kind === "attack") return factionCondition || (
    (trigger === 1 && context.attackNumber === 1)
    || (trigger === 2 && context.source === "lane")
    || (trigger === 3 && context.source === "hand")
    || (trigger === 4 && context.attackNumber > 1 && previousSuit && !suitsMatch(previousSuit, card.suit))
    || (trigger === 5 && context.attackNumber > 1 && previousSuit && suitsMatch(previousSuit, card.suit))
    || (trigger === 6 && previousPlayedValue != null && context.baseValue > Number(previousPlayedValue))
    || (trigger === 7 && context.attackNumber >= 3)
    || (trigger === 8 && player.turnData.damageTakenThisTurn)
  );
  return factionCondition || (
    (trigger === 9 && context.blockNumber === 1)
    || (trigger === 10 && context.source === "lane")
    || (trigger === 11 && context.attackSource === "hand")
    || (trigger === 12 && context.blockNumber >= 2)
    || (trigger === 13 && cardValue(context.attacker) > cardValue(card))
    || (trigger === 14 && suitsMatch(context.attacker?.suit, card.suit))
    || (trigger === 15 && context.attacker?.suit && !suitsMatch(context.attacker.suit, card.suit))
  );
}

const ALIEN_RESOURCE_CONFIG = Object.freeze({
  voltari: { key: "chargeCounters", label: "Charge" },
  xendra: { key: "insanityCounters", label: "Insanity" },
  morphlings: { key: "continuityCounters", label: "Continuity" }
});

function adjustAlienResource(game, playerNumber, faction, amount, notes, source) {
  const player = game.players[playerNumber];
  const { key, label } = ALIEN_RESOURCE_CONFIG[faction] || {};
  if (!key) return;
  if (amount < 0) {
    player[key] = Math.max(0, Number(player[key] || 0) + amount);
    notes.push(`${source} spent ${Math.abs(amount)} ${label}`);
    return;
  }
  player[key] = Math.min(6, Number(player[key] || 0) + amount);
  notes.push(`${source} gained ${amount} ${label}`);
  if (faction === "xendra" && player[key] >= 6) {
    player.life = Math.max(1, Number(player.life || 0) - 2);
    player[key] = 2;
    notes.push(`${source} fractured: lost 2 life and returned to 2 Insanity`);
  }
  if (faction === "morphlings" && player[key] >= 6) {
    player.life += 1;
    player.turnData.alienEndTurnDraws = Number(player.turnData.alienEndTurnDraws || 0) + 1;
    player[key] = 2;
    notes.push(`${source} cohered: gained 1 life, readied an end-turn draw, and returned to 2 Continuity`);
  }
}

function applyAlienResourceCard(game, playerNumber, card, context) {
  const result = { bonus: 0, preventDamage: 0, notes: [] };
  if (!hasCardEffect(card, "catalog-alien-resource")) return result;
  const faction = card.factionId;
  if (!ALIEN_RESOURCE_CONFIG[faction]) return result;
  const player = game.players[playerNumber];
  const trigger = cardParameter(card, "trigger");
  if (!catalogTriggerActive(player, card, trigger, context)) return result;
  if (isSupportCard(card) && card.supportState?.alienResourceUsedTurn === game.turn) return result;

  const spend = cardParameter(card, "spend");
  const { key, label } = ALIEN_RESOURCE_CONFIG[faction];
  if (spend && Number(player[key] || 0) < spend) {
    result.notes.push(`${card.name} needs ${spend} ${label}`);
    return result;
  }
  if (spend) adjustAlienResource(game, playerNumber, faction, -spend, result.notes, card.name);
  const gain = cardParameter(card, "gain");
  if (gain) adjustAlienResource(game, playerNumber, faction, gain, result.notes, card.name);
  result.bonus += cardParameter(card, "bonus");
  result.preventDamage += cardParameter(card, "prevent");
  const draw = cardParameter(card, "draw");
  if (draw) {
    player.turnData.alienEndTurnDraws = Number(player.turnData.alienEndTurnDraws || 0) + draw;
    result.notes.push(`${card.name} readied an end-turn draw`);
  }
  const heal = cardParameter(card, "heal");
  if (heal) {
    player.life += heal;
    result.notes.push(`${card.name} restored ${heal} life`);
  }
  if (result.bonus) result.notes.push(`${card.name} +${result.bonus}`);
  if (result.preventDamage) result.notes.push(`${card.name} prevents ${result.preventDamage}`);
  if (isSupportCard(card) && card.supportState) card.supportState.alienResourceUsedTurn = game.turn;
  return result;
}

function applyAlienResourceEffects(game, playerNumber, card, context) {
  const effects = [applyAlienResourceCard(game, playerNumber, card, context)];
  for (const entry of controlledSupportEntries(game, playerNumber)) {
    if (hasCardEffect(entry.card, "catalog-alien-resource")) effects.push(applyAlienResourceCard(game, playerNumber, entry.card, context));
  }
  return effects.reduce((total, effect) => ({
    bonus: total.bonus + effect.bonus,
    preventDamage: total.preventDamage + effect.preventDamage,
    notes: [...total.notes, ...effect.notes]
  }), { bonus: 0, preventDamage: 0, notes: [] });
}

function applyCatalogFactionAuras(game, playerNumber, card, context) {
  const player = game.players[playerNumber];
  const result = { bonus: 0, notes: [] };
  for (const entry of controlledSupportEntries(game, playerNumber)) {
    if (!hasCardEffect(entry.card, "catalog-faction-aura")) continue;
    const trigger = cardParameter(entry.card, "trigger");
    if (!catalogTriggerActive(player, card, trigger, context)) continue;
    const amount = cardParameter(entry.card, "bonus");
    result.bonus += amount;
    result.notes.push(`${entry.card.name || "Faction support"} +${amount}`);
  }
  return result;
}

function crossroadsSignatureBonus(game, playerNumber, card) {
  const profile = remainingCatalogProfile(card?.factionId, suitKey(card?.suit), cardValue(card));
  const supportType = REMAINING_SIGNATURE_TYPES[card?.factionId];
  if (!profile?.signatureBonus || !supportType) return 0;
  return controlledSupportsOfType(game, playerNumber, supportType).length ? profile.signatureBonus : 0;
}

function calculateConstructedAttackBonus(game, playerNumber, card, source, command, paymentCards, payment, events) {
  const player = game.players[playerNumber];
  const notes = [];
  const attachedCards = [];
  const compositions = [];
  let bonus = 0;
  const attackNumber = Number(player.turnData.attacksDeclaredThisTurn || 0) + 1;
  const baseValue = cardValue(card);

  const alienResource = applyAlienResourceEffects(game, playerNumber, card, {
    kind: "attack", source, attackNumber, baseValue
  });
  bonus += alienResource.bonus;
  notes.push(...alienResource.notes);
  const catalogContext = {
    kind: "attack", source, attackNumber, baseValue,
    controlledLaneCards: game.lanes.map((lane) => lane.facedown?.[playerNumber]).filter(Boolean),
    reserveCards: player.hand.filter((held) => held.id !== card.id && !paymentCards.some((paid) => paid.id === held.id))
  };
  const factionAuras = applyCatalogFactionAuras(game, playerNumber, card, catalogContext);
  bonus += factionAuras.bonus;
  notes.push(...factionAuras.notes);

  if (supportContract.enabled(game) && card?.factionId === "bizi" && Number(player.turnData.biziIterativeBonus || 0) > 0) {
    const iterativeBonus = Number(player.turnData.biziIterativeBonus);
    bonus += iterativeBonus;
    notes.push(`Iterative Design +${iterativeBonus}`);
    player.turnData.biziIterativeBonus = 0;
  }

  if (hasCardEffect(card, "catalog-faction-identity")) {
    const trigger = cardParameter(card, "trigger");
    const amount = cardParameter(card, "bonus");
    const active = catalogTriggerActive(player, card, trigger, catalogContext);
    if (active) {
      const typeBonus = crossroadsSignatureBonus(game, playerNumber, card);
      bonus += amount + typeBonus;
      notes.push(`${card.name || "Faction identity"} +${amount + typeBonus}${typeBonus ? " (signature support)" : ""}`);
    }
  }
  if (hasCardEffect(card, "frumo-tide-doctrine")) {
    const enhancedDoctrine = supportContract.enabled(game);
    const doctrine = cardParameter(card, "doctrine");
    const tier = cardParameter(card, "tier");
    const previousAttackSuit = player.turnData.previousAttackSuit;
    const changedCurrent = attackNumber > 1 && previousAttackSuit && !suitsMatch(previousAttackSuit, card.suit);
    const hasEmptyLane = game.lanes.some((lane) => !lane.facedown[playerNumber]);
    const active = (doctrine === 1 && changedCurrent)
      || (doctrine === 3 && source === "hand")
      || (doctrine === 4 && source === "lane");
    if (active) {
      const amount = enhancedDoctrine && doctrine === 4
        ? (tier >= 2 && hasEmptyLane ? 2 : 1)
        : enhancedDoctrine && tier >= 3 ? 2 : 1;
      bonus += amount;
      notes.push(`${card.name || "Frumo doctrine"} +${amount}`);
      if (enhancedDoctrine && tier >= 2 && (doctrine === 1 || doctrine === 3)) {
        player.turnData.frumoLaneSwappedThisTurn = true;
        notes.push("Counts as a Frumo maneuver");
      }
    }
  }
  if (hasCardEffect(card, "bizi-optimization-doctrine")) {
    const enhancedDoctrine = supportContract.enabled(game);
    const doctrine = cardParameter(card, "doctrine");
    const tier = cardParameter(card, "tier");
    const previousAttackSuit = player.turnData.previousAttackSuit;
    const previousPlayedValue = player.turnData.previousPlayedValue;
    const active = (doctrine === 1 && attackNumber > 1 && previousAttackSuit && !suitsMatch(previousAttackSuit, card.suit))
      || (doctrine === 2 && previousPlayedValue != null && baseValue > Number(previousPlayedValue))
      || (doctrine === 4 && attackNumber >= 3);
    if (active) {
      const amount = enhancedDoctrine && tier >= 3 ? 2 : 1;
      bonus += amount;
      notes.push(`${card.name || "Bizi doctrine"} +${amount}`);
      if (enhancedDoctrine && tier >= 2 && (doctrine === 1 || doctrine === 4)) {
        gainAcceleration(game, playerNumber, 1, card.name || "Bizi optimization", notes, events);
      }
      if (enhancedDoctrine && tier >= 2 && doctrine === 2) {
        player.turnData.biziIterativeBonus = Math.max(1, Number(player.turnData.biziIterativeBonus || 0));
        notes.push("Next Bizi attack +1");
      }
    }
  }
  if (supportContract.enabled(game) && hasCardEffect(card, "bizi-face-card")) {
    const differentSuit = attackNumber > 1 && player.turnData.previousAttackSuit && !suitsMatch(player.turnData.previousAttackSuit, card.suit);
    const rising = player.turnData.previousPlayedValue != null && baseValue > Number(player.turnData.previousPlayedValue);
    if (hasCardEffect(card, "face-bizi-jack") && differentSuit) {
      bonus += 2;
      notes.push("Protocol Exchange +2");
      gainAcceleration(game, playerNumber, 1, "Protocol Exchange", notes, events);
    } else if (hasCardEffect(card, "face-bizi-queen") && rising) {
      bonus += 2;
      notes.push("Prototype Becomes Process +2; next Bizi attack +1");
      player.turnData.biziIterativeBonus = Math.max(1, Number(player.turnData.biziIterativeBonus || 0));
    } else if (hasCardEffect(card, "face-bizi-ace") && attackNumber >= 3) {
      bonus += 3;
      notes.push("Self-Perfecting Engine +3");
      gainAcceleration(game, playerNumber, 2, "Self-Perfecting Engine", notes, events);
    }
  }
  if (supportContract.enabled(game) && hasCardEffect(card, "frumo-face-card") && hasCardEffect(card, "face-frumo-jack") && source === "lane" && player.turnData.frumoLaneSwappedThisTurn) {
    bonus += 2;
    notes.push("Turning Wake +2");
  }
  if (
    supportContract.enabled(game)
    && hasCardEffect(card, "frumo-face-card")
    && hasCardEffect(card, "face-frumo-king")
    && attackNumber > 1
    && player.turnData.previousAttackSuit
    && !suitsMatch(player.turnData.previousAttackSuit, card.suit)
  ) {
    bonus += 2;
    player.turnData.frumoLaneSwappedThisTurn = true;
    notes.push("Chart the Storm +2; counts as a Frumo maneuver");
  }
  if (
    supportContract.enabled(game)
    && hasCardEffect(card, "frumo-face-card")
    && hasCardEffect(card, "face-frumo-ace")
    && player.turnData.previousPlayedValue != null
    && Math.abs(baseValue - Number(player.turnData.previousPlayedValue)) === 1
  ) {
    bonus += 3;
    notes.push("Call of the Deep +3");
  }

  if (hasCardEffect(card, "neutral-soldier") && attackNumber === 1) { bonus += 1; notes.push("Soldier +1"); }
  if (hasCardEffect(card, "neutral-lieutenant") && player.turnData.previousPlayedValue != null && player.turnData.previousPlayedValue < baseValue) { bonus += 1; notes.push("Lieutenant +1"); }
  if (hasCardEffect(card, "neutral-officer")) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Officer +${amount}`);
  }
  if (hasCardEffect(card, "neutral-saboteur") && controlledSupportEntries(game, playerNumber).length) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Saboteur +${amount}`);
  }
  if (hasCardEffect(card, "neutral-strategist") && !player.turnData.neutralStrategistUsed) {
    player.turnData.neutralStrategistUsed = true;
    player.turnData.neutralEndTurnDraws = Number(player.turnData.neutralEndTurnDraws || 0) + cardParameter(card, "endTurnDraw");
    notes.push("Strategist end-turn draw");
  }
  if (hasCardEffect(card, "neutral-field-marshal")) {
    const amount = Math.min(cardParameter(card, "attackBonusCap"), controlledLaneEntries(game, playerNumber).filter((entry) => entry.card.id !== card.id && cardHasType(entry.card, "servitor")).length);
    bonus += amount;
    if (amount) notes.push(`Field Marshal +${amount}`);
  }
  if (source === "lane" && attackNumber === 1 && !player.turnData.neutralLongswordUsed) {
    const longsword = controlledSupportEntries(game, playerNumber).find((entry) => hasCardEffect(entry.card, "neutral-longsword"));
    if (longsword) {
      game.lanes[longsword.laneIndex][longsword.zone || "support"][playerNumber] = null;
      attachedCards.push(longsword.card);
      player.turnData.neutralLongswordUsed = true;
      const amount = cardParameter(longsword.card, "attackBonus");
      bonus += amount;
      notes.push(`Longsword +${amount}`);
    }
  }
  const selectedWeaponIds = Array.isArray(command.armWeaponCardIds)
    ? command.armWeaponCardIds
    : [];
  if (!unique(selectedWeaponIds)) return { error: "Each armed weapon must be selected once." };

  const availableWeapons = controlledSupportEntries(game, playerNumber)
    .filter((entry) => (
      entry.card.factionId === "rumin"
      && cardHasType(entry.card, "armament")
      && (RUMIN_ARMABLE_EFFECT_IDS.has(cardEffect(entry.card)?.id) || compositionRuntime.armable(entry.card))
    ));
  const selectedWeapons = selectedWeaponIds.map((id) => (
    availableWeapons.find((entry) => entry.card.id === id)
  ));
  if (selectedWeapons.some((entry) => !entry)) {
    return { error: "Every armed card must be an eligible Rumin armament in one of your lanes." };
  }
  if (selectedWeaponIds.length > 1) return { error: "Only one Armament can support a combat." };
  if (selectedWeapons[0] && compositionRuntime.armable(selectedWeapons[0].card) && source !== "hand") {
    return { error: "A composed one-shot Armament can only arm a hand attack." };
  }
  if (selectedWeapons[0] && isPrintedRuminArmament(selectedWeapons[0].card)) {
    if (source !== "lane" || selectedWeapons[0].laneIndex !== Number(command.laneIndex)) {
      return { error: "A persistent Armament can only support a Servitor attacking from its lane." };
    }
    if (!cardHasType(card, "servitor")) return { error: "Armaments can only support a Servitor." };
    if (selectedWeapons[0].card.supportState?.exhausted) return { error: "That Armament is exhausted." };
    if (!ruminArmamentSupports(selectedWeapons[0].card, "attack")) return { error: "That Armament cannot support an attack." };
  }

  for (const entry of selectedWeapons) {
    const weapon = entry.card;
    let weaponBonus = 0;
    if (compositionRuntime.isComposed(weapon)) {
      const plan = compositionRuntime.prepare(weapon, { overpay: payment.total - payment.required,
        diamondsPaid: [...player.turnData.paymentSuitsThisTurn, ...paymentCards.map(entry => entry.suit)].some(suit => suitKey(suit) === "diamonds"), attackValue: baseValue, attackNumber });
      if (plan.error) return plan;
      compositions.push(plan);
    } else if (hasCardEffect(weapon, "gilded-scale-legionary")) weaponBonus = 2;
    else if (hasCardEffect(weapon, "marble-market-tribune")) weaponBonus = attackNumber >= 3 ? 2 : 1;
    else if (hasCardEffect(weapon, "rumie-vault-shield")) weaponBonus = cardParameter(weapon, "armBonus");
    else if (hasCardEffect(weapon, "imperial-scale-pike")) {
      weaponBonus = suitsMatch(player.turnData.previousAttackSuit, card.suit) ? 2 : 1;
    } else if (hasCardEffect(weapon, "aurelian-clawblade")) weaponBonus = cardParameter(weapon, "armBonus");
    else if (hasCardEffect(weapon, "triumphal-ram")) weaponBonus = baseValue >= 8 ? 3 : 2;
    else if (hasCardEffect(weapon, "kaisers-gold-claw")) weaponBonus = attackNumber >= 3 ? 3 : 2;
    else weaponBonus = Math.max(1, Math.floor(cardValue(weapon) / 2));

    if (hasCardEffect(card, "rumie-market-colossus")) weaponBonus += 1;
    if (attackNumber === 4 && hasCardEffect(card, "basilisk-standard")) {
      weaponBonus += 2;
      notes.push("Colosseum Duelist +2");
    }
    bonus += weaponBonus;
    if (compositionRuntime.isComposed(weapon) || hasCardEffect(weapon, "gilded-scale-legionary")) {
      attachedCards.push(weapon);
      game.lanes[entry.laneIndex][entry.zone || "support"][playerNumber] = null;
      if (weapon.supportState) weapon.supportState.charges = 0;
      notes.push(`${weapon.name || "Rumin Armament"} discarded +${weaponBonus}`);
    } else {
      weapon.supportState ||= {};
      weapon.supportState.exhausted = true;
      notes.push(`${weapon.name || "Rumin Armament"} exhausted +${weaponBonus}`);
    }
  }
  if (hasCardEffect(card, "thornroot-counterstroke") && player.turnData.blocksDeclaredThisTurn > 0 && !player.turnData.damageTakenThisTurn) {
    bonus += 2;
    notes.push("Thornroot Counterstroke +2");
  }
  if (hasCardEffect(card, "nus-calm-command") && player.turnData.blocksDeclaredThisTurn >= cardParameter(card, "minimumBlocks")) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Tranquility Chamber +${amount}`);
  }
  if (command.useBeliAwakenedBonus) {
    if (!cardHasType(card, "servitor") || !playerControlsEffect(game, playerNumber, "beli-awakened") || !player.turnData.beliAwakenedReady) {
      return { error: "Vital Grove +3 is only available to a Servitor after a damage-free block." };
    }
    const amount = controlledParameter(game, playerNumber, "beli-awakened", "attackBonus");
    bonus += amount;
    player.turnData.beliAwakenedReady = false;
    notes.push(`Vital Grove +${amount}`);
  }
  if (player.turnData.sheenNextAttackBonus) {
    bonus += player.turnData.sheenNextAttackBonus;
    notes.push(`Sheen next attack +${player.turnData.sheenNextAttackBonus}`);
    player.turnData.sheenNextAttackBonus = 0;
  }
  if (cardHasType(card, "servitor") && player.turnData.sheenNextServitorAttackBonus) {
    bonus += player.turnData.sheenNextServitorAttackBonus;
    notes.push(`Entwined Thicket +${player.turnData.sheenNextServitorAttackBonus}`);
    player.turnData.sheenNextServitorAttackBonus = 0;
  }
  if (cardHasType(card, "servitor") && player.turnData.biziNextServitorBonus) {
    bonus += player.turnData.biziNextServitorBonus;
    notes.push(`Electrostatic Field +${player.turnData.biziNextServitorBonus}`);
    player.turnData.biziNextServitorBonus = 0;
  }

  const differentSuit = (
    attackNumber > 1
    && player.turnData.previousAttackSuit
    && !suitsMatch(player.turnData.previousAttackSuit, card.suit)
  );
  if (differentSuit && playerControlsEffect(game, playerNumber, "constanti-conduit")
    && (!supportContract.enabled(game) || Number(player.turnData.biziConduitTriggers || 0) < 2)) {
    bonus += controlledParameter(game, playerNumber, "constanti-conduit", "attackBonus");
    if (supportContract.enabled(game)) player.turnData.biziConduitTriggers = Number(player.turnData.biziConduitTriggers || 0) + 1;
    notes.push(`Signal Line +${controlledParameter(game, playerNumber, "constanti-conduit", "attackBonus")}`);
  }
  if (differentSuit && hasCardEffect(card, "dune-circuit-runner")) {
    bonus += 1;
    notes.push("Hovercraft +1");
  }
  if (differentSuit && hasCardEffect(card, "railspike-marshal")) {
    bonus += 1;
    notes.push("Iron Express +1");
  }
  if (differentSuit && playerControlsEffect(game, playerNumber, "desert-logic-engine")) {
    const amount = controlledParameter(game, playerNumber, "desert-logic-engine", "attackBonus");
    bonus += amount;
    notes.push(`Battle Alarm +${amount}`);
  }

  if (command.useSandstormProcessor) {
    if (!hasCardEffect(card, "sandstorm-processor") || Number(player.accelerationCounters || 0) < cardParameter(card, "minimumAcceleration")) {
      return { error: `Searchlight Beacon needs at least ${cardParameter(card, "minimumAcceleration")} acceleration counters.` };
    }
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Searchlight Beacon +${amount}`);
  }
  const sunforgeSpend = Number(command.sunforgeAccelerationToSpend || 0);
  if (!Number.isInteger(sunforgeSpend) || sunforgeSpend < 0 || sunforgeSpend > (hasCardEffect(card, "constanti-sunforge") ? cardParameter(card, "maxAccelerationSpend") : 3)) {
    return { error: `Armored Battleship may spend from 0 through ${cardParameter(card, "maxAccelerationSpend")} acceleration counters.` };
  }
  if (sunforgeSpend > 0) {
    if (!hasCardEffect(card, "constanti-sunforge") || sunforgeSpend > Number(player.accelerationCounters || 0)) {
      return { error: "Armored Battleship cannot spend that many acceleration counters." };
    }
    player.accelerationCounters -= sunforgeSpend;
    bonus += sunforgeSpend * cardParameter(card, "bonusPerAcceleration");
    notes.push(`Armored Battleship spent ${sunforgeSpend} +${sunforgeSpend * cardParameter(card, "bonusPerAcceleration")}`);
  }
  if (command.useVoltaricUltimatum) {
    if (!hasCardEffect(card, "voltaric-ultimatum") || Number(player.accelerationCounters || 0) < cardParameter(card, "accelerationCost")) {
      return { error: `Incinerator Turret needs ${cardParameter(card, "accelerationCost")} acceleration counters.` };
    }
    player.accelerationCounters -= cardParameter(card, "accelerationCost");
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Incinerator Turret +${amount}`);
  }

  const primeSignalBonus = Number(command.primeSignalBonus || 0);
  const primeSignalLimit = primeSignalLimitFor(game, player);
  if (!Number.isInteger(primeSignalBonus) || primeSignalBonus < 0 || primeSignalBonus > primeSignalLimit) {
    return { error: `Interference Matrix may add from 0 through ${primeSignalLimit}.` };
  }
  if (primeSignalBonus > 0) {
    bonus += primeSignalBonus;
    notes.push(`Interference Matrix +${primeSignalBonus}`);
    player.turnData.biziPrimeSignalAvailable = 0;
  }

  if (supportContract.enabled(game)) player.turnData.biziPrimeSignalAvailable = 0;

  if (source === "lane" && hasCardEffect(card, "tideglass-cutlass") && player.turnData.frumoLaneSwappedThisTurn) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Turning of the Tides +${amount}`);
  }
  if (
    hasCardEffect(card, "pressure-lock-pistol")
    && player.turnData.previousPlayedValue != null
    && Math.abs(baseValue - player.turnData.previousPlayedValue) === cardParameter(card, "rankDifference")
  ) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Opening Salvo +${amount}`);
  }
  if (
    source === "lane"
    && (hasCardEffect(card, "ristus-blackwake") || hasCardEffect(card, "ballast-hook"))
    && game.lanes.some((lane) => !lane.facedown[playerNumber])
  ) {
    bonus += cardParameter(card, "attackBonus");
    notes.push(`Frumo empty lane +${cardParameter(card, "attackBonus")}`);
  }
  if (
    source === "lane"
    && hasCardEffect(card, "captains-bad-wager")
    && player.turnData.previousPlayedValue != null
    && player.turnData.previousPlayedValue % 2 === 0
  ) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Sink or Swim +${amount}`);
  }
  if (supportContract.enabled(game)) bonus += consumeAdditionalFrumoBonuses(player, "attack", notes);
  if (
    player.turnData.frumoNextActionBonus
    && (!player.turnData.frumoNextActionKind || player.turnData.frumoNextActionKind === "attack")
  ) {
    bonus += player.turnData.frumoNextActionBonus;
    notes.push(`Frumo next action +${player.turnData.frumoNextActionBonus}`);
    player.turnData.frumoNextActionBonus = 0;
    player.turnData.frumoNextActionKind = null;
  }

  const underlings = controlledUnderlings(game, playerNumber);
  const otherUnderlings = underlings.filter((entry) => entry.id !== card.id);
  if (hasCardEffect(card, "zynarth-spore-runner") && attackNumber === 1 && underlings.length) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Spore Runner +${amount}`);
  }
  if (hasCardEffect(card, "zynarth-nutrient-tender") && controlledSupportsOfType(game, playerNumber, "biomorph").length) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Nutrient Tender +${amount}`);
  }
  if (hasCardEffect(card, "zynarth-brood-shepherd") && source === "lane") {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Brood Shepherd +${amount}`);
  }
  if (hasCardEffect(card, "zynarth-adaptive-stalker")) {
    const forms = new Set(underlings.map((entry) => entry.zynarthForm));
    const amount = Math.min(cardParameter(card, "attackBonusCap"), forms.size); bonus += amount; if (amount) notes.push(`Adaptive Stalker +${amount}`);
  }
  if (hasCardEffect(card, "zynarth-hunting-cluster")) { const amount = Math.min(cardParameter(card, "attackBonusCap"), otherUnderlings.length); bonus += amount; if (amount) notes.push(`Hunting Cluster +${amount}`); }
  if (hasCardEffect(card, "zynarth-brood-titan") && underlings.length >= cardParameter(card, "minimumUnderlings")) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Brood Titan +${amount}`);
  }
  if (hasCardEffect(card, "zynarth-ancient-devourer")) { const amount = Math.min(cardParameter(card, "attackBonusCap"), underlings.length); bonus += amount; if (amount) notes.push(`Ancient Devourer +${amount}`); }
  if (player.turnData.zynarthSacrificed && playerControlsEffect(game, playerNumber, "zynarth-ravenous-cycle")) {
    const amount = controlledParameter(game, playerNumber, "zynarth-ravenous-cycle", "attackBonus");
    bonus += amount;
    notes.push(`Ravenous Cycle +${amount}`);
    player.turnData.zynarthSacrificed = false;
  }
  if (underlings.length >= 3 && playerControlsEffect(game, playerNumber, "zynarth-metabolic-web")) {
    const amount = controlledParameter(game, playerNumber, "zynarth-metabolic-web", "attackBonus");
    bonus += amount;
    notes.push(`Metabolic Web +${amount}`);
  }
  if (card?.zynarthUnderling && playerControlsEffect(game, playerNumber, "zynarth-broodmind-synapse")) {
    const amount = controlledParameter(game, playerNumber, "zynarth-broodmind-synapse", "attackBonus");
    bonus += amount;
    notes.push(`Broodmind Synapse +${amount}`);
  }
  if (card?.zynarthForm === "soldier") { const amount = Math.min(3, underlings.filter((entry) => entry.zynarthForm === "soldier" && entry.id !== card.id).length); bonus += amount; if (amount) notes.push(`Soldier cluster +${amount}`); }
  if (card?.zynarthUnderling && !player.turnData.zynarthUnderlingAttackUsed) {
    player.turnData.zynarthUnderlingAttackUsed = true;
    if (playerControlsEffect(game, playerNumber, "zynarth-pheromone-route")) {
      const amount = controlledParameter(game, playerNumber, "zynarth-pheromone-route", "attackBonus");
      bonus += amount;
      notes.push(`Pheromone Route +${amount}`);
    }
  }

  const previousSuit = player.turnData.previousAttackSuit;
  if (hasCardEffect(card, "astral-vanguard-orbital-pathfinder") && attackNumber === 1 && player.turnData.astralStaged) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Orbital Pathfinder +${amount}`);
  }
  if (hasCardEffect(card, "astral-vanguard-breach-team") && source === "lane") {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Breach Team +${amount}`);
  }
  if (hasCardEffect(card, "astral-vanguard-shock-trooper") && card.astralDeployedTurn === game.turn) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Shock Trooper +${amount}`);
  }
  if (hasCardEffect(card, "astral-vanguard-electronic-warfare-specialist") && previousSuit && !suitsMatch(previousSuit, card.suit)) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Electronic Warfare +${amount}`);
  }
  if (hasCardEffect(card, "astral-vanguard-incendiary-trooper") && game.lanes.some((lane) => lane.facedown[otherPlayer(playerNumber)])) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Incendiary Trooper +${amount}`);
  }
  if (hasCardEffect(card, "astral-vanguard-jump-trooper") && source === "hand") {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Jump Trooper +${amount}`);
  }
  if (hasCardEffect(card, "astral-vanguard-powered-breacher") && source === "lane" && controlledSupportsOfType(game, playerNumber, "operation").length) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Powered Breacher +${amount}`);
  }
  if (hasCardEffect(card, "astral-vanguard-aegis-shock-company") && source === "lane" && card.astralDeployedTurn === game.turn) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Aegis Shock Company +${amount}`);
  }
  if (source === "lane" && !player.turnData.astralLaneAttackUsed && playerControlsEffect(game, playerNumber, "astral-vanguard-suppression-order")) {
    const amount = controlledParameter(game, playerNumber, "astral-vanguard-suppression-order", "attackBonus");
    bonus += amount;
    notes.push(`Suppression Order +${amount}`);
  }
  if (source === "lane" && !player.turnData.astralLaneAttackUsed && playerControlsEffect(game, playerNumber, "astral-vanguard-breach-charge")) {
    const amount = controlledParameter(game, playerNumber, "astral-vanguard-breach-charge", "attackBonus");
    bonus += amount;
    notes.push(`Breach Charge +${amount}`);
  }
  if (previousSuit && !suitsMatch(previousSuit, card.suit) && playerControlsEffect(game, playerNumber, "astral-vanguard-orbital-interdiction")) {
    const amount = controlledParameter(game, playerNumber, "astral-vanguard-orbital-interdiction", "attackBonus");
    bonus += amount;
    notes.push(`Orbital Interdiction +${amount}`);
  }
  if (player.turnData.astralStaged && playerControlsEffect(game, playerNumber, "astral-vanguard-tactical-relay")) {
    const amount = controlledParameter(game, playerNumber, "astral-vanguard-tactical-relay", "attackBonus");
    bonus += amount;
    notes.push(`Tactical Relay +${amount}`);
    player.turnData.astralStaged = false;
  }
  if (source === "lane") player.turnData.astralLaneAttackUsed = true;

  const omenParity = currentIndelaOmenParity(player);
  const oddOmen = omenParity === "odd";
  const oppositeOmenParity = omenParity && !cardMatchesIndelaOmen(player, card);
  if (hasCardEffect(card, "indela-student-of-flame") && oddOmen && attackNumber === 1) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Student of Flame +${amount}`);
  }
  if (hasCardEffect(card, "indela-blazing-initiate") && oddOmen && Number(player.turnData.previousPlayedValue || 0) % 2 === 1) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Blazing Initiate +${amount}`);
  }
  if (hasCardEffect(card, "indela-flameweaver") && oddOmen && source === "lane") {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Flameweaver +${amount}`);
  }
  if (hasCardEffect(card, "indela-fire-enchanter") && oddOmen && attackNumber >= 3) {
    const amount = cardParameter(card, "attackBonus");
    bonus += amount;
    notes.push(`Fire Enchanter +${amount}`);
  }
  if (hasCardEffect(card, "indela-headmaster")) {
    const amount = Math.min(cardParameter(card, "attackBonusCap"), controlledSupportsOfType(game, playerNumber, "arcana").length);
    bonus += amount;
    if (amount) notes.push(`Headmaster of Kashi +${amount}`);
  }
  if (oppositeOmenParity && playerControlsEffect(game, playerNumber, "indela-arcane-amplification")) {
    const amount = controlledParameter(game, playerNumber, "indela-arcane-amplification", "attackBonus");
    bonus += amount;
    notes.push(`Arcane Amplification +${amount}`);
  }
  if (oddOmen && attackNumber === 1 && playerControlsEffect(game, playerNumber, "indela-elemental-infusion")) {
    const amount = controlledParameter(game, playerNumber, "indela-elemental-infusion", "attackBonus");
    bonus += amount;
    notes.push(`Elemental Infusion +${amount}`);
  }
  if (oddOmen && source === "lane" && playerControlsEffect(game, playerNumber, "indela-scorched-earth-ritual")) {
    const amount = controlledParameter(game, playerNumber, "indela-scorched-earth-ritual", "attackBonus");
    bonus += amount;
    notes.push(`Scorched Earth Ritual +${amount}`);
  }
  if (oddOmen && attackNumber >= 3 && playerControlsEffect(game, playerNumber, "indela-ring-of-fire")) {
    const amount = controlledParameter(game, playerNumber, "indela-ring-of-fire", "attackBonus");
    bonus += amount;
    notes.push(`Ring of Fire +${amount}`);
  }
  if (
    cardMatchesIndelaOmen(player, card)
    && !player.turnData.indelaElementalArrayUsed
    && playerControlsEffect(game, playerNumber, "indela-elemental-array")
  ) {
    const amount = controlledParameter(game, playerNumber, "indela-elemental-array", "attackBonus");
    bonus += amount;
    player.turnData.indelaElementalArrayUsed = true;
    notes.push(`Elemental Array +${amount}`);
  }

  return { bonus, notes, attachedCards, compositions };
}

function applyOverpayFactionEffects(player, total, required, events, game) {
  if (factionId(player) !== "bizi" || total - required < 2) return;
  gainAcceleration(game, player.id, 1, "Focus", null, events);
}

function applyConstructedOverpayEffects(game, playerNumber, card, total, required, notes, events) {
  if (total - required < 2) return;
  const player = game.players[playerNumber];
  if (hasCardEffect(card, "senate-vault-guard") && !player.turnData.ruminSenateVaultGuardUsed) {
    const amount = cardParameter(card, "healOnOverpay");
    player.life += amount;
    player.turnData.ruminSenateVaultGuardUsed = true;
    notes.push(`Hedge Fund Vest +${amount} life`);
    events.push(event(game, "life.gained", { player: playerNumber, amount: amount, source: "Hedge Fund Vest" }));
  }
  if (
    card?.factionId === "rumin"
    && playerControlsEffect(game, playerNumber, "counting-house-aegis")
    && !player.turnData.ruminCountingHouseAegisUsed
  ) {
    const amount = controlledParameter(game, playerNumber, "counting-house-aegis", "healOnOverpay");
    player.life += amount;
    player.turnData.ruminCountingHouseAegisUsed = true;
    notes.push(`Diversified Portfolio +${amount} life`);
    events.push(event(game, "life.gained", { player: playerNumber, amount: amount, source: "Diversified Portfolio" }));
  }
  if (hasCardEffect(card, "copperline-technician")) {
    gainAcceleration(game, playerNumber, cardParameter(card, "accelerationOnOverpay"), "Mechanical Refinery", notes, events);
  }
  if (
    playerControlsEffect(game, playerNumber, "regnum-voltage-bank")
    && !player.turnData.biziFirstOverpayRewardUsed
  ) {
    const amount = controlledParameter(game, playerNumber, "regnum-voltage-bank", "healOnOverpay");
    player.life += amount;
    player.turnData.biziFirstOverpayRewardUsed = true;
    notes.push(`Gold Mine +${amount} life`);
    events.push(event(game, "life.gained", { player: playerNumber, amount: amount, source: "Gold Mine" }));
    gainAcceleration(game, playerNumber, controlledParameter(game, playerNumber, "regnum-voltage-bank", "accelerationOnOverpay"), "Gold Mine", notes, events);
  }
  if (hasCardEffect(card, "clockwork-caravan") && !player.turnData.biziClockworkCaravanUsed) {
    player.turnData.biziEndTurnDraws += cardParameter(card, "endTurnDraw");
    player.turnData.biziClockworkCaravanUsed = true;
    notes.push("Energy Transporter end-turn draw");
  }
}

function applyAfterConstructedAttack(game, playerNumber, attack, payment, events) {
  const player = game.players[playerNumber];
  const card = attack.card;
  const notes = attack.notes;
  if (
    notes.some((note) => note.startsWith("Officer's Clawblade exhausted"))
    && payment.total - payment.required >= 2
  ) {
    player.life += 1;
    notes.push("Officer's Clawblade +1 life");
    events.push(event(game, "life.gained", { player: playerNumber, amount: 1, source: "Officer's Clawblade" }));
  }
  if (hasCardEffect(card, "jewel-bank-contract")) {
    player.turnData.ruminJewelBankAvailable = true;
    const paymentBonus = cardParameter(card, "nextPaymentBonus");
    if (paymentBonus !== 2) player.turnData.ruminJewelBankAmount = paymentBonus;
    else delete player.turnData.ruminJewelBankAmount;
    notes.push("Board of Directors' Insignia readied");
  }
  if (playerControlsEffect(game, playerNumber, "leviathan-salvage") && notes.some((note) => /Ristus|consecutive/i.test(note))) {
    const amount = controlledParameter(game, playerNumber, "leviathan-salvage", "healOnConsecutive");
    player.life += amount;
    notes.push(`Loot the Hold +${amount} life`);
    events.push(event(game, "life.gained", { player: playerNumber, amount: amount, source: "Loot the Hold" }));
    consumeControlledSupport(game, playerNumber, "leviathan-salvage", events, "Loot the Hold");
  }
}

function validateConstructedBlockChoices(player, blockCards, command) {
  const selectedIds = Array.isArray(command.accelerationBlockerCardIds)
    ? command.accelerationBlockerCardIds
    : [];
  if (!unique(selectedIds)) return { error: "Each acceleration blocker must be selected once." };
  const selectedCards = selectedIds.map((id) => blockCards.find((card) => card.id === id));
  if (selectedCards.some((card) => !card)) {
    return { error: "Acceleration can only be spent on a selected blocker." };
  }
  if (selectedCards.some((card) => (
    !hasCardEffect(card, "gearplate-shield")
    && !hasCardEffect(card, "heat-sink-matrix")
  ))) {
    return { error: "Only Bunker Defenses or Smoke Screen can use that block option." };
  }
  if (selectedCards.length > Number(player.accelerationCounters || 0)) {
    return { error: "Not enough acceleration counters for the selected blockers." };
  }
  return { selectedIds };
}

function calculateConstructedBlockBonus(game, playerNumber, card, context, command, events) {
  const player = game.players[playerNumber];
  const notes = [];
  let bonus = 0;
  let preventDamage = 0;
  const blockNumber = Number(player.turnData.blocksDeclaredThisTurn || 0) + 1;
  const alienResource = applyAlienResourceEffects(game, playerNumber, card, {
    kind: "block", source: context.laneBlock ? "lane" : "hand", blockNumber,
    attacker: context.attack?.card, attackSource: context.attack?.source
  });
  bonus += alienResource.bonus;
  preventDamage += alienResource.preventDamage;
  notes.push(...alienResource.notes);
  const catalogContext = {
    kind: "block", source: context.laneBlock ? "lane" : "hand", blockNumber,
    attacker: context.attack?.card, attackSource: context.attack?.source,
    controlledLaneCards: game.lanes.map((lane) => lane.facedown?.[playerNumber]).filter(Boolean),
    reserveCards: player.hand.filter((held) => held.id !== card.id && !(command.paymentCardIds || []).includes(held.id))
  };
  const factionAuras = applyCatalogFactionAuras(game, playerNumber, card, catalogContext);
  bonus += factionAuras.bonus;
  notes.push(...factionAuras.notes);
  if (context.firstBlocker) {
    const armament = activateRuminArmament(
      game,
      playerNumber,
      context.laneBlock ? Number(context.attack?.sourceLane) : null,
      card,
      "block",
      blockNumber,
      command
    );
    if (armament.error) return armament;
    bonus += armament.bonus;
    notes.push(...armament.notes);
  }
  if (hasCardEffect(card, "catalog-faction-identity")) {
    const trigger = cardParameter(card, "trigger");
    const amount = cardParameter(card, "bonus");
    const active = catalogTriggerActive(player, card, trigger, catalogContext);
    if (active) {
      const typeBonus = crossroadsSignatureBonus(game, playerNumber, card);
      bonus += amount + typeBonus;
      notes.push(`${card.name || "Faction identity"} +${amount + typeBonus}${typeBonus ? " (signature support)" : ""}`);
    }
  }
  if (
    hasCardEffect(card, "frumo-tide-doctrine")
    && cardParameter(card, "doctrine") === 2
    && blockNumber === 1
  ) {
    const tier = cardParameter(card, "tier");
    const enhancedDoctrine = supportContract.enabled(game);
    const amount = enhancedDoctrine && tier >= 3 ? 2 : 1;
    bonus += amount;
    if (enhancedDoctrine && tier >= 2) preventDamage += 1;
    notes.push(`${card.name || "Crew's Compact"} +${amount}${enhancedDoctrine && tier >= 2 ? ", prevents 1" : ""}`);
  }
  if (hasCardEffect(card, "bizi-optimization-doctrine") && cardParameter(card, "doctrine") === 3 && context.laneBlock) {
    const tier = cardParameter(card, "tier");
    const enhancedDoctrine = supportContract.enabled(game);
    const amount = enhancedDoctrine && tier >= 3 ? 2 : 1;
    bonus += amount;
    if (enhancedDoctrine && tier >= 2) preventDamage += 1;
    notes.push(`${card.name || "Load-Bearing Frame"} +${amount}${enhancedDoctrine && tier >= 2 ? ", prevents 1" : ""}`);
  }
  if (supportContract.enabled(game) && hasCardEffect(card, "bizi-face-card") && hasCardEffect(card, "face-bizi-king") && context.laneBlock) {
    bonus += 2;
    preventDamage += 1;
    notes.push("Masterwork Frame +2, prevents 1");
  }
  if (supportContract.enabled(game) && hasCardEffect(card, "frumo-face-card") && hasCardEffect(card, "face-frumo-queen") && blockNumber === 1) {
    bonus += 2;
    preventDamage += 1;
    notes.push("Hold the Republic +2, prevents 1");
  }
  if (hasCardEffect(card, "neutral-sergeant") && blockNumber === 1) { bonus += 1; notes.push("Sergeant +1"); }
  if (hasCardEffect(card, "neutral-bodyguard") && context.laneBlock) { bonus += 2; notes.push("Bodyguard +2"); }
  if (hasCardEffect(card, "neutral-wrestler") && cardValue(context.attack?.card) > cardValue(card)) { bonus += 2; notes.push("Wrestler +2"); }
  if (hasCardEffect(card, "neutral-security-guard") && context.laneBlock && blockNumber === 1) {
    const amount = cardParameter(card, "blockBonus");
    bonus += amount;
    notes.push(`Security Guard +${amount}`);
  }
  if (playerControlsEffect(game, playerNumber, "neutral-holy-ground")) {
    const amount = controlledParameter(game, playerNumber, "neutral-holy-ground", "preventDamage");
    preventDamage += amount;
    notes.push(`Holy Ground prevents ${amount}`);
  }
  const consumeNeutralDefense = (effectId, flag, label) => {
    if (player.turnData[flag] || blockNumber !== 1) return;
    const entry = controlledSupportEntries(game, playerNumber).find((candidate) => hasCardEffect(candidate.card, effectId));
    if (!entry) return;
    game.lanes[entry.laneIndex][entry.zone || "support"][playerNumber] = null;
    entry.card.revealed = true;
    player.discard.push(entry.card);
    player.turnData[flag] = true;
    preventDamage += cardParameter(entry.card, "preventDamage");
    notes.push(`${label} prevents ${cardParameter(entry.card, "preventDamage")}`);
  };
  consumeNeutralDefense("neutral-smoke-bomb", "neutralSmokeBombUsed", "Smoke Bomb");
  consumeNeutralDefense("neutral-tower-shield", "neutralTowerShieldUsed", "Tower Shield");
  if (hasCardEffect(card, "rootwatch-initiate") && blockNumber > 1) {
    bonus += 1;
    notes.push("Root Haven +1");
  }
  if (hasCardEffect(card, "living-bark-guard") && context.laneBlock && sheenShelterInLane(game, playerNumber, context.laneIndex)) {
    bonus += 2;
    notes.push("Greenhouse Guardian +2");
  }
  if (hasCardEffect(card, "seedwall-acolyte") && blockNumber === 1) {
    bonus += 1;
    notes.push("Sapling Sanctuary +1");
  }
  if (hasCardEffect(card, "ringroot-bastion") && context.laneBlock) {
    bonus += 2;
    notes.push("Rootbind Refuge +2");
  }
  if (
    hasCardEffect(card, "marble-phalanx")
    && context.laneBlock
  ) {
    const amount = cardParameter(card, "blockBonus");
    bonus += amount;
    notes.push(`Ballistic Shield +${amount}`);
  }
  if (playerControlsEffect(game, playerNumber, "nus-verdant-edict") && blockNumber === 3) {
    const amount = controlledParameter(game, playerNumber, "nus-verdant-edict", "blockBonus");
    bonus += amount;
    notes.push(`Verdant Dome +${amount}`);
  }
  if (playerControlsEffect(game, playerNumber, "emperors-heartwood")) {
    const amount = controlledParameter(game, playerNumber, "emperors-heartwood", "blockBonus");
    bonus += amount;
    notes.push(`Evergreen Arbor +${amount}`);
  }
  if (playerControlsEffect(game, playerNumber, "harmony-ward") && blockNumber >= 2) {
    const amount = controlledParameter(game, playerNumber, "harmony-ward", "blockBonus");
    bonus += amount;
    notes.push(`Harmony Lab +${amount}`);
  }
  if (player.turnData.sheenNextBlockBonus) {
    bonus += player.turnData.sheenNextBlockBonus;
    notes.push(`Sheen next block +${player.turnData.sheenNextBlockBonus}`);
    player.turnData.sheenNextBlockBonus = 0;
  }
  if ((command.accelerationBlockerCardIds || []).includes(card.id)) {
    player.accelerationCounters -= 1;
    bonus += cardParameter(card, "blockBonus");
    notes.push(`${card.name || "Bizi blocker"} spent 1 acceleration +${cardParameter(card, "blockBonus")}`);
  }
  if (context.laneBlock && hasCardEffect(card, "coral-hull-guard")) {
    const amount = cardParameter(card, "blockBonus");
    bonus += amount;
    player.turnData.frumoLaneSwappedThisTurn = true;
    notes.push(`Frozen Barrier +${amount}`);
  }
  if (supportContract.enabled(game)) bonus += consumeAdditionalFrumoBonuses(player, "block", notes);
  if (
    player.turnData.frumoNextActionBonus
    && (!player.turnData.frumoNextActionKind || player.turnData.frumoNextActionKind === "block")
  ) {
    bonus += player.turnData.frumoNextActionBonus;
    notes.push(`Frumo next action +${player.turnData.frumoNextActionBonus}`);
    player.turnData.frumoNextActionBonus = 0;
    player.turnData.frumoNextActionKind = null;
  }
  if (
    hasCardEffect(card, "vault-shield-bearer")
    && context.paymentTotal - context.required >= cardParameter(card, "minimumOverpay")
  ) {
    const amount = cardParameter(card, "preventDamage");
    preventDamage += amount;
    notes.push(`Insurance Policy Plate prevents ${amount}`);
  }
  const rootwall = context.laneBlock && cardHasType(card, "servitor")
    ? sheenShelterInLane(game, playerNumber, context.laneIndex, "beli-canopy-shield")
    : null;
  if (rootwall && !rootwall.supportState?.exhausted) {
    rootwall.supportState ||= {};
    rootwall.supportState.exhausted = true;
    bonus += 2;
    notes.push("Verdant Canopy exhausted +2");
  }
  const underlings = controlledUnderlings(game, playerNumber);
  if (hasCardEffect(card, "zynarth-carapace-keeper") && underlings.length) {
    const amount = cardParameter(card, "blockBonus");
    bonus += amount;
    notes.push(`Carapace Keeper +${amount}`);
  }
  if (hasCardEffect(card, "zynarth-hive-warden") && context.laneBlock) {
    const amount = cardParameter(card, "blockBonus");
    bonus += amount;
    notes.push(`Hive Warden +${amount}`);
  }
  if (card?.zynarthUnderling && !player.turnData.zynarthUnderlingBlockUsed && playerControlsEffect(game, playerNumber, "zynarth-hardened-nursery")) {
    const amount = controlledParameter(game, playerNumber, "zynarth-hardened-nursery", "blockBonus");
    bonus += amount;
    notes.push(`Hardened Nursery +${amount}`);
    player.turnData.zynarthUnderlingBlockUsed = true;
  }
  if (card?.zynarthUnderling && playerControlsEffect(game, playerNumber, "zynarth-broodmind-synapse")) {
    const amount = controlledParameter(game, playerNumber, "zynarth-broodmind-synapse", "blockBonus");
    bonus += amount;
    notes.push(`Broodmind Synapse +${amount}`);
  }
  if (card?.zynarthUnderling && !player.turnData.zynarthAdaptiveCarapaceUsed && playerControlsEffect(game, playerNumber, "zynarth-adaptive-carapace")) {
    const amount = controlledParameter(game, playerNumber, "zynarth-adaptive-carapace", "preventDamage");
    preventDamage += amount;
    notes.push(`Adaptive Carapace prevents ${amount}`);
    player.turnData.zynarthAdaptiveCarapaceUsed = true;
  }
  if (card?.zynarthForm === "guard") { preventDamage += 2; notes.push(`Guard prevents 2`); }
  if (card?.zynarthForm === "soldier") { const amount = Math.min(3, underlings.filter((entry) => entry.zynarthForm === "soldier" && entry.id !== card.id).length); bonus += amount; if (amount) notes.push(`Soldier cluster +${amount}`); }
  if (hasCardEffect(card, "astral-vanguard-emp-grenadier")) { const amount = Math.min(cardParameter(card, "blockBonusCap"), controlledSupportsOfType(game, playerNumber, "operation").length); bonus += amount; if (amount) notes.push(`EMP Grenadier +${amount}`); }

  const omenParity = currentIndelaOmenParity(player);
  const evenOmen = omenParity === "even";
  const oppositeOmenParity = omenParity && !cardMatchesIndelaOmen(player, card);
  if (hasCardEffect(card, "indela-frost-apprentice") && evenOmen && blockNumber === 1) {
    const amount = cardParameter(card, "blockBonus");
    bonus += amount;
    notes.push(`Frost Apprentice +${amount}`);
  }
  if (hasCardEffect(card, "indela-glacier-initiate") && evenOmen && context.attack.source === "hand") {
    const amount = cardParameter(card, "blockBonus");
    bonus += amount;
    notes.push(`Glacier Initiate +${amount}`);
  }
  if (hasCardEffect(card, "indela-blizzard-caller") && evenOmen && context.laneBlock) {
    const amount = cardParameter(card, "blockBonus");
    bonus += amount;
    notes.push(`Blizzard Caller +${amount}`);
  }
  if (hasCardEffect(card, "indela-headmaster")) {
    const amount = Math.min(cardParameter(card, "blockBonusCap"), controlledSupportsOfType(game, playerNumber, "arcana").length);
    bonus += amount;
    if (amount) notes.push(`Headmaster of Kashi +${amount}`);
  }
  if (oppositeOmenParity && playerControlsEffect(game, playerNumber, "indela-arcane-amplification")) {
    const amount = controlledParameter(game, playerNumber, "indela-arcane-amplification", "blockBonus");
    bonus += amount;
    notes.push(`Arcane Amplification +${amount}`);
  }
  if (evenOmen && blockNumber === 1 && playerControlsEffect(game, playerNumber, "indela-elemental-infusion")) {
    const amount = controlledParameter(game, playerNumber, "indela-elemental-infusion", "blockBonus");
    bonus += amount;
    notes.push(`Elemental Infusion +${amount}`);
  }
  if (evenOmen && playerControlsEffect(game, playerNumber, "indela-frost-nova")) {
    const amount = controlledParameter(game, playerNumber, "indela-frost-nova", "blockBonus");
    bonus += amount;
    notes.push(`Frost Nova +${amount}`);
  }
  if (
    evenOmen
    && blockNumber === 1
    && !player.turnData.indelaFrostbiteGaleUsed
    && playerControlsEffect(game, playerNumber, "indela-frostbite-gale")
  ) {
    const amount = controlledParameter(game, playerNumber, "indela-frostbite-gale", "preventDamage");
    preventDamage += amount;
    player.turnData.indelaFrostbiteGaleUsed = true;
    notes.push(`Frostbite Gale prevents ${amount}`);
  }
  if (
    cardMatchesIndelaOmen(player, card)
    && !player.turnData.indelaElementalArrayUsed
    && playerControlsEffect(game, playerNumber, "indela-elemental-array")
  ) {
    const amount = controlledParameter(game, playerNumber, "indela-elemental-array", "blockBonus");
    bonus += amount;
    player.turnData.indelaElementalArrayUsed = true;
    notes.push(`Elemental Array +${amount}`);
  }

  if (context.firstBlocker) {
    const primeSignalBonus = Number(command.primeSignalBonus || 0);
    const primeSignalLimit = primeSignalLimitFor(game, player);
    if (!Number.isInteger(primeSignalBonus) || primeSignalBonus < 0 || primeSignalBonus > primeSignalLimit) {
      return { error: `Interference Matrix may add from 0 through ${primeSignalLimit}.` };
    }
    if (primeSignalBonus > 0) {
      bonus += primeSignalBonus;
      notes.push(`Interference Matrix +${primeSignalBonus}`);
      player.turnData.biziPrimeSignalAvailable = 0;
    }
    if (supportContract.enabled(game)) player.turnData.biziPrimeSignalAvailable = 0;
  }
  return { bonus, notes, preventDamage };
}

function applyAfterConstructedBlock(game, playerNumber, blockEntries, events) {
  const player = game.players[playerNumber];
  const blockNumber = Number(player.turnData.blocksDeclaredThisTurn || 0);
  if (blockNumber === 2 && playerControlsEffect(game, playerNumber, "beli-vinebinder")) {
    player.turnData.sheenNextServitorAttackBonus = 2;
    blockEntries[0].notes.push("Entwined Thicket readied next Servitor attack +2");
  }
  const hallBlock = blockEntries.find((entry) => entry.source === "lane" && cardHasType(entry.card, "servitor"));
  const hall = hallBlock ? sheenShelterInLane(game, playerNumber, hallBlock.laneIndex, "tangs-patient-hand") : null;
  if (hall && !hall.supportState?.exhausted) {
    hall.supportState ||= {};
    hall.supportState.exhausted = true;
    gainLifeFromBlocking(
      game,
      playerNumber,
      2,
      "Meditation Retreat",
      blockEntries[0].notes,
      events
    );
    blockEntries[0].notes.push("Meditation Retreat exhausted");
  }
  if (
    playerControlsEffect(game, playerNumber, "emperors-heartwood")
    && blockNumber >= 3
  ) {
    gainLifeFromBlocking(
      game,
      playerNumber,
      controlledParameter(game, playerNumber, "emperors-heartwood", "healOnBlock"),
      "Evergreen Arbor",
      blockEntries[0].notes,
      events
    );
  }
  if (blockEntries.some((entry) => hasCardEffect(entry.card, "jewel-bank-contract"))) {
    player.turnData.ruminJewelBankAvailable = true;
    const paymentBonus = cardParameter(blockEntries.find(entry => hasCardEffect(entry.card, "jewel-bank-contract")).card, "nextPaymentBonus");
    if (paymentBonus !== 2) player.turnData.ruminJewelBankAmount = paymentBonus;
    else delete player.turnData.ruminJewelBankAmount;
    blockEntries[0].notes.push("Board of Directors' Insignia readied");
  }
}

function readyFrumoSupportBonus(player, amount, kind) {
  const data = player.turnData;
  if (data.frumoNextActionBonus && data.frumoNextActionKind !== kind) {
    data.frumoAdditionalBonuses = [...(data.frumoAdditionalBonuses || []), { amount: data.frumoNextActionBonus, kind: data.frumoNextActionKind }];
    data.frumoNextActionBonus = 0;
  }
  data.frumoNextActionBonus = Number(data.frumoNextActionBonus || 0) + amount;
  data.frumoNextActionKind = kind;
}

function consumeAdditionalFrumoBonuses(player, kind, notes) {
  const data = player.turnData;
  const pending = data.frumoAdditionalBonuses || [];
  const total = pending.filter(entry => !entry.kind || entry.kind === kind).reduce((sum, entry) => sum + entry.amount, 0);
  if (pending.length) data.frumoAdditionalBonuses = pending.filter(entry => entry.kind && entry.kind !== kind);
  if (total) notes.push(`Frumo additional next ${kind} +${total}`);
  return total;
}

function applyConstructedLaneEntry(game, playerNumber, card, laneIndex, command, events) {
  const player = game.players[playerNumber];
  if (command.useDeckhandDiverPeek) {
    if (!hasCardEffect(card, "deckhand-diver")) {
      return { error: "Deep Dive can only inspect the deck when that card enters a lane." };
    }
    const topCard = player.deck[player.deck.length - cardParameter(card, "peekDepth")] || null;
    events.push(event(game, "card.peeked", {
      player: playerNumber,
      viewer: playerNumber,
      source: "Deep Dive",
      zone: "deck",
      card: topCard ? { ...topCard } : null
    }));
    consumeControlledSupport(game, playerNumber, "deckhand-diver", events, "Deep Dive", supportContract.enabled(game) ? card.id : null);
  }
  if (hasCardEffect(card, "ristus-rises")) {
    addTemporaryBonus(card, cardParameter(card, "placementBonus"), "Tidal Surge", game, card.id);
    player.turnData.frumoLaneSwappedThisTurn = true;
    events.push(event(game, "card.buffApplied", {
      player: playerNumber,
      cardId: card.id,
      amount: cardParameter(card, "placementBonus"),
      source: "Tidal Surge"
    }));
  }
  if (hasCardEffect(card, "kelpcloak-trickster")) {
    player.turnData.frumoLaneSwappedThisTurn = player.turnData.frumoLaneSwappedThisTurn || Boolean(cardParameter(card, "countsAsLaneSwap"));
  }
  if (hasCardEffect(card, "abyssal-switchboard")) {
    if (supportContract.enabled(game)) readyFrumoSupportBonus(player, cardParameter(card, "nextActionBonus"), null);
    else player.turnData.frumoNextActionBonus += cardParameter(card, "nextActionBonus");
    consumeControlledSupport(game, playerNumber, "abyssal-switchboard", events, "Coordinated Strike", supportContract.enabled(game) ? card.id : null);
  }
  if (hasCardEffect(card, "focus-prime-signal")) {
    const notes = [];
    gainAcceleration(game, playerNumber, cardParameter(card, "accelerationOnPlacement"), "Interference Matrix", notes, events);
    player.turnData.biziPrimeSignalAvailable = Math.min(cardParameter(card, "bonusCap"), player.accelerationCounters);
  }
  if (hasCardEffect(card, "zynarth-pheromone-route")) discoverFromTop(game, playerNumber, card, "servitor", events);
  if (hasCardEffect(card, "zynarth-carrion-vat")) discoverFromTop(game, playerNumber, card, "biomorph", events);
  if (hasCardEffect(card, "astral-vanguard-forward-supply-cache")) discoverFromTop(game, playerNumber, card, "servitor", events);
  if (hasCardEffect(card, "astral-vanguard-tactical-relay")) discoverFromTop(game, playerNumber, card, "operation", events);
  const crossroadsProfile = remainingCatalogProfile(card?.factionId, suitKey(card?.suit), cardValue(card));
  if (crossroadsProfile?.discoverType) discoverFromTop(game, playerNumber, card, crossroadsProfile.discoverType, events);
  const accessRule = discoveryRule(cardDefinitionId(card));
  if (accessRule) discoverFromTop(game, playerNumber, card, accessRule.targetType, events);
  if (hasCardEffect(card, "catalog-alien-resource")) {
    const amount = cardParameter(card, "onPlayGain");
    if (amount) {
      const notes = [];
      adjustAlienResource(game, playerNumber, card.factionId, amount, notes, card.name);
      const resource = ALIEN_RESOURCE_CONFIG[card.factionId];
      events.push(event(game, card.factionId === "voltari" ? "charge.gained" : card.factionId === "xendra" ? "insanity.gained" : "continuity.gained", {
        player: playerNumber,
        amount,
        source: card.name,
        total: resource ? player[resource.key] : 0,
        notes
      }));
    }
  }
  if (isSupportCard(card)) mechanicRuntime.trigger(game, playerNumber, card, "placed", {}, mechanicApi(game, events));
  events.push(event(game, "laneEntry.resolved", {
    player: playerNumber,
    laneIndex,
    source: cardDefinitionId(card)
  }));
  return { accepted: true };
}

function resolveFactionTarget(game, player, command) {
  const laneIndex = Number(command.laneIndex ?? command.targets?.laneIndex);
  const targetType = command.targetType || command.targets?.targetType || "laneCard";
  if (targetType === "laneCard") {
    if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex > 2) return null;
    return game.lanes[laneIndex].facedown[player.id] || null;
  }
  if (targetType === "laneAttack") {
    const attack = game.lanes[laneIndex]?.attack;
    return attack?.player === player.id ? attack : null;
  }
  if (targetType === "handAttack") {
    const attackId = command.attackId || command.targets?.attackId;
    return game.handAttacks.find((attack) => attack.id === attackId && attack.player === player.id) || null;
  }
  return null;
}

function heraPaymentBonus(player, command, paymentIds) {
  if (!command.useHeraBonus) return { bonus: 0, card: null };
  if (factionId(player) !== "bizi") {
    return { error: "Hera payment can only be used by Bizi." };
  }
  if (player.turnData.heraUsed) {
    return { error: "Hera payment has already been used this turn." };
  }
  if (!player.turnData.suitsPlayedThisTurn.length) {
    return { error: "Hera needs a suit you have already played this turn." };
  }
  const matchingCard = paymentIds
    .map((id) => findHandCard(player, id))
    .find((card) => player.turnData.suitsPlayedThisTurn.some((suit) => suitsMatch(suit, card?.suit)));
  if (!matchingCard) {
    return { error: "Hera requires a payment card matching a suit you played this turn." };
  }
  return { bonus: 2, card: matchingCard };
}

function clearTemporaryBonuses(game) {
  const clearCard = (card) => {
    if (card && Object.prototype.hasOwnProperty.call(card, "temporaryValueBonus")) {
      delete card.temporaryValueBonus;
      delete card.temporaryValueBonusNotes;
      delete card.temporaryEffects;
    }
    if (card) delete card.jaliKatanaPrepared;
  };
  for (const playerNumber of [1, 2]) {
    const player = game.players[playerNumber];
    player.hand.forEach(clearCard);
    player.deck.forEach(clearCard);
    player.discard.forEach(clearCard);
  }
  game.lanes.forEach((lane) => {
    clearCard(lane.facedown[1]);
    clearCard(lane.facedown[2]);
    clearCard(lane.support?.[1]);
    clearCard(lane.support?.[2]);
  });
}

function rejectionCode(reason) {
  if (/stale/i.test(reason)) return "STALE_REVISION";
  if (/payment/i.test(reason) || /^Need \d+/i.test(reason)) return "INVALID_PAYMENT";
  if (/priority/i.test(reason)) return "INVALID_PRIORITY";
  if (/lane/i.test(reason)) return "INVALID_LANE";
  if (/block/i.test(reason)) return "INVALID_BLOCK";
  if (/attack/i.test(reason)) return "INVALID_ATTACK";
  if (/game is already over/i.test(reason)) return "MATCH_COMPLETE";
  if (/unknown player/i.test(reason)) return "UNKNOWN_PLAYER";
  if (/unsupported/i.test(reason)) return "UNSUPPORTED_COMMAND";
  return "INVALID_COMMAND";
}

function reject(current, command, reason, commandId = null) {
  const resolvedCommandId = commandId || command?.__commandId || command?.commandId || null;
  const rejection = { code: rejectionCode(reason), message: reason };
  return {
    commandId: resolvedCommandId,
    accepted: false,
    state: current,
    legalActions: getLegalActions(current, command?.player),
    rejectionReason: reason,
    rejection,
    revision: Number(current?.revision || 0),
    actionLogEntry: null,
    animationEvents: []
  };
}

function hasPendingAttack(game) {
  return game.handAttacks.length > 0 || game.lanes.some((lane) => lane.attack);
}

function pendingAttack(game) {
  const hand = game.handAttacks[0];
  if (hand) return { attack: hand, laneIndex: null };
  const laneIndex = game.lanes.findIndex((lane) => lane.attack);
  return laneIndex >= 0 ? { attack: game.lanes[laneIndex].attack, laneIndex } : null;
}

function resolveAttack(game, attack, laneIndex, events, trace) {
  const defender = attack.targetPlayer;
  const blockValue = (attack.block || []).reduce((sum, block) => sum + block.effectiveValue, 0);
  const prevented = (attack.block || []).reduce((sum, block) => sum + Number(block.preventDamage || 0), 0) + Number(attack.mechanicPrevention || 0);
  const damage = Math.max(0, attack.effectiveValue - blockValue - prevented);
  const before = game.players[defender].life;
  game.players[defender].life -= damage;
  game.players[defender].turnData.damageTakenThisTurn += damage;
  if (damage === 0 && (attack.block || []).length) {
    for (const block of attack.block) {
      if (hasCardEffect(block.card, "quiet-grove-sentinel")) {
        gainLifeFromBlocking(game, defender, 2, "Keeper of the Quiet Grove", block.notes, events);
      }
      if (hasCardEffect(block.card, "raincall-mender")) {
        gainLifeFromBlocking(game, defender, cardParameter(block.card, "healOnCleanBlock"), "Rainfall Refuge", block.notes, events);
      }
      if (hasCardEffect(block.card, "astral-vanguard-combat-medic")) {
        gainLifeFromBlocking(game, defender, cardParameter(block.card, "healOnCleanBlock"), "Combat Medic", block.notes, events);
      }
    }
    if (playerControlsEffect(game, defender, "neutral-hospital") && !game.players[defender].turnData.neutralHospitalUsed) {
      game.players[defender].turnData.neutralHospitalUsed = true;
      gainLifeFromBlocking(game, defender, controlledParameter(game, defender, "neutral-hospital", "healOnCleanBlock"), "Hospital", attack.block[0].notes, events);
    }
    if (playerControlsEffect(game, defender, "neutral-library") && !game.players[defender].turnData.neutralLibraryUsed) {
      game.players[defender].turnData.neutralLibraryUsed = true;
        game.players[defender].turnData.neutralEndTurnDraws = Number(
          game.players[defender].turnData.neutralEndTurnDraws || 0
        ) + controlledParameter(game, defender, "neutral-library", "endTurnDraw");
      attack.block[0].notes.push("Library end-turn draw");
    }
    if (playerControlsEffect(game, defender, "astral-vanguard-field-triage") && !game.players[defender].turnData.astralCleanBlockUsed) {
      game.players[defender].turnData.astralCleanBlockUsed = true;
      gainLifeFromBlocking(game, defender, controlledParameter(game, defender, "astral-vanguard-field-triage", "healOnCleanBlock"), "Field Triage", attack.block[0].notes, events);
    }
    if (playerControlsEffect(game, defender, "beli-awakened")) {
      game.players[defender].turnData.beliAwakenedReady = true;
    }
    if (
      currentIndelaOmenParity(game.players[defender]) === "even"
      && playerControlsEffect(game, defender, "indela-glacial-insight")
      && !game.players[defender].turnData.indelaGlacialInsightUsed
    ) {
      game.players[defender].turnData.indelaGlacialInsightUsed = true;
      game.players[defender].turnData.indelaEndTurnDraws += controlledParameter(game, defender, "indela-glacial-insight", "endTurnDraw");
      attack.block[0].notes.push("Glacial Insight end-turn draw");
    }
  }
  const defeated = damage === 0 && (attack.block || []).length
    ? [{ player: attack.player, card: attack.card }]
    : damage > 0 ? (attack.block || []).map((block) => ({ player: block.player, card: block.card })) : [];
  for (const entry of defeated) {
    if (!entry.card?.zynarthUnderling) continue;
    const owner = game.players[entry.player];
    if (playerControlsEffect(game, entry.player, "zynarth-carrion-vat") && !owner.turnData.zynarthCarrionVatUsed) {
      const amount = controlledParameter(game, entry.player, "zynarth-carrion-vat", "healOnDefeat");
      owner.life += amount;
      owner.turnData.zynarthCarrionVatUsed = true;
      events.push(event(game, "life.gained", { player: entry.player, amount: amount, source: "Carrion Vat" }));
    }
    if (playerControlsEffect(game, entry.player, "zynarth-biomass-reclaimer")) owner.turnData.zynarthSacrificed = owner.turnData.zynarthSacrificed || Boolean(controlledParameter(game, entry.player, "zynarth-biomass-reclaimer", "countsAsSacrifice"));
  }
  if (!attack.card?.token) game.players[attack.player].discard.push(attack.card);
  mekan.combat(game, attack, damage);
  jali.combat(game, attack, damage, events, event);
  game.players[attack.player].discard.push(...(attack.attachedCards || []));
  for (const source of (attack.attachedCards || []).filter(compositionRuntime.isComposed)) trace?.push({ step: "expiration", source: source.name, sourceId: source.id, target: attack.card.id, message: "Combat ended. Its attack modifiers expired; the armament went to discard. Life already gained remains." });
  if (supportContract.enabled(game)) for (const card of attack.attachedCards || []) {
    if (!card.supportState) continue;
    card.supportState.charges = 0;
    events.push(event(game, "support.discarded", { player: attack.player, cardId: card.id, laneIndex: card.supportState.laneIndex, card: publicLogCard(card), reason: "combat-ended" }));
  }
  (attack.block || []).forEach((block) => {
    if (!block.card?.token) game.players[block.player].discard.push(block.card);
  });
  events.push(event(game, "damage.calculated", {
    player: defender,
    attacker: attack.player,
    targetPlayer: defender,
    attackId: attack.id,
    cardId: attack.card?.id || null,
    source: attack.source || (laneIndex == null ? "hand" : "lane"),
    laneIndex,
    attackValue: attack.effectiveValue,
    blockValue,
    prevented,
    damage,
    calculation: { attack: valueReceipt(attack), blocks: (attack.block || []).map(valueReceipt) }
  }));
  if (damage > 0) {
    events.push(event(game, "damage.dealt", {
      player: defender,
      attacker: attack.player,
      attackId: attack.id,
      laneIndex,
      amount: damage,
      from: before,
      to: game.players[defender].life
    }));
  } else {
    events.push(event(game, "attack.fullyBlocked", {
      player: defender,
      attacker: attack.player,
      attackId: attack.id,
      laneIndex
    }));
  }
  mechanicRuntime.trigger(game, attack.player, attack.card, "combatEnd", { attack, payment: attack.payment }, mechanicApi(game, events));
  for (const block of attack.block || []) mechanicRuntime.trigger(game, block.player, block.card, "combatEnd", { attack, block, payment: block.payment }, mechanicApi(game, events));
  if (laneIndex == null) game.handAttacks = game.handAttacks.filter((entry) => entry.id !== attack.id);
  else {
    game.lanes[laneIndex].attack = null;
    game.lanes[laneIndex].block = [];
  }
  game.phase = "priority";
  game.priority = defender;
  game.mostRecentAttackDefender = null;
  game.priorityPassed = { 1: false, 2: false };
  game.message = `${damage} damage resolved. Player ${defender} has priority.`;
  events.push(
    event(game, "combat.resolutionCompleted", {
      player: defender,
      attacker: attack.player,
      attackId: attack.id,
      laneIndex,
      damage
    }),
    event(game, "priority.granted", { player: defender })
  );
}

function checkVictory(game, events) {
  const p1 = game.players[1].life;
  const p2 = game.players[2].life;
  events.push(event(game, "lifeCheck.started"));
  if (p1 > 0 && p2 > 0) {
    events.push(event(game, "lifeCheck.completed"));
    return false;
  }
  game.phase = "gameOver";
  game.winner = p1 === p2 ? null : p1 > p2 ? 1 : 2;
  game.message = game.winner == null ? "The match ends in a draw." : `Player ${game.winner} wins!`;
  events.push(event(game, "match.ended", { winner: game.winner }));
  return true;
}

function hasRemainingCombatCard(game, playerNumber) {
  const player = game.players[playerNumber];
  if (!player) return false;
  return [
    ...(player.hand || []),
    ...(player.deck || []),
    ...game.lanes.map((lane) => lane.facedown?.[playerNumber]).filter(Boolean)
  ].some(isCombatCard);
}

function checkUnplayableDraw(game, events) {
  if (
    game.campaign
    || game.phase !== "priority"
    || pendingAttack(game)
    || game.players[1].life <= 0
    || game.players[2].life <= 0
    || hasRemainingCombatCard(game, 1)
    || hasRemainingCombatCard(game, 2)
    || getFactionAbilityActions(game, 1).length
    || getFactionAbilityActions(game, 2).length
  ) return false;

  game.phase = "gameOver";
  game.priority = null;
  game.winner = null;
  game.message = "The match ends in a draw because neither player can make another play.";
  events.push(event(game, "match.ended", { winner: null, reason: "no_legal_play" }));
  return true;
}

function currentPlacementPlayer(game) {
  return game.endPlacementStep === 0
    ? game.endPlacementFirstPlayer
    : otherPlayer(game.endPlacementFirstPlayer);
}

function startEndPlacement(game, events) {
  game.phase = "end";
  game.endPlacementFirstPlayer = game.startingPriorityThisTurn;
  game.endPlacementLaneIndex = 0;
  game.endPlacementStep = 0;
  game.endPlaced = { 1: [false, false, false], 2: [false, false, false] };
  const actor = currentPlacementPlayer(game);
  game.message = `End placement: Player ${actor} may place in or skip Lane 1.`;
  events.push(event(game, "endPlacement.started", { player: actor, laneIndex: 0 }));
}

function startNextTurn(game, events, resumed = false) {
  if (!resumed) mechanicRuntime.boardTrigger(game, "turnEnd", mechanicApi(game, events));
  if (game.mechanicQueue?.length) { game.mechanicContinuation = { kind: "nextTurn" }; return; }
  clearTemporaryBonuses(game);
  drawToHandSize(game, 1, events);
  drawToHandSize(game, 2, events);
  for (const playerNumber of [1, 2]) {
    const turnData = game.players[playerNumber].turnData;
    drawExtraCards(
      game,
      playerNumber,
      Number(turnData.sheenEndTurnDraws || 0),
      "Meditation Retreat",
      events
    );
    drawExtraCards(
      game,
      playerNumber,
      Number(turnData.biziEndTurnDraws || 0),
      "Energy Transporter",
      events
    );
    drawExtraCards(
      game,
      playerNumber,
      Number(turnData.indelaEndTurnDraws || 0),
      "Glacial Insight",
      events
    );
    drawExtraCards(
      game,
      playerNumber,
      Number(turnData.neutralEndTurnDraws || 0),
      "Reath cards",
      events
    );
    drawExtraCards(
      game,
      playerNumber,
      Number(turnData.alienEndTurnDraws || 0),
      "Charge and Insanity",
      events
    );
  }
  const next = otherPlayer(game.startingPriorityThisTurn);
  game.turn += 1;
  game.phase = "priority";
  game.priority = next;
  game.startingPriorityThisTurn = next;
  game.lastActivePlayer = next;
  game.priorityPassed = { 1: false, 2: false };
  game.endPlacementLaneIndex = 0;
  game.endPlacementStep = 0;
  game.players[1].turnData = createTurnData();
  game.players[2].turnData = createTurnData();
  readyRuminArmaments(game, next, events);
  tendSheenShelters(game, next, events);
  mechanicRuntime.boardTrigger(game, "turnStart", mechanicApi(game, events));
  indela.revealOmens(game, next, events, event);
  zynarth.startTurn(game, next, events, event);
  let campaignMessage = "";
  if (game.campaign) {
    game.campaign.bossAttacksThisTurn = 0;
    game.campaign.bossActionsThisTurn = 0;
    const bossHealing = Number(game.campaign.bossAbility?.healAtTurnStart || 0);
    if (bossHealing > 0 && game.players[2]) {
      game.players[2].life += bossHealing;
      campaignMessage = `${game.campaign.bossAbility.name} restored ${bossHealing} life. `;
      events.push(event(game, "campaign.bossHealed", {
        player: 2,
        amount: bossHealing,
        abilityId: game.campaign.bossAbility.id
      }));
    }
  }
  game.message = `${campaignMessage}Turn ${game.turn}: Player ${next} has starting priority.`;
  events.push(event(game, "startingPriority.rotated", { player: next }), event(game, "turn.started", { player: next }));
}

function getCampaignBossActionLimit(game) {
  const campaign = game?.campaign;
  if (!campaign) return 0;
  return Math.max(0, Number(campaign.actionsPerTurn ?? campaign.attacksPerTurn ?? 0));
}

function getCampaignBossActionsThisTurn(game) {
  const campaign = game?.campaign;
  if (!campaign) return 0;
  return Math.max(0, Number(campaign.bossActionsThisTurn ?? campaign.bossAttacksThisTurn ?? 0));
}

function campaignBossHasAction(game, player) {
  if (!game?.campaign || Number(player) !== 2) return true;
  return getCampaignBossActionsThisTurn(game) < getCampaignBossActionLimit(game);
}

function spendCampaignBossAction(game, player, kind = "action") {
  if (!game?.campaign || Number(player) !== 2) return;
  const campaign = game.campaign;
  campaign.bossActionsThisTurn = getCampaignBossActionsThisTurn(game) + 1;
  if (kind === "attack") {
    campaign.bossAttacksThisTurn = Number(campaign.bossAttacksThisTurn || 0) + 1;
  }
}

function advancePlacement(game, events) {
  if (game.endPlacementStep === 0) game.endPlacementStep = 1;
  else {
    game.endPlacementStep = 0;
    game.endPlacementLaneIndex += 1;
  }
  if (game.endPlacementLaneIndex > 2) {
    startNextTurn(game, events);
    return;
  }
  const actor = currentPlacementPlayer(game);
  game.message = `End placement: Player ${actor} may place in or skip Lane ${game.endPlacementLaneIndex + 1}.`;
  events.push(event(game, "lanePlacement.requested", { player: actor, laneIndex: game.endPlacementLaneIndex }));
}

function normalizeCommand(command) {
  if (!command) return command;
  if (command.type === "attack.declare") {
    return command.source === "lane"
      ? { ...command, type: "declareLaneAttack" }
      : { ...command, type: "declareHandAttack", attackerCardId: command.cardId };
  }
  if (command.type === "block.declare") {
    return command.source === "lane"
      ? { ...command, type: "declareLaneBlock" }
      : { ...command, type: "declareHandBlock", blockerCardIds: command.blockCardIds };
  }
  if (command.type === "block.decline") return { ...command, type: "declineBlock" };
  if (command.type === "priority.pass") return { ...command, type: "passPriority" };
  if (command.type === "lane.place") return { ...command, type: "placeFacedown" };
  if (command.type === "lane.skip") return { ...command, type: "skipPlacement" };
  return command;
}

function primeSignalLimitFor(game, player) {
  const available = Number(player.turnData.biziPrimeSignalAvailable || 0);
  return Math.min(available, supportContract.enabled(game) ? Number(player.accelerationCounters || 0) : available);
}

function supportPlayError(game, player, card, laneIndex, command) {
  if (!supportContract.enabled(game)) return "Paid support requires rules v12.";
  if (game.gameMode !== "factions") return "Support play requires a faction duel.";
  if (game.phase !== "priority" || game.priority !== player) return "Support play requires your priority window.";
  // No currently deployed printed definition grants a responsive play window.
  // Revealing an already placed Ambush is a trigger, not permission to play it.
  if (hasPendingAttack(game)) return "This support has no printed timing permission during pending combat.";
  if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex >= 3) return "Choose a Support Zone in one of your three lanes.";
  if (!card) return "Select a support card from the acting player's hand.";
  if (!isSupportCard(card) || !supportContract.definition(card)) return "Unsupported support card category or effect definition.";
  const occupyingSupport = game.lanes[laneIndex].support?.[player];
  const legalReplacement = isPrintedRuminArmament(card) && isPrintedRuminArmament(occupyingSupport)
    || isPrintedSheenShelter(card) && isPrintedSheenShelter(occupyingSupport);
  if (occupyingSupport && !legalReplacement) {
    return "That Support Zone is occupied; only an Armament may replace an Armament or a Sheen Shelter may replace a Sheen Shelter.";
  }
  if (!campaignBossHasAction(game, player)) return "The campaign boss has used all actions this turn.";
  if (command.useDeckhandDiverPeek && !hasCardEffect(card, "deckhand-diver")) return "Only Deep Dive offers this on-play choice.";
  if (command.useDeckhandDiverPeek != null && typeof command.useDeckhandDiverPeek !== "boolean") return "The private inspection choice must be true or false.";
  if (command.useMeerusFreeAttack || command.useBeliAwakenedBonus || command.useSandstormProcessor || command.useVoltaricUltimatum || command.sunforgeAccelerationToSpend || command.lastGambleChoice || command.armWeaponCardIds?.length || command.accelerationBlockerCardIds?.length) return "Unsupported combat choice for a support play.";
  const prime = Number(command.primeSignalBonus || 0);
  const limit = primeSignalLimitFor(game, game.players[player]);
  if (!Number.isInteger(prime) || prime < 0 || prime > limit) return `Interference Matrix may add from 0 through ${limit}.`;
  return null;
}

function enterSupport(game, player, card, laneIndex, command, events, permission = "paid-support") {
  const definition = supportContract.definition(card);
  game.lanes[laneIndex].support ||= { 1: null, 2: null };
  const replaced = game.lanes[laneIndex].support[player];
  if (replaced) {
    if (replaced.supportState) replaced.supportState.charges = 0;
    game.players[player].discard.push(replaced);
    events.push(event(game, "support.discarded", {
      player, laneIndex, cardId: replaced.id, card: publicLogCard(replaced),
      reason: isPrintedSheenShelter(replaced) ? "shelter-replaced" : "armament-replaced"
    }));
  }
  card.supportState = { version: supportContract.VERSION, laneIndex, enteredTurn: game.turn, enteredRevision: game.revision + 1,
    duration: definition.duration, charges: definition.charges, discardCondition: definition.discardCondition, permission,
    ...(isPrintedRuminArmament(card) ? { exhausted: false } : {}),
    ...(isPrintedSheenShelter(card) ? { exhausted: false, wiltCounters: 3 } : {}) };
  game.lanes[laneIndex].support[player] = card;
  // Entry must precede its consequences even when one command also removes it.
  events.push(event(game, "card.supportPlaced", { player, cardId: card.id, laneIndex, permission,
    concealed: definition.concealed, card: publicLogCard(card) }));
  return applyConstructedLaneEntry(game, player, card, laneIndex, command, events);
}

function supportActions(game, player) {
  if (!supportContract.enabled(game) || game.gameMode !== "factions" || game.phase !== "priority" || game.priority !== player || hasPendingAttack(game)) return [];
  return game.players[player].hand.flatMap(card => !supportContract.definition(card) ? [] : game.lanes.flatMap((lane, laneIndex) => (
    lane.support?.[player]
      && !(isPrintedRuminArmament(card) && isPrintedRuminArmament(lane.support[player]))
      && !(isPrintedSheenShelter(card) && isPrintedSheenShelter(lane.support[player]))
  ) ? [] : [{
    type: "playSupport", cardId: card.id, laneIndex, requiredPayment: Math.max(0, cardValue(card) + indela.paymentAdjustment(game, player).amount),
    support: supportContract.definition(card), label: `Play ${card.name} in Support Zone ${laneIndex + 1}`,
    optionalEffects: [
      ...(hasCardEffect(card, "deckhand-diver") ? [{ id: "deckhand-diver-peek", kind: "toggle", private: true, label: "Deep Dive · reveal, inspect your top deck card, then discard" }] : []),
      ...(game.players[player].turnData.biziPrimeSignalAvailable > 0 ? [{ id: "focus-prime-signal", kind: "amount", minimum: 0, maximum: primeSignalLimitFor(game, game.players[player]), valuePerUnit: 1, label: "Interference Matrix · choose the next-card bonus" }] : [])
    ]
  }]));
}

function supportCommandFingerprint(envelope) {
  const sorted = value => Array.isArray(value) ? value.map(sorted) : value && typeof value === "object"
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;
  return JSON.stringify(sorted([envelope.actorPlayerId, envelope.baseRevision, envelope.command]));
}

function applyCommandInternal(current, rawCommand, trace) {
  const envelope = rawCommand?.command && typeof rawCommand.command === "object"
    ? rawCommand
    : null;
  const commandId = envelope?.commandId || rawCommand?.commandId || null;
  const command = normalizeCommand(envelope
    ? {
        ...envelope.command,
        player: envelope.command.player ?? envelope.actorPlayerId,
        __system: envelope.system === true,
        __commandId: commandId
      }
    : rawCommand);
  if (!current || !command) return reject(current, command, "A match and command are required.");
  if (current.contentBinding?.compositionVersion && current.contentBinding.compositionVersion !== compositionContract.VERSION) return reject(current, command, "Unsupported composition interpreter binding.");
  if (command.type === "playSupport") {
    if (!envelope || typeof commandId !== "string" || !commandId.trim() || !Number.isSafeInteger(envelope.baseRevision)) {
      return reject(current, command, "Support commands require a stable command ID and expected revision.", commandId);
    }
    if (Number(command.player) !== Number(envelope.actorPlayerId)) return reject(current, command, "Command player does not match its authenticated actor.", commandId);
    const prior = current.supportCommandReceipts?.[commandId];
    const fingerprint = supportCommandFingerprint(envelope);
    if (prior) {
      if (prior !== fingerprint) return reject(current, command, "Command ID already used for a different support play.", commandId);
      return { accepted: true, duplicate: true, commandId, state: current, revision: current.revision,
        legalActions: getLegalActions(current, current.priority), animationEvents: [], rejection: null, rejectionReason: "" };
    }
  }
  if (
    envelope
    && Number.isFinite(Number(envelope.baseRevision))
    && Number(envelope.baseRevision) !== Number(current.revision || 0)
  ) {
    return reject(
      current,
      command,
      `Stale command revision ${envelope.baseRevision}; current revision is ${current.revision || 0}.`,
      commandId
    );
  }
  if (current.contentBinding?.mechanicVersion && !mechanicContract.supportedVersions.includes(current.contentBinding.mechanicVersion)) return reject(current, command, "Unsupported authored mechanic interpreter binding.");
  if (current.contentBinding?.mechanicProgramVersion && ![require("./mechanicProgram").VERSION, require("./mechanicProgram").VERSION2].includes(current.contentBinding.mechanicProgramVersion)) return reject(current, command, "Unsupported mechanic program binding.");
  if (current.phase === "gameOver") return reject(current, command, "The match is already over.");
  const game = clone(current);
  const player = Number(command.player);
  const actor = game.players[player];
  const events = [];
  let label = "";

  if (!actor) return reject(current, command, "Unknown player.");

  const isDecision = command.type === "useFactionAbility" && String(command.abilityId).startsWith("mechanic:decision:");
  if (game.mechanicQueue?.length && command.type !== "concede" && !isDecision) return reject(current, command, "Resolve the offered mechanic decision before continuing play.");

  if (command.type === "playSupport") {
    const laneIndex = command.laneIndex;
    const card = findHandCard(actor, command.cardId);
    const error = supportPlayError(game, player, card, laneIndex, command);
    if (error) return reject(current, command, error);
    if (!Array.isArray(command.paymentCardIds)) return reject(current, command, "Select payment cards explicitly.");
    const selection = validatePayment(actor, command.paymentCardIds, 0, [card.id]);
    if (selection.error) return reject(current, command, selection.error);
    const hera = heraPaymentBonus(actor, command, selection.cardIds);
    const modifiers = constructedPaymentBonus(game, player, command, { action: "support", card }, selection.cards);
    if (hera.error || modifiers.error) return reject(current, command, hera.error || modifiers.error);
    const required = Math.max(0, cardValue(card) + indela.paymentAdjustment(game, player).amount);
    const payment = validatePayment(actor, selection.cardIds, required, [card.id], hera.bonus + modifiers.bonus);
    if (payment.error) return reject(current, command, payment.error);
    const playBonuses = [calculateFrumoConsecutiveBonus(actor, card), mekan.playBonus(actor, card), gracus.playBonus(actor, card), indela.playBonus(actor, card)];
    removeCardsFromHand(actor, payment.cardIds, actor.discard);
    mekan.paid(actor, payment.cards);
    removeCardsFromHand(actor, [card.id]);
    for (const effect of playBonuses) if (effect.bonus) addTemporaryBonus(card, effect.bonus, effect.notes.join(", "), game);
    if (hera.bonus) actor.turnData.heraUsed = true;
    consumeConstructedPaymentBonus(actor, modifiers.consume);
    addPaymentSuits(actor, payment.cards);
    const concealedPayment = supportContract.definition(card).concealed ? { concealedSupport: true } : {};
    game.paymentLog.push({ type: "support", player, cards: payment.cards, total: payment.total, required, ...concealedPayment });
    events.push(event(game, "payment.discarded", { player, cardIds: payment.cardIds, cards: payment.cards.map(publicLogCard), total: payment.total, required, ...concealedPayment,
      calculation: paymentReceipt(payment, [...modifiers.notes, ...(hera.bonus ? ["Hera payment +2"] : [])]) }));
    // Payment triggers see only supports already in play when payment occurred.
    applyOverpayFactionEffects(actor, payment.total, required, events, game);
    applyConstructedOverpayEffects(game, player, card, payment.total, required, [], events);
    if (command.primeSignalBonus > 0) {
      addTemporaryBonus(card, command.primeSignalBonus, "Interference Matrix", game);
      actor.turnData.biziPrimeSignalAvailable = 0;
    }
    actor.turnData.biziPrimeSignalAvailable = 0; // Declining applies only to this next card.
    enterSupport(game, player, card, laneIndex, command, events);
    recordPlayedCard(actor, card);
    if (card.factionId === "bizi") actor.turnData.biziCardsPlayedThisTurn += 1;
    spendCampaignBossAction(game, player);
    game.priorityPassed = { 1: false, 2: false };
    label = `Player ${player} paid ${payment.total} to play ${supportContract.definition(card).concealed ? "an Ambush" : card.name} in Support Zone ${laneIndex + 1}.`;
    game.message = `${label} Player ${player} retains priority.`;
    events.push(event(game, "priority.retained", { player, passesReset: true }));
    game.supportCommandReceipts = { ...(game.supportCommandReceipts || {}), [commandId]: supportCommandFingerprint(envelope) };
    const ids = Object.keys(game.supportCommandReceipts);
    ids.slice(0, Math.max(0, ids.length - 100)).forEach(id => delete game.supportCommandReceipts[id]);
  } else if (command.type === "declareCampaignBossAttack") {
    if (!command.__system) {
      return reject(current, command, "Campaign boss commands are server-authenticated.");
    }
    if (
      !game.campaign
      || player !== 2
      || game.phase !== "priority"
      || game.priority !== 2
      || hasPendingAttack(game)
    ) {
      return reject(current, command, "The campaign boss cannot attack in the current window.");
    }
    const campaign = game.campaign;
    const attackNumber = Number(campaign.bossAttacksThisTurn || 0) + 1;
    if (!campaignBossHasAction(game, player)) {
      return reject(current, command, "The campaign boss has used all actions this turn.");
    }
    const baseValue = bossAttackBase(campaign, game.turn, attackNumber);
    const ability = campaign.bossAbility || null;
    const bonus = bossAttackBonus(campaign, attackNumber);
    const value = baseValue + bonus;
    const notes = [
      `Boss strike ${attackNumber}/${campaign.attacksPerTurn}`,
      ...(bonus > 0 ? [`${ability.name} +${bonus}`] : [])
    ];
    const suits = ["♠", "♥", "♦", "♣"];
    const suit = suits[
      (Number(game.turn || 1) + attackNumber + Number(campaign.chapterNumber || 1)) % suits.length
    ];
    const rankNames = { 11: "J", 12: "Q", 13: "K", 14: "A" };
    const cardId = `${game.matchId}-campaign-${campaign.chapterId}-${game.turn}-${attackNumber}`;
    const attackCard = {
      id: cardId,
      value,
      suit,
      rank: rankNames[value] || String(value),
      name: `${campaign.opponentName} Strike ${attackNumber}`,
      faction: actor.faction?.name,
      factionId: actor.faction?.id,
      image: actor.faction?.cardImage,
      ...(game.contentBinding ? { presentation: { releaseId: game.contentVersion, assetManifestVersion: game.contentBinding.assetManifestVersion, composed: true, illustration: actor.faction?.cardImage || null } } : {}),
      campaignBossCard: true
    };
    const attack = {
      id: `${game.matchId}-attack-${game.eventSequence + 1}`,
      player: 2,
      targetPlayer: 1,
      card: attackCard,
      source: "campaignBoss",
      sourceLane: null,
      effectiveValue: value,
      logBaseValue: baseValue,
      block: [],
      attachedCards: [],
      notes,
      payment: {
        player: 2,
        cards: [],
        total: 0,
        required: 0,
        campaignBoss: true
      }
    };
    spendCampaignBossAction(game, player, "attack");
    game.handAttacks.push(attack);
    game.priorityPassed = { 1: false, 2: false };
    game.priority = 1;
    game.mostRecentAttackDefender = 1;
    game.message = `${campaign.opponentName} launched scripted attack ${attackNumber}/${campaign.attacksPerTurn}. Player 1 may block or decline.`;
    events.push(
      event(game, "campaign.attackDeclared", {
        player: 2,
        targetPlayer: 1,
        attackId: attack.id,
        cardId,
        attackNumber,
        effectiveValue: value
      }),
      event(game, "attack.declared", {
        player: 2,
        targetPlayer: 1,
        attackId: attack.id,
        source: "campaignBoss",
        sourceLane: null,
        effectiveValue: value,
        cardId,
        card: publicLogCard(attack.card),
        calculation: { attack: valueReceipt(attack) }
      }),
      event(game, "priority.granted", { player: 1 })
    );
    label = `${campaign.opponentName} declared scripted attack ${attackNumber}.`;
  } else if (command.type === "declareHandAttack" || command.type === "declareLaneAttack") {
    if (game.phase !== "priority" || game.priority !== player || hasPendingAttack(game)) {
      return reject(current, command, "That player does not have an open priority window to attack.");
    }
    const laneIndex = command.type === "declareLaneAttack" ? Number(command.laneIndex) : null;
    const attackCard = laneIndex == null
      ? findHandCard(actor, command.attackerCardId || command.cardId)
      : game.lanes[laneIndex]?.facedown?.[player];
    if (!attackCard) return reject(current, command, laneIndex == null ? "Select an attacker from hand." : "That lane has no attacking card.");
    if (!isCombatCard(attackCard)) return reject(current, command, "Only a Servitor or standard playing card can attack.");
    const requirement = attackPaymentRequirement(actor, attackCard, !!command.useMeerusFreeAttack, game);
    if (requirement.error) return reject(current, command, requirement.error);
    const paymentIds = Array.isArray(command.paymentCardIds) ? command.paymentCardIds : [];
    const excludedIds = laneIndex == null ? [attackCard.id] : [];
    const paymentSelection = validatePayment(actor, paymentIds, 0, excludedIds);
    if (paymentSelection.error) return reject(current, command, paymentSelection.error);
    const hera = heraPaymentBonus(actor, command, paymentIds);
    if (hera.error) return reject(current, command, hera.error);
    const constructedPayment = constructedPaymentBonus(game, player, command, {
      action: "attack",
      card: attackCard
    }, paymentSelection.cards);
    if (constructedPayment.error) return reject(current, command, constructedPayment.error);
    const payment = validatePayment(
      actor,
      paymentIds,
      requirement.required,
      excludedIds,
      hera.bonus + constructedPayment.bonus
    );
    if (payment.error) return reject(current, command, payment.error);
    const attackBonus = calculateFactionAttackBonus(actor, attackCard);
    const mekanBonus = mekan.playBonus(actor, attackCard);
    const gracusBonus = gracus.playBonus(actor, attackCard);
    const indelaBonus = indela.playBonus(actor, attackCard);
    attackBonus.bonus += mekanBonus.bonus + gracusBonus.bonus + indelaBonus.bonus;
    attackBonus.notes.push(...mekanBonus.notes, ...gracusBonus.notes, ...indelaBonus.notes);
    const constructedAttack = calculateConstructedAttackBonus(
      game,
      player,
      attackCard,
      laneIndex == null ? "hand" : "lane",
      command,
      payment.cards,
      payment,
      events
    );
    if (constructedAttack.error) return reject(current, command, constructedAttack.error);
    const valueNotes = [...temporaryBonusNotes(attackCard),
      ...attackBonus.notes.filter((note) => !note.startsWith("Temporary +")), ...constructedAttack.notes];
    attackBonus.bonus += constructedAttack.bonus;
    attackBonus.notes.push(...constructedPayment.notes, ...constructedAttack.notes);
    consumeConstructedPaymentBonus(actor, constructedPayment.consume);
    removeCardsFromHand(actor, payment.cardIds, actor.discard);
    mekan.paid(actor, payment.cards);
    if (laneIndex == null) removeCardsFromHand(actor, [attackCard.id]);
    else game.lanes[laneIndex].facedown[player] = null;
    const defender = otherPlayer(player);
    const attack = {
      id: `attack-${game.eventSequence + 1}`,
      player,
      targetPlayer: defender,
      source: laneIndex == null ? "hand" : "lane",
      sourceLane: laneIndex,
      card: attackCard,
      effectiveValue: cardValue(attackCard) + attackBonus.bonus,
      notes: attackBonus.notes,
      valueNotes,
      attachedCards: constructedAttack.attachedCards,
      block: [],
      payment: { player, cards: payment.cards, total: payment.total, required: payment.required }
    };
    if (laneIndex == null) game.handAttacks.push(attack);
    else game.lanes[laneIndex].attack = attack;
    actor.turnData.attacksDeclaredThisTurn += 1;
    if (actor.turnData.attacksDeclaredThisTurn === 2 && factionId(actor) === "rumin") {
      actor.turnData.ruminFreeThirdReady = true;
    }
    if (requirement.freeAttackUsed) actor.turnData.ruminFreeThirdReady = false;
    if (hera.bonus) actor.turnData.heraUsed = true;
    actor.turnData.previousAttackSuit = attackCard.suit;
    recordPlayedCard(actor, attackCard);
    if (attackCard.factionId === "bizi") actor.turnData.biziCardsPlayedThisTurn += 1;
    addPaymentSuits(actor, payment.cards);
    for (const plan of constructedAttack.compositions) compositionRuntime.execute(plan, game, attack, events, event, trace);
    applyOverpayFactionEffects(actor, payment.total, payment.required, events, game);
    applyConstructedOverpayEffects(
      game,
      player,
      attackCard,
      payment.total,
      payment.required,
      attack.notes,
      events
    );
    mechanicRuntime.trigger(game, player, attackCard, "payment", { payment: attack.payment, attack, conditionGame: current }, mechanicApi(game, events));
    mechanicRuntime.trigger(game, player, attackCard, "attack", { payment: attack.payment, attack }, mechanicApi(game, events));
    applyAfterConstructedAttack(game, player, attack, attack.payment, events);
    game.phase = "priority";
    game.priority = defender;
    game.mostRecentAttackDefender = defender;
    game.priorityPassed = { 1: false, 2: false };
    game.paymentLog.push({ type: "attack", player, cards: payment.cards, total: payment.total, required: payment.required });
    game.message = `Player ${player} attacked ${laneIndex == null ? "from hand" : `from Lane ${laneIndex + 1}`}. Player ${defender} may block or decline.`;
    events.push(
      event(game, "payment.discarded", { player, cardIds: payment.cardIds, total: payment.total, required: payment.required,
        cards: payment.cards.map(publicLogCard),
        calculation: paymentReceipt(payment, [...constructedPayment.notes, ...(hera.bonus ? [`Hera payment +${hera.bonus}`] : [])],
          [...(requirement.reductions || []), ...(requirement.freeAttackUsed ? [{ source: "Meerus free third attack", amount: cardValue(attackCard) }] : [])]) }),
      ...(hera.bonus ? [event(game, "payment.modified", {
        player,
        source: "Hera",
        cardId: hera.card.id,
        amount: hera.bonus
      })] : []),
      ...(constructedPayment.bonus ? [event(game, "payment.modified", {
        player,
        source: "constructed",
        amount: constructedPayment.bonus,
        notes: constructedPayment.notes
      })] : []),
      ...(attack.attachedCards.length ? [event(game, "weapons.armed", {
        player,
        attackId: attack.id,
        cardIds: attack.attachedCards.map((card) => card.id)
      })] : []),
      event(game, "attack.declared", {
        player,
        targetPlayer: defender,
        attackId: attack.id,
        cardId: attackCard.id,
        source: attack.source,
        sourceLane: attack.sourceLane,
        laneIndex,
        effectiveValue: attack.effectiveValue,
        notes: attack.notes,
        card: publicLogCard(attackCard),
        calculation: { attack: valueReceipt(attack) }
      })
    );
    label = `Player ${player} declared a ${laneIndex == null ? "hand" : `Lane ${laneIndex + 1}`} attack with ${attackCard.rank}${attackCard.suit}.`;
  } else if (command.type === "declareHandBlock" || command.type === "declareLaneBlock") {
    const pending = pendingAttack(game);
    if (!pending || game.phase !== "priority" || game.priority !== player || pending.attack.targetPlayer !== player) {
      return reject(current, command, "That player is not the active defender.");
    }
    if (pending.attack.block?.length) {
      return reject(current, command, "This attack already has a blocker.");
    }
    const laneBlock = command.type === "declareLaneBlock";
    if (laneBlock !== (pending.laneIndex != null)) {
      return reject(current, command, laneBlock ? "A hand attack cannot be blocked from a lane." : "A lane attack can only be blocked from the same lane.");
    }
    let blockCards;
    if (laneBlock) {
      if (command.blockerCardIds !== undefined && (!Array.isArray(command.blockerCardIds) || command.blockerCardIds.length !== 1)) {
        return reject(current, command, "Choose exactly one lane blocker.");
      }
      if (Number(command.laneIndex) !== pending.laneIndex) return reject(current, command, "The blocker must come from the attacked lane.");
      const laneCard = game.lanes[pending.laneIndex].facedown[player];
      if (!laneCard) return reject(current, command, "There is no face-down blocker in that lane.");
      if (command.blockerCardIds && command.blockerCardIds[0] !== laneCard.id) return reject(current, command, "The blocker must be the card in the attacked lane.");
      blockCards = [laneCard];
    } else {
      const ids = Array.isArray(command.blockerCardIds) ? command.blockerCardIds : [];
      if (ids.length !== 1) return reject(current, command, "Choose exactly one hand blocker.");
      blockCards = ids.map((id) => findHandCard(actor, id));
      if (blockCards.some((card) => !card)) return reject(current, command, "Every blocker must be in the defender’s hand.");
    }
    if (blockCards.some((card) => !isCombatCard(card))) {
      return reject(current, command, "Only a Servitor or standard playing card can block.");
    }
    if (!campaignBossHasAction(game, player)) {
      return reject(current, command, "The campaign boss has used all actions this turn.");
    }
    const blockerIds = blockCards.map((card) => card.id);
    const indelaAdjustment = indela.paymentAdjustment(game, player);
    const required = Math.max(0, blockCards.reduce((sum, card) => sum + cardValue(card), 0) + indelaAdjustment.amount);
    const paymentIds = Array.isArray(command.paymentCardIds) ? command.paymentCardIds : [];
    const paymentSelection = validatePayment(actor, paymentIds, 0, blockerIds);
    if (paymentSelection.error) return reject(current, command, paymentSelection.error);
    const hera = heraPaymentBonus(actor, command, paymentIds);
    if (hera.error) return reject(current, command, hera.error);
    const constructedPayment = constructedPaymentBonus(game, player, command, {
      action: "block",
      card: blockCards[0],
      blockCards
    }, paymentSelection.cards);
    if (constructedPayment.error) return reject(current, command, constructedPayment.error);
    const constructedBlockChoices = validateConstructedBlockChoices(actor, blockCards, command);
    if (constructedBlockChoices.error) return reject(current, command, constructedBlockChoices.error);
    const payment = validatePayment(
      actor,
      paymentIds,
      required,
      blockerIds,
      hera.bonus + constructedPayment.bonus
    );
    if (payment.error) return reject(current, command, payment.error);
    const blockNumber = Number(actor.turnData.blocksDeclaredThisTurn || 0) + 1;
    const sheenBonus = factionId(actor) === "sheen" ? (blockNumber >= 3 ? 2 : 1) : 0;
    removeCardsFromHand(actor, payment.cardIds, actor.discard);
    if (laneBlock) game.lanes[pending.laneIndex].facedown[player] = null;
    else removeCardsFromHand(actor, blockerIds);
    mekan.paid(actor, payment.cards);
    const blockEntries = blockCards.map((card, cardIndex) => {
      const mekanBonus = mekan.playBonus(actor, card, payment.cardIds);
      const consecutive = calculateFrumoConsecutiveBonus(actor, card);
      const gracusBonus = gracus.playBonus(actor, card);
      const indelaBonus = indela.playBonus(actor, card);
      const notes = sheenBonus ? [`Emperor Nu +${sheenBonus}`] : [];
      notes.push(...mekanBonus.notes);
      notes.push(...consecutive.notes);
      notes.push(...gracusBonus.notes, ...indelaBonus.notes);
      const constructedBlock = calculateConstructedBlockBonus(game, player, card, {
        attack: pending.attack,
        laneBlock,
        laneIndex: laneBlock ? pending.laneIndex : null,
        paymentTotal: payment.total,
        required,
        firstBlocker: cardIndex === 0
      }, command, events);
      if (constructedBlock.error) return { error: constructedBlock.error };
      notes.push(...constructedPayment.notes, ...constructedBlock.notes);
      const moonlitBonus = (
        hasCardEffect(card, "poleas-moonlit-map")
        && consecutive.bonus > 0
      ) ? cardParameter(card, "blockBonus") : 0;
      if (moonlitBonus) notes.push(`X Marks the Spot +${moonlitBonus}`);
      const entry = {
        id: `block-${card.id}`,
        player,
        source: laneBlock ? "lane" : "hand",
        laneIndex: laneBlock ? pending.laneIndex : null,
        card,
        effectiveValue: cardValue(card)
          + mekanBonus.bonus
          + gracusBonus.bonus
          + indelaBonus.bonus
          + temporaryBonus(card)
          + sheenBonus
          + consecutive.bonus
          + constructedBlock.bonus
          + moonlitBonus,
        preventDamage: constructedBlock.preventDamage,
        notes,
        valueNotes: [...temporaryBonusNotes(card),
          ...notes.filter((note) => !constructedPayment.notes.includes(note) && !/prevents/i.test(note))],
        payment: { player, cards: payment.cards, total: payment.total, required }
      };
      recordPlayedCard(actor, card);
      if (card.factionId === "bizi") actor.turnData.biziCardsPlayedThisTurn += 1;
      return entry;
    });
    const constructedBlockError = blockEntries.find((entry) => entry.error);
    if (constructedBlockError) return reject(current, command, constructedBlockError.error);
    if (payment.cards.some((card) => hasCardEffect(card, "mossbound-staff"))) {
      const amount = cardParameter(payment.cards.find(card => hasCardEffect(card, "mossbound-staff")), "blockBonus");
      blockEntries[0].effectiveValue += amount;
      blockEntries[0].notes.push(`Negotiation Grounds +${amount}`);
      blockEntries[0].valueNotes.push(`Negotiation Grounds +${amount}`);
    }
    if (
      Number(actor.turnData.blocksDeclaredThisTurn || 0) >= 1
      && payment.cards.some((card) => hasCardEffect(card, "sapling-chorus"))
    ) {
      const amount = cardParameter(payment.cards.find(card => hasCardEffect(card, "sapling-chorus")), "blockBonus");
      blockEntries[0].effectiveValue += amount;
      blockEntries[0].notes.push(`Floral Canopy +${amount}`);
      blockEntries[0].valueNotes.push(`Floral Canopy +${amount}`);
    }
    pending.attack.block.push(...blockEntries);
    if (pending.laneIndex != null) game.lanes[pending.laneIndex].block.push(...blockEntries);
    actor.turnData.blocksDeclaredThisTurn += 1;
    spendCampaignBossAction(game, player, "block");
    if (hera.bonus) actor.turnData.heraUsed = true;
    consumeConstructedPaymentBonus(actor, constructedPayment.consume);
    addPaymentSuits(actor, payment.cards);
    if (factionId(actor) === "sheen" && actor.turnData.blocksDeclaredThisTurn === 2) {
      actor.turnData.sheenLargeAttackReady = true;
      gainLifeFromBlocking(game, player, 2, "Tang", blockEntries[0].notes, events);
    }
    applyOverpayFactionEffects(actor, payment.total, payment.required, events, game);
    applyConstructedOverpayEffects(
      game,
      player,
      blockCards[0],
      payment.total,
      payment.required,
      blockEntries[0].notes,
      events
    );
    for (const block of blockEntries) mechanicRuntime.trigger(game, player, block.card, "block", { attack: pending.attack, block, payment }, mechanicApi(game, events));
    applyAfterConstructedBlock(game, player, blockEntries, events);
    game.paymentLog.push({ type: "block", player, cards: payment.cards, total: payment.total, required });
    events.push(
      event(game, "payment.discarded", { player, cardIds: payment.cardIds, total: payment.total, required,
        cards: payment.cards.map(publicLogCard),
        calculation: paymentReceipt(payment, [...constructedPayment.notes, ...(hera.bonus ? [`Hera payment +${hera.bonus}`] : [])]) }),
      ...(hera.bonus ? [event(game, "payment.modified", {
        player,
        source: "Hera",
        cardId: hera.card.id,
        amount: hera.bonus
      })] : []),
      ...(constructedPayment.bonus ? [event(game, "payment.modified", {
        player,
        source: "constructed",
        amount: constructedPayment.bonus,
        notes: constructedPayment.notes
      })] : []),
      ...(constructedBlockChoices.selectedIds.length ? [event(game, "acceleration.spent", {
        player,
        amount: constructedBlockChoices.selectedIds.length,
        cardIds: constructedBlockChoices.selectedIds,
        source: "constructed-block"
      })] : []),
      event(game, "block.declared", {
        player,
        targetPlayer: pending.attack.player,
        attackId: pending.attack.id,
        cardIds: blockerIds,
        laneIndex: pending.laneIndex,
        cards: blockCards.map(publicLogCard),
        blockValue: blockEntries.reduce((total, entry) => total + entry.effectiveValue, 0),
        calculation: { blocks: blockEntries.map(valueReceipt) }
      })
    );
    label = `Player ${player} blocked with ${blockCards.map((card) => `${card.rank}${card.suit}`).join(", ")}.`;
    if (game.gameMode === "basic" && game.mechanicQueue?.length) {
      game.mechanicContinuation = { kind: "combat", attackId: pending.attack.id, laneIndex: pending.laneIndex };
    } else if (game.gameMode === "basic") {
      resolveAttack(game, pending.attack, pending.laneIndex, events, trace);
    } else {
      game.priorityPassed = { 1: false, 2: false };
      game.priorityPassed[player] = true;
      game.priority = pending.attack.player;
      game.message = `Player ${player} blocked. Player ${pending.attack.player} may pass to resolve combat.`;
      events.push(event(game, "priority.granted", { player: pending.attack.player }));
    }
  } else if (command.type === "declineBlock") {
    const pending = pendingAttack(game);
    if (!pending || game.phase !== "priority" || game.priority !== player || pending.attack.targetPlayer !== player) {
      return reject(current, command, "Only the active defender may decline this block.");
    }
    if (pending.attack.block?.length) return reject(current, command, "This attack already has a blocker; pass combat priority instead.");
    events.push(event(game, "block.declined", { player }));
    label = `Player ${player} declined the block.`;
    if (game.gameMode === "basic") {
      resolveAttack(game, pending.attack, pending.laneIndex, events, trace);
    } else {
      game.priorityPassed[player] = true;
      game.priority = pending.attack.player;
      game.message = `Player ${player} declined the block. Player ${pending.attack.player} may pass to resolve combat.`;
      events.push(event(game, "priority.granted", { player: pending.attack.player }));
    }
  } else if (isDecision) {
    label = mechanicRuntime.resolveDecision(game, player, command, mechanicApi(game, events, player));
  } else if (command.type === "useFactionAbility" && String(command.abilityId).startsWith("mechanic:")) {
    label = mechanicRuntime.activate(game, player, command, pendingAttack(game)?.attack, mechanicApi(game, events, player));
  } else if (command.type === "useFactionAbility" && String(command.abilityId).startsWith("mekan:")) {
    const error = mekan.apply(game, player, command.abilityId, events, event);
    if (error) return reject(current, command, error);
    label = `Player ${player} used a Mekan ability.`;
  } else if (command.type === "useFactionAbility" && String(command.abilityId).startsWith("jali:")) {
    const error = jali.apply(game, player, command.abilityId, events, event);
    if (error) return reject(current, command, error);
    label = `Player ${player} used a Jali ability.`;
  } else if (command.type === "useFactionAbility" && String(command.abilityId).startsWith("gracus:")) {
    const error = gracus.apply(game, player, command.abilityId, events, event);
    if (error) return reject(current, command, error);
    label = `Player ${player} used a Gracus ability.`;
  } else if (command.type === "useFactionAbility" && String(command.abilityId).startsWith("zynarth:")) {
    const error = zynarth.apply(game, player, command.abilityId, events, event);
    if (error) return reject(current, command, error);
    label = `Player ${player} used a Zynarth ability.`;
  } else if (command.type === "useFactionAbility" && String(command.abilityId).startsWith("astral:")) {
    const error = astralVanguard.apply(game, player, command.abilityId, events, event);
    if (error) return reject(current, command, error);
    label = `Player ${player} used an Astral Vanguard ability.`;
  } else if (command.type === "useFactionAbility") {
    if (game.phase !== "priority" || game.priority !== player) {
      return reject(current, command, "Faction abilities require your priority window.");
    }
    const abilityId = String(command.abilityId || "");
    const actorFaction = factionId(actor);
    const laneIndex = Number(command.laneIndex ?? command.targets?.laneIndex);
    const cardId = command.cardId || command.targets?.cardId;

    if (abilityId.startsWith("polea-")) {
      if (actorFaction !== "frumo") return reject(current, command, "Polea belongs to Frumo.");
      const usingSunkenOrder = actor.turnData.poleaUsed;
      if (
        usingSunkenOrder
        && (
          actor.turnData.poleaSunkenOrderUsed
          || !playerControlsEffect(game, player, "poleas-sunken-order")
        )
      ) {
        return reject(current, command, "Polea has already been used this turn.");
      }

      if (abilityId === "polea-place") {
        const card = findHandCard(actor, cardId);
        if (!card) return reject(current, command, "Choose a Frumo hand card to place.");
        if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex > 2) {
          return reject(current, command, "Choose an empty lane.");
        }
        const slot = isSupportCard(card) ? "support" : "facedown";
        if (supportContract.enabled(game) && (game.lanes[laneIndex].facedown[player] || game.lanes[laneIndex].support?.[player])) {
          return reject(current, command, "Polea requires an empty lane, including both zones.");
        }
        if (supportContract.enabled(game) && slot === "support") {
          const error = supportPlayError(game, player, card, laneIndex, command);
          if (error) return reject(current, command, error);
        }
        if (!game.lanes[laneIndex][slot]) game.lanes[laneIndex][slot] = { 1: null, 2: null };
        if (game.lanes[laneIndex][slot][player]) {
          return reject(current, command, `Polea can only place into an empty ${slot === "support" ? "support" : "combat"} slot.`);
        }
        removeCardsFromHand(actor, [card.id]);
        if (supportContract.enabled(game) && slot === "support") {
          enterSupport(game, player, card, laneIndex, command, events, "polea-put-empty-lane");
        } else {
          game.lanes[laneIndex][slot][player] = card;
          const laneEntry = applyConstructedLaneEntry(game, player, card, laneIndex, command, events);
          if (laneEntry.error) return reject(current, command, laneEntry.error);
          events.push(event(game, slot === "support" ? "card.supportPlaced" : "card.placedFacedown", {
            player,
            cardId: card.id,
            laneIndex,
            source: "Polea",
            card: slot === "support" ? publicLogCard(card) : undefined
          }));
        }
        label = `Player ${player} used Polea to place a card in Lane ${laneIndex + 1}.`;
      } else if (abilityId === "polea-swap") {
        const laneA = Number(command.laneA ?? command.targets?.laneA);
        const laneB = Number(command.laneB ?? command.targets?.laneB);
        if (
          !Number.isInteger(laneA)
          || !Number.isInteger(laneB)
          || laneA === laneB
          || laneA < 0
          || laneB < 0
          || laneA > 2
          || laneB > 2
        ) {
          return reject(current, command, "Choose two different lanes.");
        }
        const cardA = game.lanes[laneA].facedown[player];
        const cardB = game.lanes[laneB].facedown[player];
        if (!cardA && !cardB) {
          return reject(current, command, "At least one chosen lane must contain a card you control.");
        }
        [
          game.lanes[laneA].facedown[player],
          game.lanes[laneB].facedown[player]
        ] = [
          game.lanes[laneB].facedown[player],
          game.lanes[laneA].facedown[player]
        ];
        const movedCardCount = Number(!!cardA) + Number(!!cardB);
        actor.turnData.frumoLaneSwappedThisTurn = true;
        if (playerControlsEffect(game, player, "tide-debt-ledger")) {
          actor.turnData.frumoNextPaymentBonus += controlledParameter(game, player, "tide-debt-ledger", "nextPaymentBonus");
          consumeControlledSupport(game, player, "tide-debt-ledger", events, "Pirate's Gambit");
        }
        events.push(event(game, "lanes.swapped", {
          player,
          laneA,
          laneB,
          movedCardCount,
          source: "Polea"
        }));
        label = movedCardCount === 1
          ? `Player ${player} used Polea to move a card between Lanes ${laneA + 1} and ${laneB + 1}.`
          : `Player ${player} used Polea to switch Lanes ${laneA + 1} and ${laneB + 1}.`;
      } else if (abilityId === "polea-peek") {
        const targetPlayer = Number(command.targetPlayerId ?? command.targets?.targetPlayerId ?? otherPlayer(player));
        if (![1, 2].includes(targetPlayer)) {
          return reject(current, command, "Choose a face-down card controlled by either player.");
        }
        const card = game.lanes[laneIndex]?.facedown?.[targetPlayer];
        if (!card) return reject(current, command, "Choose an occupied face-down lane card.");
        if (usingSunkenOrder && targetPlayer !== player) {
          return reject(current, command, "Command the Revolution may only target your own cards.");
        }
        const lastGambleChoice = command.lastGambleChoice || null;
        if (lastGambleChoice && !["attack", "block"].includes(lastGambleChoice)) {
          return reject(current, command, "Rally the Crew must choose attack or block.");
        }
        if (lastGambleChoice && !playerControlsEffect(game, player, "the-last-gamble")) {
          return reject(current, command, "Rally the Crew is not under your control.");
        }
        events.push(event(game, "card.peeked", {
          player,
          viewer: player,
          source: "Polea",
          targetPlayer,
          laneIndex,
          card: { ...card }
        }));
        if (lastGambleChoice) {
          if (supportContract.enabled(game)) readyFrumoSupportBonus(actor, controlledParameter(game, player, "the-last-gamble", "nextActionBonus"), lastGambleChoice);
          else {
            actor.turnData.frumoNextActionBonus = controlledParameter(game, player, "the-last-gamble", "nextActionBonus");
            actor.turnData.frumoNextActionKind = lastGambleChoice;
          }
          events.push(event(game, "choice.committed", {
            player,
            source: "Rally the Crew",
            choice: lastGambleChoice
          }));
          consumeControlledSupport(game, player, "the-last-gamble", events, "Rally the Crew");
        }
        for (const support of supportCards(game, player)) {
          if (hasCardEffect(support, "riptide-smuggler") && !actor.turnData.frumoRiptideSmugglerUsed) {
            if (supportContract.enabled(game)) readyFrumoSupportBonus(actor, cardParameter(support, "nextAttackBonus"), "attack");
            else {
              actor.turnData.frumoNextActionBonus += cardParameter(support, "nextAttackBonus");
              actor.turnData.frumoNextActionKind = "attack";
            }
            actor.turnData.frumoRiptideSmugglerUsed = true;
            events.push(event(game, "card.buffApplied", {
              player,
              cardId: support.id,
              amount: cardParameter(support, "nextAttackBonus"),
              source: "Hauntling Lure"
            }));
            consumeControlledSupport(game, player, "riptide-smuggler", events, "Hauntling Lure");
            break;
          }
        }
        label = `Player ${player} used Polea to inspect a face-down card.`;
      } else if (abilityId === "polea-buff") {
        const target = resolveFactionTarget(game, actor, command);
        if (!target) return reject(current, command, "Choose a card you control for Polea.");
        if (target.card && Number.isFinite(Number(target.effectiveValue))) {
          addTemporaryBonus(target.card, 1, "Polea", game);
          target.effectiveValue += 1;
          target.notes = [...(target.notes || []), "Polea +1"];
          target.valueNotes = [...(target.valueNotes || target.notes?.slice(0, -1) || []), "Polea +1"];
        } else {
          addTemporaryBonus(target, 1, "Polea", game);
        }
        events.push(event(game, "card.buffApplied", { player, amount: 1, source: "Polea" }));
        label = `Player ${player} used Polea to give a card +1 this turn.`;
      } else {
        return reject(current, command, "Unknown Polea mode.");
      }
      actor.turnData.poleaUsed = true;
      if (usingSunkenOrder) {
        actor.turnData.poleaSunkenOrderUsed = true;
        if (controlledParameter(game, player, "poleas-sunken-order", "discardAfterUse")) consumeControlledSupport(game, player, "poleas-sunken-order", events, "Command the Revolution");
      }
    } else if (abilityId === "lafayette-swap") {
      if (actorFaction !== "frumo") return reject(current, command, "Lafayette belongs to Frumo.");
      if (actor.turnData.lafayetteUsed) return reject(current, command, "Lafayette has already been used this turn.");
      const handCard = findHandCard(actor, cardId);
      const laneCard = game.lanes[laneIndex]?.facedown?.[player];
      if (!handCard || !laneCard) return reject(current, command, "Choose a hand card and an occupied lane you control.");
      if (!isCombatCard(handCard)) return reject(current, command, "Lafayette can only swap a Servitor or standard playing card into the combat slot.");
      const handIndex = actor.hand.findIndex((card) => card.id === handCard.id);
      actor.hand[handIndex] = laneCard;
      game.lanes[laneIndex].facedown[player] = handCard;
      actor.turnData.lafayetteUsed = true;
      actor.turnData.frumoLaneSwappedThisTurn = true;
      if (playerControlsEffect(game, player, "lafayettes-chart")) {
        actor.turnData.frumoNextPaymentBonus += controlledParameter(game, player, "lafayettes-chart", "nextPaymentBonus");
        consumeControlledSupport(game, player, "lafayettes-chart", events, "Hit & Run");
      }
      if (playerControlsEffect(game, player, "tide-debt-ledger")) {
        actor.turnData.frumoNextPaymentBonus += controlledParameter(game, player, "tide-debt-ledger", "nextPaymentBonus");
        consumeControlledSupport(game, player, "tide-debt-ledger", events, "Pirate's Gambit");
      }
      const laneEntry = applyConstructedLaneEntry(game, player, handCard, laneIndex, command, events);
      if (laneEntry.error) return reject(current, command, laneEntry.error);
      events.push(event(game, "laneCard.swappedWithHand", { player, laneIndex, source: "Lafayette" }));
      label = `Player ${player} used Lafayette to swap a hand and lane card.`;
    } else if (abilityId === "focus-buff") {
      if (actorFaction !== "bizi") return reject(current, command, "Focus belongs to Bizi.");
      if (actor.turnData.focusUsed) return reject(current, command, "Focus has already been used this turn.");
      if (Number(actor.accelerationCounters || 0) < 1) return reject(current, command, "Focus needs an acceleration counter.");
      const target = resolveFactionTarget(game, actor, command);
      if (!target) return reject(current, command, "Choose a card you control for Focus.");
      const focusBonus = playerControlsEffect(game, player, "focus-overclock") ? controlledParameter(game, player, "focus-overclock", "focusBonus") : 1;
      if (target.card && Number.isFinite(Number(target.effectiveValue))) {
        addTemporaryBonus(target.card, focusBonus, focusBonus === 3 ? "Focus / Chrono-Forge Core" : "Focus", game);
        target.effectiveValue += focusBonus;
        target.notes = [...(target.notes || []), `Focus +${focusBonus}`];
        target.valueNotes = [...(target.valueNotes || target.notes?.slice(0, -1) || []), `Focus +${focusBonus}`];
      } else {
        addTemporaryBonus(target, focusBonus, focusBonus === 3 ? "Focus / Chrono-Forge Core" : "Focus", game);
      }
      actor.accelerationCounters -= 1;
      actor.turnData.focusUsed = true;
      events.push(event(game, "acceleration.spent", { player, amount: 1, source: "Focus" }));
      events.push(event(game, "card.buffApplied", { player, amount: focusBonus, source: "Focus" }));
      label = `Player ${player} spent an acceleration counter with Focus.`;
    } else {
      return reject(current, command, "Unsupported faction ability.");
    }

    game.priorityPassed = { 1: false, 2: false };
    game.message = `${label} Player ${player} retains priority.`;
  } else if (command.type === "passPriority") {
    const activeCombat = pendingAttack(game);
    if (game.phase !== "priority" || game.priority !== player) {
      return reject(current, command, "That player cannot pass priority now.");
    }
    if (activeCombat) {
      if (game.gameMode === "basic") {
        return reject(current, command, "The defender must block or decline before priority can pass.");
      }
      if (
        player === activeCombat.attack.player
        && game.priorityPassed[activeCombat.attack.targetPlayer]
      ) {
        events.push(event(game, "priority.passed", { player }));
        label = `Player ${player} passed to combat resolution.`;
        resolveAttack(game, activeCombat.attack, activeCombat.laneIndex, events, trace);
      } else {
        game.priorityPassed[player] = true;
        game.priority = otherPlayer(player);
        game.message = `Player ${player} passed combat priority. Player ${game.priority} may respond.`;
        events.push(
          event(game, "priority.passed", { player }),
          event(game, "priority.granted", { player: game.priority })
        );
        label = `Player ${player} passed combat priority.`;
      }
    } else {
    game.priorityPassed[player] = true;
    events.push(event(game, "priority.passed", { player }));
    label = `Player ${player} passed priority.`;
    if (game.priorityPassed[1] && game.priorityPassed[2]) {
      events.push(event(game, "priorityRound.closed"));
      if (!checkVictory(game, events) && !checkUnplayableDraw(game, events)) startEndPlacement(game, events);
    } else {
      game.priority = otherPlayer(player);
      game.message = `Player ${game.priority} has priority.`;
      events.push(event(game, "priority.granted", { player: game.priority }));
    }
    }
  } else if (command.type === "placeFacedown" || command.type === "skipPlacement") {
    if (game.phase !== "end" || currentPlacementPlayer(game) !== player || Number(command.laneIndex) !== game.endPlacementLaneIndex) {
      return reject(current, command, "It is not that player’s placement opportunity.");
    }
    const laneIndex = game.endPlacementLaneIndex;
    if (command.type === "placeFacedown") {
      const card = findHandCard(actor, command.cardId);
      if (!card) return reject(current, command, "Select a card from the acting player’s hand.");
      if (supportContract.enabled(game) && isSupportCard(card)) return reject(current, command, "Support cards require paid play during open priority, not end-turn commitment placement.");
      const slot = isSupportCard(card) ? "support" : "facedown";
      if (!game.lanes[laneIndex][slot]) game.lanes[laneIndex][slot] = { 1: null, 2: null };
      if (game.lanes[laneIndex][slot][player]) {
        return reject(current, command, slot === "support"
          ? "That lane already has a support card and must be skipped."
          : "That lane already has a combat card and must be skipped.");
      }
      removeCardsFromHand(actor, [card.id]);
      game.lanes[laneIndex][slot][player] = card;
      const laneEntry = applyConstructedLaneEntry(game, player, card, laneIndex, command, events);
      if (laneEntry.error) return reject(current, command, laneEntry.error);
      const placementEvent = slot === "support" ? "card.supportPlaced" : "card.placedFacedown";
      events.push(event(game, placementEvent, { player, cardId: card.id, laneIndex, card: slot === "support" ? publicLogCard(card) : undefined }));
      label = `Player ${player} placed ${slot === "support" ? card.name : "a face-down card"} in Lane ${laneIndex + 1}.`;
    } else {
      events.push(event(game, "lanePlacement.skipped", { player, laneIndex }));
      label = `Player ${player} skipped Lane ${laneIndex + 1}.`;
    }
    game.endPlaced[player][laneIndex] = true;
    advancePlacement(game, events);
  } else if (command.type === "concede") {
    game.phase = "gameOver";
    game.winner = otherPlayer(player);
    game.loser = player;
    game.message = `Player ${player} conceded. Player ${game.winner} wins!`;
    events.push(event(game, "match.ended", { winner: game.winner }));
    label = `Player ${player} conceded.`;
  } else {
    return reject(current, command, "Unsupported simulator command.");
  }

  // Accepted activations reopen the response round. Automatic triggers are part
  // of their originating command; Epicura has its own combat priority transfer.
  if (command.type === "useFactionAbility" && !isDecision && !String(command.abilityId).startsWith("gracus:")) {
    game.priorityPassed = { 1: false, 2: false };
    game.message = `${label} Player ${player} retains priority. The opponent can respond after you pass.`;
    events.push(event(game, "priority.retained", { player, abilityId: command.abilityId.split(":").slice(0, 2).join(":"), passesReset: true }));
  }

  if (game.phase !== "gameOver") {
    mechanicRuntime.drain(game, mechanicApi(game, events));
    if (!game.mechanicQueue?.length && game.mechanicContinuation) {
      const continuation = game.mechanicContinuation; delete game.mechanicContinuation;
      if (continuation.kind === "nextTurn") startNextTurn(game, events, true);
      else if (continuation.kind === "combat") {
        const pending = pendingAttack(game);
        if (!pending || pending.attack.id !== continuation.attackId) throw new Error("Lost mechanic combat continuation.");
        resolveAttack(game, pending.attack, continuation.laneIndex, events, trace);
      }
      mechanicRuntime.drain(game, mechanicApi(game, events));
    }
    if (game.mechanicQueue?.length) game.message = `Player ${game.mechanicQueue[0].player}: resolve ${mechanicRuntime.decisionView(game).label} before play continues.`;
  }

  if (supportContract.enabled(game)) for (const [laneIndex, lane] of current.lanes.entries()) for (const owner of [1, 2]) {
    const prior = lane.support?.[owner];
    if (!prior || game.lanes[laneIndex].support?.[owner]?.id === prior.id) continue;
    const discarded = game.players[owner].discard.find(card => card.id === prior.id);
    const attached = [...game.handAttacks, ...game.lanes.map(entry => entry.attack).filter(Boolean)].flatMap(attack => attack.attachedCards || []).find(card => card.id === prior.id);
    if ((discarded || attached)?.supportState) (discarded || attached).supportState.charges = 0;
    if (discarded && !events.some(entry => entry.type === "support.discarded" && entry.cardId === prior.id)) events.push(event(game, "support.discarded", { player: owner, laneIndex, cardId: prior.id, card: publicLogCard(discarded), reason: "printed-consumption" }));
  }
  effects.recordEffectChanges(current, game, events, event);
  game.revision = Number(current.revision || 0) + 1;
  game.lastCommandId = commandId;
  events.forEach((entry) => {
    entry.revision = game.revision;
  });
  game.effectHistory = [...(game.effectHistory || []), ...events.filter(entry =>
    /^(mechanic\.|effect\.|resource\.|guest\.|ability\.|jali\.|gracus\.|indela\.|acceleration\.|choice\.|priority\.retained|card\.peeked|lanes\.swapped|laneCard\.)/.test(entry.type)
  ).map(entry => clone(entry))].slice(-200);
  const actionLogEntry = appendHistory(game, player, label, events);
  // Only already-public combat/payment receipts enter the reconnectable log.
  game.publicCombatLog = [...(game.publicCombatLog || []), ...events.filter((entry) =>
    ["payment.discarded", "attack.declared", "block.declared", "damage.calculated", ...(supportContract.enabled(game) ? ["card.supportPlaced", "support.discarded"] : [])].includes(entry.type)
  ).map((entry) => clone(entry))].slice(-300);
  game.lastEvents = events.map((entry) => ({ ...entry }));
  return {
    commandId,
    accepted: true,
    state: game,
    revision: game.revision,
    legalActions: getLegalActions(game, game.mechanicQueue?.[0]?.player || game.priority),
    rejectionReason: "",
    rejection: null,
    actionLogEntry,
    animationEvents: events
  };
}

// Private diagnostics never enter state, events, socket projections or archives.
function applyCommand(current, command, options) {
  const trace = options?.diagnostics === true ? [] : null;
  let result;
  try { result = applyCommandInternal(current, command, trace); } catch (error) {
    if (error.code !== "MECHANIC_ACTION_INVALID") throw error;
    result = reject(current, command, error.message);
  }
  if (trace) result.mechanicsTrace = result.accepted ? [...trace, ...(result.animationEvents || []).filter(entry => entry.type === "mechanic.effect").map(entry => ({ ...entry, step: "effect", ability: entry.ability + 1 }))] : [{ step: "rejected", message: result.rejectionReason, costsCommitted: false }];
  return result;
}

// The same payment rules power incomplete-selection previews and commitment.
// Evaluate on a clone because some conditional helpers consume turn flags.
function previewPayment(state, player, command) {
  const game = clone(state), actor = game.players[player];
  if (actor && command.type === "useFactionAbility" && String(command.abilityId).startsWith("mechanic:")) {
    const action = getLegalActions(game, player).find(a => a.abilityId === command.abilityId);
    if (!action) return { total: 0, required: 0, error: "That mechanic action is unavailable." };
    const value = validatePayment(actor, command.paymentCardIds || [], action.requiredPayment, [action.targetCardId, action.sourceCardId].filter(Boolean));
    return { total: value.total || 0, required: action.requiredPayment, error: value.error || null };
  }
  if (actor && command.type === "playSupport") {
    const card = findHandCard(actor, command.cardId);
    if (!card) return null;
    const ids = command.paymentCardIds || [];
    const selection = validatePayment(actor, ids, 0, [card.id]);
    if (selection.error) return { total: 0, required: cardValue(card), error: selection.error };
    const hera = heraPaymentBonus(actor, command, ids);
    const modifiers = constructedPaymentBonus(game, player, command, { action: "support", card }, selection.cards);
    return { total: selection.total + Number(hera.bonus || 0) + Number(modifiers.bonus || 0),
      required: Math.max(0, cardValue(card) + indela.paymentAdjustment(game, player).amount), notes: modifiers.notes,
      error: hera.error || modifiers.error || supportPlayError(game, player, card, command.laneIndex, command) };
  }
  const blocking = command.type?.includes("Block");
  if (!actor || !/declare(Hand|Lane)(Attack|Block)/.test(command.type || "")) return null;
  const cards = blocking
    ? command.type === "declareLaneBlock" ? [game.lanes[command.laneIndex]?.facedown[player]] : (command.blockerCardIds || []).map(id => findHandCard(actor, id))
    : [command.type === "declareLaneAttack" ? game.lanes[command.laneIndex]?.facedown[player] : findHandCard(actor, command.cardId)];
  if (!cards.length || cards.some(card => !card)) return null;
  const ids = command.paymentCardIds || [], paymentCards = ids.map(id => findHandCard(actor, id)).filter(Boolean);
  const hera = heraPaymentBonus(actor, command, ids);
  const constructed = constructedPaymentBonus(game, player, command, { action: blocking ? "block" : "attack", card: cards[0], blockCards: blocking ? cards : undefined }, paymentCards);
  const requirement = blocking
    ? { required: Math.max(0, cards.reduce((n,c)=>n+cardValue(c),0) + indela.paymentAdjustment(game, player).amount) }
    : attackPaymentRequirement(actor, cards[0], !!command.useMeerusFreeAttack, game);
  return { total: paymentCards.reduce((n,c)=>n+cardValue(c),0) + Number(hera.bonus || 0) + Number(constructed.bonus || 0), required: requirement.required,
    notes: [...(constructed.notes || []), ...(hera.bonus ? [`Hera +2 on ${effects.cardName(hera.card)}`] : [])],
    error: hera.error || constructed.error || requirement.error || null };
}

function getFactionAbilityActions(game, playerNumber) {
  if (game?.mechanicQueue?.length) return mechanicRuntime.decisionActions(game, playerNumber);
  const actor = game?.players?.[playerNumber];
  if (!actor || game.gameMode !== "factions" || game.phase !== "priority" || game.priority !== playerNumber) {
    return [];
  }
  const actions = mechanicRuntime.actions(game, playerNumber, pendingAttack(game)?.attack);
  actions.push(...mekan.actions(game, playerNumber));
  actions.push(...jali.actions(game, playerNumber));
  actions.push(...gracus.actions(game, playerNumber));
  actions.push(...zynarth.actions(game, playerNumber));
  actions.push(...astralVanguard.actions(game, playerNumber));
  const ownLaneCount = game.lanes.filter((lane) => lane.facedown[playerNumber]).length;
  const canPoleaPlace = actor.hand.some((card) => game.lanes.some((lane) => (
    supportContract.enabled(game) ? !lane.support?.[playerNumber] && !lane.facedown[playerNumber] && (!isSupportCard(card) || (!hasPendingAttack(game) && supportContract.definition(card)))
      : isSupportCard(card) ? !lane.support?.[playerNumber] : !lane.facedown[playerNumber]
  )));
  const activeCombat = pendingAttack(game);
  const controlsActiveAttack = activeCombat?.attack?.player === playerNumber;

  if (factionId(actor) === "frumo") {
    const poleaAvailable = (
      !actor.turnData.poleaUsed
      || (
        !actor.turnData.poleaSunkenOrderUsed
        && playerControlsEffect(game, playerNumber, "poleas-sunken-order")
      )
    );
    if (poleaAvailable) {
      if (canPoleaPlace) {
        actions.push({
          type: "useFactionAbility",
          abilityId: "polea-place",
          label: "Polea · place a hand card",
          intent: FACTION_ABILITY_INTENTS["polea-place"],
          ...(supportContract.enabled(game) ? { optionalEffects: actor.hand.some(card => hasCardEffect(card, "deckhand-diver"))
            ? [{ id: "deckhand-diver-peek", kind: "toggle", private: true, cardIds: actor.hand.filter(card => hasCardEffect(card, "deckhand-diver")).map(card => card.id), label: "Deep Dive · reveal, inspect your top deck card, then discard" }]
            : [] } : {})
        });
      }
      if (ownLaneCount >= 1) {
        actions.push({
          type: "useFactionAbility",
          abilityId: "polea-swap",
          label: "Polea · move or switch lanes",
          intent: FACTION_ABILITY_INTENTS["polea-swap"]
        });
      }
      if (game.lanes.some((lane) => lane.facedown[1] || lane.facedown[2])) {
        actions.push({
          type: "useFactionAbility",
          abilityId: "polea-peek",
          label: "Polea · inspect a face-down card",
          intent: FACTION_ABILITY_INTENTS["polea-peek"],
          optionalEffects: playerControlsEffect(game, playerNumber, "the-last-gamble")
            ? [{
                id: "last-gamble-choice",
                kind: "choice",
                choices: ["attack", "block"],
                label: "Rally the Crew · empower the next attack or block"
              }]
            : []
        });
      }
      if (ownLaneCount >= 1 || controlsActiveAttack) {
        actions.push({
          type: "useFactionAbility",
          abilityId: "polea-buff",
          label: "Polea · give a card +1",
          intent: FACTION_ABILITY_INTENTS["polea-buff"]
        });
      }
    }
    if (!actor.turnData.lafayetteUsed && actor.hand.length && ownLaneCount >= 1) {
      actions.push({
        type: "useFactionAbility",
        abilityId: "lafayette-swap",
        label: "Lafayette · switch hand and lane",
        intent: FACTION_ABILITY_INTENTS["lafayette-swap"]
      });
    }
  }

  if (
    factionId(actor) === "bizi"
    && Number(actor.accelerationCounters || 0) > 0
    && !actor.turnData.focusUsed
    && (ownLaneCount >= 1 || controlsActiveAttack)
  ) {
    actions.push({
      type: "useFactionAbility",
      abilityId: "focus-buff",
      label: playerControlsEffect(game, playerNumber, "focus-overclock")
        ? `Chrono-Forge Core · spend 1 acceleration for +${controlledParameter(game, playerNumber, "focus-overclock", "focusBonus")}`
        : "Focus · spend 1 acceleration for +1",
      intent: FACTION_ABILITY_INTENTS["focus-buff"]
    });
  }
  return actions;
}

function getConstructedAttackOptions(game, playerNumber, card, source, laneIndex = null) {
  const player = game.players[playerNumber];
  const options = [];
  if (supportContract.enabled(game) && cardHasType(card, "servitor") && Number(player.turnData.attacksDeclaredThisTurn || 0) === 0
    && !player.turnData.neutralAssemblyUsed && playerControlsEffect(game, playerNumber, "neutral-assembly-station")) {
    options.push({ id: "assembly-station", kind: "toggle", amount: controlledParameter(game, playerNumber, "neutral-assembly-station", "paymentBonus"), label: `Assembly Station · enhance one payment card by +${controlledParameter(game, playerNumber, "neutral-assembly-station", "paymentBonus")}` });
  }
  if (
    hasCardEffect(card, "forum-ledger-runner")
    && Number(player.turnData.attacksDeclaredThisTurn || 0) === 0
  ) {
    options.push({
      id: "forum-ledger-payment",
      kind: "payment-card",
      amount: cardParameter(card, "paymentBonus"),
      label: `Stockbroker's Gloves · make one selected payment card +${cardParameter(card, "paymentBonus")}`
    });
  }
  if (player.turnData.ruminJewelBankAvailable && card?.factionId === "rumin") {
    options.push({
      id: "jewel-bank-payment",
      kind: "toggle",
      amount: player.turnData.ruminJewelBankAmount ?? 2,
      requiresPaymentCardCount: 1,
      label: `Board of Directors' Insignia · make the single payment card +${player.turnData.ruminJewelBankAmount ?? 2}`
    });
  }
  if (source === "hand" || cardHasType(card, "servitor")) {
    const weapons = source === "lane"
      ? controlledSupportEntries(game, playerNumber).filter((entry) => (
        entry.laneIndex === laneIndex
        && isPrintedRuminArmament(entry.card)
        && !entry.card.supportState?.exhausted
        && ruminArmamentSupports(entry.card, "attack")
      ))
      : controlledSupportEntries(game, playerNumber).filter((entry) => compositionRuntime.armable(entry.card));
    if (weapons.length) {
      options.push({
        id: "arm-rumin-weapons",
        kind: "card-list",
        maximum: 1,
        cardIds: weapons.map((entry) => entry.card.id),
        cards: weapons.map((entry) => ({
          cardId: entry.card.id,
          laneIndex: entry.laneIndex,
          label: entry.card.name || "Rumin armament"
        })),
        label: source === "lane" ? "Activate lane Armament" : "Arm composed one-shot Armament"
      });
    }
  }
  if (hasCardEffect(card, "sandstorm-processor") && Number(player.accelerationCounters || 0) >= cardParameter(card, "minimumAcceleration")) {
    options.push({
      id: "sandstorm-processor",
      kind: "toggle",
      amount: cardParameter(card, "attackBonus"),
      label: `Searchlight Beacon · attack with +${cardParameter(card, "attackBonus")}`
    });
  }
  if (cardHasType(card, "servitor") && playerControlsEffect(game, playerNumber, "beli-awakened") && player.turnData.beliAwakenedReady) {
    options.push({
      id: "beli-awakened",
      kind: "toggle",
      amount: controlledParameter(game, playerNumber, "beli-awakened", "attackBonus"),
      label: `Vital Grove · attack with +${controlledParameter(game, playerNumber, "beli-awakened", "attackBonus")}`
    });
  }
  if (hasCardEffect(card, "voltaric-ultimatum") && Number(player.accelerationCounters || 0) >= cardParameter(card, "accelerationCost")) {
    options.push({
      id: "voltaric-ultimatum",
      kind: "toggle",
      cost: cardParameter(card, "accelerationCost"),
      amount: cardParameter(card, "attackBonus"),
      label: `Incinerator Turret · spend ${cardParameter(card, "accelerationCost")} acceleration for +${cardParameter(card, "attackBonus")}`
    });
  }
  if (hasCardEffect(card, "constanti-sunforge")) {
    options.push({
      id: "constanti-sunforge",
      kind: "amount",
      minimum: 0,
      maximum: Math.min(cardParameter(card, "maxAccelerationSpend"), Number(player.accelerationCounters || 0)),
      valuePerUnit: cardParameter(card, "bonusPerAcceleration"),
      label: "Armored Battleship · choose 0–3 acceleration"
    });
  }
  if (Number(player.turnData.biziPrimeSignalAvailable || 0) > 0) {
    options.push({
      id: "focus-prime-signal",
      kind: "amount",
      minimum: 0,
      maximum: primeSignalLimitFor(game, player),
      valuePerUnit: 1,
      label: "Interference Matrix · choose the next-card bonus"
    });
  }
  return options;
}

function getConstructedBlockOptions(game, playerNumber, candidateCards) {
  const player = game.players[playerNumber];
  const accelerationCards = candidateCards.filter((card) => (
    hasCardEffect(card, "gearplate-shield")
    || hasCardEffect(card, "heat-sink-matrix")
  ));
  const options = [];
  const pending = pendingAttack(game);
  if (pending?.laneIndex != null && candidateCards.some(card => cardHasType(card, "servitor"))) {
    const armament = game.lanes[pending.laneIndex]?.support?.[playerNumber];
    if (isPrintedRuminArmament(armament) && !armament.supportState?.exhausted && ruminArmamentSupports(armament, "block")) {
      options.push({
        id: "arm-rumin-weapons",
        kind: "card-list",
        maximum: 1,
        cardIds: [armament.id],
        cards: [{ cardId: armament.id, laneIndex: pending.laneIndex, label: armament.name || "Rumin Armament" }],
        label: "Activate lane Armament"
      });
    }
  }
  if (accelerationCards.length && Number(player.accelerationCounters || 0) > 0) {
    options.push({
      id: "acceleration-blockers",
      kind: "card-list",
      maximum: Math.min(accelerationCards.length, Number(player.accelerationCounters || 0)),
      cardIds: accelerationCards.map((card) => card.id),
      label: "Spend 1 acceleration for +2 on each selected blocker"
    });
  }
  if (Number(player.turnData.biziPrimeSignalAvailable || 0) > 0) {
    options.push({
      id: "focus-prime-signal",
      kind: "amount",
      minimum: 0,
      maximum: primeSignalLimitFor(game, player),
      valuePerUnit: 1,
      label: "Interference Matrix · choose the next-card bonus"
    });
  }
  return options;
}

function selectionGroup(key, role, entities, minimum = 1, maximum = 1, ordered = false) {
  return {
    key,
    role,
    entityType: entities[0]?.type || "entity",
    entities,
    entityIds: entities.map((entity) => entity.id),
    minimum,
    maximum,
    ordered
  };
}

function handCardEntity(card, owner) {
  return {
    id: card.id,
    type: "handCard",
    owner: Number(owner),
    cardId: card.id
  };
}

function laneEntity(laneIndex, owner, occupied, cardId = null) {
  return {
    id: `lane:${laneIndex}:player:${owner}`,
    type: occupied ? "laneCard" : "lane",
    owner: Number(owner),
    laneIndex: Number(laneIndex),
    occupied: Boolean(occupied),
    ...(cardId ? { cardId } : {})
  };
}

function attackEntity(attack, laneIndex) {
  return {
    id: attack.id,
    type: laneIndex == null ? "handAttack" : "laneAttack",
    owner: Number(attack.player),
    attackId: attack.id,
    laneIndex: laneIndex == null ? null : Number(laneIndex)
  };
}

function normalizeLegalAction(game, playerNumber, action) {
  const actor = game.players[playerNumber];
  const opponent = otherPlayer(playerNumber);
  const handEntities = actor.hand.map((card) => handCardEntity(card, playerNumber));
  const pending = pendingAttack(game);
  const sources = [];
  const targets = [];
  let payment = null;
  const fixed = {};
  const selected = {};

  if (action.type === "playSupport") {
    sources.push(selectionGroup("cardId", "support", handEntities.filter(entity => entity.cardId === action.cardId)));
    targets.push(selectionGroup("laneIndex", "support", [{ ...laneEntity(action.laneIndex, playerNumber, false), zone: "support" }]));
    payment = { requiredValue: action.requiredPayment, mode: "cardValueTotal", eligibleCardIds: actor.hand.filter(card => card.id !== action.cardId).map(card => card.id),
      excludedCardIds: [action.cardId], excludesSelections: ["cardId"], minimumCards: 0, maximumCards: Math.max(0, actor.hand.length - 1), selectionOrderMatters: false };
    fixed.cardId = action.cardId;
    fixed.laneIndex = action.laneIndex;
    selected.paymentCardIds = "payment";
  } else if (action.type === "declareHandAttack") {
    const source = handEntities.find((entity) => entity.cardId === action.cardId);
    if (source) sources.push(selectionGroup("cardId", "attacker", [source]));
    targets.push(selectionGroup("targetPlayerId", "defender", [{
      id: `player:${opponent}`,
      type: "player",
      playerId: opponent,
      owner: opponent
    }]));
    payment = {
      requiredValue: Number(action.requiredPayment || 0),
      mode: "cardValueTotal",
      eligibleCardIds: actor.hand.filter((card) => card.id !== action.cardId).map((card) => card.id),
      excludedCardIds: [action.cardId],
      excludesSelections: ["cardId"],
      minimumCards: 0,
      maximumCards: Math.max(0, actor.hand.length - 1),
      selectionOrderMatters: false
    };
    fixed.cardId = action.cardId;
    fixed.targetPlayerId = opponent;
    selected.paymentCardIds = "payment";
  } else if (action.type === "declareLaneAttack") {
    const card = game.lanes[action.laneIndex]?.facedown?.[playerNumber];
    sources.push(selectionGroup("laneIndex", "attacker", [
      laneEntity(action.laneIndex, playerNumber, true, card?.id)
    ]));
    targets.push(selectionGroup("targetPlayerId", "defender", [{
      id: `player:${opponent}`,
      type: "player",
      playerId: opponent,
      owner: opponent
    }]));
    payment = {
      requiredValue: Number(action.requiredPayment || 0),
      mode: "cardValueTotal",
      eligibleCardIds: actor.hand.map((cardEntry) => cardEntry.id),
      excludedCardIds: [],
      excludesSelections: [],
      minimumCards: 0,
      maximumCards: actor.hand.length,
      selectionOrderMatters: false
    };
    fixed.laneIndex = Number(action.laneIndex);
    fixed.targetPlayerId = opponent;
    selected.paymentCardIds = "payment";
  } else if (action.type === "declareHandBlock") {
    sources.push(selectionGroup(
      "blockerCardIds",
      "blocker",
      handEntities.filter((entity) => isCombatCard(findHandCard(actor, entity.cardId))),
      1,
      1,
      false
    ));
    if (pending) targets.push(selectionGroup("attackId", "incomingAttack", [attackEntity(pending.attack, null)]));
    payment = {
      requiredValue: null,
      mode: "selectedCardValueTotal",
      eligibleCardIds: actor.hand.map((card) => card.id),
      excludedCardIds: [],
      excludesSelections: ["blockerCardIds"],
      minimumCards: 0,
      maximumCards: actor.hand.length,
      selectionOrderMatters: false
    };
    fixed.attackId = action.attackId;
    selected.blockerCardIds = "blockerCardIds";
    selected.paymentCardIds = "payment";
  } else if (action.type === "declareLaneBlock") {
    const blocker = game.lanes[action.laneIndex]?.facedown?.[playerNumber];
    sources.push(selectionGroup("laneIndex", "blocker", [
      laneEntity(action.laneIndex, playerNumber, true, blocker?.id)
    ]));
    if (pending) targets.push(selectionGroup("attackId", "incomingAttack", [attackEntity(pending.attack, pending.laneIndex)]));
    payment = {
      requiredValue: cardValue(blocker),
      mode: "cardValueTotal",
      eligibleCardIds: actor.hand.map((card) => card.id),
      excludedCardIds: [],
      excludesSelections: [],
      minimumCards: 0,
      maximumCards: actor.hand.length,
      selectionOrderMatters: false
    };
    fixed.laneIndex = Number(action.laneIndex);
    selected.paymentCardIds = "payment";
  } else if (action.type === "declineBlock") {
    if (pending) targets.push(selectionGroup("attackId", "incomingAttack", [attackEntity(pending.attack, pending.laneIndex)]));
    fixed.attackId = action.attackId;
  } else if (action.type === "placeFacedown") {
    const source = handEntities.find((entity) => entity.cardId === action.cardId);
    if (source) sources.push(selectionGroup("cardId", "placement", [source]));
    targets.push(selectionGroup("laneIndex", "destination", [
      laneEntity(action.laneIndex, playerNumber, false)
    ]));
    fixed.cardId = action.cardId;
    fixed.laneIndex = Number(action.laneIndex);
  } else if (action.type === "skipPlacement") {
    targets.push(selectionGroup("laneIndex", "destination", [
      laneEntity(action.laneIndex, playerNumber, Boolean(game.lanes[action.laneIndex]?.facedown?.[playerNumber]))
    ]));
    fixed.laneIndex = Number(action.laneIndex);
  } else if (action.type === "useFactionAbility") {
    fixed.abilityId = action.abilityId;
    if (action.abilityId.startsWith("mechanic:")) {
      fixed.targetCardId = action.targetCardId;
      if (action.destinationLane != null) fixed.destinationLane = action.destinationLane;
      payment = { requiredValue: action.requiredPayment, mode: "cardValueTotal", eligibleCardIds: action.paymentOptions?.map(c => c.cardId) || actor.hand.filter(c => c.id !== action.targetCardId).map(c => c.id), excludedCardIds: [action.targetCardId, action.sourceCardId].filter(Boolean), excludesSelections: [], minimumCards: 0, maximumCards: actor.hand.length, selectionOrderMatters: false };
      selected.paymentCardIds = "payment";
    }
    const ownLaneCards = game.lanes.flatMap((lane, laneIndex) => lane.facedown[playerNumber]
      ? [laneEntity(laneIndex, playerNumber, true)]
      : []);
    const controlledAttack = pending?.attack?.player === playerNumber
      ? attackEntity(pending.attack, pending.laneIndex)
      : null;
    if (action.abilityId === "polea-place") {
      sources.push(selectionGroup("cardId", "placement", supportContract.enabled(game) ? handEntities.filter(entity => {
        const card = findHandCard(actor, entity.cardId);
        return !isSupportCard(card) || (!hasPendingAttack(game) && supportContract.definition(card));
      }) : handEntities));
      const emptyLanes = game.lanes.flatMap((lane, laneIndex) => !lane.facedown[playerNumber] && (!supportContract.enabled(game) || !lane.support?.[playerNumber])
        ? [laneEntity(laneIndex, playerNumber, false)]
        : []);
      targets.push(selectionGroup("laneIndex", "destination", emptyLanes));
    } else if (action.abilityId === "polea-swap") {
      const lanes = game.lanes.map((lane, laneIndex) => (
        laneEntity(laneIndex, playerNumber, Boolean(lane.facedown[playerNumber]))
      ));
      targets.push(selectionGroup("laneIndexes", "lanePair", lanes, 2, 2, false));
    } else if (action.abilityId === "polea-peek") {
      const usingSunkenOrder = Boolean(actor.turnData.poleaUsed);
      const owners = usingSunkenOrder ? [playerNumber] : [1, 2];
      const occupied = game.lanes.flatMap((lane, laneIndex) => owners.flatMap((owner) => (
        lane.facedown[owner] ? [laneEntity(laneIndex, owner, true)] : []
      )));
      targets.push(selectionGroup("laneCard", "inspect", occupied));
    } else if (action.abilityId === "polea-buff" || action.abilityId === "focus-buff") {
      const controlledTargets = controlledAttack ? [...ownLaneCards, controlledAttack] : ownLaneCards;
      targets.push(selectionGroup("cardTarget", "buffTarget", controlledTargets));
    } else if (action.abilityId === "lafayette-swap") {
      sources.push(selectionGroup("cardId", "handCard", handEntities.filter((entity) => isCombatCard(findHandCard(actor, entity.cardId)))));
      targets.push(selectionGroup("laneIndex", "laneCard", ownLaneCards));
    } else if (/^(mekan|jali):/.test(action.abilityId)) {
      const id = action.abilityId.split(":").slice(2).join(":");
      const entry = effects.cardEntries(game).get(id);
      if (entry) targets.push(selectionGroup("cardTarget", "abilityTarget", [{ ...entry.target, id: `card:${id}`, type: entry.target.zone === "lane" ? "laneCard" : "handCard" }]));
      if (action.abilityId === "jali:basho") targets.push(selectionGroup("formation", "reveal", ownLaneCards, 3, 3));
    }
  }

  const allSelections = [...sources, ...targets];
  const confirmationPayload = {
    type: action.type,
    fixed,
    selected,
    abilityId: action.abilityId || null
  };
  return {
    ...action,
    id: action.id || [action.type, action.abilityId, action.cardId, action.laneIndex, action.attackId]
      .filter((value) => value !== undefined && value !== null && value !== "")
      .join(":"),
    available: true,
    unavailableReason: null,
    selection: {
      sources,
      targets,
      payment,
      orderMatters: allSelections.some((group) => group.ordered)
    },
    validSourceEntities: sources.flatMap((group) => group.entities),
    validTargetEntities: targets.flatMap((group) => group.entities),
    selectionConstraints: allSelections.map(({ key, role, minimum, maximum, ordered }) => ({
      key,
      role,
      minimum,
      maximum,
      ordered
    })),
    payment,
    confirmationPayload
  };
}

function getLegalActions(game, player) {
  if (!game || game.phase === "gameOver") return [];
  const playerNumber = Number(player);
  const actor = game.players[playerNumber];
  if (!actor) return [];
  if (game.mechanicQueue?.length) return mechanicRuntime.decisionActions(game, playerNumber).map(action => normalizeLegalAction(game, playerNumber, action));
  const pending = pendingAttack(game);
  if (pending) {
    if (game.priority !== playerNumber) return [];
    const factionActions = getFactionAbilityActions(game, playerNumber);
    if (
      game.gameMode === "factions"
      && pending.attack.player === playerNumber
      && game.priorityPassed[pending.attack.targetPlayer]
    ) {
      return [...factionActions, { type: "passPriority", resolvesCombat: true }]
        .map((action) => normalizeLegalAction(game, playerNumber, action));
    }
    if (pending.attack.targetPlayer !== playerNumber) {
      return factionActions.map((action) => normalizeLegalAction(game, playerNumber, action));
    }
    if (pending.attack.block?.length) {
      return [...factionActions, ...(game.gameMode === "factions" ? [{ type: "passPriority" }] : [])]
        .map((action) => normalizeLegalAction(game, playerNumber, action));
    }
    const actions = [{ type: "declineBlock", attackId: pending.attack.id }];
    if (pending.laneIndex == null) {
      if (actor.hand.some(isCombatCard)) {
        actions.unshift({
          type: "declareHandBlock",
          attackId: pending.attack.id,
          minimumBlockers: 1,
          maximumBlockers: 1,
          optionalEffects: getConstructedBlockOptions(game, playerNumber, actor.hand.filter(isCombatCard))
        });
      }
    } else if (isCombatCard(game.lanes[pending.laneIndex].facedown[playerNumber])) {
      actions.unshift({
        type: "declareLaneBlock",
        laneIndex: pending.laneIndex,
        optionalEffects: getConstructedBlockOptions(
          game,
          playerNumber,
          [game.lanes[pending.laneIndex].facedown[playerNumber]]
        )
      });
    }
    return [...factionActions, ...actions]
      .map((action) => normalizeLegalAction(game, playerNumber, action));
  }
  if (game.phase === "priority") {
    if (game.priority !== playerNumber) return [];
    return [
      ...getFactionAbilityActions(game, playerNumber),
      ...supportActions(game, playerNumber),
      ...actor.hand.filter(isCombatCard).map((card) => ({
        type: "declareHandAttack",
        cardId: card.id,
        requiredPayment: attackPaymentRequirement(actor, card, false, game).required,
        optionalEffects: getConstructedAttackOptions(game, playerNumber, card, "hand"),
        optionalPaymentModifiers: attackPaymentRequirement(actor, card, false, game).meerusEligible
          ? [{ id: "meerus-free-attack", requiredPayment: 0 }]
          : []
      })),
      ...game.lanes.flatMap((lane, laneIndex) => isCombatCard(lane.facedown[playerNumber])
        ? [{
            type: "declareLaneAttack",
            laneIndex,
            requiredPayment: attackPaymentRequirement(actor, lane.facedown[playerNumber], false, game).required,
            optionalEffects: getConstructedAttackOptions(
              game,
              playerNumber,
              lane.facedown[playerNumber],
              "lane",
              laneIndex
            ),
            optionalPaymentModifiers: attackPaymentRequirement(actor, lane.facedown[playerNumber], false, game).meerusEligible
              ? [{ id: "meerus-free-attack", requiredPayment: 0 }]
              : []
          }]
        : []),
      { type: "passPriority" }
    ].map((action) => normalizeLegalAction(game, playerNumber, action));
  }
  if (game.phase === "end" && currentPlacementPlayer(game) === playerNumber) {
    const laneIndex = game.endPlacementLaneIndex;
    const actions = [{ type: "skipPlacement", laneIndex }];
    const placementCards = actor.hand.filter((card) => (
      isSupportCard(card)
        ? supportContract.enabled(game) ? false : !game.lanes[laneIndex].support?.[playerNumber]
        : !game.lanes[laneIndex].facedown[playerNumber]
    ));
    if (placementCards.length) {
      actions.unshift(...placementCards.map((card) => ({
        type: "placeFacedown",
        laneIndex,
        cardId: card.id,
        placementRole: isSupportCard(card) ? "support" : "combat",
        optionalEffects: hasCardEffect(card, "deckhand-diver")
          ? [{
              id: "deckhand-diver-peek",
              kind: "toggle",
              private: true,
              label: "Deep Dive · privately inspect the top deck card"
            }]
          : []
      })));
    }
    return actions.map((action) => normalizeLegalAction(game, playerNumber, action));
  }
  return [];
}

function factionAbilityDefinitions(game, playerNumber) {
  const actor = game?.players?.[playerNumber];
  const faction = factionId(actor);
  if (faction === "frumo") {
    return [
      ["polea-place", "Polea · place a hand card"],
      ["polea-swap", "Polea · move or switch lanes"],
      ["polea-peek", "Polea · inspect a face-down card"],
      ["polea-buff", "Polea · give a card +1"],
      ["lafayette-swap", "Lafayette · switch hand and lane"]
    ];
  }
  if (faction === "bizi") {
    return [["focus-buff", "Focus · spend acceleration to buff a card"]];
  }
  if (faction === "jali") return [["jali:watane", "Watane · spend a Revenant"], ["jali:katana", "Katana · prepare a card"], ["jali:basho", "Basho · reveal formation"]];
  if (faction === "gracus") return [["gracus:epicura", "Epicura · create a Minotaur"]];
  if (faction === "mekan") return [["mekan:encore", "Encore · mark a Guest"], ["mekan:remember", "San Mikal · remember a Guest"], ["mekan:invite", "Invite a Guest"],
    ...(actor.faction?.general?.id === "monti" ? [["mekan:monti", "Monti · give a card +1"]] : [])];
  if (faction === "zynarth") return [["zynarth:hatch", "Zalara · hatch an Egg"], ["zynarth:klar", "K'Lar · sacrifice two Underlings"]];
  if (faction === "astral-vanguard") return [["astral:stage", "Myra Cross · stage a card"], ["astral:deploy", "Alden · deploy the top Servitor"]];
  return [];
}

function unavailableAbilityReason(game, playerNumber, abilityId) {
  const actor = game?.players?.[playerNumber];
  if (!actor || game.gameMode !== "factions") return "Faction actions are unavailable in this match.";
  if (game.phase !== "priority" || game.priority !== playerNumber) return "This ability requires your priority window.";
  if (abilityId === "jali:watane") return actor.revenants > 0 ? "No controlled hand or lane card is available." : "Watane needs one Revenant. A bested card or Basho can create one.";
  if (abilityId === "jali:katana") return actor.turnData.jaliRevenantCreated ? "No unprepared card with printed value 8 or less is available." : "Create a Revenant this turn to unlock Katana.";
  if (abilityId === "jali:basho") return actor.turnData.jaliBashoUsed ? "Basho has been used this turn." : "Fill all three lanes with unrevealed cards first.";
  if (abilityId === "gracus:epicura") return actor.turnData.gracusEpicuraUsed ? "Epicura has created a Minotaur this turn." : "Requires no combat, or an unblocked attack targeting you.";
  if (abilityId === "mekan:monti") return actor.turnData.mekanMonti ? "Monti has been used this turn." : `Pay at least two cards this turn (${actor.turnData.mekanDiscards || 0}/2), then choose a hand or lane card.`;
  if (abilityId === "mekan:encore") return actor.turnData.mekanEncore ? "Encore has been used this turn." : "Pay a non-Guest card this turn first.";
  if (abilityId === "mekan:remember") return actor.turnData.mekanCityGuest ? "San Mikal has been used this turn." : "A non-Guest card must be defeated this turn first.";
  if (abilityId === "mekan:invite") return "No uninvited Guest is in your discard pile.";
  if (abilityId === "zynarth:hatch") {
    if (actor.turnData.zynarthHatched) return "Zalara has hatched an Egg this turn.";
    return game.lanes.some((lane) => lane.facedown[playerNumber]?.zynarthEgg)
      ? "Choose an Egg and the Worker, Soldier, or Guard form it should hatch into."
      : "Zalara needs an Egg in one of your lanes. She creates one in the first empty lane at the start of your turn.";
  }
  if (abilityId === "zynarth:klar") {
    if (actor.turnData.zynarthKlarUsed) return "K'Lar has been used this turn.";
    const hatched = game.lanes.filter((lane) => {
      const card = lane.facedown[playerNumber];
      return card?.zynarthUnderling && !card.zynarthEgg;
    }).length;
    return `K'Lar needs two hatched Underlings to sacrifice (${hatched}/2 ready).`;
  }
  if (abilityId === "astral:stage") {
    if (actor.turnData.astralMyraUsed) return "Myra Cross has staged a card this turn.";
    return actor.hand.length ? "Choose a hand card to stage on top of your deck." : "Myra Cross needs a card in your hand to stage.";
  }
  if (abilityId === "astral:deploy") {
    if (actor.turnData.astralAldenUsed) return "High Marshal Alden has deployed a Servitor this turn.";
    if (!game.lanes.some((lane) => !lane.facedown[playerNumber])) return "High Marshal Alden needs an empty lane.";
    const top = actor.deck[actor.deck.length - 1];
    if (!top) return "Your deck is empty.";
    if (top.type !== "servitor") return "The top card of your deck is not a Servitor. Myra Cross can stage a qualifying card there.";
    if (cardValue(top) > 3) return `The top Servitor has printed value ${cardValue(top)}; Alden can deploy value 3 or less.`;
    return "Choose an empty lane for the top Servitor.";
  }
  if (abilityId === "polea-place") {
    if (!actor.hand.length) return "Polea needs a card in your hand to place.";
    return "Polea needs an empty legal lane or Support Zone for one of your hand cards.";
  }
  if (abilityId === "polea-swap") {
    return game.lanes.some((lane) => lane.facedown[playerNumber])
      ? "Polea needs an empty destination lane or a second occupied lane to switch."
      : "Polea needs a card in one of your lanes to move or switch.";
  }
  if (abilityId === "polea-peek") return "Polea needs a face-down lane card controlled by either player to inspect.";
  if (abilityId === "polea-buff") return "Polea needs a card in your hand or lanes to receive +1 value.";
  if (abilityId === "lafayette-swap") {
    if (!actor.hand.length) return "Lafayette needs a card in your hand.";
    return "Lafayette needs a card in one of your lanes to exchange with your hand.";
  }
  if (abilityId.startsWith("polea-") && actor.turnData.poleaUsed) {
    const sunkenOrderReady = !actor.turnData.poleaSunkenOrderUsed
      && playerControlsEffect(game, playerNumber, "poleas-sunken-order");
    if (!sunkenOrderReady) return "Polea has already been used this turn.";
  }
  if (abilityId === "lafayette-swap" && actor.turnData.lafayetteUsed) {
    return "Lafayette has already been used this turn.";
  }
  if (abilityId === "focus-buff") {
    if (actor.turnData.focusUsed) return "Focus has already been used this turn.";
    if (Number(actor.accelerationCounters || 0) < 1) return "Focus needs an acceleration counter.";
    return "Focus needs a card in your hand or lanes to receive +1 value.";
  }
  return "No valid source and target combination is currently available.";
}

function getActionAvailability(game, player) {
  const playerNumber = Number(player);
  const actor = game?.players?.[playerNumber];
  if (!actor) return { laneAttacks: [], factionAbilities: [], handAttack: { available: false, reason: "Player unavailable." } };
  const legal = getLegalActions(game, playerNumber);
  const laneAttacks = game.lanes.map((lane, laneIndex) => {
    const action = legal.find((entry) => entry.type === "declareLaneAttack" && entry.laneIndex === laneIndex);
    let reason = null;
    if (!action) {
      if (game.phase !== "priority") reason = "Lane attacks require a priority phase.";
      else if (game.priority !== playerNumber) reason = "Wait until you have priority.";
      else if (pendingAttack(game)) reason = "Resolve the current attack before declaring another.";
      else if (!lane.facedown[playerNumber]) reason = `Lane ${laneIndex + 1} has no face-down card available to attack.`;
      else reason = `Lane ${laneIndex + 1} is unavailable for the current action.`;
    }
    return {
      type: "declareLaneAttack",
      laneIndex,
      available: Boolean(action),
      unavailableReason: reason,
      actionId: action?.id || null
    };
  });
  const factionAbilities = factionAbilityDefinitions(game, playerNumber).map(([abilityId, label]) => {
    const action = legal.find((entry) => entry.type === "useFactionAbility" && (entry.abilityId === abilityId || entry.abilityId?.startsWith(`${abilityId}:`)));
    return {
      type: "useFactionAbility",
      abilityId: action?.abilityId || abilityId,
      label: action?.label || label,
      intent: action?.intent || FACTION_ABILITY_INTENTS[abilityId] || "",
      available: Boolean(action),
      unavailableReason: action ? null : unavailableAbilityReason(game, playerNumber, abilityId),
      actionId: action?.id || null
    };
  });
  const handActions = legal.filter((entry) => entry.type === "declareHandAttack");
  return {
    laneAttacks,
    factionAbilities,
    handAttack: {
      type: "declareHandAttack",
      available: handActions.length > 0,
      actionIds: handActions.map((entry) => entry.id),
      unavailableReason: handActions.length > 0
        ? null
        : game.phase !== "priority"
          ? "Hand attacks require a priority phase."
          : game.priority !== playerNumber
            ? "Wait until you have priority."
            : pendingAttack(game)
              ? "Resolve the current attack before declaring another."
              : actor.hand.length === 0
                ? "No hand card is available to attack."
                : "A hand attack is unavailable for the current action."
    }
  };
}

function sanitizeEventForPerspective(entry, viewer, hiddenCardIds) {
  if (!entry || typeof entry !== "object") return entry;
  if (entry.private && entry.viewer != null && Number(entry.viewer) !== viewer && entry.type !== "card.peeked") {
    return { id: entry.id, sequence: entry.sequence, type: entry.type, player: entry.player, private: true };
  }
  if (entry.type === "card.peeked" && Number(entry.viewer) !== viewer) {
    const sanitized = clone(entry);
    delete sanitized.card;
    delete sanitized.cardId;
    delete sanitized.source;
    sanitized.private = true;
    return sanitized;
  }
  if (entry.type === "card.peeked" && Number(entry.viewer) === viewer) return clone(entry);

  const sanitized = clone(entry);
  if (entry.concealedSupport && Number(entry.player) !== viewer) {
    delete sanitized.required;
    delete sanitized.calculation;
  }
  if (sanitized.target?.cardId && hiddenCardIds.has(sanitized.target.cardId)) {
    const { owner, zone, laneIndex } = sanitized.target;
    sanitized.target = { owner, zone, ...(laneIndex != null ? { laneIndex } : {}), name: zone === "lane" ? "Face-down lane card" : "Hidden card" };
    delete sanitized.before;
    delete sanitized.after;
  }
  if (sanitized.source?.cardId && hiddenCardIds.has(sanitized.source.cardId)) sanitized.source = { name: "Hidden source" };
  const belongsToOtherPlayer = Number(entry.player) !== viewer;
  if (entry.type === "cards.drawn" && belongsToOtherPlayer) {
    sanitized.count = Array.isArray(entry.cardIds) ? entry.cardIds.length : Number(entry.count || 0);
    delete sanitized.cardIds;
  }
  if (
    belongsToOtherPlayer
    && ["card.placedFacedown", "laneEntry.resolved"].includes(entry.type)
  ) {
    delete sanitized.card;
    delete sanitized.cardId;
    delete sanitized.cardIds;
    delete sanitized.source;
  }
  if (sanitized.cardId && hiddenCardIds.has(sanitized.cardId)) delete sanitized.cardId;
  if (sanitized.targetCardId && hiddenCardIds.has(sanitized.targetCardId)) delete sanitized.targetCardId;
  if (Array.isArray(sanitized.cardIds)) {
    sanitized.cardIds = sanitized.cardIds.filter((cardId) => !hiddenCardIds.has(cardId));
    if (sanitized.cardIds.length === 0 && belongsToOtherPlayer) delete sanitized.cardIds;
  }
  if (sanitized.card?.id && hiddenCardIds.has(sanitized.card.id)) delete sanitized.card;
  return sanitized;
}

function projectForPerspective(game, perspectivePlayer) {
  const projected = clone(game);
  delete projected.supportCommandReceipts;
  delete projected.mechanicQueue;
  delete projected.mechanicContinuation;
  projected.mechanicDecision = mechanicRuntime.decisionView(game);
  const viewer = Number(perspectivePlayer);
  const hiddenCardIds = new Set();
  for (const player of [1, 2]) {
    projected.players[player].handCount = projected.players[player].hand.length;
    projected.players[player].deckCount = projected.players[player].deck.length;
    if (player !== viewer) {
      if (projected.players[player].turnData) {
        delete projected.players[player].turnData.mekanPeek;
        if (supportContract.enabled(game)) {
          // These aggregates also include concealed paid Ambushes.
          delete projected.players[player].turnData.previousPlayedValue;
          delete projected.players[player].turnData.suitsPlayedThisTurn;
        }
      }
      projected.players[player].hand.forEach((card) => hiddenCardIds.add(card.id));
      projected.players[player].deck.forEach((card) => hiddenCardIds.add(card.id));
      projected.players[player].hand = projected.players[player].hand.map((card, index) => ({
        id: `hidden-p${player}-${index}`,
        hidden: true
      }));
    }
    projected.players[player].deck = [];
  }
  projected.lanes.forEach((lane, laneIndex) => {
    if (!lane.support) lane.support = { 1: null, 2: null };
    for (const player of [1, 2]) {
      if (player !== viewer && lane.facedown[player] && !lane.facedown[player].revealed && !lane.facedown[player].zynarthEgg) {
        hiddenCardIds.add(lane.facedown[player].id);
        lane.facedown[player] = { id: `hidden-lane-${laneIndex}-p${player}`, hidden: true };
      }
      if (player !== viewer && cardHasType(lane.support[player], "ambush") && !lane.support[player].revealed) {
        hiddenCardIds.add(lane.support[player].id);
        lane.support[player] = { id: `hidden-support-${laneIndex}-p${player}`, hidden: true, type: "ambush" };
      }
    }
  });
  projected.lastEvents = (projected.lastEvents || [])
    .map((entry) => sanitizeEventForPerspective(entry, viewer, hiddenCardIds));
  projected.animationEvents = (projected.animationEvents || [])
    .map((entry) => sanitizeEventForPerspective(entry, viewer, hiddenCardIds));
  projected.effectHistory = (projected.effectHistory || [])
    .map((entry) => sanitizeEventForPerspective(entry, viewer, hiddenCardIds));
  if (supportContract.enabled(game)) projected.publicCombatLog = (projected.publicCombatLog || [])
    .map((entry) => sanitizeEventForPerspective(entry, viewer, hiddenCardIds));
  if (supportContract.enabled(game)) projected.paymentLog = (projected.paymentLog || [])
    .map((entry) => sanitizeEventForPerspective(entry, viewer, hiddenCardIds));
  projected.legalActions = [1, 2].includes(viewer) ? getLegalActions(game, viewer) : [];
  projected.actionAvailability = [1, 2].includes(viewer)
    ? getActionAvailability(game, viewer)
    : { laneAttacks: [], factionAbilities: [], handAttack: { available: false, unavailableReason: "Spectators cannot act." } };
  projected.snapshotSchemaVersion = Number(projected.snapshotSchemaVersion || projected.schemaVersion || SCHEMA_VERSION);
  projected.commandSchemaVersion = Number(projected.commandSchemaVersion || COMMAND_SCHEMA_VERSION);
  projected.eventSchemaVersion = Number(projected.eventSchemaVersion || EVENT_SCHEMA_VERSION);
  projected.rulesVersion = projected.rulesVersion || "gauntlet-duel-v11";
  projected.cardContentVersion = projected.cardContentVersion || CARD_CONTENT_VERSION;
  return projected;
}

function createCommandEnvelope(state, actorPlayerId, command, commandId = null) {
  const revision = Number(state?.revision || 0);
  const id = commandId || `${state?.matchId || "match"}-command-${revision + 1}`;
  return {
    commandId: id,
    baseRevision: revision,
    actorPlayerId: Number(actorPlayerId),
    command: { ...command }
  };
}

module.exports = {
  catalogTriggerActive,
  previewPayment,
  valueBreakdown: effects.valueBreakdown,
  pendingEffects: effects.pendingEffects,
  CARD_CONTENT_VERSION,
  COMMAND_SCHEMA_VERSION,
  CONSTRUCTED_CHOICE_INTENTS,
  EVENT_SCHEMA_VERSION,
  FACTION_ABILITY_INTENTS,
  FACTION_PROFILES,
  HAND_SIZE,
  RULES_VERSION,
  SCHEMA_VERSION,
  STARTING_LIFE,
  applyCommand,
  cardValue,
  createCommandEnvelope,
  createMatch,
  createSeededRandom,
  createStandardDeck,
  currentPlacementPlayer,
  getLegalActions,
  getActionAvailability,
  otherPlayer,
  projectForPerspective
};
