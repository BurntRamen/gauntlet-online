const test = require("node:test");
const assert = require("node:assert/strict");

const { getPublicGameContent } = require("../gameContent");
const registry = require("../../shared/duel-rules/effectRegistry");
const { remainingCatalogProfile, REMAINING_SIGNATURE_TYPES } = require("../../shared/duel-rules/catalogFactionIdentity");
const engine = require("../../shared/duel-rules");

const CROSSROADS = ["khevar", "vardun", "qhantari", "sahravi", "intari", "thalassari"];
const REMAINING = ["zynarth", "astral-vanguard", ...CROSSROADS];
const SUITS = ["spades", "hearts", "diamonds", "clubs"];

test("remaining catalogs give every rank a distinct decision in every suit", () => {
  for (const factionId of REMAINING) {
    for (const suit of SUITS) {
      const profiles = Array.from({ length: 13 }, (_, index) => remainingCatalogProfile(factionId, suit, index + 2));
      assert.equal(profiles.every(Boolean), true, `${factionId} ${suit} is profiled`);
      assert.equal(new Set(profiles.map((profile) => `${profile.trigger}:${profile.bonus}`)).size, 13, `${factionId} ${suit} has thirteen effects`);
      assert.equal(profiles.some((profile) => profile.text.includes("undefined")), false);
    }
  }
});

test("Crossroads factions publish their own signature support types", () => {
  const cards = getPublicGameContent().cards;
  for (const factionId of CROSSROADS) {
    const factionCards = cards.filter((card) => card.factionId === factionId);
    assert.equal(factionCards.length, 52);
    const supportType = REMAINING_SIGNATURE_TYPES[factionId];
    assert.equal(factionCards.filter((card) => card.type === supportType).length, 12, `${factionId} has twelve ${supportType} cards`);
    assert.equal(factionCards.every((card) => ["servitor", supportType].includes(card.type)), true);
  }
});

function catalogCard(id, value, suit) {
  return { id: `instance-${id}`, definitionId: id, gameplayCardId: id, factionId: id.split("-")[0], name: id, type: registry.cardEffectDefinitions().find((row) => row.legacyCardId === id)?.cardType || "servitor", value, suit, effect: registry.defaultCardEffect(id) };
}

test("signature support cards occupy support slots and alter real combat", () => {
  let state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.khevar, 2: engine.FACTION_PROFILES.rumin } }).state;
  const verdict = catalogCard("khevar-hearts-10", 10, "hearts");
  const verdictDefinition = registry.cardEffectDefinitions().find((row) => row.legacyCardId === "khevar-hearts-10");
  assert.equal(verdictDefinition.handler, "catalog-faction-aura");
  state.players[1].hand = [verdict, { id: "verdict-pay", value: 14, suit: "clubs" }];
  let result = engine.applyCommand(state, engine.createCommandEnvelope(state, 1, {
    type: "playSupport", cardId: verdict.id, laneIndex: 2, paymentCardIds: ["verdict-pay"]
  }));
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.lanes[2].support[1].type, "verdict");

  state = result.state;
  state.lanes[0].facedown[1] = { id: "court-a", value: 2, suit: "spades" };
  state.lanes[1].facedown[1] = { id: "court-b", value: 3, suit: "diamonds" };
  const attacker = { id: "testimony", name: "Testimony", factionId: "khevar", type: "servitor", value: 4, suit: "clubs" };
  state.players[1].hand = [attacker, { id: "attack-pay", value: 14, suit: "hearts" }];
  result = engine.applyCommand(state, { type: "declareHandAttack", player: 1, attackerCardId: attacker.id, paymentCardIds: ["attack-pay"] });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.handAttacks[0].effectiveValue, 5);
  assert.equal(result.state.handAttacks[0].notes.some((note) => note.includes("+1")), true);
});
