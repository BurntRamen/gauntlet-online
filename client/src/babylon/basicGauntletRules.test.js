const {
  FACTION_PROFILES,
  HAND_SIZE,
  STARTING_LIFE,
  applyCommand,
  createCommandEnvelope,
  createMatch,
  createStandardDeck,
  currentPlacementPlayer,
  getLegalActions,
  projectForPerspective
} = require("@gauntlet/duel-rules");

function drawOrderedDeck(player, values) {
  const deck = createStandardDeck(player);
  const chosen = [];
  values.forEach((value) => {
    const index = deck.findIndex((card) => card.value === value);
    if (index < 0) throw new Error(`No remaining ${value} in test deck.`);
    chosen.push(deck.splice(index, 1)[0]);
  });
  return [...deck, ...chosen.reverse()];
}

function setup(options = {}) {
  return createMatch({
    seed: "rules-test",
    startingPriority: options.startingPriority || 1,
    playerNames: { 1: "One", 2: "Two" },
    decks: {
      1: options.p1 || drawOrderedDeck(1, [2, 3, 4, 5, 6, 7, 8, 9]),
      2: options.p2 || drawOrderedDeck(2, [2, 3, 5, 6, 7, 8, 9, 10])
    }
  }).state;
}

function setupFaction(playerOneFaction = "rumin", playerTwoFaction = "sheen") {
  return createMatch({
    seed: "faction-rules-test",
    startingPriority: 1,
    gameMode: "factions",
    factions: {
      1: FACTION_PROFILES[playerOneFaction],
      2: FACTION_PROFILES[playerTwoFaction]
    },
    decks: {
      1: drawOrderedDeck(1, [2, 3, 4, 5, 6, 7, 8, 9]),
      2: drawOrderedDeck(2, [2, 3, 5, 6, 7, 8, 9, 10])
    }
  }).state;
}

function accepted(state, command) {
  const result = applyCommand(state, command);
  expect(result.accepted).toBe(true);
  return result.state;
}

function handAttack(state, player, attackerIndex = 0, paymentIndexes = [1]) {
  const hand = state.players[player].hand;
  return applyCommand(state, {
    type: "declareHandAttack",
    player,
    attackerCardId: hand[attackerIndex].id,
    paymentCardIds: paymentIndexes.map((index) => hand[index].id)
  });
}

function enterPlacement(state) {
  state = accepted(state, { type: "passPriority", player: state.priority });
  state = accepted(state, { type: "passPriority", player: state.priority });
  expect(state.phase).toBe("end");
  return state;
}

function finishPlacementWithSkips(state) {
  while (state.phase === "end") {
    state = accepted(state, {
      type: "skipPlacement",
      player: currentPlacementPlayer(state),
      laneIndex: state.endPlacementLaneIndex
    });
  }
  return state;
}

test("ends in a draw when neither positive-life player has another playable combat card", () => {
  let state = setup();
  for (const player of [1, 2]) {
    state.players[player].hand = [];
    state.players[player].deck = [];
  }
  state.lanes.forEach((lane) => {
    lane.facedown = { 1: null, 2: null };
  });

  state = accepted(state, { type: "passPriority", player: 1 });
  state = accepted(state, { type: "passPriority", player: 2 });

  expect(state.phase).toBe("gameOver");
  expect(state.winner).toBeNull();
  expect(state.message).toMatch(/neither player can make another play/i);
  expect(state.lastEvents).toEqual(expect.arrayContaining([
    expect.objectContaining({ type: "match.ended", winner: null, reason: "no_legal_play" })
  ]));
});

function prepareLaneOne(state) {
  state = enterPlacement(state);
  const p1Card = state.players[1].hand[0];
  state = accepted(state, { type: "placeFacedown", player: 1, laneIndex: 0, cardId: p1Card.id });
  const p2Card = state.players[2].hand[0];
  state = accepted(state, { type: "placeFacedown", player: 2, laneIndex: 0, cardId: p2Card.id });
  state = finishPlacementWithSkips(state);
  return state;
}

function makeConstructed(card, definitionId, overrides = {}) {
  Object.assign(card, {
    definitionId,
    name: overrides.name || definitionId,
    factionId: overrides.factionId || definitionId.split("-")[0],
    type: overrides.type || "unit",
    ...overrides
  });
  return card;
}

function constructedAttackScenario({
  faction,
  definitionId,
  source = "hand",
  configure = () => {},
  command = {}
}) {
  const state = setupFaction(faction, faction === "rumin" ? "sheen" : "rumin");
  const attacker = state.players[1].hand[0];
  const payment = state.players[1].hand[1];
  attacker.value = 4;
  attacker.rank = "4";
  payment.value = 10;
  payment.rank = "10";
  makeConstructed(attacker, definitionId);
  configure(state, attacker, payment);
  if (source === "lane") {
    state.players[1].hand = state.players[1].hand.filter((card) => card.id !== attacker.id);
    state.lanes[0].facedown[1] = attacker;
  }
  const semanticCommand = {
    type: source === "lane" ? "declareLaneAttack" : "declareHandAttack",
    player: 1,
    ...(source === "lane" ? { laneIndex: 0 } : { cardId: attacker.id }),
    paymentCardIds: [payment.id],
    ...command
  };
  const result = applyCommand(state, semanticCommand);
  const replay = applyCommand(JSON.parse(JSON.stringify(state)), semanticCommand);
  expect(result.accepted).toBe(true);
  expect(replay).toEqual(result);
  return {
    state: result.state,
    attack: source === "lane" ? result.state.lanes[0].attack : result.state.handAttacks[0],
    attacker,
    payment
  };
}

function constructedHandBlockScenario({ faction, definitionId, support = false, configure = () => {} }) {
  let state = setupFaction(faction === "rumin" ? "sheen" : "rumin", faction);
  const attacker = state.players[1].hand[0];
  const attackPayment = state.players[1].hand[1];
  attacker.value = 8;
  attacker.rank = "8";
  attackPayment.value = 10;
  attackPayment.rank = "10";
  state = accepted(state, {
    type: "declareHandAttack",
    player: 1,
    cardId: attacker.id,
    paymentCardIds: [attackPayment.id]
  });
  const blocker = state.players[2].hand[0];
  const blockPayment = state.players[2].hand[1];
  blocker.value = 4;
  blocker.rank = "4";
  blockPayment.value = 10;
  blockPayment.rank = "10";
  if (support) {
    const supportCard = state.players[2].hand[2];
    makeConstructed(supportCard, definitionId);
    state.players[2].hand = state.players[2].hand.filter((card) => card.id !== supportCard.id);
    state.lanes[0].support[2] = supportCard;
  } else {
    makeConstructed(blocker, definitionId);
  }
  configure(state, blocker, blockPayment);
  const semanticCommand = {
    type: "declareHandBlock",
    player: 2,
    attackId: state.handAttacks[0].id,
    blockerCardIds: [blocker.id],
    paymentCardIds: [blockPayment.id]
  };
  const result = applyCommand(state, semanticCommand);
  const replay = applyCommand(JSON.parse(JSON.stringify(state)), semanticCommand);
  expect(result.accepted).toBe(true);
  expect(replay).toEqual(result);
  return {
    state: result.state,
    block: result.state.handAttacks[0].block[0],
    blocker,
    payment: blockPayment
  };
}

describe("shared Basic Gauntlet simulator rules", () => {
  test("legacy v11 support cards use a separate lane slot and never become legal attackers", () => {
    const state = setupFaction("rumin", "sheen");
    state.rulesVersion = "gauntlet-duel-v11";
    const support = state.players[1].hand[0];
    const servitor = state.players[1].hand[1];
    makeConstructed(support, "rumin-coin-scale-spear", { type: "armament" });
    makeConstructed(servitor, "rumin-forum-ledger-runner", { type: "servitor" });
    state.phase = "end";
    state.endPlacementLaneIndex = 0;
    state.endPlacementFirstPlayer = 1;
    state.endPlacementStep = 0;
    const placed = applyCommand(state, {
      type: "placeFacedown",
      player: 1,
      laneIndex: 0,
      cardId: support.id
    });
    expect(placed.accepted).toBe(true);
    expect(placed.state.lanes[0].support[1].id).toBe(support.id);
    expect(placed.state.lanes[0].facedown[1]).toBeNull();

    placed.state.phase = "priority";
    placed.state.priority = 1;
    placed.state.priorityPassed = { 1: false, 2: false };
    const actions = getLegalActions(placed.state, 1);
    expect(actions.some((action) => action.type === "declareHandAttack" && action.cardId === support.id)).toBe(false);
    expect(actions.some((action) => action.type === "declareHandAttack" && action.cardId === servitor.id)).toBe(true);
  });

  test("starts at 42 life and deals eight cards to each player", () => {
    const state = setup();
    expect(state.players[1].life).toBe(STARTING_LIFE);
    expect(state.players[2].life).toBe(STARTING_LIFE);
    expect(state.players[1].hand).toHaveLength(HAND_SIZE);
    expect(state.players[2].hand).toHaveLength(HAND_SIZE);
  });

  test("accepts command envelopes and rejects stale revisions", () => {
    let state = setup();
    const first = createCommandEnvelope(state, 1, { type: "passPriority" }, "command-1");
    const acceptedResult = applyCommand(state, first);
    expect(acceptedResult.accepted).toBe(true);
    expect(acceptedResult.commandId).toBe("command-1");
    expect(acceptedResult.revision).toBe(1);
    state = acceptedResult.state;

    const staleResult = applyCommand(state, {
      commandId: "command-stale",
      baseRevision: 0,
      actorPlayerId: 2,
      command: { type: "passPriority" }
    });
    expect(staleResult.accepted).toBe(false);
    expect(staleResult.rejection).toEqual(expect.objectContaining({
      code: "STALE_REVISION"
    }));
    expect(staleResult.revision).toBe(1);
  });

  test("completes a hand attack with sufficient payment", () => {
    const result = handAttack(setup(), 1);
    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks).toHaveLength(1);
    expect(result.state.handAttacks[0].payment.total).toBe(3);
  });

  test("rejects a hand attack with insufficient payment", () => {
    const state = setup();
    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      attackerCardId: state.players[1].hand[4].id,
      paymentCardIds: [state.players[1].hand[0].id]
    });
    expect(result.accepted).toBe(false);
    expect(result.rejectionReason).toMatch(/Need 6 payment/);
    expect(result.state).toBe(state);
  });

  test("creates a hand attack with no lane assignment", () => {
    const result = handAttack(setup(), 1);
    const attack = result.state.handAttacks[0];
    expect(attack.source).toBe("hand");
    expect(attack.sourceLane).toBeNull();
    expect(result.state.lanes.every((lane) => lane.attack === null)).toBe(true);
  });

  test("blocks a hand attack with exactly one hand card", () => {
    let state = handAttack(setup(), 1).state;
    const defenderHand = state.players[2].hand;
    const blockerIds = [defenderHand[0].id];
    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: blockerIds,
      paymentCardIds: [defenderHand[2].id]
    });
    expect(result.accepted).toBe(true);
    expect(result.animationEvents.some((event) => event.type === "block.declared")).toBe(true);
    expect(result.state.handAttacks).toHaveLength(0);
    expect(result.state.players[2].discard.map((card) => card.id)).toEqual(expect.arrayContaining(blockerIds));
  });

  test("declining a hand block applies damage", () => {
    let state = handAttack(setup(), 1).state;
    state = accepted(state, { type: "declineBlock", player: 2, attackId: state.handAttacks[0].id });
    expect(state.players[2].life).toBe(40);
    expect(state.handAttacks).toHaveLength(0);
    expect(state.priority).toBe(2);
  });

  test("keeps a lane attack associated with its source lane", () => {
    let state = prepareLaneOne(setup());
    const attacker = state.lanes[0].facedown[2];
    const payment = state.players[2].hand.find((card) => card.value >= attacker.value);
    state = accepted(state, {
      type: "declareLaneAttack",
      player: 2,
      laneIndex: 0,
      paymentCardIds: [payment.id]
    });
    expect(state.lanes[0].attack.source).toBe("lane");
    expect(state.lanes[0].attack.sourceLane).toBe(0);
    expect(state.handAttacks).toHaveLength(0);
  });

  test("only allows the corresponding same-lane blocker", () => {
    let state = prepareLaneOne(setup());
    const attacker = state.lanes[0].facedown[2];
    const payment = state.players[2].hand.find((card) => card.value >= attacker.value);
    state = accepted(state, { type: "declareLaneAttack", player: 2, laneIndex: 0, paymentCardIds: [payment.id] });
    const wrong = applyCommand(state, {
      type: "declareLaneBlock",
      player: 1,
      laneIndex: 1,
      paymentCardIds: []
    });
    expect(wrong.accepted).toBe(false);
    expect(wrong.rejectionReason).toMatch(/attacked lane/);
  });

  test("discards payment cards exactly once", () => {
    const state = setup();
    const attackerId = state.players[1].hand[0].id;
    const paymentId = state.players[1].hand[1].id;
    const result = handAttack(state, 1);
    expect(result.state.players[1].hand.some((card) => card.id === attackerId)).toBe(false);
    expect(result.state.players[1].hand.some((card) => card.id === paymentId)).toBe(false);
    expect(result.state.players[1].discard.filter((card) => card.id === paymentId)).toHaveLength(1);
  });

  test("advances pass-pass into end placement", () => {
    let state = setup();
    state = accepted(state, { type: "passPriority", player: 1 });
    expect(state.priority).toBe(2);
    state = accepted(state, { type: "passPriority", player: 2 });
    expect(state.phase).toBe("end");
    expect(state.endPlacementLaneIndex).toBe(0);
  });

  test("uses starting-priority player first in every lane", () => {
    let state = enterPlacement(setup());
    const actors = [];
    const lanes = [];
    while (state.phase === "end") {
      actors.push(currentPlacementPlayer(state));
      lanes.push(state.endPlacementLaneIndex);
      state = accepted(state, {
        type: "skipPlacement",
        player: currentPlacementPlayer(state),
        laneIndex: state.endPlacementLaneIndex
      });
    }
    expect(actors).toEqual([1, 2, 1, 2, 1, 2]);
    expect(lanes).toEqual([0, 0, 1, 1, 2, 2]);
  });

  test("supports skipping placement without replacing an occupied lane", () => {
    let state = enterPlacement(setup());
    const existing = state.players[1].hand[0];
    state.lanes[0].facedown[1] = existing;
    state.players[1].hand = state.players[1].hand.filter((card) => card.id !== existing.id);
    state = accepted(state, { type: "skipPlacement", player: 1, laneIndex: 0 });
    expect(state.lanes[0].facedown[1].id).toBe(existing.id);
  });

  test("draws each player back to eight after placement", () => {
    let state = setup();
    state.players[1].hand.splice(0, 3);
    state.players[2].hand.splice(0, 2);
    state = finishPlacementWithSkips(enterPlacement(state));
    expect(state.players[1].hand).toHaveLength(8);
    expect(state.players[2].hand).toHaveLength(8);
  });

  test("rotates starting priority after the turn", () => {
    const state = finishPlacementWithSkips(enterPlacement(setup()));
    expect(state.turn).toBe(2);
    expect(state.startingPriorityThisTurn).toBe(2);
    expect(state.priority).toBe(2);
  });

  test("conceals hands and lane cards by perspective", () => {
    const state = setup();
    state.lanes[0].facedown[1] = state.players[1].hand.shift();
    state.lanes[0].facedown[2] = state.players[2].hand.shift();
    const p1 = projectForPerspective(state, 1);
    expect(p1.players[1].hand[0].value).toBeDefined();
    expect(p1.players[2].hand[0]).toEqual(expect.objectContaining({ hidden: true }));
    expect(p1.lanes[0].facedown[1].value).toBeDefined();
    expect(p1.lanes[0].facedown[2]).toEqual(expect.objectContaining({ hidden: true }));
  });

  test("resolves victory at the end-turn life check", () => {
    let state = setup();
    state.players[2].life = 2;
    state = handAttack(state, 1).state;
    state = accepted(state, { type: "declineBlock", player: 2, attackId: state.handAttacks[0].id });
    state = accepted(state, { type: "passPriority", player: 2 });
    state = accepted(state, { type: "passPriority", player: 1 });
    expect(state.phase).toBe("gameOver");
    expect(state.winner).toBe(1);
  });

  test("plays a deterministic legal match from initial deal to victory", () => {
    const p1Deck = drawOrderedDeck(1, [14, 13, 2, 14, 12, 3, 4, 5, 14, 13, 2]);
    let state = setup({ p1: p1Deck });

    function attackWithIndexes(attackerIndex, paymentIndexes) {
      const result = handAttack(state, 1, attackerIndex, paymentIndexes);
      expect(result.accepted).toBe(true);
      state = result.state;
      state = accepted(state, { type: "declineBlock", player: 2, attackId: state.handAttacks[0].id });
    }

    attackWithIndexes(0, [1, 2]);
    state = accepted(state, { type: "passPriority", player: 2 });
    attackWithIndexes(0, [1, 2]);
    state = accepted(state, { type: "passPriority", player: 2 });
    state = accepted(state, { type: "passPriority", player: 1 });
    state = finishPlacementWithSkips(state);
    state = accepted(state, { type: "passPriority", player: 2 });
    attackWithIndexes(2, [3, 4]);
    state = accepted(state, { type: "passPriority", player: 2 });
    state = accepted(state, { type: "passPriority", player: 1 });

    expect(state.phase).toBe("gameOver");
    expect(state.players[2].life).toBe(0);
    expect(state.winner).toBe(1);
    expect(state.actionHistory.some((entry) => /New deterministic match/.test(entry.label))).toBe(true);
  });

  test("applies deterministic Rumin consecutive-suit attack value", () => {
    let state = setupFaction("rumin", "sheen");
    let result = handAttack(state, 1, 0, [1]);
    expect(result.accepted).toBe(true);
    state = accepted(result.state, {
      type: "declineBlock",
      player: 2,
      attackId: result.state.handAttacks[0].id
    });
    state = accepted(state, { type: "passPriority", player: 1 });
    state = accepted(state, { type: "passPriority", player: 2 });
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.value >= 4 && card.id !== attacker.id);
    result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].effectiveValue).toBe(5);
    expect(result.state.handAttacks[0].notes).toContain("Rumie +1");
  });

  test("applies Kaiser's fourth-attack bonus", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const payments = state.players[1].hand.filter((card) => card.id !== attacker.id);
    state.players[1].turnData.attacksDeclaredThisTurn = 3;
    state.players[1].turnData.ruminMatchingSuitBonuses = 2;

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: payments.map((card) => card.id)
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].effectiveValue).toBe(attacker.value + 3);
    expect(result.state.handAttacks[0].notes).toContain("Kaiser +3");
  });

  test("applies Sheen block bonuses through authoritative combat events", () => {
    let state = setupFaction("rumin", "sheen");
    state = handAttack(state, 1, 0, [1]).state;
    const blocker = state.players[2].hand[0];
    const payment = state.players[2].hand.find((card) => card.id !== blocker.id && card.value >= blocker.value);
    let result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [payment.id]
    });
    expect(result.accepted).toBe(true);
    result = applyCommand(result.state, { type: "passPriority", player: 1 });
    expect(result.accepted).toBe(true);
    expect(result.animationEvents).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "damage.calculated", blockValue: blocker.value + 1 })
    ]));
  });

  test("applies Tang on the second block and readies Beli", () => {
    let state = setupFaction("rumin", "sheen");
    state = handAttack(state, 1, 0, [1]).state;
    state.players[2].turnData.blocksDeclaredThisTurn = 1;
    const blocker = state.players[2].hand[0];
    const payment = state.players[2].hand.find((card) => card.id !== blocker.id && card.value >= blocker.value);
    const lifeBefore = state.players[2].life;

    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[2].life).toBe(lifeBefore + 1);
    expect(result.state.players[2].turnData.sheenLargeAttackReady).toBe(true);
    expect(result.state.handAttacks[0].block[0].notes).toContain("Tang +1 life");
  });

  test("applies Beli to the next qualifying large Sheen attack", () => {
    const state = setupFaction("sheen", "rumin");
    const attacker = state.players[1].hand[0];
    attacker.value = 10;
    attacker.rank = "10";
    const payments = state.players[1].hand.filter((card) => card.id !== attacker.id);
    state.players[1].turnData.sheenLargeAttackReady = true;

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: payments.map((card) => card.id)
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].effectiveValue).toBe(12);
    expect(result.state.handAttacks[0].notes).toContain("Beli +2");
    expect(result.state.players[1].turnData.sheenLargeAttackReady).toBe(false);
  });

  test("earns and spends Bizi acceleration with Focus", () => {
    let state = setupFaction("bizi", "rumin");
    const attacker = state.players[1].hand.find((card) => card.value === 2);
    const overpayment = state.players[1].hand.find((card) => card.value === 4);
    let result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [overpayment.id]
    });
    expect(result.accepted).toBe(true);
    expect(result.state.players[1].accelerationCounters).toBe(1);
    state = accepted(result.state, {
      type: "declineBlock",
      player: 2,
      attackId: result.state.handAttacks[0].id
    });
    state = accepted(state, { type: "passPriority", player: 1 });
    state = accepted(state, { type: "passPriority", player: 2 });
    const laneCard = state.players[1].hand.shift();
    state.lanes[0].facedown[1] = laneCard;
    expect(getLegalActions(state, 1)).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "useFactionAbility", abilityId: "focus-buff" })
    ]));
    result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "focus-buff",
      laneIndex: 0
    });
    expect(result.accepted).toBe(true);
    expect(result.state.players[1].accelerationCounters).toBe(0);
    expect(result.state.lanes[0].facedown[1].temporaryValueBonus).toBe(1);
  });

  test("applies Constanti to the first two post-opening different-suit attacks", () => {
    const state = setupFaction("bizi", "rumin");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand.find((card) => card.id !== attacker.id && card.value >= attacker.value);
    state.players[1].turnData.attacksDeclaredThisTurn = 1;
    state.players[1].turnData.previousAttackSuit = attacker.suit === "♠" ? "♥" : "♠";

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].effectiveValue).toBe(attacker.value + 1);
    expect(result.state.handAttacks[0].notes).toContain("Constanti +1");
    expect(result.state.players[1].turnData.biziDifferentSuitBonuses).toBe(1);
  });

  test("supports Frumo placement, swaps, and private Polea inspection", () => {
    let state = setupFaction("frumo", "rumin");
    const placedCard = state.players[1].hand[0];
    let result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-place",
      cardId: placedCard.id,
      laneIndex: 0
    });
    expect(result.accepted).toBe(true);
    expect(result.state.lanes[0].facedown[1].id).toBe(placedCard.id);

    state = setupFaction("frumo", "rumin");
    const enemyCard = state.players[2].hand.shift();
    state.lanes[2].facedown[2] = enemyCard;
    result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-peek",
      laneIndex: 2,
      targetPlayerId: 2
    });
    expect(result.accepted).toBe(true);
    const ownerProjection = projectForPerspective(result.state, 1);
    const opponentProjection = projectForPerspective(result.state, 2);
    expect(ownerProjection.lastEvents.find((entry) => entry.type === "card.peeked").card.id).toBe(enemyCard.id);
    expect(opponentProjection.lastEvents.find((entry) => entry.type === "card.peeked").card).toBeUndefined();

    state = setupFaction("frumo", "rumin");
    const handCard = state.players[1].hand[0];
    const laneCard = state.players[1].hand.splice(1, 1)[0];
    state.lanes[1].facedown[1] = laneCard;
    result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "lafayette-swap",
      cardId: handCard.id,
      laneIndex: 1
    });
    expect(result.accepted).toBe(true);
    expect(result.state.lanes[1].facedown[1].id).toBe(handCard.id);
    expect(result.state.players[1].hand.some((card) => card.id === laneCard.id)).toBe(true);
  });

  test("implements Polea's written up-to-two-card lane movement", () => {
    const state = setupFaction("frumo", "rumin");
    const laneCard = state.players[1].hand.shift();
    state.lanes[0].facedown[1] = laneCard;
    state.priorityPassed = { 1: false, 2: true };

    const result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-swap",
      laneA: 0,
      laneB: 2
    });

    expect(result.accepted).toBe(true);
    expect(result.state.lanes[0].facedown[1]).toBeNull();
    expect(result.state.lanes[2].facedown[1].id).toBe(laneCard.id);
    expect(result.state.priorityPassed).toEqual({ 1: false, 2: false });
    expect(result.animationEvents).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "lanes.swapped", movedCardCount: 1 })
    ]));
  });

  test("lets Polea privately inspect either player's face-down card", () => {
    const state = setupFaction("frumo", "rumin");
    const ownCard = state.players[1].hand.shift();
    state.lanes[1].facedown[1] = ownCard;

    const result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-peek",
      laneIndex: 1,
      targetPlayerId: 1
    });

    expect(result.accepted).toBe(true);
    expect(projectForPerspective(result.state, 1).lastEvents
      .find((entry) => entry.type === "card.peeked").card.id).toBe(ownCard.id);
    expect(projectForPerspective(result.state, 2).lastEvents
      .find((entry) => entry.type === "card.peeked").card).toBeUndefined();
  });

  test("uses Hera only when explicitly requested with a matching-suit payment", () => {
    const state = setupFaction("bizi", "rumin");
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.value === 2);
    state.players[1].turnData.suitsPlayedThisTurn = [payment.suit];

    const withoutHera = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    expect(withoutHera.accepted).toBe(false);

    const withHera = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      useHeraBonus: true
    });
    expect(withHera.accepted).toBe(true);
    expect(withHera.state.handAttacks[0].payment.total).toBe(4);
    expect(withHera.state.players[1].turnData.heraUsed).toBe(true);
    expect(withHera.animationEvents).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "payment.modified", source: "Hera", amount: 2 })
    ]));

    state.players[1].turnData.heraUsed = true;
    const reused = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      useHeraBonus: true
    });
    expect(reused.accepted).toBe(false);
    expect(reused.rejectionReason).toMatch(/already been used/);
  });

  test("keeps Meerus optional instead of silently consuming the free second attack", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 2);
    state.players[1].turnData.attacksDeclaredThisTurn = 1;
    state.players[1].turnData.ruminFreeSecondReady = true;

    const withoutMeerus = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: []
    });
    expect(withoutMeerus.accepted).toBe(false);
    expect(state.players[1].turnData.ruminFreeSecondReady).toBe(true);

    const withMeerus = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [],
      useMeerusFreeAttack: true
    });
    expect(withMeerus.accepted).toBe(true);
    expect(withMeerus.state.handAttacks[0].payment.required).toBe(0);
    expect(withMeerus.state.players[1].turnData.ruminFreeSecondReady).toBe(false);
  });

  test("applies Ristus to the first consecutive blocking card and records its suit", () => {
    let state = setupFaction("rumin", "frumo");
    state = handAttack(state, 1, 0, [1]).state;
    const blocker = state.players[2].hand.find((card) => card.value === 5);
    const payment = state.players[2].hand.find((card) => card.id !== blocker.id && card.value >= 5);
    state.players[2].turnData.previousPlayedValue = 4;

    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].block[0].effectiveValue).toBe(7);
    expect(result.state.handAttacks[0].block[0].notes).toContain("Ristus +2");
    expect(result.state.players[2].turnData.suitsPlayedThisTurn).toContain(blocker.suit);
  });

  test("allows Focus to target an active attacker during combat priority", () => {
    let state = setupFaction("bizi", "rumin");
    state.players[1].accelerationCounters = 1;
    const attack = handAttack(state, 1, 0, [1]);
    expect(attack.accepted).toBe(true);
    state = accepted(attack.state, {
      type: "declineBlock",
      player: 2,
      attackId: attack.state.handAttacks[0].id
    });
    const attackId = state.handAttacks[0].id;
    expect(getLegalActions(state, 1)).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "useFactionAbility", abilityId: "focus-buff" })
    ]));

    const result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "focus-buff",
      targetType: "handAttack",
      attackId
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].effectiveValue).toBe(
      state.handAttacks[0].effectiveValue + 1
    );
    expect(result.state.priorityPassed).toEqual({ 1: false, 2: false });
  });

  test("campaign boss strikes require a server system envelope and replay deterministically", () => {
    const state = setupFaction("rumin", "sheen");
    state.priority = 2;
    state.startingPriorityThisTurn = 2;
    state.campaign = {
      chapterId: "boss-test",
      chapterNumber: 2,
      opponentName: "The Test Warden",
      attacksPerTurn: 2,
      bossAttacksThisTurn: 0,
      minAttackValue: 5,
      maxAttackValue: 8,
      bossAbility: {
        id: "first-strike",
        name: "Opening Pressure"
      }
    };

    const forged = applyCommand(state, {
      type: "declareCampaignBossAttack",
      player: 2
    });
    expect(forged.accepted).toBe(false);
    expect(forged.rejection).toEqual(expect.objectContaining({
      code: "INVALID_COMMAND",
      message: "Campaign boss commands are server-authenticated."
    }));

    const envelope = {
      commandId: "campaign-system-strike",
      baseRevision: state.revision,
      actorPlayerId: 2,
      system: true,
      command: { type: "declareCampaignBossAttack" }
    };
    const result = applyCommand(state, envelope);
    const replay = applyCommand(state, envelope);
    expect(result.accepted).toBe(true);
    expect(result.state.priority).toBe(1);
    expect(result.state.campaign.bossAttacksThisTurn).toBe(1);
    expect(result.state.handAttacks[0]).toEqual(expect.objectContaining({
      player: 2,
      targetPlayer: 1,
      source: "campaignBoss",
      sourceLane: null
    }));
    expect(result.state.handAttacks[0].id).toBe(replay.state.handAttacks[0].id);
    expect(result.state.handAttacks[0].card.id).toBe(replay.state.handAttacks[0].card.id);
    expect(result.animationEvents).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "campaign.attackDeclared", attackNumber: 1 }),
      expect.objectContaining({ type: "attack.declared", source: "campaignBoss" })
    ]));
  });

  test.each([
    ["first-strike", 1, {}, 1],
    ["first-strike", 2, {}, 0],
    ["odd-pressure", 1, {}, 1],
    ["odd-pressure", 2, {}, 0],
    ["even-feint", 2, { evenBonus: 2 }, 2],
    ["even-feint", 3, { evenBonus: 2 }, 0],
    ["final-push", 4, { tier: 3 }, 2],
    ["final-push", 3, { tier: 3 }, 0],
    ["late-pressure", 3, {}, 1],
    ["late-pressure", 4, {}, 1],
    ["late-pressure", 2, {}, 0],
    ["first-and-final", 1, {}, 1],
    ["first-and-final", 4, {}, 1],
    ["first-and-final", 2, {}, 0]
  ])("campaign ability %s applies its canonical bonus on strike %i", (
    abilityId,
    attackNumber,
    abilityOptions,
    expectedBonus
  ) => {
    const state = setupFaction("rumin", "sheen");
    state.priority = 2;
    state.startingPriorityThisTurn = 2;
    state.turn = 3;
    state.campaign = {
      chapterId: "ability-intent",
      chapterNumber: 4,
      opponentName: "Intent Warden",
      attacksPerTurn: 4,
      bossAttacksThisTurn: attackNumber - 1,
      minAttackValue: 5,
      maxAttackValue: 8,
      bossAbility: {
        id: abilityId,
        name: `Intent ${abilityId}`,
        ...abilityOptions
      }
    };
    const valueRange = state.campaign.maxAttackValue - state.campaign.minAttackValue + 1;
    const baseValue = state.campaign.minAttackValue
      + ((state.turn + attackNumber + state.campaign.chapterNumber) % valueRange);

    const result = applyCommand(state, {
      commandId: `campaign-${abilityId}-${attackNumber}`,
      baseRevision: state.revision,
      actorPlayerId: 2,
      system: true,
      command: { type: "declareCampaignBossAttack" }
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].effectiveValue).toBe(baseValue + expectedBonus);
    expect(result.state.handAttacks[0].notes.some((note) => note.includes(`+${expectedBonus}`)))
      .toBe(expectedBonus > 0);
  });

  test("campaign turn-start healing is resolved by the shared turn transition", () => {
    let state = setupFaction("rumin", "sheen");
    state.players[2].life = 17;
    state.campaign = {
      chapterId: "living-siege",
      chapterNumber: 10,
      opponentName: "Living Warden",
      attacksPerTurn: 4,
      bossAttacksThisTurn: 4,
      minAttackValue: 5,
      maxAttackValue: 8,
      bossAbility: {
        id: "odd-pressure",
        name: "Living Warden: Living Siege",
        healAtTurnStart: 1
      }
    };

    state = finishPlacementWithSkips(enterPlacement(state));

    expect(state.players[2].life).toBe(18);
    expect(state.campaign.bossAttacksThisTurn).toBe(0);
    expect(state.lastEvents).toEqual(expect.arrayContaining([
      expect.objectContaining({
        type: "campaign.bossHealed",
        player: 2,
        amount: 1,
        abilityId: "odd-pressure"
      })
    ]));
  });

  test.each([
    {
      definitionId: "sheen-thornroot-counterstroke",
      faction: "sheen",
      note: "Thornroot Counterstroke +2",
      configure: (state) => {
        state.players[1].turnData.blocksDeclaredThisTurn = 1;
      }
    },
    {
      definitionId: "sheen-nus-calm-command",
      faction: "sheen",
      note: "Tranquility Chamber +3",
      configure: (state) => {
        state.players[1].turnData.blocksDeclaredThisTurn = 3;
      }
    },
    {
      definitionId: "bizi-dune-circuit-runner",
      faction: "bizi",
      note: "Hovercraft +1",
      configure: (state, attacker) => {
        state.players[1].turnData.attacksDeclaredThisTurn = 1;
        state.players[1].turnData.previousAttackSuit = attacker.suit === "♠" ? "♥" : "♠";
      }
    },
    {
      definitionId: "bizi-railspike-marshal",
      faction: "bizi",
      note: "Iron Express +1",
      configure: (state, attacker) => {
        state.players[1].turnData.attacksDeclaredThisTurn = 1;
        state.players[1].turnData.previousAttackSuit = attacker.suit === "♠" ? "♥" : "♠";
      }
    },
    {
      definitionId: "frumo-tideglass-cutlass",
      faction: "frumo",
      source: "lane",
      note: "Turning of the Tides +2",
      configure: (state) => {
        state.players[1].turnData.frumoLaneSwappedThisTurn = true;
      }
    },
    {
      definitionId: "frumo-pressure-lock-pistol",
      faction: "frumo",
      note: "Opening Salvo +2",
      configure: (state, attacker) => {
        state.players[1].turnData.previousPlayedValue = attacker.value - 1;
      }
    },
    {
      definitionId: "frumo-ristus-blackwake",
      faction: "frumo",
      source: "lane",
      note: "Frumo empty lane +1"
    },
    {
      definitionId: "frumo-ballast-hook",
      faction: "frumo",
      source: "lane",
      note: "Frumo empty lane +1"
    },
    {
      definitionId: "frumo-captains-bad-wager",
      faction: "frumo",
      source: "lane",
      note: "Sink or Swim +3",
      configure: (state) => {
        state.players[1].turnData.previousPlayedValue = 6;
      }
    }
  ])("applies $definitionId from its canonical automatic attack trigger", (scenario) => {
    const { attack } = constructedAttackScenario(scenario);
    expect(attack.notes).toContain(scenario.note);
  });

  test("rumin-tax-road-scout reduces only its first attack payment requirement", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    attacker.value = 4;
    payment.value = 3;
    makeConstructed(attacker, "rumin-tax-road-scout");

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].payment).toEqual(expect.objectContaining({
      required: 3,
      total: 3
    }));
  });

  test.each([
    {
      definitionId: "rumin-edict-of-the-vault",
      faction: "rumin",
      paymentValue: 1,
      expectedTotal: 4,
      note: "Battle Cry Horn payment +3",
      configure: (state) => {
        state.players[1].turnData.attacksDeclaredThisTurn = 3;
        state.players[1].turnData.ruminMatchingSuitBonuses = 2;
      }
    },
    {
      definitionId: "frumo-sunken-coin",
      faction: "frumo",
      paymentValue: 3,
      expectedTotal: 4,
      note: "Collect Tribute payment +1"
    },
    {
      definitionId: "bizi-voltage-ration",
      faction: "bizi",
      paymentValue: 3,
      expectedTotal: 4,
      note: "Bizi payment card +1",
      attackerDefinitionId: "bizi-dune-circuit-runner"
    },
    {
      definitionId: "bizi-brass-spark",
      faction: "bizi",
      paymentValue: 3,
      expectedTotal: 4,
      note: "Bizi payment card +1",
      attackerDefinitionId: "bizi-railspike-marshal"
    },
    {
      definitionId: "bizi-heras-calibration",
      faction: "bizi",
      paymentValue: 2,
      expectedTotal: 4,
      note: "Signal Relay payment +2",
      attackerDefinitionId: "bizi-dune-circuit-runner"
    }
  ])("$definitionId changes the accepted semantic payment total", ({
    definitionId,
    faction,
    paymentValue,
    expectedTotal,
    note,
    attackerDefinitionId,
    configure = () => {}
  }) => {
    const state = setupFaction(faction, faction === "rumin" ? "sheen" : "rumin");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    attacker.value = 4;
    attacker.rank = "4";
    payment.value = paymentValue;
    payment.rank = String(paymentValue);
    makeConstructed(payment, definitionId, { type: "tactic" });
    if (attackerDefinitionId) makeConstructed(attacker, attackerDefinitionId);
    configure(state, attacker, payment);

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].payment).toEqual(expect.objectContaining({
      required: 4,
      total: expectedTotal
    }));
    expect(result.state.handAttacks[0].notes).toContain(note);
  });

  test("legacy Harmony Lab payment does not authorize a multi-card block", () => {
    let state = setupFaction("rumin", "sheen");
    const attackingCard = state.players[1].hand[0];
    const attackingPayment = state.players[1].hand[1];
    attackingCard.value = 2;
    attackingPayment.value = 2;
    state = accepted(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attackingCard.id,
      paymentCardIds: [attackingPayment.id]
    });
    const blockerA = state.players[2].hand[0];
    const blockerB = state.players[2].hand[1];
    const payment = state.players[2].hand[2];
    blockerA.value = 2;
    blockerB.value = 2;
    payment.value = 3;
    makeConstructed(payment, "sheen-harmony-ward", { type: "ward" });

    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blockerA.id, blockerB.id],
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(false);
    expect(result.rejectionReason).toMatch(/exactly one/i);
    expect(result.state).toBe(state);
  });

  test.each([
    {
      definitionId: "rumin-vault-shield-bearer",
      faction: "rumin",
      note: "Insurance Policy Plate prevents 1",
      expectedPrevention: 1
    },
    {
      definitionId: "sheen-rootwatch-initiate",
      faction: "sheen",
      note: "Root Haven +1",
      configure: (state) => {
        state.players[2].turnData.blocksDeclaredThisTurn = 1;
      }
    },
    {
      definitionId: "sheen-seedwall-acolyte",
      faction: "sheen",
      note: "Sapling Sanctuary +1"
    },
    {
      definitionId: "sheen-nus-verdant-edict",
      faction: "sheen",
      support: true,
      note: "Verdant Dome +1",
      configure: (state) => {
        state.players[2].turnData.blocksDeclaredThisTurn = 2;
      }
    }
  ])("applies $definitionId from its canonical hand-block trigger", (scenario) => {
    const { block } = constructedHandBlockScenario(scenario);
    expect(block.notes).toContain(scenario.note);
    if (scenario.expectedPrevention) {
      expect(block.preventDamage).toBe(scenario.expectedPrevention);
    }
  });

  test.each([
    {
      definitionId: "sheen-harmony-ward",
      blockerCount: 1,
      paymentValue: 1,
      note: "Harmony Lab payment +1",
      configure: (state) => {
        state.players[2].turnData.blocksDeclaredThisTurn = 1;
      }
    },
    {
      definitionId: "sheen-mossbound-staff",
      blockerCount: 1,
      note: "Negotiation Grounds +1"
    },
    {
      definitionId: "sheen-sapling-chorus",
      blockerCount: 1,
      note: "Floral Canopy +1",
      configure: (state) => {
        state.players[2].turnData.blocksDeclaredThisTurn = 1;
      }
    }
  ])("$definitionId payment preserves single-block enforcement", ({
    definitionId,
    blockerCount,
    paymentValue = blockerCount * 2,
    note,
    configure = () => {}
  }) => {
    let state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const attackPayment = state.players[1].hand[1];
    attacker.value = 8;
    attackPayment.value = 10;
    state = accepted(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [attackPayment.id]
    });
    const blockers = state.players[2].hand.slice(0, blockerCount);
    blockers.forEach((card) => {
      card.value = 2;
    });
    const payment = state.players[2].hand[blockerCount];
    payment.value = paymentValue;
    makeConstructed(payment, definitionId, { type: "shelter" });
    configure(state);

    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: blockers.map((card) => card.id),
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].block[0].notes).toContain(note);
  });

  test.each([
    {
      definitionId: "rumin-rumie-vault-shield",
      name: "Legionary Armaments",
      expectedBonus: 2
    },
    {
      definitionId: "rumin-imperial-scale-pike",
      name: "Processional Pike",
      expectedBonus: 2,
      configure: (state, attacker) => {
        state.players[1].turnData.previousAttackSuit = attacker.suit;
      }
    },
    {
      definitionId: "rumin-aurelian-clawblade",
      name: "Officer's Clawblade",
      expectedBonus: 2
    },
    {
      definitionId: "rumin-triumphal-ram",
      name: "Siege Investment Ram",
      attackValue: 8,
      expectedBonus: 3
    },
    {
      definitionId: "rumin-kaisers-gold-claw",
      name: "Imperial Aquila",
      expectedBonus: 3,
      configure: (state) => {
        state.players[1].turnData.attacksDeclaredThisTurn = 2;
      }
    },
    {
      definitionId: "rumin-marble-market-tribune",
      name: "Standard of the Ninth",
      expectedBonus: 2,
      configure: (state) => {
        state.players[1].turnData.attacksDeclaredThisTurn = 2;
      }
    }
  ])("$definitionId persistently equips its lane's Servitor", ({
    definitionId,
    name,
    attackValue = 4,
    expectedBonus,
    configure = () => {}
  }) => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    const weapon = state.players[1].hand[2];
    makeConstructed(attacker, "rumin-senate-vault-guard", { type: "servitor" });
    attacker.value = attackValue;
    attacker.rank = String(attackValue);
    payment.value = 10;
    payment.rank = "10";
    makeConstructed(weapon, definitionId, { type: "armament", name });
    state.players[1].hand = state.players[1].hand.filter((card) => ![attacker.id, weapon.id].includes(card.id));
    state.lanes[0].facedown[1] = attacker;
    state.lanes[0].support[1] = weapon;
    weapon.supportState = { laneIndex: 0, exhausted: false };
    configure(state, attacker, payment, weapon);
    const result = applyCommand(state, {
      type: "declareLaneAttack",
      player: 1,
      laneIndex: 0,
      paymentCardIds: [payment.id],
      armWeaponCardIds: [weapon.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.lanes[0].attack.notes).toContain(`${name} exhausted +${expectedBonus}`);
    expect(result.state.lanes[0].attack.attachedCards).toEqual([]);
    expect(result.state.lanes[0].support[1].id).toBe(weapon.id);
    expect(result.state.lanes[0].support[1].supportState.exhausted).toBe(true);
  });

  test("Pilum Volley is the one-shot Armament and discards after supporting its lane", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    const weapon = state.players[1].hand[2];
    makeConstructed(attacker, "rumin-senate-vault-guard", { type: "servitor" });
    attacker.value = 4;
    payment.value = 10;
    makeConstructed(weapon, "rumin-gilded-scale-legionary", { type: "armament", name: "Pilum Volley" });
    state.players[1].hand = state.players[1].hand.filter((card) => ![attacker.id, weapon.id].includes(card.id));
    state.lanes[0].facedown[1] = attacker;
    state.lanes[0].support[1] = weapon;
    weapon.supportState = { laneIndex: 0, exhausted: false };

    const result = applyCommand(state, {
      type: "declareLaneAttack",
      player: 1,
      laneIndex: 0,
      paymentCardIds: [payment.id],
      armWeaponCardIds: [weapon.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.lanes[0].attack.notes).toContain("Pilum Volley discarded +2");
    expect(result.state.lanes[0].attack.attachedCards.map((card) => card.id)).toEqual([weapon.id]);
    expect(result.state.lanes[0].support[1]).toBeNull();
  });

  test.each([
    {
      attackerDefinitionId: "rumin-rumie-market-colossus",
      note: "Legionary Armaments exhausted +3",
      expectedBonus: 3,
      configure: () => {}
    },
    {
      attackerDefinitionId: "rumin-basilisk-standard",
      note: "Colosseum Duelist +2",
      expectedBonus: 7,
      configure: (state) => {
        state.players[1].turnData.attacksDeclaredThisTurn = 3;
      }
    }
  ])("$attackerDefinitionId modifies one persistent Armament without adding another", ({
    attackerDefinitionId,
    note,
    expectedBonus,
    configure
  }) => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    const armament = state.players[1].hand[2];
    makeConstructed(attacker, attackerDefinitionId, { type: "servitor" });
    makeConstructed(armament, "rumin-rumie-vault-shield", { type: "armament", name: "Legionary Armaments" });
    attacker.value = 4;
    payment.value = 10;
    state.players[1].hand = state.players[1].hand.filter((card) => ![attacker.id, armament.id].includes(card.id));
    state.lanes[0].facedown[1] = attacker;
    state.lanes[0].support[1] = armament;
    armament.supportState = { laneIndex: 0, exhausted: false };
    configure(state);

    const result = applyCommand(state, {
      type: "declareLaneAttack",
      player: 1,
      laneIndex: 0,
      paymentCardIds: [payment.id],
      armWeaponCardIds: [armament.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.lanes[0].attack.effectiveValue).toBe(attacker.value + expectedBonus);
    expect(result.state.lanes[0].attack.notes).toContain(note);
    expect(result.state.lanes[0].support[1].id).toBe(armament.id);
  });

  test("rumin-senate-vault-guard rewards its first qualifying overpayment", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    attacker.value = 2;
    payment.value = 10;
    makeConstructed(attacker, "rumin-senate-vault-guard", { type: "servitor" });
    const lifeBefore = state.players[1].life;

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[1].life).toBe(lifeBefore + 1);
    expect(result.state.handAttacks[0].notes).toContain("Hedge Fund Vest +1 life");
  });

  test("rumin-counting-house-aegis rewards the first overpaid Rumin card it supports", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    const aegis = state.players[1].hand[2];
    attacker.value = 2;
    payment.value = 10;
    makeConstructed(attacker, "rumin-gilded-scale-legionary");
    makeConstructed(aegis, "rumin-counting-house-aegis", { type: "relic" });
    state.players[1].hand = state.players[1].hand.filter((card) => card.id !== aegis.id);
    state.lanes[0].facedown[1] = aegis;
    const lifeBefore = state.players[1].life;

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[1].life).toBe(lifeBefore + 1);
    expect(result.state.handAttacks[0].notes).toContain("Diversified Portfolio +1 life");
  });

  test.each([
    {
      definitionId: "bizi-copperline-technician",
      assertion: (result) => {
        expect(result.state.players[1].accelerationCounters).toBe(2);
        expect(result.state.handAttacks[0].notes).toContain("Mechanical Refinery +1 acceleration");
      }
    },
    {
      definitionId: "bizi-clockwork-caravan",
      assertion: (result) => {
        expect(result.state.players[1].turnData.biziEndTurnDraws).toBe(1);
        expect(result.state.handAttacks[0].notes).toContain("Energy Transporter end-turn draw");
      }
    }
  ])("$definitionId resolves its qualifying overpayment state", ({ definitionId, assertion }) => {
    const state = setupFaction("bizi", "rumin");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    attacker.value = 2;
    payment.value = 10;
    makeConstructed(attacker, definitionId);
    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    expect(result.accepted).toBe(true);
    assertion(result);
  });

  test("bizi-regnum-voltage-bank and bizi-solar-array-adept react to acceleration deterministically", () => {
    const state = setupFaction("bizi", "rumin");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    const bank = state.players[1].hand[2];
    const solar = state.players[1].hand[3];
    attacker.value = 2;
    payment.value = 10;
    makeConstructed(attacker, "bizi-dune-circuit-runner");
    makeConstructed(bank, "bizi-regnum-voltage-bank", { type: "relic" });
    makeConstructed(solar, "bizi-solar-array-adept");
    state.players[1].hand = state.players[1].hand.filter((card) => ![bank.id, solar.id].includes(card.id));
    state.lanes[0].facedown[1] = bank;
    state.lanes[1].facedown[1] = solar;
    const lifeBefore = state.players[1].life;

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[1].life).toBe(lifeBefore + 1);
    expect(result.state.players[1].accelerationCounters).toBe(2);
    expect(result.state.players[1].turnData.biziNextServitorBonus).toBe(2);
  });

  test.each([
    {
      definitionId: "bizi-constanti-conduit",
      note: "Signal Line +1"
    },
    {
      definitionId: "bizi-desert-logic-engine",
      note: "Battle Alarm +2"
    }
  ])("$definitionId supports a different-suit attack from its lane", ({ definitionId, note }) => {
    const state = setupFaction("bizi", "rumin");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    const support = state.players[1].hand[2];
    attacker.value = 4;
    payment.value = 10;
    makeConstructed(attacker, "bizi-dune-circuit-runner");
    makeConstructed(support, definitionId, { type: "relic" });
    state.players[1].hand = state.players[1].hand.filter((card) => card.id !== support.id);
    state.lanes[0].facedown[1] = support;
    state.players[1].turnData.attacksDeclaredThisTurn = 1;
    state.players[1].turnData.previousAttackSuit = attacker.suit === "♠" ? "♥" : "♠";

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].notes).toContain(note);
  });

  test("bizi-focus-overclock changes Focus to its printed +3 while still spending one counter", () => {
    const state = setupFaction("bizi", "rumin");
    const overclock = state.players[1].hand.shift();
    const target = state.players[1].hand.shift();
    makeConstructed(overclock, "bizi-focus-overclock", { type: "tactic" });
    state.lanes[0].facedown[1] = overclock;
    state.lanes[1].facedown[1] = target;
    state.players[1].accelerationCounters = 1;

    const result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "focus-buff",
      laneIndex: 1
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[1].accelerationCounters).toBe(0);
    expect(result.state.lanes[1].facedown[1].temporaryValueBonus).toBe(3);
  });

  test("legacy v11 bizi-focus-prime-signal gains two counters and readies its bounded next-card choice on entry", () => {
    const state = setupFaction("bizi", "rumin");
    state.rulesVersion = "gauntlet-duel-v11";
    const signal = state.players[1].hand[0];
    makeConstructed(signal, "bizi-focus-prime-signal", { type: "contraption" });
    state.phase = "end";
    state.endPlacementLaneIndex = 0;
    state.endPlacementFirstPlayer = 1;
    state.endPlacementStep = 0;
    const result = applyCommand(state, { type: "placeFacedown", player: 1, laneIndex: 0, cardId: signal.id });
    expect(result.accepted).toBe(true);
    expect(result.state.players[1].accelerationCounters).toBe(2);
    expect(result.state.players[1].turnData.biziPrimeSignalAvailable).toBe(2);
    expect(result.state.lanes[0].support[1].id).toBe(signal.id);
  });

  test.each([
    {
      definitionId: "rumin-marble-phalanx",
      faction: "rumin",
      note: "Ballistic Shield +2"
    },
    {
      definitionId: "sheen-ringroot-bastion",
      faction: "sheen",
      note: "Rootbind Refuge +2"
    },
    {
      definitionId: "frumo-coral-hull-guard",
      faction: "frumo",
      note: "Frozen Barrier +1",
      assertState: (state) => expect(state.players[2].turnData.frumoLaneSwappedThisTurn).toBe(true)
    }
  ])("$definitionId resolves only as a same-lane blocker", ({
    definitionId,
    faction,
    note,
    assertState = () => {}
  }) => {
    const state = setupFaction("rumin", faction);
    const attacker = state.players[1].hand.shift();
    const blocker = state.players[2].hand.shift();
    const attackPayment = state.players[1].hand[0];
    const blockPayment = state.players[2].hand[0];
    attacker.value = 6;
    blocker.value = 4;
    attackPayment.value = 10;
    blockPayment.value = 10;
    makeConstructed(blocker, definitionId);
    state.lanes[0].facedown[1] = attacker;
    state.lanes[0].facedown[2] = blocker;
    let result = applyCommand(state, {
      type: "declareLaneAttack",
      player: 1,
      laneIndex: 0,
      paymentCardIds: [attackPayment.id]
    });
    expect(result.accepted).toBe(true);
    result = applyCommand(result.state, {
      type: "declareLaneBlock",
      player: 2,
      laneIndex: 0,
      paymentCardIds: [blockPayment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.lanes[0].block[0].notes).toContain(note);
    assertState(result.state);
  });

  test.each([
    {
      definitionId: "sheen-quiet-grove-sentinel",
      source: "Keeper of the Quiet Grove"
    },
    {
      definitionId: "sheen-raincall-mender",
      source: "Rainfall Refuge"
    }
  ])("$definitionId gains life only after a damage-free resolution", ({ definitionId, source }) => {
    let state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const attackPayment = state.players[1].hand[1];
    attacker.value = 4;
    attackPayment.value = 4;
    state = accepted(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [attackPayment.id]
    });
    const blocker = state.players[2].hand[0];
    const blockPayment = state.players[2].hand[1];
    blocker.value = 4;
    blockPayment.value = 4;
    makeConstructed(blocker, definitionId);
    const lifeBefore = state.players[2].life;
    state = accepted(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [blockPayment.id]
    });
    const result = applyCommand(state, { type: "passPriority", player: 1 });

    expect(result.accepted).toBe(true);
    expect(result.state.players[2].life).toBe(lifeBefore + (definitionId === "sheen-quiet-grove-sentinel" ? 2 : 1));
    expect(result.animationEvents).toContainEqual(expect.objectContaining({
      type: "life.gained",
      player: 2,
      source
    }));
  });

  test("Entwined Thicket readies the next Servitor attack after the second block", () => {
    let state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const attackPayment = state.players[1].hand[1];
    attacker.value = 6;
    attackPayment.value = 10;
    state = accepted(state, {
      type: "declareHandAttack", player: 1, cardId: attacker.id, paymentCardIds: [attackPayment.id]
    });
    const blocker = state.players[2].hand[0];
    const blockPayment = state.players[2].hand[1];
    const thicket = state.players[2].hand[2];
    blocker.value = 6;
    blockPayment.value = 10;
    makeConstructed(thicket, "sheen-beli-vinebinder", { type: "shelter" });
    state.players[2].hand = state.players[2].hand.filter((card) => card.id !== thicket.id);
    state.lanes[0].support[2] = thicket;
    state.players[2].turnData.blocksDeclaredThisTurn = 1;
    state = accepted(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [blockPayment.id]
    });
    expect(state.handAttacks[0].block[0].notes).toContain("Entwined Thicket readied next Servitor attack +2");
    expect(state.players[2].turnData.sheenNextServitorAttackBonus).toBe(2);
  });

  test("Eternal Archive turns Tang's block healing into a next-block bonus", () => {
    let state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const attackPayment = state.players[1].hand[1];
    attacker.value = 8;
    attackPayment.value = 10;
    state = accepted(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [attackPayment.id]
    });
    const blocker = state.players[2].hand[0];
    const blockPayment = state.players[2].hand[1];
    const roots = state.players[2].hand[2];
    blocker.value = 4;
    blockPayment.value = 10;
    const retreat = state.players[2].hand[3];
    makeConstructed(retreat, "sheen-tangs-patient-hand", { type: "shelter" });
    makeConstructed(roots, "sheen-roots-that-remember", { type: "relic" });
    state.players[2].hand = state.players[2].hand.filter((card) => ![roots.id, retreat.id].includes(card.id));
    state.lanes[0].support[2] = roots;
    state.lanes[1].support[2] = retreat;
    state.players[2].turnData.blocksDeclaredThisTurn = 1;
    const lifeBefore = state.players[2].life;

    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [blockPayment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[2].life).toBe(lifeBefore + 1);
    expect(result.state.players[2].turnData.sheenEndTurnDraws).toBe(0);
    expect(result.state.players[2].turnData.sheenNextBlockBonus).toBe(1);
    expect(result.state.handAttacks[0].block[0].notes).toContain("Tang +1 life");
  });

  test("sheen-emperors-heartwood improves every blocker and heals on the third block", () => {
    let state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand[0];
    const attackPayment = state.players[1].hand[1];
    attacker.value = 8;
    attackPayment.value = 10;
    state = accepted(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [attackPayment.id]
    });
    const blocker = state.players[2].hand[0];
    const blockPayment = state.players[2].hand[1];
    const heartwood = state.players[2].hand[2];
    blocker.value = 4;
    blockPayment.value = 10;
    makeConstructed(heartwood, "sheen-emperors-heartwood", { type: "relic" });
    state.players[2].hand = state.players[2].hand.filter((card) => card.id !== heartwood.id);
    state.lanes[0].facedown[2] = heartwood;
    state.players[2].turnData.blocksDeclaredThisTurn = 2;
    const lifeBefore = state.players[2].life;

    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [blockPayment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].block[0].notes).toContain("Evergreen Arbor +1");
    expect(result.state.players[2].life).toBe(lifeBefore + 1);
  });

  test("frumo-riptide-smuggler gains its once-per-turn value from Polea inspection", () => {
    const state = setupFaction("frumo", "rumin");
    const smuggler = state.players[1].hand.shift();
    const target = state.players[2].hand.shift();
    makeConstructed(smuggler, "frumo-riptide-smuggler");
    state.lanes[0].facedown[1] = smuggler;
    state.lanes[1].facedown[2] = target;

    const result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-peek",
      laneIndex: 1,
      targetPlayerId: 2
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[1].turnData.frumoNextActionBonus).toBe(1);
    expect(result.state.players[1].turnData.frumoNextActionKind).toBe("attack");
    expect(result.state.players[1].turnData.frumoRiptideSmugglerUsed).toBe(true);
  });

  test("frumo-lafayettes-chart and frumo-tide-debt-ledger stack their next-payment rewards", () => {
    const state = setupFaction("frumo", "rumin");
    const chart = state.players[1].hand.shift();
    const ledger = state.players[1].hand.shift();
    const laneCard = state.players[1].hand.shift();
    const handCard = state.players[1].hand[0];
    makeConstructed(chart, "frumo-lafayettes-chart", { type: "relic" });
    makeConstructed(ledger, "frumo-tide-debt-ledger", { type: "relic" });
    state.lanes[0].facedown[1] = chart;
    state.lanes[1].facedown[1] = ledger;
    state.lanes[2].facedown[1] = laneCard;

    const result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "lafayette-swap",
      laneIndex: 2,
      cardId: handCard.id
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[1].turnData.frumoNextPaymentBonus).toBe(2);
    expect(result.state.lanes[2].facedown[1].id).toBe(handCard.id);
  });

  test("frumo-poleas-sunken-order grants exactly one additional own-card Polea use", () => {
    let state = setupFaction("frumo", "rumin");
    const order = state.players[1].hand.shift();
    const ownTarget = state.players[1].hand.shift();
    const opposingTarget = state.players[2].hand.shift();
    makeConstructed(order, "frumo-poleas-sunken-order", { type: "tactic" });
    state.lanes[0].facedown[1] = order;
    state.lanes[1].facedown[1] = ownTarget;
    state.lanes[2].facedown[2] = opposingTarget;
    state = accepted(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-peek",
      laneIndex: 2,
      targetPlayerId: 2
    });

    const result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-peek",
      laneIndex: 1,
      targetPlayerId: 1
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[1].turnData.poleaSunkenOrderUsed).toBe(true);
    expect(applyCommand(result.state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-peek",
      laneIndex: 1,
      targetPlayerId: 1
    }).accepted).toBe(false);
  });

  test("frumo-leviathan-salvage gains life when it receives Ristus's consecutive bonus", () => {
    const state = setupFaction("frumo", "rumin");
    const attacker = state.players[1].hand[0];
    const payment = state.players[1].hand[1];
    attacker.value = 5;
    payment.value = 10;
    makeConstructed(attacker, "frumo-leviathan-salvage", { type: "relic" });
    state.players[1].turnData.previousPlayedValue = 4;
    const lifeBefore = state.players[1].life;

    const result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.players[1].life).toBe(lifeBefore + 1);
    expect(result.state.handAttacks[0].notes).toEqual(expect.arrayContaining([
      "Ristus +2",
      "Loot the Hold +1 life"
    ]));
  });

  test.each([
    {
      definitionId: "frumo-kelpcloak-trickster",
      assertState: (state, card) => {
        expect(state.players[1].turnData.frumoLaneSwappedThisTurn).toBe(true);
        expect(card.temporaryValueBonus).toBeUndefined();
      }
    },
    {
      definitionId: "frumo-abyssal-switchboard",
      assertState: (state) => expect(state.players[1].turnData.frumoNextActionBonus).toBe(1)
    },
    {
      definitionId: "frumo-ristus-rises",
      assertState: (state, card) => {
        expect(state.players[1].turnData.frumoLaneSwappedThisTurn).toBe(true);
        expect(card.temporaryValueBonus).toBe(1);
      }
    }
  ])("$definitionId resolves when Polea places it into a lane", ({ definitionId, assertState }) => {
    const state = setupFaction("frumo", "rumin");
    const card = state.players[1].hand[0];
    makeConstructed(card, definitionId);

    const result = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-place",
      laneIndex: 0,
      cardId: card.id
    });

    expect(result.accepted).toBe(true);
    assertState(result.state, result.state.lanes[0].facedown[1]);
  });

  test("frumo-poleas-moonlit-map adds one beyond its Ristus blocking bonus", () => {
    let state = setupFaction("rumin", "frumo");
    const attacker = state.players[1].hand[0];
    const attackPayment = state.players[1].hand[1];
    attacker.value = 8;
    attackPayment.value = 10;
    state = accepted(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [attackPayment.id]
    });
    const blocker = state.players[2].hand[0];
    const blockPayment = state.players[2].hand[1];
    blocker.value = 5;
    blockPayment.value = 10;
    makeConstructed(blocker, "frumo-poleas-moonlit-map", { type: "tactic" });
    state.players[2].turnData.previousPlayedValue = 4;

    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [blockPayment.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].block[0].notes).toEqual(expect.arrayContaining([
      "Ristus +2",
      "X Marks the Spot +1"
    ]));
  });

  test("uses stable constructed definition identity and keeps Forum Ledger optional", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 3);
    const payment = state.players[1].hand.find((card) => card.value === 2);
    makeConstructed(attacker, "rumin-forum-ledger-runner", { type: "servitor" });

    const withoutChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    expect(withoutChoice.accepted).toBe(false);

    const withChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      forumLedgerPaymentCardId: payment.id
    });
    expect(withChoice.accepted).toBe(true);
    expect(withChoice.state.handAttacks[0].payment.total).toBe(3);
    expect(withChoice.state.handAttacks[0].notes).toContain("Stockbroker's Gloves payment +1");
  });

  test("readies Board of Directors' Insignia and only consumes it by explicit choice", () => {
    let state = setupFaction("rumin", "sheen");
    const contract = state.players[1].hand.find((card) => card.value === 2);
    const contractPayment = state.players[1].hand.find((card) => card.value === 3);
    makeConstructed(contract, "rumin-jewel-bank-contract", { type: "servitor" });
    let result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: contract.id,
      paymentCardIds: [contractPayment.id]
    });
    expect(result.accepted).toBe(true);
    expect(result.state.players[1].turnData.ruminJewelBankAvailable).toBe(true);

    state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.value === 2);
    state.players[1].turnData.ruminJewelBankAvailable = true;
    expect(applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    }).accepted).toBe(false);

    result = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      useJewelBankBonus: true
    });
    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].payment.total).toBe(4);
    expect(result.state.players[1].turnData.ruminJewelBankAvailable).toBe(false);
  });

  test("activates only an explicitly selected persistent Rumin Armament", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 2);
    const payment = state.players[1].hand.find((card) => card.value === 3);
    const weapon = state.players[1].hand.find((card) => card.value === 4);
    makeConstructed(attacker, "rumin-senate-vault-guard", { type: "servitor" });
    makeConstructed(weapon, "rumin-rumie-vault-shield", { type: "armament" });
    state.players[1].hand = state.players[1].hand.filter((card) => ![attacker.id, weapon.id].includes(card.id));
    state.lanes[0].facedown[1] = attacker;
    state.lanes[0].support[1] = weapon;
    weapon.supportState = { laneIndex: 0, exhausted: false };

    const withArm = applyCommand(state, {
      type: "declareLaneAttack",
      player: 1,
      laneIndex: 0,
      paymentCardIds: [payment.id],
      armWeaponCardIds: [weapon.id]
    });
    expect(withArm.accepted).toBe(true);
    expect(withArm.state.lanes[0].attack.attachedCards).toEqual([]);
    expect(withArm.state.lanes[0].attack.effectiveValue).toBe(attacker.value + 2);
    expect(withArm.state.lanes[0].support[1].id).toBe(weapon.id);
    expect(withArm.state.lanes[0].support[1].supportState.exhausted).toBe(true);
  });

  test("Armored Battleship spends the chosen amount instead of the automatic maximum", () => {
    const state = setupFaction("bizi", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.value >= 4 && card.id !== attacker.id);
    makeConstructed(attacker, "bizi-constanti-sunforge");
    state.players[1].accelerationCounters = 3;

    const withoutSpend = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    expect(withoutSpend.accepted).toBe(true);
    expect(withoutSpend.state.players[1].accelerationCounters).toBe(3);

    const withSpend = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      sunforgeAccelerationToSpend: 2
    });
    expect(withSpend.accepted).toBe(true);
    expect(withSpend.state.players[1].accelerationCounters).toBe(1);
    expect(withSpend.state.handAttacks[0].effectiveValue).toBe(
      withoutSpend.state.handAttacks[0].effectiveValue + 4
    );
  });

  test("Vital Grove keeps its readied bonus until explicitly chosen", () => {
    const state = setupFaction("sheen", "rumin");
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.value >= 4 && card.id !== attacker.id);
    const grove = state.players[1].hand.find((card) => ![attacker.id, payment.id].includes(card.id));
    attacker.type = "servitor";
    makeConstructed(grove, "sheen-beli-awakened", { type: "shelter" });
    state.players[1].hand = state.players[1].hand.filter((card) => card.id !== grove.id);
    state.lanes[0].support[1] = grove;
    state.players[1].turnData.beliAwakenedReady = true;

    const withoutChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    expect(withoutChoice.accepted).toBe(true);
    expect(withoutChoice.state.players[1].turnData.beliAwakenedReady).toBe(true);

    const withChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      useBeliAwakenedBonus: true
    });
    expect(withChoice.accepted).toBe(true);
    expect(withChoice.state.handAttacks[0].effectiveValue).toBe(
      withoutChoice.state.handAttacks[0].effectiveValue + 3
    );
    expect(withChoice.state.players[1].turnData.beliAwakenedReady).toBe(false);
  });

  test("Searchlight Beacon grants its optional bonus without spending acceleration", () => {
    const state = setupFaction("bizi", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.id !== attacker.id && card.value >= attacker.value);
    makeConstructed(attacker, "bizi-sandstorm-processor");
    state.players[1].accelerationCounters = 2;

    const withoutChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    const withChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      useSandstormProcessor: true
    });

    expect(withoutChoice.accepted).toBe(true);
    expect(withChoice.accepted).toBe(true);
    expect(withChoice.state.handAttacks[0].effectiveValue).toBe(
      withoutChoice.state.handAttacks[0].effectiveValue + 2
    );
    expect(withChoice.state.players[1].accelerationCounters).toBe(2);
  });

  test("Incinerator Turret spends exactly two acceleration only when chosen", () => {
    const state = setupFaction("bizi", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.id !== attacker.id && card.value >= attacker.value);
    makeConstructed(attacker, "bizi-voltaric-ultimatum");
    state.players[1].accelerationCounters = 2;

    const withoutChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    const withChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      useVoltaricUltimatum: true
    });

    expect(withoutChoice.accepted).toBe(true);
    expect(withoutChoice.state.players[1].accelerationCounters).toBe(2);
    expect(withChoice.accepted).toBe(true);
    expect(withChoice.state.handAttacks[0].effectiveValue).toBe(
      withoutChoice.state.handAttacks[0].effectiveValue + 5
    );
    expect(withChoice.state.players[1].accelerationCounters).toBe(0);
  });

  test("Interference Matrix applies the chosen amount without removing acceleration", () => {
    const state = setupFaction("bizi", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.id !== attacker.id && card.value >= attacker.value);
    state.players[1].accelerationCounters = 3;
    state.players[1].turnData.biziPrimeSignalAvailable = 3;

    const withoutChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    const withChoice = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      primeSignalBonus: 2
    });

    expect(withoutChoice.accepted).toBe(true);
    expect(withoutChoice.state.players[1].turnData.biziPrimeSignalAvailable).toBe(0);
    expect(withChoice.accepted).toBe(true);
    expect(withChoice.state.handAttacks[0].effectiveValue).toBe(
      withoutChoice.state.handAttacks[0].effectiveValue + 2
    );
    expect(withChoice.state.players[1].accelerationCounters).toBe(3);
    expect(withChoice.state.players[1].turnData.biziPrimeSignalAvailable).toBe(0);
  });

  test("Bunker Defenses spends acceleration only when its blocker is selected", () => {
    let state = setupFaction("rumin", "bizi");
    state = handAttack(state, 1, 0, [1]).state;
    const blocker = state.players[2].hand.find((card) => card.value === 2);
    const payment = state.players[2].hand.find((card) => card.value >= 2 && card.id !== blocker.id);
    makeConstructed(blocker, "bizi-gearplate-shield", { type: "relic" });
    state.players[2].accelerationCounters = 1;

    const withoutSpend = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [payment.id]
    });
    expect(withoutSpend.accepted).toBe(true);
    expect(withoutSpend.state.handAttacks[0].block[0].effectiveValue).toBe(2);
    expect(withoutSpend.state.players[2].accelerationCounters).toBe(1);

    const withSpend = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [payment.id],
      accelerationBlockerCardIds: [blocker.id]
    });
    expect(withSpend.accepted).toBe(true);
    expect(withSpend.state.handAttacks[0].block[0].effectiveValue).toBe(4);
    expect(withSpend.state.players[2].accelerationCounters).toBe(0);
  });

  test("Smoke Screen uses the same explicit blocker acceleration choice", () => {
    let state = setupFaction("rumin", "bizi");
    state = handAttack(state, 1, 0, [1]).state;
    const blocker = state.players[2].hand.find((card) => card.value === 2);
    const payment = state.players[2].hand.find((card) => card.value >= 2 && card.id !== blocker.id);
    makeConstructed(blocker, "bizi-heat-sink-matrix", { type: "relic" });
    state.players[2].accelerationCounters = 1;

    const result = applyCommand(state, {
      type: "declareHandBlock",
      player: 2,
      attackId: state.handAttacks[0].id,
      blockerCardIds: [blocker.id],
      paymentCardIds: [payment.id],
      accelerationBlockerCardIds: [blocker.id]
    });

    expect(result.accepted).toBe(true);
    expect(result.state.handAttacks[0].block[0].effectiveValue).toBe(4);
    expect(result.state.players[2].accelerationCounters).toBe(0);
  });

  test("Deep Dive peek remains optional and private during placement", () => {
    let state = enterPlacement(setupFaction("frumo", "rumin"));
    const diver = state.players[1].hand[0];
    makeConstructed(diver, "frumo-deckhand-diver");
    const result = applyCommand(state, {
      type: "placeFacedown",
      player: 1,
      laneIndex: 0,
      cardId: diver.id,
      useDeckhandDiverPeek: true
    });

    expect(result.accepted).toBe(true);
    const ownerEvent = projectForPerspective(result.state, 1).lastEvents
      .find((entry) => entry.type === "card.peeked");
    const opponentEvent = projectForPerspective(result.state, 2).lastEvents
      .find((entry) => entry.type === "card.peeked");
    expect(ownerEvent.card).toBeDefined();
    expect(opponentEvent.card).toBeUndefined();
    expect(projectForPerspective(result.state, 2).lastEvents
      .find((entry) => entry.type === "card.placedFacedown").cardId).toBeUndefined();
  });

  test("Rally the Crew explicitly chooses which next action receives +4", () => {
    const state = setupFaction("frumo", "rumin");
    const gamble = state.players[1].hand.shift();
    const target = state.players[2].hand.shift();
    makeConstructed(gamble, "frumo-the-last-gamble", { type: "tactic" });
    state.lanes[0].facedown[1] = gamble;
    state.lanes[1].facedown[2] = target;

    const peek = applyCommand(state, {
      type: "useFactionAbility",
      player: 1,
      abilityId: "polea-peek",
      laneIndex: 1,
      targetPlayerId: 2,
      lastGambleChoice: "attack"
    });
    expect(peek.accepted).toBe(true);
    expect(peek.state.players[1].turnData.frumoNextActionBonus).toBe(4);
    expect(peek.state.players[1].turnData.frumoNextActionKind).toBe("attack");

    const attacker = peek.state.players[1].hand
      .slice()
      .sort((left, right) => left.value - right.value)[0];
    const payment = peek.state.players[1].hand.find((card) => (
      card.id !== attacker.id && card.value >= attacker.value
    ));
    const attack = applyCommand(peek.state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id]
    });
    expect(attack.accepted).toBe(true);
    expect(attack.state.handAttacks[0].notes).toContain("Frumo next action +4");
    expect(attack.state.players[1].turnData.frumoNextActionBonus).toBe(0);
    expect(attack.state.players[1].turnData.frumoNextActionKind).toBeNull();
  });

  test("legal actions expose constructed choices without applying them", () => {
    const state = setupFaction("rumin", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 3);
    const weapon = state.players[1].hand.find((card) => card.value === 4);
    makeConstructed(attacker, "rumin-forum-ledger-runner", { type: "servitor" });
    makeConstructed(weapon, "rumin-rumie-vault-shield", { type: "armament" });
    state.players[1].hand = state.players[1].hand.filter((card) => ![attacker.id, weapon.id].includes(card.id));
    state.lanes[1].facedown[1] = attacker;
    state.lanes[1].support[1] = weapon;
    weapon.supportState = { laneIndex: 1, exhausted: false };

    const action = getLegalActions(state, 1)
      .find((entry) => entry.type === "declareLaneAttack" && entry.laneIndex === 1);
    expect(action.optionalEffects).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "forum-ledger-payment" }),
      expect.objectContaining({
        id: "arm-rumin-weapons",
        cardIds: [weapon.id]
      })
    ]));
    expect(state.lanes[1].support[1].id).toBe(weapon.id);
    expect(state.lanes[1].support[1].supportState.exhausted).toBe(false);
  });

  test("constructed choices replay deterministically and reject invalid spending without mutation", () => {
    const state = setupFaction("bizi", "sheen");
    const attacker = state.players[1].hand.find((card) => card.value === 4);
    const payment = state.players[1].hand.find((card) => card.value >= 4 && card.id !== attacker.id);
    makeConstructed(attacker, "bizi-constanti-sunforge");
    state.players[1].accelerationCounters = 2;
    const envelope = createCommandEnvelope(state, 1, {
      type: "declareHandAttack",
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      sunforgeAccelerationToSpend: 2
    }, "constructed-replay-command");

    const first = applyCommand(state, envelope);
    const replay = applyCommand(JSON.parse(JSON.stringify(state)), envelope);
    expect(first.accepted).toBe(true);
    expect(replay).toEqual(first);

    const invalid = applyCommand(state, {
      type: "declareHandAttack",
      player: 1,
      cardId: attacker.id,
      paymentCardIds: [payment.id],
      sunforgeAccelerationToSpend: 3
    });
    expect(invalid.accepted).toBe(false);
    expect(invalid.revision).toBe(state.revision);
    expect(invalid.state.players[1].accelerationCounters).toBe(2);
    expect(invalid.state.players[1].hand.map((card) => card.id)).toEqual(
      state.players[1].hand.map((card) => card.id)
    );
  });
});

const EXPEDITIONS_CARD_IDS = [
  "zynarth-spore-runner", "zynarth-nutrient-tender", "zynarth-brood-shepherd", "zynarth-carapace-keeper",
  "zynarth-adaptive-stalker", "zynarth-hunting-cluster", "zynarth-biomass-reclaimer", "zynarth-hive-warden",
  "zynarth-brood-titan", "zynarth-ancient-devourer", "zynarth-spawning-pool", "zynarth-pheromone-route",
  "zynarth-hardened-nursery", "zynarth-metabolic-web", "zynarth-adaptive-carapace", "zynarth-carrion-vat",
  "zynarth-ravenous-cycle", "zynarth-broodmind-synapse",
  "astral-vanguard-orbital-pathfinder", "astral-vanguard-breach-team", "astral-vanguard-shock-trooper",
  "astral-vanguard-electronic-warfare-specialist", "astral-vanguard-incendiary-trooper", "astral-vanguard-combat-medic",
  "astral-vanguard-jump-trooper", "astral-vanguard-powered-breacher", "astral-vanguard-emp-grenadier",
  "astral-vanguard-aegis-shock-company", "astral-vanguard-drop-pod-beacon", "astral-vanguard-forward-supply-cache",
  "astral-vanguard-field-triage", "astral-vanguard-suppression-order", "astral-vanguard-breach-charge",
  "astral-vanguard-tactical-relay", "astral-vanguard-orbital-interdiction", "astral-vanguard-fleet-command"
];

const INDELA_CARD_IDS = [
  "indela-student-of-flame", "indela-frost-apprentice", "indela-blazing-initiate", "indela-glacier-initiate",
  "indela-flameweaver", "indela-blizzard-caller", "indela-mystic-of-embers", "indela-arctic-channeler",
  "indela-fire-enchanter", "indela-headmaster", "indela-arcane-amplification", "indela-elemental-infusion",
  "indela-scorched-earth-ritual", "indela-frostbite-gale", "indela-glacial-insight", "indela-ring-of-fire",
  "indela-frost-nova", "indela-elemental-array"
];

const NEUTRAL_CARD_IDS = [
  "neutral-soldier", "neutral-sergeant", "neutral-lieutenant", "neutral-bodyguard", "neutral-officer",
  "neutral-wrestler", "neutral-saboteur", "neutral-strategist", "neutral-security-guard", "neutral-field-marshal",
  "neutral-think", "neutral-hospital", "neutral-library", "neutral-assembly-station", "neutral-smoke-bomb",
  "neutral-longsword", "neutral-tower-shield", "neutral-holy-ground"
];

describe("neutral Reath constructed catalog", () => {
  test("tracks all eighteen fixed-slot identities shared by every faction", () => {
    expect(NEUTRAL_CARD_IDS).toHaveLength(18);
    expect(new Set(NEUTRAL_CARD_IDS).size).toBe(18);
  });

  test("applies neutral attack and payment effects for any chosen faction", () => {
    const attackState = setupFaction("rumin", "sheen");
    const soldier = attackState.players[1].hand.find((card) => card.value === 2);
    const soldierPayment = attackState.players[1].hand.find((card) => card.value >= 2 && card.id !== soldier.id);
    makeConstructed(soldier, "neutral-soldier", { factionId: "neutral", type: "servitor", name: "Soldier" });
    const soldierAttack = applyCommand(attackState, {
      type: "declareHandAttack", player: 1, cardId: soldier.id, paymentCardIds: [soldierPayment.id]
    });
    expect(soldierAttack.accepted).toBe(true);
    expect(soldierAttack.state.handAttacks[0].effectiveValue).toBe(3);
    expect(soldierAttack.state.handAttacks[0].notes).toContain("Soldier +1");

    const paymentState = setupFaction("sheen", "frumo");
    const attacker = paymentState.players[1].hand.find((card) => card.value === 3);
    const think = paymentState.players[1].hand.find((card) => card.value === 2);
    makeConstructed(think, "neutral-think", { factionId: "neutral", type: "spell", name: "Think" });
    const paidAttack = applyCommand(paymentState, {
      type: "declareHandAttack", player: 1, cardId: attacker.id, paymentCardIds: [think.id]
    });
    expect(paidAttack.accepted).toBe(true);
    expect(paidAttack.state.handAttacks[0].notes).toContain("Think payment +1");
  });
});

describe("Indela constructed catalog", () => {
  test("tracks all eighteen deterministic fixed-slot identities", () => {
    expect(INDELA_CARD_IDS).toHaveLength(18);
    expect(new Set(INDELA_CARD_IDS).size).toBe(18);
  });
});

describe("Zynarth and Astral Vanguard faction engines", () => {
  test("tracks the complete fixed-slot card catalog without duplicate identities", () => {
    expect(EXPEDITIONS_CARD_IDS).toHaveLength(36);
    expect(new Set(EXPEDITIONS_CARD_IDS).size).toBe(36);
  });

  test("Zalara creates an Egg and can hatch it into a chosen Underling", () => {
    let state = setupFaction("zynarth", "rumin");
    expect(state.lanes[0].facedown[1]).toMatchObject({ zynarthForm: "egg", zynarthEgg: true });
    const hatch = getLegalActions(state, 1).find((action) => action.abilityId === "zynarth:hatch:0:soldier");
    expect(hatch).toBeTruthy();
    state = accepted(state, { type: "useFactionAbility", player: 1, abilityId: hatch.abilityId });
    expect(state.lanes[0].facedown[1]).toMatchObject({ zynarthForm: "soldier", value: 2, token: true });
    expect(getLegalActions(state, 1).some((action) => action.abilityId?.startsWith("zynarth:hatch:"))).toBe(false);
  });

  test("Myra stages a card and Alden deploys a low-value Servitor from the deck", () => {
    let state = setupFaction("astral-vanguard", "rumin");
    const staged = state.players[1].hand[0];
    state = accepted(state, { type: "useFactionAbility", player: 1, abilityId: `astral:stage:${staged.id}` });
    expect(state.players[1].deck.at(-1).id).toBe(staged.id);
    expect(state.players[1].turnData.astralNextPaymentBonus).toBe(2);

    state.players[1].deck[state.players[1].deck.length - 1] = {
      id: "test-drop-unit", definitionId: "astral-vanguard-breach-team", factionId: "astral-vanguard",
      name: "Breach Team", type: "servitor", value: 3, rank: "3", suit: "♠"
    };
    const deploy = getLegalActions(state, 1).find((action) => action.abilityId === "astral:deploy:0");
    state = accepted(state, { type: "useFactionAbility", player: 1, abilityId: deploy.abilityId });
    expect(state.lanes[0].facedown[1]).toMatchObject({ definitionId: "astral-vanguard-breach-team", astralDeployedTurn: state.turn });
    expect(state.lanes[0].facedown[1].temporaryValueBonus).toBe(1);
  });
});
