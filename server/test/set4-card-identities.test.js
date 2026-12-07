const test = require("node:test");
const assert = require("node:assert/strict");

const engine = require("../../shared/duel-rules");
const registry = require("../../shared/duel-rules/effectRegistry");
const { remainingCatalogProfile } = require("../../shared/duel-rules/catalogFactionIdentity");

const SUITS = ["spades", "hearts", "diamonds", "clubs"];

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

test("Set 4 catalogs give every rank a distinct decision in every suit", () => {
  for (const factionId of ["zynarth", "astral-vanguard"]) {
    for (const suit of SUITS) {
      const profiles = Array.from({ length: 13 }, (_, index) => remainingCatalogProfile(factionId, suit, index + 2));
      assert.equal(new Set(profiles.map((profile) => `${profile.trigger}:${profile.bonus}`)).size, 13, `${factionId} ${suit}`);
    }
  }
});

test("Pheromone Route discovers the nearest Servitor from the top five", () => {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.zynarth, 2: engine.FACTION_PROFILES.rumin } }).state;
  const route = registeredCard("zynarth-pheromone-route", { value: 3 });
  const near = { id: "near-servitor", name: "Near Servitor", factionId: "zynarth", type: "servitor", value: 5, suit: "hearts" };
  state.players[1].deck = [
    { id: "uninspected", type: "servitor", value: 2, suit: "clubs" },
    { id: "operation-low", type: "operation", value: 2, suit: "spades" },
    { id: "far-servitor", type: "servitor", value: 4, suit: "diamonds" },
    { id: "biomorph-mid", type: "biomorph", value: 6, suit: "clubs" },
    near,
    { id: "operation-top", type: "operation", value: 7, suit: "spades" }
  ];
  const result = playSupport(state, 1, route, { id: "payment", value: 14, suit: "diamonds" });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.players[1].hand.some((card) => card.id === near.id), true);
  assert.equal(result.state.players[1].deck.at(-1).id, "uninspected");
  assert.equal(result.animationEvents.find((entry) => entry.type === "card.discovered")?.card?.id, near.id);
});

test("Tactical Relay discovers an Operation while leaving other inspected cards on the bottom", () => {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES["astral-vanguard"], 2: engine.FACTION_PROFILES.rumin } }).state;
  const relay = registeredCard("astral-vanguard-tactical-relay", { value: 3 });
  const operation = { id: "found-operation", name: "Found Operation", factionId: "astral-vanguard", type: "operation", value: 6, suit: "hearts" };
  state.players[1].deck = [
    { id: "next-card", type: "servitor", value: 2, suit: "clubs" },
    { id: "bottomed-zero", type: "servitor", value: 2, suit: "hearts" },
    { id: "bottomed-three", type: "servitor", value: 5, suit: "clubs" },
    { id: "bottomed-one", type: "servitor", value: 3, suit: "spades" },
    operation,
    { id: "bottomed-two", type: "servitor", value: 4, suit: "diamonds" }
  ];
  const result = playSupport(state, 1, relay, { id: "payment", value: 14, suit: "diamonds" });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.players[1].hand.some((card) => card.id === operation.id), true);
  assert.equal(result.state.players[1].deck.at(-1).id, "next-card");
});

function nutrientTenderAttack(withBiomorph) {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.zynarth, 2: engine.FACTION_PROFILES.rumin } }).state;
  if (withBiomorph) state.lanes[0].support[1] = { id: "living-support", name: "Living Support", factionId: "zynarth", type: "biomorph", value: 2 };
  const tender = registeredCard("zynarth-nutrient-tender", { value: 4, suit: "clubs" });
  state.players[1].hand = [tender, { id: "payment", value: 14, suit: "diamonds" }];
  const result = engine.applyCommand(state, { type: "declareHandAttack", player: 1, attackerCardId: tender.id, paymentCardIds: ["payment"] });
  assert.equal(result.accepted, true, result.rejectionReason);
  return result.state.handAttacks[0].effectiveValue;
}

test("Zynarth Servitors explicitly care about the Biomorph card type", () => {
  assert.equal(nutrientTenderAttack(false), 4);
  assert.equal(nutrientTenderAttack(true), 5);
});
