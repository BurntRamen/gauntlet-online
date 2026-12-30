import { createLiveMatchSession } from "../match/LiveMatchSession";
import { LiveSocketAdapter, LocalDuelAdapter } from "./matchAdapters";

const createLocalDuelAdapter = (options) => new LocalDuelAdapter(options);

const {
  applyCommand,
  createMatch,
  getLegalActions,
  projectForPerspective
} = require("@gauntlet/duel-rules");

function latestUpdate(adapter) {
  let update = null;
  const unsubscribe = adapter.subscribe((next) => {
    update = next;
  });
  unsubscribe();
  return update;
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

test("Mekan Guest actions appear in the production controls and enforce once-per-turn use", () => {
  const adapter = createLocalDuelAdapter({ seed: "mekan-controls", gameMode: "factions", factions: { 1: "mekan", 2: "mekan" } });
  const player = adapter.game.players[adapter.controller];
  const card = player.hand.pop();
  player.discard.push(card);
  player.turnData.mekanPaid = [card.id];
  const abilityId = `mekan:encore:${card.id}`;
  const update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities).toContainEqual(expect.objectContaining({ id: abilityId, available: true }));
  update.commands.activateAbility(abilityId);
  expect(adapter.game.players[adapter.controller].discard.find((entry) => entry.id === card.id).mekanGuest).toBeUndefined();
  update.commands.confirmCurrentAction();
  expect(adapter.game.players[adapter.controller].discard.find((entry) => entry.id === card.id).mekanGuest).toBe(true);
  expect(latestUpdate(adapter).viewModel.interactions.abilities.some((entry) => entry.id === abilityId)).toBe(false);
  adapter.dispose();
});

test("Jali Revenant actions require confirmation in the production controls", () => {
  const adapter = createLocalDuelAdapter({ seed: "jali-controls", gameMode: "factions", factions: { 1: "jali", 2: "jali" } });
  const player = adapter.game.players[adapter.controller];
  player.revenants = 2;
  const card = player.hand[0];
  Object.assign(card, { value: 6, rank: "6" });
  const abilityId = `jali:watane:${card.id}`;
  const update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities).toContainEqual(expect.objectContaining({ id: abilityId, available: true }));
  update.commands.activateAbility(abilityId);
  expect(adapter.game.players[adapter.controller].revenants).toBe(2);
  update.commands.confirmCurrentAction();
  expect(adapter.game.players[adapter.controller].revenants).toBe(0);
  expect(adapter.game.players[adapter.controller].hand.find((entry) => entry.id === card.id).temporaryValueBonus).toBe(2);
  adapter.dispose();
});

test("hand blocking enters payment selection immediately and excludes the blocker", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-single-block" });
  const defender = adapter.controller;
  const attacker = defender === 1 ? 2 : 1;
  adapter.game.priority = defender;
  adapter.game.handAttacks = [{
    id: "selection-attack", player: attacker, targetPlayer: defender,
    source: "hand", sourceLane: null,
    card: adapter.game.players[attacker].hand[0], effectiveValue: 10,
    block: [], notes: [], attachedCards: [],
    payment: { player: attacker, cards: [], required: 0, total: 0 }
  }];
  const hand = adapter.game.players[defender].hand;
  adapter.activateHandCard(0);
  expect(adapter.selection.blockerCardIds).toEqual([hand[0].id]);
  expect(adapter.selection.selectionRole).toBe("payment");
  expect(adapter.confirmState().label).toBe("Confirm Block");
  adapter.activateHandCard(1);
  adapter.activateHandCard(2);
  expect(adapter.selection.paymentCardIds).toEqual([hand[1].id, hand[2].id]);
  expect(adapter.selection.blockerCardIds).toEqual([hand[0].id]);
  adapter.activateHandCard(0);
  expect(adapter.selection.kind).toBeNull();
  expect(adapter.selection.blockerCardIds).toEqual([]);
  expect(adapter.selection.paymentCardIds).toEqual([]);
  adapter.dispose();
});

test("support cards explain their type instead of staging an invalid attack or block", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-support-card-guidance" });
  const player = adapter.game.players[adapter.controller];
  const support = makeConstructed(player.hand[0], "bizi-power-conduit", {
    factionId: "bizi",
    name: "Power Conduit",
    type: "contraption"
  });

  adapter.game.priority = adapter.controller;
  adapter.activateHandCard(0);
  expect(adapter.selection.kind).toBeNull();
  expect(adapter.notice).toBe("Power Conduit is a Contraption support card. Only Servitors and standard playing cards can attack.");

  const attacker = adapter.controller === 1 ? 2 : 1;
  adapter.game.handAttacks = [{
    id: "support-guidance-attack", player: attacker, targetPlayer: adapter.controller,
    source: "hand", sourceLane: null,
    card: adapter.game.players[attacker].hand[0], effectiveValue: 10,
    block: [], notes: [], attachedCards: [],
    payment: { player: attacker, cards: [], required: 0, total: 0 }
  }];
  adapter.activateHandCard(0);
  expect(adapter.selection.kind).toBeNull();
  expect(adapter.notice).toBe("Power Conduit is a Contraption support card. Only Servitors and standard playing cards can block.");
  expect(support.type).toBe("contraption");
  adapter.dispose();
});

test("local adapter immediately exposes a production match update", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-opening" });
  const update = latestUpdate(adapter);

  expect(update.source).toBe("local");
  expect(update.presentation).toEqual({
    renderer: "babylon-shared",
    motionContract: "gauntlet.card-motion.collision-safe.v1"
  });
  expect(update.viewModel.hand).toHaveLength(8);
  expect(update.viewModel.lanes).toHaveLength(3);
  expect(update.viewModel.revision).toBe(0);
  expect(update.commands.confirmCurrentAction).toEqual(expect.any(Function));
  expect(update.controls.canConcede).toBe(true);
  expect(update.viewModel.instruction).toMatch(
    /^Player [12] has priority: select a hand card for an independent attack, or pass\.$/
  );
  adapter.dispose();
});

test("production view announces defeat pending while play can still continue", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-defeat-pending" });
  adapter.game.players[2].life = 0;
  adapter.game.phase = "priority";

  const update = latestUpdate(adapter);

  expect(update.viewModel.defeatPending).toMatchObject({ active: true });
  expect(update.viewModel.defeatPending.message).toMatch(/still attack, block, activate abilities, and regain life/i);
  expect(update.viewModel.phase).toBe("priority");
  adapter.dispose();
});

test("an underpaid attack stays staged and explains why confirmation was rejected", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-rejected-attack" });
  const before = adapter.game.actionHistory.length;
  adapter.activateHandCard(0);
  expect(adapter.confirmState().disabled).toBe(true);

  adapter.confirmCurrentAction();

  expect(adapter.game.actionHistory).toHaveLength(before);
  expect(adapter.selection.kind).toBe("handAttack");
  expect(latestUpdate(adapter).viewModel.instruction).toMatch(/^Unable to attack\./);
  adapter.dispose();
});

test("local adapter automatically finalizes portable record-v2 history after a completed match", async () => {
  const saved = [];
  const adapter = new LocalDuelAdapter({
    seed: "portable-local-adapter",
    matchId: "77777777-7777-4777-8777-777777777777",
    startedAt: "2026-08-09T12:00:00.000Z",
    onCompletedMatchArtifact: async (artifact) => { saved.push(artifact); return { status: "saved" }; }
  });
  const result = await adapter.dispatch({ type: "concede" });
  expect(result.accepted).toBe(true);
  await adapter.completedMatchSave;
  expect(saved).toHaveLength(1);
  expect(saved[0].record).toMatchObject({
    recordVersion: 2,
    matchId: "77777777-7777-4777-8777-777777777777",
    mode: "basic",
    completion: { status: "finalized", consequences: [] }
  });
  expect(saved[0].record.publicReplayFrames.length).toBeGreaterThan(0);
  expect(saved[0].record.leagueEvidence.length).toBeGreaterThan(0);
});

test("live and offline adapters expose the same collision-safe presentation contract", () => {
  const local = createLocalDuelAdapter({ seed: "shared-presentation-local" });
  const live = new LiveSocketAdapter({ seed: "shared-presentation-live" });
  live.game = local.game;

  expect(live.createUpdate().presentation).toEqual(latestUpdate(local).presentation);
  expect(live.createUpdate().source).toBe("live");
  local.dispose();
  live.dispose();
});

test("local play gives actionable guidance through all six placement opportunities", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-placement-guidance" });
  let update = latestUpdate(adapter);

  update.commands.passPriority();
  update = latestUpdate(adapter);
  update.privacy.reveal();
  update = latestUpdate(adapter);
  update.commands.passPriority();
  update = latestUpdate(adapter);

  expect(update.viewModel.phase).toBe("end");
  expect(update.viewModel.instruction).toMatch(
    /^Placement 1 of 6 · Player [12]: choose a combatant for the Commitment Zone in Lane 1, or skip\.$/
  );
  expect(update.viewModel.interactions.passLabel).toBe("Skip Lane");

  update.privacy.reveal();
  update = latestUpdate(adapter);
  update.commands.passPriority();
  update = latestUpdate(adapter);

  expect(update.viewModel.instruction).toMatch(
    /^Placement 2 of 6 · Player [12]: choose a combatant for the Commitment Zone in Lane 1, or skip\.$/
  );
  adapter.dispose();
});

test("local adapter keeps hand attacks independent and uses revisioned commands", async () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-attack" });
  let update = latestUpdate(adapter);
  const state = update.diagnostics.game;
  const hand = state.players[state.priority].hand;
  const attackerIndex = hand.findIndex((card) => card.value <= 4);
  const attacker = hand[attackerIndex];
  const paymentIndex = hand.findIndex((card, index) => index !== attackerIndex && card.value >= attacker.value);

  update.commands.activateHandCard(attackerIndex);
  update = latestUpdate(adapter);
  update.commands.activateHandCard(paymentIndex);
  update = latestUpdate(adapter);
  update.commands.confirmCurrentAction();
  update = latestUpdate(adapter);

  expect(update.diagnostics.revision).toBe(1);
  expect(update.diagnostics.game.handAttacks).toHaveLength(1);
  expect(update.diagnostics.game.handAttacks[0]).toEqual(expect.objectContaining({
    source: "hand",
    sourceLane: null
  }));
  expect(update.diagnostics.game.lanes.every((lane) => lane.attack == null)).toBe(true);
  expect(update.privacy.required).toBe(true);
  adapter.dispose();
});


test("unavailable lanes explain why they cannot attack", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-empty-lane-reasons" });
  const update = latestUpdate(adapter);
  expect(update.viewModel.interactions.legalLanes).toEqual([]);
  expect(update.viewModel.interactions.laneUnavailableReasons).toEqual([
    "Lane 1 has no face-down card available to attack.",
    "Lane 2 has no face-down card available to attack.",
    "Lane 3 has no face-down card available to attack."
  ]);
  adapter.dispose();
});

test("local adapter supports a privacy-safe perspective handoff", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-privacy" });
  adapter.setController(2);
  let update = latestUpdate(adapter);
  expect(update.privacy.required).toBe(true);
  expect(update.viewModel.perspective.player).toBe(2);
  expect(update.viewModel.hand.every((card) => card.raw?.id?.startsWith("p2-"))).toBe(true);

  update.privacy.reveal();
  update = latestUpdate(adapter);
  expect(update.privacy.required).toBe(false);
  adapter.dispose();
});



test("card inspection is adapter-owned and resets with the match", () => {
  const adapter = createLocalDuelAdapter({ seed: "adapter-inspection" });
  let update = latestUpdate(adapter);
  const handCard = update.viewModel.hand[0];
  const card = handCard.raw;

  update.commands.inspectCard(card);
  update = latestUpdate(adapter);
  expect(update.inspection).toEqual(expect.objectContaining({
    id: card.id,
    label: expect.any(String),
    value: card.value
  }));

  adapter.reset();
  update = latestUpdate(adapter);
  expect(update.inspection).toBeNull();
  adapter.dispose();
});

test("faction abilities use the same direct-manipulation adapter contract", () => {
  const adapter = createLocalDuelAdapter({
    seed: "adapter-frumo",
    gameMode: "factions",
    factions: {
      1: { id: "frumo", name: "Frumo" },
      2: { id: "frumo", name: "Frumo" }
    }
  });
  let update = latestUpdate(adapter);
  const ability = update.viewModel.interactions.abilities
    .find((entry) => entry.id === "polea-place");
  expect(ability).toBeDefined();

  update.commands.activateAbility("polea-place");
  update = latestUpdate(adapter);
  update.commands.activateHandCard(0);
  update = latestUpdate(adapter);
  update.commands.activateLane(0, "local");
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.confirmDisabled).toBe(false);
  update.commands.confirmCurrentAction();
  update = latestUpdate(adapter);

  const controller = update.diagnostics.actionHistory.at(-1).player;
  expect(update.diagnostics.game.lanes[0].facedown[controller]).not.toBeNull();
  expect(update.diagnostics.revision).toBe(1);
  adapter.dispose();
});


test("Polea can move one occupied lane card into an empty lane", () => {
  const adapter = createLocalDuelAdapter({
    seed: "adapter-polea-move",
    gameMode: "factions",
    factions: {
      1: { id: "frumo", name: "Frumo" },
      2: { id: "frumo", name: "Frumo" }
    }
  });
  const player = adapter.controller;
  const card = adapter.game.players[player].hand.shift();
  adapter.game.lanes[0].facedown[player] = card;
  let update = latestUpdate(adapter);

  update.commands.activateAbility("polea-swap");
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.legalLanes).toEqual([0, 1, 2]);
  update.commands.activateLane(0, "local");
  update.commands.activateLane(2, "local");
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.confirmDisabled).toBe(false);
  update.commands.confirmCurrentAction();

  expect(adapter.game.lanes[0].facedown[player]).toBeNull();
  expect(adapter.game.lanes[2].facedown[player].id).toBe(card.id);
  adapter.dispose();
});

test("Hera is an explicit payment choice with a visible +2 preview", () => {
  const adapter = createLocalDuelAdapter({
    seed: "adapter-hera",
    gameMode: "factions",
    factions: {
      1: { id: "bizi", name: "Bizi" },
      2: { id: "bizi", name: "Bizi" }
    }
  });
  const player = adapter.controller;
  const hand = adapter.game.players[player].hand;
  const attackerIndex = 0;
  const paymentIndex = 1;
  hand[attackerIndex].value = 4;
  hand[attackerIndex].rank = "4";
  hand[paymentIndex].value = 2;
  hand[paymentIndex].rank = "2";
  adapter.game.players[player].turnData.suitsPlayedThisTurn = [hand[paymentIndex].suit];

  let update = latestUpdate(adapter);
  update.commands.activateHandCard(attackerIndex);
  update = latestUpdate(adapter);
  update.commands.activateHandCard(paymentIndex);
  update = latestUpdate(adapter);
  const hera = update.viewModel.interactions.abilities.find((ability) => ability.id === "hera-payment");
  expect(hera).toEqual(expect.objectContaining({ available: true, active: false }));
  expect(update.viewModel.payment.total).toBe(hand[paymentIndex].value);

  update.commands.activateAbility("hera-payment");
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities.find((ability) => ability.id === "hera-payment").active).toBe(true);
  expect(update.viewModel.payment.total).toBe(hand[paymentIndex].value + 2);
  expect(update.viewModel.interactions.confirmDisabled).toBe(false);
  adapter.dispose();
});

test.each([false, true])("registered-family third-attack payment stays an explicit production control (authored=%s)", authored => {
  const adapter = createLocalDuelAdapter({
    seed: "adapter-meerus",
    gameMode: "factions",
    factions: {
      1: authored ? { id: "auth-faction-11111111-1111-4111-8111-111111111111", name: "Glass dynasty", origin: "admin-faction-v1", campaignOnly: true, mechanicFamily: { version: 1, id: "rumin" }, mechanics: { id: "imperial-rhythm", version: 1, parameters: { fourthAttackBonus: 5 } } } : { id: "rumin", name: "Rumin" },
      2: { id: "rumin", name: "Rumin" }
    }
  });
  const player = adapter.controller;
  const hand = adapter.game.players[player].hand;
  const attackerIndex = 0;
  hand[attackerIndex].value = 3;
  hand[attackerIndex].rank = "3";
  adapter.game.players[player].turnData.attacksDeclaredThisTurn = 1;
  adapter.game.players[player].turnData.ruminFreeThirdReady = true;

  let update = latestUpdate(adapter);
  update.commands.activateHandCard(attackerIndex);
  update = latestUpdate(adapter);
  const meerus = update.viewModel.interactions.abilities
    .find((ability) => ability.id === "meerus-free-attack");
  expect(meerus).toEqual(expect.objectContaining({ available: true, active: false }));
  expect(update.viewModel.payment.required).toBe(3);
  expect(update.viewModel.interactions.confirmDisabled).toBe(true);

  update.commands.activateAbility("meerus-free-attack");
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities
    .find((ability) => ability.id === "meerus-free-attack").active).toBe(true);
  expect(update.viewModel.payment.required).toBe(0);
  expect(update.viewModel.interactions.confirmDisabled).toBe(false);

  update.commands.confirmCurrentAction();
  update = latestUpdate(adapter);
  expect(update.diagnostics.game.handAttacks[0].payment.required).toBe(0);
  expect(update.diagnostics.game.players[player].turnData.ruminFreeThirdReady).toBe(false);
  adapter.dispose();
});

test("constructed payment choices appear contextually and update the payment preview", () => {
  const adapter = createLocalDuelAdapter({
    seed: "adapter-constructed-forum",
    gameMode: "factions",
    factions: {
      1: { id: "rumin", name: "Rumin" },
      2: { id: "sheen", name: "Sheen" }
    }
  });
  const hand = adapter.game.players[adapter.controller].hand;
  const attackerIndex = 0;
  const paymentIndex = 1;
  hand[attackerIndex].value = 3;
  hand[attackerIndex].rank = "3";
  hand[paymentIndex].value = 2;
  hand[paymentIndex].rank = "2";
  makeConstructed(hand[attackerIndex], "rumin-forum-ledger-runner");

  let update = latestUpdate(adapter);
  update.commands.activateHandCard(attackerIndex);
  update = latestUpdate(adapter);
  update.commands.activateHandCard(paymentIndex);
  update = latestUpdate(adapter);
  const forumChoice = update.viewModel.interactions.abilities
    .find((ability) => ability.id === `constructed:forum-ledger:${hand[paymentIndex].id}`);
  expect(forumChoice).toEqual(expect.objectContaining({ available: true, active: false }));
  expect(update.viewModel.payment.total).toBe(2);

  update.commands.activateAbility(forumChoice.id);
  update = latestUpdate(adapter);
  expect(update.viewModel.payment.total).toBe(3);
  expect(update.viewModel.interactions.confirmDisabled).toBe(false);
  update.commands.confirmCurrentAction();
  update = latestUpdate(adapter);
  expect(update.diagnostics.game.handAttacks[0].notes).toContain("Stockbroker's Gloves payment +1");
  adapter.dispose();
});

test("persistent Armament activation is a visible explicit same-lane choice", () => {
  const adapter = createLocalDuelAdapter({
    seed: "adapter-constructed-weapon",
    gameMode: "factions",
    factions: {
      1: { id: "rumin", name: "Rumin" },
      2: { id: "sheen", name: "Sheen" }
    }
  });
  const player = adapter.controller;
  const hand = adapter.game.players[player].hand;
  const attacker = hand.splice(0, 1)[0];
  const weapon = hand.splice(1, 1)[0];
  attacker.value = 2;
  attacker.rank = "2";
  hand[0].value = 8;
  hand[0].rank = "8";
  makeConstructed(attacker, "rumin-senate-vault-guard", { type: "servitor", name: "Rumin Warrior" });
  makeConstructed(weapon, "rumin-rumie-vault-shield", { type: "armament", name: "Legionary Armaments" });
  weapon.supportState = { version: "gauntlet.support.v1", laneIndex: 0, duration: "until-text-removes", charges: null,
    discardCondition: "explicit-removal-only", permission: "paid-support", exhausted: false };
  adapter.game.lanes[0].facedown[player] = attacker;
  adapter.game.lanes[0].support[player] = weapon;

  let update = latestUpdate(adapter);
  update.commands.activateLane(0, "local");
  update = latestUpdate(adapter);
  update.commands.activateHandCard(0);
  update = latestUpdate(adapter);
  const armChoice = update.viewModel.interactions.abilities
    .find((ability) => ability.id === `constructed:arm:${weapon.id}`);
  expect(armChoice).toEqual(expect.objectContaining({ active: false, available: true }));

  update.commands.activateAbility(`constructed:arm:${weapon.id}`);
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities
    .find((ability) => ability.id === `constructed:arm:${weapon.id}`).active).toBe(true);
  update.commands.confirmCurrentAction();
  update = latestUpdate(adapter);
  expect(update.diagnostics.game.lanes[0].attack.notes).toContain("Legionary Armaments exhausted +2");
  expect(update.diagnostics.game.lanes[0].facedown[player]).toBeNull();
  expect(update.diagnostics.game.lanes[0].support[player].id).toBe(weapon.id);
  expect(update.diagnostics.game.lanes[0].support[player].supportState.exhausted).toBe(true);
  adapter.dispose();
});

test.each([
  {
    name: "Board of Directors' Insignia",
    faction: "rumin",
    abilityId: "constructed:jewel-bank",
    configure: (adapter) => {
      adapter.game.players[adapter.controller].turnData.ruminJewelBankAvailable = true;
    },
    expectedNote: "Board of Directors' Insignia payment +2"
  },
  {
    name: "Vital Grove",
    faction: "sheen",
    supportDefinitionId: "sheen-beli-awakened",
    abilityId: "constructed:beli-awakened",
    configure: (adapter) => {
      adapter.game.players[adapter.controller].hand[0].type = "servitor";
      adapter.game.players[adapter.controller].turnData.beliAwakenedReady = true;
    },
    expectedNote: "Vital Grove +3"
  },
  {
    name: "Searchlight Beacon",
    faction: "bizi",
    definitionId: "bizi-sandstorm-processor",
    abilityId: "constructed:sandstorm",
    configure: (adapter) => {
      adapter.game.players[adapter.controller].accelerationCounters = 2;
    },
    expectedNote: "Searchlight Beacon +2"
  },
  {
    name: "Incinerator Turret",
    faction: "bizi",
    definitionId: "bizi-voltaric-ultimatum",
    abilityId: "constructed:voltaric",
    configure: (adapter) => {
      adapter.game.players[adapter.controller].accelerationCounters = 2;
    },
    expectedNote: "Incinerator Turret +5"
  },
  {
    name: "Armored Battleship",
    faction: "bizi",
    definitionId: "bizi-constanti-sunforge",
    abilityId: "constructed:sunforge:2",
    configure: (adapter) => {
      adapter.game.players[adapter.controller].accelerationCounters = 2;
    },
    expectedNote: "Armored Battleship spent 2 +4"
  },
  {
    name: "Interference Matrix",
    faction: "bizi",
    abilityId: "constructed:prime:2",
    configure: (adapter) => {
      const player = adapter.game.players[adapter.controller];
      player.accelerationCounters = 2;
      player.turnData.biziPrimeSignalAvailable = 2;
    },
    expectedNote: "Interference Matrix +2"
  }
])("$name is selectable and submitted by the production interaction controller", ({
  faction,
  definitionId,
  supportDefinitionId,
  abilityId,
  configure,
  expectedNote
}) => {
  const adapter = createLocalDuelAdapter({
    seed: `adapter-${abilityId}`,
    gameMode: "factions",
    factions: {
      1: { id: faction, name: faction },
      2: { id: "frumo", name: "Frumo" }
    }
  });
  const player = adapter.controller;
  const hand = adapter.game.players[player].hand;
  hand[0].value = 4;
  hand[0].rank = "4";
  hand[1].value = 10;
  hand[1].rank = "10";
  if (definitionId) makeConstructed(hand[0], definitionId);
  if (supportDefinitionId) {
    makeConstructed(hand[2], supportDefinitionId, { type: "shelter" });
    const support = hand.splice(2, 1)[0];
    adapter.game.lanes[0].support[adapter.controller] = support;
  }
  configure(adapter);

  let update = latestUpdate(adapter);
  update.commands.activateHandCard(0);
  update = latestUpdate(adapter);
  update.commands.activateHandCard(1);
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities).toContainEqual(expect.objectContaining({
    id: abilityId,
    active: false,
    available: true
  }));

  update.commands.activateAbility(abilityId);
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities).toContainEqual(expect.objectContaining({
    id: abilityId,
    active: true
  }));
  update.commands.confirmCurrentAction();
  update = latestUpdate(adapter);
  expect(update.diagnostics.game.handAttacks[0].notes).toContain(expectedNote);
  adapter.dispose();
});


test("Deep Dive's private inspection is staged beside placement in Play mode", () => {
  const adapter = createLocalDuelAdapter({
    seed: "adapter-deckhand-placement",
    gameMode: "factions",
    factions: {
      1: { id: "frumo", name: "Frumo" },
      2: { id: "frumo", name: "Frumo" }
    }
  });
  const placementPlayer = adapter.game.startingPriorityThisTurn;
  const card = adapter.game.players[placementPlayer].hand[0];
  makeConstructed(card, "frumo-deckhand-diver", { name: "Deep Dive" });
  let update = latestUpdate(adapter);
  update.commands.passPriority();
  update = latestUpdate(adapter);
  update.privacy.reveal();
  update = latestUpdate(adapter);
  update.commands.passPriority();
  update = latestUpdate(adapter);
  update.privacy.reveal();
  update = latestUpdate(adapter);

  const player = adapter.controller;
  expect(player).toBe(placementPlayer);
  update.commands.activateLane(0, "local");
  update = latestUpdate(adapter);
  update.commands.activateHandCard(0);
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities).toContainEqual(expect.objectContaining({
    id: "constructed:deckhand-peek",
    active: false,
    available: true
  }));
  update.commands.activateAbility("constructed:deckhand-peek");
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities).toContainEqual(expect.objectContaining({
    id: "constructed:deckhand-peek",
    active: true
  }));
  update.commands.confirmCurrentAction();
  update = latestUpdate(adapter);
  expect(update.diagnostics.game.lastEvents).toEqual(expect.arrayContaining([
    expect.objectContaining({ type: "card.peeked", viewer: player })
  ]));
  adapter.dispose();
});

test("Rally the Crew presents an explicit attack-or-block choice during Polea inspection", () => {
  const adapter = createLocalDuelAdapter({
    seed: "adapter-last-gamble",
    gameMode: "factions",
    factions: {
      1: { id: "frumo", name: "Frumo" },
      2: { id: "frumo", name: "Frumo" }
    }
  });
  const player = adapter.controller;
  const opponent = player === 1 ? 2 : 1;
  const gamble = adapter.game.players[player].hand.shift();
  const target = adapter.game.players[opponent].hand.shift();
  makeConstructed(gamble, "frumo-the-last-gamble", { type: "tactic", name: "Rally the Crew" });
  adapter.game.lanes[0].facedown[player] = gamble;
  adapter.game.lanes[1].facedown[opponent] = target;

  let update = latestUpdate(adapter);
  update.commands.activateAbility("polea-peek");
  update = latestUpdate(adapter);
  update.commands.activateLane(1, "opponent");
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: "constructed:last-gamble:attack", active: false }),
    expect.objectContaining({ id: "constructed:last-gamble:block", active: false })
  ]));
  update.commands.activateAbility("constructed:last-gamble:attack");
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities).toContainEqual(expect.objectContaining({
    id: "constructed:last-gamble:attack",
    active: true
  }));
  update.commands.confirmCurrentAction();
  update = latestUpdate(adapter);
  expect(update.diagnostics.game.players[player].turnData).toEqual(expect.objectContaining({
    frumoNextActionBonus: 4,
    frumoNextActionKind: "attack"
  }));
  adapter.dispose();
});

function createLiveProjection(seed = "live-adapter", player = 1) {
  const state = createMatch({ seed }).state;
  const projected = projectForPerspective(state, player);
  projected.legalActions = getLegalActions(state, player);
  return projected;
}

test.each(["basic", "factions"])("uses authoritative combat response controls in %s play", async (gameMode) => {
  const { state } = createMatch({ seed: "combat-response-controls", gameMode });
  const attacker = state.priority;
  const defender = attacker === 1 ? 2 : 1;
  const [attackCard, ...payment] = [...state.players[attacker].hand].sort((left, right) => left.value - right.value);
  const declared = applyCommand(state, {
    type: "declareHandAttack", player: attacker, attackerCardId: attackCard.id, paymentCardIds: [payment.at(-1).id]
  });
  expect(declared.accepted).toBe(true);

  const socket = { emit: jest.fn() };
  const createAdapter = (player) => new LiveSocketAdapter({
    game: projectForPerspective(declared.state, player), player, socket, connected: true
  });
  const attackAdapter = createAdapter(attacker);
  const defendAdapter = createAdapter(defender);
  expect(latestUpdate(attackAdapter).viewModel.interactions).toMatchObject({
    passLabel: "Resolve Combat", passDisabled: true
  });
  expect(latestUpdate(defendAdapter).viewModel.interactions).toMatchObject({
    passLabel: "Take Damage", passDisabled: false
  });
  attackAdapter.commands.passPriority();
  expect(socket.emit).not.toHaveBeenCalled();

  const declined = applyCommand(declared.state, {
    type: "declineBlock", player: defender, attackId: declared.state.handAttacks[0].id
  });
  expect(declined.accepted).toBe(true);
  attackAdapter.update({ game: projectForPerspective(declined.state, attacker) });
  if (gameMode === "basic") {
    expect(latestUpdate(attackAdapter).viewModel.interactions.passLabel).toBe("Pass Priority");
    expect(declined.animationEvents.some(event => event.type === "damage.calculated")).toBe(true);
  } else {
    const renewedResponse = { ...declined.state, priorityPassed: { 1: false, 2: false } };
    attackAdapter.update({ game: projectForPerspective(renewedResponse, attacker) });
    expect(latestUpdate(attackAdapter).viewModel.interactions).toMatchObject({
      passLabel: "Pass Priority", passDisabled: false
    });
    attackAdapter.update({ game: projectForPerspective(declined.state, attacker) });
    const ready = latestUpdate(attackAdapter);
    expect(ready.viewModel.interactions).toMatchObject({ passLabel: "Resolve Combat", passDisabled: false });
    socket.emit.mockImplementation((event, envelope, acknowledge) => {
      const resolved = applyCommand(declined.state, envelope);
      acknowledge({ commandId: envelope.commandId, accepted: resolved.accepted, revision: resolved.state.revision });
    });
    expect((await ready.commands.passPriority()).accepted).toBe(true);
    expect(socket.emit).toHaveBeenCalledWith(
      "duelCommand", expect.objectContaining({ command: { type: "passPriority" } }), expect.any(Function)
    );
  }
  attackAdapter.dispose();
  defendAdapter.dispose();
});

test("live adapter builds the production view model from a sanitized game snapshot", () => {
  const game = createLiveProjection();
  const adapter = new LiveSocketAdapter({
    game,
    player: 1,
    role: "player",
    socket: { emit: jest.fn() },
    connected: true
  });
  const update = latestUpdate(adapter);

  expect(update.source).toBe("live");
  expect(update.viewModel.hand).toHaveLength(8);
  expect(update.viewModel.lanes).toHaveLength(3);
  expect(update.viewModel.perspective.player).toBe(1);
  expect(update.viewModel.bottom.deckCount).toBe(44);
  expect(update.viewModel.top.deckCount).toBe(44);
  expect(update.viewModel.top.handCount).toBe(8);
  expect(update.diagnostics.revision).toBe(game.revision);
  expect(update.connected).toBe(true);
  adapter.dispose();
});

test("live adapter owns semantic envelopes and presents server rejection", async () => {
  const game = createLiveProjection("live-rejection");
  const socket = {
    emit: jest.fn((eventName, envelope, acknowledge) => {
      acknowledge({
        commandId: envelope.commandId,
        accepted: false,
        revision: game.revision,
        rejection: {
          code: "STALE_REVISION",
          message: "The match advanced before that action was confirmed."
        }
      });
    })
  };
  const adapter = new LiveSocketAdapter({
    game,
    player: 1,
    socket,
    connected: true
  });

  const result = await adapter.dispatch({ type: "passPriority" });
  const update = latestUpdate(adapter);

  expect(result.accepted).toBe(false);
  expect(socket.emit).toHaveBeenCalledWith(
    "duelCommand",
    expect.objectContaining({
      baseRevision: game.revision,
      actorPlayerId: 1,
      command: { type: "passPriority" }
    }),
    expect.any(Function)
  );
  expect(update.viewModel.statusNotice).toBe(
    "The match advanced before that action was confirmed. Nothing was spent by this rejected action."
  );
  expect(update.viewModel.instruction).toMatch(/^Player 1 has priority:/);
  adapter.dispose();
});

test("live adapter requires server-authored legal actions", () => {
  const game = createLiveProjection("live-server-legality");
  delete game.legalActions;
  const adapter = new LiveSocketAdapter({
    game,
    player: 1,
    socket: { emit: jest.fn() },
    connected: true
  });

  const update = latestUpdate(adapter);
  expect(update.legalActions).toEqual([]);
  expect(update.diagnostics.legalActions).toEqual([]);
  adapter.dispose();
});

test("live adapter command identifiers remain unique after adapter remounting", async () => {
  const game = createLiveProjection("live-command-identity");
  const envelopes = [];
  const socket = {
    emit: jest.fn((eventName, envelope, acknowledge) => {
      envelopes.push(envelope);
      acknowledge({
        commandId: envelope.commandId,
        accepted: false,
        revision: game.revision,
        rejection: { code: "TEST_REJECTION", message: "Test complete." }
      });
    })
  };

  const first = new LiveSocketAdapter({ game, player: 1, socket, connected: true });
  const second = new LiveSocketAdapter({ game, player: 1, socket, connected: true });
  await first.dispatch({ type: "passPriority" });
  await second.dispatch({ type: "passPriority" });

  expect(envelopes[0].commandId).not.toBe(envelopes[1].commandId);
  expect(envelopes[0]).toEqual(expect.objectContaining({
    commandSchemaVersion: expect.any(Number),
    eventSchemaVersion: expect.any(Number),
    rulesVersion: expect.any(String)
  }));
  first.dispose();
  second.dispose();
});

test("live adapter discards unconfirmed selection when transport disconnects", () => {
  const game = createLiveProjection("live-disconnect");
  const adapter = new LiveSocketAdapter({
    game,
    player: 1,
    socket: { emit: jest.fn() },
    connected: true
  });
  adapter.selection = { ...adapter.selection, kind: "handAttack", attackerCardId: game.players[1].hand[0].id };
  adapter.pendingCommand = { commandId: "interrupted-command", baseRevision: game.revision };
  adapter.pendingControl = { type: "offerDraw" };

  adapter.update({ game, player: 1, connected: false });
  const update = latestUpdate(adapter);

  expect(adapter.selection.kind).toBeNull();
  expect(adapter.pendingCommand).toBeNull();
  expect(adapter.pendingControl).toBeNull();
  expect(adapter.commandStatus.state).toBe("interrupted");
  expect(adapter.controlStatus.state).toBe("interrupted");
  expect(update.connected).toBe(false);
  expect(update.viewModel.interactions.confirmDisabled).toBe(true);
  expect(update.viewModel.hand.every((card) => card.unavailable)).toBe(true);

  adapter.update({ game, player: 1, connected: true });
  expect(adapter.createUpdate().viewModel.statusNotice).toMatch(/last action.s outcome is still unknown/i);
  adapter.dispose();
});

test("live adapter ignores a late acknowledgement after disconnect interrupts the command", async () => {
  const game = createLiveProjection("live-late-acknowledgement");
  let acknowledgeCommand;
  const socket = {
    emit: jest.fn((eventName, envelope, acknowledge) => {
      if (eventName === "duelCommand") acknowledgeCommand = acknowledge;
    })
  };
  const adapter = new LiveSocketAdapter({ game, player: 1, socket, connected: true });

  const commandPromise = adapter.dispatch({ type: "passPriority" });
  expect(adapter.pendingCommand).not.toBeNull();
  adapter.update({ game, player: 1, connected: false });
  acknowledgeCommand({
    commandId: adapter.commandStatus.commandId,
    accepted: true,
    revision: game.revision + 1
  });

  expect((await commandPromise).accepted).toBe(true);
  const update = adapter.createUpdate();
  expect(update.diagnostics.commandStatus.state).toBe("interrupted");
  expect(update.viewModel.statusNotice).toMatch(/connection interrupted/i);
  adapter.dispose();
});

test("live adapter settles a lost acknowledgement as soon as the committed action is published", async () => {
  const game = createLiveProjection("live-published-before-ack");
  const emit = jest.fn();
  const adapter = new LiveSocketAdapter({ game, player: 1, socket: { emit }, connected: true });

  const completed = adapter.dispatch({ type: "passPriority" });
  const [, envelope, acknowledge] = emit.mock.calls[0];
  adapter.update({ game: { ...game, revision: game.revision + 1, lastCommandId: "other-action" } });
  expect(adapter.createUpdate().diagnostics.pendingCommandId).toBe(envelope.commandId);

  const revision = game.revision + 2;
  adapter.update({ game: { ...game, revision, lastCommandId: envelope.commandId } });
  expect(await completed).toMatchObject({ accepted: true, commandId: envelope.commandId, revision });
  expect(emit).toHaveBeenCalledTimes(1);
  expect(adapter.createUpdate().diagnostics.commandStatus.state).toBe("presented");
  acknowledge({ commandId: envelope.commandId, accepted: false, rejection: { code: "STALE_REVISION" } });
  expect(adapter.commandResults.get(envelope.commandId).accepted).toBe(true);
  adapter.dispose();
});

test.each([0, 1])("live adapter retries a lane skip after four seconds and accepts either receipt (send %i)", async (receiptSend) => {
  jest.useFakeTimers();
  const game = createLiveProjection("live-lane-skip-retry");
  const emit = jest.fn();
  const adapter = new LiveSocketAdapter({ game, player: 1, socket: { emit }, connected: true });
  try {
    const completion = adapter.dispatch({ type: "skipPlacement", laneIndex: 1 });
    jest.advanceTimersByTime(3999);
    expect(emit).toHaveBeenCalledTimes(1);
    expect(adapter.createUpdate().viewModel.interactions.passDisabled).toBe(true);

    jest.advanceTimersByTime(1);
    expect(emit).toHaveBeenCalledTimes(2);
    const [, originalEnvelope] = emit.mock.calls[0];
    const [, retryEnvelope] = emit.mock.calls[1];
    expect(retryEnvelope).toBe(originalEnvelope);

    const receipt = { commandId: originalEnvelope.commandId, accepted: true, revision: game.revision + 1 };
    emit.mock.calls[receiptSend][2](receipt);
    expect(await completion).toEqual(receipt);
    adapter.update({ game: { ...game, revision: receipt.revision, lastCommandId: receipt.commandId } });
    jest.advanceTimersByTime(25000);
    expect(emit).toHaveBeenCalledTimes(2);
    expect(adapter.createUpdate().diagnostics.commandStatus.state).toBe("presented");
  } finally {
    adapter.dispose();
    jest.useRealTimers();
  }
});

test("live adapter rechecks the same action after durable storage cannot confirm it", async () => {
  const game = createLiveProjection("live-uncertain-storage");
  let commandId;
  let checks = 0;
  const emit = jest.fn((eventName, payload, acknowledge) => {
    if (eventName === "duelCommand") {
      commandId = payload.commandId;
      acknowledge({ accepted: false, rejection: { code: "RUNTIME_UNAVAILABLE" } });
      return;
    }
    expect(payload.commandId).toBe(commandId);
    if (++checks === 1) {
      acknowledge({ accepted: true, snapshot: game });
      return;
    }
    const revision = game.revision + 1;
    acknowledge({
      accepted: true,
      snapshot: { ...game, revision, lastCommandId: "opponents-next-action" },
      commandResult: { accepted: true, commandId, revision }
    });
  });
  const session = createLiveMatchSession({
    socket: { emit },
    initialState: { game, player: 1, role: "player", connected: true }
  });
  const adapter = new LiveSocketAdapter({ session });
  await adapter.connect();

  expect((await adapter.dispatch({ type: "passPriority" })).rejection.code).toBe("COMMAND_STATUS_UNKNOWN");
  expect(adapter.createUpdate().viewModel.statusNotice).not.toMatch(/nothing was spent/i);
  expect(adapter.createUpdate().viewModel.interactions.passDisabled).toBe(true);
  await adapter.commands.checkMatchStatus();
  expect(adapter.createUpdate().diagnostics.commandStatus.state).toBe("presented");
  expect(emit.mock.calls.filter(([name]) => name === "duelCommand")).toHaveLength(1);
  adapter.dispose();
  session.dispose();
});

test.each([0, 1])("live adapter retries an unconfirmed envelope only if the table is unchanged (%i extra revisions)", async (extraRevisions) => {
  const game = createLiveProjection("live-retry-unconfirmed");
  const submitted = [];
  let statusChecks = 0;
  const emit = jest.fn((eventName, payload, acknowledge) => {
    if (eventName === "duelCommand") {
      submitted.push(payload);
      if (submitted.length === 1) {
        acknowledge({ accepted: false, rejection: { code: "RUNTIME_UNAVAILABLE" } });
        return;
      }
      session.update({
        game: { ...game, revision: game.revision + 1, lastCommandId: payload.commandId }
      });
      return;
    }
    statusChecks += 1;
    const revision = game.revision + (statusChecks > 1 ? extraRevisions : 0);
    acknowledge({ accepted: true, snapshot: { ...game, revision }, commandResult: null });
  });
  const session = createLiveMatchSession({
    socket: { emit },
    initialState: { game, player: 1, role: "player", connected: true }
  });
  const adapter = new LiveSocketAdapter({ session });
  await adapter.connect();

  expect((await adapter.dispatch({ type: "passPriority" })).rejection.code).toBe("COMMAND_STATUS_UNKNOWN");
  await adapter.commands.checkMatchStatus();

  expect(submitted).toEqual(extraRevisions ? [submitted[0]] : [submitted[0], submitted[0]]);
  expect(adapter.createUpdate().diagnostics.commandStatus.state).toBe(extraRevisions ? "unknown" : "presented");
  adapter.dispose();
  session.dispose();
});

test("live adapter allows durable match completion to finish before timing out", () => {
  const game = createLiveProjection("live-durable-completion-timeout");
  const adapter = new LiveSocketAdapter({
    game,
    player: 1,
    socket: { emit: jest.fn() },
    connected: true
  });

  expect(adapter.acknowledgementTimeoutMs).toBe(20000);
  adapter.dispose();
});

test("live adapter serializes gameplay commands and acknowledged match controls", async () => {
  const game = createLiveProjection("live-command-control-serialization");
  const acknowledgements = {};
  const socket = {
    emit: jest.fn((eventName, ...args) => {
      acknowledgements[eventName] = args.find((entry) => typeof entry === "function");
    })
  };
  const adapter = new LiveSocketAdapter({ game, player: 1, socket, connected: true });

  const gameplayPromise = adapter.dispatch({ type: "passPriority" });
  let update = adapter.createUpdate();
  expect(update.viewModel.hand.every((card) => card.unavailable)).toBe(true);
  expect(update.controls.canOfferDraw).toBe(false);
  const blockedControl = await adapter.dispatchControl({ type: "offerDraw" });
  expect(blockedControl.rejection.code).toBe("COMMAND_PENDING");
  acknowledgements.duelCommand({
    commandId: adapter.pendingCommand.commandId,
    accepted: true,
    revision: game.revision + 1
  });
  await gameplayPromise;
  expect(adapter.createUpdate().diagnostics.commandStatus.state).toBe("acknowledged");
  expect(adapter.createUpdate().viewModel.interactions.passDisabled).toBe(true);
  expect((await adapter.dispatchControl({ type: "offerDraw" })).rejection.code).toBe("COMMAND_PENDING");

  adapter.update({ game: { ...game, revision: game.revision + 2, lastCommandId: "opponents-next-action" } });
  expect(adapter.createUpdate().diagnostics.commandStatus.state).toBe("presented");

  const controlPromise = adapter.dispatchControl({ type: "offerDraw" });
  update = adapter.createUpdate();
  expect(update.viewModel.interactions.passDisabled).toBe(true);
  const blockedGameplay = await adapter.dispatch({ type: "passPriority" });
  expect(blockedGameplay.rejection.code).toBe("CONTROL_PENDING");
  acknowledgements.offerDraw({ accepted: true, message: "Draw offer sent." });
  expect((await controlPromise).accepted).toBe(true);
  adapter.dispose();
});

test("live adapter resets transient state when a best-of-three game changes at the same revision", () => {
  const firstGame = createLiveProjection("series-game-one");
  const secondGame = createLiveProjection("series-game-two");
  expect(firstGame.revision).toBe(secondGame.revision);
  secondGame.bestOf3Series = {
    bestOf: 3,
    targetWins: 2,
    gameNumber: 2,
    scores: { 1: 1, 2: 0 }
  };
  const adapter = new LiveSocketAdapter({
    game: firstGame,
    player: 1,
    socket: { emit: jest.fn() },
    connected: true
  });
  adapter.selection = {
    ...adapter.selection,
    kind: "handAttack",
    attackerCardId: firstGame.players[1].hand[0].id
  };
  adapter.inspection = { id: firstGame.players[1].hand[0].id };
  adapter.pendingCommand = { commandId: "old-game-command" };
  adapter.commandResults.set("old-game-command", { accepted: true });

  adapter.update({ game: firstGame, connected: false });
  adapter.update({
    game: secondGame,
    player: 1,
    connected: true,
    controlState: { bestOf3Series: secondGame.bestOf3Series }
  });
  const update = latestUpdate(adapter);

  expect(adapter.selection.kind).toBeNull();
  expect(adapter.inspection).toBeNull();
  expect(adapter.pendingCommand).toBeNull();
  expect(adapter.commandResults.size).toBe(0);
  expect(update.viewModel.matchId).toBe(secondGame.matchId);
  expect(update.descriptor.series).toEqual({
    kind: "bestOf3",
    gameNumber: 2,
    playerWins: { 1: 1, 2: 0 }
  });
  expect(update.viewModel.statusNotice).toBe("Game 2 is ready.");
  adapter.dispose();
});

test("live spectator uses the Babylon engine view without receiving actions or private cards", async () => {
  const state = createMatch({ seed: "live-spectator" }).state;
  const spectatorGame = projectForPerspective(state, null);
  spectatorGame.legalActions = [];
  const adapter = new LiveSocketAdapter({
    game: spectatorGame,
    player: null,
    role: "spectator",
    socket: { emit: jest.fn() },
    connected: true
  });
  const update = latestUpdate(adapter);

  expect(update.viewModel.perspective.spectator).toBe(true);
  expect(update.viewModel.hand).toHaveLength(0);
  expect(update.viewModel.instruction).toBe(`Player ${state.priority} has priority.`);
  expect(update.viewModel.instruction).not.toContain("null");
  expect(update.diagnostics.legalActions).toHaveLength(0);
  const result = await adapter.dispatch({ type: "passPriority" });
  expect(result.rejection.code).toBe("SPECTATOR_READ_ONLY");
  adapter.dispose();
});

test("live adapter owns match utility controls outside React gameplay state", async () => {
  const game = createLiveProjection("live-controls");
  game.drawOfferBy = 2;
  game.undoRequest = {
    requester: 2,
    label: "declared an attack",
    approvalsNeeded: [1],
    approvals: {}
  };
  const socket = {
    emit: jest.fn((eventName, ...args) => {
      const acknowledge = args.find((entry) => typeof entry === "function");
      acknowledge?.({ accepted: true, message: `${eventName} accepted.` });
    })
  };
  const onLeaveMatch = jest.fn();
  const adapter = new LiveSocketAdapter({
    game,
    player: 1,
    socket,
    onLeaveMatch,
    controlState: {
      roomCode: "ABC123",
      rematchStatus: { message: "Ready for rematch." }
    }
  });
  const update = latestUpdate(adapter);

  expect(update.controls).toEqual(expect.objectContaining({
    roomCode: "ABC123",
    drawOfferBy: 2,
    undoRequest: game.undoRequest,
    canConcede: true
  }));
  await update.commands.respondUndo(true);
  await update.commands.respondDraw(false);
  await update.commands.leaveMatch();
  expect(socket.emit).toHaveBeenCalledWith("respondUndo", { approve: true }, expect.any(Function));
  expect(socket.emit).toHaveBeenCalledWith("respondDraw", { accept: false }, expect.any(Function));
  expect(onLeaveMatch).toHaveBeenCalledTimes(1);
  adapter.dispose();
});

test("live match controls expose acknowledged rejection without changing gameplay state", async () => {
  const game = createLiveProjection("live-control-rejection");
  const socket = {
    emit: jest.fn((eventName, acknowledge) => {
      acknowledge({
        accepted: false,
        revision: game.revision,
        rejection: { code: "UNDO_UNAVAILABLE", message: "No recent move available to undo." }
      });
    })
  };
  const adapter = new LiveSocketAdapter({ game, player: 1, socket });
  let update = latestUpdate(adapter);
  const result = await update.commands.requestUndo();
  update = adapter.createUpdate();

  expect(result.accepted).toBe(false);
  expect(result.rejection.code).toBe("UNDO_UNAVAILABLE");
  expect(update.controls.controlStatus).toEqual(expect.objectContaining({
    state: "rejected",
    message: "No recent move available to undo."
  }));
  expect(update.revision).toBe(game.revision);
  adapter.dispose();
});


test("a live adapter waits for the next chapter snapshot without declaring renderer failure", async () => {
  const session = createLiveMatchSession({ socket: { emit: jest.fn() } });
  const adapter = new LiveSocketAdapter({ session });
  const updates = [];
  adapter.subscribe((update) => { if (update) updates.push(update); });
  await expect(adapter.connect()).resolves.toBeUndefined();
  const state = createMatch({ seed: "chapter-handoff-regression" }).state;
  const game = projectForPerspective(state, 1);
  session.update({ game, player: 1, role: "player", connected: true });
  expect(updates.at(-1).viewModel.matchId).toBe(game.matchId);
  expect(updates.at(-1).connected).toBe(true);
  session.update({ game: null, connected: false });
  await expect(adapter.connect()).resolves.toBeUndefined();
  const next = projectForPerspective(createMatch({ seed: "chapter-handoff-next" }).state, 1);
  session.update({ game: next, connected: true });
  expect(updates.at(-1).viewModel.matchId).toBe(next.matchId);
  adapter.dispose();
});


test("a new composed armament is selectable and executed through the player action interface", () => {
  const composition = require("@gauntlet/duel-rules/compositionContract"), effect = composition.create();
  effect.abilities[0].condition = { kind: "overpay", amount: 2 };
  effect.abilities[0].effects.push({ kind: "gainLife", amount: 1, ...composition.operations.gainLife });
  const adapter = createLocalDuelAdapter({ seed: "new-composed-card", gameMode: "factions", factions: { 1: { id: "rumin", name: "Rumin" }, 2: { id: "sheen", name: "Sheen" } } });
  const player = adapter.controller, hand = adapter.game.players[player].hand, weapon = hand.splice(2, 1)[0];
  Object.assign(hand[0], { value: 2, rank: "2" }); Object.assign(hand[1], { value: 14, rank: "A" });
  makeConstructed(weapon, "auth-card-fixture", { type: "armament", factionId: "rumin", name: "Composed fixture", effect });
  adapter.game.lanes[0].support[player] = weapon;
  const beforeLife = adapter.game.players[player].life;
  let update = latestUpdate(adapter); update.commands.activateHandCard(0);
  update = latestUpdate(adapter); update.commands.activateHandCard(1);
  update = latestUpdate(adapter);
  expect(update.viewModel.interactions.abilities.find(ability => ability.id === "constructed:arm:" + weapon.id)).toEqual(expect.objectContaining({ available: true }));
  update.commands.activateAbility("constructed:arm:" + weapon.id);
  update = latestUpdate(adapter); update.commands.confirmCurrentAction(); update = latestUpdate(adapter);
  expect(update.diagnostics.game.handAttacks[0].effectiveValue).toBe(4);
  expect(update.diagnostics.game.players[player].life).toBe(beforeLife + 1);
  expect(update.diagnostics.game.lanes[0].support[player]).toBeNull();
  adapter.dispose();
});

test("authored paid activations use the production payment selection and fixed target contract", () => {
  const contract = require("@gauntlet/duel-rules/mechanicContract");
  const adapter = createLocalDuelAdapter({ seed: "mechanic-controls", gameMode: "factions", factions: { 1: "rumin", 2: "rumin" } });
  const player = adapter.game.players[adapter.controller];
  const source = player.hand.pop(), target = player.hand.pop(); player.discard.push(target);
  const definition = { id: "mechanic-11111111-1111-4111-8111-111111111111", name: "Paid recovery", status: "active", interpreter: 1, cardTypes: ["spell"], abilities: [{ ...contract.ability("activate"), target: "discard", cost: { payment: 2, life: 0, counters: 0, consumeSource: false }, effects: [{ kind: "recover", amount: 1, duration: "instant" }] }] };
  Object.assign(source, { type: "spell", name: "Recovery", effect: { id: contract.ID, version: 1, mechanicId: definition.id, definition, revision: "a".repeat(64) } });
  adapter.game.lanes[0].support[adapter.controller] = source;
  const action = getLegalActions(adapter.game, adapter.controller).find(a => a.abilityId?.startsWith("mechanic:"));
  expect(action).toBeDefined();
  latestUpdate(adapter).commands.activateAbility(action.abilityId);
  expect(adapter.confirmState().disabled).toBe(true);
  const pay = player.hand[0]; adapter.activateHandCard(0);
  expect(adapter.selection.paymentCardIds).toEqual([pay.id]);
  expect(adapter.confirmState().disabled).toBe(false);
  latestUpdate(adapter).commands.confirmCurrentAction();
  expect(adapter.game.players[adapter.controller].hand.some(c => c.id === target.id)).toBe(true);
  expect(adapter.game.players[adapter.controller].discard.some(c => c.id === pay.id)).toBe(true);
  expect(getLegalActions(adapter.game, adapter.controller).some(a => a.abilityId === action.abilityId)).toBe(false);
  adapter.dispose();
});
