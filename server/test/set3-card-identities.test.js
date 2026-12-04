const test = require("node:test");
const assert = require("node:assert/strict");

const { getPublicGameContent } = require("../gameContent");
const { defaultCardEffect } = require("../../shared/duel-rules/effectRegistry");
const { TRIGGERS, REMAINING_SIGNATURE_TYPES, frontiersCatalogProfile } = require("../../shared/duel-rules/catalogFactionIdentity");
const engine = require("../../shared/duel-rules");

const SET_THREE = ["ingles", "mercaw", "mtano", "russo"];
const SUITS = ["spades", "hearts", "diamonds", "clubs"];

test("Set 3 catalogs vary card decisions within every suit", () => {
  const cards = getPublicGameContent().cards;
  for (const factionId of SET_THREE) {
    for (const suit of SUITS) {
      const generated = cards.filter((card) => card.factionId === factionId && card.id.startsWith(`${factionId}-${suit}-`));
      assert.equal(generated.length, 13, `${factionId} ${suit} has its full 2-A catalog`);
      const rules = new Set(generated.map((card) => card.displayText));
      const effects = new Set(generated.map((card) => JSON.stringify(defaultCardEffect(card.id)?.parameters)));
      assert.ok(rules.size >= 3, `${factionId} ${suit} has at least three printed roles`);
      assert.ok(effects.size >= 3, `${factionId} ${suit} has at least three gameplay roles`);
      assert.equal(generated.some((card) => card.displayText === "No additional ability."), false);
      assert.equal(generated.some((card) => card.displayText.includes("undefined")), false);
      const profiles = Array.from({ length: 13 }, (_, index) => frontiersCatalogProfile(factionId, suit, index + 2));
      assert.equal(new Set(profiles.map((profile) => `${profile.trigger}:${profile.bonus}`)).size, 13, `${factionId} ${suit} has thirteen rank decisions`);
    }
  }
});

test("Set 3 signature triggers express each faction's central mechanic", () => {
  assert.equal(frontiersCatalogProfile("ingles", "spades", 6).trigger, TRIGGERS.INSTITUTIONAL_LINE);
  assert.equal(frontiersCatalogProfile("mercaw", "spades", 6).trigger, TRIGGERS.FEDERATED_SIGNAL);
  assert.equal(frontiersCatalogProfile("mtano", "spades", 6).trigger, TRIGGERS.ANCESTRAL_MEMORY);
  assert.equal(frontiersCatalogProfile("russo", "spades", 6).trigger, TRIGGERS.SHARED_RESERVE);
});

test("Set 3 factions publish their own signature support families", () => {
  const cards = getPublicGameContent().cards;
  for (const factionId of SET_THREE) {
    const type = REMAINING_SIGNATURE_TYPES[factionId];
    const factionCards = cards.filter((card) => card.factionId === factionId);
    assert.equal(factionCards.filter((card) => card.type === type).length, 12, `${factionId} has twelve ${type} cards`);
  }
});

test("Set 3 face cards are finishers rather than suit-template copies", () => {
  for (const factionId of SET_THREE) {
    const low = frontiersCatalogProfile(factionId, "spades", 3);
    const face = frontiersCatalogProfile(factionId, "spades", 12);
    assert.equal(low.bonus, 1);
    assert.equal(face.bonus, 2);
    assert.notEqual(low.text, face.text);
  }
});

function card(cardId, value, suit) {
  return {
    id: `instance-${cardId}`,
    definitionId: cardId,
    gameplayCardId: cardId,
    factionId: cardId.split("-")[0],
    name: cardId,
    type: "servitor",
    value,
    suit,
    effect: defaultCardEffect(cardId)
  };
}

function attackValue(cardId, value, suit, prepare = () => {}) {
  const state = engine.createMatch({
    gameMode: "factions",
    startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.rumin, 2: engine.FACTION_PROFILES.sheen }
  }).state;
  const attacker = card(cardId, value, suit);
  state.players[1].hand = [attacker, { id: `payment-${cardId}`, value: 14, suit: "clubs" }];
  prepare(state);
  const result = engine.applyCommand(state, {
    type: "declareHandAttack",
    player: 1,
    attackerCardId: attacker.id,
    paymentCardIds: [`payment-${cardId}`]
  });
  assert.equal(result.accepted, true, result.rejectionReason);
  return result.state.handAttacks[0].effectiveValue;
}

test("Set 3 signature conditions change actual combat resolution", () => {
  assert.equal(attackValue("ingles-diamonds-king", 13, "diamonds"), 13);
  assert.equal(attackValue("ingles-diamonds-king", 13, "diamonds", (state) => {
    state.lanes[0].facedown[1] = card("anchor-one", 2, "hearts");
    state.lanes[1].facedown[1] = card("anchor-two", 3, "clubs");
  }), 15);

  assert.equal(attackValue("mercaw-diamonds-king", 13, "diamonds"), 13);
  assert.equal(attackValue("mercaw-diamonds-king", 13, "diamonds", (state) => {
    state.lanes[0].facedown[1] = card("signal-home", 2, "diamonds");
    state.lanes[1].facedown[1] = card("signal-other", 3, "spades");
  }), 15);

  assert.equal(attackValue("mtano-spades-6", 6, "spades"), 6);
  assert.equal(attackValue("mtano-spades-6", 6, "spades", (state) => {
    state.players[1].discard = [{ id: "remembered", value: 2, suit: "spades" }];
  }), 7);

  assert.equal(attackValue("russo-spades-6", 6, "spades"), 6);
  assert.equal(attackValue("russo-spades-6", 6, "spades", (state) => {
    state.players[1].hand.push({ id: "reserve", value: 2, suit: "spades" });
  }), 7);
});
