const test = require("node:test");
const assert = require("node:assert/strict");

const { getPublicGameContent } = require("../gameContent");
const { defaultCardEffect } = require("../../shared/duel-rules/effectRegistry");
const { TRIGGERS, REMAINING_SIGNATURE_TYPES, legaciesCatalogProfile } = require("../../shared/duel-rules/catalogFactionIdentity");
const engine = require("../../shared/duel-rules");

const SET_TWO = ["mekan", "jali", "gracus", "indela"];
const SUITS = ["spades", "hearts", "diamonds", "clubs"];

test("Set 2 catalogs vary card decisions within every suit", () => {
  const cards = getPublicGameContent().cards;
  for (const factionId of SET_TWO) {
    for (const suit of SUITS) {
      const generated = cards.filter((card) => card.factionId === factionId && card.id.startsWith(`${factionId}-${suit}-`));
      assert.ok(generated.length >= 7, `${factionId} ${suit} has a meaningful generated catalog`);
      const rules = new Set(generated.map((card) => card.displayText));
      const effects = new Set(generated.map((card) => JSON.stringify(defaultCardEffect(card.id)?.parameters)));
      assert.ok(rules.size >= 3, `${factionId} ${suit} has at least three printed roles`);
      assert.ok(effects.size >= 3, `${factionId} ${suit} has at least three gameplay roles`);
      assert.equal(generated.some((card) => card.displayText === "No additional ability."), false);
      const profiles = Array.from({ length: 13 }, (_, index) => legaciesCatalogProfile(factionId, suit, index + 2));
      assert.equal(new Set(profiles.map((profile) => `${profile.trigger}:${profile.bonus}`)).size, 13, `${factionId} ${suit} has thirteen rank decisions`);
    }
  }
});

test("Set 2 signature triggers express each faction's central mechanic", () => {
  assert.equal(legaciesCatalogProfile("mekan", "spades", 5).trigger, TRIGGERS.GUEST_ECHO);
  assert.equal(legaciesCatalogProfile("jali", "spades", 5).trigger, TRIGGERS.REVENANT_MOMENTUM);
  assert.equal(legaciesCatalogProfile("gracus", "spades", 9).trigger, TRIGGERS.TOWERING_FOLLOW_UP);
  assert.equal(legaciesCatalogProfile("indela", "spades", 6).trigger, TRIGGERS.MATCHING_OMEN);
  assert.equal(legaciesCatalogProfile("indela", "spades", 7).trigger, TRIGGERS.OPPOSING_OMEN);
});

test("Set 2 factions publish their own signature support families", () => {
  const cards = getPublicGameContent().cards;
  for (const factionId of ["mekan", "jali", "gracus"]) {
    const type = REMAINING_SIGNATURE_TYPES[factionId];
    const factionCards = cards.filter((card) => card.factionId === factionId);
    assert.equal(factionCards.filter((card) => card.type === type).length, 12, `${factionId} has twelve ${type} cards`);
  }
});

test("Set 2 face cards are finishers rather than suit-template copies", () => {
  for (const factionId of SET_TWO) {
    const low = legaciesCatalogProfile(factionId, "spades", 3);
    const face = legaciesCatalogProfile(factionId, "spades", 12);
    assert.equal(low.bonus, 1);
    assert.equal(face.bonus, 2);
    assert.notEqual(low.text, face.text);
  }
});

function attackValue(cardId, value, suit, prepare = () => {}) {
  const state = engine.createMatch({
    gameMode: "factions",
    startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.rumin, 2: engine.FACTION_PROFILES.sheen }
  }).state;
  const card = {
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
  state.players[1].hand = [card, { id: `payment-${cardId}`, value: 14, suit: "clubs" }];
  prepare(state.players[1]);
  const result = engine.applyCommand(state, {
    type: "declareHandAttack",
    player: 1,
    attackerCardId: card.id,
    paymentCardIds: [`payment-${cardId}`]
  });
  assert.equal(result.accepted, true, result.rejectionReason);
  return result.state.handAttacks[0].effectiveValue;
}

test("Set 2 signature conditions change actual combat resolution", () => {
  assert.equal(attackValue("mekan-spades-5", 5, "spades"), 5);
  assert.equal(attackValue("mekan-spades-5", 5, "spades", (player) => {
    player.discard = [{ id: "guest", value: 2, suit: "spades", mekanGuest: true }];
  }), 6);

  assert.equal(attackValue("jali-spades-5", 5, "spades"), 5);
  assert.equal(attackValue("jali-spades-5", 5, "spades", (player) => { player.revenants = 1; }), 6);

  assert.equal(attackValue("gracus-spades-9", 9, "spades"), 9);
  assert.equal(attackValue("gracus-spades-9", 9, "spades", (player) => { player.turnData.previousPlayedValue = 1; }), 10);

  assert.equal(attackValue("indela-spades-7", 7, "spades", (player) => { player.turnData.indelaRevealedValues = [5]; }), 7);
  assert.equal(attackValue("indela-spades-7", 7, "spades", (player) => { player.turnData.indelaRevealedValues = [4]; }), 8);
});
