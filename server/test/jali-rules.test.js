const test = require("node:test");
const assert = require("node:assert/strict");
const { createMatch, applyCommand, getLegalActions, projectForPerspective } = require("../../shared/duel-rules");
const { getFactionById } = require("../gameContent");

const card = (id, value, suit = "♥") => ({ id, value, rank: String(value), suit });

function state() {
  const game = createMatch({ gameMode: "factions", seed: "jali-test", factions: { 1: "jali", 2: "rumin" } }).state;
  game.players[1].faction = getFactionById("jali", "basho");
  game.priority = 1;
  game.players[1].hand = [card("attack", 3), card("pay1", 2), card("pay2", 2, "♣"), card("reserve", 7, "♦")];
  return game;
}

function command(game, player, type, extra = {}) {
  const result = applyCommand(game, { type, player, ...extra });
  assert.equal(result.accepted, true, result.rejectionReason);
  return result.state;
}

test("Watane requires two Revenants and buffs a card with printed value at least 6", () => {
  let game = state();
  game = command(game, 1, "declareHandAttack", { cardId: "attack", paymentCardIds: ["pay1", "pay2"] });
  game.players[2].hand = [card("block", 4), card("payment", 6)];
  game = command(game, 2, "declareHandBlock", { blockerCardIds: ["block"], paymentCardIds: ["payment"] });
  game = command(game, 1, "passPriority");
  assert.equal(game.players[1].revenants, 1);
  assert.equal(game.players[1].turnData.jaliRevenantCreated, true);

  game.priority = 1;
  assert.equal(getLegalActions(game, 1).some((action) => action.abilityId === "jali:watane:reserve"), false);
  game.lanes.forEach((lane, index) => { lane.facedown[1] = card("formation-" + index, index + 3); });
  game = command(game, 1, "useFactionAbility", { abilityId: "jali:basho" });
  assert.equal(game.players[1].revenants, 2);
  assert.equal(getLegalActions(game, 1).some((action) => action.abilityId === "jali:watane:formation-2"), false);
  game = command(game, 1, "useFactionAbility", { abilityId: "jali:watane:reserve" });
  assert.equal(game.players[1].revenants, 0);
  assert.equal(game.players[1].hand.find((entry) => entry.id === "reserve").temporaryValueBonus, 2);
});

test("Basho reveals a complete three-lane formation and creates one Revenant", () => {
  let game = state();
  game.lanes.forEach((lane, index) => { lane.facedown[1] = card(`formation-${index}`, index + 3); });
  const before = projectForPerspective(game, 2);
  assert.equal(before.lanes[0].facedown[1].hidden, true);

  game = command(game, 1, "useFactionAbility", { abilityId: "jali:basho" });
  assert.equal(game.players[1].revenants, 1);
  assert.equal(game.lanes.every((lane) => lane.facedown[1].revealed), true);
  assert.equal(getLegalActions(game, 1).some((action) => action.abilityId === "jali:basho"), false);

  const after = projectForPerspective(game, 2);
  assert.equal(after.lanes[0].facedown[1].id, "formation-0");
  assert.equal(after.lanes[0].facedown[1].hidden, undefined);
});

test("Katana prepares one low-value card per turn after a Revenant is created", () => {
  let game = state();
  game.players[1].turnData.jaliRevenantCreated = true;
  game.players[1].hand.push(card("high", 9));
  const eligible = getLegalActions(game, 1).map((action) => action.abilityId);
  assert(eligible.includes("jali:katana:reserve"));
  assert(eligible.includes("jali:katana:attack"));
  assert(!eligible.includes("jali:katana:high"));
  game = command(game, 1, "useFactionAbility", { abilityId: "jali:katana:reserve" });
  const reserve = game.players[1].hand.find((entry) => entry.id === "reserve");
  assert.equal(reserve.temporaryValueBonus, 1);
  assert.equal(getLegalActions(game, 1).some((action) => action.abilityId?.startsWith("jali:katana:")), false);
});
