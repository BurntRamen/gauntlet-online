"use strict";

const { writeFileSync, readFileSync } = require("node:fs");
const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads");
const { parseArgs } = require("node:util");
const {
  applyCommand, cardValue, createCommandEnvelope, createMatch, createSeededRandom,
  createStandardDeck, currentPlacementPlayer, getLegalActions
} = require("../shared/duel-rules");
const { hasCardEffect } = require("../shared/duel-rules/effectRegistry");
const { resolveComposition } = require("../shared/duel-rules/deckContract");
const { getPublicGameContent, getFactionById } = require("../server/gameContent");

const content = getPublicGameContent();
const factions = content.factions.map(({ id }) => id);
const support = new Set(["armament", "weaponry", "spell", "shelter", "ambush", "contraption",
  "biomorph", "operation", "arcana", "conduit", "nightmare"]);
const suits = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
const combat = (card) => card && !support.has(card.type);
const cardSlot = (card) => card.value + ":" + (suits[card.suit] || card.suit);
const deckCache = new Map();

function deck(player, build, seed) {
  const key = [player, build.id, build.general, build.style].join(":");
  if (!deckCache.has(key)) {
    const native = content.cards.filter((card) => card.factionId === build.id);
    const neutral = new Map(content.cards.filter((card) => card.factionId === "neutral")
      .map((card) => [cardSlot(card), card]));
    const selected = native.map((card) => {
      if (combat(card) || build.style === "native") return card;
      if (build.style === "tempo" && card.value <= 7) return card;
      return neutral.get(cardSlot(card));
    }).filter(Boolean);
    resolveComposition({
      factionId: build.id,
      generalId: build.general,
      cards: selected.map((card) => ({ cardId: card.id, printingId: card.defaultVariantId }))
    }, content, { channel: "constructed" });
    const replacements = new Map(selected.map((card) => [cardSlot(card), card]));
    deckCache.set(key, createStandardDeck(player, build.id).map((base) => {
      const card = replacements.get(cardSlot(base));
      if (!card) return base;
      return { ...base, definitionId: card.id, gameplayCardId: card.id, factionId: card.factionId,
        faction: build.id, type: card.type, name: card.name, ...(card.effect ? { effect: card.effect } : {}) };
    }));
  }
  const cards = deckCache.get(key).map((card) => ({ ...card }));
  const random = createSeededRandom(seed);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function payment(hand, eligible, excluded, need) {
  if (need === 0) return { ids: [], score: 0, total: 0 };
  const entries = hand.filter((card) => card.id !== excluded && eligible.has(card.id));
  let best;
  function consider(cards, total) {
    if (total < need) return;
    const score = cards.length * 2 + (total - need) * 0.19
      + cards.reduce((sum, card) => sum + (combat(card) ? cardValue(card) * 0.14 : 0.25), 0);
    if (!best || score < best.score) best = { ids: cards.map((card) => card.id), score, total };
  }

  for (const [index, card] of entries.entries()) {
    consider([card], cardValue(card));
    for (const second of entries.slice(index + 1)) consider([card, second], cardValue(card) + cardValue(second));
  }
  if (best) return best;
  const descending = entries.sort((a, b) => cardValue(b) - cardValue(a));
  const cards = [];
  let total = 0;
  for (const card of descending) {
    cards.push(card);
    total += cardValue(card);
    if (total >= need) break;
  }
  consider(cards, total);
  return best;
}

function optionalFields(action, command, card) {
  let bonus = 0;
  let credit = 0;
  for (const option of action.optionalEffects || []) {
    const count = option.maximum || 0;
    const amount = option.amount || 0;
    switch (option.id) {
      case "arm-rumin-weapons":
        command.armWeaponCardIds = option.cardIds.slice(0, 1);
        bonus += 2;
        break;
      case "beli-awakened":
        command.useBeliAwakenedBonus = true;
        bonus += amount;
        break;
      case "sandstorm-processor":
        command.useSandstormProcessor = true;
        bonus += amount;
        break;
      case "voltaric-ultimatum":
        command.useVoltaricUltimatum = true;
        bonus += amount;
        break;
      case "constanti-sunforge":
        command.sunforgeAccelerationToSpend = count;
        bonus += count * (option.valuePerUnit || 1);
        break;
      case "focus-prime-signal":
        command.primeSignalBonus = count;
        bonus += count;
        break;
      case "acceleration-blockers":
        if (option.cardIds.includes(card?.id)) {
          command.accelerationBlockerCardIds = [card.id];
          bonus += 1;
        }
        break;
      case "deckhand-diver-peek":
        command.useDeckhandDiverPeek = true;
        break;
      case "assembly-station":
        command.useAssemblyStation = true;
        credit = Math.max(credit, amount);
        break;
      case "jewel-bank-payment":
        command.useJewelBankBonus = true;
        credit = Math.max(credit, amount);
        break;
    }
  }
  return { bonus, credit };
}

function candidates(state, player, legal, style) {
  const actor = state.players[player];
  const opponent = state.players[player === 1 ? 2 : 1];
  const hand = actor.hand;
  const byId = new Map(hand.map((card) => [card.id, card]));
  const pending = state.handAttacks[0] || state.lanes.find((lane) => lane.attack)?.attack;
  const incoming = pending?.effectiveValue || 0;
  const options = [];
  const deckPressure = opponent.deck.length === 0 ? 1.1 : 0;
  for (const action of legal) {
    const fixed = { type: action.type, player, ...action.confirmationPayload.fixed };
    const lane = state.lanes[action.laneIndex];
    const fromHand = byId.get(action.cardId);
    const isAttack = action.type.endsWith("Attack") && action.type.startsWith("declare");
    const isBlock = action.type.endsWith("Block") && action.type.startsWith("declare");
    const eligible = new Set(action.payment?.eligibleCardIds);
    const sources = action.type === "declareHandBlock"
      ? action.selection.sources[0].entityIds.map((id) => byId.get(id))
      : [fromHand || lane?.facedown[player]];
    for (const card of sources) {
      const command = { ...fixed };
      if (action.type === "declareHandBlock") command.blockerCardIds = [card.id];
      const value = cardValue(card);
      const combatValue = value + (card?.temporaryEffects || []).reduce((sum, effect) => sum + Number(effect.amount || 0), 0);
      const { bonus, credit } = optionalFields(action, command, card);
      const free = action.optionalPaymentModifiers?.some((modifier) => modifier.id === "meerus-free-attack");
      if (free) command.useMeerusFreeAttack = true;
      const required = Math.max(0, free ? 0 : action.payment?.requiredValue
        ?? (isBlock ? value : 0));
      const tax = isBlock ? (opponent.turnData.indelaOpponentTax || 0) - (actor.turnData.indelaOwnReduction || 0) : 0;
      const automatic = action.type === "useFactionAbility" ? 0
        : (actor.turnData.frumoNextPaymentBonus || 0) + (actor.turnData.astralNextPaymentBonus || 0)
          + (actor.turnData.zynarthWorkerPaymentBonus ? 1 : 0);
      const amounts = action.payment ? [...new Set([credit + automatic, credit, 0])]
        .map((discount) => Math.max(required + tax > 0 && discount ? 1 : 0, required + tax - discount)) : [0];
      for (const amount of amounts) {
        const paid = payment(hand, eligible, card?.id, amount);
        if (!paid) continue;
        const candidate = { ...command };
        if (action.payment) candidate.paymentCardIds = paid.ids;
        if (!paid.ids.length) delete candidate.useAssemblyStation;
        if (paid.ids.length !== 1) delete candidate.useJewelBankBonus;
        const remaining = hand.length - paid.ids.length - (fromHand || candidate.blockerCardIds ? 1 : 0);
        let score;
        if (isAttack) {
          const defenseRisk = lane ? (lane.facedown[opponent.id] ? 0.65 : 0.95) : (opponent.hand.length >= 2 ? 0.72 : 1);
          score = (combatValue + bonus) * defenseRisk - paid.score - (fromHand ? 1.8 : 0.45)
            + (style === "rush" ? 2.1 : 1.15) + deckPressure;
          if (value + bonus >= opponent.life) score += 4;
          if (remaining === 0 && actor.life < 12) score -= 1.5;
        } else if (isBlock) {
          const prevented = Math.min(incoming, combatValue + bonus);
          score = prevented * (style === "rush" ? 0.92 : 1.09) - paid.score - (lane ? 0.35 : 1.75);
          if (incoming >= actor.life && incoming - prevented < actor.life) score += 16;
        } else if (action.type === "playSupport") {
          const laneHasCard = lane?.facedown[player];
          score = (style === "rush" ? 2 : 3.4) + Math.min(value, 8) * 0.53
            - paid.score - (remaining < 3 ? 1.8 : 0) + (laneHasCard ? 1.2 : 0);
        } else if (action.type === "placeFacedown") {
          score = value * 0.5 - (hand.length < 3 ? 2.5 : 0) + (lane?.support?.[player] ? 0.75 : 0);
          if (!actor.deck.length && hand.length < 3) score = -1;
        } else if (action.type === "useFactionAbility") {
          const ability = action.abilityId;
          score = action.decline ? -0.5 : (action.decisionId ? 7 : 3.8) - paid.score;
          if (ability === "mekan:cancel-invite") continue;
          if (ability.startsWith("mekan:invite:")) {
            if (actor.turnData.mekanInvitation) continue;
            const guest = actor.discard.find((entry) => entry.id === ability.slice("mekan:invite:".length));
            if (!hand.some((entry) => combat(entry) && cardValue(entry) === cardValue(guest))) continue;
            score = 4;
          }
          if (ability.startsWith("jali:watane:") || ability.startsWith("jali:katana:") || ability.startsWith("mekan:monti:")) {
            const targetId = ability.split(":").slice(2).join(":");
            const target = byId.get(targetId) || state.lanes.map((lane) => lane.facedown[player]).find((entry) => entry?.id === targetId);
            if (!combat(target) || (cardValue(target) < 4 && actor.life > 8)) continue;
            score = 2.5 + cardValue(target) / 8;
            if (ability.startsWith("jali:watane:") && target.temporaryEffects?.some((effect) => effect.source?.id === "jali:watane")) score -= 4;
          }
          if (ability === "gracus:epicura:block" && incoming >= actor.life && incoming - 2 < actor.life) score += 16;
          if (ability === "polea-place" || ability === "lafayette-swap") {
            const source = action.selection.sources[0].entityIds.map((id) => byId.get(id))
              .filter(combat).sort((a, b) => cardValue(b) - cardValue(a))[0];
            const target = action.validTargetEntities[0];
            if (!source || !target) continue;
            candidate.cardId = source.id;
            candidate.laneIndex = target.laneIndex;
            score = ability === "polea-place" ? 4.5 : cardValue(source) - cardValue(state.lanes[target.laneIndex].facedown[player]) - 1;
          } else if (ability === "polea-swap") {
            continue;
          } else if (ability === "polea-peek") {
            const target = action.validTargetEntities[0];
            if (!target) continue;
            candidate.targetPlayerId = target.owner;
            candidate.laneIndex = target.laneIndex;
            const supports = state.lanes.map((entry) => entry.support?.[player]).filter(Boolean);
            const gamble = supports.some((entry) => hasCardEffect(entry, "the-last-gamble"));
            if (gamble) candidate.lastGambleChoice = pending?.targetPlayer === player ? "block" : "attack";
            score = gamble || supports.some((entry) => hasCardEffect(entry, "riptide-smuggler")) ? 5 : -1;
          } else if (ability === "polea-buff" || ability === "focus-buff") {
            const target = action.validTargetEntities.find((entry) => entry.attackId)
              || action.validTargetEntities[0];
            if (!target) continue;
            Object.assign(candidate, { targetType: target.type, laneIndex: target.laneIndex, attackId: target.attackId });
            score = target.attackId ? 6 : 2;
          }
        } else {
          score = 0;
        }
        options.push({ command: candidate, score });
      }
    }
  }
  return options.sort((a, b) => b.score - a.score);
}

function match(left, right, seed, reverse) {
  const [one, two] = reverse ? [right, left] : [left, right];
  const makeFaction = (build) => {
    const faction = getFactionById(build.id, build.general);
    const identity = (entry) => entry ? { id: entry.id, name: entry.name } : null;
    return { ...faction, commander: identity(faction.commander), general: identity(faction.general), city: identity(faction.city) };
  };
  let result = createMatch({ seed, gameMode: "factions", startingPriority: 1,
    factions: { 1: makeFaction(one), 2: makeFaction(two) },
    decks: { 1: deck(1, one, seed + (reverse ? ":B" : ":A")),
      2: deck(2, two, seed + (reverse ? ":A" : ":B")) } });
  let state = result.state;
  let commands = 0;
  const actions = {};
  let exhaustedTurn = 0;
  let lastActiveTurn = 1;
  while (state.phase !== "gameOver" && commands < 600 && state.turn < 50) {
    if (!state.players[1].deck.length && !state.players[2].deck.length) {
      if (!exhaustedTurn) exhaustedTurn = state.turn;
      if (state.turn - Math.max(exhaustedTurn, lastActiveTurn) > 3) break;
    }
    const player = state.mechanicQueue?.[0]?.player
      || (state.phase === "end" ? currentPlacementPlayer(state) : state.priority);
    const legal = state.phase === "end" && player !== state.priority
      ? getLegalActions(state, player) : result.legalActions;
    let accepted = false;
    const reasons = new Set();
    for (const { command } of candidates(state, player, legal, (player === 1 ? one : two).policy)) {
      const envelope = createCommandEnvelope(state, player, command, "audit:" + state.revision);
      const attempt = applyCommand(state, envelope);
      if (!attempt.accepted) {
        reasons.add(attempt.rejectionReason);
        continue;
      }
      result = attempt;
      state = result.state;
      // These historical receipts are presentation-only. Keep the engine's current state and events.
      for (const key of ["actionHistory", "paymentLog", "publicCombatLog", "effectHistory"]) if (state[key]) state[key].length = 0;
      if (result.animationEvents?.some((event) => event.type === "attack.declared" || event.type === "card.supportPlaced")) lastActiveTurn = state.turn;
      actions[command.type] = (actions[command.type] || 0) + 1;
      accepted = true;
      break;
    }
    if (!accepted) throw new Error(seed + " revision " + state.revision + " (" + state.message + ") legal "
      + legal.map((action) => action.id).join(", ") + " rejected " + [...reasons].join("; "));
    commands++;
  }
  return { winner: state.phase !== "gameOver" ? null : state.winner === 1 ? (reverse ? 2 : 1)
    : state.winner === 2 ? (reverse ? 1 : 2) : 0, turns: state.turn, commands, actions };
}

function variants(id) {
  const faction = getFactionById(id);
  return (faction.generals || [faction.general]).flatMap((general) =>
    ["native", "tempo", "combat"].flatMap((style) =>
      ["pressure", "rush"].map((policy) => ({ id, general: general?.id || null, style, policy }))));
}

function pair(job) {
  const [left, right, seed, count] = job;
  const outcome = { left, right, wins: 0, losses: 0, draws: 0, unfinished: 0, seatOne: 0,
    turns: 0, commands: 0, actions: {} };
  for (let sample = 0; sample < count; sample++) {
    for (const reverse of [false, true]) {
      const result = match(left, right, seed + ":" + sample, reverse);
      outcome[result.winner === 1 ? "wins" : result.winner === 2 ? "losses"
        : result.winner === 0 ? "draws" : "unfinished"]++;
      if (result.winner === (reverse ? 2 : 1)) outcome.seatOne++;
      outcome.turns += result.turns;
      outcome.commands += result.commands;
      for (const [action, n] of Object.entries(result.actions)) {
        outcome.actions[action] = (outcome.actions[action] || 0) + n;
      }
    }
  }
  return outcome;
}

async function dispatch(jobs, count) {
  const output = [];
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(count, jobs.length) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData: true });
    function next() {
      if (cursor === jobs.length) {
        worker.terminate().then(resolve, reject);
      } else {
        worker.postMessage(jobs[cursor++]);
      }
    }
    worker.on("error", reject);
    worker.on("message", (result) => {
      output.push(result);
      if (output.length % 50 === 0) console.error(output.length + "/" + jobs.length + " match batches");
      next();
    });
    next();
  })));
  return output;
}

function games(result) {
  return result.wins + result.losses + result.draws;
}

function rate(result) {
  return (result.wins + result.draws / 2) / games(result);
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    seeds: { type: "string", default: "balance-holdout" }, workers: { type: "string", default: "8" },
    builds: { type: "string" }, output: { type: "string" }, scout: { type: "boolean" },
    factions: { type: "string" }, focus: { type: "string" }, anchors: { type: "string" }
  } });
  const count = Number(positionals[0] || 10);
  const workers = Number(values.workers);
  if (![count, workers].every((n) => Number.isSafeInteger(n) && n > 0)) throw new Error("Expected positive integer counts.");
  const ids = values.factions?.split(",") || factions;
  if (ids.some((id) => !factions.includes(id))) throw new Error("Unknown faction.");
  const selected = values.builds ? JSON.parse(readFileSync(values.builds, "utf8")).builds
    : Object.fromEntries(factions.map((id) => [id, variants(id)[0]]));
  let output;
  if (values.scout) {
    const anchors = values.anchors?.split(",") || ["rumin", "sheen", "bizi", "jali", "voltari", "zynarth", "intari"];
    const jobs = ids.flatMap((id) => variants(id).flatMap((build) => anchors.filter((opponent) => id !== opponent)
      .map((opponent) => [build, selected[opponent], values.seeds + ":" + id + ":" + opponent, count])));
    const trials = new Map();
    for (const result of await dispatch(jobs, workers)) {
      const key = JSON.stringify(result.left);
      const totals = trials.get(key) || { build: result.left, wins: 0, losses: 0, draws: 0, unfinished: 0 };
      for (const field of ["wins", "losses", "draws", "unfinished"]) totals[field] += result[field];
      trials.set(key, totals);
    }
    const trialsByRate = [...trials.values()].sort((a, b) => rate(b) - rate(a)
      || JSON.stringify(a.build).localeCompare(JSON.stringify(b.build)));
    for (const id of ids) selected[id] = trialsByRate.find((entry) => entry.build.id === id).build;
    output = { builds: selected, trials: trialsByRate };
  } else {
    const focus = values.focus?.split(",");
    const jobs = ids.flatMap((left, index) => ids.slice(index + 1)
      .filter((right) => !focus || focus.includes(left) || focus.includes(right))
      .map((right) => [selected[left], selected[right], values.seeds + ":" + left + ":" + right, count]));
    const matchups = (await dispatch(jobs, workers)).sort((a, b) =>
      (a.left.id + ":" + a.right.id).localeCompare(b.left.id + ":" + b.right.id));
    const summary = Object.fromEntries(ids.map((id) => [id, { wins: 0, losses: 0, draws: 0, unfinished: 0 }]));
    for (const result of matchups) {
      const left = summary[result.left.id], right = summary[result.right.id];
      left.wins += result.wins;
      right.losses += result.wins;
      left.losses += result.losses;
      right.wins += result.losses;
      left.draws += result.draws;
      right.draws += result.draws;
      left.unfinished += result.unfinished;
      right.unfinished += result.unfinished;
    }
    for (const row of Object.values(summary)) row.score = games(row) ? rate(row) : null;
    output = { seeds: values.seeds, pairedDeals: count, builds: selected, summary, matchups };
  }
  const json = JSON.stringify(output, null, 2) + "\n";
  if (values.output) writeFileSync(values.output, json);
  else process.stdout.write(json);
}

if (!isMainThread && workerData) parentPort.on("message", (job) => parentPort.postMessage(pair(job)));
if (isMainThread && require.main === module) main().catch((error) => { console.error(error); process.exit(1); });
