const test = require("node:test");
const assert = require("node:assert/strict");

const { getPublicGameContent } = require("../gameContent");
const engine = require("../../shared/duel-rules");
const registry = require("../../shared/duel-rules/effectRegistry");

test("every published faction and neutral card has a real mechanical ability", () => {
  const definitions = new Map(registry.cardEffectDefinitions().map((definition) => [definition.id, definition]));
  const cards = getPublicGameContent().cards;

  assert.equal(cards.length, 1218);
  for (const card of cards) {
    assert.doesNotMatch(card.text || "", /no additional ability|normal rules for its card type/i, `${card.id}: placeholder wording`);
    const effect = registry.defaultCardEffect(card.id);
    assert.ok(effect, `${card.id}: registered effect`);
    assert.notEqual(definitions.get(effect.id)?.handler, "printed-value-only", `${card.id}: mechanical handler`);
  }
});

test("the formerly blank Rumin face cards use distinct imperial abilities", () => {
  const content = getPublicGameContent();
  const ids = ["rumin-forum-tribune", "rumin-queen-of-ledgers", "rumin-kaiser-of-standards", "rumin-golden-imperator"];
  const cards = ids.map((id) => content.cards.find((card) => card.id === id));
  assert.equal(cards.every(Boolean), true);
  assert.equal(new Set(cards.map((card) => card.text)).size, 4);
  assert.deepEqual(cards.map((card) => registry.defaultCardEffect(card.id).parameters.bonus), [2, 2, 2, 3]);
  assert.deepEqual(cards.map((card) => registry.defaultCardEffect(card.id).parameters.trigger), [12, 5, 6, 7]);
});

test("Golden Imperator's printed ability changes combat resolution", () => {
  const state = engine.createMatch({
    gameMode: "factions",
    startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.rumin, 2: engine.FACTION_PROFILES.sheen }
  }).state;
  state.players[1].turnData.attacksDeclaredThisTurn = 2;
  const imperator = {
    id: "imperator-instance",
    definitionId: "rumin-golden-imperator",
    gameplayCardId: "rumin-golden-imperator",
    name: "Golden Imperator",
    factionId: "rumin",
    type: "servitor",
    value: 14,
    suit: "spades",
    effect: registry.defaultCardEffect("rumin-golden-imperator")
  };
  state.players[1].hand = [imperator, { id: "payment", value: 14, suit: "clubs" }];

  const result = engine.applyCommand(state, {
    type: "declareHandAttack",
    player: 1,
    attackerCardId: imperator.id,
    paymentCardIds: ["payment"]
  });

  assert.equal(result.accepted, true);
  assert.equal(result.state.handAttacks[0].effectiveValue, 17);
});
