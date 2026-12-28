import { brandText } from '../brand/brandPreview';
import {
  expectsPlayingCardArt,
  getPlayingCardArtPath,
  normalizeCardDisplayText
} from "../cardArt";
import { cardCombatLabel, cardTypeLabel, isCombatCapableCard } from "./cardType";

const LANE_INDEXES = [0, 1, 2];
const { valueBreakdown, pendingEffects } = require("@gauntlet/duel-rules");

function numericPlayerKeys(players) {
  return Object.keys(players || {})
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
}

function otherPlayer(player, players) {
  const numbers = numericPlayerKeys(players);
  return numbers.find((number) => number !== player) || null;
}

function cardValue(card) {
  if (!card) return 0;
  if (card.rank === "A" || card.value === "A" || Number(card.value) === 14) return 14;
  if (card.rank === "K" || card.value === "K" || Number(card.value) === 13) return 13;
  if (card.rank === "Q" || card.value === "Q" || Number(card.value) === 12) return 12;
  if (card.rank === "J" || card.value === "J" || Number(card.value) === 11) return 11;
  const value = Number(card.value);
  return Number.isFinite(value) ? value : 0;
}

function cardRank(card) {
  const value = cardValue(card);
  return { 14: "A", 13: "K", 12: "Q", 11: "J" }[value] || String(value || "?");
}

function cardSuit(card) {
  return normalizeCardDisplayText(card?.suit || "").trim();
}

function cardLabel(card) {
  if (!card) return "Empty";
  if (card.zynarthEgg) return "Zynarth Egg";
  return `${cardRank(card)}${cardSuit(card)}`;
}

function normalizeCard(card, { visible = true, factionId = null, id = "hidden" } = {}) {
  if (!visible || !card || card.hidden) {
    return {
      id,
      visible: false,
      label: "Face-down card",
      rank: "",
      suit: "",
      value: null,
      artPath: "",
      factionId: "",
      cardType: "",
      cardTypeLabel: "Hidden card",
      combatEligible: false,
      combatLabel: "",
      expectsFaceArt: false
    };
  }

  const resolvedFactionId = String(factionId || card.factionId || "basic").toLowerCase();
  const zynarthEgg = Boolean(card.zynarthEgg);

  return {
    id: card.id || id,
    visible: true,
    label: cardLabel(card),
    rank: zynarthEgg ? "EGG" : cardRank(card),
    suit: zynarthEgg ? "" : cardSuit(card),
    value: zynarthEgg ? 0 : cardValue(card),
    printedValue: zynarthEgg ? 0 : cardValue(card),
    valueBreakdown: valueBreakdown(card),
    artPath: zynarthEgg
      ? "/assets/gauntlet/factions/zynarth/zynarth-egg-token.svg"
      : getPlayingCardArtPath(card, resolvedFactionId),
    factionId: resolvedFactionId,
    cardType: String(card.type || "standard").toLowerCase(),
    cardTypeLabel: cardTypeLabel(card),
    combatEligible: isCombatCapableCard(card),
    combatLabel: cardCombatLabel(card),
    expectsFaceArt: zynarthEgg || expectsPlayingCardArt(card),
    zynarthEgg,
    raw: card
  };
}

function factionForPlayer(game, playerNumber) {
  return game?.players?.[playerNumber]?.faction?.id || "basic";
}

function normalizePayment(payment, owner = null, factionId = "basic") {
  const cards = Array.isArray(payment) ? payment : payment?.cards || [];
  return {
    owner,
    cards: cards.map((card, index) => normalizeCard(card, {
      factionId: card?.factionId || factionId,
      id: card?.id || `payment-${owner || "public"}-${index}`
    })),
    total: Number(payment?.total || 0),
    required: Number(payment?.required || 0)
  };
}

function recentPublicPayments(game, events) {
  const log = Array.isArray(game?.paymentLog) ? game.paymentLog : [];
  const claimedLogIndexes = new Set();
  return (events || [])
    .filter((entry) => entry?.type === "payment.discarded")
    .map((entry) => {
      const cardIds = new Set(entry.cardIds || []);
      let matchedIndex = -1;
      for (let index = log.length - 1; index >= 0; index -= 1) {
        if (claimedLogIndexes.has(index)) continue;
        const candidate = log[index];
        const candidateIds = (candidate?.cards || []).map((card) => card?.id).filter(Boolean);
        if (Number(candidate?.player) !== Number(entry.player)) continue;
        if (cardIds.size && !candidateIds.some((id) => cardIds.has(id))) continue;
        matchedIndex = index;
        break;
      }
      if (matchedIndex < 0) return null;
      claimedLogIndexes.add(matchedIndex);
      return {
        ...normalizePayment(log[matchedIndex], entry.player, factionForPlayer(game, entry.player)),
        eventId: entry.id || `payment-event-${entry.player}-${matchedIndex}`,
        type: log[matchedIndex].type || "payment"
      };
    })
    .filter((entry) => entry?.cards?.length);
}

function normalizePlayer(game, playerNumber, { isLocal = false, visibleHand = false } = {}) {
  const source = game?.players?.[playerNumber] || {};
  const faction = source.faction || {};
  const hand = visibleHand
    ? (source.hand || []).map((card, index) => normalizeCard(card, {
        factionId: faction.id,
        id: card?.id || `hand-${playerNumber}-${index}`
      }))
    : [];

  return {
    id: playerNumber,
    name: source.accountName || `Player ${playerNumber}`,
    life: Number(source.life ?? 0),
    hand,
    handCount: Number(source.handCount ?? source.hand?.length ?? 0),
    deckCount: Number(source.deckCount ?? 0),
    discardCount: Number(source.discardCount ?? source.discard?.length ?? 0),
    revenants: Number(source.revenants || 0),
    accelerationCounters: Number(source.accelerationCounters || 0),
    chargeCounters: Number(source.chargeCounters || 0),
    insanityCounters: Number(source.insanityCounters || 0),
    continuityCounters: Number(source.continuityCounters || 0),
    progress: isLocal ? { attacks: Number(source.turnData?.attacksDeclaredThisTurn || 0), blocks: Number(source.turnData?.blocksDeclaredThisTurn || 0), previousValue: source.turnData?.previousPlayedValue, previousSuit: source.turnData?.previousAttackSuit } : null,
    pendingEffects: isLocal ? pendingEffects(source) : [],
    guests: (source.discard || []).filter(card => card.mekanGuest).map(card => ({ id: card.id, label: card.name || cardLabel(card), invited: source.turnData?.mekanInvitation === card.id })),
    connected: source.connected !== false,
    profile: source.profile || null,
    isLocal,
    factionId: faction.id || "basic",
    factionName: faction.name || brandText("Basic SuitFire", "Basic Gauntlet")
  };
}

function publicCardCatalog(game) {
  const catalog = {};
  for (const playerNumber of numericPlayerKeys(game?.players)) {
    const player = game.players[playerNumber] || {};
    const factionId = player.faction?.id || "basic";
    (player.discard || []).forEach((card, index) => {
      if (!card?.id) return;
      catalog[card.id] = normalizeCard(card, {
        factionId: card.factionId || factionId,
        id: card.id || `discard-${playerNumber}-${index}`
      });
    });
  }
  return catalog;
}

function normalizeAttack(game, attack, laneIndex, owner) {
  if (!attack) return null;
  const attackOwner = attack.player ?? owner ?? null;
  const attackFactionId = attack.card?.factionId || factionForPlayer(game, attackOwner);
  return {
    id: attack.id || `lane-attack-${laneIndex}`,
    owner: attackOwner,
    laneIndex,
    targetPlayer: attack.targetPlayer ?? null,
    card: { ...normalizeCard(attack.card, { factionId: attackFactionId, id: `attack-${laneIndex}` }), valueBreakdown: valueBreakdown(attack.card, attack.effectiveValue, attack.valueNotes || attack.notes) },
    value: Number(attack.effectiveValue ?? attack.value ?? cardValue(attack.card)),
    notes: Array.isArray(attack.notes) ? attack.notes.slice() : [],
    payment: normalizePayment(attack.payment, attackOwner, attackFactionId),
    attachments: (attack.attachedCards || []).map((card, index) => normalizeCard(card, {
      factionId: card?.factionId || attackFactionId,
      id: card?.id || `${attack.id}-attachment-${index}`
    })),
    blocked: Array.isArray(attack.block) && attack.block.length > 0,
    blocks: (attack.block || []).map((block, index) => ({
      id: block.id || `${attack.id}-block-${index}`,
      owner: block.player ?? null,
      value: Number(block.effectiveValue ?? block.value ?? cardValue(block.card)),
      notes: block.valueNotes || block.notes || [],
      payment: normalizePayment(block.payment, block.player ?? null, factionForPlayer(game, block.player)),
      card: { ...normalizeCard(block.card, {
        factionId: block.card?.factionId || factionForPlayer(game, block.player),
        id: `${attack.id}-block-${index}`
      }), valueBreakdown: valueBreakdown(block.card, block.effectiveValue, block.valueNotes || block.notes) }
    }))
  };
}

function normalizeHandAttack(game, attack) {
  if (!attack) return null;
  const attackFactionId = attack.card?.factionId || factionForPlayer(game, attack.player);
  return {
    id: attack.id,
    owner: attack.player ?? null,
    targetPlayer: attack.targetPlayer ?? null,
    card: { ...normalizeCard(attack.card, { factionId: attackFactionId, id: `hand-attack-${attack.id}` }), valueBreakdown: valueBreakdown(attack.card, attack.effectiveValue, attack.valueNotes || attack.notes) },
    value: Number(attack.effectiveValue ?? attack.value ?? cardValue(attack.card)),
    notes: Array.isArray(attack.notes) ? attack.notes.slice() : [],
    payment: normalizePayment(attack.payment, attack.player ?? null, attackFactionId),
    attachments: (attack.attachedCards || []).map((card, index) => normalizeCard(card, {
      factionId: card?.factionId || attackFactionId,
      id: card?.id || `${attack.id}-attachment-${index}`
    })),
    blocked: Array.isArray(attack.block) && attack.block.length > 0,
    blocks: (attack.block || []).map((block, index) => ({
      id: block.id || `${attack.id}-block-${index}`,
      owner: block.player ?? null,
      value: Number(block.effectiveValue ?? block.value ?? cardValue(block.card)),
      notes: block.valueNotes || block.notes || [],
      payment: normalizePayment(block.payment, block.player ?? null, factionForPlayer(game, block.player)),
      card: { ...normalizeCard(block.card, {
        factionId: block.card?.factionId || factionForPlayer(game, block.player),
        id: `${attack.id}-block-${index}`
      }), valueBreakdown: valueBreakdown(block.card, block.effectiveValue, block.valueNotes || block.notes) }
    }))
  };
}

function normalizeLane(game, laneIndex, bottomPlayer, topPlayer, spectator) {
  const lane = game?.lanes?.[laneIndex] || {};
  const localCard = bottomPlayer ? lane.facedown?.[bottomPlayer] : null;
  const opponentCard = topPlayer ? lane.facedown?.[topPlayer] : null;
  const localSupport = bottomPlayer ? lane.support?.[bottomPlayer] : null;
  const opponentSupport = topPlayer ? lane.support?.[topPlayer] : null;
  const attack = normalizeAttack(game, lane.attack, laneIndex, null);
  const blocks = (lane.block || []).map((block, index) => ({
    id: block.id || `block-${laneIndex}-${index}`,
    owner: block.player ?? null,
    value: Number(block.effectiveValue ?? block.value ?? cardValue(block.card)),
    card: { ...normalizeCard(block.card, {
      factionId: block.card?.factionId || factionForPlayer(game, block.player),
      id: `block-${laneIndex}-${index}`
    }), valueBreakdown: valueBreakdown(block.card, block.effectiveValue, block.valueNotes || block.notes) }
  }));

  return {
    id: `lane-${laneIndex}`,
    index: laneIndex,
    localCard: normalizeCard(localCard, {
      visible: !!localCard && (!spectator || !!localCard.revealed),
      factionId: localCard?.factionId || factionForPlayer(game, bottomPlayer),
      id: `local-lane-${laneIndex}`
    }),
    opponentCard: normalizeCard(opponentCard, { visible: !!opponentCard?.revealed, id: `opponent-lane-${laneIndex}` }),
    localSupport: normalizeCard(localSupport, {
      visible: !!localSupport && !localSupport.hidden,
      factionId: localSupport?.factionId || factionForPlayer(game, bottomPlayer),
      id: `local-support-${laneIndex}`
    }),
    opponentSupport: normalizeCard(opponentSupport, {
      visible: !!opponentSupport && !opponentSupport.hidden,
      factionId: opponentSupport?.factionId || factionForPlayer(game, topPlayer),
      id: `opponent-support-${laneIndex}`
    }),
    playerOneCard: normalizeCard(lane.facedown?.[1], { visible: false, id: `p1-lane-${laneIndex}` }),
    playerTwoCard: normalizeCard(lane.facedown?.[2], { visible: false, id: `p2-lane-${laneIndex}` }),
    attack,
    blocks,
    hasLocalCard: !!localCard,
    hasOpponentCard: !!opponentCard,
    hasLocalSupport: !!localSupport,
    hasOpponentSupport: !!opponentSupport,
    hasAnyCard: !!lane.facedown?.[1] || !!lane.facedown?.[2] || !!lane.support?.[1] || !!lane.support?.[2],
    isActive: !!attack || blocks.length > 0
  };
}

function normalizeSelection(hand, interaction = {}) {
  const payments = new Set(interaction.payments || []);
  const selectedBlockers = new Set(interaction.selectedBlockCardIndexes || []);
  return hand.map((card, index) => ({
    ...card,
    index,
    selected: {
      attacker: interaction.selectedAttackCardIndex === index,
      payment: payments.has(index),
      blocker: selectedBlockers.has(index),
      placement: interaction.selectedPlacementCardIndex === index
      , ability: interaction.abilityCardId === card.id
      , paymentBonus: interaction.paymentBonusCardId === card.id
    },
    unavailable: !!interaction.unavailableHandIndexes?.includes(index),
    interactionEnabled: !!interaction.handInteractionEnabled
  }));
}

export function createGauntletMatchViewModel({
  game,
  player = null,
  role = "player",
  interaction = {},
  instruction = "",
  phaseLabel = game?.phase || "",
  currentTurnLabel = "",
  passLabel = "Pass / Continue",
  passDisabled = false,
  confirmLabel = "Confirm",
  confirmDisabled = false,
  confirmReason = "",
  activePlayer = game?.priority ?? null,
  events = game?.lastEvents || []
} = {}) {
  const players = game?.players || {};
  const spectator = role === "spectator" || !player;
  const numbers = numericPlayerKeys(players);
  const localPlayer = spectator ? null : player;
  const opponentPlayer = localPlayer ? otherPlayer(localPlayer, players) : numbers[0] || null;
  const topPlayer = opponentPlayer || numbers[0] || null;
  const bottomPlayer = localPlayer || numbers.find((number) => number !== topPlayer) || numbers[1] || null;
  const localSource = localPlayer ? players[localPlayer] : null;
  const localFactionId = localSource?.faction?.id || "basic";
  const localHand = spectator ? [] : normalizePlayer(game, localPlayer, { isLocal: true, visibleHand: true }).hand;
  const normalizedPlayers = numbers.reduce((result, number) => {
    result[number] = normalizePlayer(game, number, {
      isLocal: number === localPlayer,
      visibleHand: number === localPlayer && !spectator
    });
    return result;
  }, {});

  const lanes = LANE_INDEXES.map((laneIndex) => normalizeLane(
    game,
    laneIndex,
    bottomPlayer,
    topPlayer,
    spectator
  ));
  const hand = normalizeSelection(localHand, interaction);
  const handAttacks = (game?.handAttacks || []).map((attack) => normalizeHandAttack(game, attack));
  const publicPayments = recentPublicPayments(game, events);
  const visibleCardCatalog = publicCardCatalog(game);
  const legalLanes = new Set(interaction.legalLanes || []);
  const highlightedLanes = new Set(interaction.highlightedLanes || []);
  const selectedAbilityLanes = new Set(interaction.abilityMode?.laneIndexes || []);

  return {
    mode: game?.gameMode || "basic",
    matchId: game?.matchId || "",
    revision: Number(game?.revision || 0),
    rulesVersion: game?.rulesVersion || "",
    events: Array.isArray(events) ? events.slice() : [],
    perspective: {
      role,
      player: localPlayer,
      opponent: localPlayer ? opponentPlayer : null,
      topPlayer,
      bottomPlayer,
      spectator
    },
    players: normalizedPlayers,
    top: normalizedPlayers[topPlayer] || null,
    bottom: normalizedPlayers[bottomPlayer] || null,
    hand,
    lanes,
    handAttacks,
    publicPayments,
    visibleCardCatalog,
    attacks: [
      ...handAttacks,
      ...lanes.map((lane) => lane.attack).filter(Boolean)
    ],
    phase: game?.phase || "unknown",
    phaseLabel,
    turn: Number(game?.turn ?? 0),
    currentTurnLabel: currentTurnLabel || `Turn ${Number(game?.turn ?? 0)}`,
    priority: activePlayer,
    priorityLabel: activePlayer == null ? "No active player" : `Player ${activePlayer}`,
    localHasPriority: !spectator && activePlayer === localPlayer,
    priorityPassed: { ...(game?.priorityPassed || {}) },
    instruction: instruction || game?.message || "Waiting for match state.",
    message: game?.message || "",
    winner: game?.winner ?? null,
    loser: game?.loser ?? null,
    payment: {
      total: Number(interaction.paymentTotal || 0),
      required: Number(interaction.paymentRequired || 0),
      active: !!interaction.paymentActive
    },
    abilityPreview: interaction.abilityPreview || null,
    effectHistory: (game.effectHistory || []).slice(),
    privatePeeks: (game.effectHistory || []).filter(e => e.type === "card.peeked" && e.card && Number(e.viewer) === localPlayer),
    selection: {
      role: interaction.handSelectionRole || "primary",
      attackMode: interaction.attackMode || null,
      blockMode: interaction.blockMode || null,
      placementMode: interaction.placementMode || null,
      abilityMode: interaction.abilityMode || null,
      selectedAttackCardIndex: interaction.selectedAttackCardIndex ?? null,
      selectedBlockCardIndexes: (interaction.selectedBlockCardIndexes || []).slice(),
      selectedPlacementCardIndex: interaction.selectedPlacementCardIndex ?? null,
      payments: (interaction.payments || []).slice(),
      legalLanes: Array.from(legalLanes),
      selectedAbilityLanes: Array.from(selectedAbilityLanes)
    },
    interactions: {
      canDeclareAttack: !!interaction.canDeclareAttack,
      canBlock: !!interaction.canBlock,
      canPlace: !!interaction.canPlace,
      handInteractionEnabled: !!interaction.handInteractionEnabled,
      legalLanes: Array.from(legalLanes),
      highlightedLanes: Array.from(highlightedLanes),
      legalLaneTargets: interaction.legalLaneTargets,
      laneUnavailableReasons: (interaction.laneUnavailableReasons || []).slice(),
      abilities: (interaction.abilities || []).map((ability) => ({ ...ability })),
      confirmDisabled: !!confirmDisabled,
      confirmReason: confirmReason || "",
      passLabel,
      passDisabled,
      confirmLabel
    },
    cardArtFactionId: localFactionId,
    spectatorSafe: spectator
  };
}

export const createBasicGauntletMatchViewModel = createGauntletMatchViewModel;

export const BASIC_GAUNTLET_LANE_COUNT = LANE_INDEXES.length;
