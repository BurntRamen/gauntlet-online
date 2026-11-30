const test = require("node:test");
const assert = require("node:assert/strict");

const engine = require("../../shared/duel-rules");
const { defaultCardEffect, hasCardEffect } = require("../../shared/duel-rules/effectRegistry");
const { biziCatalogProfile } = require("../../shared/duel-rules/catalogFactionIdentity");

function card(definitionId, value, suit, type = "servitor") {
  return {
    id: `instance-${definitionId}`,
    definitionId,
    gameplayCardId: definitionId,
    name: definitionId,
    factionId: "bizi",
    type,
    value,
    suit,
    effect: defaultCardEffect(definitionId)
  };
}

function match(startingPriority = 1) {
  return engine.createMatch({
    gameMode: "factions",
    startingPriority,
    factions: { 1: engine.FACTION_PROFILES.bizi, 2: engine.FACTION_PROFILES.rumin }
  }).state;
}

test("Bizi suit cards progress from simple circuits to linked optimization", () => {
  assert.match(biziCatalogProfile("spades", 3).text, /gets \+1 value\.$/);
  assert.match(biziCatalogProfile("spades", 8).text, /gain 1 acceleration/);
  assert.match(biziCatalogProfile("spades", 12).text, /gets \+2 value/);
  assert.match(biziCatalogProfile("hearts", 8).text, /next Bizi attack this turn gets \+1/);
  assert.match(biziCatalogProfile("diamonds", 8).text, /prevents 1 combat damage/);
  assert.match(biziCatalogProfile("clubs", 12).text, /gets \+2 value and you gain 1 acceleration/);
});

test("a mid-rank Adaptive Circuit converts a suit change into acceleration", () => {
  const state = match();
  state.players[1].turnData.attacksDeclaredThisTurn = 1;
  state.players[1].turnData.previousAttackSuit = "hearts";
  const attacker = card("bizi-spades-8", 8, "spades");
  assert.equal(hasCardEffect(attacker, "bizi-optimization-doctrine"), true);
  state.players[1].hand = [attacker, { id: "pay", value: 8, suit: "clubs" }];

  const result = engine.applyCommand(state, {
    type: "declareHandAttack",
    player: 1,
    attackerCardId: attacker.id,
    paymentCardIds: ["pay"]
  });

  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.handAttacks[0].effectiveValue, 10);
  assert.equal(result.state.players[1].accelerationCounters, 1);
});

test("Iterative Design prepares a bonus for the next Bizi attack", () => {
  const state = match();
  state.players[1].turnData.previousPlayedValue = 7;
  const attacker = card("bizi-hearts-8", 8, "hearts");
  state.players[1].hand = [attacker, { id: "pay", value: 8, suit: "clubs" }];

  const result = engine.applyCommand(state, {
    type: "declareHandAttack",
    player: 1,
    attackerCardId: attacker.id,
    paymentCardIds: ["pay"]
  });

  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.handAttacks[0].effectiveValue, 9);
  assert.equal(result.state.players[1].turnData.biziIterativeBonus, 1);
});

test("a developed Load-Bearing Frame reinforces a lane block", () => {
  let state = match(2);
  const attacker = { id: "enemy", name: "Enemy", factionId: "rumin", type: "servitor", value: 10, suit: "clubs" };
  state.lanes[0].facedown[2] = attacker;
  state.players[2].hand = [{ id: "attack-pay", value: 10, suit: "spades" }];
  let result = engine.applyCommand(state, {
    type: "declareLaneAttack", player: 2, laneIndex: 0, paymentCardIds: ["attack-pay"]
  });
  assert.equal(result.accepted, true, result.rejectionReason);

  state = result.state;
  const blocker = card("bizi-diamonds-8", 8, "diamonds");
  state.lanes[0].facedown[1] = blocker;
  state.players[1].hand = [{ id: "block-pay", value: 8, suit: "hearts" }];
  result = engine.applyCommand(state, {
    type: "declareLaneBlock", player: 1, laneIndex: 0, paymentCardIds: ["block-pay"]
  });

  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.lanes[0].attack.block[0].effectiveValue, 9);
  assert.equal(result.state.lanes[0].attack.block[0].preventDamage, 1);
});

test("Bizi face cards have signature effects instead of printed value only", () => {
  const cards = [
    ["bizi-clockwork-envoy", "servitor"],
    ["bizi-foundry-savant", "servitor"],
    ["bizi-prime-artificer", "servitor"],
    ["bizi-living-engine", "contraption"]
  ];
  for (const [id, type] of cards) {
    const effect = defaultCardEffect(id);
    assert.equal(effect.version, 2);
    assert.equal(hasCardEffect({ factionId: "bizi", type, effect }, "bizi-face-card"), true);
  }
});
