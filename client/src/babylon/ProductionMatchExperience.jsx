import { Elapsed, useTableTiming } from "../TableTiming";
import { brandText, useBrandPreview } from '../brand/brandPreview';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDialoguePlayback } from "../dialoguePlayback";
import DialoguePlaybackControls, { DialogueVoiceButton } from "../DialoguePlaybackControls";
import RecoverableMatchCanvas from "./RecoverableMatchCanvas";
import PhoneHandRail, { usePhoneHandLayout } from "./PhoneHandRail";
import FactionBoardCards from "./FactionBoardCards";
import AbilityStatePanel from "./AbilityStatePanel";
import GameIcon from "./GameIcon";
import { MatchLogRow, VisualLogSummary, MatchLogLegend } from "./VisualMatchLog";
import { visualMatchLog } from "./logVisualModel";
import { cardDetails, readableMatchCards, selectedCardPreview } from "./cardDetails";
import CollectorCardPresentation from "../CollectorCardPresentation";
import MatchCardFace from "./MatchCardFace";
import { matchDescriptorLabel } from "./matchDescriptor";
import { BattlefieldPlaybackQueue } from "./battlefieldPlayback";
import {
  CORE_PRESENTATION_KIT_URL,
  FALLBACK_PRESENTATION_KIT,
  loadPresentationKit,
  resolvePresentationAsset
} from "./presentationKit";
import { createInteractionCue } from "./presentationCues";
import {
  authoritativeMatchHistory,
  abilityMatchHistory,
  isAbilityLogEntry,
  formatMatchLogEntry
} from "./matchLog";
import {
  GRAPHICS_QUALITY_OPTIONS,
  normalizeGraphicsQuality
} from "./rendererLifecycle";
import "./ProductionMatchExperience.css";
import "./MatchColorTheme.css";
import "./VisualMatchLog.css";
import { projectPostMatchResult } from "../match/completionResultProjection";
import { SeasonResultFacts } from "../SeasonZero";
import "./CompletionResult.css";
import { PlayerAvatar, resolveProfileAvatarUrl } from "../ProfileAvatar";
import { presentationArt, usePresentationRegistry } from "../brand/presentationArt";
import { getPlayingCardArtPath, getCardForPresentation } from "../cardArt";
import AnimatedCharacterPortrait from "../AnimatedCharacterPortrait";

const GRAPHICS_QUALITY_STORAGE_KEY = "gauntlet.graphicsQuality";
const MATCH_THEME_STORAGE_KEY = "gauntlet.matchTheme";

function initialMatchTheme() {
  try {
    return window.localStorage.getItem(MATCH_THEME_STORAGE_KEY) === "light" ? "light" : "dark";
  } catch (_error) {
    return "dark";
  }
}

const displayChoices = {
  hand: { label: "Your hand", choices: { auto: "Device default", drag: "On table · drag to reorder", fixed: "On table · fixed positions", menu: "Off table · fixed card menu" }, fallback: "auto" },
  tone: { label: "Table appearance", choices: { normal: "Standard", bright: "Brighter", contrast: "Higher contrast" }, fallback: "normal" },
  typeSize: { label: "Card rules text", choices: { normal: "Standard", large: "Large" }, fallback: "normal" },
  resolution: { label: "Table render resolution", choices: { preset: "Use graphics quality", "540": "540p", "720": "720p", "1080": "1080p", "1440": "1440p" }, fallback: "preset" },
  preview: { label: "Card previews", choices: { standard: "Art and rules", text: "Rules only", hidden: "Hide previews" }, fallback: "standard" },
  lighting: { label: "Table edges", choices: { shaded: "Shaded", clear: "Clear" }, fallback: "shaded" }
};

function initialDisplaySettings() {
  let saved;
  try { saved = JSON.parse(window.localStorage.getItem("gauntlet.matchDisplay")); } catch {}
  return Object.fromEntries(Object.entries(displayChoices).map(([key, { choices, fallback }]) =>
    [key, Object.hasOwn(choices, saved?.[key]) ? saved[key] : fallback]
  ));
}

function initialGraphicsQuality(explicitQuality) {
  if (explicitQuality != null) return normalizeGraphicsQuality(explicitQuality);
  if (typeof window === "undefined") return normalizeGraphicsQuality();
  try {
    return normalizeGraphicsQuality(window.localStorage.getItem(GRAPHICS_QUALITY_STORAGE_KEY));
  } catch (_error) {
    return normalizeGraphicsQuality();
  }
}

const EVENT_TONES = {
  "payment.release": [230, 0.09],
  "attack.declare": [520, 0.13],
  "block.commit": [350, 0.12],
  "combat.blocked": [245, 0.14],
  "damage.impact": [150, 0.18],
  "damage.major": [105, 0.24],
  "priority.transfer": [680, 0.12],
  "turn.start": [780, 0.18],
  "match.victory": [880, 0.32],
  "match.defeat": [170, 0.32],
  "match.draw": [470, 0.24],
  "card.place": [300, 0.1],
  "card.draw": [460, 0.1],
  "card.lift": [390, 0.055],
  "card.settle": [270, 0.07],
  "card.discard": [205, 0.09],
  "payment.commit": [260, 0.08],
  "combat.resolve": [190, 0.13],
  "ability.activate": [740, 0.12],
  "ui.select": [430, 0.055],
  "ui.confirm": [640, 0.075],
  "ui.cancel": [220, 0.065],
  "priority.pass": [510, 0.065]
};

const MINOR_AUDIO_ASSETS = new Set([
  "ui.select",
  "ui.confirm",
  "ui.cancel",
  "card.lift",
  "card.travel",
  "card.settle",
  "priority.pass",
  "priority.transfer"
]);

const AUDIO_CUE_COOLDOWNS = Object.freeze({
  "ui.select": 70,
  "ui.confirm": 90,
  "ui.cancel": 90,
  "card.lift": 90,
  "card.travel": 120,
  "card.settle": 120,
  "card.draw": 180,
  "card.place": 180,
  "priority.pass": 180,
  "priority.transfer": 220,
  "ability.activate": 240
});

const MAJOR_CUE_SUPPRESSION_MS = Object.freeze({
  "damage.impact": 320,
  "damage.major": 560,
  "match.victory": 1400,
  "match.defeat": 1400,
  "match.draw": 1000
});

function useEventAudio(cues, enabled, presentationKit) {
  const audioRef = useRef({
    buffers: new Map(),
    context: null,
    activeByAsset: new Map(),
    lastPlayedAt: new Map(),
    loading: new Map(),
    minorSuppressedUntil: 0,
    played: new Set(),
    timers: new Set(),
    unlocked: false
  });

  const preloadSound = useCallback((assetId) => {
    const path = resolvePresentationAsset(presentationKit, "audio", assetId)?.path;
    const state = audioRef.current;
    if (!path || !state.context || state.buffers.has(assetId) || state.loading.has(assetId)) {
      return state.loading.get(assetId) || Promise.resolve(state.buffers.get(assetId));
    }
    if (typeof window.fetch !== "function" || typeof state.context.decodeAudioData !== "function") {
      return Promise.resolve(null);
    }
    const loading = window.fetch(path)
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load ${path}`);
        return response.arrayBuffer();
      })
      .then((data) => state.context?.decodeAudioData(data))
      .then((buffer) => {
        if (buffer) state.buffers.set(assetId, buffer);
        return buffer;
      })
      .catch(() => null)
      .finally(() => state.loading.delete(assetId));
    state.loading.set(assetId, loading);
    return loading;
  }, [presentationKit]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;
    const unlock = () => {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioRef.current.context) audioRef.current.context = new AudioContext();
      audioRef.current.context.resume?.();
      audioRef.current.unlocked = true;
      Object.keys(presentationKit?.assets?.audio || {}).forEach(preloadSound);
    };
    window.addEventListener("pointerdown", unlock, { once: true, capture: true });
    window.addEventListener("keydown", unlock, { once: true, capture: true });
    return () => {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
    };
  }, [enabled, preloadSound, presentationKit]);

  const playTone = useCallback((cueOrAssetId) => {
    const state = audioRef.current;
    if (!enabled || !state.unlocked || !state.context) return;
    const cue = typeof cueOrAssetId === "string" ? null : cueOrAssetId;
    const assetId = cue?.audio?.assetId || cueOrAssetId;
    const nowMs = Date.now();
    const cooldownMs = Number(AUDIO_CUE_COOLDOWNS[assetId] || 0);
    const lastPlayedAt = Number(state.lastPlayedAt.get(assetId) || -Infinity);
    if (MINOR_AUDIO_ASSETS.has(assetId) && nowMs < state.minorSuppressedUntil) return;
    if (nowMs - lastPlayedAt < cooldownMs) return;

    const suppressionMs = Number(MAJOR_CUE_SUPPRESSION_MS[assetId] || 0);
    if (suppressionMs > 0) {
      state.minorSuppressedUntil = Math.max(state.minorSuppressedUntil, nowMs + suppressionMs);
      for (const [activeAssetId, nodes] of state.activeByAsset.entries()) {
        if (!MINOR_AUDIO_ASSETS.has(activeAssetId)) continue;
        nodes.forEach((node) => {
          try { node.stop?.(); } catch { /* The source may already have ended. */ }
        });
        state.activeByAsset.delete(activeAssetId);
      }
    }

    const context = state.context;
    const sample = state.buffers.get(assetId);
    const registerActive = (node) => {
      const existing = state.activeByAsset.get(assetId) || new Set();
      existing.forEach((active) => {
        try { active.stop?.(); } catch { /* The source may already have ended. */ }
      });
      existing.clear();
      existing.add(node);
      state.activeByAsset.set(assetId, existing);
      node.onended = () => {
        existing.delete(node);
        if (existing.size === 0) state.activeByAsset.delete(assetId);
      };
      state.lastPlayedAt.set(assetId, nowMs);
    };
    if (sample && typeof context.createBufferSource === "function") {
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = sample;
      gain.gain.setValueAtTime(Number(cue?.audio?.gain ?? 0.48), context.currentTime);
      source.connect(gain);
      gain.connect(context.destination);
      registerActive(source);
      source.start();
      return;
    }
    preloadSound(assetId);
    const tone = EVENT_TONES[assetId];
    if (!tone) return;
    const [frequency, duration] = tone;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = ["damage.impact", "damage.major", "combat.blocked"].includes(assetId) ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, context.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    registerActive(oscillator);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
  }, [enabled, preloadSound]);

  useEffect(() => {
    if (!enabled || !audioRef.current.unlocked || !audioRef.current.context) return;
    (cues || []).forEach((cue) => {
      if (!cue?.occurrenceId || audioRef.current.played.has(cue.occurrenceId)) return;
      audioRef.current.played.add(cue.occurrenceId);
      const timer = window.setTimeout(() => {
        audioRef.current.timers.delete(timer);
        playTone(cue);
      }, Math.max(0, Number(cue.offsetMs || 0)));
      audioRef.current.timers.add(timer);
    });
    if (audioRef.current.played.size > 300) {
      audioRef.current.played = new Set(Array.from(audioRef.current.played).slice(-160));
    }
  }, [cues, enabled, playTone]);

  useEffect(() => () => {
    audioRef.current.context?.close?.();
    audioRef.current.timers.forEach((timer) => window.clearTimeout(timer));
    audioRef.current.timers.clear();
    audioRef.current.activeByAsset.forEach((nodes) => nodes.forEach((node) => {
      try { node.stop?.(); } catch { /* The source may already have ended. */ }
    }));
    audioRef.current.activeByAsset.clear();
    audioRef.current.lastPlayedAt.clear();
    audioRef.current.buffers.clear();
    audioRef.current.loading.clear();
    audioRef.current.context = null;
    audioRef.current.played.clear();
  }, []);

  return playTone;
}

function resolveMatchAssetPath(path) {
  if (!path || /^([a-z]+:)?\/\//i.test(path) || path.startsWith("data:")) return path;
  if (!path.startsWith("/")) return path;
  return `${process.env.PUBLIC_URL || ""}${path}`;
}

function CampaignDialogue({ title, lines = [], audio = [], audioEnabled, factionId = "default" }) {
  const playback = useDialoguePlayback({ lines, audio, factionId, enabled: audioEnabled });
  const { entries, playingIndex } = playback;

  if (entries.length === 0) return null;
  return (
    <section className="production-campaign-dialogue" aria-label={title}>
      <header>
        <strong>{title}</strong>
      </header>
      <DialoguePlaybackControls playback={playback} enabled={audioEnabled} />
      <div className="production-campaign-dialogue-lines">
        {entries.map((parts, index) => {
          const isPlaying = playingIndex === index;
          return (
            <blockquote className={isPlaying ? "is-playing" : ""} key={`${parts.speaker}-${index}`}>
              <AnimatedCharacterPortrait speaker={parts.speaker} factionId={factionId}
                speaking={isPlaying && !playback.paused} compact decorative />
              <div>
                <strong>{parts.speaker}</strong>
                <DialogueVoiceButton playback={playback} index={index} enabled={audioEnabled} />
              </div>
              <p>{parts.text}</p>
            </blockquote>
          );
        })}
      </div>
    </section>
  );
}

function PlayerPlate({
  player,
  priority,
  position,
  serverUrl = "",
  activeLabel = "Priority",
  statusOverride = "",
  onOpenDiscard,
  onOpenAbilities,
  abilitiesOpen = false,
  showCharge = false
}) {
  useBrandPreview();
  if (!player) return null;
  const hasPriority = priority === player.id;
  const life = Number(player.life);
  const lifeState = Number.isFinite(life)
    ? life <= 10 ? " is-critical" : life <= 21 ? " is-wounded" : ""
    : "";
  const activeAria = hasPriority
    ? activeLabel === "Priority"
      ? ", has priority"
      : `, ${activeLabel.toLowerCase()}`
    : "";
  const neutralIdentity = !player.factionId
    || player.factionId === "basic"
    || ["Basic Gauntlet", "Basic SuitFire"].includes(player.factionName);
  const initial = neutralIdentity
    ? "G"
    : String(player.factionName || player.name || "G").slice(0, 1).toUpperCase();
  const crestPath = player.factionId && player.factionId !== "basic"
    ? ({
        mekan: "/assets/gauntlet/mekan-emblem.svg",
        jali: "/assets/gauntlet/jali-emblem.svg",
        gracus: "/assets/gauntlet/gracus-emblem.svg",
        indela: "/assets/gauntlet/indela-emblem.svg"
      }[player.factionId] || `/assets/gauntlet/${player.factionId}-card.webp`)
    : "/assets/gauntlet/match/gauntlet-card-back-official.jpg";
  const portraitUrl = resolveProfileAvatarUrl(player, serverUrl);
  const equippedCharacterPortrait = player.profile?.equipment?.portrait;
  const revenants = Number(player.revenants || 0);
  const charge = Number(player.chargeCounters || 0);
  return (
    <section
      className={`production-player-plate production-player-plate-${position}${hasPriority ? " has-priority" : ""}${lifeState}`}
      data-player-color={Number(player.id) === 1 ? "blue" : "red"}
      aria-label={`${player.name}, ${player.life} life${activeAria}, ${player.handCount} in hand, ${player.deckCount ?? 0} in deck, ${player.discardCount ?? 0} discarded`}
    >
      <div className="production-player-crest" aria-hidden="true">
        {equippedCharacterPortrait?.url ? (
          <AnimatedCharacterPortrait speaker={equippedCharacterPortrait.name || player.name}
            image={equippedCharacterPortrait.url} animated decorative compact />
        ) : portraitUrl ? (
          <PlayerAvatar subject={player} name={player.name} serverUrl={serverUrl} size="small" decorative />
        ) : <><img src={crestPath} alt="" /><span>{initial}</span></>}
      </div>
      <div className="production-player-copy">
        <strong>{player.name}</strong>
        <div className="production-player-tags">
          <b className="production-player-color">{Number(player.id) === 1 ? "Blue" : "Red"} · Player {player.id}</b>
          {showCharge && player.factionId === "voltari" && (
            <small className="production-player-charge" role="status" aria-label={player.name + " has " + charge + " of 6 Voltari Charge"}>
              Charge {charge}/6
            </small>
          )}
        </div>
        <span>{player.factionName === "Basic Gauntlet" ? brandText("Basic SuitFire", "Basic Gauntlet") : player.factionName || brandText("SuitFire", "Gauntlet")} · Hand {player.handCount}</span>
        <span className="production-player-piles">
          <b>Deck {player.deckCount ?? 0}</b>
          <button type="button" onClick={onOpenDiscard}
            aria-label={`Show ${player.name}'s discard pile, ${player.discardCount ?? 0} cards`}>
            Discard {player.discardCount ?? 0}
          </button>
        </span>
      </div>
      <div className="production-life" data-life-state={lifeState.trim().replace("is-", "") || "healthy"} aria-label={`${player.life} life`}>
        <span aria-hidden="true">♥</span>
        <strong>{player.life}</strong>
      </div>
      <div className="production-priority">
        {statusOverride || (hasPriority ? activeLabel : player.connected === false ? "Disconnected" : "Waiting")}
      </div>
      {player.factionId === "jali" && (
        <div className={`production-player-resource${revenants > 0 ? " has-resource" : " is-empty"}`}
          role="status" aria-label={`${revenants} ${revenants === 1 ? "Revenant" : "Revenants"} available`}>
          <span aria-hidden="true">♙</span>
          <strong>{revenants}</strong>
          <small>{revenants === 1 ? "Revenant" : "Revenants"}</small>
        </div>
      )}
      {onOpenAbilities && (
        <button type="button" className="production-player-abilities" data-match-zone="abilities"
          aria-expanded={abilitiesOpen} aria-controls="match-reference-dock" onClick={onOpenAbilities}>
          Faction abilities{player.factionId === "jali" ? ` · ${revenants}` : ""}
        </button>
      )}
    </section>
  );
}

function ContextActions({
  viewModel, commands, connected, resolving = false, pending = false,
  commandStatus, commandStatusNeedsCheck, checkMatchStatus, checkingMatchStatus
}) {
  const spectator = viewModel?.perspective?.spectator;
  const interactions = viewModel?.interactions || {};
  const hasSelection = !!(
    viewModel?.selection?.attackMode
    || viewModel?.selection?.blockMode
    || viewModel?.selection?.placementMode
    || viewModel?.selection?.abilityMode
  );
  const passDisabled = (
    !connected
    || interactions.passDisabled
    || viewModel?.phase === "gameOver"
    || hasSelection
  );
  const actionIcon = viewModel?.payment?.active
    ? "payment"
    : viewModel?.selection?.blockMode
      ? "block"
      : viewModel?.selection?.placementMode
        ? "placement"
        : viewModel?.selection?.attackMode
          ? "attack"
          : "priority";
  const rejectedAttackCanExplain = !!viewModel?.selection?.attackMode;
  if (spectator) {
    return (
      <section className="production-context-panel spectator">
        <strong>Spectator view</strong>
        <span>{resolving ? "Watching the current action resolve." : viewModel?.instruction || "Watching the match."}</span>
      </section>
    );
  }
  if (resolving || pending || commandStatusNeedsCheck) {
    const label = commandStatusNeedsCheck ? "Match status" : pending ? "Submitting" : "Action accepted";
    const instruction = commandStatusNeedsCheck ? viewModel.instruction
      : pending ? "Waiting for the server to confirm…" : "Resolving the committed action…";
    return (
      <section className="production-context-panel resolving" aria-label="Current match action"
        aria-busy={resolving || pending || checkingMatchStatus}>
        <div className="production-context-copy" aria-live="polite">
          <span className="production-context-kicker">
            <GameIcon name="priority" size={15} />
            {label}
          </span>
          <strong>{instruction}</strong>
          <span className="production-action-reason">You can still inspect readable cards.</span>
        </div>
        {checkMatchStatus && (
          <div className="production-action-buttons">
            <button type="button" className="production-action-secondary"
              disabled={checkingMatchStatus} onClick={() => checkMatchStatus()}>
              Check match status
            </button>
          </div>
        )}
      </section>
    );
  }
  return (
    <section className={`production-context-panel${viewModel?.payment?.active ? " has-payment" : ""}${viewModel?.abilityPreview ? " has-ability-preview" : ""}`} aria-label="Current match action">
      <div className="production-context-copy" aria-live="polite">
        <span className="production-context-kicker">
          <GameIcon name={actionIcon} size={15} />
          {hasSelection ? "Selected · not yet committed" : viewModel?.priority === viewModel?.perspective?.player ? "Your action" : "Opponent's action"}
        </span>
        <strong>{viewModel?.instruction || "Choose an action."}</strong>
        {viewModel?.defeatPending?.active && (
          <span className="production-defeat-pending" role="alert">
            <b>Defeat pending</b>
            {viewModel.defeatPending.message}
          </span>
        )}
        {commandStatus?.state === "rejected" && viewModel?.statusNotice && (
          <span className="production-action-rejection" role="alert">{viewModel.statusNotice}</span>
        )}
        {viewModel?.payment?.active && (() => {
          const total = Number(viewModel.payment.total || 0);
          const required = Number(viewModel.payment.required || 0);
          const remaining = Math.max(0, required - total);
          const complete = required === 0 || total >= required;
          const progress = required > 0 ? Math.min(100, (total / required) * 100) : 100;
          return (
            <div className={`production-payment-readout${complete ? " is-complete" : ""}`} role="status">
              <span>Payment cost</span>
              <strong>{total} / {required}</strong>
              <i aria-hidden="true"><b style={{ width: `${progress}%` }} /></i>
              <small>
                {complete
                  ? "Cost met — confirm the action."
                  : interactions.confirmReason || `Select highlighted cards worth ${remaining} more.`}
              </small>
            </div>
          );
        })()}
        {viewModel?.abilityPreview && <details className="ability-commit-preview" aria-label="Commitment preview">
          <summary>{viewModel.abilityPreview.title}</summary>
          {viewModel.abilityPreview.lines.map((line, i) => <p key={i}>{line}</p>)}
          {viewModel.abilityPreview.error && <p>{viewModel.abilityPreview.error}</p>}
          <p>{viewModel.abilityPreview.response}</p>
        </details>}
        {hasSelection && !viewModel?.payment?.active && interactions.confirmDisabled && interactions.confirmReason && (
          <span className="production-action-reason">{interactions.confirmReason}</span>
        )}
      </div>
      <div className={`production-action-buttons${hasSelection ? " has-selection" : ""}`}>
        {!hasSelection && (
          <button
            type="button"
            className="production-action-secondary"
            disabled={passDisabled}
            onClick={() => commands.passPriority?.()}
          >
            <GameIcon name="pass" size={16} />
            {interactions.passLabel || "Pass"}
          </button>
        )}
        {hasSelection && (
          <>
            <button
              type="button"
              className="production-action-primary"
              disabled={!connected || (interactions.confirmDisabled && !rejectedAttackCanExplain)}
              title={interactions.confirmReason || ""}
              onClick={() => commands.confirmCurrentAction?.()}
            >
              <GameIcon name={actionIcon} size={16} />
              {interactions.confirmLabel || "Confirm"}
            </button>
            <button
              type="button"
              className="production-action-cancel"
              onClick={() => commands.cancelCurrentAction?.()}
            >
              <GameIcon name="cancel" size={15} />
              Cancel
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function MatchUtilities({
  viewModel,
  controls = {},
  commands,
  connected,
  descriptor,
  audioEnabled,
  onAudioEnabledChange,
  graphicsQuality,
  displaySettings,
  onDisplayChange,
  graphicsScalingLevel,
  onGraphicsQualityChange,
  colorTheme,
  onColorThemeChange,
  onOpenReference
}) {
  const [confirmingConcede, setConfirmingConcede] = useState(false);
  const utilitiesRef = useRef(null);
  const localPlayer = viewModel?.perspective?.player;
  const spectator = viewModel?.perspective?.spectator;
  const undoNeedsResponse = controls.undoRequest?.approvalsNeeded?.includes(localPlayer);
  const incomingDraw = controls.drawOfferBy && controls.drawOfferBy !== localPlayer;
  const rematch = controls.rematchStatus;
  const controlPending = !!controls.pendingControlType;
  const graphicsProfile = GRAPHICS_QUALITY_OPTIONS.find((option) => option.id === graphicsQuality)
    || GRAPHICS_QUALITY_OPTIONS.find((option) => option.id === "balanced");
  const renderResolutionPercent = Math.round(100 / Math.max(0.01, Number(graphicsScalingLevel) || 1));
  const openReference = (kind) => {
    if (kind === "factions" && utilitiesRef.current) utilitiesRef.current.open = false;
    onOpenReference(kind);
  };

  return (
    <>
      {(undoNeedsResponse || incomingDraw) && (
        <div className="production-incoming-controls">
          {undoNeedsResponse && (
            <section className="production-incoming-control" role="status" aria-label="Undo request">
              <strong>Opponent requested an undo</strong>
              <span>{controls.undoRequest.label}</span>
              <button type="button" disabled={!connected || controlPending} onClick={() => commands.respondUndo?.(true)}>Approve</button>
              <button type="button" disabled={!connected || controlPending} onClick={() => commands.respondUndo?.(false)}>Decline</button>
            </section>
          )}
          {incomingDraw && (
            <section className="production-incoming-control" role="status" aria-label="Draw offer">
              <strong>Opponent offered a draw</strong>
              <span>Accepting immediately ends this game as a draw.</span>
              <button type="button" disabled={!connected || controlPending} onClick={() => commands.respondDraw?.(true)}>Accept</button>
              <button type="button" disabled={!connected || controlPending} onClick={() => commands.respondDraw?.(false)}>Decline</button>
            </section>
          )}
        </div>
      )}
      <details className="production-match-utilities" ref={utilitiesRef}>
      <summary>Match</summary>
      <div className="production-match-utilities-panel">
        {controls.roomCode && <span>Room {controls.roomCode}</span>}
        <fieldset className="production-theme-setting">
          <legend>Match theme</legend>
          <div>
            {["dark", "light"].map((mode) => (
              <button key={mode} type="button" aria-pressed={colorTheme === mode}
                onClick={() => onColorThemeChange(mode)}>{mode === "light" ? "Light" : "Dark"}</button>
            ))}
          </div>
          <small>Board and controls · saved on this device.</small>
        </fieldset>
        <details className="production-display-options"><summary>Graphics &amp; display</summary>
        <div className="production-graphics-setting">
          <label htmlFor="gauntlet-graphics-quality">Graphics quality</label>
          <select
            id="gauntlet-graphics-quality"
            value={graphicsQuality}
            aria-describedby="gauntlet-graphics-quality-help"
            onChange={(event) => onGraphicsQualityChange(event.target.value)}
          >
            {GRAPHICS_QUALITY_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}{option.id === "balanced" ? " (Recommended)" : ""}
              </option>
            ))}
          </select>
          <small id="gauntlet-graphics-quality-help">
            {displaySettings.resolution === "preset" ? graphicsProfile.description : "Fixed render height. Width follows the table aspect ratio."} Rendering at {renderResolutionPercent}% of CSS resolution. Changes apply immediately and are saved.
          </small>
          {Object.entries(displayChoices).map(([key, {label, choices, fallback}]) => (
            <div key={key}>
              <label htmlFor={`gauntlet-display-${key}`}>{label}</label>
              <select id={`gauntlet-display-${key}`} value={displaySettings[key]} onChange={event => onDisplayChange(key, event.target.value)}>
                {[fallback, ...Object.keys(choices).filter(value => value !== fallback)].map(value =>
                  <option key={value} value={value}>{choices[value]}</option>)}
              </select>
            </div>
          ))}
        </div>
        </details>
        <div className="production-utility-shortcuts" aria-label="Match information">
          {!spectator && <button type="button" onClick={() => openReference("hand")}>Inspect hand</button>}
          <button type="button" onClick={() => openReference("discard")}>Discard piles</button>
          <button type="button" onClick={() => openReference("log")}>Match log</button>
          {descriptor?.ruleset === "factions" && (
            <button type="button" onClick={() => openReference("factions")}>Faction abilities</button>
          )}
          <button type="button" onClick={() => openReference("keyboard")}>Keyboard help</button>
          <button type="button" aria-pressed={!audioEnabled} onClick={() => onAudioEnabledChange(!audioEnabled)}>
            {audioEnabled ? "Mute sound" : "Enable sound"}
          </button>
        </div>
        {!spectator && viewModel.phase !== "gameOver" && (
          <>
            {commands.requestUndo && (
              <button
                type="button"
                disabled={!connected || !controls.canRequestUndo || controlPending}
                onClick={() => commands.requestUndo()}
              >
                Request undo
              </button>
            )}
            {commands.offerDraw && (
              <button
                type="button"
                disabled={!connected || !controls.canOfferDraw || controls.drawOfferBy === localPlayer || controlPending}
                onClick={() => commands.offerDraw()}
              >
                {controls.drawOfferBy === localPlayer ? "Draw offered" : "Offer draw"}
              </button>
            )}
            {commands.concede && (
              !confirmingConcede ? (
                <button
                  type="button"
                  className="danger"
                  disabled={!connected || !controls.canConcede || controlPending}
                  onClick={() => setConfirmingConcede(true)}
                >
                  Concede
                </button>
              ) : (
                <div className="production-control-confirmation" role="group" aria-label="Confirm concession">
                  <strong>Concede this match?</strong>
                  <button type="button" className="danger" disabled={!connected || !controls.canConcede || controlPending} onClick={() => {
                    setConfirmingConcede(false);
                    if (utilitiesRef.current) utilitiesRef.current.open = false;
                    commands.concede();
                  }}>
                    Confirm
                  </button>
                  <button type="button" onClick={() => setConfirmingConcede(false)}>
                    Cancel
                  </button>
                </div>
              )
            )}
          </>
        )}
        {rematch?.message && <span role="status">{rematch.message}</span>}
        {controls.controlStatus?.message && (
          <span
            role="status"
            className={controls.controlStatus.state === "rejected" ? "is-rejected" : ""}
          >
            {controls.controlStatus.message}
          </span>
        )}
        {commands.leaveMatch && (
          <button type="button" onClick={() => commands.leaveMatch()}>
            Main menu
          </button>
        )}
      </div>
      </details>
    </>
  );
}

function cardDisplayName(card) {
  if (!card) return "Unknown card";
  return card.name || `${card.rank || card.value || "?"}${card.suit || ""}`;
}

function factionProfile(value, fallbackName) {
  if (!value) return null;
  if (typeof value === "string") return { name: value, text: "", image: "" };
  return {
    name: value.name || fallbackName,
    text: value.text || "",
    image: value.image || ""
  };
}

function useMatchPanelLayout() {
  const read = () => window.innerWidth >= 1100 && window.innerHeight >= 650 ? "desktop"
    : window.innerWidth <= 600 || window.innerHeight <= 520 ? "compact" : "standard";
  const [compact, setCompact] = useState(read);
  useEffect(() => {
    const resize = () => setCompact(read());
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  return compact;
}

function MatchLedger({ entries, snapshot, onOpen, onOpenAbilities }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();
  const players = snapshot?.players || {};
  const history = authoritativeMatchHistory(snapshot);
  const source = entries.length > 0 ? entries : history;
  const recent = source.slice(-3);
  const abilityHistory = abilityMatchHistory(snapshot, entries);
  const latest = abilityHistory.at(-1);
  // Prefer the card's result to bookkeeping from the same action (for example,
  // Katana's availability ending immediately after its card bonuses expire).
  const lastAbility = latest?.revision != null
    ? [...abilityHistory].reverse().find(entry => entry.revision === latest.revision
      && (entry.target || entry.card || entry.calculation)) || latest
    : latest;
  const abilityContent = lastAbility && formatMatchLogEntry(lastAbility, { players });
  if (recent.length === 0 && !lastAbility) return null;
  const sequenceOffset = Math.max(0, source.length - recent.length);
  return (
    <aside className="production-match-ledger" aria-label="Recent play order">
      <header>
        <button type="button" className="production-ledger-toggle"
          aria-label="Play order"
          aria-expanded={expanded} aria-controls={contentId}
          onClick={() => setExpanded(value => !value)}>
          <span>Plays</span>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </button>
        <button type="button" onClick={onOpen} aria-label={`Full log · ${Math.max(history.length, entries.length)}`}>
          Full log
        </button>
      </header>
      <div id={contentId} className="production-ledger-content" hidden={!expanded}>
      {abilityContent && <button type="button" className="production-ability-recall"
        aria-label="Recall last ability" onClick={onOpenAbilities}>
        <span>Last ability{lastAbility.turn != null ? ` · Turn ${lastAbility.turn}` : ''} · View history</span>
        <div aria-live="polite" aria-atomic="true">
          <VisualLogSummary entry={lastAbility} players={players} compact />
          <span className="visual-log-sr-only">{abilityContent.title}. {abilityContent.detail}</span>
        </div>
      </button>}
      <ol>
        {recent.map((entry, index) => (
          <MatchLogRow
            key={entry.id || `${entry.type || "history"}-${sequenceOffset + index}`}
            entry={entry}
            index={sequenceOffset + index}
            players={players}
            compact
          />
        ))}
      </ol>
      </div>
    </aside>
  );
}

const boardPlayTypes = new Set(["attack.declared", "block.declared", "card.placedFacedown", "card.supportPlaced", "damage.calculated"]);
const boardPlayCardNames = (entry) => visualMatchLog(entry).groups.flat()
  .filter(token => token.kind === "card" && !token.hidden).map(token => token.label);

function BattlefieldReference({ viewModel, plays, players, onInspect }) {
  const side = (position) => viewModel.perspective?.spectator
    ? viewModel[position]?.name || (position === "top" ? "Top player" : "Bottom player")
    : position === "top" ? "Opponent" : "You";
  const cardRow = (label, card, value, breakdown) => {
    const visible = card?.visible && !card.hidden && !card.raw?.hidden;
    const name = visible
      ? card.zynarthEgg ? "Zynarth Egg" : card.raw?.name || [card.rank, card.suit].filter(Boolean).join(" ") || cardDisplayName(card)
      : card ? "Face-down card" : "Empty";
    const content = <><span>{label}</span><strong>{name}{visible && value != null ? ` · ${value}` : ""}</strong></>;
    return visible
      ? <button type="button" onClick={() => onInspect?.(card.raw || card)}>
          {content}
          {breakdown?.modifiers?.length > 0 && <small className="production-board-value-equation">{breakdown.equation}</small>}
        </button>
      : <div>{content}</div>;
  };
  return <div className="production-battlefield-reference">
    {viewModel.attacks?.length > 0 && <section aria-label="Active combat">
      <h3>Active combat</h3>
      {viewModel.attacks.map(attack => <div className="production-board-group" key={attack.id}>
        {cardRow(`${attack.owner === viewModel.bottom?.id ? side("bottom") : side("top")} · ${attack.laneIndex == null ? "Hand attack" : `Lane ${attack.laneIndex + 1} attack`}`, attack.card, attack.value)}
        {attack.attachments?.map(card => <div key={card.id}>{cardRow("Attached card", card)}</div>)}
        {(attack.blocks?.length ? attack.blocks : viewModel.lanes?.find(lane => lane.index === attack.laneIndex)?.blocks || []).map(block => <div key={block.id}>
          {cardRow("Blocker", block.card, block.value, block.card?.valueBreakdown)}
        </div>)}
      </div>)}
    </section>}
    <section aria-label="Recently played">
      <h3>Recently played</h3>
      {plays.length ? <ol className="production-board-plays">
        {plays.slice(-4).reverse().map((entry, index) => (
          <MatchLogRow key={entry.id || index} index={plays.length - index - 1} entry={entry} players={players}
            cardNames={boardPlayCardNames(entry)} compact />
        ))}
      </ol> : <p>No plays yet.</p>}
    </section>
    <section aria-label="Battlefield lanes">
      {(viewModel.lanes || []).map(lane => <div className="production-board-group" key={lane.id}>
        <h3>Lane {lane.index + 1}</h3>
        {cardRow(side("top"), lane.hasOpponentCard ? lane.opponentCard : null, lane.opponentCard?.valueBreakdown?.total ?? lane.opponentCard?.value)}
        {lane.hasOpponentSupport && cardRow(`${side("top")} · Support`, lane.opponentSupport, lane.opponentSupport?.value)}
        {cardRow(side("bottom"), lane.hasLocalCard ? lane.localCard : null, lane.localCard?.valueBreakdown?.total ?? lane.localCard?.value)}
        {lane.hasLocalSupport && cardRow(`${side("bottom")} · Support`, lane.localSupport, lane.localSupport?.value)}
      </div>)}
    </section>
  </div>;
}

function MatchReferencePanel({ kind, snapshot, viewModel, commands, recentEvents = [], onClose,
  playerId, onSelectPlayer, connected = true, abilitiesOnly, onAbilityFilter, onFactionCardClick, obscured = false }) {
  useBrandPreview();
  const [abilitySearch, setAbilitySearch] = useState("");
  useEffect(() => { if (kind === "log") setAbilitySearch(""); }, [kind]);
  if (!kind) return null;
  const players = Object.entries(snapshot?.players || {})
    .map(([playerId, player]) => ({ id: Number(playerId), ...player }))
    .sort((left, right) => left.id - right.id);
  const playersById = snapshot?.players || {};
  const history = authoritativeMatchHistory(snapshot);
  const numericalEvents = Array.from(new Map([
    ...(snapshot?.publicCombatLog || []), ...(snapshot?.effectHistory || []), ...recentEvents
  ].map((entry, index) => [entry.id || `unrecorded-${index}`, entry])).values())
    .sort((left, right) => Number(left.sequence || 0) - Number(right.sequence || 0)).slice(-300);
  const recentBoardPlays = kind === "battlefield" ? numericalEvents.filter(entry => boardPlayTypes.has(entry.type)) : [];
  const numericalSequenceOffset = 0;
  const abilityEvents = abilityMatchHistory(snapshot, recentEvents).reverse();
  const filteredAbilities = abilityEvents.filter(entry => {
    const content = formatMatchLogEntry(entry, { players: playersById });
    return `${content.title} ${content.detail}`.toLocaleLowerCase().includes(abilitySearch.trim().toLocaleLowerCase());
  });
  const titles = {
    hand: "Inspect your hand",
    battlefield: "Board & plays",
    discard: "Discard piles",
    log: "Match log",
    factions: "Faction abilities",
    keyboard: "Keyboard help"
  };
  const docked = kind === "discard" || kind === "factions";
  const shownPlayers = kind === "discard" && playerId
    ? players.filter((player) => player.id === playerId)
    : kind === "factions" && !viewModel?.perspective?.spectator
      ? players.filter((player) => player.id === viewModel?.perspective?.player)
      : players;
  return (
    <section id={docked ? "match-reference-dock" : undefined} hidden={obscured}
      className={`production-reference-panel${docked ? " is-docked" : ""}`}
      role="dialog" aria-modal={docked ? undefined : true} aria-label={titles[kind]}>
      <div className="production-reference-card">
        <header>
          <div>
            <span>Match reference</span>
            <h2>{titles[kind]}</h2>
          </div>
          <button type="button" autoFocus onClick={onClose}>Close</button>
        </header>
        {kind === "battlefield" && <BattlefieldReference viewModel={viewModel}
          plays={recentBoardPlays.length ? recentBoardPlays : history.filter(entry => boardPlayTypes.has(entry.type))}
          players={playersById} onInspect={commands.inspectCard} />}
        {kind === "hand" && !viewModel?.perspective?.spectator && (
          <>
            <p>Inspect without playing a card.</p>
            <div className="production-discard-grid production-inspect-hand">
              {(viewModel?.hand || []).filter(card => card.visible !== false && !card.raw?.hidden).map(card => (
                <button type="button" key={card.id} onClick={() => commands.inspectCard?.(card.raw)}>
                  {card.artPath && <MatchCardArt card={card} artPath={card.artPath} loading="lazy" />}
                  <strong>{cardDisplayName(card.raw)}</strong>
                </button>
              ))}
            </div>
          </>
        )}
        {kind === "discard" && (
          <nav className="production-discard-switcher" aria-label="Choose discard pile">
            <button type="button" aria-pressed={!playerId} onClick={() => onSelectPlayer(null)}>Both piles</button>
            {players.map((player) => (
              <button type="button" key={player.id} aria-pressed={playerId === player.id}
                onClick={() => onSelectPlayer(player.id)}>
                {player.accountName || `Player ${player.id}`} · {(player.discard || []).length}
              </button>
            ))}
          </nav>
        )}
        {kind === "discard" && (
          <div className="production-discard-columns">
            {shownPlayers.map((player) => (
              <section key={player.id} aria-label={`Player ${player.id} discard pile`}>
                <h3>{player.accountName || `Player ${player.id}`} · {(player.discard || []).length}</h3>
                {(player.discard || []).length === 0 ? <p>No discarded cards.</p> : (
                  <div className="production-discard-grid">
                    {player.discard.map((card, index) => {
                      const artPath = getPlayingCardArtPath(card, player.faction?.id || "basic");
                      return (
                        <button type="button" key={card.id || index} onClick={() => commands.inspectCard?.(card)}>
                          {artPath && <MatchCardArt card={card} artPath={artPath} loading="lazy" />}
                          <strong>{cardDisplayName(card)}</strong>
                          <span>Value {card.value}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
        {kind === "log" && (
          history.length === 0 && numericalEvents.length === 0 ? <p>No match actions recorded yet.</p> : (
            <div className="production-match-log-sections">
              <MatchLogLegend />
              <nav className="production-log-filters" aria-label="Match log view">
                <button type="button" aria-pressed={!abilitiesOnly} onClick={() => onAbilityFilter(false)}>All actions</button>
                <button type="button" aria-pressed={abilitiesOnly} onClick={() => onAbilityFilter(true)}>Abilities &amp; effects · {abilityEvents.length}</button>
              </nav>
              {abilitiesOnly && <section aria-label="Ability match log">
                <header><h3>Abilities &amp; effects</h3><span>Newest first</span></header>
                <label className="production-ability-search">Find an ability or card
                  <input type="search" value={abilitySearch} onChange={event => setAbilitySearch(event.target.value)}
                    placeholder="e.g. Watane, Focus, 5♥" />
                </label>
                {!filteredAbilities.length && <p>{abilitySearch ? 'No matching ability events.' : 'No abilities recorded yet.'}</p>}
                <ol className="production-match-log">
                  {filteredAbilities.map((entry, index) => <MatchLogRow key={entry.id || index}
                    entry={entry} index={index} players={playersById} />)}
                </ol>
              </section>}
              {!abilitiesOnly && numericalEvents.length > 0 && (
                <section aria-label="Latest numerical resolution details">
                  <header>
                    <h3>Latest calculation details</h3>
                    <span>Values shown in resolution order</span>
                  </header>
                  <ol className="production-match-log is-numerical">
                    {numericalEvents.map((entry, index) => (
                      <MatchLogRow
                        key={entry.id || `${entry.type}-${index}`}
                        entry={entry}
                        index={numericalSequenceOffset + index}
                        players={playersById}
                      />
                    ))}
                  </ol>
                </section>
              )}
              {!abilitiesOnly && history.length > 0 && (
                <section aria-label="Authoritative chronological match record">
                  <header>
                    <h3>Complete play order</h3>
                    <span>Oldest → newest · {history.length} recorded actions</span>
                  </header>
                  <ol className="production-match-log">
                    {history.map((entry, index) => (
                      <MatchLogRow
                        key={entry.id || `${entry.turn}-${index}`}
                        entry={entry}
                        index={index}
                        players={playersById}
                      />
                    ))}
                  </ol>
                </section>
              )}
            </div>
          )
        )}
        {kind === "factions" && (
          <div className="production-faction-reference">
            <AbilityStatePanel viewModel={viewModel} commands={commands} />
            {shownPlayers.map((player) => (
              <section key={player.id} className={player.id === viewModel?.perspective?.player ? "is-local" : ""}>
                <span>Player {player.id}</span>
                <h3>{player.faction?.name === "Basic Gauntlet" ? brandText("Basic SuitFire", "Basic Gauntlet") : player.faction?.name || brandText("Basic SuitFire", "Basic Gauntlet")}</h3>
                {player.faction?.id === "jali" && <p className="production-faction-resource"><strong>Revenants:</strong> {Number(player.revenants || 0)}</p>}
                {player.faction?.id === "indela" && player.turnData?.indelaRevealedValues?.length > 0 && (
                  <p className="production-faction-resource"><strong>Current omen:</strong> {player.turnData.indelaRevealedValues[0]} · {Number(player.turnData.indelaRevealedValues[0]) % 2 === 0 ? "even" : "odd"}</p>
                )}
                {[
                  ["Commander", factionProfile(player.faction?.commander, "Commander")],
                  ["General", factionProfile(player.faction?.general, "General")],
                  ["City", factionProfile(player.faction?.city, "City")]
                ].map(([role, profile]) => profile && (
                  <div className={`production-faction-profile${onFactionCardClick ? " is-interactive" : ""}`} key={role}
                    role={onFactionCardClick ? "button" : undefined}
                    tabIndex={onFactionCardClick ? 0 : undefined}
                    onClick={onFactionCardClick ? () => onFactionCardClick(role.toLowerCase()) : undefined}
                    onKeyDown={onFactionCardClick ? (event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onFactionCardClick(role.toLowerCase());
                      }
                    } : undefined}>
                    {profile.image && <img src={resolveMatchAssetPath(presentationArt(profile.image, { factionId: player.faction?.id, speaker: profile.name, surface: role === "City" ? "faction" : "portrait" }))} alt="" />}
                    <div>
                      <span>{role}</span>
                      <strong>{profile.name}</strong>
                      {profile.text && <p>{profile.text}</p>}
                    </div>
                  </div>
                ))}
                {player.id === viewModel?.perspective?.player && !viewModel?.perspective?.spectator && (
                  <div className="production-faction-reference-actions" aria-label="Available faction actions">
                    <h4>Available actions now</h4>
                    {(viewModel?.interactions?.abilities || []).length === 0 ? (
                      <p>No activated faction actions are available in the current state.</p>
                    ) : (viewModel.interactions.abilities.map((ability) => (
                      <button
                        type="button"
                        key={ability.id}
                        className={ability.active ? "is-active" : ""}
                        data-match-zone="abilities"
                        disabled={!connected || ability.available === false}
                        aria-pressed={ability.active}
                        title={ability.reason || ability.intent || "Unavailable in the current match state."}
                        onClick={() => {
                          commands.activateAbility?.(ability.id);
                          onClose();
                        }}
                      >
                        <strong>{ability.active ? `Continue ${ability.label}` : ability.label}</strong>
                        {(ability.available === false || ability.intent !== ability.label) && <span>{ability.available === false
                          ? ability.reason || "Unavailable in the current match state."
                          : ability.intent || "Choose this ability."}</span>}
                      </button>
                    )))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
        {kind === "keyboard" && (
          <dl className="production-keyboard-help">
            {[
              ["H / L / F / A", "Move focus to hand, lanes, faction abilities, or actions."],
              ["Arrow keys", "Move within the focused zone."],
              ["1–8", "Select a readable card from your hand."],
              ["I", "Inspect the focused hand card."],
              ["D", "Open both discard piles."],
              ["Enter / Space", "Activate the focused control. Confirm and pass use their labeled buttons."],
              ["Escape", "Close inspection or cancel the staged action."]
            ].map(([key, help]) => <div key={key}><dt>{key}</dt><dd>{help}</dd></div>)}
          </dl>
        )}
      </div>
    </section>
  );
}

function PrivacyCurtain({ privacy }) {
  if (!privacy?.required) return null;
  return (
    <section className="production-privacy-curtain" role="dialog" aria-modal="true">
      <div className="production-privacy-card">
        <span className="production-privacy-glyph" aria-hidden="true">◇</span>
        <p>Pass the device to</p>
        <h2>Player {privacy.player}</h2>
        <p>The other player’s hand is concealed.</p>
        <button type="button" onClick={() => privacy.reveal?.()}>
          Reveal my hand
        </button>
      </div>
    </section>
  );
}

function MatchResult({
  viewModel,
  controls = {},
  commands,
  campaign,
  audioEnabled,
  completion,
  seasonResult,
  completionPending,
  campaignContinuationReady,
  onContinueCampaign,
  onContinueJourney,
  onOpenReplay,
  onOpenMatches,
  onOpenEarnedPack
}) {
  useBrandPreview();
  const dialogRef = useRef(null);
  const headingRef = useRef(null);
  const headingId = useId();
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    headingRef.current?.focus();
    return () => { if (dialog.open && dialog.close) dialog.close(); };
  }, [viewModel?.phase]);
  if (viewModel?.phase !== "gameOver") return null;
  const localPlayer = viewModel?.perspective?.player;
  const resultProjection = projectPostMatchResult({ completion, viewModel, playerNum: localPlayer });
  const outcome = resultProjection.outcome;
  const title = outcome === "draw" ? "Match Drawn" : resultProjection.title;
  const rematchRequestedByMe = controls.rematchStatus?.requestedBy === localPlayer;
  const rematchRequestedByOpponent = !!controls.rematchStatus?.requestedBy && !rematchRequestedByMe;
  const controlPending = !!controls.pendingControlType;
  const nextMission = campaign
    && outcome === "win"
    && completion?.campaign?.nextMission?.status === "available"
    ? completion.campaign.nextMission
    : null;
  const campaignPack = completion?.rewards?.campaignPack || null;
  return (
    <dialog ref={dialogRef} className={`production-match-result sf-result is-${outcome}`} aria-modal="true" aria-labelledby={headingId} data-outcome={outcome} onCancel={event => event.preventDefault()}>
      <article className="sf-result-sheet">
      <header className="sf-result-heading">
      <div className="production-result-crest" aria-hidden="true">{outcome === "win" ? "✦" : outcome === "draw" ? "◇" : "◆"}</div>
      <span>{brandText("SuitFire Match Complete", "Gauntlet Match Complete")}</span>
      <h1 id={headingId} ref={headingRef} tabIndex={-1}>{title}</h1>
      <p>{resultProjection.finalMessage || viewModel.message}</p>
      </header>
      <div className="sf-result-summary">
      {completionPending && !completion && !seasonResult && <p role="status">Saving match history and standings…</p>}
      <dl className="production-result-facts">
        {completion?.campaign && <div><dt>Chapter</dt><dd>{completion.campaign.firstClear ? "First clear" : completion.campaign.repeatClear ? "Repeat clear" : "Not cleared"}</dd></div>}
        {campaignPack && <div><dt>Campaign reward</dt><dd>{campaignPack.name} × {campaignPack.count}</dd></div>}
        {Boolean(completion?.rewards?.boosterCreditDelta) && <div><dt>Pack credits</dt><dd>+{completion.rewards?.boosterCreditDelta || 0}</dd></div>}
        {completion?.campaign?.nextMission?.status === "available" && <div><dt>Next mission</dt><dd>{completion.campaign.nextMission.title}</dd></div>}
        <SeasonResultFacts seasonResult={seasonResult || completion?.season} />
      </dl>
      {(completion?.rewards?.achievementsUnlocked?.length > 0 || completion?.rewards?.cosmeticsUnlocked?.length > 0) && (
        <p className="production-result-unlocks">
          Newly unlocked · {[...(completion.rewards.achievementsUnlocked || []), ...(completion.rewards.cosmeticsUnlocked || [])].map((entry) => entry.name || entry.id).join(", ")}
        </p>
      )}
      {campaign?.afterBattle && <p className="production-campaign-aftermath">{campaign.afterBattle}</p>}
      <CampaignDialogue
        title="Ending dialogue"
        lines={campaign?.endDialogue}
        audio={campaign?.endDialogueAudio}
        audioEnabled={audioEnabled}
        factionId={campaign?.factionId}
      />
      <details className="sf-result-record"><summary>Match details</summary><dl><div><dt>Match ID</dt><dd>{resultProjection.matchId || "Pending"}</dd></div></dl></details>
      </div>
      <footer className="sf-result-footer">
      <div className="production-result-actions" role="group" aria-label="Post-match actions">
        {campaignPack && onOpenEarnedPack && (
          <button
            type="button"
            className="production-result-primary"
            disabled={!campaignContinuationReady}
            onClick={() => onOpenEarnedPack(campaignPack.packId)}
          >
            Open earned pack
          </button>
        )}
        {!campaign && onContinueJourney && (
          <button type="button" className="production-result-primary" onClick={onContinueJourney}>
            Continue Journey
          </button>
        )}
        {nextMission && onContinueCampaign && (
          <button
            type="button"
            disabled={!campaignContinuationReady}
            onClick={() => onContinueCampaign(completion.campaign.factionId, nextMission.chapterId)}
          >
            Next Mission: {nextMission.title}
          </button>
        )}
        {commands.newMatch && (
          <button type="button" onClick={() => commands.newMatch()}>
            Start New Match
          </button>
        )}
        {controls.canRematch && commands.requestRematch && (
          <button type="button" disabled={rematchRequestedByMe || controlPending} onClick={() => commands.requestRematch()}>
            {rematchRequestedByOpponent ? "Accept Rematch" : rematchRequestedByMe ? "Rematch Requested" : "Request Rematch"}
          </button>
        )}
        {controls.canRematch && rematchRequestedByOpponent && commands.declineRematch && (
          <button type="button" disabled={controlPending} onClick={() => commands.declineRematch()}>
            Decline Rematch
          </button>
        )}
        {onOpenReplay && (
          <button type="button" onClick={onOpenReplay}>
            Watch Replay
          </button>
        )}
        {onOpenMatches && (
          <button type="button" onClick={onOpenMatches}>
            Matches
          </button>
        )}
        {commands.leaveMatch && (
          <button type="button" onClick={() => commands.leaveMatch()}>
            Main Menu
          </button>
        )}
      </div>
      {controls.rematchStatus?.message && <p role="status">{controls.rematchStatus.message}</p>}
      {controls.controlStatus?.message && <p role="status">{controls.controlStatus.message}</p>}
      </footer>
      </article>
    </dialog>
  );
}

function MatchModeMarker({ descriptor }) {
  if (!descriptor) return null;
  const series = descriptor.series;
  const seriesLabel = series?.kind === "bestOf3"
    ? `Game ${series.gameNumber} · ${series.playerWins[1]}–${series.playerWins[2]}`
    : "";
  return (
    <div className="production-mode-marker" aria-label={`${matchDescriptorLabel(descriptor)}${seriesLabel ? `, ${seriesLabel}` : ""}`}>
      <span>{matchDescriptorLabel(descriptor)}</span>
      {seriesLabel && <strong>{seriesLabel}</strong>}
    </div>
  );
}

function BroadcastMarker({ broadcast, viewModel }) {
  useBrandPreview();
  if (!broadcast) return null;
  const participants = broadcast.participants?.length
    ? broadcast.participants
    : Object.values(viewModel?.players || {}).map((player) => ({
        playerNum: player.id,
        displayName: player.name,
        faction: { name: player.factionName }
      }));
  const score = broadcast.series?.scoreAfter || broadcast.series?.scores || broadcast.series?.playerWins || null;
  return (
    <section className={`production-broadcast-marker ${broadcast.kind || "live"}`} aria-label={`${broadcast.label || "Live broadcast"} match information`}>
      <div><span>{broadcast.label || "Live Broadcast"}</span><strong>{broadcast.season || brandText("SuitFire", "Gauntlet")}</strong></div>
      <div className="production-broadcast-players">
        {participants.slice(0, 2).map((participant) => (
          <span key={participant.playerNum || participant.participantId}>
            <strong>{participant.displayName || `Player ${participant.playerNum}`}</strong>
            <small>{participant.faction?.name || "Basic"} / {viewModel?.players?.[participant.playerNum]?.life ?? "?"} life</small>
          </span>
        ))}
      </div>
      <div className="production-broadcast-meta">
        {score && <span>Series {Number(score[1] || 0)}-{Number(score[2] || 0)}</span>}
        <span>Turn {viewModel?.turn || 0}</span>
        {broadcast.spectatorCount != null && <span>{broadcast.spectatorCount} watching</span>}
        <span>{broadcast.matchId || viewModel?.matchId}</span>
      </div>
    </section>
  );
}

function CampaignEncounter({ campaign, audioEnabled, compact }) {
  if (!campaign) return null;
  const ability = campaign.bossAbility;
  const dialogue = campaign.startDialogue || campaign.dialogue || [];
  return (
    <details className="production-campaign-encounter" open={!compact}>
      <summary>
        <span>{campaign.opponentName || "Campaign boss"}</span>
        <strong>{ability?.name || campaign.title || "Scripted encounter"}</strong>
        <svg className="production-campaign-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
      </summary>
      <div>
        {campaign.title && <h2>{campaign.title}</h2>}
        {ability?.text && <p><strong>Boss ability:</strong> {ability.text}</p>}
        {campaign.beforeBattle && <p>{campaign.beforeBattle}</p>}
        <CampaignDialogue
          title="Opening dialogue"
          lines={dialogue}
          audio={campaign.startDialogueAudio || campaign.dialogueAudio}
          audioEnabled={audioEnabled}
          factionId={campaign.factionId}
        />
      </div>
    </details>
  );
}

function CardAbilityDetails({ details }) {
  return <>
    {details.rules && <p className="production-card-rules">{details.rules}</p>}
    {details.campaignAbility && <span className="production-card-campaign-note">Ability applies in campaign</span>}
    {details.abilityStatus && <p className="production-card-ability-status" role="status">{details.abilityStatus}</p>}
  </>;
}

function CardInspection({ inspection, commands, viewModel, snapshot, docked = false, pinned = false, onPin }) {
  if (!inspection) return null;
  const details = cardDetails(inspection, viewModel, snapshot);
  return (
    <section
      className={`production-card-inspection${docked ? " is-desktop-inspection" : ""}`}
      role="dialog"
      aria-modal={docked ? undefined : true}
      aria-label={`Inspect ${inspection.label}`}
    >
      <div className="production-inspection-actions">
      {docked && onPin && <button type="button" aria-pressed={pinned} onClick={onPin}>{pinned ? "Unpin" : "Pin open"}</button>}
      <button
        type="button"
        className="production-inspection-close"
        autoFocus
        onClick={() => commands.closeInspection?.()}
      >
        Close
      </button>
      </div>
      <div className="production-inspection-card">
        {inspection.artPath ? (
          <MatchCardArt card={inspection} artPath={inspection.artPath} alt={`${inspection.label}, value ${inspection.value}`} />
        ) : (
          <div className="production-inspection-fallback">{inspection.label}</div>
        )}
      </div>
      <div className="production-inspection-copy">
        <span>Card inspection</span>
        <h2>{inspection.label}</h2>
        <div className="production-card-type"><strong>{details.typeLabel}</strong><small>{details.combatLabel}</small></div>
        <strong>Printed value {inspection.value}</strong>
        {details.combatCapable && inspection.valueBreakdown && <>
          <p className="ability-value-equation">{inspection.valueBreakdown.equation}</p>
          <p>Attack/block: {inspection.valueBreakdown.total}</p>
          {inspection.valueBreakdown.modifiers.map(e => <p key={e.id}>{e.source.name}: {e.amount >= 0 ? '+' : ''}{e.amount} · {e.duration?.kind === 'combat' ? 'this combat' : 'until turn end'}</p>)}
          {inspection.valueBreakdown.notes?.length > 0 && <p>Sources: {inspection.valueBreakdown.notes.join('; ')}</p>}
        </>}
        <CardAbilityDetails details={details} />
        <a href="/card-keywords.html" target="_blank" rel="noreferrer">Card keyword guide ↗</a>
      </div>
    </section>
  );
}

function MatchCardArt({ card, artPath, alt = "", loading }) {
  const raw = card?.raw || card;
  if (raw?.presentation?.composed || getCardForPresentation(raw, card.factionId || raw?.factionId) !== raw) return (
    <CollectorCardPresentation card={card} alwaysWrap>
      <MatchCardFace card={{ raw, artPath, factionId: card.factionId }} alt={alt} />
    </CollectorCardPresentation>
  );
  return <CollectorCardPresentation card={card}><img src={artPath} alt={alt} loading={loading} /></CollectorCardPresentation>;
}

function CardPreview({ preview, viewModel, snapshot, onInspect, onPreview }) {
  if (!preview) return null;
  const details = cardDetails(preview, viewModel, snapshot);
  return (
    <aside className="production-card-preview" aria-label={`${details.name} preview`}
      onMouseEnter={() => onPreview?.(preview)} onMouseLeave={() => onPreview?.(null)}
      onFocusCapture={() => onPreview?.(preview)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) onPreview?.(null); }}>
      <div className="production-card-preview-art">
        {preview.artPath ? (
          <MatchCardArt card={preview} artPath={preview.artPath} />
        ) : (
          <span>{preview.label || "Card"}</span>
        )}
      </div>
      <div className="production-card-preview-copy">
        <span className="production-card-state">
          <GameIcon name={preview.stateIcon || "inspect"} size={15} />
          {preview.stateLabel || "Card preview"}
        </span>
        <strong>{details.name}</strong>
        <span className="production-card-type"><strong>{details.typeLabel}</strong><small>{details.combatLabel}</small></span>
        {preview.value != null && <small>{details.rankAndSuit && `${details.rankAndSuit} · `}Printed {preview.printedValue ?? preview.value}{details.combatCapable && ` · Attack/block ${preview.valueBreakdown?.total ?? preview.value}`}</small>}
        {details.combatCapable && preview.valueBreakdown?.modifiers?.length > 0 && <small>{preview.valueBreakdown.equation}</small>}
        <CardAbilityDetails details={details} />
        {onInspect && <button type="button" className="production-preview-inspect" onClick={() => onInspect(preview.raw || preview)}>Inspect card</button>}
      </div>
    </aside>
  );
}

function CombatRecap({ events }) {
  const [recap, setRecap] = useState(null);
  const currentRef = useRef(null);
  const seenRef = useRef(new Set());
  const dismissRef = useRef(null);

  useEffect(() => {
    let changed = false;
    (events || []).forEach((entry) => {
      if (!entry?.id || seenRef.current.has(entry.id)) return;
      seenRef.current.add(entry.id);
      if (entry.type === "attack.declared") {
        if (dismissRef.current) window.clearTimeout(dismissRef.current);
        currentRef.current = {
          id: entry.id,
          source: entry.laneIndex == null ? "Hand attack" : `Lane ${Number(entry.laneIndex) + 1} attack`,
          attackValue: Number(entry.effectiveValue || 0),
          blockValue: null,
          damage: null,
          status: "Waiting for defense"
        };
      }
      if (entry.type === "block.declared" && currentRef.current) {
        currentRef.current = {
          ...currentRef.current,
          blockCount: (entry.cardIds || []).length || 1,
          status: "Defense committed"
        };
      }
      if (entry.type === "damage.calculated") {
        currentRef.current = {
          ...(currentRef.current || { id: entry.id, source: "Combat exchange" }),
          attackValue: Number(entry.attackValue || currentRef.current?.attackValue || 0),
          blockValue: Number(entry.blockValue || 0),
          damage: Number(entry.damage || 0),
          prevented: Boolean(entry.prevented),
          status: Number(entry.damage || 0) > 0
            ? `${Number(entry.damage || 0)} damage dealt`
            : "Attack stopped"
        };
        changed = true;
        if (dismissRef.current) window.clearTimeout(dismissRef.current);
        dismissRef.current = window.setTimeout(() => {
          currentRef.current = null;
          setRecap(null);
        }, 4200);
      }
    });
    if (changed) setRecap(currentRef.current);
    if (seenRef.current.size > 300) {
      seenRef.current = new Set(Array.from(seenRef.current).slice(-160));
    }
  }, [events]);

  useEffect(() => () => {
    if (dismissRef.current) window.clearTimeout(dismissRef.current);
  }, []);

  if (!recap) return null;
  return (
    <aside className="production-combat-recap" role="status" aria-label="Latest combat summary">
      <header>
        <GameIcon name="attack" size={17} />
        <span>Recent combat</span>
        <strong>{recap.source}</strong>
      </header>
      <div>
        <span><GameIcon name="attack" size={14} /> Attack <strong>{recap.attackValue || "—"}</strong></span>
        {recap.blockValue != null && (
          <span><GameIcon name="block" size={14} /> Block <strong>{recap.blockValue}</strong></span>
        )}
        {recap.damage != null && (
          <span><GameIcon name="damage" size={14} /> Damage <strong>{recap.damage}</strong></span>
        )}
      </div>
      <p>{recap.status}</p>
    </aside>
  );
}

export function eventCalloutContent(entry) {
  if (!entry) return null;
  if (isAbilityLogEntry(entry)) {
    const content = formatMatchLogEntry(entry);
    return [content.icon, content.title, content.detail];
  }
  if (/^(effect\.|resource\.|guest\.|jali\.|gracus\.|indela\.|priority\.retained|card\.peeked)/.test(entry.type)) {
    return ["priority", formatMatchLogEntry(entry).title];
  }
  const laneNumber = entry.laneIndex != null && Number.isInteger(Number(entry.laneIndex))
    ? Number(entry.laneIndex) + 1
    : null;
  return {
    "attack.declared": ["attack", laneNumber ? `Lane ${laneNumber} attack committed` : "Hand attack committed"],
    "block.declared": ["block", laneNumber ? `Lane ${laneNumber} block committed` : "Hand block committed"],
    "payment.discarded": ["payment", "Payment discarded"],
    "damage.calculated": Number(entry.damage || 0) <= 0
      ? ["block", "Attack stopped"]
      : Number(entry.damage || 0) >= 8
        ? ["damage", `Major damage · ${entry.damage}`]
        : ["damage", `${entry.damage} damage`],
    "card.placedFacedown": ["placement", "Card placed"],
    "cards.drawn": ["placement", "Hand refilled"],
    "priority.granted": ["priority", `Priority · Player ${entry.player}`],
    "turn.started": ["priority", "New turn"],
    "campaign.attackDeclared": ["attack", "Boss strike"],
    "campaign.bossHealed": ["priority", `${entry.amount || 0} life restored`],
    "match.ended": ["priority", "Match complete"]
  }[entry.type] || null;
}

export function activeEventFeedback(viewModel) {
  const activeEventId = viewModel?.presentationPlayback?.activeEventId || "";
  const activeEventType = viewModel?.presentationPlayback?.activeEventType || "";
  if (!activeEventId && !activeEventType) return null;
  const events = viewModel?.events || [];
  const event = events.find((entry) => activeEventId && entry.id === activeEventId)
    || [...events].reverse().find((entry) => entry.type === activeEventType)
    || { id: activeEventId, type: activeEventType };
  const content = eventCalloutContent(event);
  if (!content) return null;
  const cue = viewModel?.presentationCues?.[0] || {};
  return {
    key: `${activeEventId || activeEventType}:${cue.cueId || cue.cadence?.grammar || "event"}`,
    icon: content[0],
    title: content[1],
    detail: content[2] || "",
    tier: cue.cadence?.tier || "attention",
    grammar: cue.cadence?.grammar || "focus"
  };
}

function ProfessionalEventFeedback({ feedback }) {
  if (!feedback) return null;
  return <div key={feedback.key} className="production-event-feedback" data-tier={feedback.tier} data-grammar={feedback.grammar} aria-hidden="true">
    <span className="production-event-feedback-bloom" />
    <span className="production-event-feedback-streak" />
    <span className="production-event-feedback-frame" />
    <span className="production-event-feedback-particles">
      {Array.from({ length: 8 }, (_, index) => <i key={index} style={{ "--particle-index": index }} />)}
    </span>
    <span className="production-event-feedback-callout"><GameIcon name={feedback.icon} size={16} /><strong>{feedback.title}</strong>{feedback.detail && <small>{feedback.detail}</small>}</span>
  </div>;
}

function tickerPlayer(viewModel, id) {
  if (id == null) return "A player";
  if (!viewModel.perspective?.spectator && viewModel.perspective?.player != null) {
    return Number(id) === Number(viewModel.perspective.player) ? "You" : "Your opponent";
  }
  return [viewModel.top, viewModel.bottom].find(player => Number(player?.id) === Number(id))?.name || `Player ${id}`;
}

function tickerBlockValue(event) {
  const total = event.blockValue ?? event.totalBlock;
  if (!Number.isFinite(total)) return "";
  const blocks = event.calculation?.blocks;
  const hasBaseValues = blocks?.length > 0 && blocks.every(block => Number.isFinite(block.baseValue));
  const adjustment = hasBaseValues ? total - blocks.reduce((sum, block) => sum + block.baseValue, 0) : 0;
  return "Block " + total + (adjustment ? " (" + (adjustment > 0 ? "+" : "−") + Math.abs(adjustment) + ")" : "");
}

function confirmedTickerStep(event, viewModel) {
  const who = tickerPlayer(viewModel, event.player);
  const lane = Number.isInteger(event.laneIndex) ? ` in lane ${event.laneIndex + 1}` : "";
  switch (event.type) {
    case "priority.passed": return who + " passed";
    case "attack.declared": return who + " attacked" + (lane || " from hand");
    case "block.declared": {
      const blockValue = tickerBlockValue(event);
      return who + " blocked" + lane + (blockValue ? " · " + blockValue : "");
    }
    case "block.declined": return who + " chose not to block";
    case "card.placedFacedown": return who + " placed a card face down" + lane;
    case "lanePlacement.skipped": return who + " skipped placing a card";
    case "damage.calculated":
      if (!Number.isFinite(event.damage)) return null;
      if (!event.damage) return "The attack dealt no damage";
      return event.targetPlayer != null || event.player != null
        ? tickerPlayer(viewModel, event.targetPlayer ?? event.player) + ` took ${event.damage} damage`
        : `The attack dealt ${event.damage} damage`;
    case "cards.drawn": {
      const count = event.count ?? event.cardIds?.length;
      return count > 0 ? who + ` drew ${count} card${count === 1 ? "" : "s"}` : null;
    }
    case "priority.granted": case "priority.retained": return null;
    default: return eventCalloutContent(event)?.[1] || null;
  }
}

function currentTablePrompt(viewModel, transport) {
  const seat = viewModel.perspective?.player;
  const actor = viewModel.priority;
  const spectator = viewModel.perspective?.spectator;
  const legalActions = transport?.legalActions || [];
  const types = new Set(legalActions.map(action => action.type));
  if (!spectator && seat != null) {
    if (transport?.controls?.undoRequest?.approvalsNeeded?.includes(seat)) return "Your opponent requested an undo. Accept or decline.";
    if (transport?.controls?.drawOfferBy && transport.controls.drawOfferBy !== seat) return "Your opponent offered a draw. Accept or decline.";
    if (transport?.controls?.drawOfferBy === seat) return "Waiting for your opponent to answer your draw offer";
    const selection = viewModel.selection || {};
    if (viewModel.payment?.active || Object.values(selection).some(Boolean)) {
      if (viewModel.payment?.active) {
        const left = Math.max(0, viewModel.payment.required - viewModel.payment.total);
        if (left > 0) return `Select ${left} more in card value to pay`;
      }
      if ([selection.attackMode, selection.blockMode, selection.placementMode, selection.abilityMode].some(Boolean)) {
        if (viewModel.interactions?.confirmDisabled === false) return "Your selection is ready. Confirm it or change it.";
        if (viewModel.instruction) return viewModel.instruction;
      }
    }
    const options = [];
    if (types.has("declareLaneBlock") || types.has("declareHandBlock")) options.push("block");
    if (types.has("declineBlock")) options.push("let the attack through");
    if (types.has("declareHandAttack") || types.has("declareLaneAttack")) options.push("attack");
    if ([...types].some(type => /ability/i.test(type))) options.push("use an ability");
    if (types.has("placeFacedown")) options.push("place a card face down");
    if (types.has("skipPlacement")) options.push("skip placement");
    if (types.has("passPriority")) {
      options.push(legalActions.some(action => action.resolvesCombat) ? "resolve combat" : "pass");
    }
    if (options.length) return "You can " + options.join(", ").replace(/, ([^,]+)$/, " or $1");
    if (viewModel.localHasPriority ?? (actor != null && Number(actor) === Number(seat))) {
      return viewModel.instruction || "Your move";
    }
  }
  if (actor == null) return "Waiting for the next step";
  const who = tickerPlayer(viewModel, actor);
  const name = who === "Your opponent" ? "your opponent" : who;
  if (viewModel.phase === "end") return `Waiting for ${name} to finish card placement`;
  if (viewModel.phaseLabel === "Combat Response" || viewModel.phase === "combatResponse") return `Waiting for ${name} to respond to the attack`;
  return `Waiting for ${name} to act`;
}

function MatchFeed({ entries, viewModel, transport, playback, resultReady, onOpenBattlefield }) {
  const notice = viewModel.statusNotice;
  const [freshNotice, setFreshNotice] = useState(notice);
  useEffect(() => {
    setFreshNotice(notice);
    if (!notice) return undefined;
    const timer = setTimeout(() => setFreshNotice(""), 6000);
    return () => clearTimeout(timer);
  }, [notice]);
  const command = transport?.diagnostics || {};
  const control = transport?.controls?.pendingControlType;
  const history = useMemo(() => {
    const confirmed = entries.flatMap((event, index) => {
    const text = confirmedTickerStep(event, viewModel);
    return text ? [{ id: event.id || index, text }] : [];
    });
    // A concession ends the authoritative match without always emitting a
    // separate gameplay receipt. Preserve that player decision in the table
    // history after the pending command is replaced by the final result.
    if (
      viewModel.phase === "gameOver"
      && /\bconced(?:e|ed|ing)\b/i.test(String(viewModel.message || ""))
      && !confirmed.some((entry) => /chose to concede/i.test(entry.text))
    ) {
      confirmed.push({ id: `concede:${viewModel.revision || "final"}`, text: "You chose to concede" });
    }
    return confirmed.slice(-5);
  }, [entries, viewModel]);
  let label = "Now";
  let title = currentTablePrompt(viewModel, transport);
  let waitKey = null;
  if (viewModel.phase === "gameOver") {
    label = "Final";
    title = viewModel.message || "Match complete";
    if (!resultReady) { title += " · Preparing results"; waitKey = "results"; }
  } else if (transport?.connected === false) {
    label = "Connection";
    title = "Connection lost. Rejoining your match…";
    waitKey = "reconnect";
  } else if (["interrupted","unknown"].includes(command.commandStatus?.state)) {
    label = "Checking";
    title = "Checking whether your last move went through";
    waitKey = "resync";
  } else if (command.pendingCommandId || control || command.commandStatus?.state === "acknowledged") {
    label = "Waiting";
    title = (command.pendingCommandType === "concede" || control === "concede") ? "You chose to concede. Waiting for the result." :
      command.commandStatus?.state === "acknowledged" ? "Your move went through. Updating the board…" :
      ({requestUndo:"Sending your undo request…",offerDraw:"Sending your draw offer…",respondDraw:"Sending your answer to the draw offer…",respondUndo:"Sending your answer to the undo request…"})[control] || "Waiting for the game to confirm your move…";
    waitKey = command.commandStatus?.commandId || control || "sync";
  } else if (freshNotice && freshNotice === notice) {
    label = "Update";
    title = ({"Match restored from the latest authoritative snapshot.":"You’re back at the table.","Submitting action to the authoritative game engine.":"Checking your move…","Action accepted. Synchronizing the battlefield.":"Your move went through. Updating the board…"})[notice] || notice;
  } else if (playback.catchingUp) {
    label = "In play";
    title = "The table is finishing the last play";
  }
  const lastStepId = history.at(-1)?.id;
  const lastPlay = onOpenBattlefield && [...entries].reverse()
    .find(entry => boardPlayTypes.has(entry.type) && entry.type !== "damage.calculated");
  const lastPlayCards = lastPlay && ["attack.declared", "block.declared", "card.supportPlaced"].includes(lastPlay.type)
    ? boardPlayCardNames(lastPlay)
    : [];
  const lastPlayText = lastPlay && (
    (lastPlay.type === "block.declared" && tickerBlockValue(lastPlay)) || confirmedTickerStep(lastPlay, viewModel)
  );
  const strip = useRef(null);
  useLayoutEffect(() => {
    strip.current?.scrollTo?.({left:strip.current.scrollWidth, behavior:window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "instant" : "smooth"});
  }, [lastStepId]);
  return <section className={`production-match-feed ${label === "Now" ? "is-quiescent" : "is-active"}${onOpenBattlefield ? " has-phone-board-shortcut" : ""}`} aria-label="Match ticker">
    <div className="production-match-feed-current">
      <span>{label}</span>
      <div role="status" aria-live="polite" aria-atomic="true"><strong key={title} title={title}>{title}</strong></div>
      {(waitKey || playback.expectedEnd) && <Elapsed key={waitKey || "resolution"} expectedEnd={(!waitKey || waitKey === "results") ? playback.expectedEnd : null} />}
    </div>
    {onOpenBattlefield ? <div className="production-phone-board-shortcut">
      <button type="button" onClick={onOpenBattlefield}>Board &amp; plays</button>
      <span key={lastPlay?.id} className={lastPlay ? "has-recent-play" : ""}>
        {[lastPlayText, ...lastPlayCards].filter(Boolean).join(" · ") || history.at(-1)?.text || "Inspect lanes and combat"}
      </span>
    </div> : <ol ref={strip} aria-label="Recent match steps" className="production-step-strip">
      {history.map(entry => <li key={entry.id}>{entry.text}</li>)}
    </ol>}
  </section>;
}

function BattlefieldAtmosphere({ factionId }) {
  return (
    <div className="production-battlefield-atmosphere" data-faction={factionId} aria-hidden="true">
      <i className="production-atmosphere-orbit production-atmosphere-orbit-a" />
      <i className="production-atmosphere-orbit production-atmosphere-orbit-b" />
      <i className="production-atmosphere-mote production-atmosphere-mote-a" />
      <i className="production-atmosphere-mote production-atmosphere-mote-b" />
      <i className="production-atmosphere-mote production-atmosphere-mote-c" />
      <i className="production-atmosphere-sweep" />
    </div>
  );
}

function ArenaPhaseBanner({ viewModel, activeEventType = "" }) {
  const priorityPlayer = viewModel.priority == null
    ? null
    : [viewModel.top, viewModel.bottom].find((player) => player?.id === viewModel.priority);
  const phase = viewModel.phaseLabel === "Combat Response" ? "combat" : viewModel.phase;
  const phaseGlyph = phase === "combat" ? "⚔" : phase === "end" ? "◆" : phase === "gameOver" ? "✦" : "◇";
  const detail = viewModel.priority == null
    ? "No active player"
    : `${Number(viewModel.priority) === 1 ? "Blue" : "Red"} · ${priorityPlayer?.name || `Player ${viewModel.priority}`} · ${viewModel.phase === "end" ? "Placing" : "Priority"}`;
  return (
    <div
      key={`${viewModel.currentTurnLabel}:${viewModel.phaseLabel}:${viewModel.priority}:${activeEventType}`}
      className="production-turn-marker"
      data-phase={phase}
      data-player-color={viewModel.priority == null ? "neutral" : Number(viewModel.priority) === 1 ? "blue" : "red"}
      aria-label={`${viewModel.currentTurnLabel}, ${viewModel.phaseLabel}`}
      aria-live="polite"
    >
      <i aria-hidden="true">{phaseGlyph}</i>
      <span>{viewModel.currentTurnLabel}</span>
      <strong>{viewModel.phaseLabel}</strong>
      <small>{detail}</small>
    </div>
  );
}

const STEP_GUIDE_STORAGE_KEY = "gauntlet.stepByStepGuide";

function tutorialCoachTip(viewModel) {
  if (!viewModel || viewModel.phase === "gameOver") return null;
  const selection = viewModel.selection || {};
  if (viewModel.payment?.active) {
    const remaining = Math.max(0, Number(viewModel.payment.required || 0) - Number(viewModel.payment.total || 0));
    return {
      key: `payment-${viewModel.turn}`,
      step: "Step 3 of 6 · Pay",
      title: remaining > 0 ? `Choose ${remaining} more in card value` : "Confirm the paid action",
      text: remaining > 0
        ? "Select highlighted cards from your hand until the payment total reaches the cost. Payment cards go to your discard pile."
        : "The cost is paid. Review the action, then choose Confirm. You can cancel before confirming if you selected the wrong cards."
    };
  }
  if (selection.attackMode) return {
    key: `attack-${viewModel.turn}`,
    step: "Step 2 of 6 · Attack",
    title: "Choose where the attack goes",
    text: "Choose an eligible lane or target, then pay with other cards from your hand. The attacking card is not part of its own payment."
  };
  if (selection.blockMode) return {
    key: `block-${viewModel.turn}`,
    step: "Step 4 of 6 · Defend",
    title: "Choose a blocker and pay",
    text: "Choose a legal blocker, select the cards that pay for it, and confirm. You may cancel the selection or decline the block instead."
  };
  if (selection.abilityMode) return {
    key: `ability-${viewModel.turn}`,
    step: "Step 2 of 6 · Ability",
    title: "Complete the ability choices",
    text: "Choose every highlighted target or payment the ability requests. Read the commitment preview before you confirm."
  };
  if (selection.placementMode) return {
    key: `placement-${viewModel.turn}`,
    step: "Step 6 of 6 · Place",
    title: "Choose an open lane",
    text: "Choose the lane where this card should be placed, then confirm. Facedown lane cards can attack or block on later turns."
  };
  if (viewModel.phase === "end") return {
    key: `end-${viewModel.turn}`,
    step: "Step 6 of 6 · Place",
    title: "Place cards into lanes",
    text: "Choose a card and an open lane, or choose Skip Placement when you are finished. After both players finish placement, hands refill and the next turn begins."
  };
  if (viewModel.attacks?.length) {
    return viewModel.localHasPriority
      ? {
          key: `defend-${viewModel.turn}`,
          step: "Step 4 of 6 · Respond",
          title: "Defend or decline",
          text: "Choose a blocker and then its payment cards, or decline the block. Inspect the attack value before deciding; unblocked value becomes damage."
        }
      : {
          key: `response-${viewModel.turn}`,
          step: "Step 4 of 6 · Response",
          title: "Your opponent is responding",
          text: "The attack is waiting for a block or pass. Watch the priority banner; controls return when you receive priority."
        };
  }
  return viewModel.localHasPriority
    ? {
        key: `priority-${viewModel.turn}`,
        step: "Step 1 of 6 · Choose",
        title: "Choose an action while you have priority",
        text: "You may attack, use an available faction ability, inspect cards, or pass. Passing gives your opponent a chance to act; two consecutive passes advance the game."
      }
    : {
        key: `waiting-${viewModel.turn}`,
        step: "Step 5 of 6 · Wait",
        title: "Opponent has priority",
        text: "Your opponent is choosing. You can inspect cards and the match log while you wait. The priority banner will announce when you can act."
      };
}

function normalizeBattlefieldFactionId(viewModel) {
  const localPlayer = viewModel?.perspective?.player;
  const localFaction = localPlayer ? viewModel?.players?.[localPlayer]?.factionId : "";
  const bottomFaction = viewModel?.bottom?.factionId;
  const topFaction = viewModel?.top?.factionId;
  const resolved = String(localFaction || bottomFaction || topFaction || "basic").toLowerCase();
  return [
    "rumin", "sheen", "frumo", "bizi", "mekan", "jali", "gracus", "indela",
    "zynarth", "astral-vanguard"
  ].includes(resolved) ? resolved : "basic";
}

export default function ProductionMatchExperience({
  adapter,
  options = {},
  completion = null,
  seasonResult = null,
  campaignContinuationReady = true,
  onContinueCampaign,
  onContinueJourney,
  onOpenReplay,
  onOpenMatches,
  onOpenEarnedPack,
  onRendererFailure,
  onSceneMetrics
}) {
  useBrandPreview();
  const artworkRegistry = usePresentationRegistry();
  const [update, setUpdate] = useState(null);
  const [authoritativeUpdate, setAuthoritativeUpdate] = useState(null);
  const [playbackState, setPlaybackState] = useState({
    catchingUp: false,
    inputLocked: false,
    queuedFrames: 0
  });
  const [feedEntries, setFeedEntries] = useState([]);
  const [presentationKit, setPresentationKit] = useState(FALLBACK_PRESENTATION_KIT);
  const [adapterError, setAdapterError] = useState("");
  const [referencePanel, setReferencePanel] = useState(null);
  const [abilityLogOnly, setAbilityLogOnly] = useState(false);
  const [referencePlayer, setReferencePlayer] = useState(null);
  const [chosenPreview, setChosenPreview] = useState(null);
  const [previewCard, setPreviewCard] = useState(null);
  const [pinnedInspection, setPinnedInspection] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(options.audioEnabled ?? true);
  const [displaySettings, setDisplaySettings] = useState(initialDisplaySettings);
  const changeDisplay = (key, value) => {
    const next = { ...displaySettings, [key]: value };
    setDisplaySettings(next);
    try { window.localStorage.setItem("gauntlet.matchDisplay", JSON.stringify(next)); } catch {}
  };
  const [graphicsQuality, setGraphicsQuality] = useState(() => initialGraphicsQuality(options.graphicsQuality));
  const [colorTheme, setColorTheme] = useState(initialMatchTheme);
  const [sceneMetrics, setSceneMetrics] = useState(null);
  const [tutorialTip, setTutorialTip] = useState(null);
  const [stepGuideEnabled, setStepGuideEnabled] = useState(() => {
    if (options.tutorialGuidance) return true;
    try { return window.localStorage.getItem(STEP_GUIDE_STORAGE_KEY) === "true"; }
    catch { return false; }
  });
  const adapterRef = useRef(adapter);
  const sceneMetricsSignatureRef = useRef("");
  const inspectionReturnFocusRef = useRef(null);
  const referenceReturnFocusRef = useRef(null);
  const interactionCueTokenRef = useRef(0);
  const previewClearTimerRef = useRef(null);
  const playbackRef = useRef(null);
  const rootRef = useRef(null);
  const handRailRef = useRef({ enabled: false, anchors: new Map(), version: 0 });
  const handRailMatchRef = useRef(null);
  const automaticPassRef = useRef({ submittedKey: null, timeout: null, dispatch: null });
  const tutorialTipsSeenRef = useRef(new Set());
  const phoneHandLayout = usePhoneHandLayout();
  const panelLayout = useMatchPanelLayout();
  const desktopPanels = panelLayout === "desktop";
  const compactMatchPanels = panelLayout === "compact";
  adapterRef.current = adapter;

  const updatePreview = useCallback((card) => {
    window.clearTimeout(previewClearTimerRef.current);
    if (card) setPreviewCard(card);
    else previewClearTimerRef.current = window.setTimeout(() => setPreviewCard(null), 180);
  }, []);
  useEffect(() => () => window.clearTimeout(previewClearTimerRef.current), []);

  useEffect(() => {
    if (options.presentationKit) {
      setPresentationKit(options.presentationKit);
      return undefined;
    }
    if (process.env.NODE_ENV === "test") return undefined;
    let active = true;
    loadPresentationKit(resolveMatchAssetPath(options.presentationKitUrl || CORE_PRESENTATION_KIT_URL))
      .then((kit) => {
        if (active) setPresentationKit(kit);
      });
    return () => {
      active = false;
    };
  }, [options.presentationKit, options.presentationKitUrl]);

  const reducedMotion = options.reducedMotion ?? (
    typeof window !== "undefined"
    && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  );

  useEffect(() => {
    if (!adapter) {
      setAdapterError("No match adapter was provided.");
      return undefined;
    }
    let active = true;
    setUpdate(null);
    setAuthoritativeUpdate(null);
    setPreviewCard(null);
    setPinnedInspection(null);
    setChosenPreview(null);
    setFeedEntries([]);
    const playback = new BattlefieldPlaybackQueue({
      reducedMotion,
      onPresent: (next, frame) => {
        if (!active) return;
        setUpdate(next);
        if (frame.event) {
          setFeedEntries((current) => {
            // Animation beats combine fields for visual choreography. Keep each
            // original receipt intact so different ability sources never mix.
            const receipts = next.events?.length ? next.events : [frame.event];
            const fresh = receipts.filter(entry => !current.some(saved => entry.id && saved.id === entry.id));
            return fresh.length ? [...current, ...fresh].slice(-80) : current;
          });
        }
      },
      onStateChange: (state) => {
        if (active) setPlaybackState(state);
      }
    });
    playbackRef.current = playback;
    const unsubscribe = adapter.subscribe((next) => {
      if (!active) return;
      setAuthoritativeUpdate(next);
      playback.push(next);
      setAdapterError("");
    });
    Promise.resolve(adapter.connect?.()).catch((error) => {
      if (!active) return;
      setAdapterError(error?.message || "The match source could not connect.");
      onRendererFailure?.(error);
    });
    return () => {
      active = false;
      unsubscribe?.();
      if (playbackRef.current === playback) playbackRef.current = null;
      playback.dispose();
    };
  }, [adapter, onRendererFailure, reducedMotion]);

  const battlefieldViewModel = update?.viewModel;
  const viewModel = authoritativeUpdate?.viewModel || battlefieldViewModel;
  const visualViewModel = battlefieldViewModel || viewModel;
  const transportUpdate = authoritativeUpdate || update;
  const tableTiming = useTableTiming("match", !viewModel && !adapterError, Boolean(viewModel));
  const commands = useMemo(
    () => transportUpdate?.commands || {},
    [transportUpdate?.commands]
  );
  const playUiTone = useEventAudio(
    update?.presentation?.cues || viewModel?.presentationCues || [],
    audioEnabled,
    presentationKit
  );
  useEffect(() => {
    if (options.audioEnabled != null) setAudioEnabled(Boolean(options.audioEnabled));
  }, [options.audioEnabled]);
  useEffect(() => {
    if (options.graphicsQuality != null) {
      setGraphicsQuality(normalizeGraphicsQuality(options.graphicsQuality));
    }
  }, [options.graphicsQuality]);
  const updateAudioEnabled = useCallback((enabled) => {
    setAudioEnabled(Boolean(enabled));
    options.onAudioEnabledChange?.(Boolean(enabled));
  }, [options]);
  const updateGraphicsQuality = useCallback((quality) => {
    const normalized = normalizeGraphicsQuality(quality);
    setGraphicsQuality(normalized);
    try {
      window.localStorage.setItem(GRAPHICS_QUALITY_STORAGE_KEY, normalized);
    } catch (_error) {
      // The active match still updates even when browser storage is unavailable.
    }
    options.onGraphicsQualityChange?.(normalized);
  }, [options]);
  const updateColorTheme = useCallback((mode) => {
    setColorTheme(mode);
    try { window.localStorage.setItem(MATCH_THEME_STORAGE_KEY, mode); } catch (_error) {
      // The current match can still switch when storage is unavailable.
    }
  }, []);
  const handleSceneMetrics = useCallback((metrics) => {
    const signature = JSON.stringify({
      matchId: metrics?.matchId,
      revision: metrics?.revision,
      sceneContract: metrics?.sceneContract,
      boardModuleCount: metrics?.boardModuleCount,
      cardActorCount: metrics?.cardActorCount,
      actorsByZone: metrics?.actorsByZone,
      missingFaceArtCount: metrics?.missingFaceArtCount,
      duplicateVisibleIdentityCount: metrics?.duplicateVisibleIdentityCount,
      activeTransitionCount: metrics?.activeTransitionCount,
      activeMotionsByRole: metrics?.activeMotionsByRole,
      queuedTransitionCount: metrics?.queuedTransitionCount,
      activeEffects: metrics?.activeEffects,
      focusRegion: metrics?.boardPresentation?.focus?.region,
      handCombatModuleActive: metrics?.handCombatModuleActive,
      layoutProfile: metrics?.layoutProfile,
      shadowMapSize: metrics?.shadowMapSize,
      shadowMapRefreshRate: metrics?.shadowMapRefreshRate,
      hardwareScalingLevel: metrics?.hardwareScalingLevel,
      frozenBoardMeshCount: metrics?.frozenBoardMeshCount,
      externalHandActorCount: metrics?.externalHandActorCount
    });
    if (signature !== sceneMetricsSignatureRef.current) {
      sceneMetricsSignatureRef.current = signature;
      setSceneMetrics(metrics);
    }
    onSceneMetrics?.(metrics);
  }, [onSceneMetrics]);
  const capturePlaybackControl = useMemo(() => ({
    pause: () => playbackRef.current?.pause?.() || 0,
    resume: () => playbackRef.current?.resume?.() || 0
  }), []);
  const onRejectedAction = options.onRejectedAction;
  const presentationModelLoader = options.presentationModelLoader;
  const previewScope = `${viewModel?.matchId}:${viewModel?.perspective?.player}:${viewModel?.perspective?.spectator}`;
  const commandStatus = transportUpdate?.diagnostics?.commandStatus;
  const commandStatusNeedsCheck = transportUpdate?.source === "live"
    && ["unknown", "interrupted", "acknowledged"].includes(commandStatus?.state);
  const gameplayInputLocked = Boolean(
    transportUpdate?.connected === false
    || transportUpdate?.diagnostics?.pendingCommandId
    || commandStatusNeedsCheck
    || playbackState.inputLocked
    || playbackState.catchingUp
  );
  const legalActions = transportUpdate?.legalActions || [];
  const soleAction = legalActions.length === 1 ? legalActions[0] : null;
  const dispatchPassPriority = commands.passPriority;
  const automaticPassKey = viewModel && dispatchPassPriority && !gameplayInputLocked
    && !viewModel.perspective?.spectator && viewModel.phase !== "gameOver"
    && !viewModel.interactions?.passDisabled && soleAction?.available !== false
    && !soleAction?.resolvesCombat && ["passPriority", "declineBlock", "skipPlacement"].includes(soleAction?.type)
    ? `${viewModel.matchId}:${viewModel.revision}:${viewModel.perspective?.player}:${soleAction.type}`
    : null;
  const passPriority = useCallback(() => {
    if (automaticPassKey) {
      const pending = automaticPassRef.current;
      window.clearTimeout(pending.timeout);
      pending.timeout = null;
      pending.submittedKey = automaticPassKey;
    }
    return dispatchPassPriority?.();
  }, [automaticPassKey, dispatchPassPriority]);
  useLayoutEffect(() => {
    automaticPassRef.current.dispatch = passPriority;
  }, [passPriority]);
  useLayoutEffect(() => {
    const pending = automaticPassRef.current;
    if (!automaticPassKey || pending.submittedKey === automaticPassKey) return undefined;
    // Equivalent snapshots can replace the command without restarting this timer.
    const timeout = window.setTimeout(() => pending.dispatch(), 450);
    pending.timeout = timeout;
    return () => {
      window.clearTimeout(timeout);
      pending.timeout = null;
    };
  }, [automaticPassKey]);

  const interactionCommands = useMemo(() => {
    const withTone = (tone, callback) => (...args) => {
      interactionCueTokenRef.current += 1;
      playUiTone(createInteractionCue(tone, {
        matchId: viewModel?.matchId,
        revision: viewModel?.revision,
        token: interactionCueTokenRef.current
      }));
      return callback?.(...args);
    };
    const confirmCurrentAction = (...args) => {
      if (viewModel?.selection?.attackMode && viewModel?.interactions?.confirmDisabled) {
        onRejectedAction?.(
          viewModel.interactions.confirmReason || "That attack cannot be performed right now."
        );
      }
      return commands.confirmCurrentAction?.(...args);
    };
    return {
      ...commands,
      activateHandCard: withTone("ui.select", commands.activateHandCard),
      activateLane: withTone("ui.select", commands.activateLane),
      activateAbility: withTone("ui.select", commands.activateAbility),
      passPriority: dispatchPassPriority ? passPriority : undefined,
      confirmCurrentAction: withTone("ui.confirm", confirmCurrentAction),
      cancelCurrentAction: withTone("ui.cancel", commands.cancelCurrentAction),
      inspectCard: withTone("ui.select", (card) => {
        inspectionReturnFocusRef.current = referenceReturnFocusRef.current?.isConnected
          ? referenceReturnFocusRef.current : document.activeElement;
        setReferencePanel(current => current === "hand" ? null : current);
        setPinnedInspection(null);
        if (card) setChosenPreview({ scope: previewScope, card, revision: viewModel?.revision });
        return commands.inspectCard?.(card);
      }),
      closeInspection: withTone("ui.cancel", () => { setPinnedInspection(null); return commands.closeInspection?.(); }),
      loadPresentationModule: presentationModelLoader,
      presentationCue: playUiTone,
      selectPreview: card => setChosenPreview(card ? { scope: previewScope, card, revision: viewModel?.revision } : null),
      previewCard: updatePreview,
      openDiscard: (pile) => {
        referenceReturnFocusRef.current = document.activeElement;
        setReferencePlayer(typeof pile === "number" ? pile : pile
          ? String(pile).toLowerCase().includes("opponent") ? viewModel?.top?.id : viewModel?.bottom?.id
          : null);
        setReferencePanel("discard");
      },
      newMatch: withTone("ui.confirm", commands.newMatch),
      concede: withTone("ui.confirm", commands.concede)
    };
  }, [previewScope, commands, dispatchPassPriority, passPriority, onRejectedAction, playUiTone, presentationModelLoader, updatePreview, viewModel?.interactions?.confirmDisabled, viewModel?.interactions?.confirmReason, viewModel?.matchId, viewModel?.revision, viewModel?.selection?.attackMode, viewModel?.top?.id, viewModel?.bottom?.id]);
  const gameplayCommands = useMemo(() => {
    if (!gameplayInputLocked) return interactionCommands;
    return {
      ...interactionCommands,
      activateHandCard: undefined,
      activateLane: undefined,
      activateAttackTarget: undefined,
      activateAbility: undefined,
      passPriority: undefined,
      confirmCurrentAction: undefined,
      cancelCurrentAction: undefined
    };
  }, [gameplayInputLocked, interactionCommands]);

  useEffect(() => {
    if (!stepGuideEnabled || !viewModel) {
      setTutorialTip(null);
      return;
    }
    const tip = tutorialCoachTip(viewModel);
    if (!tip || tutorialTipsSeenRef.current.has(tip.key)) return;
    tutorialTipsSeenRef.current.add(tip.key);
    setTutorialTip(tip);
  }, [stepGuideEnabled, viewModel]);

  const guideAvailable = update?.source !== "replay" && !viewModel?.perspective?.spectator;
  const enableStepGuide = () => {
    tutorialTipsSeenRef.current.clear();
    setStepGuideEnabled(true);
    try { window.localStorage.setItem(STEP_GUIDE_STORAGE_KEY, "true"); } catch {}
    setTutorialTip(tutorialCoachTip(viewModel));
  };
  const disableStepGuide = () => {
    setStepGuideEnabled(false);
    setTutorialTip(null);
    try { window.localStorage.setItem(STEP_GUIDE_STORAGE_KEY, "false"); } catch {}
  };
  const showCurrentGuideStep = () => setTutorialTip(tutorialCoachTip(viewModel));

  const battlefieldFactionId = normalizeBattlefieldFactionId(viewModel);
  const presentedViewModel = useMemo(() => {
    if (!viewModel || !gameplayInputLocked) return viewModel;
    const disconnected = transportUpdate?.connected === false;
    return {
      ...viewModel,
      hand: (viewModel.hand || []).map((card) => ({
        ...card,
        interactionEnabled: false,
        unavailable: true
      })),
      instruction: disconnected
        ? "Connection interrupted. The current table is preserved while reconnecting."
        : commandStatusNeedsCheck
          ? "Check whether your last move went through."
          : "Resolving the current table action…",
      abilityPreview: null,
      interactions: {
        ...viewModel.interactions,
        handInteractionEnabled: false,
        legalLanes: [],
        legalLaneTargets: [],
        abilities: [],
        confirmDisabled: true,
        confirmReason: disconnected
          ? "Reconnect before submitting an action."
          : "The battlefield is finishing the current action.",
        passDisabled: true
      }
    };
  }, [commandStatusNeedsCheck, gameplayInputLocked, transportUpdate?.connected, viewModel]);
  const canvasViewModel = useMemo(() => (
    battlefieldViewModel
      ? {
          ...battlefieldViewModel,
          handDisplay: displaySettings.hand,
          reducedMotion,
          presentationKit,
          presentationCues: update?.presentation?.cues || battlefieldViewModel.presentationCues || [],
          presentationSource: update?.source || "unknown",
          presentationTransitionMode: update?.replay?.transitionMode
            || update?.presentation?.transitionMode
            || "animate",
          replayTraversalGeneration: update?.replay?.traversalGeneration || 0,
          presentationPlaybackRate: update?.replay?.speed || 1
        }
      : battlefieldViewModel
    // Scene art helpers read these external stores; a change must refresh the
    // view-model reference without recreating the adapter or moving replay time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [displaySettings.hand, artworkRegistry, battlefieldViewModel, presentationKit, reducedMotion, update?.presentation?.cues, update?.presentation?.transitionMode, update?.replay?.speed, update?.replay?.transitionMode, update?.replay?.traversalGeneration, update?.source]);
  const eventFeedback = activeEventFeedback(canvasViewModel);

  const phoneHandActive = Boolean((displaySettings.hand === "menu" || (displaySettings.hand === "auto" && phoneHandLayout)) && viewModel
    && !viewModel.perspective?.spectator && !transportUpdate?.privacy?.required
    && update?.source !== "replay");
  const referenceDockActive = (referencePanel === "discard" || referencePanel === "factions")
    && !transportUpdate?.privacy?.required;
  const openReference = useCallback((kind) => {
    referenceReturnFocusRef.current = document.activeElement;
    setReferencePlayer(null);
    setReferencePanel(kind);
  }, []);
  const closeReference = useCallback(() => {
    setReferencePanel(null);
    const target = referenceReturnFocusRef.current;
    if (target?.isConnected) window.requestAnimationFrame(() => target.focus());
    referenceReturnFocusRef.current = null;
  }, []);
  if (viewModel?.matchId !== handRailMatchRef.current) {
    handRailMatchRef.current = viewModel?.matchId;
    handRailRef.current.anchors.clear();
  }
  handRailRef.current.enabled = phoneHandActive;
  handRailRef.current.layoutProfile = phoneHandActive && phoneHandLayout
    ? (window.innerHeight >= window.innerWidth ? "portrait" : "short-landscape") : null;
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const measure = () => {
      const bounds = root.querySelector(".production-match-surface").getBoundingClientRect();
      handRailRef.current.layoutProfile = phoneHandLayout ? (bounds.height >= bounds.width ? "portrait" : "short-landscape") : null;
      const panel = root.querySelector(".phone-hand-panel");
      const sideHand = phoneHandActive && window.innerWidth > window.innerHeight && window.innerHeight <= 520;
      const controls = [".production-player-plate-bottom", ".production-context-panel"]
        .map((selector) => root.querySelector(selector)?.getBoundingClientRect());
      if (sideHand && panel) controls.push(panel.getBoundingClientRect());
      const hudHeight = Math.max(0, ...controls.filter(Boolean).map((rect) => bounds.bottom - rect.top)) + 4;
      if (phoneHandActive && hudHeight > 4) root.style.setProperty("--phone-hud-reserve", Math.ceil(hudHeight) + "px");
      // In short landscape the player plates occupy the left column; only
      // the hand rail below the board needs to reserve vertical table space.
      if (sideHand && panel) root.style.setProperty("--battlefield-bottom-reserve",
        Math.ceil(bounds.bottom - panel.getBoundingClientRect().top + 4) + "px");
      else if (phoneHandActive) root.style.removeProperty("--battlefield-bottom-reserve");
      if (!phoneHandActive && hudHeight > 4 && update?.source !== "replay")
        root.style.setProperty("--battlefield-bottom-reserve",
          (desktopPanels || (bounds.width >= 1366 && bounds.height > 520) ? 8 : Math.ceil(hudHeight)) + "px");
      if (panel) root.style.setProperty("--phone-hand-reserve", (sideHand ? 0 : Math.ceil(panel.getBoundingClientRect().height + 4)) + "px");
      if (update?.source !== "replay") {
        const top = [...(sideHand ? [] : [".production-player-plate-top"]), ".production-match-utilities > summary", ".production-turn-marker",
          ...(desktopPanels ? [".production-player-plate-bottom"] : [])]
          .map((selector) => root.querySelector(selector)?.getBoundingClientRect()).filter(Boolean);
        root.style.setProperty("--battlefield-top-reserve",
          Math.ceil(Math.max(0, ...top.map((rect) => rect.bottom - bounds.top)) + 4) + "px");
        // The log follows the turn bar, independently of the taller opponent plate.
        // Layout offsets exclude the banner's entrance animation.
        const marker = root.querySelector(".production-turn-marker");
        const menu = root.querySelector(".production-match-utilities");
        const logTop = marker?.offsetHeight
          ? Math.max(marker.offsetTop + marker.offsetHeight,
            (menu?.offsetTop || 0) + (menu?.querySelector("summary")?.offsetHeight || 0))
          : Math.max(0, ...top.map(rect => rect.bottom - bounds.top));
        root.style.setProperty("--match-log-top", Math.ceil(logTop + 4) + "px");
      }
    };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    [root, ...root.querySelectorAll(".production-match-surface, .phone-hand-panel, .production-player-plate-bottom, .production-context-panel, .production-turn-marker, .production-player-plate-top")]
      .forEach((element) => observer?.observe(element));
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      root.style.removeProperty("--phone-hud-reserve");
      root.style.removeProperty("--phone-hand-reserve");
      root.style.removeProperty("--battlefield-bottom-reserve");
      root.style.removeProperty("--battlefield-top-reserve");
      root.style.removeProperty("--match-log-top");
    };
  }, [desktopPanels, phoneHandLayout, phoneHandActive, referenceDockActive, update?.source]);

  const readableCards = useMemo(() => readableMatchCards(viewModel), [viewModel]);
  const inspectionScope = `${viewModel?.matchId}:${viewModel?.perspective?.player}:${viewModel?.perspective?.spectator}`;
  const pinnedCard = pinnedInspection?.scope === inspectionScope && !transportUpdate?.privacy?.required
    ? readableCards.find(card => card.id === pinnedInspection.id) : null;
  const activeInspection = transportUpdate?.privacy?.required ? null : transportUpdate?.inspection || pinnedCard;
  useEffect(() => {
    if (pinnedInspection && !pinnedCard) setPinnedInspection(null);
  }, [pinnedInspection, pinnedCard]);

  useEffect(() => {
    if (activeInspection) {
      if (!inspectionReturnFocusRef.current && document.activeElement instanceof HTMLElement) {
        inspectionReturnFocusRef.current = document.activeElement;
      }
      return;
    }
    const returnTarget = inspectionReturnFocusRef.current;
    inspectionReturnFocusRef.current = null;
    if (returnTarget?.isConnected) {
      window.requestAnimationFrame(() => returnTarget.focus());
    }
  }, [activeInspection]);

  useEffect(() => {
    function onKeyDown(event) {
      if (!presentedViewModel || event.defaultPrevented || transportUpdate?.privacy?.required || event.repeat) return;
      const element = event.target;
      const key = event.key.toLowerCase();
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (element?.closest?.("input, select, textarea, [contenteditable]:not([contenteditable='false'])")) return;
      if (key === "escape" && activeInspection) {
        event.preventDefault();
        interactionCommands.closeInspection?.();
        return;
      }
      if (key === "escape" && referencePanel) {
        event.preventDefault();
        closeReference();
        return;
      }
      if (referencePanel || (activeInspection && !desktopPanels)
        || element?.closest?.("[role='dialog'], dialog, .production-match-utilities[open]")) return;
      const activeZone = element?.dataset?.matchZone;
      if (activeZone && ["arrowright", "arrowdown", "arrowleft", "arrowup", "home", "end"].includes(key)) {
        const zoneTargets = Array.from(document.querySelectorAll(
          `[data-match-zone="${activeZone}"]:not(:disabled)`
        )).filter((target) => !target.hidden && target.getAttribute("aria-hidden") !== "true");
        if (zoneTargets.length > 0) {
          const currentIndex = Math.max(0, zoneTargets.indexOf(element));
          const forward = key === "arrowright" || key === "arrowdown";
          const nextIndex = key === "home"
            ? 0
            : key === "end"
              ? zoneTargets.length - 1
              : (currentIndex + (forward ? 1 : -1) + zoneTargets.length) % zoneTargets.length;
          event.preventDefault();
          zoneTargets[nextIndex].focus();
        }
        return;
      }
      if (!activeZone && element?.closest?.("button, a, summary, [role='button']")) return;
      const focusZone = (zone) => {
        const target = document.querySelector(`[data-match-zone="${zone}"]:not(:disabled)`);
        target?.focus();
      };
      if (key === "h" || key === "l" || key === "f" || key === "a") {
        event.preventDefault();
        if (key === "f" && presentedViewModel.mode === "factions") {
          openReference("factions");
          return;
        }
        focusZone({ h: "hand", l: "lanes", f: "abilities", a: "actions" }[key]);
        return;
      }
      if (/^[1-8]$/.test(key)) {
        const index = Number(key) - 1;
        if (presentedViewModel.hand[index] && !presentedViewModel.hand[index].unavailable) {
          event.preventDefault();
          gameplayCommands.activateHandCard?.(index);
        }
        return;
      }
      if (key === "i") {
        const index = Number(document.activeElement?.dataset?.cardIndex);
        if (Number.isInteger(index) && presentedViewModel.hand[index]) {
          event.preventDefault();
          interactionCommands.inspectCard?.(presentedViewModel.hand[index].raw);
        }
        return;
      }
      if (key === "d") {
        event.preventDefault();
        interactionCommands.openDiscard();
        return;
      }
      if (key === "escape" && !gameplayInputLocked) {
        event.preventDefault();
        gameplayCommands.cancelCurrentAction?.();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeInspection, desktopPanels, closeReference, openReference, gameplayCommands, gameplayInputLocked, interactionCommands, presentedViewModel, referencePanel, transportUpdate?.privacy?.required]);

  const shellClass = useMemo(() => [
    "production-match-experience",
    desktopPanels && update?.source !== "replay" ? "has-desktop-panels" : "",
    panelLayout === "standard" && update?.source !== "replay" ? "has-windowed-panels" : "",
    phoneHandActive ? "has-phone-hand" : "",
    referenceDockActive ? "has-reference-dock" : "",
    reducedMotion ? "reduced-motion" : "",
    update?.source ? `source-${update.source}` : "",
    transportUpdate?.connected === false ? "is-disconnected" : "",
    playbackState.catchingUp ? "is-resolving" : ""
  ].filter(Boolean).join(" "), [desktopPanels, panelLayout, referenceDockActive, phoneHandActive, playbackState.catchingUp, reducedMotion, transportUpdate?.connected, update?.source]);
  const resultPresentationReady = Boolean(
    update?.source !== "replay"
    && viewModel?.phase === "gameOver"
    && battlefieldViewModel?.phase === "gameOver"
    && (!playbackState.catchingUp || battlefieldViewModel?.presentationPlayback?.finalReconcile)
  );
  const selectedPreview = selectedCardPreview(presentedViewModel);
  const hoverIdentity = previewCard?.id ? readableCards.find(card => card.id === previewCard.id) : null;
  const currentHover = previewCard?.id
    ? hoverIdentity && { ...previewCard, ...hoverIdentity,
      ...(selectedPreview?.id === hoverIdentity.id ? selectedPreview : {}) }
    : previewCard;
  const chosenCard = chosenPreview?.scope === previewScope
    ? readableCards.find(card => chosenPreview.card.id && card.id === chosenPreview.card.id)
      || (chosenPreview.revision === viewModel?.revision ? chosenPreview.card : null)
    : null;
  const activeCardPreview = transportUpdate?.privacy?.required ? null : currentHover || chosenCard || (
    transportUpdate?.source !== "replay" && !viewModel?.perspective?.spectator
      ? selectedPreview
      : null
  );

  if (adapterError) {
    return (
      <main className="production-match-experience-error" role="alert">
        <strong>Match screen unavailable</strong>
        <span>{adapterError}</span>
      </main>
    );
  }

  if (!viewModel) {
    return (
      <main className="production-match-loading" aria-busy="true">
        <progress className="sf-load-bar" aria-label="Preparing the table" />
        <span className="production-loading-crest" aria-hidden="true">◇</span>
        <strong>{brandText("Preparing the SuitFire table…", "Preparing the Gauntlet table…")}</strong>
        <span>Waiting for the first match state</span>
        <Elapsed attempt={tableTiming} />
      </main>
    );
  }

  return (
    <main
      ref={rootRef}
      className={shellClass}
      data-testid="production-babylon-match"
      data-match-id={viewModel.matchId}
      data-revision={viewModel.revision}
      data-rules-version={viewModel.rulesVersion}
      data-ruleset={update?.descriptor?.ruleset}
      data-deck-format={update?.descriptor?.deckFormat}
      data-opponent-kind={update?.descriptor?.opponentKind}
      data-battlefield-faction={battlefieldFactionId}
      data-presentation-kit={presentationKit.kitId}
      data-presentation-status={presentationKit.status}
      data-scene-contract={sceneMetrics?.sceneContract || "initializing"}
      data-board-module-count={sceneMetrics?.boardModuleCount ?? ""}
      data-card-actor-count={sceneMetrics?.cardActorCount ?? ""}
      data-actors-by-zone={JSON.stringify(sceneMetrics?.actorsByZone || {})}
      data-known-actor-count={sceneMetrics?.knownActorCount ?? ""}
      data-anonymous-actor-count={sceneMetrics?.anonymousActorCount ?? ""}
      data-face-art-actor-count={sceneMetrics?.faceArtActorCount ?? ""}
      data-basic-face-art-actor-count={sceneMetrics?.basicFaceArtActorCount ?? ""}
      data-departing-actor-count={sceneMetrics?.departingActorCount ?? ""}
      data-duplicate-visible-identity-count={sceneMetrics?.duplicateVisibleIdentityCount ?? ""}
      data-missing-face-art-count={sceneMetrics?.missingFaceArtCount ?? ""}
      data-structural-composite-raster-count={sceneMetrics?.structuralCompositeRasterCount ?? ""}
      data-active-transition-count={sceneMetrics?.activeTransitionCount ?? ""}
      data-active-motions-by-role={JSON.stringify(sceneMetrics?.activeMotionsByRole || {})}
      data-active-motion-paths={JSON.stringify(sceneMetrics?.activeMotionPaths || [])}
      data-queued-transition-count={sceneMetrics?.queuedTransitionCount ?? ""}
      data-active-effects={sceneMetrics?.activeEffects ?? ""}
      data-active-event-id={canvasViewModel?.presentationPlayback?.activeEventId || ""}
      data-active-event-type={canvasViewModel?.presentationPlayback?.activeEventType || ""}
      data-playback-catching-up={playbackState.catchingUp ? "true" : "false"}
      data-gameplay-input-locked={gameplayInputLocked ? "true" : "false"}
      data-playback-queued-frames={playbackState.queuedFrames}
      data-cadence-tier={canvasViewModel?.presentationCues?.[0]?.cadence?.tier || "rest"}
      data-focus-region={sceneMetrics?.boardPresentation?.focus?.region || "board"}
      data-hand-combat-module-active={sceneMetrics?.handCombatModuleActive ? "true" : "false"}
      data-layout-profile={sceneMetrics?.layoutProfile || "initializing"}
      data-hand-presentation={phoneHandActive ? "rail" : "canvas"}
      data-external-hand-actor-count={sceneMetrics?.externalHandActorCount ?? ""}
      data-render-fps={sceneMetrics?.fps ?? ""}
      data-draw-calls={sceneMetrics?.drawCalls ?? ""}
      data-scene-mesh-count={sceneMetrics?.meshes ?? ""}
      data-shadow-map-size={sceneMetrics?.shadowMapSize ?? ""}
      data-shadow-map-refresh-rate={sceneMetrics?.shadowMapRefreshRate ?? ""}
      data-hardware-scaling-level={sceneMetrics?.hardwareScalingLevel ?? ""}
      data-card-preview={displaySettings.preview}
      data-table-tone={displaySettings.tone}
      data-card-type-size={displaySettings.typeSize}
      data-table-edges={displaySettings.lighting}
      data-graphics-quality={graphicsQuality}
      data-match-theme={colorTheme}
      data-frozen-board-mesh-count={sceneMetrics?.frozenBoardMeshCount ?? ""}
    >
      {transportUpdate?.connected === false && (
        <aside className="production-connection-banner" role="status" aria-live="assertive">
          <strong>Connection interrupted</strong>
          <span>The table is preserved while Gauntlet reconnects. Actions are paused.</span>
        </aside>
      )}
      {update?.source !== "replay" && !transportUpdate?.privacy?.required && <MatchFeed key={viewModel.matchId}
        entries={feedEntries} viewModel={viewModel} transport={transportUpdate} playback={playbackState} resultReady={resultPresentationReady}
        onOpenBattlefield={phoneHandLayout ? () => openReference("battlefield") : undefined} />}
      <div
        className="production-match-surface"
        aria-hidden={transportUpdate?.privacy?.required ? true : undefined}
        inert={transportUpdate?.privacy?.required ? true : undefined}
      >
        <BattlefieldAtmosphere factionId={battlefieldFactionId} />
        <ProfessionalEventFeedback feedback={eventFeedback} />
        <div className="production-battlefield-safe-frame" data-testid="battlefield-safe-frame">
          <RecoverableMatchCanvas
            forceAccessible={options.forceAccessible}
            key={viewModel.matchId}
            viewModel={canvasViewModel}
            commands={gameplayCommands}
            interactionLocked={gameplayInputLocked}
            resolution={displaySettings.resolution}
            graphicsQuality={graphicsQuality}
            battlefieldTheme={battlefieldFactionId}
            colorTheme={colorTheme}
            cardBackAsset={transportUpdate?.snapshot?.presentationAssets?.[options.cardBackAsset || "/assets/gauntlet/match/gauntlet-card-back-official.jpg"] || options.cardBackAsset}
            handRailPresentation={phoneHandActive ? handRailRef : null}
            interactionStatus={transportUpdate?.connected === false
              ? "Connection interrupted. The current table is preserved while reconnecting."
              : gameplayInputLocked
                ? "Current action is resolving."
                : ""}
            capturePlaybackControl={capturePlaybackControl}
            onSceneMetrics={handleSceneMetrics}
          />
          {!(phoneHandActive && phoneHandLayout) && visualViewModel.mode === "factions" && (
            <FactionBoardCards key={`${viewModel.matchId}:${visualViewModel.bottom?.id}`}
              faction={update?.snapshot?.players?.[visualViewModel.bottom?.id]?.faction}
              viewModel={presentedViewModel} commands={gameplayCommands}
              layoutProfile={sceneMetrics?.layoutProfile} locked={gameplayInputLocked}
              onFactionCardClick={(role, card) => {
                gameplayCommands.selectPreview?.({ ...card, label: card.name, artPath: card.image, rulesText: card.text, stateLabel: role });
                options.onFactionCardClick?.(role);
              }} />
          )}
        </div>

        <div className="production-table-vignette" aria-hidden="true" />
        {tutorialTip && (
          <aside className="production-tutorial-coach" role="dialog" aria-label="Tutorial guidance">
            <span>{tutorialTip.step || "Step-by-step guide"}</span>
            <strong>{tutorialTip.title}</strong>
            <p>{tutorialTip.text}</p>
            <div className="production-tutorial-coach-actions">
              <button type="button" className="is-secondary" onClick={disableStepGuide}>Turn guide off</button>
              <button type="button" onClick={() => setTutorialTip(null)}>Got it</button>
            </div>
          </aside>
        )}
        {phoneHandActive && (
          <PhoneHandRail viewModel={gameplayInputLocked ? canvasViewModel : presentedViewModel}
            commands={gameplayCommands} presentationRef={handRailRef} interactionLocked={gameplayInputLocked} />
        )}
        <PlayerPlate
          player={visualViewModel.top}
          priority={visualViewModel.priority}
          position="top"
          showCharge={phoneHandLayout}
          serverUrl={options.serverUrl}
          activeLabel={presentedViewModel.phase === "end" ? "Placing" : "Priority"}
          onOpenDiscard={() => interactionCommands.openDiscard(visualViewModel.top.id)}
        />
        <PlayerPlate
          player={visualViewModel.bottom}
          priority={visualViewModel.priority}
          position="bottom"
          showCharge={phoneHandLayout}
          serverUrl={options.serverUrl}
          activeLabel={presentedViewModel.phase === "end" ? "Placing" : "Priority"}
          statusOverride={transportUpdate?.connected === false ? "Reconnecting" : ""}
          onOpenDiscard={() => interactionCommands.openDiscard(visualViewModel.bottom.id)}
          onOpenAbilities={viewModel.mode === "factions" && !viewModel.perspective?.spectator
            ? () => referencePanel === "factions" ? closeReference() : openReference("factions") : undefined}
          abilitiesOpen={referencePanel === "factions"}
        />
        <ContextActions
          viewModel={presentedViewModel}
          commands={gameplayCommands}
          connected={!gameplayInputLocked}
          resolving={playbackState.catchingUp}
          pending={Boolean(transportUpdate?.diagnostics?.pendingCommandId)}
          commandStatus={commandStatus}
          commandStatusNeedsCheck={commandStatusNeedsCheck}
          checkMatchStatus={commandStatusNeedsCheck && transportUpdate.connected ? commands.checkMatchStatus : undefined}
          checkingMatchStatus={Boolean(transportUpdate?.diagnostics?.resyncing)}
        />
        {update?.controls && (
          <MatchUtilities
            viewModel={presentedViewModel}
            controls={update?.controls}
            commands={interactionCommands}
            connected={!gameplayInputLocked}
            descriptor={update?.descriptor}
            audioEnabled={audioEnabled}
            onAudioEnabledChange={updateAudioEnabled}
            graphicsQuality={graphicsQuality}
            displaySettings={displaySettings}
            onDisplayChange={changeDisplay}
            graphicsScalingLevel={sceneMetrics?.hardwareScalingLevel}
            onGraphicsQualityChange={updateGraphicsQuality}
            colorTheme={colorTheme}
            onColorThemeChange={updateColorTheme}
            onOpenReference={openReference}
          />
        )}

        <ArenaPhaseBanner
          viewModel={visualViewModel}
          activeEventType={canvasViewModel?.presentationPlayback?.activeEventType || ""}
        />
        <MatchModeMarker descriptor={update?.descriptor} />
        {guideAvailable && (
          <button
            type="button"
            className={`production-step-guide-toggle${stepGuideEnabled ? " is-enabled" : ""}`}
            aria-pressed={stepGuideEnabled}
            onClick={stepGuideEnabled ? showCurrentGuideStep : enableStepGuide}
          >
            {stepGuideEnabled ? "Show current guide step" : "Turn on step-by-step guide"}
          </button>
        )}
        <BroadcastMarker broadcast={update?.broadcast} viewModel={visualViewModel} />
        <CampaignEncounter campaign={update?.snapshot?.campaign} audioEnabled={audioEnabled} compact={compactMatchPanels} />

        <div className={`production-card-and-log${activeCardPreview ? " has-preview" : ""}${activeInspection ? " is-inspecting" : ""}`} inert={desktopPanels && activeInspection ? true : undefined} aria-hidden={desktopPanels && activeInspection ? true : undefined}>
          {desktopPanels && !viewModel.perspective?.spectator && update?.source !== "replay" && (
            <button type="button" className="production-inspect-hand-button" onClick={() => openReference("hand")}>
              <GameIcon name="inspect" size={18} /> Inspect hand · {viewModel.hand?.length || 0}
            </button>
          )}
          {update?.source !== "replay" && !referencePanel && (
            <MatchLedger
              entries={feedEntries}
              snapshot={transportUpdate?.snapshot || update?.snapshot}
              onOpen={() => { setAbilityLogOnly(false); setReferencePanel("log"); }}
              onOpenAbilities={() => { setAbilityLogOnly(true); setReferencePanel("log"); }}
            />
          )}
          {(!activeInspection || !desktopPanels) && <CardPreview preview={activeCardPreview} viewModel={presentedViewModel} snapshot={transportUpdate?.snapshot} onInspect={interactionCommands.inspectCard} onPreview={updatePreview} />}
          {desktopPanels && !activeCardPreview && (
            <p className="production-inspection-empty">Hover or focus a card to preview it.</p>
          )}
        </div>
        {update?.source !== "replay" && <CombatRecap events={feedEntries} />}
        <CardInspection inspection={activeInspection} commands={interactionCommands} viewModel={viewModel} snapshot={transportUpdate?.snapshot}
          docked={desktopPanels && update?.source !== "replay"} pinned={Boolean(pinnedCard)}
          onPin={readableCards.some(card => card.id === activeInspection?.id)
            ? () => setPinnedInspection(pinnedCard ? null : { scope: inspectionScope, id: activeInspection.id }) : undefined} />
        {resultPresentationReady && (
          <MatchResult
            viewModel={viewModel}
            controls={update?.controls || {}}
            commands={interactionCommands}
            campaign={update?.snapshot?.campaign}
            audioEnabled={audioEnabled}
            completion={completion}
            seasonResult={seasonResult}
            completionPending={Boolean(transportUpdate?.snapshot?.completionPending)}
            campaignContinuationReady={campaignContinuationReady}
            onContinueCampaign={onContinueCampaign}
            onContinueJourney={onContinueJourney}
            onOpenReplay={onOpenReplay}
            onOpenMatches={onOpenMatches}
            onOpenEarnedPack={onOpenEarnedPack}
          />
        )}

      </div>
      {!transportUpdate?.privacy?.required && (
        <MatchReferencePanel
          kind={referencePanel}
          obscured={Boolean(activeInspection)}
          snapshot={update?.snapshot}
          viewModel={presentedViewModel}
          commands={gameplayCommands}
          connected={!gameplayInputLocked}
          playerId={referencePlayer}
          onSelectPlayer={setReferencePlayer}
          recentEvents={feedEntries}
          abilitiesOnly={abilityLogOnly}
          onAbilityFilter={setAbilityLogOnly}
          onFactionCardClick={options.onFactionCardClick}
          onClose={closeReference}
        />
      )}
      <PrivacyCurtain privacy={transportUpdate?.privacy} />
    </main>
  );
}

