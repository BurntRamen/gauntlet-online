const test = require("node:test");
const assert = require("node:assert/strict");
const duel = require("../../shared/duel-rules");
const { COLLECTION_CARDS } = require("../gameContent");

const printed = (definitionId, id = definitionId) => ({
  ...COLLECTION_CARDS.find(card => card.id === definitionId),
  definitionId,
  id
});
const pitch = (id, value = 14) => ({ id, value, rank: value, suit: "hearts", type: "standard" });
const supportState = laneIndex => ({
  version: "gauntlet.support.v1",
  laneIndex,
  duration: "until-text-removes",
  charges: null,
  discardCondition: "explicit-removal-only",
  permission: "paid-support",
  exhausted: false
});

function match(startingPriority = 1) {
  return duel.createMatch({
    seed: "rumin-persistent-armaments",
    startingPriority,
    gameMode: "factions",
    factions: { 1: "rumin", 2: "sheen" }
  }).state;
}

test("a persistent Armament activates only for a Servitor in its lane and exhausts instead of discarding", () => {
  const game = match();
  const servitor = printed("rumin-senate-vault-guard", "legionary");
  const armament = printed("rumin-rumie-vault-shield", "legionary-kit");
  armament.supportState = supportState(0);
  game.lanes[0].facedown[1] = servitor;
  game.lanes[0].support[1] = armament;
  game.players[1].hand = [pitch("pay", 8)];

  const action = duel.getLegalActions(game, 1).find(entry => entry.type === "declareLaneAttack" && entry.laneIndex === 0);
  assert.ok(action.optionalEffects.find(effect => effect.id === "arm-rumin-weapons").cardIds.includes(armament.id));
  const result = duel.applyCommand(game, {
    type: "declareLaneAttack",
    player: 1,
    laneIndex: 0,
    paymentCardIds: ["pay"],
    armWeaponCardIds: [armament.id]
  });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.lanes[0].attack.effectiveValue, servitor.value + 2);
  assert.equal(result.state.lanes[0].support[1].id, armament.id);
  assert.equal(result.state.lanes[0].support[1].supportState.exhausted, true);
  assert.equal(result.state.players[1].discard.some(card => card.id === armament.id), false);
});

test("a lane blocker may activate a compatible Armament and exhausted Armaments are unavailable", () => {
  const game = match();
  const blocker = printed("rumin-senate-vault-guard", "blocker");
  const shield = printed("rumin-coin-scale-spear", "shield");
  shield.supportState = supportState(1);
  game.lanes[1].facedown[1] = blocker;
  game.lanes[1].support[1] = shield;
  game.lanes[1].attack = {
    id: "incoming",
    player: 2,
    targetPlayer: 1,
    source: "lane",
    sourceLane: 1,
    card: pitch("enemy", 3),
    effectiveValue: 3,
    block: [],
    attachedCards: []
  };
  game.priority = 1;
  game.players[1].hand = [pitch("pay", 8)];
  const result = duel.applyCommand(game, {
    type: "declareLaneBlock",
    player: 1,
    laneIndex: 1,
    paymentCardIds: ["pay"],
    armWeaponCardIds: [shield.id]
  });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.lanes[1].attack.block[0].effectiveValue, blocker.value + 2);
  assert.equal(result.state.lanes[1].support[1].supportState.exhausted, true);

  const exhausted = match();
  exhausted.lanes[0].facedown[1] = printed("rumin-senate-vault-guard", "next-blocker");
  const used = printed("rumin-rumie-vault-shield", "used-kit");
  used.supportState = { ...supportState(0), exhausted: true };
  exhausted.lanes[0].support[1] = used;
  assert.equal(duel.getLegalActions(exhausted, 1).find(entry => entry.type === "declareLaneAttack" && entry.laneIndex === 0)
    .optionalEffects.some(effect => effect.id === "arm-rumin-weapons"), false);
});

test("playing a new Rumin Armament replaces the old one in that lane", () => {
  const game = match();
  const oldArmament = printed("rumin-rumie-vault-shield", "old-kit");
  oldArmament.supportState = supportState(0);
  const replacement = printed("rumin-marble-market-tribune", "new-standard");
  game.lanes[0].support[1] = oldArmament;
  game.players[1].hand = [replacement, pitch("pay", 9)];
  const action = duel.getLegalActions(game, 1).find(entry => entry.type === "playSupport" && entry.cardId === replacement.id && entry.laneIndex === 0);
  assert.ok(action);
  const result = duel.applyCommand(game, duel.createCommandEnvelope(game, 1, {
    type: "playSupport",
    cardId: replacement.id,
    laneIndex: 0,
    paymentCardIds: ["pay"]
  }, "replace-armament"));
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.lanes[0].support[1].id, replacement.id);
  assert.ok(result.state.players[1].discard.some(card => card.id === oldArmament.id));
  assert.ok(result.animationEvents.some(event => event.type === "support.discarded" && event.reason === "armament-replaced"));
});

test("exhausted Armaments ready only when their controller receives starting priority", () => {
  let game = match(2);
  game.priority = 1;
  const armament = printed("rumin-rumie-vault-shield", "tired-kit");
  armament.supportState = { ...supportState(0), exhausted: true };
  game.lanes[0].support[1] = armament;
  game = duel.applyCommand(game, { type: "passPriority", player: 1 }).state;
  game = duel.applyCommand(game, { type: "passPriority", player: 2 }).state;
  for (let step = 0; step < 6; step += 1) {
    game = duel.applyCommand(game, {
      type: "skipPlacement",
      player: duel.currentPlacementPlayer(game),
      laneIndex: game.endPlacementLaneIndex
    }).state;
  }
  assert.equal(game.startingPriorityThisTurn, 1);
  assert.equal(game.lanes[0].support[1].supportState.exhausted, false);
});
