const test = require("node:test");
const assert = require("node:assert/strict");

const engine = require("../../shared/duel-rules");
const registry = require("../../shared/duel-rules/effectRegistry");
const { getPublicGameContent } = require("../gameContent");

const PLAYABLE = ["rumin", "sheen", "frumo", "bizi", "mekan", "jali", "gracus", "indela", "ingles", "mercaw", "mtano", "russo", "zynarth", "astral-vanguard", "voltari", "xendra", "morphlings", "khevar", "vardun", "qhantari", "sahravi", "intari", "thalassari"];

function registeredCard(definitionId, overrides = {}) {
  const definition = registry.cardEffectDefinitions().find((row) => row.legacyCardId === definitionId);
  return {
    id: `instance-${definitionId}`,
    definitionId,
    gameplayCardId: definitionId,
    factionId: definition.factionId,
    name: overrides.name || definitionId,
    type: definition.cardType,
    value: overrides.value || 10,
    suit: overrides.suit || "spades",
    effect: registry.defaultCardEffect(definitionId),
    ...overrides
  };
}

test("every playable faction publishes at least one constrained Discover card", () => {
  const cards = getPublicGameContent().cards;
  for (const factionId of PLAYABLE) {
    const discoveries = cards.filter((card) => card.factionId === factionId && /Discover an? .+ from the top five\./.test(card.text));
    assert.ok(discoveries.length >= 1, `${factionId} has a top-five access card`);
    assert.ok(discoveries.every((card) => card.type !== "servitor"), `${factionId} access cards occupy support slots`);
  }
});

test("authored faction access finds only its stated card type", () => {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.rumin, 2: engine.FACTION_PROFILES.sheen } }).state;
  const ledger = registeredCard("rumin-queen-of-ledgers", { value: 12, suit: "diamonds" });
  const armament = { id: "found-armament", name: "Found Armament", factionId: "rumin", type: "armament", value: 6, suit: "clubs" };
  state.players[1].deck = [
    { id: "uninspected", type: "servitor", value: 2, suit: "clubs" },
    armament,
    { id: "near-servitor", type: "servitor", value: 8, suit: "spades" },
    { id: "near-shelter", type: "shelter", value: 7, suit: "hearts" },
    { id: "top-servitor", type: "servitor", value: 9, suit: "diamonds" },
    { id: "top-operation", type: "operation", value: 10, suit: "clubs" }
  ];
  state.players[1].hand = [ledger, { id: "payment", value: 14, suit: "hearts" }];
  const result = engine.applyCommand(state, engine.createCommandEnvelope(state, 1, {
    type: "playSupport", cardId: ledger.id, laneIndex: 0, paymentCardIds: ["payment"]
  }));
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.players[1].hand.some((card) => card.id === armament.id), true);
  assert.equal(result.animationEvents.find((entry) => entry.type === "card.discovered")?.targetType, "armament");
});
