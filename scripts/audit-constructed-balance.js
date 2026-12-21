"use strict";

const {
  applyCommand,
  cardValue,
  createCommandEnvelope,
  createMatch,
  createSeededRandom,
  createStandardDeck,
  getLegalActions
} = require("../shared/duel-rules");
const { COLLECTION_CARDS, DRAFT_SETS, getFactionById } = require("../server/gameContent");

const ALL_FACTIONS = [...new Set(DRAFT_SETS.flatMap((set) => set.factionIds))];
const CONSTRUCTED_FACTIONS = [...new Set(COLLECTION_CARDS.map((card) => card.factionId))]
  .filter((factionId) => factionId !== "neutral" && ALL_FACTIONS.includes(factionId));
const DEFAULT_GENERALS = { mekan: "monti", jali: "basho", gracus: "platus", indela: "ramar" };
const SUPPORT_TYPES = new Set(["armament", "weaponry", "spell", "shelter", "ambush", "contraption", "biomorph", "operation", "arcana", "conduit", "nightmare"]);
const RUNS_PER_ORDERED_MATCHUP = Math.max(1, Number(process.argv[2] || 10));
const SUIT_SYMBOLS = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };

function isCombatCard(card) {
  return !!card && !SUPPORT_TYPES.has(String(card.type || "").toLowerCase());
}

function shuffle(cards, random) {
  const result = cards.map((card) => ({ ...card }));
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function constructedDeck(player, factionId, seed, rotation) {
  const deck = createStandardDeck(player, factionId);
  const selectedDefinitions = COLLECTION_CARDS.filter((card) => card.factionId === factionId);
  for (const definition of selectedDefinitions) {
    const replaced = deck.find((card) => card.value === definition.value && card.suit === SUIT_SYMBOLS[definition.suit]);
    if (!replaced) throw new Error(`${definition.id} has no matching ${definition.value} of ${definition.suit} slot.`);
    const deckIndex = deck.findIndex((card) => card.id === replaced.id);
    deck[deckIndex] = {
      ...replaced,
      ...definition,
      id: `${replaced.id}-${definition.id}`,
      definitionId: definition.id,
      gameplayCardId: definition.id,
      rulesText: definition.text,
      suit: replaced.suit,
      rank: replaced.rank
    };
  }
  return shuffle(deck, createSeededRandom(seed));
}

function standardDeck(player, factionId, seed) {
  return shuffle(createStandardDeck(player, factionId), createSeededRandom(seed));
}

function simulationFaction(factionId) {
  return getFactionById(factionId, DEFAULT_GENERALS[factionId]) || getFactionById(factionId);
}

function paymentIds(hand, required, excluded = []) {
  const excludedIds = new Set(excluded);
  const candidates = hand.filter((card) => !excludedIds.has(card.id));
  if (required <= 0) return [];
  const byTotal = new Map([[0, []]]);
  for (const card of candidates) {
    for (const [total, ids] of [...byTotal.entries()]) {
      const nextTotal = total + cardValue(card);
      const nextIds = [...ids, card.id];
      const existing = byTotal.get(nextTotal);
      if (!existing || nextIds.length < existing.length) byTotal.set(nextTotal, nextIds);
    }
  }
  const affordable = [...byTotal.entries()]
    .filter(([total]) => total >= required)
    .sort(([leftTotal, leftIds], [rightTotal, rightIds]) => leftIds.length - rightIds.length || leftTotal - rightTotal);
  return affordable[0]?.[1] || null;
}

function pendingAttack(game) {
  return [
    ...game.handAttacks,
    ...game.lanes.map((lane) => lane.attack).filter(Boolean)
  ][0] || null;
}

function indelaPaymentAdjustment(game, player) {
  const opponent = player === 1 ? 2 : 1;
  const ownReduction = game.players[player]?.faction?.id === "indela"
    ? Number(game.players[player].turnData?.indelaOwnReduction || 0)
    : 0;
  const opponentTax = game.players[opponent]?.faction?.id === "indela"
    ? Number(game.players[opponent].turnData?.indelaOpponentTax || 0)
    : 0;
  return opponentTax - ownReduction;
}

function canFundFollowUpAttack(game, player, hand) {
  const opponent = player === 1 ? 2 : 1;
  const tax = game.players[opponent]?.faction?.general?.id === "platus" ? 1 : 0;
  const adjustment = indelaPaymentAdjustment(game, player) + tax;
  for (const lane of game.lanes) {
    const attacker = lane.facedown?.[player];
    if (isCombatCard(attacker) && paymentIds(hand, Math.max(0, cardValue(attacker) + adjustment))) return true;
  }
  return hand.some((attacker) => isCombatCard(attacker)
    && paymentIds(hand, Math.max(0, cardValue(attacker) + adjustment), [attacker.id]));
}

function applyConstructedChoices(command, action, game, player) {
  for (const effect of action.optionalEffects || []) {
    if (effect.id === "arm-rumin-weapons" && effect.cardIds?.length) {
      command.armWeaponCardIds = effect.cardIds.slice(0, effect.maximum || 1);
    } else if (effect.id === "beli-awakened") command.useBeliAwakenedBonus = true;
    else if (effect.id === "sandstorm-processor") command.useSandstormProcessor = true;
    else if (effect.id === "voltaric-ultimatum") command.useVoltaricUltimatum = true;
    else if (effect.id === "constanti-sunforge") {
      command.sunforgeAccelerationToSpend = Math.min(3, game.players[player].accelerationCounters || 0);
    } else if (effect.id === "focus-prime-signal") {
      command.primeSignalBonus = Math.min(4, game.players[player].turnData.biziPrimeSignalAvailable || 0);
    } else if (effect.id === "acceleration-blockers" && effect.cardIds?.length) {
      const selectedBlockerIds = command.blockerCardIds || [game.lanes[command.laneIndex]?.facedown?.[player]?.id].filter(Boolean);
      command.accelerationBlockerCardIds = effect.cardIds
        .filter((cardId) => selectedBlockerIds.includes(cardId))
        .slice(0, game.players[player].accelerationCounters || 0);
    } else if (effect.id === "deckhand-diver-peek") command.useDeckhandDiverPeek = true;
  }
  return command;
}

function chooseCommand(game) {
  const player = game.phase === "end"
    ? (game.endPlacementStep === 0 ? game.endPlacementFirstPlayer : (game.endPlacementFirstPlayer === 1 ? 2 : 1))
    : game.priority;
  const legal = getLegalActions(game, player);
  const pending = pendingAttack(game);

  if (game.phase === "end") {
    const placement = legal.find((action) => action.type === "placeFacedown");
    const command = placement
      ? { type: "placeFacedown", player, laneIndex: placement.laneIndex, cardId: placement.cardId }
      : { type: "skipPlacement", player, laneIndex: game.endPlacementLaneIndex };
    return { player, command: placement ? applyConstructedChoices(command, placement, game, player) : command };
  }

  if (pending?.targetPlayer === player && !pending.block?.length) {
    // Preserve offensive pressure so deterministic bots do not exhaust both
    // decks by blocking every attack forever.
    if (game.revision % 3 !== 0) {
      return { player, command: { type: "declineBlock", player, attackId: pending.id } };
    }
    const laneAction = legal.find((action) => action.type === "declareLaneBlock");
    if (laneAction) {
      const blocker = game.lanes[laneAction.laneIndex].facedown[player];
      const paymentCardIds = paymentIds(game.players[player].hand, Math.max(0, cardValue(blocker) + indelaPaymentAdjustment(game, player)));
      if (paymentCardIds) {
        return { player, command: applyConstructedChoices({ type: "declareLaneBlock", player, laneIndex: laneAction.laneIndex, paymentCardIds }, laneAction, game, player) };
      }
    }
    const handAction = legal.find((action) => action.type === "declareHandBlock");
    if (handAction) {
      const blockers = game.players[player].hand
        .filter(isCombatCard)
        .sort((left, right) => cardValue(right) - cardValue(left));
      for (const blocker of blockers) {
        const paymentCardIds = paymentIds(game.players[player].hand, Math.max(0, cardValue(blocker) + indelaPaymentAdjustment(game, player)), [blocker.id]);
        if (paymentCardIds) {
          const command = { type: "declareHandBlock", player, attackId: pending.id, blockerCardIds: [blocker.id], paymentCardIds };
          return { player, command: applyConstructedChoices(command, handAction, game, player) };
        }
      }
    }
    return { player, command: { type: "declineBlock", player, attackId: pending.id } };
  }

  if (pending) {
    const pass = legal.find((action) => action.type === "passPriority");
    return pass ? { player, command: { type: "passPriority", player } } : null;
  }

  // Constructed catalogs replace some ordinary playing-card slots with paid
  // supports. A balance bot that never plays those cards measures dead draws,
  // not faction strength. Fill empty support lanes before evaluating attacks.
  const activeSupports = game.lanes.filter((lane) => lane.support?.[player]).length;
  const supportActions = legal
    .filter((action) => action.type === "playSupport" && activeSupports === 0 && !game.lanes[action.laneIndex]?.support?.[player])
    .sort((left, right) => Number(left.requiredPayment || 0) - Number(right.requiredPayment || 0));
  for (const action of supportActions) {
    const supportCard = game.players[player].hand.find((card) => card.id === action.cardId);
    const requiredPayment = Math.max(
      Number(action.requiredPayment || 0),
      Math.max(0, cardValue(supportCard) + indelaPaymentAdjustment(game, player))
    );
    const paymentCardIds = paymentIds(game.players[player].hand, requiredPayment, [action.cardId]);
    if (!paymentCardIds) continue;
    const spent = new Set([action.cardId, ...paymentCardIds]);
    const remainingHand = game.players[player].hand.filter((card) => !spent.has(card.id));
    if (!canFundFollowUpAttack(game, player, remainingHand)) continue;
    const command = applyConstructedChoices({
        type: "playSupport",
        player,
        cardId: action.cardId,
        laneIndex: action.laneIndex,
        paymentCardIds
      }, action, game, player);
    return {
      player,
      command: createCommandEnvelope(
        game,
        player,
        command,
        `balance-support-${game.id}-${game.revision}-${player}`
      )
    };
  }

  const attacks = legal
    .filter((action) => action.type === "declareLaneAttack" || action.type === "declareHandAttack")
    .sort((left, right) => Number(right.requiredPayment || 0) - Number(left.requiredPayment || 0));
  for (const action of attacks) {
    const attacker = action.type === "declareHandAttack" ? action.cardId : null;
    const attackCard = attacker
      ? game.players[player].hand.find((card) => card.id === attacker)
      : game.lanes[action.laneIndex]?.facedown?.[player];
    const opponent = player === 1 ? 2 : 1;
    const platusTax = game.players[opponent]?.faction?.general?.id === "platus" ? 1 : 0;
    const requiredPayment = Math.max(
      Number(action.requiredPayment || 0),
      Math.max(0, cardValue(attackCard) + indelaPaymentAdjustment(game, player) + platusTax)
    );
    const paymentCardIds = paymentIds(game.players[player].hand, requiredPayment, attacker ? [attacker] : []);
    if (!paymentCardIds) continue;
    const command = action.type === "declareHandAttack"
      ? { type: action.type, player, cardId: action.cardId, paymentCardIds }
      : { type: action.type, player, laneIndex: action.laneIndex, paymentCardIds };
    return { player, command: applyConstructedChoices(command, action, game, player) };
  }
  return legal.some((action) => action.type === "passPriority")
    ? { player, command: { type: "passPriority", player } }
    : null;
}

function runMatch(factionOne, factionTwo, run, withFactionCards) {
  const mode = withFactionCards ? "constructed" : "standard";
  const seed = `balance-${mode}-${factionOne}-${factionTwo}-${run}`;
  let state = createMatch({
    seed,
    gameMode: "factions",
    factions: { 1: simulationFaction(factionOne), 2: simulationFaction(factionTwo) },
    decks: {
      1: withFactionCards ? constructedDeck(1, factionOne, `${seed}-one`, run) : standardDeck(1, factionOne, `${seed}-one`),
      2: withFactionCards ? constructedDeck(2, factionTwo, `${seed}-two`, run) : standardDeck(2, factionTwo, `${seed}-two`)
    }
  }).state;
  let commands = 0;
  while (state.phase !== "gameOver" && commands < 600) {
    const selected = chooseCommand(state);
    if (!selected) throw new Error(`No command for ${seed} at revision ${state.revision}.`);
    const result = applyCommand(state, selected.command);
    if (!result.accepted) throw new Error(`${seed}: ${result.rejectionReason}`);
    state = result.state;
    commands += 1;
  }
  if (state.phase !== "gameOver") throw new Error(`${seed} exceeded 600 commands.`);
  return { winner: state.winner, turns: state.turn, commands };
}

function runMatrix(factions, withFactionCards) {
  const summary = Object.fromEntries(factions.map((faction) => [faction, { wins: 0, losses: 0, games: 0 }]));
  const matchups = {};
  const totalMatches = factions.length * (factions.length - 1) * RUNS_PER_ORDERED_MATCHUP;
  let totalTurns = 0;
  let totalCommands = 0;
  for (const factionOne of factions) {
    for (const factionTwo of factions) {
      if (factionOne === factionTwo) continue;
      const matchupKey = `${factionOne} vs ${factionTwo}`;
      matchups[matchupKey] = { games: 0, firstWins: 0, secondWins: 0 };
      for (let run = 0; run < RUNS_PER_ORDERED_MATCHUP; run += 1) {
        const result = runMatch(factionOne, factionTwo, run, withFactionCards);
        const winnerFaction = result.winner === 1 ? factionOne : factionTwo;
        const loserFaction = result.winner === 1 ? factionTwo : factionOne;
        summary[winnerFaction].wins += 1;
        summary[loserFaction].losses += 1;
        summary[winnerFaction].games += 1;
        summary[loserFaction].games += 1;
        matchups[matchupKey].games += 1;
        matchups[matchupKey][result.winner === 1 ? "firstWins" : "secondWins"] += 1;
        totalTurns += result.turns;
        totalCommands += result.commands;
      }
    }
  }
  for (const faction of factions) {
    summary[faction].winRate = Number((summary[faction].wins / summary[faction].games).toFixed(3));
  }
  return {
    withFactionCards,
    factionsIncluded: factions,
    matches: totalMatches,
    averageTurns: Number((totalTurns / totalMatches).toFixed(2)),
    averageCommands: Number((totalCommands / totalMatches).toFixed(2)),
    factions: summary,
    matchups
  };
}

console.log(JSON.stringify({
  runsPerOrderedMatchup: RUNS_PER_ORDERED_MATCHUP,
  standardDecks: runMatrix(ALL_FACTIONS, false),
  factionCardDecks: runMatrix(CONSTRUCTED_FACTIONS, true),
  note: "Faction-card results include only factions with complete constructed catalogs."
}, null, 2));
