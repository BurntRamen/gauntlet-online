const test = require("node:test");
const assert = require("node:assert/strict");

const engine = require("../../shared/duel-rules");
const registry = require("../../shared/duel-rules/effectRegistry");
const { remainingCatalogProfile, REMAINING_SIGNATURE_TYPES } = require("../../shared/duel-rules/catalogFactionIdentity");

const CROSSROADS = ["khevar", "vardun", "qhantari", "sahravi", "intari", "thalassari"];
const SUITS = ["spades", "hearts", "diamonds", "clubs"];
const VALUES = Array.from({ length: 13 }, (_, index) => index + 2);

function registeredCard(definitionId, overrides = {}) {
  const definition = registry.cardEffectDefinitions().find((row) => row.legacyCardId === definitionId);
  return {
    id: `instance-${definitionId}`,
    definitionId,
    gameplayCardId: definitionId,
    factionId: definition.factionId,
    name: overrides.name || definitionId,
    type: definition.cardType,
    value: overrides.value || 4,
    suit: overrides.suit || "clubs",
    effect: registry.defaultCardEffect(definitionId),
    ...overrides
  };
}

function playSupport(state, player, support, payment) {
  state.players[player].hand = [support, payment];
  return engine.applyCommand(state, engine.createCommandEnvelope(state, player, {
    type: "playSupport",
    cardId: support.id,
    laneIndex: 0,
    paymentCardIds: [payment.id]
  }));
}

test("every Set 6 faction has one constrained access card and type-linked finishers", () => {
  for (const factionId of CROSSROADS) {
    const profiles = SUITS.flatMap((suit) => VALUES.map((value) => remainingCatalogProfile(factionId, suit, value)));
    assert.equal(profiles.filter((profile) => profile.discoverType).length, 1, `${factionId} access card`);
    assert.equal(profiles.filter((profile) => profile.signatureBonus).length, 4, `${factionId} type-linked kings`);
    assert.equal(profiles.filter((profile) => profile.signatureBonus).every((profile) => profile.text.includes(REMAINING_SIGNATURE_TYPES[factionId].split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" "))), true);
  }
});

test("Qhantari discovery follows the relay network rather than tutoring any card", () => {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.qhantari, 2: engine.FACTION_PROFILES.rumin } }).state;
  const route = registeredCard("qhantari-clubs-10", { value: 10, suit: "clubs" });
  const relay = registeredCard("qhantari-spades-queen", { id: "found-relay", value: 12, suit: "spades" });
  state.players[1].deck = [
    { id: "uninspected", type: "servitor", value: 2, suit: "clubs" },
    { id: "far-relay", type: "relay", value: 6, suit: "diamonds" },
    { id: "near-servitor", type: "servitor", value: 7, suit: "hearts" },
    relay,
    { id: "top-servitor", type: "servitor", value: 8, suit: "spades" },
    { id: "top-trade", type: "trade-route", value: 9, suit: "clubs" }
  ];
  const result = playSupport(state, 1, route, { id: "payment", value: 14, suit: "diamonds" });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.players[1].hand.some((card) => card.id === relay.id), true);
  assert.equal(result.state.players[1].deck.at(-1).id, "uninspected");
  assert.equal(result.animationEvents.find((entry) => entry.type === "card.discovered")?.card?.id, relay.id);
});

function khevarKingAttack(withVerdict) {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.khevar, 2: engine.FACTION_PROFILES.rumin } }).state;
  if (withVerdict) state.lanes[0].support[1] = { id: "living-verdict", name: "Living Verdict", factionId: "khevar", type: "verdict", value: 10 };
  const king = registeredCard("khevar-clubs-king", { value: 13, suit: "clubs" });
  state.players[1].hand = [king, { id: "payment", value: 14, suit: "diamonds" }];
  const result = engine.applyCommand(state, { type: "declareHandAttack", player: 1, attackerCardId: king.id, paymentCardIds: ["payment"] });
  assert.equal(result.accepted, true, result.rejectionReason);
  return result.state.handAttacks[0].effectiveValue;
}

test("Set 6 finishers gain their additional payoff only from their faction card type", () => {
  assert.equal(khevarKingAttack(false), 15);
  assert.equal(khevarKingAttack(true), 16);
});
