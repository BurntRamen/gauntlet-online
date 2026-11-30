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
const shelterState = laneIndex => ({
  version: "gauntlet.support.v1",
  laneIndex,
  duration: "until-text-removes",
  charges: null,
  discardCondition: "explicit-removal-only",
  permission: "paid-support",
  exhausted: false,
  wiltCounters: 3
});

function match(startingPriority = 1) {
  return duel.createMatch({
    seed: "sheen-wilt-shelters",
    startingPriority,
    gameMode: "factions",
    factions: { 1: "sheen", 2: "rumin" }
  }).state;
}

function incomingLaneAttack(game, laneIndex = 0, value = 3) {
  game.lanes[laneIndex].attack = {
    id: "incoming",
    player: 2,
    targetPlayer: 1,
    source: "lane",
    sourceLane: laneIndex,
    card: pitch("enemy", value),
    effectiveValue: value,
    block: [],
    attachedCards: []
  };
  game.priority = 1;
}

function finishTurn(game) {
  let next = duel.applyCommand(game, { type: "passPriority", player: game.priority }).state;
  next = duel.applyCommand(next, { type: "passPriority", player: next.priority }).state;
  for (let step = 0; step < 6; step += 1) {
    next = duel.applyCommand(next, {
      type: "skipPlacement",
      player: duel.currentPlacementPlayer(next),
      laneIndex: next.endPlacementLaneIndex
    }).state;
  }
  return next;
}

test("Verdant Canopy supports only a Servitor blocking from its lane and exhausts", () => {
  const game = match();
  const blocker = printed("sheen-seedwall-acolyte", "blocker");
  const refuge = printed("sheen-beli-canopy-shield", "refuge");
  refuge.supportState = shelterState(0);
  game.lanes[0].facedown[1] = blocker;
  game.lanes[0].support[1] = refuge;
  game.players[1].hand = [pitch("pay", 8)];
  incomingLaneAttack(game);

  const result = duel.applyCommand(game, {
    type: "declareLaneBlock",
    player: 1,
    laneIndex: 0,
    paymentCardIds: ["pay"]
  });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.ok(result.state.lanes[0].attack.block[0].notes.includes("Verdant Canopy exhausted +2"));
  assert.equal(result.state.lanes[0].support[1].supportState.exhausted, true);
  assert.equal(result.state.lanes[0].support[1].supportState.wiltCounters, 3);
});

test("Greenhouse Guardian receives its bonus only beside a face-up Shelter", () => {
  const game = match();
  const guardian = printed("sheen-living-bark-guard", "guardian");
  const shelter = printed("sheen-harmony-ward", "boughs");
  shelter.supportState = shelterState(1);
  game.lanes[1].facedown[1] = guardian;
  game.lanes[1].support[1] = shelter;
  game.players[1].hand = [pitch("pay", 8)];
  incomingLaneAttack(game, 1);
  const result = duel.applyCommand(game, { type: "declareLaneBlock", player: 1, laneIndex: 1, paymentCardIds: ["pay"] });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.ok(result.state.lanes[1].attack.block[0].notes.includes("Greenhouse Guardian +2"));
});

test("Meditation Retreat heals, exhausts, and does not leave its Support Zone", () => {
  const game = match();
  const blocker = printed("sheen-seedwall-acolyte", "blocker");
  const hall = printed("sheen-tangs-patient-hand", "hall");
  hall.supportState = shelterState(2);
  game.lanes[2].facedown[1] = blocker;
  game.lanes[2].support[1] = hall;
  game.players[1].hand = [pitch("pay", 8)];
  const life = game.players[1].life;
  incomingLaneAttack(game, 2);
  const result = duel.applyCommand(game, { type: "declareLaneBlock", player: 1, laneIndex: 2, paymentCardIds: ["pay"] });
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.players[1].life, life + 2);
  assert.equal(result.state.lanes[2].support[1].id, hall.id);
  assert.equal(result.state.lanes[2].support[1].supportState.exhausted, true);
});

test("Entwined Thicket readies the next Servitor attack after the second block", () => {
  const game = match();
  const blocker = printed("sheen-seedwall-acolyte", "blocker");
  const thicket = printed("sheen-beli-vinebinder", "thicket");
  thicket.supportState = shelterState(2);
  game.lanes[0].facedown[1] = blocker;
  game.lanes[2].support[1] = thicket;
  game.players[1].turnData.blocksDeclaredThisTurn = 1;
  game.players[1].hand = [pitch("pay", 8)];
  incomingLaneAttack(game, 0);

  const result = duel.applyCommand(game, {
    type: "declareLaneBlock", player: 1, laneIndex: 0, paymentCardIds: ["pay"]
  });

  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.players[1].turnData.sheenNextServitorAttackBonus, 2);
  assert.ok(result.state.lanes[0].attack.block[0].notes.includes("Entwined Thicket readied next Servitor attack +2"));
});

test("a new Sheen Shelter replaces the old Shelter in that lane", () => {
  const game = match();
  const oldShelter = printed("sheen-harmony-ward", "old-shelter");
  oldShelter.supportState = shelterState(0);
  const replacement = printed("sheen-tangs-patient-hand", "new-shelter");
  game.lanes[0].support[1] = oldShelter;
  game.players[1].hand = [replacement, pitch("pay", 9)];
  const result = duel.applyCommand(game, duel.createCommandEnvelope(game, 1, {
    type: "playSupport", cardId: replacement.id, laneIndex: 0, paymentCardIds: ["pay"]
  }, "replace-shelter"));
  assert.equal(result.accepted, true, result.rejectionReason);
  assert.equal(result.state.lanes[0].support[1].id, replacement.id);
  assert.ok(result.state.players[1].discard.some(card => card.id === oldShelter.id));
  assert.ok(result.animationEvents.some(event => event.type === "support.discarded" && event.reason === "shelter-replaced"));
});

test("Wilt removes one counter on the controller's starting priority and discards at zero", () => {
  let game = match(2);
  const shelter = printed("sheen-harmony-ward", "seasonal-shelter");
  shelter.supportState = shelterState(0);
  game.lanes[0].support[1] = shelter;
  for (const expected of [2, 1]) {
    game = finishTurn(game);
    assert.equal(game.startingPriorityThisTurn, 1);
    assert.equal(game.lanes[0].support[1].supportState.wiltCounters, expected);
    game = finishTurn(game);
    assert.equal(game.startingPriorityThisTurn, 2);
  }
  game = finishTurn(game);
  assert.equal(game.startingPriorityThisTurn, 1);
  assert.equal(game.lanes[0].support[1], null);
  assert.ok(game.players[1].discard.some(card => card.id === shelter.id));
});
