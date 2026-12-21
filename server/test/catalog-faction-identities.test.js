const test = require("node:test");
const assert = require("node:assert/strict");

const engine = require("../../shared/duel-rules");
const { defaultCardEffect, hasCardEffect } = require("../../shared/duel-rules/effectRegistry");

function catalogCard(id, value, suit) {
  const specialSupport = value === 12;
  const factionId = id.split("-")[0];
  return {
    id: `instance-${id}`,
    definitionId: id,
    gameplayCardId: id,
    name: id,
    factionId,
    type: specialSupport && factionId === "voltari"
      ? "conduit"
      : specialSupport && factionId === "xendra"
        ? "nightmare"
        : specialSupport && factionId === "morphlings"
          ? "biomorph"
          : "servitor",
    value,
    suit,
    effect: defaultCardEffect(id)
  };
}

test("full-catalog faction cards resolve their printed suit identity in combat", () => {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.mercaw, 2: engine.FACTION_PROFILES.rumin } }).state;
  const attacker = catalogCard("mercaw-spades-2", 2, "spades");
  assert.equal(hasCardEffect(attacker, "catalog-faction-identity"), true);
  state.players[1].turnData.attacksDeclaredThisTurn = 1;
  state.players[1].turnData.previousAttackSuit = "hearts";
  state.players[1].hand = [attacker, { id: "payment", value: 14, suit: "hearts" }];

  const result = engine.applyCommand(state, {
    type: "declareHandAttack",
    player: 1,
    attackerCardId: attacker.id,
    paymentCardIds: ["payment"]
  });

  assert.equal(result.accepted, true);
  assert.equal(result.state.handAttacks[0].effectiveValue, 3);
});

test("Voltari cards generate and spend persistent Charge instead of receiving automatic suit pumps", () => {
  let state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.voltari, 2: engine.FACTION_PROFILES.rumin } }).state;
  state.players[1].turnData.attacksDeclaredThisTurn = 1;
  state.players[1].turnData.previousAttackSuit = "hearts";
  const generator = catalogCard("voltari-spades-2", 2, "spades");
  state.players[1].hand = [generator, { id: "pay-a", value: 14, suit: "clubs" }];
  let result = engine.applyCommand(state, { type: "declareHandAttack", player: 1, attackerCardId: generator.id, paymentCardIds: ["pay-a"] });
  assert.equal(result.accepted, true);
  assert.equal(result.state.players[1].chargeCounters, 1);
  assert.equal(result.state.handAttacks[0].effectiveValue, 3);

  state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.voltari, 2: engine.FACTION_PROFILES.rumin } }).state;
  state.players[1].chargeCounters = 1;
  state.players[1].turnData.attacksDeclaredThisTurn = 1;
  state.players[1].turnData.previousAttackSuit = "hearts";
  const discharge = catalogCard("voltari-spades-6", 6, "spades");
  state.players[1].hand = [discharge, { id: "pay-b", value: 14, suit: "clubs" }];
  result = engine.applyCommand(state, { type: "declareHandAttack", player: 1, attackerCardId: discharge.id, paymentCardIds: ["pay-b"] });
  assert.equal(result.accepted, true);
  assert.equal(result.state.players[1].chargeCounters, 0);
  assert.equal(result.state.handAttacks[0].effectiveValue, 9);
});

test("Voltari retain one high-impact Queen Conduit cycle instead of twelve dead combat draws", () => {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.voltari, 2: engine.FACTION_PROFILES.rumin } }).state;
  const conduit = catalogCard("voltari-diamonds-queen", 12, "diamonds");
  state.players[1].hand = [conduit, { id: "pay", value: 14, suit: "clubs" }];
  const command = engine.createCommandEnvelope(state, 1, { type: "playSupport", cardId: conduit.id, laneIndex: 0, paymentCardIds: ["pay"] });
  const result = engine.applyCommand(state, command);
  assert.equal(result.accepted, true);
  assert.equal(result.state.players[1].chargeCounters, 3);
  assert.equal(result.state.lanes[0].support[1].type, "conduit");
});

test("Xen’Dra spend Insanity for non-pump suit effects", () => {
  let state = engine.createMatch({ gameMode: "factions", startingPriority: 2,
    factions: { 1: engine.FACTION_PROFILES.xendra, 2: engine.FACTION_PROFILES.rumin } }).state;
  const attacker = { id: "attacker", name: "Attacker", factionId: "rumin", type: "servitor", value: 5, suit: "hearts" };
  state.players[2].hand = [attacker, { id: "attack-pay", value: 14, suit: "clubs" }];
  let result = engine.applyCommand(state, { type: "declareHandAttack", player: 2, attackerCardId: attacker.id, paymentCardIds: ["attack-pay"] });
  assert.equal(result.accepted, true);
  state = result.state;
  state.players[1].insanityCounters = 1;
  const mirror = catalogCard("xendra-hearts-6", 6, "hearts");
  state.players[1].hand = [mirror, { id: "block-pay", value: 14, suit: "spades" }];
  result = engine.applyCommand(state, { type: "declareHandBlock", player: 1, blockerCardIds: [mirror.id], paymentCardIds: ["block-pay"] });
  assert.equal(result.accepted, true);
  assert.equal(result.state.players[1].insanityCounters, 0);
  assert.equal(result.state.handAttacks[0].block[0].preventDamage, 3);
});

test("The Continuants build persistent Continuity and cohere without losing their identity", () => {
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: { 1: engine.FACTION_PROFILES.morphlings, 2: engine.FACTION_PROFILES.rumin } }).state;
  state.players[1].continuityCounters = 5;
  state.players[1].life = 17;
  const biomorph = catalogCard("morphlings-spades-queen", 12, "spades");
  state.players[1].hand = [biomorph, { id: "pay", value: 14, suit: "clubs" }];

  const command = engine.createCommandEnvelope(state, 1, {
    type: "playSupport",
    cardId: biomorph.id,
    laneIndex: 0,
    paymentCardIds: ["pay"]
  });
  const result = engine.applyCommand(state, command);

  assert.equal(result.accepted, true);
  assert.equal(result.state.lanes[0].support[1].type, "biomorph");
  assert.equal(result.state.players[1].continuityCounters, 2);
  assert.equal(result.state.players[1].life, 18);
  assert.equal(result.state.players[1].turnData.alienEndTurnDraws, 1);
});

test("alien 10s and Aces remain combat cards while only Queens occupy support slots", () => {
  for (const factionId of ["voltari", "xendra", "morphlings"]) {
    assert.equal(catalogCard(`${factionId}-spades-10`, 10, "spades").type, "servitor");
    assert.notEqual(catalogCard(`${factionId}-spades-queen`, 12, "spades").type, "servitor");
    assert.equal(catalogCard(`${factionId}-spades-ace`, 14, "spades").type, "servitor");
  }
});

test("support-heavy early catalogs receive a +2 completion-card doctrine", () => {
  for (const factionId of ["rumin", "sheen", "zynarth", "astral-vanguard"]) {
    const effect = defaultCardEffect(`${factionId}-spades-2`);
    assert.equal(effect.parameters.bonus, 2, factionId);
  }
});

test("default authored rules round-trip their original game effects across the catalog", () => {
  const registry = require("../../shared/duel-rules/effectRegistry");
  const cards = require("../gameContent").getPublicGameContent().cards;
  let converted = 0;
  for (const card of cards) {
    const original = registry.defaultCardEffect(card.id);
    const editable = registry.authoredEffect(original);
    assert.ok(Array.isArray(editable.modules), card.id);
    converted++;
    assert.ok(registry.validateCardEffect(editable, card), card.id);
    assert.deepEqual(registry.runtimeEffect(editable), original, card.id);
  }
  assert.equal(converted, cards.length);
  assert.equal(converted, 1218);
});

test("editing a trigger and amount changes a card's actual combat resolution", () => {
  const registry = require("../../shared/duel-rules/effectRegistry");
  const original = catalogCard("mercaw-spades-2", 2, "spades");
  const editable = registry.authoredEffect(original.effect);
  editable.modules[0].when = "hand_attack";
  editable.modules[0].operations[0].amount = 4;
  const state = engine.createMatch({ gameMode: "factions", startingPriority: 1,
    factions: {1:engine.FACTION_PROFILES.mercaw, 2:engine.FACTION_PROFILES.rumin} }).state;
  state.players[1].turnData.attacksDeclaredThisTurn = 1;
  state.players[1].hand = [{...original, effect:registry.runtimeEffect(editable)}, {id:"payment",value:14,suit:"hearts"}];
  const result = engine.applyCommand(state, {type:"declareHandAttack",player:1,attackerCardId:original.id,paymentCardIds:["payment"]});
  assert.equal(result.accepted, true);
  assert.equal(result.state.handAttacks[0].effectiveValue, 6);
  assert.equal(original.effect.parameters.bonus, 1);
  editable.modules[0].operations[0].amount = 999;
  assert.equal(registry.validateCardEffect(editable, original), false);
});

test("every specialist operand survives editing, validation and match capture", () => {
  const registry = require("../../shared/duel-rules/effectRegistry");
  const specialist = require("../../shared/duel-rules/specialistRules");
  for (const def of registry.cardEffectDefinitions().filter(d => specialist.parametersFor(d.id))) {
    const card = {factionId:def.factionId, type:def.cardType};
    const original = registry.authoredEffect(registry.defaultCardEffect(def.legacyCardId));
    for (const [index, operand] of original.modules.entries()) {
      const edited = structuredClone(original);
      const {min, max} = specialist.bounds(operand.operation);
      const next = operand.amount === max ? min : max;
      edited.modules[index].amount = next;
      assert.ok(registry.validateCardEffect(edited, card), def.id);
      const runtime = registry.runtimeEffect(edited);
      assert.equal(registry.cardParameter({...card, effect:runtime}, operand.operation), next, def.id);
      assert.deepEqual(registry.authoredEffect(runtime), edited, def.id);
      edited.modules[index].amount = max + 1;
      assert.equal(registry.validateCardEffect(edited, card), false, def.id);
    }
  }
});

test("a specialist attack, its payment card and delayed draw use independently edited amounts", () => {
  const registry = require("../../shared/duel-rules/effectRegistry");
  const {COLLECTION_CARDS} = require("../gameContent");
  function edit(id, amount) {
    const card = COLLECTION_CARDS.find(c => c.id === id);
    const effect = registry.authoredEffect(registry.defaultCardEffect(id));
    effect.modules[0].amount = amount;
    return {...card, id, definitionId:id, effect:registry.runtimeEffect(effect)};
  }
  for (const [id, amount] of [["neutral-officer",4], ["neutral-strategist",3]]) {
    const state = engine.createMatch({gameMode:"factions", startingPriority:1,
      factions:{1:engine.FACTION_PROFILES.rumin, 2:engine.FACTION_PROFILES.sheen}}).state;
    const attacker = edit(id, amount), payment = edit("neutral-think",5);
    state.players[1].hand = [attacker, payment];
    const result = engine.applyCommand(state,{type:"declareHandAttack",player:1,attackerCardId:id,paymentCardIds:[payment.id]});
    assert.equal(result.accepted,true,result.rejectionReason);
    const attack = result.state.handAttacks[0];
    assert.equal(attack.payment.total, payment.value + 5);
    if (id === "neutral-officer") assert.equal(attack.effectiveValue,attacker.value + 4);
    else assert.equal(result.state.players[1].turnData.neutralEndTurnDraws,3);
  }
});
