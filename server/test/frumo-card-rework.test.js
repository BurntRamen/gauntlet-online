const test = require("node:test");
const assert = require("node:assert/strict");

const engine = require("../../shared/duel-rules");
const { defaultCardEffect, hasCardEffect } = require("../../shared/duel-rules/effectRegistry");
const { frumoCatalogProfile } = require("../../shared/duel-rules/catalogFactionIdentity");

function card(definitionId, value, suit) {
  return {
    id: `instance-${definitionId}`,
    definitionId,
    gameplayCardId: definitionId,
    name: definitionId,
    factionId: "frumo",
    type: "servitor",
    value,
    suit,
    effect: defaultCardEffect(definitionId)
  };
}

function match(startingPriority = 1) {
  return engine.createMatch({
    gameMode: "factions",
    startingPriority,
    factions: { 1: engine.FACTION_PROFILES.frumo, 2: engine.FACTION_PROFILES.rumin }
  }).state;
}

test("Frumo suit cards progress from basic lessons to tactical riders", () => {
  assert.match(frumoCatalogProfile("spades", 3).text, /gets \+1 value\.$/);
  assert.match(frumoCatalogProfile("spades", 8).text, /counts as a maneuver/);
  assert.match(frumoCatalogProfile("spades", 12).text, /gets \+2 value/);
  assert.match(frumoCatalogProfile("hearts", 8).text, /prevents 1 combat damage/);
  assert.match(frumoCatalogProfile("clubs", 8).text, /\+2 while you control an empty lane/);
});

test("a mid-rank Changing Current card becomes a maneuver after changing suit", () => {
  const state = match();
  state.players[1].turnData.attacksDeclaredThisTurn = 1;
  state.players[1].turnData.previousAttackSuit = "hearts";
  const attacker = card("frumo-spades-8", 8, "spades");
  assert.equal(hasCardEffect(attacker, "frumo-tide-doctrine"), true);
  state.players[1].hand = [attacker, { id: "pay", value: 14, suit: "clubs" }];

  const result = engine.applyCommand(state, {
    type: "declareHandAttack",
    player: 1,
    attackerCardId: attacker.id,
    paymentCardIds: ["pay"]
  });

  assert.equal(result.accepted, true);
  assert.equal(result.state.handAttacks[0].effectiveValue, 9);
  assert.equal(result.state.players[1].turnData.frumoLaneSwappedThisTurn, true);
});

test("a veteran Crew's Compact blocker adds value and prevents damage", () => {
  let state = match(2);
  const attacker = { id: "enemy", name: "Enemy", factionId: "rumin", type: "servitor", value: 10, suit: "clubs" };
  state.players[2].hand = [attacker, { id: "attack-pay", value: 14, suit: "spades" }];
  let result = engine.applyCommand(state, {
    type: "declareHandAttack", player: 2, attackerCardId: attacker.id, paymentCardIds: ["attack-pay"]
  });
  assert.equal(result.accepted, true);

  state = result.state;
  const blocker = card("frumo-hearts-8", 8, "hearts");
  state.players[1].hand = [blocker, { id: "block-pay", value: 14, suit: "diamonds" }];
  result = engine.applyCommand(state, {
    type: "declareHandBlock", player: 1, blockerCardIds: [blocker.id], paymentCardIds: ["block-pay"]
  });

  assert.equal(result.accepted, true);
  assert.equal(result.state.handAttacks[0].block[0].effectiveValue, 9);
  assert.equal(result.state.handAttacks[0].block[0].preventDamage, 1);
});

test("Frumo face cards have signature effects instead of printed value only", () => {
  for (const id of ["frumo-tideglass-corsair", "frumo-pearl-republic-admiral", "frumo-storm-crowned-navigator", "frumo-leviathans-chosen"]) {
    const effect = defaultCardEffect(id);
    assert.equal(effect.version, 2);
    assert.equal(hasCardEffect({ factionId: "frumo", type: "servitor", effect }, "frumo-face-card"), true);
  }
});
