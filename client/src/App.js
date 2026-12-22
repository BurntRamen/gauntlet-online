import soundtrack from "@gauntlet/duel-rules/soundtrack.json";
import { TransferProgress, trackedGet } from "./TransferProgress";
import { loadPresentationRegistry, presentationArt, usePresentationArt } from "./brand/presentationArt";
import PreviewPackArt from "./brand/PreviewPackArt";
import { brandText, useBrandPreview, useAccountBrand } from './brand/brandPreview';
import SuitFireBrand from './brand/SuitFireBrand';
import { mechanicFamily } from "@gauntlet/duel-rules/factionFamilyContract";
import { encounterPresentation } from "@gauntlet/duel-rules/encounterContract";
import { resolveCampaignFactionCards } from "@gauntlet/duel-rules/campaignDeckPlan";
import "./AppLayouts.css";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import "./App.css";
import "./BoardBackgrounds.css";
import "./FocusedMatchScreen.css";
import browserStorage from "./navigation/browserStorage";
import usePlayerNavigation from "./navigation/usePlayerNavigation";
import { usesPlayModeMusic } from "./navigation/playModeMusic";
import SetupFrame from "./navigation/SetupFrame";
import { getModePresentation } from "./navigation/modePresentation";
import { featuredFactionEntries, orderFactionEntries } from "./navigation/factionDiscovery";
import { MENU_LAYOUT_CUSTOMIZATION_ENABLED } from "./navigation/menuFeatures";
import useDraftRequest from "./useDraftRequest";
import { Elapsed, useTableTiming } from "./TableTiming";
import DraftProgress from "./DraftProgress";
import useAdminAccess from "./useAdminAccess";
import DeckLibraryPanel from "./DeckLibraryPanel";
import DeckWorkshop from "./DeckWorkshop";
import DeckShowcase from "./DeckShowcase";
import PackOpening, { PackPacingPicker, readPackPacing } from "./PackOpening";
import "./CollectionWorkshop.css";
import SpecialCardFace, { getCardIllustration } from "./SpecialCardFace";
import CollectorCardPresentation from "./CollectorCardPresentation";
import { nextFactionQuote, playFactionVoice } from "./factionVoicePlayback";
import CampaignChapterBriefing from "./CampaignChapterBriefing";
import { DeckVisual, FactionArtwork, FACTION_VISUALS, getFactionArtwork, getCampaignCover, getFactionAsset, resolveVisualAsset } from "./GauntletVisuals";
import FactionLoadoutPicker from "./FactionLoadoutPicker";
import { AchievementHonorCard, CampaignArchiveCard } from "./IdentityArchiveVisuals";
import { findCollectorVariant, getCurrentDeckVersion, getDeckFeaturedArt, getNextCampaignChapter } from "./contentArt";
import CollectorClaimScreen from "./CollectorClaimScreen";
import { ActiveSeasonMatches, SeasonStandings } from "./SeasonZero";
import { getPlayingCardArtPath, getCardForPresentation, normalizeCardDisplayText } from "./cardArt";
import { createLiveMatchSession } from "./match/LiveMatchSession";
import MatchRendererBoundary from "./match/MatchRendererBoundary";
import { projectPostMatchResult } from "./match/completionResultProjection";
import {
  createCompletionAccountRefreshCoordinator,
  fetchAuthoritativeAccount
} from "./completionAccountRefresh";
import { PlayerAvatar, ProfilePortraitEditor } from "./ProfileAvatar";
import AnimatedCharacterPortrait from "./AnimatedCharacterPortrait";
import { CardBackArt, getCardBackDefinition, resolveCardBackAsset } from "./CardBackArt";
import {
  DEFAULT_MENU_AUDIO_SETTINGS,
  MENU_MUSIC_CHOICES,
  readMenuAudioSettings,
  readMenuMusicTrack,
  useMenuAudio
} from "./MenuAudio";
import { JOURNEY_ART, TUTORIAL_ART } from "./navigation/menuArtwork";
import { useInitiativeCampaignArt } from "./useInitiativeCampaignArt";
import { setPublishedPortraits } from "./characterPortraits";
import { fetchGameContent } from "./loadGameContent";
import CurrencyWallet from "./CurrencyWallet";
import { canUsePrinting } from "@gauntlet/duel-rules/printings";

const PlayerMenuExperience = lazy(() => import(/* webpackChunkName: "gauntlet-player-entry", webpackPrefetch: true */ "./navigation/PlayerMenuExperience"));
const FactionLoreScreen = lazy(() => import("./FactionLoreScreen"));
const DraftScreen = lazy(() => import("./DraftScreen"));
const LiveBabylonMatchExperience = lazy(() => import("./babylon/LiveBabylonMatchExperience"));
const CollectorSetPackTile = lazy(() => import("./CollectorSetPackTile"));
const LegaciesPanel = lazy(() => import("./LegaciesPanel"));
const ParaEventHub = lazy(() => import("./ParaEventHub"));
const EconomyConsole = lazy(() => import(/* webpackChunkName: "gauntlet-admin-economy-shared" */ "./EconomyConsole"));
const EventHub = lazy(() => import("./EventHub"));
const EconomyShop = lazy(() => import("./EconomyShop"));
const MatchReplayScreen = lazy(() => import("./babylon/MatchReplayScreen"));
const CampaignDialogueBlock = lazy(() => import("./CampaignDialogueBlock"));
const CampaignCinematic = lazy(() => import("./CampaignCinematic"));
let matchesHubModule;
let matchesHubPromise;
let studioModule;
let studioPromise;
let competitiveIdentityModule;
let competitiveIdentityPromise;

function loadMatchesHub() {
  if (matchesHubModule) return Promise.resolve(matchesHubModule);
  if (!matchesHubPromise) matchesHubPromise = import("./MatchesHub").then((module) => {
    matchesHubModule = module;
    return module;
  });
  return matchesHubPromise;
}

function loadStudio() {
  if (studioModule) return Promise.resolve(studioModule);
  if (!studioPromise) studioPromise = import(/* webpackChunkName: "gauntlet-admin" */ "./Studio").then((module) => {
    studioModule = module;
    return module;
  });
  return studioPromise;
}

function loadCompetitiveIdentity() {
  if (competitiveIdentityModule) return Promise.resolve(competitiveIdentityModule);
  if (!competitiveIdentityPromise) competitiveIdentityPromise = import("./CompetitiveIdentity").then((module) => {
    competitiveIdentityModule = module;
    return module;
  });
  return competitiveIdentityPromise;
}

const LazyMatchesHub = lazy(loadMatchesHub);
const RecentMatchShortcut = lazy(() => loadMatchesHub().then((module) => ({ default: module.RecentMatchShortcut })));
const LazyStudio = lazy(loadStudio);
const LazyCompetitiveIdentityPanel = lazy(() => loadCompetitiveIdentity().then((module) => ({ default: module.CompetitiveIdentityPanel })));
const LazyMatchRecordScreen = lazy(() => loadCompetitiveIdentity().then((module) => ({ default: module.MatchRecordScreen })));
const LazyPublicProfileScreen = lazy(() => loadCompetitiveIdentity().then((module) => ({ default: module.PublicProfileScreen })));

function MatchesHub(props) {
  const Component = matchesHubModule?.default;
  return Component ? <Component {...props} /> : <LazyMatchesHub {...props} />;
}

function Studio(props) {
  const Component = studioModule?.default;
  return Component ? <Component {...props} /> : <LazyStudio {...props} />;
}

function CompetitiveIdentityPanel(props) {
  const Component = competitiveIdentityModule?.CompetitiveIdentityPanel;
  return Component ? <Component {...props} /> : <LazyCompetitiveIdentityPanel {...props} />;
}

function MatchRecordScreen(props) {
  const Component = competitiveIdentityModule?.MatchRecordScreen;
  return Component ? <Component {...props} /> : <LazyMatchRecordScreen {...props} />;
}

function PublicProfileScreen(props) {
  const Component = competitiveIdentityModule?.PublicProfileScreen;
  return Component ? <Component {...props} /> : <LazyPublicProfileScreen {...props} />;
}

const HOME_AREA_PRELOADERS = {
  matches: loadMatchesHub,
  profile: loadCompetitiveIdentity,
  studio: loadStudio
};

function preloadHomeArea(areaId) {
  return HOME_AREA_PRELOADERS[areaId]?.().catch(() => {}) || Promise.resolve();
}

function retainEquivalentData(current, next) {
  if (current === next) return current;
  try {
    return JSON.stringify(current) === JSON.stringify(next) ? current : next;
  } catch (_error) {
    return next;
  }
}

function SurfaceLoading({ label }) {
  return <div className="loading" role="status">Loading {label}&hellip;<progress className="sf-load-bar" aria-label={`Loading ${label}`} /></div>;
}

const SOCKET_URL =
  process.env.REACT_APP_SOCKET_URL || "https://gauntlet-online.onrender.com";
const DONATE_URL = process.env.REACT_APP_DONATE_URL || "";
const PUBLIC_GAME_URL =
  process.env.REACT_APP_PUBLIC_GAME_URL ||
  (typeof window !== "undefined" && window.location.origin
    ? window.location.origin
    : "https://gauntlet-online.vercel.app");
const INITIAL_JOIN_ROOM_CODE =
  typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("join")?.trim().toUpperCase() || ""
    : "";
const INITIAL_PASSWORD_RESET_TOKEN =
  typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("resetToken")?.trim() || ""
    : "";
function getPublicViewFromLocation() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const matchId = params.get("match");
  const profileId = params.get("profile");
  if (matchId && params.get("replay") === "1") return { type: "replay", id: matchId };
  if (matchId) return { type: "match", id: matchId };
  if (profileId) return { type: "profile", id: profileId };
  return null;
}

function getCollectorClaimFromLocation() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("claim")?.trim() || "";
}

function shouldUseProductionMatchRenderer() {
  if (typeof window === "undefined") return false;
  const requested = new URLSearchParams(window.location.search).get("renderer");
  if (requested === "react") return false;
  return process.env.REACT_APP_MATCH_RENDERER !== "react";
}

const socket = io(SOCKET_URL, {
  transports: ["websocket", "polling"]
});

const STORAGE_KEYS = {
  roomCode: "gauntlet_room_code",
  reconnectToken: "gauntlet_reconnect_token",
  role: "gauntlet_role",
  authToken: "gauntlet_auth_token",
  guestName: "gauntlet_guest_name",
  friendReadAt: "gauntlet_friend_read_at",
  accountSoundMuted: "gauntlet_account_sound_muted",
  menuAudioSettings: "gauntlet_menu_audio_settings",
  menuMusicTrack: "gauntlet_menu_music_track",
  onboardingDismissed: "gauntlet_onboarding_dismissed",
  tutorialCompletions: "gauntlet_tutorial_completions"
};

const FACTION_COLORS = {
  rumin: { primary: "#8b5e3c", light: "#f3e8dc", border: "#6f4628" },
  sheen: { primary: "#2f855a", light: "#e6f6ec", border: "#276749" },
  frumo: { primary: "#2563eb", light: "#e8f0ff", border: "#1d4ed8" },
  bizi: { primary: "#7c3aed", light: "#f3e8ff", border: "#6d28d9" },
  mekan: { primary: "#d89b2b", light: "#fff7d6", border: "#8f531d" },
  jali: { primary: "#be3651", light: "#ffe4e6", border: "#7f1d3a" },
  gracus: { primary: "#c26522", light: "#ffedd5", border: "#7c2d12" },
  indela: { primary: "#7c3aed", light: "#ede9fe", border: "#4c1d95" },
  ingles: { primary: "#9a6b20", light: "#fff8df", border: "#594016" },
  mercaw: { primary: "#2563eb", light: "#e8f0ff", border: "#1e3a8a" },
  mtano: { primary: "#2f855a", light: "#e6f6ec", border: "#173f35" },
  russo: { primary: "#486581", light: "#edf6fb", border: "#202b3c" },
  intari: { primary: "#b7791f", light: "#fff8d8", border: "#744210" },
  thalassari: { primary: "#7e4aa8", light: "#f4e8ff", border: "#3f245a" },
  xendra: { primary: "#a855f7", light: "#f5e8ff", border: "#6b21a8" },
  default: { primary: "#374151", light: "#f3f4f6", border: "#1f2937" }
};

const TABLETOP_THEME = {
  text: "#f5ead5",
  muted: "#cbb38b",
  panel: "linear-gradient(180deg, rgba(47, 30, 18, 0.94), rgba(16, 10, 7, 0.95))",
  panelSoft: "linear-gradient(180deg, rgba(64, 42, 25, 0.88), rgba(24, 15, 10, 0.92))",
  gold: "rgba(205, 154, 86, 0.82)",
  goldSoft: "rgba(205, 154, 86, 0.36)",
  ember: "#f59e0b",
  shadow: "0 14px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(255,232,188,0.08), inset 0 18px 42px rgba(255,255,255,0.04)"
};

const MUSIC_TRACKS = {
  menu: {
    label: "The Quiet Workshop",
    menuTrack: true,
    pad: [55, 82.41, 110],
    notes: [220, 246.94, 261.63, 329.63, 293.66, 246.94],
    tempo: 820,
    wave: "sine"
  },
  menuLiving: {
    label: "The Living Table",
    menuTrack: true,
    pad: [55, 82.41, 110],
    notes: [220, 246.94, 261.63, 329.63, 293.66, 246.94],
    tempo: 650,
    wave: "sawtooth"
  },
  play: {
    label: "Gauntlet: Contest of Wills",
  },
  basic: { get label() { return brandText("Basic SuitFire Theme", "Basic Gauntlet Theme"); }, pad: [65.41, 87.31, 130.81], notes: [261.63, 293.66, 329.63, 392, 349.23, 293.66, 246.94, 261.63], tempo: 600, wave: "triangle" },
  rumin: {
    label: "The Civic Imperium",
  },
  sheen: {
    label: "The Living Renewal",
  },
  frumo: {
    label: "The Council of Captains",
  },
  bizi: {
    label: "The Plural Machine",
  },
  mekan: {
    label: "The Eternal Festival",
    pad: [55, 82.41, 110],
    notes: [329.63, 392, 440, 523.25, 493.88, 392],
    tempo: 520,
    wave: "triangle"
  },
  jali: {
    label: "The Revenant Formation",
    pad: [46.25, 69.3, 92.5],
    notes: [220, 261.63, 293.66, 349.23, 293.66, 246.94],
    tempo: 680,
    wave: "sawtooth"
  },
  gracus: { label: "The Stone Question", pad: [55, 82.41, 110], notes: [164.81, 220, 246.94, 329.63, 293.66], tempo: 610, wave: "square" },
  indela: { label: "The Turning Omen", pad: [69.3, 103.83, 138.59], notes: [277.18, 311.13, 369.99, 415.3, 369.99], tempo: 740, wave: "sine" },
  zynarth: { label: "The Infinite Hive", pad: [41.2, 61.74, 82.41], notes: [164.81, 155.56, 185, 220, 207.65], tempo: 720, wave: "sawtooth" },
  "astral-vanguard": { label: "The Hybrid Horizon", pad: [55, 82.41, 110], notes: [220, 277.18, 329.63, 293.66, 369.99], tempo: 600, wave: "triangle" },
  voltari: { label: "The Golden Conduit", pad: [46.25, 69.3, 92.5], notes: [277.18, 311.13, 415.3, 369.99], tempo: 540, wave: "sine" },
  xendra: { label: "Aspect Without Form", pad: [46.25, 69.3, 92.5], notes: [185, 174.61, 207.65, 138.59, 155.56, 123.47], tempo: 780, wave: "sine" },
  morphlings: { label: "The Unfinished Return", pad: [55, 73.42, 110], notes: [220, 246.94, 293.66, 329.63, 369.99], tempo: 690, wave: "sine" },
  ingles: { label: "The Isles Across the Ages" },
  mercaw: { label: "The Many-Star Accord" },
  mtano: { label: "The Mountain Remembers" },
  russo: { label: "The Long Winter Oath" }
};

const MENU_THEME = {
  page: {
    minHeight: "100vh",
    padding: 20,
    boxSizing: "border-box",
    fontFamily: "var(--font-ui)",
    color: "var(--text-primary)",
    background:
      "linear-gradient(135deg, rgba(13, 31, 46, 0.98), rgba(7, 14, 24, 0.99) 56%, rgba(28, 20, 16, 0.98))"
  },
  frame: {
    maxWidth: 1180,
    margin: "0 auto",
    border: "1px solid var(--line-cool)",
    borderRadius: 6,
    padding: 18,
    background: "linear-gradient(180deg, rgba(11, 24, 38, 0.96), rgba(8, 16, 27, 0.94))",
    boxShadow: "0 24px 70px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.05)"
  },
  cardStyle: {
    color: "#dbeafe",
    borderRadius: 8,
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 12px 28px rgba(0,0,0,0.26)"
  },
  input: {
    padding: 10,
    background: "#0b1220",
    color: "#f8fafc",
    border: "1px solid rgba(148, 163, 184, 0.7)",
    borderRadius: 4
  },
  button: {
    padding: "9px 12px",
    background: "linear-gradient(180deg, #f59e0b, #92400e)",
    color: "#fff7ed",
    border: "1px solid rgba(251, 191, 36, 0.75)",
    borderRadius: 4,
    fontWeight: "bold",
    cursor: "pointer"
  },
  secondaryButton: {
    padding: "9px 12px",
    background: "linear-gradient(180deg, #1f2937, #0f172a)",
    color: "#dbeafe",
    border: "1px solid rgba(125, 211, 252, 0.5)",
    borderRadius: 4,
    fontWeight: "bold",
    cursor: "pointer"
  }
};

const AREA_BACKGROUNDS = {
  play: "/assets/gauntlet/backgrounds/gauntlet-menu-play-v1.jpg",
  journey: "/assets/gauntlet/backgrounds/gauntlet-menu-journey-v1.jpg",
  matches: "/assets/gauntlet/backgrounds/gauntlet-menu-matches-v2.jpg",
  build: "/assets/gauntlet/backgrounds/gauntlet-menu-build-v1.jpg",
  identity: "/assets/gauntlet/backgrounds/gauntlet-menu-identity-v2.jpg",
  studio: "/assets/gauntlet/backgrounds/gauntlet-menu-matches-v2.jpg"
};

const BOARD_BACKGROUNDS = {
  rumin: "var(--gauntlet-board-rumin)",
  sheen: "var(--gauntlet-board-sheen)",
  bizi: "var(--gauntlet-board-bizi)",
  frumo: "var(--gauntlet-board-frumo)",
  mekan: "var(--gauntlet-board-mekan)",
  jali: "var(--gauntlet-board-jali)",
  gracus: "var(--gauntlet-board-gracus)",
  indela: "var(--gauntlet-board-indela)",
  xendra: "var(--gauntlet-board-xendra)",
  default: "var(--gauntlet-board-default)"
};

function buildCampaignEndDialogue(campaign = {}) {
  if (Array.isArray(campaign.endDialogue) && campaign.endDialogue.length > 0) return campaign.endDialogue;
  const lines = [];
  const playableName = campaign.playableName || "Commander";
  const opponentName = campaign.opponentName || "Opponent";
  if (campaign.afterBattle) lines.push(`Narrator: ${campaign.afterBattle}`);
  lines.push(`${playableName}: This victory will shape what comes next.`);
  lines.push(`${opponentName}: Then carry it carefully. The next battle will remember this one.`);
  return lines;
}

function getFactionTheme(factionId) {
  return FACTION_COLORS[factionId] || FACTION_COLORS.default;
}

function getBoardBackground(factionId) {
  return BOARD_BACKGROUNDS[factionId] || BOARD_BACKGROUNDS.default;
}

function saveReconnectInfo({ roomCode, reconnectToken, role }) {
  if (roomCode) browserStorage.setItem(STORAGE_KEYS.roomCode, roomCode);
  if (reconnectToken) browserStorage.setItem(STORAGE_KEYS.reconnectToken, reconnectToken);
  else browserStorage.removeItem(STORAGE_KEYS.reconnectToken);
  if (role) browserStorage.setItem(STORAGE_KEYS.role, role);
}

function clearReconnectInfo() {
  browserStorage.removeItem(STORAGE_KEYS.roomCode);
  browserStorage.removeItem(STORAGE_KEYS.reconnectToken);
  browserStorage.removeItem(STORAGE_KEYS.role);
}

function getSuitSymbol(suit) {
  if (!suit) return "";
  const normalizedSuit = normalizeCardDisplayText(suit);
  if (["♠", "♣", "♥", "♦"].includes(normalizedSuit)) return normalizedSuit;

  const map = {
    S: "♠",
    C: "♣",
    H: "♥",
    D: "♦",
    spades: "♠",
    clubs: "♣",
    hearts: "♥",
    diamonds: "♦"
  };

  const key = String(normalizedSuit);
  return map[key] || map[key.toLowerCase()] || normalizedSuit;
}

function isRedSuit(suit) {
  const symbol = getSuitSymbol(suit);
  return symbol === "♥" || symbol === "♦";
}

function getCardNumericValue(card) {
  if (!card) return 0;
  const raw = card.value;

  if (card.rank === "A" || raw === "A" || raw === 1 || raw === "1" || raw === 14 || raw === "14") return 14;
  if (card.rank === "K" || raw === "K" || raw === 13 || raw === "13") return 13;
  if (card.rank === "Q" || raw === "Q" || raw === 12 || raw === "12") return 12;
  if (card.rank === "J" || raw === "J" || raw === 11 || raw === "11") return 11;

  const num = Number(raw);
  return Number.isNaN(num) ? 0 : num;
}

function getCardRank(card) {
  const value = getCardNumericValue(card);
  if (value === 14) return "A";
  if (value === 13) return "K";
  if (value === 12) return "Q";
  if (value === 11) return "J";
  return String(value);
}

function getCardShortLabel(card) {
  if (!card) return "None";
  if (card.campaignBossCard) return getCardRank(card);
  return `${getCardRank(card)}${getSuitSymbol(card.suit)}`;
}

function resolveAssetPath(path) {
  if (!path) return "";
  if (/^(?:data:|https?:|\/\/)/i.test(path)) return path;
  return `${process.env.PUBLIC_URL || ""}${path}`;
}

function CardBox({ card, children, bg = "white", selected = false, accent = "#2563eb", onInspect, onPreview, onActivate, interactionLabel, interactionPressed, interactionDisabled = false, artFactionId }) {
  const suit = getSuitSymbol(card?.suit);
  const rank = getCardRank(card);
  const suitColor = isRedSuit(card?.suit) ? "#b91c1c" : "#111827";
  const playingCardArt = getCardForPresentation(card, artFactionId || card?.factionId) !== card ? "" : getPlayingCardArtPath(card, artFactionId);
  const cardSurface = bg === "white"
    ? "linear-gradient(180deg, #f8ecd5 0%, #e5c9a6 58%, #caa47a 100%)"
    : `linear-gradient(180deg, ${bg}, #ead6b8)`;

  return (
    <div
      className={`card-box${playingCardArt ? " card-box-art" : ""}`}
      onMouseEnter={onPreview && card ? () => onPreview(card) : undefined}
      onFocus={onPreview && card ? () => onPreview(card) : undefined}
      style={{
        border: selected ? `2px solid ${accent}` : "1px solid rgba(82, 50, 26, 0.86)",
        borderRadius: 6,
        padding: playingCardArt ? 3 : 6,
        width: 108,
        minWidth: 108,
        minHeight: 164,
        background: playingCardArt ? "#090704" : cardSurface,
        boxShadow: selected
          ? `0 0 0 3px ${accent}55, 0 12px 24px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(255,255,255,0.42)`
          : "0 9px 18px rgba(0,0,0,0.32), inset 0 0 0 1px rgba(255,255,255,0.38)",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between"
      }}
    >
      {playingCardArt ? (
        <button
          type="button"
          className="card-face-art-button"
          onClick={(onActivate || onInspect) ? (event) => {
            event.stopPropagation();
            if (onPreview) onPreview(card);
            if (onActivate) onActivate(card);
            else onInspect(card);
          } : undefined}
          disabled={interactionDisabled || (!onActivate && !onInspect) || !card}
          title={card ? interactionLabel || `Inspect ${card.name || getCardShortLabel(card)}` : "No card"}
          aria-label={card ? interactionLabel || `Inspect ${card.name || getCardShortLabel(card)}` : "No card"}
          aria-pressed={typeof interactionPressed === "boolean" ? interactionPressed : undefined}
        >
          <CollectorCardPresentation card={card}><img src={resolveAssetPath(playingCardArt)} alt={`${rank} ${suit}`} loading="lazy" decoding="async" className="card-face-art" /></CollectorCardPresentation>
        </button>
      ) : card ? (
        <button
          type="button"
          className="special-card-button"
          disabled={interactionDisabled || (!onActivate && !onInspect)}
          aria-label={interactionLabel || `Inspect ${card.name || getCardShortLabel(card)}`}
          aria-pressed={typeof interactionPressed === "boolean" ? interactionPressed : undefined}
          onClick={(event) => {
            event.stopPropagation();
            if (onPreview) onPreview(card);
            if (onActivate) onActivate(card);
            else if (onInspect) onInspect(card);
          }}
        >
          <SpecialCardFace card={{ ...card, factionId: card.factionId || artFactionId }} />
          {card.tempBuff ? <small>Buff: +{card.tempBuff}</small> : null}
        </button>
      ) : <>
      <div className="app-layout-1">
        <div style={{ color: suitColor, fontWeight: "bold", lineHeight: 1 }}>
          <div className="app-layout-2">{rank}</div>
          <div className="app-layout-3">{suit}</div>
        </div>
        <div className="app-layout-4">
          {card?.tempBuff ? <div>Buff: +{card.tempBuff}</div> : null}
          <div>Value: {getCardNumericValue(card)}</div>
        </div>
      </div>

      <button
        type="button"
        onClick={(onActivate || onInspect) ? (event) => {
          event.stopPropagation();
          if (onPreview) onPreview(card);
          if (onActivate) onActivate(card);
          else onInspect(card);
        } : undefined}
        disabled={interactionDisabled || (!onActivate && !onInspect) || !card}
        title={card ? interactionLabel || `Inspect ${card.name || getCardShortLabel(card)}` : "No card"}
        aria-label={card ? interactionLabel || `Inspect ${card.name || getCardShortLabel(card)}` : "No card"}
        aria-pressed={typeof interactionPressed === "boolean" ? interactionPressed : undefined}
        style={{ position: "relative", margin: "4px 0", height: 50, borderRadius: 4, overflow: "hidden", border: "1px solid rgba(82,50,26,0.42)", background: "linear-gradient(180deg, #fff7e8, #d8b98c)", padding: 0, cursor: onActivate ? "pointer" : onInspect && card ? "zoom-in" : "default" }}
      >
        {card?.image ? (
          <CollectorCardPresentation card={card} className="collector-illustration"><img src={resolveAssetPath(card.image)} alt="" className="app-layout-5" /></CollectorCardPresentation>
        ) : (
          <div style={{ textAlign: "center", fontSize: 34, lineHeight: "50px", color: suitColor }}>{suit}</div>
        )}
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, lineHeight: 1, color: suitColor, textShadow: "0 1px 3px white, 0 -1px 3px white" }}>
          {suit}
        </div>
      </button>

      <div className="app-layout-6">
        {card?.name && <div className="app-layout-7">{card.name}</div>}
        {card?.faction && <div className="app-layout-8">{card.faction}</div>}
      </div>

      <div
        style={{
          position: "absolute",
          right: 6,
          bottom: 50,
          transform: "rotate(180deg)",
          color: suitColor,
          fontWeight: "bold",
          lineHeight: 1,
          textAlign: "center"
        }}
      >
        <div className="app-layout-9">{rank}</div>
        <div className="app-layout-10">{suit}</div>
      </div>

      </>}

      {onActivate && onInspect && card && (
        <button
          type="button"
          className="card-inspect-trigger"
          onClick={(event) => {
            event.stopPropagation();
            if (onPreview) onPreview(card);
            onInspect(card);
          }}
          title={`Inspect ${card.name || getCardShortLabel(card)}`}
          aria-label={`Inspect ${card.name || getCardShortLabel(card)}`}
        >
          i
        </button>
      )}

      {children}
    </div>
  );
}

function CardRulesDetails({ card }) {
  if (!card.text && !card.rulesText) return null;
  return <details className="card-rules-details">
    <summary>Full rules &amp; keywords</summary>
    <p>{card.text || card.rulesText}</p>
    <a href={`/card-keywords.html#${card.gameplayCardId || card.definitionId || card.id}`} target="_blank" rel="noreferrer">Read keyword guide ↗</a>
  </details>;
}

function CardInspectModal({ card, onClose, artFactionId }) {
  if (!card) return null;
  const suit = getSuitSymbol(card.suit);
  const suitColor = isRedSuit(card.suit) ? "#b91c1c" : "#111827";
  const shown = getCardForPresentation(card, artFactionId || card.factionId);
  const playingCardArt = shown !== card ? "" : getPlayingCardArtPath(card, artFactionId);

  if (playingCardArt) {
    return (
      <div role="dialog" aria-modal="true" onClick={onClose} className="app-layout-11">
        <div onClick={(event) => event.stopPropagation()} className="app-layout-12">
          <CollectorCardPresentation card={card}><img src={resolveAssetPath(playingCardArt)} alt={`${card.name || getCardRank(card)} ${suit}`} className="app-layout-13" /></CollectorCardPresentation>
          <CardRulesDetails card={card} />
          <button onClick={onClose} className="app-layout-14">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div role="dialog" aria-modal="true" onClick={onClose} className="app-layout-15">
      <div onClick={(event) => event.stopPropagation()} className="app-layout-16">
        <div className="app-layout-17">
          {getCardIllustration(shown) ? <CollectorCardPresentation card={card} className="collector-illustration"><img src={resolveAssetPath(getCardIllustration(shown))} alt="" className="app-layout-5" /></CollectorCardPresentation> : <div style={{ color: suitColor, fontSize: 118, textAlign: "center", lineHeight: "210px", background: "#fff" }}>{suit}</div>}
          <button onClick={onClose} className="app-layout-18">Close</button>
        </div>
        <div className="app-layout-19">
          <div className="app-layout-20">
            <div>
              <h2 className="app-layout-21">{card.name || getCardShortLabel(card)}</h2>
              <div className="app-layout-22">{card.faction || "Standard card"}</div>
            </div>
            <div style={{ color: suitColor, fontWeight: "bold", textAlign: "center", fontSize: 28, lineHeight: 1 }}>
              <div>{getCardRank(card)}</div>
              <div>{suit}</div>
            </div>
          </div>
          <div className="app-layout-23">
            <StatusPill label="Value" value={getCardNumericValue(card)} bg="#fff" />
            <StatusPill label="Suit" value={suit} bg="#fff" />
            <StatusPill label="Buff" value={card.tempBuff ? `+${card.tempBuff}` : "None"} bg="#fff" />
          </div>
          {(card.rulesText || card.text) && (
            <div className="app-layout-24">
              {card.rulesText || card.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DiscardPileModal({ game, playerNumbers, onClose, onInspect, onPreview }) {
  if (!game) return null;

  return (
    <div role="dialog" aria-modal="true" onClick={onClose} className="app-layout-25">
      <div onClick={(event) => event.stopPropagation()} className="app-layout-26">
        <div className="app-layout-27">
          <h2 className="app-layout-28">Discard Piles</h2>
          <button onClick={onClose} className="app-layout-29">Close</button>
        </div>
        <div className="app-layout-30">
          {playerNumbers.map((playerNum) => {
            const discard = game.players?.[playerNum]?.discard || [];
            return (
              <section key={playerNum} className="app-layout-31">
                <div className="app-layout-32">
                  <strong className="app-layout-33">{getGamePlayerName(game, playerNum)} (P{playerNum})</strong>
                  <span style={{ color: TABLETOP_THEME.muted, fontSize: 12 }}>{discard.length} cards</span>
                </div>
                {discard.length === 0 ? (
                  <div style={{ color: TABLETOP_THEME.muted, fontSize: 13 }}>No cards in discard.</div>
                ) : (
                  <div className="app-layout-34">
                    {discard.map((card, index) => (
                      <button
                        key={card.id || `${playerNum}-${index}`}
                        type="button"
                        onMouseEnter={() => onPreview(card)}
                        onFocus={() => onPreview(card)}
                        onClick={() => {
                          onPreview(card);
                          onInspect(card);
                        }}
                        className="app-layout-35"
                      >
                        <SmallCardToken card={card} />
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, children, borderColor = "#333", background = "white", style = {}, headingStyle = {}, className }) {
  const combinedClassName = ["section-card-shell", className].filter(Boolean).join(" ");
  return (
    <div className={combinedClassName} style={{ border: `1px solid ${borderColor}`, borderRadius: 6, padding: 14, marginBottom: 12, background, ...style }}>
      {title && <h3 style={{ marginTop: 0, marginBottom: 10, ...headingStyle }}>{title}</h3>}
      {children}
    </div>
  );
}

function MenuCard({ title, children, className = "" }) {
  return (
    <SectionCard
      className={["menu-card", className].filter(Boolean).join(" ")}
      title={title}
      borderColor="rgba(132, 181, 201, 0.34)"
      background="linear-gradient(180deg, rgba(17, 35, 51, 0.92), rgba(10, 22, 36, 0.94))"
      style={MENU_THEME.cardStyle}
      headingStyle={{ color: "#f1c779", letterSpacing: 0, textTransform: "uppercase", fontSize: 16 }}
    >
      {children}
    </SectionCard>
  );
}

function MenuButton({ children, variant = "primary", disabled = false, onClick, style = {}, type = "button" }) {
  const base = variant === "secondary" ? MENU_THEME.secondaryButton : MENU_THEME.button;
  return (
    <button
      type={type}
      className={`menu-button menu-button-${variant}`}
      onClick={onClick}
      disabled={disabled}
      style={{
        ...base,
        opacity: disabled ? 0.48 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
        ...style
      }}
    >
      {children}
    </button>
  );
}

function ActionIconButton({ icon, label, onClick, disabled = false, danger = false, title, iconOnly = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title || label}
      className={`icon-action-button${danger ? " icon-action-danger" : ""}${iconOnly ? " icon-action-only" : ""}`}
      aria-label={label}
    >
      <span aria-hidden="true" className="icon-action-mark">{icon}</span>
      {!iconOnly && <span className="icon-action-label">{label}</span>}
    </button>
  );
}

function fadeMediaVolume(audio, targetVolume, durationMs = 280) {
  if (!audio) return () => {};
  if (audio._gauntletVolumeTimer) window.clearInterval(audio._gauntletVolumeTimer);
  const target = Math.min(1, Math.max(0, Number(targetVolume) || 0));
  const start = Number(audio.volume) || 0;
  const startedAt = performance.now();
  audio._gauntletVolumeTimer = window.setInterval(() => {
    const progress = Math.min(1, (performance.now() - startedAt) / Math.max(1, durationMs));
    audio.volume = Math.min(1, Math.max(0, start + ((target - start) * progress)));
    if (progress < 1) return;
    window.clearInterval(audio._gauntletVolumeTimer);
    audio._gauntletVolumeTimer = null;
  }, 30);
  return () => {
    if (audio._gauntletVolumeTimer) window.clearInterval(audio._gauntletVolumeTimer);
    audio._gauntletVolumeTimer = null;
  };
}

function startProceduralTrack(trackKey, volume, onPlaying) {
  if (typeof window === "undefined") return { stop: () => {}, setVolume: () => {}, duck: () => {} };
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return { stop: () => {}, setVolume: () => {}, duck: () => {} };

  const track = MUSIC_TRACKS[trackKey] || MUSIC_TRACKS.menu;
  const usesMenuTransitions = Boolean(track.menuTrack);
  const context = new AudioContext();
  const master = context.createGain();
  let baseVolume = volume;
  let duckScale = 1;
  let duckTimer = null;
  let stopped = false;
  master.gain.value = usesMenuTransitions ? 0.0001 : baseVolume;
  master.connect(context.destination);
  if (usesMenuTransitions) {
    master.gain.exponentialRampToValueAtTime(Math.max(0.0001, baseVolume), context.currentTime + 0.6);
  }

  const resumeContext = () => {
    if (context.state === "suspended") {
      context.resume().catch(() => {});
    }
  };
  context.onstatechange = () => { if (!stopped) onPlaying(context.state === "running"); };
  context.onstatechange();
  resumeContext();
  window.addEventListener("pointerdown", resumeContext);
  window.addEventListener("keydown", resumeContext);

  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = trackKey === "bizi" ? 1200 : trackKey === "basic" ? 1000 : 900;
  filter.connect(master);

  const padNodes = track.pad.map((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = track.wave;
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.035 / (index + 1);
    oscillator.connect(gain);
    gain.connect(filter);
    oscillator.start();
    return oscillator;
  });

  let step = 0;
  const playNote = () => {
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = track.wave;
    oscillator.frequency.value = track.notes[step % track.notes.length];
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    oscillator.connect(gain);
    gain.connect(filter);
    oscillator.start(now);
    oscillator.stop(now + 0.5);
    step++;
  };

  playNote();
  const intervalId = window.setInterval(playNote, track.tempo);

  return {
    setVolume: (nextVolume) => {
      baseVolume = nextVolume;
      if (!usesMenuTransitions) {
        master.gain.value = baseVolume;
        return;
      }
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(Math.max(0.0001, baseVolume * duckScale), context.currentTime, 0.08);
    },
    duck: (scale = 0.72, durationMs = 700) => {
      if (stopped || !usesMenuTransitions) return;
      duckScale = Math.min(1, Math.max(0.2, scale));
      if (duckTimer) window.clearTimeout(duckTimer);
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(Math.max(0.0001, baseVolume * duckScale), context.currentTime, 0.035);
      duckTimer = window.setTimeout(() => {
        duckScale = 1;
        master.gain.cancelScheduledValues(context.currentTime);
        master.gain.setTargetAtTime(Math.max(0.0001, baseVolume), context.currentTime, 0.12);
      }, durationMs);
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.removeEventListener("pointerdown", resumeContext);
      window.removeEventListener("keydown", resumeContext);
      window.clearInterval(intervalId);
      if (duckTimer) window.clearTimeout(duckTimer);
      if (!usesMenuTransitions) {
        padNodes.forEach((node) => {
          try { node.stop(); } catch (_error) {}
        });
        context.close().catch(() => {});
        return;
      }
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(0.0001, context.currentTime, 0.07);
      window.setTimeout(() => {
        padNodes.forEach((node) => {
          try { node.stop(); } catch (_error) {}
        });
        context.close().catch(() => {});
      }, 260);
    }
  };
}

function startAudioPlaylist(track, volume, { usesMenuTransitions = false, onPlaying } = {}) {
  if (typeof window === "undefined" || !track?.sources?.length) return { stop: () => {}, setVolume: () => {}, duck: () => {} };

  let stopped = false;
  let failedSources = 0;
  let baseVolume = volume;
  let duckScale = 1;
  let duckTimer = null;
  let trackIndex = Math.floor(Math.random() * track.sources.length);
  const audio = new Audio(resolveAssetPath(track.sources[trackIndex]));
  audio.preload = "auto";
  audio.volume = usesMenuTransitions ? 0 : volume;
  audio.loop = track.sources.length === 1;

  const play = () => {
    if (stopped) return;
    audio.play().then(() => {
      if (usesMenuTransitions) fadeMediaVolume(audio, baseVolume * duckScale, 620);
    }).catch(() => {});
  };

  const playNext = () => {
    if (stopped) return;
    onPlaying(null);
    if (track.sources.length <= 1) return;
    failedSources++;
    if (failedSources > track.sources.length * 2) return;
    trackIndex = (trackIndex + 1) % track.sources.length;
    audio.src = resolveAssetPath(track.sources[trackIndex]);
    audio.load();
    play();
  };

  const clearFailureCount = () => {
    failedSources = 0;
    if (!stopped) onPlaying(track.titles[trackIndex]);
  };

  const resumeAudio = () => play();
  audio.addEventListener("playing", clearFailureCount);
  audio.addEventListener("ended", playNext);
  audio.addEventListener("error", playNext);
  window.addEventListener("pointerdown", resumeAudio);
  window.addEventListener("keydown", resumeAudio);
  play();

  return {
    setVolume: (nextVolume) => {
      baseVolume = nextVolume;
      if (usesMenuTransitions) fadeMediaVolume(audio, baseVolume * duckScale, 140);
      else audio.volume = baseVolume;
    },
    duck: (scale = 0.72, durationMs = 700) => {
      if (stopped || !usesMenuTransitions) return;
      duckScale = Math.min(1, Math.max(0.2, scale));
      if (duckTimer) window.clearTimeout(duckTimer);
      fadeMediaVolume(audio, baseVolume * duckScale, 90);
      duckTimer = window.setTimeout(() => {
        duckScale = 1;
        fadeMediaVolume(audio, baseVolume, 360);
      }, durationMs);
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.removeEventListener("pointerdown", resumeAudio);
      window.removeEventListener("keydown", resumeAudio);
      audio.removeEventListener("playing", clearFailureCount);
      audio.removeEventListener("ended", playNext);
      audio.removeEventListener("error", playNext);
      if (duckTimer) window.clearTimeout(duckTimer);
      if (!usesMenuTransitions) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        return;
      }
      fadeMediaVolume(audio, 0, 240);
      window.setTimeout(() => {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }, 260);
    }
  };
}

function startMusicTrack(trackKey, volume, overrides, onPlaying) {
  const key = Object.hasOwn(MUSIC_TRACKS, trackKey) ? trackKey : "menu";
  const track = MUSIC_TRACKS[key];
  const slots = soundtrack.filter(row => row.playlist === key);
  const recordings = slots.map(row => overrides?.[row.key] || row);
  if (!recordings[0].source) return startProceduralTrack(key, volume, playing => onPlaying(playing ? (overrides?.[slots[0].key]?.title || track.label) : null));
  return startAudioPlaylist({sources:recordings.map(row => row.source), titles:recordings.map(row => row.title)}, volume,
    {usesMenuTransitions:Boolean(track.menuTrack), onPlaying});
}

function MusicControl({ playingTitle, trackKey, enabled, volume, onToggle, onVolumeChange, account, soundMuted, onSoundMutedChange }) {
  const track = MUSIC_TRACKS[trackKey] || MUSIC_TRACKS.menu;
  return (
    <div className="home-music-control app-layout-36" >
      {account && <MenuButton variant="secondary" onClick={() => onSoundMutedChange(!soundMuted)}>{soundMuted ? "Unmute All" : "Mute All"}</MenuButton>}
      <MenuButton variant="secondary" onClick={onToggle} disabled={soundMuted}>{enabled ? "Pause Music" : "Play Music"}</MenuButton>
      <span>{playingTitle ? "Now playing · " + playingTitle : track.label}</span>
      <input
        type="range"
        min="0"
        max="0.3"
        step="0.01"
        value={volume}
        onChange={(e) => onVolumeChange(Number(e.target.value))}
        aria-label="Music volume"
        disabled={soundMuted}
        style={{ width: 110, opacity: soundMuted ? 0.48 : 1 }}
      />
      {account && soundMuted && <span className="app-layout-37">All sounds muted</span>}
    </div>
  );
}

function MenuAudioControl({
  trackKey,
  onTrackChange,
  musicEnabled,
  musicVolume,
  onMusicToggle,
  onMusicVolumeChange,
  settings,
  onSettingsChange,
  accountSoundMuted,
  onMasterMuteToggle,
  playCue,
  inline = false
}) {
  const [open, setOpen] = useState(inline);
  const track = MUSIC_TRACKS[trackKey] || MUSIC_TRACKS.menu;
  const muted = accountSoundMuted || settings.masterMuted;

  const togglePanel = () => {
    playCue(open ? "panelClose" : "panelOpen");
    setOpen((value) => !value);
  };

  return (
    <div className="menu-audio-control">
      <button type="button" className="menu-audio-trigger" aria-expanded={open} aria-controls="menu-audio-mixer" onClick={togglePanel}>
        <span aria-hidden="true">◖</span>
        <span><strong>Audio</strong><small>{muted ? "Muted" : track.label}</small></span>
      </button>
      {open && (
        <div id="menu-audio-mixer" className="menu-audio-mixer" role="group" aria-label="Menu audio mix">
          <div className="menu-audio-heading">
            <span>Table acoustics</span>
            <strong>{track.label}</strong>
          </div>
          <fieldset className="menu-music-picker">
            <legend>Choose menu score</legend>
            <div>
              {MENU_MUSIC_CHOICES.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  className={trackKey === choice.id ? "is-selected" : ""}
                  aria-pressed={trackKey === choice.id}
                  onClick={() => {
                    if (trackKey === choice.id) return;
                    playCue("area");
                    onTrackChange(choice.id);
                  }}
                >
                  <strong>{choice.label}</strong>
                  <small>{choice.detail}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            <span><strong>Music</strong><small>{track.label} score</small></span>
            <button type="button" aria-pressed={musicEnabled} disabled={muted} onClick={() => { playCue("tab"); onMusicToggle(); }}>{musicEnabled ? "On" : "Off"}</button>
            <input type="range" min="0" max="0.3" step="0.01" value={musicVolume} disabled={muted || !musicEnabled} onChange={(event) => onMusicVolumeChange(Number(event.target.value))} aria-label="Music volume" />
          </label>
          <label>
            <span><strong>Interface</strong><small>Navigation and commitments</small></span>
            <button type="button" aria-pressed={settings.effectsEnabled} disabled={muted} onClick={() => { playCue("tab"); onSettingsChange({ effectsEnabled: !settings.effectsEnabled }); }}>{settings.effectsEnabled ? "On" : "Off"}</button>
            <input type="range" min="0" max="1" step="0.05" value={settings.effectsVolume} disabled={muted || !settings.effectsEnabled} onChange={(event) => onSettingsChange({ effectsVolume: Number(event.target.value) })} aria-label="Menu effects volume" />
          </label>
          <label>
            <span><strong>Ambience</strong><small>Quiet tabletop chamber</small></span>
            <button type="button" aria-pressed={settings.ambienceEnabled} disabled={muted} onClick={() => { playCue("tab"); onSettingsChange({ ambienceEnabled: !settings.ambienceEnabled }); }}>{settings.ambienceEnabled ? "On" : "Off"}</button>
            <input type="range" min="0" max="0.2" step="0.01" value={settings.ambienceVolume} disabled={muted || !settings.ambienceEnabled} onChange={(event) => onSettingsChange({ ambienceVolume: Number(event.target.value) })} aria-label="Menu ambience volume" />
          </label>
          <div className="menu-audio-actions">
            <button type="button" onClick={onMasterMuteToggle}>{muted ? "Unmute all" : "Mute all"}</button>
            <button type="button" disabled={muted || !settings.effectsEnabled} onClick={() => playCue("success")}>Test table</button>
          </div>
        </div>
      )}
    </div>
  );
}

function DonateButton({ onUnavailable }) {
  useBrandPreview();
  function handleDonate() {
    if (DONATE_URL) {
      window.open(DONATE_URL, "_blank", "noopener,noreferrer");
      return;
    }
    onUnavailable();
  }

  return <span className="home-support-action"><MenuButton variant="secondary" onClick={handleDonate}>{brandText("Support SuitFire", "Support Gauntlet")}</MenuButton></span>;
}

function HotkeyWindow({ visible, onClose }) {
  if (!visible) return null;
  const shortcuts = [
    ["A", "Attack from hand"],
    ["L", "Attack from first available lane"],
    ["B", "Block incoming attack"],
    ["T", "Take damage / pass on block"],
    ["P", "Pass priority"],
    ["D", "Resolve damage"],
    ["E", "Place card in current end-phase lane"],
    ["S", "Skip current end-phase lane"],
    ["C", "Confirm selected action"],
    ["X / Esc", "Cancel current selection"],
    ["H / ?", "Toggle this shortcuts window"]
  ];

  return (
    <div className="app-layout-38">
      <div className="app-layout-39">
        <h3 className="app-layout-40">Gameplay Shortcuts</h3>
        <button onClick={onClose} className="app-layout-41">Close</button>
      </div>
      <div className="app-layout-42">
        {shortcuts.map(([key, label]) => (
          <div key={key} className="app-layout-43">
            <kbd className="app-layout-44">{key}</kbd>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AccountPanel({ account, mode, form, error, notice, onModeChange, onFormChange, onSubmit, onSignOut, onRecoveryEmail }) {
  useBrandPreview();
  if (account) {
    return (
      <MenuCard title="Account">
        <p className="app-layout-45">Signed in as <strong>{account.name}</strong></p>
        <p className="app-layout-46">
          {account.identity?.recoveryEmailConfigured ? "A recovery email is configured." : "Add a recovery email so you can reset a forgotten password."}
        </p>
        <form onSubmit={(event) => { event.preventDefault(); onRecoveryEmail(); }} className="app-layout-47">
          <input
            value={form.email}
            onChange={(event) => onFormChange({ ...form, email: event.target.value })}
            placeholder={account.identity?.recoveryEmailConfigured ? "Replace recovery email" : "Recovery email"}
            type="email"
            autoComplete="email"
            style={MENU_THEME.input}
            aria-label="Recovery email"
          />
          <MenuButton type="submit" variant="secondary">Save Recovery Email</MenuButton>
        </form>
        {notice && <div className="app-layout-48">{notice}</div>}
        {error && <div className="app-layout-49">{error}</div>}
        <MenuButton variant="secondary" onClick={onSignOut}>Sign Out</MenuButton>
      </MenuCard>
    );
  }

  const titles = { register: "Create Account", login: "Sign In", forgot: "Recover Account", reset: "Choose New Password" };
  return (
    <MenuCard title={titles[mode] || titles.login}>
      <p className="app-layout-46">
        {mode === "register"
          ? "Save campaign progress, rewards, match results, and your Season Zero record."
          : mode === "forgot"
            ? "Enter the recovery email on your account. The message includes your account name and a password-reset link."
            : mode === "reset"
              ? brandText("Enter a new password for your SuitFire account.", "Enter a new password for your Gauntlet account.")
              : "Return to your campaign, collection, match history, and ranked record."}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.target.tagName !== "INPUT") return;
          event.preventDefault();
          onSubmit();
        }}
        className="app-layout-47"
      >
        {(mode === "login" || mode === "register") && <input
            value={form.name}
            onChange={(e) => onFormChange({ ...form, name: e.target.value })}
            placeholder="Account name"
            autoComplete="username"
            style={MENU_THEME.input}
            aria-label="Account name"
          />}
        {(mode === "register" || mode === "forgot") && <input
            value={form.email}
            onChange={(e) => onFormChange({ ...form, email: e.target.value })}
            placeholder={mode === "register" ? "Recovery email (optional)" : "Recovery email"}
            type="email"
            autoComplete="email"
            style={MENU_THEME.input}
            aria-label="Recovery email"
          />}
        {(mode === "login" || mode === "register" || mode === "reset") && <input
            value={form.password}
            onChange={(e) => onFormChange({ ...form, password: e.target.value })}
            placeholder={mode === "reset" ? "New password" : "Password"}
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            style={MENU_THEME.input}
            aria-label={mode === "reset" ? "New password" : "Password"}
          />}
        {mode === "register" && (
          <small className="app-layout-48">
            Account names use 3-24 letters, numbers, spaces, hyphens, or underscores. Passwords need at least 8 characters.
          </small>
        )}
        {error && <div className="app-layout-49">{error}</div>}
        {notice && <div className="app-layout-48">{notice}</div>}
        <div>
          <MenuButton type="submit" style={{ marginRight: 8 }}>
            {mode === "register" ? "Create Account" : mode === "forgot" ? "Email Recovery Link" : mode === "reset" ? "Update Password" : "Sign In"}
          </MenuButton>
          <MenuButton variant="secondary" onClick={() => onModeChange(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Create Account" : "Back to Sign In"}
          </MenuButton>
          {mode === "login" && <MenuButton variant="secondary" onClick={() => onModeChange("forgot")}>Forgot Password?</MenuButton>}
        </div>
      </form>
    </MenuCard>
  );
}

function ProgressionPanel({ account, campaigns, onSelectCosmetic }) {
  useBrandPreview();
  if (!account) {
    return (
      <section className="identity-progression identity-progression-empty">
        <span>{brandText("SuitFire Progression", "Gauntlet Progression")}</span>
        <h3>Your honors wait in the archive</h3>
        <p>Sign in to unlock titles, card backs, faction badges, achievements, campaign progress, and match history.</p>
      </section>
    );
  }

  const progression = account.progression || {};
  const definitions = progression.definitions || {};
  const cosmetics = progression.cosmetics || {};
  const achievements = Object.values(progression.achievements || {}).sort((a, b) => String(b.unlockedAt || "").localeCompare(String(a.unlockedAt || "")));
  const campaign = progression.campaign || {};
  const selectedCardBack = getCardBackDefinition(cosmetics.selectedCardBack);

  const renderOptions = (ids, bucket, selected, field) => (
    <select
      value={selected || ids?.[0] || ""}
      onChange={(event) => onSelectCosmetic({ [field]: event.target.value })}
      className="identity-cosmetic-select"
    >
      {(ids || []).map((id) => {
        const entry = definitions[bucket]?.[id] || { name: id };
        return <option key={id} value={id}>{entry.name}</option>;
      })}
    </select>
  );

  return (
    <section className="identity-progression" aria-labelledby="identity-progression-title">
      <header className="identity-section-heading">
        <div><span>Personalization</span><h3 id="identity-progression-title">Honors & progression</h3></div>
        <p>{account.profile?.equipment?.title || account.profile?.equipment?.cardBack ? "Owned equipment takes precedence. Change or reset it in Gold & Library; these choices set your defaults." : "Your selected insignia shapes how your dossier appears."}</p>
      </header>
      <div className="identity-cosmetic-controls">
          <label>
            Title
            {renderOptions(cosmetics.unlockedTitles, "titles", cosmetics.selectedTitle, "title")}
          </label>
          <label className="identity-card-back-control">
            <span>Card Back</span>
            <span className="identity-card-back-choice">
              <CardBackArt cardBackId={selectedCardBack.id} appearance={account?.profile?.equipment?.cardBack} className="identity-card-back-preview" decorative />
              <span className="identity-card-back-copy">
                {renderOptions(cosmetics.unlockedCardBacks, "cardBacks", cosmetics.selectedCardBack, "cardBack")}
                <small>{account.profile?.equipment?.cardBack?.name || selectedCardBack.description}</small>
              </span>
            </span>
          </label>
          <label>
            Faction Badge
            {renderOptions(cosmetics.unlockedFactionBadges, "factionBadges", cosmetics.selectedFactionBadge, "factionBadge")}
          </label>
      </div>

      <div className="identity-achievement-section">
          <div className="identity-subheading"><span>Collected Honors</span><strong>{achievements.length} earned</strong></div>
          {achievements.length === 0 ? (
            <p className="identity-empty-copy">No achievements yet. Your first victory will begin the collection.</p>
          ) : (
            <div className="achievement-grid">
              {achievements.slice(0, 8).map((achievement) => (
                <AchievementHonorCard
                  key={achievement.id}
                  achievement={achievement}
                  campaign={campaign}
                  selectedFactionBadge={cosmetics.selectedFactionBadge}
                  campaigns={campaigns}
                />
              ))}
            </div>
          )}
      </div>

      <div className="identity-campaign-section">
          <div className="identity-subheading"><span>Campaign Archives</span><strong>Faction progress</strong></div>
          <div className="identity-campaign-grid">
            {Object.entries(campaigns).map(([factionId, entry]) => {
              const completed = entry.chapters.filter(chapter => campaign[factionId]?.includes(chapter.id)).length;
              return (
                <CampaignArchiveCard key={factionId} factionId={factionId} entry={entry} completed={completed} />
              );
            })}
          </div>
      </div>
    </section>
  );
}

function IdentityDossierHero({ account, featuredDecks, authToken, serverUrl, onAccountUpdated }) {
  const progression = account?.progression || {};
  const cosmetics = progression.cosmetics || {};
  const definitions = progression.definitions || {};
  const badgeId = cosmetics.selectedFactionBadge && cosmetics.selectedFactionBadge !== "none"
    ? cosmetics.selectedFactionBadge
    : featuredDecks?.[0]?.factionId || "basic";
  const equipment = account?.profile?.equipment || {};
  const title = equipment.title?.name || definitions.titles?.[cosmetics.selectedTitle]?.name || cosmetics.selectedTitle || (account ? "Recruit" : "Guest Operative");
  const achievements = Object.keys(progression.achievements || {}).length;
  const chapters = Object.values(progression.campaign || {}).reduce((total, entries) => total + (entries?.length || 0), 0);
  return (
    <section className="identity-dossier-hero" aria-label="Player identity" style={{ "--faction-accent": FACTION_VISUALS[badgeId]?.accent || FACTION_VISUALS.basic.accent }}>
      {equipment.banner ? <img src={equipment.banner.url} alt={equipment.banner.name} className="identity-dossier-art" /> : <FactionArtwork factionId={badgeId} art={badgeId === "basic" ? "/assets/gauntlet/backgrounds/gauntlet-menu-identity-v2.jpg" : ""} decorative className="identity-dossier-art" />}
      <div className="identity-dossier-portrait">
        {equipment.portrait?.url
          ? <AnimatedCharacterPortrait speaker={equipment.portrait.name || account?.name || "Commander"}
              image={equipment.portrait.url} animated />
          : <PlayerAvatar subject={account} name={account?.name || "Guest"} serverUrl={serverUrl} size="large" />}
      </div>
      <div className="identity-dossier-copy">
        <span>{title}</span>
        <h2>{account?.name || "Make your mark."}</h2>
        <p>{account ? "Your honors, progress, and personal style." : "Your portrait, your decks, your story. Sign in below to keep them."}</p>
        {equipment.music && <audio controls preload="none" src={equipment.music.url} aria-label={equipment.music.name} />}
        {account && <details className="identity-portrait-settings">
          <summary>Edit profile picture</summary>
          <ProfilePortraitEditor account={account} authToken={authToken} serverUrl={serverUrl} onAccountUpdated={onAccountUpdated} />
        </details>}
      </div>
      {account && <div className="identity-dossier-stats" aria-label="Identity summary">
        <span><strong>{achievements}</strong><small>Honors</small></span>
        <span><strong>{chapters}</strong><small>Chapters</small></span>
        <span><strong>{featuredDecks?.length || 0}</strong><small>Featured</small></span>
      </div>}
    </section>
  );
}

const RARITY_STYLES = {
  common: { label: "Common", color: "#dbeafe", border: "rgba(191,219,254,0.5)" },
  uncommon: { label: "Uncommon", color: "#bbf7d0", border: "rgba(187,247,208,0.5)" },
  rare: { label: "Rare", color: "#fde68a", border: "rgba(253,230,138,0.62)" },
  mythic: { label: "Mythic", color: "#fca5a5", border: "rgba(252,165,165,0.65)" }
};

function CardArtInspector({ card, collectorCatalog, selectedVariantId = "", owned = 0, compact = false }) {
  const [expanded, setExpanded] = useState(false);
  const previewButton = useRef(null);
  useEffect(() => { setExpanded(false); }, [card?.id]);
  useEffect(() => {
    if (!expanded) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") { setExpanded(false); previewButton.current?.focus(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded]);
  if (!card) return null;
  const rarity = RARITY_STYLES[card.rarity] || RARITY_STYLES.common;
  const variant = findCollectorVariant(card.id, collectorCatalog, selectedVariantId);
  const art = variant?.art;
  return (
    <aside className={`card-art-inspector${compact ? " is-compact" : ""}`} style={{ "--rarity-color": rarity.color, "--rarity-border": rarity.border }} aria-label={`${card.name} selected card preview`}>
      <button ref={previewButton} type="button" className="card-art-inspector-image" aria-label={`Enlarge ${card.name}`} onClick={() => setExpanded(true)}>
        <SpecialCardFace card={card} art={art} presentation={variant} />
      </button>
      <div className="card-art-inspector-copy">
        <span>{factionName(card.factionId)} · {rarity.label} {card.type}</span>
        <h4>{card.name}</h4>
        <p>{card.displayText || card.text}</p>
        <CardRulesDetails card={card} />
        <small>{owned} gameplay cop{owned === 1 ? "y" : "ies"} · {variant?.finish || "standard"} presentation</small>
      </div>
      {expanded && <CardInspectModal card={{ ...card, collector: variant, presentation: variant?.presentation || card.presentation }} artFactionId={card.factionId} onClose={() => { setExpanded(false); previewButton.current?.focus(); }} />}
    </aside>
  );
}

const INITIATIVE_PACK_THEME = { name: "Initiative", subtitle: "Every Suit. Many Factions.", accent: "#f6c453", glow: "rgba(246,196,83,.36)", background: "linear-gradient(145deg, #020617, #111827 48%, #172554 100%)", art: "radial-gradient(circle at 50% 20%, rgba(246,196,83,.22), transparent 32%)" };

const PACK_THEMES = {
  rumin: { name: "Rumin", subtitle: "Imperial Arsenal", accent: "#f59e0b", glow: "rgba(245,158,11,0.34)", background: "linear-gradient(145deg, #3b1305, #9a3412 35%, #14532d 76%, #111827)", art: "linear-gradient(135deg, rgba(251,191,36,0.9), rgba(21,128,61,0.72)), radial-gradient(circle at 70% 30%, rgba(254,243,199,0.7), transparent 34%)" },
  sheen: { name: "Sheen", subtitle: "Living Forest", accent: "#86efac", glow: "rgba(134,239,172,0.3)", background: "linear-gradient(145deg, #052e16, #166534 42%, #0f172a 82%)", art: "repeating-linear-gradient(115deg, rgba(220,252,231,0.72) 0 3px, transparent 3px 12px), linear-gradient(135deg, rgba(5,46,22,0.95), rgba(74,222,128,0.62))" },
  frumo: { name: "Frumo", subtitle: "Sunken Fleet", accent: "#67e8f9", glow: "rgba(103,232,249,0.34)", background: "linear-gradient(145deg, #083344, #0e7490 44%, #312e81 88%)", art: "radial-gradient(circle at 22% 22%, rgba(186,230,253,0.8), transparent 18%), radial-gradient(circle at 74% 50%, rgba(34,211,238,0.65), transparent 24%), linear-gradient(135deg, rgba(14,116,144,0.95), rgba(49,46,129,0.78))" },
  bizi: { name: "Bizi", subtitle: "Progress Engine", accent: "#facc15", glow: "rgba(250,204,21,0.28)", background: "linear-gradient(145deg, #422006, #a16207 43%, #334155 86%)", art: "linear-gradient(90deg, rgba(250,204,21,0.28) 1px, transparent 1px), linear-gradient(0deg, rgba(250,204,21,0.22) 1px, transparent 1px), linear-gradient(135deg, rgba(120,53,15,0.95), rgba(71,85,105,0.84))" },
  mekan: { name: "Mekan", subtitle: "Eternal Festival", accent: "#f6c453", glow: "rgba(246,196,83,0.3)", background: "linear-gradient(145deg, #3f1638, #9a3f65 42%, #0f766e 88%)", art: "radial-gradient(circle at 24% 30%, rgba(253,224,71,.65), transparent 16%), linear-gradient(135deg, rgba(157,23,77,.82), rgba(13,148,136,.7))" },
  jali: { name: "Jali", subtitle: "Revenant Formation", accent: "#fb7185", glow: "rgba(251,113,133,0.3)", background: "linear-gradient(145deg, #2b0b16, #7f1d3a 42%, #1e293b 88%)", art: "repeating-linear-gradient(135deg, rgba(255,228,230,.12) 0 3px, transparent 3px 24px), radial-gradient(circle at 70% 24%, rgba(251,113,133,.48), transparent 24%)" },
  gracus: { name: "Gracus", subtitle: "Giant Coast Arena", accent: "#f59e0b", glow: "rgba(245,158,11,.3)", background: "linear-gradient(145deg, #431407, #9a3412 44%, #155e75 90%)", art: "radial-gradient(circle at 50% 25%, rgba(251,191,36,.5), transparent 22%), repeating-linear-gradient(90deg, rgba(255,237,213,.1) 0 3px, transparent 3px 28px)" },
  indela: { name: "Indela", subtitle: "Academy of Omens", accent: "#c4b5fd", glow: "rgba(196,181,253,.3)", background: "linear-gradient(145deg, #1e1b4b, #581c87 46%, #172554 90%)", art: "repeating-radial-gradient(circle at 50% 40%, rgba(254,243,199,.18) 0 2px, transparent 2px 28px), radial-gradient(circle at 50% 38%, rgba(192,132,252,.5), transparent 25%)" },
  zynarth: { name: "Zynarth", subtitle: "Recycled Brood", accent: "#d5963d", glow: "rgba(213,150,61,.32)", background: "linear-gradient(145deg, #080706, #24170f 46%, #4b2b14 100%)", art: "radial-gradient(ellipse at 32% 30%, rgba(245,158,11,.5), transparent 18%), repeating-radial-gradient(ellipse at 66% 64%, rgba(180,83,9,.22) 0 3px, transparent 3px 25px), linear-gradient(120deg, rgba(15,15,13,.95), rgba(74,43,20,.72))" },
  "astral-vanguard": { name: "Astral Vanguard", subtitle: "Field Hybridization", accent: "#f28a38", glow: "rgba(242,138,56,.32)", background: "linear-gradient(145deg, #111827, #263442 50%, #713b1f 100%)", art: "repeating-linear-gradient(120deg, transparent 0 36px, rgba(249,115,22,.3) 37px 40px, transparent 41px 72px), radial-gradient(circle at 72% 24%, rgba(203,213,225,.36), transparent 18%)" },
  ingles: { name: "Ingles", subtitle: "The Isles Across the Ages", accent: "#e9c46a", glow: "#e9c46a4d", background: "linear-gradient(145deg,#102a43,#7c5b22)" },
  mercaw: { name: "Mercaw", subtitle: "The Many-Star Accord", accent: "#60a5fa", glow: "#60a5fa57", background: "linear-gradient(145deg,#172554,#7c3aed)" },
  mtano: { name: "M'Tano", subtitle: "The Mountain Remembers", accent: "#9ccf9b", glow: "#9ccf9b4d", background: "linear-gradient(145deg,#173f35,#155e75)" },
  russo: { name: "Russo", subtitle: "The Long Winter Oath", accent: "#b9d7ea", glow: "#b9d7ea52", background: "linear-gradient(145deg,#202b3c,#7c2d12)" },
  voltari: { name: "Voltari", subtitle: "The Golden Conduit", accent: "#f8d477", glow: "rgba(248,212,119,.34)", background: "linear-gradient(145deg,#17130b,#8a621c 46%,#082d54 100%)", art: "repeating-linear-gradient(90deg, rgba(255,239,177,.18) 0 3px, transparent 3px 26px), linear-gradient(20deg, transparent 0 42%, rgba(38,153,255,.45) 43% 46%, transparent 47%), radial-gradient(circle at 68% 28%, rgba(56,189,248,.58), transparent 22%)" },
  xendra: { name: "XenDra", subtitle: "Aspect Without Form", accent: "#b9a6d8", glow: "#b9a6d84d", background: "linear-gradient(145deg,#020204,#111018 48%,#242033)", art: "radial-gradient(circle at 54% 28%,#050507 0 12%,#e2dcea52 13% 15%,transparent 16%)" },
  morphlings: { name: "The Continuants", subtitle: "Exiled Becoming", accent: "#8ee7df", glow: "#8ee7df47", background: "linear-gradient(145deg,#10151b,#18383b 35%,#4d323f 69%,#281622)", art: "radial-gradient(ellipse at 28% 30%,#9bead06b,transparent 13%)" },
  khevar: { name: "Khejari", subtitle: "The Living Scale", accent: "#d6ad5c", glow: "#d6ad5c52", background: "linear-gradient(145deg,#16110b,#6b421a 48%,#372012)" },
  vardun: { name: "Varkyn", subtitle: "The Final Saga", accent: "#77b5c7", glow: "#77b5c752", background: "linear-gradient(145deg,#071923,#123849 52%,#4b2d24)" },
  qhantari: { name: "Qhantari", subtitle: "The Last Relay", accent: "#d4a15b", glow: "#d4a15b52", background: "linear-gradient(145deg,#302016,#76522d 48%,#344f46)" },
  sahravi: { name: "Sahravi", subtitle: "The Fourth Signature", accent: "#e2bd63", glow: "#e2bd6352", background: "linear-gradient(145deg,#2b1a0b,#81541e 46%,#173c45)" },
  intari: { name: "Intari", subtitle: "The Empire Beneath the Sun", accent: "#f4c84a", glow: "#f4c84a5c", background: "linear-gradient(145deg,#173a5e,#813c2f 48%,#d38a28)", art: "radial-gradient(circle at 50% 20%,rgba(255,232,128,.72),transparent 22%),repeating-linear-gradient(0deg,transparent 0 34px,rgba(255,210,88,.18) 35px 39px)" },
  thalassari: { name: "Thalassari", subtitle: "Everything Between", accent: "#b88ae0", glow: "#b88ae052", background: "linear-gradient(145deg,#071d2c,#154f66 44%,#6f338f 72%,#a56a32)", art: "radial-gradient(ellipse at 60% 24%,rgba(197,146,235,.54),transparent 18%),repeating-linear-gradient(165deg,transparent 0 28px,rgba(96,220,218,.16) 29px 33px)" }
};

const factionName = (id) => id === "neutral" ? "Reath" : PACK_THEMES[id]?.name || id;

function getBattlefieldTexture(factionId) {
  const textures = {
    rumin: `
      radial-gradient(circle at 18% 16%, rgba(252, 211, 77, 0.16), transparent 18%),
      repeating-linear-gradient(0deg, rgba(255, 247, 220, 0.05) 0 3px, transparent 3px 32px),
      repeating-linear-gradient(90deg, rgba(251, 191, 36, 0.08) 0 2px, transparent 2px 92px),
      linear-gradient(135deg, rgba(120, 53, 15, 0.24), rgba(15, 23, 42, 0.12))
    `,
    sheen: `
      radial-gradient(ellipse at 34% 22%, rgba(187, 247, 208, 0.14), transparent 24%),
      repeating-linear-gradient(104deg, rgba(22, 101, 52, 0.42) 0 4px, transparent 4px 54px),
      repeating-linear-gradient(82deg, rgba(15, 23, 42, 0.34) 0 2px, transparent 2px 38px),
      linear-gradient(180deg, rgba(5, 46, 22, 0.22), rgba(2, 6, 23, 0.14))
    `,
    frumo: `
      radial-gradient(circle at 18% 38%, rgba(186, 230, 253, 0.16), transparent 6%),
      radial-gradient(circle at 72% 18%, rgba(103, 232, 249, 0.16), transparent 8%),
      repeating-radial-gradient(ellipse at 52% 120%, rgba(103, 232, 249, 0.18) 0 2px, transparent 2px 24px),
      linear-gradient(160deg, rgba(14, 116, 144, 0.25), rgba(49, 46, 129, 0.16))
    `,
    bizi: `
      linear-gradient(90deg, rgba(250, 204, 21, 0.13) 1px, transparent 1px),
      linear-gradient(0deg, rgba(250, 204, 21, 0.1) 1px, transparent 1px),
      repeating-linear-gradient(45deg, transparent 0 36px, rgba(15, 23, 42, 0.34) 36px 39px),
      radial-gradient(circle at 76% 24%, rgba(250, 204, 21, 0.12), transparent 18%)
    `,
    xendra: `
      radial-gradient(circle at 50% 8%, rgba(216, 180, 254, 0.18), transparent 22%),
      repeating-radial-gradient(circle at 52% 18%, rgba(168, 85, 247, 0.18) 0 2px, transparent 2px 32px),
      repeating-linear-gradient(112deg, rgba(30, 27, 75, 0.42) 0 5px, transparent 5px 58px),
      linear-gradient(160deg, rgba(17, 24, 39, 0.32), rgba(88, 28, 135, 0.18))
    `
  };
  return textures[factionId] || textures.rumin;
}

const REPLACEMENT_SUITS = [
  { id: "spades", label: "♠" },
  { id: "hearts", label: "♥" },
  { id: "diamonds", label: "♦" },
  { id: "clubs", label: "♣" }
];

function getReplacementValue(card, playingDeckValues) {
  const value = Number(card?.value);
  return playingDeckValues.includes(value) ? value : null;
}

function normalizeReplacementSuitId(suit) {
  const key = String(suit || "").toLowerCase();
  const map = {
    "♠": "spades",
    spade: "spades",
    spades: "spades",
    "♥": "hearts",
    heart: "hearts",
    hearts: "hearts",
    "♦": "diamonds",
    diamond: "diamonds",
    diamonds: "diamonds",
    "♣": "clubs",
    club: "clubs",
    clubs: "clubs"
  };
  return map[key] || (REPLACEMENT_SUITS.some((entry) => entry.id === key) ? key : "spades");
}

function BoosterPackTile({ booster, collectorPack, opening, canOpen, onOpen, onBuyPack }) {
  useBrandPreview();
  const theme = booster.pool === "all-factions" ? INITIATIVE_PACK_THEME : (PACK_THEMES[booster.factionId] || PACK_THEMES.rumin);
  const displayName = booster.displayName || theme.name;
  const subtitle = booster.subtitle || theme.subtitle;
  const rarityCounts = (booster.slots || []).reduce((counts, slot) => {
    counts[slot] = (counts[slot] || 0) + 1;
    return counts;
  }, {});

  return (
    <article
      className={`booster-pack-tile ${opening ? "opening" : ""}`}
      style={{ "--pack-accent": theme.accent, "--pack-glow": theme.glow, background: theme.background, opacity: canOpen ? 1 : 0.86 }}
    >
      <span className="booster-pack-shine" />
      <span className="booster-pack-crimp booster-pack-crimp-top" />
      <span className="booster-pack-crimp booster-pack-crimp-bottom" />
      <span className="booster-pack-hanger" />
      <span className="booster-pack-topline">{brandText("SuitFire", "Gauntlet Online")}</span>
      <span className="booster-pack-set">Earned Gameplay Pack</span>
      <strong>{displayName}</strong>
      <span className="booster-pack-subtitle">{subtitle}</span>
      <PreviewPackArt setId={booster.setId || (booster.pool === "all-factions" ? "initiative" : "")}
        factionId={booster.pool === "all-factions" ? "" : booster.factionId} label={displayName} source={booster.artPath} />
      <span className="booster-pack-count">{booster.cardCount || booster.slots?.length || 13} free-play gameplay unlocks</span>
      <span className="booster-pack-slots">
        {Object.entries(rarityCounts).map(([rarity, count]) => (
          <span key={rarity}>{count} {rarity === "face" ? "Face card (J-A)" : (RARITY_STYLES[rarity]?.label || rarity)}</span>
        ))}
      </span>
      {booster.faceCardOdds && (
        <small className="app-layout-51">
          Face slot odds: J {booster.faceCardOdds.jack}% · Q {booster.faceCardOdds.queen}% · K {booster.faceCardOdds.king}% · A {booster.faceCardOdds.ace}%
        </small>
      )}
      <button
        type="button"
        className="booster-pack-open"
        onClick={() => onOpen(booster.id)}
        disabled={opening || !canOpen}
        style={{ zIndex: 2, border: "1px solid rgba(255,255,255,0.26)", borderRadius: 6, padding: "7px 9px", background: "rgba(2,6,23,0.48)", cursor: canOpen ? "pointer" : "not-allowed" }}
      >
        {opening ? "Opening..." : canOpen ? "Open Earned Pack" : "Earn a Campaign Credit"}
      </button>
      {collectorPack && <>
        <span className="booster-pack-retail">
          <span>COLLECTOR VARIANTS ONLY</span>
          <span>$1.00</span>
        </span>
        <button
          type="button"
          onClick={() => onBuyPack(collectorPack.id)}
          className="app-layout-50"
        >
          Buy $1 Collector Pack
        </button>
        <small className="app-layout-51">Cosmetic finishes and provenance only. No cards, copies, values, or abilities.</small>
      </>}
    </article>
  );
}

function CollectionPanel({ account, deckRules, lastOpenedPack, openingPackId, onOpenPack, onBuyPack, onBuyGameplayPack, onBuyTimetwisters, deckStore, economyPending, onSaveConstructedDeck, onDeckAction, onOpenMatch, onDirtyChange, initialView = "shop" }) {
  const PLAYING_DECK_VALUES = deckRules.playingDeckValues;
  const MAX_REPLACEMENTS_PER_VALUE = deckRules.maxReplacementsPerValue;
  const deckLibrary = account?.stats?.deckLibrary || { decks: [], activeDraftDeckIds: {} };
  const [selectedConstructedDeckId, setSelectedConstructedDeckId] = useState(deckLibrary.activeConstructedDeckId || "");
  const selectedConstructedRecord = (deckLibrary.decks || []).find((deck) => deck.id === selectedConstructedDeckId && deck.format === "constructed") || null;
  const selectedConstructedVersion = selectedConstructedRecord?.versions?.find((version) => version.id === selectedConstructedRecord.currentVersionId)
    || selectedConstructedRecord?.versions?.[selectedConstructedRecord.versions.length - 1]
    || null;
  const savedConstructedDeck = selectedConstructedVersion ? {
    ...selectedConstructedVersion,
    name: selectedConstructedRecord.name,
    factionId: selectedConstructedRecord.factionId,
    factionName: selectedConstructedRecord.factionName,
    deckId: selectedConstructedRecord.id,
    versionId: selectedConstructedVersion.id
  } : null;
  const [constructedDeckName, setConstructedDeckName] = useState(savedConstructedDeck?.name || "Rumin Constructed Deck");
  const [constructedFactionId, setConstructedFactionId] = useState(savedConstructedDeck?.factionId || "rumin");
  const [constructedGeneralId, setConstructedGeneralId] = useState(savedConstructedDeck?.generalId || "monti");
  const [constructedQuantities, setConstructedQuantities] = useState(savedConstructedDeck?.gameplayCardQuantities || savedConstructedDeck?.cardQuantities || {});
  const [constructedSuitChoices, setConstructedSuitChoices] = useState(savedConstructedDeck?.cardSuitChoices || {});
  const [constructedVariantSelections, setConstructedVariantSelections] = useState(savedConstructedDeck?.collectorVariantSelections || {});
  const [constructedAccess, setConstructedAccess] = useState(savedConstructedDeck?.accessMode || "competitive");
  const [constructedBack, setConstructedBack] = useState(savedConstructedDeck?.cardBackId || "");
  const [constructedBoxId, setConstructedBoxId] = useState(savedConstructedDeck?.deckBoxId || "classic");
  const [constructedFrontCardSlot, setConstructedFrontCardSlot] = useState(savedConstructedDeck?.frontCardSlot || null);
  const [packPacing, setPackPacing] = useState(readPackPacing);
  const initialOpenedPack = useRef(lastOpenedPack);
  const [constructedSaveMessage, setConstructedSaveMessage] = useState("");
  const [constructedSaving, setConstructedSaving] = useState(false);
  const [catalogFactionFilter, setCatalogFactionFilter] = useState("all");
  const [catalogRarityFilter, setCatalogRarityFilter] = useState("all");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogOwnedOnly, setCatalogOwnedOnly] = useState(false);
  const [inspectedCatalogCardId, setInspectedCatalogCardId] = useState("");
  const [collectorSearch, setCollectorSearch] = useState("");
  const [inspectedCollectorVariantId, setInspectedCollectorVariantId] = useState("");
  const [collectionView, setCollectionView] = useState(initialView);
  const loadedConstructedVersion = useRef("");
  const constructedSelectionAccount = useRef(account?.id);

  useEffect(() => {
    const activeId = account?.stats?.deckLibrary?.activeConstructedDeckId || "";
    // The editor can mount before session restoration finishes. Initialize once
    // per account, preserving an intentional New deck choice on later updates.
    if (constructedSelectionAccount.current !== account?.id) {
      constructedSelectionAccount.current = account?.id;
      setSelectedConstructedDeckId(activeId);
      return;
    }
    const selectedStillExists = account?.stats?.deckLibrary?.decks?.some((deck) => deck.id === selectedConstructedDeckId && !deck.archived);
    if (selectedConstructedDeckId && !selectedStillExists && activeId !== selectedConstructedDeckId) setSelectedConstructedDeckId(activeId);
  }, [account?.id, account?.stats?.deckLibrary?.activeConstructedDeckId, account?.stats?.deckLibrary?.decks, selectedConstructedDeckId]);

  useEffect(() => {
    const versionKey = JSON.stringify([account?.id, selectedConstructedDeckId, savedConstructedDeck?.versionId, savedConstructedDeck?.savedAt]);
    // Account updates and name-only saves must not replace in-progress card edits.
    if (loadedConstructedVersion.current === versionKey) return;
    loadedConstructedVersion.current = versionKey;
    setConstructedAccess(savedConstructedDeck?.accessMode || "competitive");
    setConstructedBack(savedConstructedDeck?.cardBackId || "");
    setConstructedGeneralId(savedConstructedDeck?.generalId || "monti");
    setConstructedBoxId(savedConstructedDeck?.deckBoxId || "classic");
    setConstructedFrontCardSlot(savedConstructedDeck?.frontCardSlot || null);
    setConstructedDeckName(savedConstructedDeck?.name || `${savedConstructedDeck?.factionName || "Rumin"} Constructed Deck`);
    setConstructedFactionId(savedConstructedDeck?.factionId || "rumin");
    setConstructedQuantities(savedConstructedDeck?.gameplayCardQuantities || savedConstructedDeck?.cardQuantities || {});
    setConstructedSuitChoices(savedConstructedDeck?.cardSuitChoices || {});
    setConstructedVariantSelections(savedConstructedDeck?.collectorVariantSelections || {});
  }, [account?.id, selectedConstructedDeckId, savedConstructedDeck?.versionId, savedConstructedDeck?.generalId, savedConstructedDeck?.savedAt, savedConstructedDeck?.name, savedConstructedDeck?.factionId, savedConstructedDeck?.factionName, savedConstructedDeck?.gameplayCardQuantities, savedConstructedDeck?.cardQuantities, savedConstructedDeck?.cardSuitChoices, savedConstructedDeck?.collectorVariantSelections, savedConstructedDeck?.deckBoxId, savedConstructedDeck?.frontCardSlot, savedConstructedDeck?.accessMode, savedConstructedDeck?.cardBackId]);

  useEffect(() => {
    setConstructedDeckName(savedConstructedDeck?.name || `${savedConstructedDeck?.factionName || "Rumin"} Constructed Deck`);
  }, [account?.id, selectedConstructedDeckId, savedConstructedDeck?.versionId, savedConstructedDeck?.name, savedConstructedDeck?.factionName]);

  const draftSnapshot = JSON.stringify([constructedDeckName, constructedFactionId, constructedGeneralId, constructedQuantities, constructedSuitChoices, constructedVariantSelections, constructedAccess, constructedBack, constructedBoxId, constructedFrontCardSlot]);
  const savedSnapshot = JSON.stringify([savedConstructedDeck?.name || "Rumin Constructed Deck", savedConstructedDeck?.factionId || "rumin", savedConstructedDeck?.generalId || "monti", savedConstructedDeck?.gameplayCardQuantities || savedConstructedDeck?.cardQuantities || {}, savedConstructedDeck?.cardSuitChoices || {}, savedConstructedDeck?.collectorVariantSelections || {}, savedConstructedDeck?.accessMode || "competitive", savedConstructedDeck?.cardBackId || "", savedConstructedDeck?.deckBoxId || "classic", savedConstructedDeck?.frontCardSlot || null]);
  const hasUnsavedDeck = !!account && draftSnapshot !== savedSnapshot;
  useEffect(() => { onDirtyChange?.(hasUnsavedDeck); return () => onDirtyChange?.(false); }, [hasUnsavedDeck, onDirtyChange]);
  useEffect(() => {
    if (!hasUnsavedDeck) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedDeck]);

  if (!account) {
    return (
      <MenuCard title="Collection">
        <p className="app-layout-52">Sign in to open all-faction or seeded faction packs and build a card collection.</p>
      </MenuCard>
    );
  }

  const collection = account.collection || {};
  const gameplayEntitlements = collection.gameplayEntitlements || collection.cards || {};
  const cardsOwned = gameplayEntitlements;
  const collectorOwnership = collection.collectorVariants || {};
  const collectorCatalog = collection.collectorCatalog || [];
  const collectorPacks = Object.values(collection.collectorPacks || {});
  const collectorSetPacks = collectorPacks.filter((pack) => pack.scope === "set");
  const checkoutConfigured = !!collection.packStore?.checkoutConfigured;
  const catalog = collection.catalog || {};
  const boosters = Object.values(collection.boosters || {});
  const ownedTotal = Object.values(cardsOwned).reduce((sum, count) => sum + Number(count || 0), 0);
  const collectorVariantTotal = Object.values(collectorOwnership).reduce((sum, count) => sum + Number(count || 0), 0);
  const packCredits = Number(collection.packCredits || 0);
  const allCatalogCards = Object.entries(catalog).flatMap(([factionId, cards]) => (
    ["mythic", "rare", "uncommon", "common"].flatMap((rarity) => (cards || []).filter((card) => card.rarity === rarity).map((card) => ({ ...card, factionId })))
  ));
  const ownedUniqueCount = allCatalogCards.filter((card) => Number(cardsOwned[card.id] || 0) > 0).length;
  const ownedPercent = allCatalogCards.length > 0 ? Math.round((ownedUniqueCount / allCatalogCards.length) * 100) : 0;
  const normalizedCatalogSearch = catalogSearch.trim().toLowerCase();
  const filteredCatalogCards = allCatalogCards.filter((card) => {
    const ownedCount = Number(cardsOwned[card.id] || 0);
    if (catalogFactionFilter !== "all" && card.factionId !== catalogFactionFilter) return false;
    if (catalogRarityFilter !== "all" && card.rarity !== catalogRarityFilter) return false;
    if (catalogOwnedOnly && ownedCount <= 0) return false;
    if (normalizedCatalogSearch) {
      const searchText = `${card.name} ${card.type} ${card.text} ${factionName(card.factionId)}`.toLowerCase();
      if (!searchText.includes(normalizedCatalogSearch)) return false;
    }
    return true;
  });
  const normalizedCollectorSearch = collectorSearch.trim().toLowerCase();
  const ownedCollectorVariants = collectorCatalog
    .filter((variant) => (variant.paid || variant.entitlementRequired) && Number(collectorOwnership[variant.variantId] || 0) > 0)
    .map((variant) => ({
      variant,
      card: allCatalogCards.find((card) => card.id === variant.gameplayCardId) || {
        id: variant.gameplayCardId,
        name: variant.gameplay?.name || variant.name,
        factionId: variant.gameplay?.factionId || "basic",
        rarity: variant.rarity || "common",
        type: "Faction card",
        text: "Collector presentation"
      }
    }))
    .filter(({ variant, card }) => {
      if (!normalizedCollectorSearch) return true;
      const searchText = `${card.name} ${card.type} ${card.text} ${factionName(card.factionId)} ${variant.name || ""} ${variant.finish || ""}`.toLowerCase();
      return searchText.includes(normalizedCollectorSearch);
    });
  const inspectedCollectorEntry = ownedCollectorVariants.find(({ variant }) => variant.variantId === inspectedCollectorVariantId)
    || ownedCollectorVariants[0]
    || null;
  const availableVariantsByGameplayCard = collectorCatalog.reduce((byCard, variant) => {
    if (!variant?.gameplayCardId) return byCard;
    if (!canUsePrinting(variant, collectorOwnership)) return byCard;
    if (!byCard[variant.gameplayCardId]) byCard[variant.gameplayCardId] = [];
    byCard[variant.gameplayCardId].push(variant);
    return byCard;
  }, {});
  const constructedCatalogCards = [...(catalog[constructedFactionId] || []), ...(catalog.neutral || [])];
  const constructedCardsById = Object.fromEntries(constructedCatalogCards.map((card) => [card.id, card]));
  const inspectedCatalogCard = allCatalogCards.find((card) => card.id === inspectedCatalogCardId) || filteredCatalogCards[0] || null;
  const constructedValueCounts = Object.entries(constructedQuantities).reduce((counts, [cardId, count]) => {
    const value = getReplacementValue(constructedCardsById[cardId], PLAYING_DECK_VALUES);
    if (value == null) return counts;
    counts[value] = (counts[value] || 0) + Math.max(0, Number(count || 0));
    return counts;
  }, {});
  const constructedSlotCounts = Object.entries(constructedQuantities).reduce((counts, [cardId, count]) => {
    const value = getReplacementValue(constructedCardsById[cardId], PLAYING_DECK_VALUES);
    if (value == null) return counts;
    const suit = normalizeReplacementSuitId(constructedCardsById[cardId]?.suit);
    Array.from({ length: Math.min(1, Math.max(0, Number(count || 0))) }, () => suit).forEach((fixedSuit) => {
      const key = `${value}:${fixedSuit}`;
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, {});
  const constructedCurveWarning = Object.entries(constructedValueCounts).find(([, count]) => count > MAX_REPLACEMENTS_PER_VALUE);
  const constructedSlotWarning = Object.entries(constructedSlotCounts).find(([, count]) => count > 1);

  async function saveConstructedDeck() {
    if (constructedSaving) return;
    setConstructedSaving(true);
    setConstructedSaveMessage("");
    try {
      const saved = await onSaveConstructedDeck({
        deckId: selectedConstructedDeckId || undefined,
        name: constructedDeckName,
        factionId: constructedFactionId,
        generalId: deckRules.factions?.find((entry) => entry.id === constructedFactionId)?.generals?.find((entry) => entry.id === constructedGeneralId)?.id || null,
        gameplayCardQuantities: constructedQuantities,
        cardSuitChoices: constructedSuitChoices,
        collectorVariantSelections: Object.fromEntries(Object.keys(constructedQuantities)
          .filter((cardId) => constructedQuantities[cardId] > 0)
          .map((cardId) => [cardId, findCollectorVariant(cardId, availableVariantsByGameplayCard[cardId] || [], constructedVariantSelections[cardId])?.variantId || constructedCardsById[cardId]?.defaultVariantId])),
        accessMode: constructedAccess,
        cardBackId: constructedBack || null,
        deckBoxId: constructedBoxId,
        frontCardSlot: constructedFrontCardSlot
      });
      if (saved?.deckId) setSelectedConstructedDeckId(saved.deckId);
      setConstructedSaveMessage("Constructed deck saved.");
    } catch (saveError) {
      setConstructedSaveMessage(saveError.message || "Could not save constructed deck.");
    } finally {
      setConstructedSaving(false);
    }
  }

  function loadSavedConstructedDeck() {
    if (!savedConstructedDeck) return;
    setConstructedDeckName(savedConstructedDeck.name || "Rumin Constructed Deck");
    setConstructedGeneralId(savedConstructedDeck.generalId || "monti");
    setConstructedBoxId(savedConstructedDeck.deckBoxId || "classic");
    setConstructedFrontCardSlot(savedConstructedDeck.frontCardSlot || null);
    setConstructedFactionId(savedConstructedDeck.factionId || "rumin");
    setConstructedQuantities(savedConstructedDeck.gameplayCardQuantities || savedConstructedDeck.cardQuantities || {});
    setConstructedSuitChoices(savedConstructedDeck.cardSuitChoices || {});
    setConstructedVariantSelections(savedConstructedDeck.collectorVariantSelections || {});
    setConstructedSaveMessage("Saved deck loaded into editor.");
  }

  function clearConstructedDeck() {
    setConstructedQuantities({});
    setConstructedSuitChoices({});
    setConstructedVariantSelections({});
    setConstructedSaveMessage("Base 52-card deck selected. Save to clear constructed swaps.");
  }

  function startNewConstructedDeck() {
    setSelectedConstructedDeckId("");
    setConstructedDeckName("Rumin Constructed Deck");
    setConstructedGeneralId("monti");
    setConstructedBoxId("classic");
    setConstructedFrontCardSlot(null);
    setConstructedFactionId("rumin");
    setConstructedQuantities({});
    setConstructedSuitChoices({});
    setConstructedVariantSelections({});
    setConstructedSaveMessage("");
  }

  async function runDeckAction(deckId, action) {
    setConstructedSaveMessage("");
    try {
      const deck = await onDeckAction(deckId, action);
      if (action === "duplicate" && deck?.format === "constructed") setSelectedConstructedDeckId(deck.id);
      if (action === "archive" && selectedConstructedDeckId === deckId) setSelectedConstructedDeckId("");
      setConstructedSaveMessage(action === "activate" ? "Active deck updated." : `Deck ${action} complete.`);
    } catch (actionError) {
      setConstructedSaveMessage(actionError.message || "Could not update deck.");
    }
  }

  async function renameDeck(deckId, name) {
    const deck = await onDeckAction(deckId, "rename", { name });
    setConstructedSaveMessage("Deck name saved.");
    return deck;
  }

  return (
    <MenuCard className="collection-workspace" title="Collection Workshop">
      <div className="app-layout-53">
        {collectionView !== "decks" && <div className="collection-summary-bar">
          <div className="collection-summary-stat"><span>Gameplay copies earned</span><strong>{ownedTotal}</strong></div>
          <div className="collection-summary-stat"><span>Collector variants</span><strong>{collectorVariantTotal}</strong></div>
          <div className="collection-summary-stat"><span>Credits ready</span><strong>{packCredits}</strong></div>
          <div className="collection-summary-note"><span>Fair-play split</span>Every account starts with three free animated collector styles. Campaign credits unlock gameplay; collector styles never change cards, copies, values, or abilities.</div>
        </div>}
        {hasUnsavedDeck && <p className="cd-notice" role="status">Unsaved deck changes. Save in the Deck Editor before leaving this page.</p>}
        <div className="collection-view-tabs" role="tablist" aria-label="Collection views">
          {[["shop", "Shop"], ["packs", "Packs"], ["decks", "Decks"], ["catalog", "Cards"], ["collector", "Collector Styles"]].map(([viewId, label]) => (
            <button key={viewId} type="button" role="tab" aria-selected={collectionView === viewId} onClick={() => setCollectionView(viewId)}>{label}</button>
          ))}
        </div>
        {collectionView === "shop" && <Suspense fallback={<p className="economy-sign-in">Loading shop…<progress className="sf-load-bar" aria-label="Loading shop" /></p>}><EconomyShop deckStore={deckStore} economy={account?.economy} pending={economyPending} onBuyGameplayPack={onBuyGameplayPack} onBuyTimetwisters={onBuyTimetwisters} /></Suspense>}
        {collectionView === "packs" && <>
        <div className="collection-view-heading">
          <div><h3>Earned Gameplay Packs</h3><p>Spend campaign credits on all-faction or seeded faction packs. These are the packs that unlock playable cards.</p></div>
          <strong className="app-layout-54">{packCredits} credit{packCredits === 1 ? "" : "s"} ready</strong>
        </div>
        <PackPacingPicker value={packPacing} onChange={setPackPacing} />
        {boosters.length > 0 && (
          <div className="booster-pack-grid">
            {boosters.map((booster) => (
              <BoosterPackTile
                key={booster.id}
                booster={booster}
                collectorPack={collectorPacks.find((pack) => pack.factionId === booster.factionId)}
                opening={openingPackId === booster.id}
                canOpen={packCredits > 0 && !openingPackId}
                onOpen={onOpenPack}
                onBuyPack={onBuyPack}
              />
            ))}
          </div>
        )}
        <details className="cd-collector-store"><summary>Browse optional collector packs</summary>
        <div className="collection-view-heading">
          <div><h3>Buy Collector Packs</h3><p>Choose Set 1 or Set 2 for animated styles. Purchases never change ranked power.</p></div>
          <strong style={{ color: checkoutConfigured ? "#86efac" : "#fca5a5" }}>{checkoutConfigured ? "Checkout connected" : "Checkout pending"}</strong>
        </div>
        {collectorSetPacks.length > 0 && <Suspense fallback={null}><div className="booster-pack-grid">
          {collectorSetPacks.map((product) => <CollectorSetPackTile key={product.id} product={product} checkoutConfigured={checkoutConfigured} onBuyPack={onBuyPack} />)}
        </div></Suspense>}
        </details>
        </>}
        {lastOpenedPack?.length > 0 && <PackOpening cards={lastOpenedPack} pacing={packPacing} autoPlay={lastOpenedPack !== initialOpenedPack.current} visible={collectionView === "packs"} />}
        {collectionView === "decks" && <>
        <div className="deck-workspace-header" inert={constructedSaving}>
        <div className="deck-workspace-nav">
          <select aria-label="Saved deck" disabled={constructedSaving} value={selectedConstructedDeckId} onChange={(event) => { if (event.target.value) setSelectedConstructedDeckId(event.target.value); else startNewConstructedDeck(); }}>
            <option value="">New deck</option>
            {(deckLibrary.decks || []).filter((deck) => deck.format === "constructed" && !deck.archived).map((deck) => <option key={deck.id} value={deck.id}>{deck.name}</option>)}
          </select>
          <button type="button" disabled={constructedSaving} onClick={startNewConstructedDeck}>New deck</button>
        </div>
        <details className="deck-library-drawer"><summary>Manage saved decks ({(deckLibrary.decks || []).filter((deck) => !deck.archived).length})</summary>
          <DeckLibraryPanel library={deckLibrary} selectedDeckId={selectedConstructedDeckId} collectorCatalog={collectorCatalog} catalog={catalog}
            onSelect={(deck) => setSelectedConstructedDeckId(deck.id)} onNew={startNewConstructedDeck} onAction={runDeckAction} onRename={renameDeck} onOpenMatch={onOpenMatch} />
        </details>
        </div>
        <label className="deck-product-setting">Card access<select aria-label="Deck card access" disabled={constructedSaving} value={constructedAccess} onChange={event => setConstructedAccess(event.target.value)}><option value="competitive">All legal cards · ranked and constructed events</option><option value="earned">Earned cards · casual and campaign too</option></select></label>
        <p>Gameplay access never unlocks paid printings. Draft and Sealed retain their generated pools.</p>
        <label className="deck-product-setting">Deck card back<select aria-label="Deck card back" disabled={constructedSaving} value={constructedBack} onChange={event => setConstructedBack(event.target.value)}><option value="">Account selection</option>{(account.progression?.cosmetics?.unlockedCardBacks || ["classic"]).map(id => <option value={id} key={id}>{account.progression?.definitions?.cardBacks?.[id]?.name || id}</option>)}</select></label>
        <DeckWorkshop
          key={selectedConstructedDeckId || "new-deck"}
          pending={constructedSaving}
          name={constructedDeckName} factionId={constructedFactionId}
          savedName={savedConstructedDeck?.name} onRename={(name) => renameDeck(selectedConstructedDeckId, name)}
          factions={Object.entries(PACK_THEMES).map(([id, theme]) => ({ id, ...theme }))}
          renderRules={(card) => <CardRulesDetails card={card} />}
          loadoutPicker={<FactionLoadoutPicker factions={deckRules.factions} factionId={constructedFactionId} generalId={constructedGeneralId} showFaction={false} onChange={(_, generalId) => { setConstructedGeneralId(generalId); setConstructedSaveMessage(""); }} />}
          cards={constructedCatalogCards} owned={constructedAccess === "competitive" ? Object.fromEntries(constructedCatalogCards.map(card => [card.id, 1])) : cardsOwned}
          quantities={constructedQuantities} suitChoices={constructedSuitChoices}
          variantsByCard={availableVariantsByGameplayCard} variantSelections={constructedVariantSelections}
          boxId={constructedBoxId} saved={!!selectedConstructedDeckId}
          frontCardSlot={constructedFrontCardSlot}
          versionCount={selectedConstructedRecord?.versions?.length || 0}
          message={constructedSaveMessage} invalid={!!constructedCurveWarning || !!constructedSlotWarning}
          onNameChange={(name) => { setConstructedDeckName(name); setConstructedSaveMessage(""); }}
          onFactionChange={(factionId) => { setConstructedFactionId(factionId); setConstructedGeneralId(deckRules.factions?.find((entry) => entry.id === factionId)?.general?.id || null); setConstructedQuantities({}); setConstructedSuitChoices({}); setConstructedVariantSelections({}); setConstructedFrontCardSlot(null); setConstructedSaveMessage(""); }}
          onReplacementChange={({ quantities, suitChoices }) => { setConstructedQuantities(quantities); setConstructedSuitChoices(suitChoices); setConstructedSaveMessage(""); }}
          onVariantChange={(cardId, variantId) => { setConstructedVariantSelections((current) => ({ ...current, [cardId]: variantId })); setConstructedSaveMessage(""); }}
          onBoxChange={(boxId) => { setConstructedBoxId(boxId); setConstructedSaveMessage(""); }}
          onFrontCardChange={(slot) => { setConstructedFrontCardSlot(slot); setConstructedSaveMessage(""); }}
          onSave={saveConstructedDeck} onReset={clearConstructedDeck} onRestore={loadSavedConstructedDeck}
        />
        </>}
        {collectionView === "catalog" && <div>
          <div className="collection-view-heading app-layout-55" >
            <div>
              <h3>Card Catalog</h3>
              <div className="app-layout-56">Gameplay earned: {ownedUniqueCount}/{allCatalogCards.length} definitions ({ownedPercent}%). Collector variants are tracked separately.</div>
            </div>
            <div className="app-layout-57">
              <input
                value={catalogSearch}
                onChange={(event) => setCatalogSearch(event.target.value)}
                placeholder="Search cards"
                className="app-layout-58"
              />
              <select value={catalogFactionFilter} onChange={(event) => setCatalogFactionFilter(event.target.value)} className="app-layout-59">
                <option value="all">All factions</option>
                {Object.entries(PACK_THEMES).map(([factionId, theme]) => <option key={factionId} value={factionId}>{theme.name}</option>)}
              </select>
              <select value={catalogRarityFilter} onChange={(event) => setCatalogRarityFilter(event.target.value)} className="app-layout-59">
                <option value="all">All rarities</option>
                {Object.entries(RARITY_STYLES).map(([rarity, style]) => <option key={rarity} value={rarity}>{style.label}</option>)}
              </select>
              <label className="app-layout-60">
                <input type="checkbox" checked={catalogOwnedOnly} onChange={(event) => setCatalogOwnedOnly(event.target.checked)} />
                Earned only
              </label>
            </div>
          </div>
          <CardArtInspector
            card={inspectedCatalogCard}
            collectorCatalog={collectorCatalog}
            selectedVariantId={inspectedCatalogCard?.defaultVariantId}
            owned={Number(cardsOwned[inspectedCatalogCard?.id] || 0)}
            compact
          />
          <div className="app-layout-61">
            {filteredCatalogCards.length === 0 && (
              <div className="app-layout-62">No cards match those filters.</div>
            )}
            {filteredCatalogCards.map((card) => {
              const rarity = RARITY_STYLES[card.rarity] || RARITY_STYLES.common;
              const count = cardsOwned[card.id] || 0;
              const collectorCount = (collectorCatalog || [])
                .filter((variant) => variant.gameplayCardId === card.id && (variant.paid || variant.entitlementRequired))
                .reduce((sum, variant) => sum + Number(collectorOwnership[variant.variantId] || 0), 0);
              const art = resolveVisualAsset(getCardIllustration(card, findCollectorVariant(card.id, collectorCatalog, card.defaultVariantId)?.art));
              return (
                <button type="button" className="catalog-card-tile" onClick={() => setInspectedCatalogCardId(card.id)} aria-pressed={inspectedCatalogCard?.id === card.id} key={card.id} style={{ "--rarity-border": rarity.border, opacity: count > 0 ? 1 : 0.72 }}>
                  <SpecialCardFace card={card} art={art} />
                  <div className="catalog-card-copy">
                  <div className="app-layout-63">
                    <strong style={{ color: rarity.color }}>{card.name}</strong>
                    <span className="app-layout-64">gameplay x{count}</span>
                  </div>
                  <div className="app-layout-65">{factionName(card.factionId)} - {rarity.label} {card.type} - {getCardRank(card)}{getSuitSymbol(card.suit)}</div>
                  <div className="app-layout-66">{card.text}</div>
                  <div className="app-layout-67">Collector variants owned: {collectorCount}. Cosmetic only.</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        }
        {collectionView === "collector" && <div className="collector-library">
          <div className="collection-view-heading">
            <div>
              <h3>Collector Styles</h3>
              <p>Card presentations you own. Styles are visible here even when their gameplay card has not been earned.</p>
            </div>
            <label className="collection-search-field">
              <span>Search collection</span>
              <input
                type="search"
                value={collectorSearch}
                onChange={(event) => setCollectorSearch(event.target.value)}
                placeholder="Name, faction, type, or finish"
              />
            </label>
          </div>
          {inspectedCollectorEntry && <CardArtInspector
            card={inspectedCollectorEntry.card}
            collectorCatalog={collectorCatalog}
            selectedVariantId={inspectedCollectorEntry.variant.variantId}
            owned={Number(cardsOwned[inspectedCollectorEntry.card.id] || 0)}
            compact
          />}
          <div className="collector-library-grid">
            {ownedCollectorVariants.length === 0 && <div className="collector-library-empty">No collector styles match that search.</div>}
            {ownedCollectorVariants.map(({ variant, card }) => {
              const gameplayCopies = Number(cardsOwned[card.id] || 0);
              return <button
                type="button"
                className="collector-library-card"
                aria-pressed={inspectedCollectorEntry?.variant.variantId === variant.variantId}
                onClick={() => setInspectedCollectorVariantId(variant.variantId)}
                key={variant.variantId}
              >
                <SpecialCardFace card={card} art={variant.art} presentation={variant} />
                <span>{factionName(card.factionId)}</span>
                <strong>{card.name}</strong>
                <small>{variant.finish || "collector"} · {gameplayCopies > 0 ? `${gameplayCopies} gameplay cop${gameplayCopies === 1 ? "y" : "ies"}` : "style owned · gameplay card locked"}</small>
              </button>;
            })}
          </div>
        </div>}
      </div>
    </MenuCard>
  );
}

export function DraftCardTile({ card, selected = false, disabled = false, onClick, onInspect, actionLabel = "Pick" }) {
  const rarity = RARITY_STYLES[card.rarity] || RARITY_STYLES.common;
  const theme = PACK_THEMES[card.factionId] || PACK_THEMES.rumin;
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => onInspect?.(card)}
      onFocus={() => onInspect?.(card)}
      aria-disabled={disabled}
      aria-pressed={selected}
      aria-label={`${selected ? "Remove" : actionLabel} ${card.name}`}
      className={`limited-card-tile${selected ? " is-in-deck" : ""}`}
      style={{
        "--limited-accent": theme.accent,
        "--limited-glow": theme.glow,
        "--limited-rarity": rarity.border
      }}
    >
      <span className="limited-card-art">
        <SpecialCardFace card={card} />
      </span>
      <span className="limited-card-copy">
        <strong style={{ color: rarity.color }}>{card.name}</strong>
        <span>{theme.name} · {rarity.label} · {getCardRank(card)}{getSuitSymbol(card.suit)}</span>
      </span>
      <span className="limited-card-action">{selected ? "✓ In deck" : actionLabel}</span>
    </button>
  );
}

function limitedDeckSourceLabel(draftType) {
  if (draftType === "sealed") return "Sealed";
  return draftType === "bot" ? "Bot Draft" : "Live Draft";
}

function FriendsPanel({
  account,
  friendsData,
  selectedFriendId,
  friendName,
  messageText,
  error,
  onSelectFriend,
  onFriendNameChange,
  onMessageTextChange,
  onAddFriend,
  onRemoveFriend,
  onSendMessage,
  onChallengeFriend,
  onJoinChallenge,
  onUpdateChallenge,
  onRefresh,
  unreadCounts = {},
  unreadTotal = 0,
  view = "all"
}) {
  const selectedView = view || "friends";
  const showAll = selectedView === "all";
  const showAdd = showAll || selectedView === "friends";
  const showMessages = showAll || selectedView === "messages";
  const showOutgoing = showAll || selectedView === "challenges";
  const showRoster = selectedView !== "invitations";
  const showChallenge = showAll || selectedView === "friends" || selectedView === "challenges";
  const sectionTitle = ({ messages: "Messages", challenges: "Challenges", invitations: "Invitations" })[selectedView] || "Friends";
  if (!account) {
    return (
      <MenuCard title={sectionTitle}>
        <p className="app-layout-52">Sign in to {selectedView === "invitations" ? "review invitations" : selectedView === "challenges" ? "challenge a friend" : selectedView === "messages" ? "read and send messages" : "add friends and keep in touch"}.</p>
      </MenuCard>
    );
  }

  const friends = friendsData.friends || [];
  const messages = friendsData.messages || [];
  const challenges = friendsData.challenges || [];
  const incomingChallenges = challenges.filter((challenge) => challenge.toId === account.id && challenge.status === "pending");
  const outgoingChallenges = challenges.filter((challenge) => challenge.fromId === account.id && challenge.status === "pending");
  const selectedFriend = friends.find((friend) => friend.id === selectedFriendId) || null;
  const selectedMessages = selectedFriend
    ? messages.filter((message) => message.fromId === selectedFriend.id || message.toId === selectedFriend.id)
    : [];

  return (
    <MenuCard className="friends-panel" title={showMessages && unreadTotal > 0 ? `${sectionTitle} (${unreadTotal} unread)` : sectionTitle}>
      {error && <div className="app-layout-69" role="alert">{error}</div>}
      {showAll && incomingChallenges.map((challenge) => (
        <div key={challenge.id} className="friend-challenge-alert">
          <strong>{challenge.fromName} challenged you</strong>
          <div className="app-layout-70">Faction Duel · room {challenge.roomCode}</div>
          <MenuButton onClick={() => onJoinChallenge(challenge)} style={{ marginRight: 7 }}>Join Table</MenuButton>
          <MenuButton variant="secondary" onClick={() => onUpdateChallenge(challenge.id, "decline")}>Decline</MenuButton>
        </div>
      ))}
      {selectedView === "invitations" && <p role="status">{incomingChallenges.length ? `${incomingChallenges.length} pending invitation${incomingChallenges.length === 1 ? "" : "s"}. Use the invitation controls above to join or decline.` : "You have no pending invitations."}</p>}
      {showOutgoing && outgoingChallenges.length > 0 && (
        <div className="app-layout-71">
          Waiting on {outgoingChallenges.map((challenge) => challenge.toName).join(", ")}.
        </div>
      )}
      {selectedView === "challenges" && outgoingChallenges.length === 0 && <p>No outgoing challenges. Choose a friend to create a private duel and send an invitation.</p>}
      {!showAdd && <MenuButton variant="secondary" onClick={onRefresh}>Refresh {sectionTitle}</MenuButton>}
      {showAdd && <form
        className="friend-add-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (friendName.trim()) onAddFriend();
        }}
      >
        <input value={friendName} onChange={(e) => onFriendNameChange(e.target.value)} aria-label="Friend account name" placeholder="Friend account name" style={{ ...MENU_THEME.input, flex: "1 1 190px" }} />
        <MenuButton type="submit" disabled={!friendName.trim()}>Add Friend</MenuButton>
        <MenuButton variant="secondary" onClick={onRefresh}>Refresh Friends</MenuButton>
      </form>}
      {showRoster && (friends.length === 0 ? (
        <div className="friends-empty-state">
          <strong>Your table is quiet.</strong>
          <span>{showAdd ? "Add a player by account name to start a conversation or challenge." : "Open Friends to add a player, then return here."}</span>
        </div>
      ) : (
        <div className={`friends-workspace${showMessages ? "" : " is-actions-only"}`}>
          <nav className="friend-contact-list" aria-label="Friends">
            {friends.map((friend) => {
              const selected = selectedFriend?.id === friend.id;
              const unreadCount = unreadCounts[friend.id] || 0;
              return (
                <button
                  key={friend.id}
                  type="button"
                  className={selected ? "is-selected" : ""}
                  aria-current={selected ? "true" : undefined}
                  onClick={() => onSelectFriend(friend.id, { markRead: showMessages })}
                >
                  <PlayerAvatar subject={friend} name={friend.name} serverUrl={SOCKET_URL} size="small" decorative className="friend-avatar" />
                  <span className="friend-contact-copy"><strong>{friend.name}</strong><small>{showMessages ? (selected ? "Conversation open" : "Open messages") : selectedView === "challenges" ? (selected ? "Selected for a duel" : "Choose for a private duel") : (selected ? "Friend selected" : "View friend actions")}</small></span>
                  {unreadCount > 0 && <span className="friend-unread-count">{unreadCount}</span>}
                </button>
              );
            })}
          </nav>
          <section className={`friend-conversation${showMessages ? "" : " is-actions-only"}`} aria-label={selectedFriend ? `${showMessages ? "Conversation with" : "Actions for"} ${selectedFriend.name}` : "Choose a friend"}>
            {selectedFriend ? (
              <>
                <div className="friend-conversation-header">
                  <div><span>At the table with</span><strong>{selectedFriend.name}</strong></div>
                  {(showChallenge || showAdd) && <div className="friend-conversation-actions">
                    {showChallenge && <MenuButton onClick={() => onChallengeFriend(selectedFriend.id)}>Create Duel & Invite</MenuButton>}
                    {showAdd && <button type="button" onClick={() => onRemoveFriend(selectedFriend.id)} className="friend-remove-button">Remove Friend</button>}
                  </div>}
                </div>
                {showChallenge && <p className="friend-action-description">Create Duel & Invite opens a private two-player room and sends {selectedFriend.name} an invitation.</p>}
                {showMessages && <><div className="friend-message-history" aria-live="polite">
                  {selectedMessages.length === 0 && <div className="friend-message-empty"><strong>No messages yet.</strong><span>Say hello or send a challenge to begin.</span></div>}
                  {selectedMessages.map((message) => {
                    const sentByMe = message.fromId === account.id;
                    return (
                      <div key={message.id} className={`friend-message${sentByMe ? " is-mine" : ""}`}>
                        <div><span>{message.fromName}</span><p>{message.text}</p></div>
                      </div>
                    );
                  })}
                </div>
                <form
                  className="friend-message-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (messageText.trim()) onSendMessage(selectedFriend.id);
                  }}
                >
                  <input
                    value={messageText}
                    onChange={(e) => onMessageTextChange(e.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" || !messageText.trim()) return;
                      event.preventDefault();
                      onSendMessage(selectedFriend.id);
                    }}
                    placeholder={`Message ${selectedFriend.name}`}
                    aria-label={`Message ${selectedFriend.name}`}
                    maxLength={500}
                    style={MENU_THEME.input}
                  />
                  <MenuButton type="submit" disabled={!messageText.trim()}>Send</MenuButton>
                </form></>}
              </>
            ) : (
              <div className="friend-conversation-placeholder"><strong>Choose a friend</strong><span>{showMessages ? "Read your conversation and send a message." : selectedView === "challenges" ? "Create a private duel and send them an invitation." : "Manage this friendship or create a private duel."}</span></div>
            )}
          </section>
        </div>
      ))}
    </MenuCard>
  );
}

function StatusPill({ label, value, bg = "#f3f4f6" }) {
  const lightSurface = bg === "white" || bg === "#fff" || bg === "#f3f4f6";
  return (
    <div style={{ padding: "7px 9px", borderRadius: 6, background: lightSurface ? "linear-gradient(180deg, rgba(255, 246, 224, 0.96), rgba(218, 183, 134, 0.92))" : bg, border: "1px solid rgba(205,154,86,0.34)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}>
      <div style={{ fontSize: 11, color: lightSurface ? "#6b3f17" : TABLETOP_THEME.muted }}>{label}</div>
      <div style={{ fontWeight: "bold", marginTop: 2, fontSize: 13, color: lightSurface ? "#1f130a" : TABLETOP_THEME.text }}>{value}</div>
    </div>
  );
}

function HelperText({ enabled, children }) {
  if (!enabled || !children) return null;
  return <div className="helper-text app-layout-72" >{children}</div>;
}

function HelperToggle({ enabled, onToggle, light = false }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title="Toggle helper labels"
      style={{
        border: `1px solid ${enabled ? "#facc15" : light ? "rgba(255,255,255,0.3)" : "#94a3b8"}`,
        borderRadius: 7,
        background: enabled ? "#facc15" : light ? "rgba(15,23,42,0.72)" : "#fff",
        color: enabled ? "#111827" : light ? "#e5e7eb" : "#334155",
        padding: "6px 9px",
        fontSize: 12,
        fontWeight: 800,
        cursor: "pointer"
      }}
    >
      Hints {enabled ? "On" : "Off"}
    </button>
  );
}

function QuickActionButton({ children, className = "", disabled = false, reason = "", title = "", ...props }) {
  const helpTitle = reason || title;
  return (
    <button
      {...props}
      className={`quick-action-button ${className}`.trim()}
      disabled={disabled}
      title={helpTitle}
      aria-label={helpTitle ? `${children}: ${helpTitle}` : undefined}
    >
      {children}
    </button>
  );
}

function LobbySeatGrid({ lobby }) {
  useBrandPreview();
  const playerNumbers = Object.keys(lobby?.players || {}).map(Number).sort((a, b) => a - b);
  return (
    <div className="app-layout-73">
      {playerNumbers.map((playerNum) => {
        const seat = lobby.players[playerNum];
        const faction = (lobby.factions || []).find((entry) => entry.id === seat.factionId);
        const theme = getFactionTheme(seat.factionId);
        const occupied = !!seat.connected || !!seat.accountName;
        return (
          <div key={playerNum} style={{ border: `2px solid ${occupied ? theme.border : "rgba(148,163,184,0.45)"}`, borderRadius: 8, padding: 10, background: occupied ? "rgba(255,255,255,0.94)" : "rgba(15,23,42,0.28)", color: occupied ? "#111827" : "#bfdbfe", minHeight: 96 }}>
            <div className="app-layout-74">
              <strong style={{ color: occupied ? theme.primary : "#e5e7eb" }}>Seat {playerNum}</strong>
              <span style={{ fontSize: 11, fontWeight: "bold", color: seat.connected ? "#166534" : "#991b1b" }}>{seat.connected ? "Connected" : "Open"}</span>
            </div>
            <div className="app-layout-75">{seat.accountName || "Waiting for player"}</div>
            <div className="app-layout-76">{faction?.name || (lobby.gameMode === "basic" ? brandText("Basic SuitFire", "Basic Gauntlet") : "No faction selected")}</div>
            <div style={{ fontSize: 12, marginTop: 4, color: seat.readyToStart ? "#166534" : occupied ? "#92400e" : "#94a3b8" }}>{seat.readyToStart ? "Ready" : occupied ? "Not ready" : "Empty"}</div>
          </div>
        );
      })}
    </div>
  );
}

export function getCombatSummaries(game) {
  const hand = (game.handAttacks || []).map((attack) => ({
    id: attack.id,
    laneLabel: "Hand",
    attacker: attack.player,
    defender: attack.targetPlayer || (attack.player === 1 ? 2 : 1),
    card: attack.card,
    attackValue: attack.effectiveValue || 0,
    blockValue: (attack.block || []).reduce((sum, block) => sum + (block.effectiveValue || 0), 0),
    payment: attack.payment || null,
    blocks: attack.block || []
  }));
  const lanes = (game.lanes || [])
    .map((lane, laneIndex) => lane.attack ? ({
      id: lane.attack.id || `lane-${laneIndex}`,
      laneLabel: `Lane ${laneIndex + 1}`,
      attacker: lane.attack.player,
      defender: lane.attack.targetPlayer || (lane.attack.player === 1 ? 2 : 1),
      card: lane.attack.card,
      attackValue: lane.attack.effectiveValue || 0,
      blockValue: (lane.block || []).reduce((sum, block) => sum + (block.effectiveValue || 0), 0),
      payment: lane.attack.payment || null,
      blocks: lane.block || []
    }) : null)
    .filter(Boolean);
  return [...hand, ...lanes].map((summary) => ({ ...summary, projectedDamage: Math.max(0, summary.attackValue - summary.blockValue) }));
}

function formatCombatCards(cards) {
  if (!Array.isArray(cards) || cards.length === 0) return "none";
  return cards.map(getCardShortLabel).join(", ");
}

export function CombatStrip({ game, perspectivePlayer, onInspect }) {
  const summaries = getCombatSummaries(game);
  if (summaries.length === 0) return null;

  return (
    <div className="combat-tableau" aria-label="Unresolved combat">
      {summaries.map((summary) => {
        const incoming = Number(summary.defender) === Number(perspectivePlayer);
        const attackerName = getGamePlayerName(game, summary.attacker);
        const defenderName = getGamePlayerName(game, summary.defender);
        const attackerFactionId = game.players?.[summary.attacker]?.faction?.id;
        const cardArt = getPlayingCardArtPath(summary.card, attackerFactionId);
        return (
          <div key={summary.id} className={`combat-scene${incoming ? " is-incoming" : " is-outgoing"}`}>
            <span className="combat-direction-badge">{incoming ? "Incoming" : "Your attack"}</span>
            <button type="button" className="combat-card" onClick={() => onInspect?.(summary.card)} title={`Inspect ${getCardShortLabel(summary.card)}`} aria-label={`Inspect attacking card ${getCardShortLabel(summary.card)}`}>
              {cardArt ? (
                <CollectorCardPresentation card={summary.card}><img src={resolveAssetPath(cardArt)} alt={getCardShortLabel(summary.card)} /></CollectorCardPresentation>
              ) : (
                <span className="combat-card-fallback"><strong>{getCardRank(summary.card)}</strong>{getSuitSymbol(summary.card?.suit)}</span>
              )}
            </button>
            <div className="combat-story">
              <span className="combat-kicker">{incoming ? "Defend yourself" : "Attack committed"}</span>
              <strong>{incoming ? `${attackerName} is attacking you` : `${attackerName} attacks ${defenderName}`}</strong>
              <span className="combat-card-summary">{summary.laneLabel} / {getCardShortLabel(summary.card)} / power {summary.attackValue}</span>
              <small>{summary.payment?.cards?.length ? `Fueled by ${formatCombatCards(summary.payment.cards)}` : "No payment cards revealed"}</small>
            </div>
            <div className="combat-arrow" aria-hidden="true"><span>{"\u2694"}</span><i /></div>
            <div className="combat-impact">
              <span>{summary.blocks.length > 0 ? "Combat total" : "Unblocked so far"}</span>
              <div className="combat-math" aria-label={`${summary.attackValue} attack minus ${summary.blockValue} block equals ${summary.projectedDamage} projected damage`}>
                <b><small>Attack</small>{summary.attackValue}</b>
                <i aria-hidden="true">−</i>
                <b><small>Block</small>{summary.blockValue}</b>
                <i aria-hidden="true">=</i>
                <b className={summary.projectedDamage > 0 ? "has-damage" : "is-stopped"}><small>Damage</small>{summary.projectedDamage}</b>
              </div>
              <small className="combat-result-copy">{summary.projectedDamage === 0 ? "Attack fully stopped" : `${summary.projectedDamage} life at risk${incoming ? " for you" : ""}`}</small>
              {summary.blocks.length > 0 && (
                <div className="combat-block-cards" aria-label="Blocking cards">
                  {summary.blocks.map((block, blockIndex) => (
                    <button key={`${block.card?.id || blockIndex}-${blockIndex}`} type="button" onClick={() => onInspect?.(block.card)} title={`Inspect blocker ${getCardShortLabel(block.card)}`}>
                      <span className="combat-block-rank" aria-hidden="true">{getCardRank(block.card)}{getSuitSymbol(block.card?.suit)}</span>
                      <span>Blocker</span>
                      <strong>{getCardShortLabel(block.card)}</strong>
                      <em>{block.effectiveValue || 0}</em>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function roomJoinUrl(code) {
  const baseUrl = PUBLIC_GAME_URL.replace(/\/$/, "");
  return code ? `${baseUrl}?join=${encodeURIComponent(code)}` : baseUrl;
}

function RoomCodeDisplay({ code, roleLabel, onCopy, color = "#555" }) {
  if (!code) return null;

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap", justifyContent: "flex-end", color }}>
      <span>Room</span>
      <input
        readOnly
        value={code}
        aria-label="Room code"
        onFocus={(event) => event.target.select()}
        className="app-layout-80"
      />
      <button
        type="button"
        onClick={() => onCopy(code, "code")}
        className="app-layout-81"
      >
        Copy
      </button>
      <button
        type="button"
        onClick={() => onCopy(code, "link")}
        className="app-layout-81"
      >
        Copy Link
      </button>
      <span>| {roleLabel}</span>
    </div>
  );
}

function ShareGameQrCard() {
  useBrandPreview();
  const [copied, setCopied] = useState(false);
  const gameUrl = PUBLIC_GAME_URL.replace(/\/$/, "");
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&data=${encodeURIComponent(gameUrl)}`;

  async function copyGameUrl() {
    try {
      await navigator.clipboard.writeText(gameUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <MenuCard title="Share Game">
      <div className="app-layout-82">
        <a href={gameUrl} target="_blank" rel="noreferrer" aria-label={brandText("Open SuitFire", "Open Gauntlet Online")}>
          <img
            loading="lazy"
            src={qrUrl}
            alt={brandText("QR code for SuitFire", "QR code for Gauntlet Online")}
            width="96"
            height="96"
            className="app-layout-83"
          />
        </a>
        <div className="app-layout-84">
          <p className="app-layout-85">{brandText("Scan to open SuitFire on another device.", "Scan to open Gauntlet Online on another device.")}</p>
          <input
            readOnly
            value={gameUrl}
            aria-label={brandText("SuitFire site link", "Gauntlet Online site link")}
            onFocus={(event) => event.target.select()}
            style={{ ...MENU_THEME.input, width: "100%", boxSizing: "border-box", marginBottom: 8, fontSize: 12 }}
          />
          <MenuButton variant="secondary" onClick={copyGameUrl}>{copied ? "Copied" : "Copy Link"}</MenuButton>
        </div>
      </div>
    </MenuCard>
  );
}

function FactionFeature({ title, feature, theme, factionId }) {
  if (!feature) return null;
  const image = getFactionAsset(factionId, feature.image);
  return (
    <div className="faction-feature" style={{ borderColor: theme.border }}>
      {image ? (
        <img src={resolveAssetPath(image)} alt="" className="faction-feature-image" style={{ borderColor: theme.border }} />
      ) : (
        <div className="faction-feature-image" style={{ borderColor: theme.border, background: theme.light }} />
      )}
      <div className="faction-feature-copy">
        <span>{title}</span>
        <strong>{feature.name}</strong>
        <p>{feature.text}</p>
      </div>
    </div>
  );
}

function CompactPowerCard({ title, feature, factionId, theme, expanded, onToggle, actions = [] }) {
  return (
    <div
      className={`compact-power-card${expanded ? " compact-power-card-active" : ""}`}
      style={{
        display: "grid",
        border: `2px solid ${expanded ? theme.primary : theme.border}`,
        borderRadius: 10,
        background: expanded
          ? `linear-gradient(135deg, ${theme.primary}33, rgba(255,247,220,0.96))`
          : "linear-gradient(135deg, rgba(255,247,220,0.96), rgba(93,58,29,0.2))",
        minWidth: 0,
        boxShadow: expanded ? `0 0 18px ${theme.primary}55, inset 0 0 0 1px rgba(255,255,255,0.28)` : undefined
      }}
    >
      <button type="button" className="compact-power-select" onClick={onToggle}>
        <span className="compact-power-portrait" style={{ borderColor: theme.border }}>
          {feature?.image && <img src={resolveAssetPath(presentationArt(feature.image, { factionId, speaker: feature.name, surface: title === "City" ? "faction" : "portrait" }))} alt="" className="app-layout-5" />}
        </span>
        <span className="app-layout-86">
          <span style={{ display: "block", fontSize: 10, color: theme.primary, fontWeight: "bold", textTransform: "uppercase" }}>{title}</span>
          <span className="app-layout-87">{feature?.name || "None"}</span>
        </span>
      </button>
      {actions.length > 0 && (
        <div className="compact-power-actions">
          {actions.map((action) => (
            <button key={action.label} type="button" onClick={action.onClick} disabled={action.disabled} title={action.reason || action.label}>
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function LaneCardLabel({ label, card, hidden = false, onInspect }) {
  const displayLabel = hidden ? "Face-down" : card ? `${getCardShortLabel(card)}${card.tempBuff ? ` (+${card.tempBuff})` : ""}` : "Empty";
  return (
    <div className={`lane-card-line${hidden ? " is-hidden" : card ? " has-card" : " is-empty"}`} style={{ color: hidden ? "#f9fafb" : TABLETOP_THEME.text }}>
      <span>{label}</span>
      {!hidden && card && onInspect ? (
        <button type="button" className="lane-card-inspect" onClick={() => onInspect(card)} title={`Inspect ${getCardShortLabel(card)}`}>
          <strong>{displayLabel}</strong>
          <small>Tap to inspect</small>
        </button>
      ) : <strong>{displayLabel}</strong>}
    </div>
  );
}

function SmallCardToken({ card }) {
  const suitColor = isRedSuit(card?.suit) ? "#b91c1c" : "#111827";
  return (
    <div title={card?.name || getCardShortLabel(card)} className="app-layout-88">
      <strong style={{ color: suitColor, fontSize: 14 }}>{getCardRank(card)}</strong>
      <span style={{ color: suitColor, fontSize: 18, lineHeight: 1, textAlign: "center" }}>{getSuitSymbol(card?.suit)}</span>
      <span className="app-layout-89">{getCardNumericValue(card)}</span>
    </div>
  );
}

function PlayerInfoBox({ game, playerNum, perspectivePlayer, position = "top" }) {
  const infoPlayer = game.players?.[playerNum];
  if (!infoPlayer) return null;
  const theme = getFactionTheme(infoPlayer.faction?.id);
  const isSelf = playerNum === perspectivePlayer;
  const handCount = isSelf ? infoPlayer.hand?.length ?? 0 : infoPlayer.handCount ?? infoPlayer.hand?.length ?? 0;
  const connectionColor = infoPlayer.connected ? "#86efac" : "#fca5a5";
  const ccgText = infoPlayer.faction?.commander
    ? `${infoPlayer.faction.commander.name} / ${infoPlayer.faction.city?.name || "City"} / ${infoPlayer.faction.general?.name || "General"}`
    : infoPlayer.faction?.name || "Basic";

  return (
    <div
      className={`player-frame player-frame-${position}${isSelf ? " player-frame-self" : ""}`}
      style={{
        borderColor: theme.border,
        background: `linear-gradient(180deg, rgba(16,10,7,0.9), rgba(8,5,3,0.86)), linear-gradient(90deg, ${theme.primary}44, transparent)`,
        color: TABLETOP_THEME.text
      }}
    >
      <PlayerAvatar subject={infoPlayer} name={getGamePlayerName(game, playerNum)} serverUrl={SOCKET_URL} size="small" decorative />
      <div className="app-layout-84">
        <div className="app-layout-90">
          <strong className="app-layout-91">{getGamePlayerName(game, playerNum)}</strong>
          <span style={{ color: TABLETOP_THEME.muted, fontSize: 12 }}>P{playerNum}</span>
        </div>
        <div style={{ color: connectionColor, fontSize: 12, marginTop: 2 }}>{infoPlayer.connected ? "Connected" : "Disconnected"}</div>
      </div>
      <div className="player-frame-stats">
        <span title="Life total"><span className="player-stat-icon">♥</span>{infoPlayer.life}</span>
        <span title="Cards in hand"><span className="player-stat-icon">▰</span>{handCount}</span>
        <span className="player-ccg-summary" title={`CCG: ${ccgText}`}><span className="player-stat-icon">◆</span>{ccgText}</span>
      </div>
    </div>
  );
}

function PlayerFrameRow({ game, player, placement = "opponents" }) {
  const playerNumbers = Object.keys(game.players || {}).map(Number).sort((a, b) => a - b);
  const shownPlayers = placement === "self"
    ? playerNumbers.filter((p) => p === player)
    : playerNumbers.filter((p) => p !== player);
  const position = placement === "self" ? "bottom" : "top";

  return (
    <div className={`player-frame-row player-frame-row-${position}`}>
      {shownPlayers.map((p) => <PlayerInfoBox key={p} game={game} playerNum={p} perspectivePlayer={player} position={position} />)}
    </div>
  );
}

function OpponentIntelPanel({ game, player, showAbilities, onToggleAbilities }) {
  const opponentNumbers = Object.keys(game.players || {}).map(Number).filter((p) => p !== player).sort((a, b) => a - b);
  if (opponentNumbers.length === 0) return null;
  return (
    <SectionCard className="opponent-intel" borderColor="#334155" background="rgba(255,255,255,0.94)" style={{ padding: 8, marginBottom: 6 }}>
      <div className="app-layout-92">
        <h3 className="app-layout-93">Opponent Abilities</h3>
        <button onClick={onToggleAbilities} className="app-layout-94">{showAbilities ? "Hide Abilities" : "Show Abilities"}</button>
      </div>
      <div className="app-layout-95">
        {opponentNumbers.map((p) => {
          const opponent = game.players[p];
          const theme = getFactionTheme(opponent.faction.id);
          return (
            <div key={p} style={{ border: `1px solid ${theme.border}`, borderRadius: 8, background: theme.light, padding: 8, textAlign: "center" }}>
              <strong style={{ color: theme.primary, display: "block", marginBottom: showAbilities ? 8 : 0 }}>{opponent.accountName || opponent.faction?.name || `Player ${p}`}</strong>
              {showAbilities && (
                <div className="opponent-ability-grid app-layout-96" >
                  {["commander", "city", "general"].map((key) => opponent.faction?.[key] && (
                    <div key={key} style={{ border: `1px solid ${theme.border}`, borderRadius: 7, padding: 8, background: "rgba(255,255,255,0.72)", display: "grid", alignContent: "start", justifyItems: "center", textAlign: "center", minHeight: 92 }}>
                      {opponent.faction[key].image && (
                        <img src={opponent.faction[key].image} alt="" style={{ width: 34, height: 34, borderRadius: 5, objectFit: "cover", marginBottom: 5, border: `1px solid ${theme.border}` }} />
                      )}
                      <span className="app-layout-97">{key}</span>
                      <strong style={{ color: theme.primary, display: "block", lineHeight: 1.15 }}>{opponent.faction[key].name}</strong>
                      <div className="app-layout-98">{opponent.faction[key].text}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

function PaymentLogPanel({ game }) {
  const entries = (game.paymentLog || []).slice().reverse();
  if (entries.length === 0) return null;
  return (
    <div className="payment-log-panel" style={{ marginTop: 10, border: `1px solid ${TABLETOP_THEME.goldSoft}`, borderRadius: 6, background: "rgba(12,8,5,0.72)", padding: 8, minHeight: 0, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.04)" }}>
      <h3 style={{ margin: "0 0 6px 0", fontSize: 14, color: TABLETOP_THEME.text }}>Payments & Reveals</h3>
      <div className="payment-log-list app-layout-99" >
        {entries.map((entry) => (
          <div key={entry.id} style={{ borderTop: `1px solid ${TABLETOP_THEME.goldSoft}`, paddingTop: 6, fontSize: 12, color: TABLETOP_THEME.text }}>
            <strong>P{entry.player}</strong> {entry.label}
            {entry.cards?.length > 0 && <div className="app-layout-100">{entry.cards.map((card, idx) => <SmallCardToken key={card.id || idx} card={card} />)}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function getGamePlayerName(game, playerNum) {
  const name = game?.players?.[playerNum]?.accountName;
  return name || `Player ${playerNum}`;
}

function FactionChoiceCard({ faction, selected, onSelect }) {
  const theme = getFactionTheme(faction.id);
  const factionArt = resolveAssetPath(getFactionArtwork(faction.id, faction.cardImage) || "/assets/gauntlet/ui/faction-art-unavailable.svg");

  return (
    <div className={`faction-choice-card faction-${faction.id}${selected ? " is-selected" : ""}`} style={{ borderColor: selected ? theme.primary : theme.border, "--faction-accent": theme.primary }}>
      <div className="faction-choice-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(5,8,12,0.12), rgba(5,8,12,0.86)), url(${factionArt})` }}>
        <div>
          <span>Choose Your Command</span>
          <h3>{faction.name}</h3>
        </div>
        {selected && <strong className="faction-selected-mark">Selected</strong>}
      </div>
      <div className="faction-feature-grid">
        <FactionFeature title="Commander" feature={faction.commander} theme={theme} factionId={faction.id} />
        <FactionFeature title="City" feature={faction.city} theme={theme} factionId={faction.id} />
        <FactionFeature title="General" feature={faction.general} theme={theme} factionId={faction.id} />
      </div>
      <button className="faction-choice-action" onClick={() => onSelect(faction.id)}>{selected ? "Faction Selected" : `Choose ${faction.name}`}</button>
    </div>
  );
}

function RulebookPanel() {
  const ruleSections = [
    {
      title: "Setup",
      rules: [
        "Each player starts at 42 life and draws their opening hand.",
        "A random player starts with priority.",
        "Aces count as value 14."
      ]
    },
    {
      title: "Priority",
      rules: [
        "The player with priority may attack, activate abilities, or pass.",
        "After an attack, the defender gets priority to block or pass.",
        "No new attack can be declared while an attack or damage is unresolved."
      ]
    },
    {
      title: "Attacking",
      rules: [
        "To attack from hand, discard payment cards with total value at least the attacker's value.",
        "A face-down lane card may attack from its lane by paying its value from hand.",
        "After both players pass with pending attacks, damage resolves automatically."
      ]
    },
    {
      title: "Blocking",
      rules: [
        "Hand attacks may be blocked by one card from hand, paid for by other cards from hand.",
        "Lane attacks may only be blocked by the defender's face-down card in that same lane.",
        "Damage equals attack effective value minus total block effective value."
      ]
    },
    {
      title: "End Turn",
      rules: [
        "After damage resolves, priority returns to the defender of the most recent attack.",
        "When both players pass with no pending attacks, players place face-down cards lane by lane.",
        "After all lanes are handled, both players draw back to their starting hand size and priority changes players.",
        "Life totals are checked when both players pass to end active play, before lane placement begins."
      ]
    },
    {
      title: "Victory",
      rules: [
        "Reaching 0 or less life creates Defeat Pending; it does not eliminate a player immediately.",
        "Until both players pass, play continues normally: players may attack, block, activate abilities, and regain life.",
        "When both players pass to end active play, if either player has 0 or less life, the player with the higher life total wins.",
        "If both players are tied at the end-of-turn life check, the game is a draw.",
        "If both players still have life but neither has a combat card or faction action remaining, the game also ends in a draw."
      ]
    }
  ];

  return (
    <section className="field-rulebook-panel">
      <a className="card-keyword-link" href="/card-keywords.html" target="_blank" rel="noreferrer">Card keyword guide ↗</a>
      <section aria-label="Paid support rules">
        <h3>Support Zones in faction duels</h3>
        <p>Each of your three lanes has a Commitment Zone and a Support Zone. With open priority and no pending combat, select a non-Servitor from your hand, choose an available Support Zone, and discard other hand cards to pay its printed value after payment modifiers. Non-Servitors can also pay. A Support Zone is normally unavailable while occupied; a Rumin Armament may replace another Rumin Armament, and a Sheen Shelter may replace another Sheen Shelter.</p>
        <p><strong>Rumin Armaments:</strong> A face-up Armament remains in its lane's Support Zone and does not defend by itself. When a Servitor attacks or blocks from that same lane, you may activate a compatible ready Armament. A permanent Armament exhausts after use and readies when you next receive starting priority. Playing a new Armament into a lane replaces and discards the old Armament; Pilum Volley is the one-shot exception and discards after use.</p>
        <p><strong>Sheen Shelters:</strong> A Shelter enters its lane face up with Wilt 3 and does not defend by itself. At the start of its controller's turn it readies, then loses one Wilt; discard it when its last Wilt is removed. Verdant Canopy and Meditation Retreat exhaust when they aid a Servitor blocking from their lane. Playing a new Sheen Shelter into a lane replaces and discards the old one.</p>
        <p>Resolve its printed instructions and choices. One-shot cards leave after resolution; ongoing cards remain until their text removes them and cannot be replaced. Support cards cannot attack or block. Ordinary end-turn placement uses only Commitment Zones. Polea's printed free placement is a separate exception. Older matches keep their original rules.</p>
      </section>
      <img
        className="field-rulebook-art"
        src={resolveAssetPath("/assets/gauntlet/field-rulebook.png")}
        alt="Legacy Gauntlet Online Field Rulebook covering setup, priority, attacking, blocking, end turn, and victory rules."
        loading="lazy"
        decoding="async"
      />
      <details className="field-rulebook-transcript">
        <summary>Read text version</summary>
        <div className="field-rulebook-grid">
          {ruleSections.map((section) => (
            <div key={section.title}>
              <h3>{section.title}</h3>
              <ul>
                {section.rules.map((rule) => <li key={rule}>{rule}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}

function TutorialScreen({ embedded = false, onBack, onPlayBasicAi, onPlayFactionAi, canPlayAsPlayer }) {
  useBrandPreview();
  const lessons = [
    {
      title: "1. Read Priority",
      text: "Only the player with priority can start an attack, use an available faction ability, or pass. If combat is unresolved, finish blocking and damage before starting another attack."
    },
    {
      title: "2. Attack From Hand",
      text: "Choose Attack from Hand, pick an attacking card, then select payment cards from your hand. Your payment total must be at least the attacker's value."
    },
    {
      title: "3. Defend or Take Damage",
      text: "After an attack, the defender gets priority. Block by selecting blocker cards and enough payment, or pass to move toward damage."
    },
    {
      title: "4. Resolve Damage",
      text: "When both players pass with pending attacks, damage resolves automatically. Damage is the attack value minus block value. Fully blocked attacks deal no damage."
    },
    {
      title: "5. Use Lanes",
      text: "Face-down lane cards are hidden from the opponent. Lane attacks can only be blocked by the defender's face-down card in that same lane."
    },
    {
      title: "6. End the Turn",
      text: "When both players pass with no pending attacks, life totals are checked. Reaching 0 or less life before then means Defeat Pending, so you may still attack, block, use abilities, or heal. If play continues, players place face-down lane cards lane by lane, then draw back to their starting hand size."
    },
    {
      title: "7. Pick a Learning Mode",
      text: brandText("Basic Mode removes faction powers so you can learn the core SuitFire loop. Faction Mode adds commander, city, and general effects.", "Basic Mode removes faction powers so you can learn the core Gauntlet loop. Faction Mode adds commander, city, and general effects.")
    }
  ];

  return (
    <div className={embedded ? "cd-tutorial-experience" : "tutorial-page menu-page area-journey"}>
      <div className={embedded ? "tutorial-frame" : "tutorial-frame menu-frame"}>
        <header className="tutorial-header" style={{ "--journey-art": `url("${resolveVisualAsset(TUTORIAL_ART)}")` }}>
          <div>
            <div className="tutorial-kicker">Training Protocol</div>
            <h1>{brandText("Learn SuitFire", "Learn Gauntlet")}</h1>
            <p>Follow the rhythm of one complete turn, then practice it against Training AI.</p>
          </div>
          <MenuButton variant="secondary" onClick={onBack}>Main Menu</MenuButton>
        </header>
        <div className="tutorial-layout">
          <section className="tutorial-sequence" aria-labelledby="tutorial-sequence-heading">
            <div className="tutorial-section-heading">
              <span>Core match loop</span>
              <h2 id="tutorial-sequence-heading">One turn, seven decisions</h2>
            </div>
            <div className="tutorial-step-grid">
              {lessons.map((lesson, index) => (
                <article className="tutorial-step" key={lesson.title}>
                  <span className="tutorial-step-number">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{lesson.title.replace(/^\d+\.\s*/, "")}</h3>
                    <p>{lesson.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
          <aside className="tutorial-practice-panel">
            <div className="tutorial-card-fan" aria-hidden="true">
              {["rumin-7-hearts.webp", "sheen-q-spades.webp", "frumo-a-clubs.webp"].map((cardName) => {
                const [factionId, rank, file] = cardName.split("-");
                const card = { factionId, rank, suit: file.replace(".webp", "") };
                return <span key={cardName} style={{ backgroundImage: `url(${resolveAssetPath(presentationArt(`/assets/gauntlet/playing-cards/${cardName}`, { surface: "card", factionId: cardName.split("-")[0] }))})` }}>
                  {getCardForPresentation(card) !== card && <SpecialCardFace card={card} />}
                </span>;
              })}
            </div>
            <span className="tutorial-practice-kicker">Recommended first match</span>
            <h2>Practice the core loop</h2>
            <p>Basic Mode keeps the focus on priority, payment, blocking, damage, and lanes.</p>
            <MenuButton onClick={onPlayBasicAi}>Play Basic vs AI</MenuButton>
            <MenuButton variant="secondary" onClick={onPlayFactionAi}>Play Factions vs AI</MenuButton>
            {!canPlayAsPlayer && <small>You can practice as a guest. Sign in later to keep progression and rewards.</small>}
          </aside>
        </div>
      </div>
    </div>
  );
}

function CampaignScreen({ embedded = false, initialFactionId, initialChapterId = "", manifest, onBack, onStartChapter, onEnableGuest, canPlayAsPlayer, account, campaigns, audioEnabled, onFactionChange }) {
  const campaignPresentation = getModePresentation("campaign", manifest.modeMetadata, {
    title: "Faction Campaigns",
    description: "Choose your commander. Explore their story, chapter by chapter, and earn faction cards along the way."
  });
  const campaignProgress = account?.progression?.campaign || {};
  const campaignEntries = Object.entries(campaigns || {});
  const [selectedFactionId, setSelectedFactionId] = useState(initialFactionId || campaignEntries[0]?.[0] || "rumin");
  const [briefingChapterId, setBriefingChapterId] = useState(initialChapterId);
  // The player menu already selected the faction; do not render a second selector.
  const directFaction = embedded && campaignEntries.some(([id]) => id === initialFactionId);
  const [activeFactionId, activeCampaign] = campaignEntries.find(([factionId]) => factionId === selectedFactionId) || campaignEntries[0] || [];
  useEffect(() => { onFactionChange?.(activeFactionId); }, [activeFactionId, onFactionChange]);
  const activeTheme = getFactionTheme(activeFactionId);
  const completedChapters = (activeCampaign?.chapters || []).filter(chapter => campaignProgress[activeFactionId]?.includes(chapter.id)).map(chapter => chapter.id);
  const nextChapterIndex = activeCampaign?.chapters?.findIndex((chapter) => !completedChapters.includes(chapter.id)) ?? -1;
  const nextChapter = nextChapterIndex >= 0 ? activeCampaign.chapters[nextChapterIndex] : null;
  const campaignArtwork = getFactionArtwork(activeFactionId, nextChapter?.image, activeCampaign?.coverImage);
  const nextDifficulty = nextChapter ? encounterPresentation(nextChapter, manifest).difficulty : null;
  const briefingChapterIndex = activeCampaign?.chapters?.findIndex((chapter) => chapter.id === briefingChapterId) ?? -1;
  const briefingChapter = briefingChapterIndex >= 0 ? activeCampaign.chapters[briefingChapterIndex] : null;
  const briefingUnlocked = briefingChapterIndex === 0 || completedChapters.includes(activeCampaign?.chapters?.[briefingChapterIndex - 1]?.id);
  const briefingCompleted = briefingChapter ? completedChapters.includes(briefingChapter.id) : false;
  const changeBriefing = (chapterId = "") => {
    setBriefingChapterId(chapterId);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div className={embedded ? "cd-campaign-experience" : "campaign-page menu-page area-journey"}>
      <div className={embedded ? "campaign-frame" : "campaign-frame menu-frame"}>
        <div className="campaign-header" style={{ "--journey-art": `url("${resolveVisualAsset(directFaction ? getCampaignCover(activeFactionId, activeCampaign.coverImage) || JOURNEY_ART : JOURNEY_ART)}")` }}>
          <div className="campaign-heading">
            <div className="campaign-kicker">{campaignPresentation.eyebrow || "Commander Archives"}</div>
            <h1>{directFaction ? `${activeCampaign.factionName} Campaign` : campaignPresentation.title}</h1>
            <p>{directFaction ? "Choose a chapter to view its briefing or begin battle." : campaignPresentation.description}</p>
            {campaignPresentation.detail && <p className="cd-authored-detail">{campaignPresentation.detail}</p>}
          </div>
          <MenuButton variant="secondary" onClick={onBack}>{directFaction ? "Back to Campaign Selection" : "Main Menu"}</MenuButton>
        </div>
        {!canPlayAsPlayer && <div className="campaign-guest-entry"><div><strong>Ready to deploy?</strong><span>Start immediately as a guest. Sign in later if you want campaign progress and rewards saved.</span></div><MenuButton onClick={onEnableGuest}>Play Campaign as Guest</MenuButton></div>}
        {!directFaction && <div className="campaign-faction-tabs" role="tablist" aria-label="Faction campaigns">
          {campaignEntries.map(([factionId, campaign]) => {
            const selected = factionId === activeFactionId;
            const theme = getFactionTheme(factionId);
            const factionClears = campaign.chapters.filter(chapter => campaignProgress[factionId]?.includes(chapter.id)).length;
            return (
              <button
                key={factionId}
                role="tab"
                aria-selected={selected}
                className={`campaign-faction-tab${selected ? " is-active" : ""}`}
                onClick={() => { setSelectedFactionId(factionId); changeBriefing(""); }}
                style={{ "--faction-accent": theme.primary, backgroundImage: `linear-gradient(180deg, transparent 35%, rgba(4,8,13,0.12) 50%, rgba(4,8,13,0.94) 100%), url(${resolveVisualAsset(getCampaignCover(factionId, campaign.coverImage) || "/assets/gauntlet/ui/faction-art-unavailable.svg")})` }}
              >
                <span>{campaign.factionName}</span>
                <strong>{factionClears}/{campaign.chapters.length}</strong>
              </button>
            );
          })}
        </div>}
        {activeCampaign && (briefingChapter ? (
          <CampaignChapterBriefing
            campaign={activeCampaign}
            audioEnabled={audioEnabled}
            factionId={activeFactionId}
            theme={activeTheme}
            chapter={briefingChapter}
            chapterIndex={briefingChapterIndex}
            difficulty={encounterPresentation(briefingChapter, manifest).difficulty}
            complexity={encounterPresentation(briefingChapter, manifest).complexity}
            factionCards={resolveCampaignFactionCards({ cards: manifest.cards, factionId: activeFactionId, chapterIndex: briefingChapterIndex, chapterCount: activeCampaign.chapters.length, explicitIds: briefingChapter.setup?.playerAdditions || [] })}
            unlocked={briefingUnlocked}
            completed={briefingCompleted}
            current={briefingChapterIndex === nextChapterIndex}
            canPlayAsPlayer={canPlayAsPlayer}
            onEnableGuest={onEnableGuest}
            onBack={() => changeBriefing("")}
            onStartChapter={onStartChapter}
            onPrevious={briefingChapterIndex > 0 ? () => changeBriefing(activeCampaign.chapters[briefingChapterIndex - 1].id) : null}
            onNext={briefingChapterIndex < activeCampaign.chapters.length - 1 ? () => changeBriefing(activeCampaign.chapters[briefingChapterIndex + 1].id) : null}
          />
        ) : (
          <section className="campaign-archive" style={{ "--faction-accent": activeTheme.primary, "--faction-border": activeTheme.border }}>
            <header className="campaign-archive-hero" data-art-state={campaignArtwork ? "faction-art" : "neutral"} style={{ backgroundImage: `linear-gradient(90deg, rgba(3,7,12,0.84) 0%, rgba(3,7,12,0.56) 54%, rgba(3,7,12,0.08) 100%), url(${resolveVisualAsset(campaignArtwork || "/assets/gauntlet/ui/faction-art-unavailable.svg")})` }}>
              <div className="campaign-archive-copy">
                <span>{completedChapters.length} of {activeCampaign.chapters.length} chapters cleared</span>
                <h2>{activeCampaign.factionName}: {activeCampaign.commanderName}</h2>
                <p>{activeCampaign.pitch}</p>
              </div>
              {nextChapter ? (
                <div className="campaign-next-battle">
                  <span>Next Battle / Chapter {nextChapterIndex + 1}</span>
                  <strong>{nextChapter.title}</strong>
                  <small>Face {nextChapter.opponentName} at {nextDifficulty.bossLife} life.</small>
                  <div className="campaign-next-battle-actions">
                    <button type="button" onClick={() => changeBriefing(nextChapter.id)}>View Briefing</button>
                    <MenuButton onClick={() => onStartChapter(activeFactionId, nextChapter.id)} disabled={!canPlayAsPlayer}>Begin Next Battle</MenuButton>
                  </div>
                </div>
              ) : (
                <div className="campaign-next-battle is-complete">
                  <span>Campaign complete</span>
                  <strong>Archive Cleared</strong>
                  <small>Every chapter in this faction story has been completed.</small>
                </div>
              )}
            </header>
            {(activeCampaign.homeworld || activeCampaign.arrivalOnReath) && <section className="campaign-origin-record" aria-label="Faction origin record">
              <div><span>Homeworld</span><strong>{activeCampaign.homeworld || "Origin unconfirmed"}</strong></div>
              <p>{activeCampaign.arrivalOnReath}</p>
            </section>}
            {activeCampaign.transitModel && <details className="campaign-transit-model">
              <summary>{activeCampaign.transitModel.name}</summary>
              <p>{activeCampaign.transitModel.summary}</p>
              <ul>{activeCampaign.transitModel.principles?.map((principle) => <li key={principle}>{principle}</li>)}</ul>
              <p><strong>Known limits:</strong> {activeCampaign.transitModel.limits}</p>
            </details>}
            <div className="campaign-map-heading">
              <div><span>Campaign archive</span><h3>Chapter Map</h3></div>
              <small>Clear chapters in order. Each first clear awards a faction pack.</small>
            </div>
            <div className="campaign-chapter-grid">
              {activeCampaign.chapters.map((chapter, index) => {
                const difficulty = encounterPresentation(chapter, manifest).difficulty;
                const chapterArtwork = getFactionAsset(activeFactionId, chapter.image);
                const unlocked = index === 0 || completedChapters.includes(activeCampaign.chapters[index - 1]?.id);
                const completed = completedChapters.includes(chapter.id);
                return (
                  <article key={chapter.id} aria-current={index === nextChapterIndex ? "step" : undefined} className={`campaign-chapter${unlocked ? " is-unlocked" : " is-locked"}${completed ? " is-complete" : ""}${index === nextChapterIndex ? " is-current" : ""}`}>
                    <div className="campaign-chapter-tile">
                      <div className="campaign-chapter-art" data-art-state={chapterArtwork ? "chapter-art" : "faction-fallback"}>
                        {chapterArtwork ? <img src={resolveVisualAsset(chapterArtwork)} alt="" loading="lazy" decoding="async" /> : <FactionArtwork factionId={activeFactionId} decorative />}
                      </div>
                      <div className="campaign-chapter-tile-copy">
                        <div className="campaign-chapter-status">Chapter {index + 1}<span>{completed ? "Cleared" : index === nextChapterIndex ? "Next Battle" : unlocked ? "Pack Reward" : "Locked"}</span></div>
                        <h3>{chapter.title}</h3>
                        <div className="campaign-chapter-opponent">Opponent: {chapter.opponentName}</div>
                      </div>
                      <button type="button" className="campaign-chapter-briefing-button" onClick={() => changeBriefing(chapter.id)} aria-label="View Briefing" aria-description={chapter.title}><span>View Briefing ↗</span></button>
                    </div>
                    <div className="campaign-boss-line">{difficulty.bossLife} life / {difficulty.attacksPerTurn} attacks per turn / values {difficulty.minAttackValue}-{difficulty.maxAttackValue}</div>
                    <p>{chapter.story}</p>
                    <div className="campaign-chapter-actions">
                      <MenuButton onClick={() => onStartChapter(activeFactionId, chapter.id)} disabled={!canPlayAsPlayer || !unlocked || !chapter.setup}>{unlocked ? "Begin Battle" : `Clear Chapter ${index} First`}</MenuButton>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

const DRAFT_PRESENTATION = { MENU_THEME, PACK_THEMES, MenuButton, MenuCard, RoomCodeDisplay, DraftCardTile, getReplacementValue, normalizeReplacementSuitId, getCardRank, getSuitSymbol, limitedDeckSourceLabel };

export default function App() {
  useBrandPreview();
  const [role, setRole] = useState(null);
  const [player, setPlayer] = useState(null);
  const [game, setGame] = useState(null);
  const [completionEnvelope, setCompletionEnvelope] = useState(null);
  const [completionAccountReadyMatchId, setCompletionAccountReadyMatchId] = useState("");
  const [lobby, setLobby] = useState(null);
  const [draftState, setDraftState] = useState(null);
  const [error, setError] = useState("");
  const [peekResult, setPeekResult] = useState("");
  const [useHeraBonus, setUseHeraBonus] = useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState(INITIAL_JOIN_ROOM_CODE);
  const [actionLog, setActionLog] = useState([]);
  const [factionVoice, setFactionVoice] = useState(null);
  const [account, setAccount] = useState(null);
  useAccountBrand(account);
  usePresentationArt();
  useEffect(() => { loadPresentationRegistry(); }, []);
  const [authToken, setAuthToken] = useState(() => browserStorage.getItem(STORAGE_KEYS.authToken) || "");
  const [authMode, setAuthMode] = useState(INITIAL_PASSWORD_RESET_TOKEN ? "reset" : "login");
  const [authForm, setAuthForm] = useState({ name: "", password: "", email: "", token: INITIAL_PASSWORD_RESET_TOKEN });
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [playAsGuest, setPlayAsGuest] = useState(true);
  const [guestName, setGuestName] = useState(() => browserStorage.getItem(STORAGE_KEYS.guestName) || "Guest");
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicVolume, setMusicVolume] = useState(0.18);
  const [menuMusicTrack, setMenuMusicTrack] = useState(() => readMenuMusicTrack(typeof window !== "undefined" ? browserStorage : null));
  const [menuAudioSettings, setMenuAudioSettings] = useState(() => readMenuAudioSettings(typeof window !== "undefined" ? browserStorage : null));
  const [accountSoundMuted, setAccountSoundMuted] = useState(false);
  const [supportMessage, setSupportMessage] = useState("");
  const [copyNotice, setCopyNotice] = useState("");
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [activeSeason, setActiveSeason] = useState(null);
  const [playerSeasonStanding, setPlayerSeasonStanding] = useState(null);
  const [lifetimeLeaderboard, setLifetimeLeaderboard] = useState([]);
  const [activeSeasonMatches, setActiveSeasonMatches] = useState([]);
  const [activeSeasonMatchesError, setActiveSeasonMatchesError] = useState("");
  const [publishedContent, setGameContent] = useState(null);
  const gameContent = useInitiativeCampaignArt(publishedContent);
  const [gameContentError, setGameContentError] = useState("");
  const [competitiveProfile, setCompetitiveProfile] = useState(null);
  const [competitiveProfileLoading, setCompetitiveProfileLoading] = useState(false);
  const [competitiveProfileError, setCompetitiveProfileError] = useState("");
  const [publicView, setPublicView] = useState(getPublicViewFromLocation);
  const [publicViewData, setPublicViewData] = useState(null);
  const [publicViewLoading, setPublicViewLoading] = useState(false);
  const [publicViewError, setPublicViewError] = useState("");
  const [collectorClaimToken, setCollectorClaimToken] = useState(getCollectorClaimFromLocation);
  const [lastOpenedPack, setLastOpenedPack] = useState([]);
  const [openingPackId, setOpeningPackId] = useState("");
  const [economyPending, setEconomyPending] = useState(false);
  const [matchmakingStatus, setMatchmakingStatus] = useState({ inQueue: false, message: "" });
  const [draftLeagueStatus, setDraftLeagueStatus] = useState({ inQueue: false, message: "" });
  const [draftSetId, setDraftSetId] = useState("initiative");
  const [rematchStatus, setRematchStatus] = useState({ requestedBy: null, message: "" });
  const { pending: draftPending, run: runDraftRequest, clear: clearDraftRequest, finishEntry } = useDraftRequest(socket, setError);
  const tableReady = Boolean(lobby || game || draftState);
  const openingTable = draftPending?.action === "enter" || Boolean(role && !tableReady);
  const openingTime = useTableTiming("room", openingTable && !error, tableReady && !error);

  const [draftSaveMessage, setDraftSaveMessage] = useState("");
  const [friendsData, setFriendsData] = useState({ friends: [], messages: [], challenges: [] });
  const [selectedFriendId, setSelectedFriendId] = useState("");
  const [friendNameInput, setFriendNameInput] = useState("");
  const [friendMessageInput, setFriendMessageInput] = useState("");
  const [friendsError, setFriendsError] = useState("");
  const [friendReadAt, setFriendReadAt] = useState(() => {
    try {
      return JSON.parse(browserStorage.getItem(STORAGE_KEYS.friendReadAt) || "{}");
    } catch {
      return {};
    }
  });
  const [showTutorial, setShowTutorial] = useState(false);
  const [showCampaign, setShowCampaign] = useState(false);
  const [campaignMusicFaction, setCampaignMusicFaction] = useState(null);
  const [showCollection, setShowCollection] = useState(false);
  const unsavedDeckRef = useRef(false);
  const setDeckDirty = useCallback((dirty) => { unsavedDeckRef.current = dirty; }, []);
  const confirmLeaveDeck = useCallback(() => !unsavedDeckRef.current || window.confirm("Discard unsaved deck changes and leave the editor?"), []);
  const { route: playerRoute, navigate: navigatePlayer } = usePlayerNavigation({ beforeNavigate: confirmLeaveDeck });
  const homeArea = playerRoute.page;
  const [ownerAuthorized, setOwnerAuthorized] = useAdminAccess(SOCKET_URL, authToken);
  const adminSignInRequested = useRef(false);
  const adminExitGuard = useRef(action => { action?.(); return true; });
  const [returnToDraftAfterAuth, setReturnToDraftAfterAuth] = useState(false);
  const identityView = playerRoute.view;
  const [lobbyFactionPreviewId, setLobbyFactionPreviewId] = useState("");
  const [showAllLobbyFactions, setShowAllLobbyFactions] = useState(false);
  const [, setTutorialCompletions] = useState(() => {
    try {
      return JSON.parse(browserStorage.getItem(STORAGE_KEYS.tutorialCompletions) || "{}");
    } catch {
      return {};
    }
  });
  const [showHotkeys, setShowHotkeys] = useState(false);
  const [showHelperLabels, setShowHelperLabels] = useState(false);
  const [showOpponentAbilities, setShowOpponentAbilities] = useState(false);
  const [inspectedCard, setInspectedCard] = useState(null);
  const [previewedCard, setPreviewedCard] = useState(null);
  const [showDiscardViewer, setShowDiscardViewer] = useState(false);
  const [matchDrawer, setMatchDrawer] = useState(null);
  const [transportConnected, setTransportConnected] = useState(socket.connected);
  const [matchReconnectPending, setMatchReconnectPending] = useState(false);
  const [handSelectionRole, setHandSelectionRole] = useState("primary");
  const musicStopRef = useRef(null);
  const [playingTitle,setPlayingTitle] = useState(null);
  const soundtrackOverrides = gameContent?.websitePresentation?.soundtrack;
  const musicVolumeRef = useRef(musicVolume);
  const voiceAudioRef = useRef(null);
  const commanderHealthRef = useRef({ matchId: "", previousLife: null, wounded: false, critical: false });
  const commanderClickRef = useRef(0);
  const hotkeyActionsRef = useRef({});
  const liveMatchSessionRef = useRef(null);
  const completionAccountRefreshRef = useRef(null);
  if (!liveMatchSessionRef.current) {
    liveMatchSessionRef.current = createLiveMatchSession({ socket });
  }
  if (!completionAccountRefreshRef.current) {
    completionAccountRefreshRef.current = createCompletionAccountRefreshCoordinator();
  }
  const menuAudioActive = Boolean(gameContent && !game && !lobby && !role && !publicView && !collectorClaimToken && !draftState);
  const effectiveMenuAudioSettings = useMemo(() => ({
    ...DEFAULT_MENU_AUDIO_SETTINGS,
    ...menuAudioSettings,
    masterMuted: menuAudioSettings.masterMuted || accountSoundMuted
  }), [accountSoundMuted, menuAudioSettings]);
  const duckMenuMusic = useCallback((scale, durationMs) => {
    musicStopRef.current?.duck?.(scale, durationMs);
  }, []);
  const playMenuCue = useMenuAudio({
    active: menuAudioActive && !showCampaign,
    settings: effectiveMenuAudioSettings,
    onDuck: duckMenuMusic
  });
  const menuCueRef = useRef(playMenuCue);
  const menuQueuePendingRef = useRef(false);
  menuCueRef.current = playMenuCue;
  menuQueuePendingRef.current = Boolean(matchmakingStatus.inQueue || draftLeagueStatus.inQueue);
  const updateMenuAudioSettings = useCallback((patch) => {
    setMenuAudioSettings((previous) => ({ ...previous, ...patch }));
  }, []);
  const navigateHomeArea = useCallback((nextArea, view = "") => {
    if (!confirmLeaveDeck()) return;
    setShowCampaign(false); setShowCollection(false); setShowTutorial(false);
    navigatePlayer(nextArea, view);
  }, [navigatePlayer, confirmLeaveDeck]);
  const currentIdentityKey = account?.id
    ? `account:${account.id}`
    : playAsGuest && guestName.trim()
      ? `guest:${guestName.trim().toLowerCase()}`
      : "";
  const liveMatchControlState = useMemo(() => ({
    roomCode: lobby?.roomCode || game?.roomCode || "",
    rematchStatus,
    lobby,
    trainingAi: Boolean(lobby?.players?.[2]?.isAI),
    draftLeague: Boolean(game?.draftLeague || lobby?.draftLeague),
    bestOf3Series: game?.bestOf3Series || null,
    season: game?.season || lobby?.season || ((game?.ranked || lobby?.ranked) ? activeSeason : null),
    canRematch: Boolean(
      game
      && (game.phase === "gameOver" || game.winner != null)
      && !game.campaign
        && !game.para
      && game.gameMode !== "freeForAll"
      && lobby?.gameMode !== "draft"
      && !lobby?.players?.[1]?.isAI
      && !lobby?.players?.[2]?.isAI
      && !game.players?.[1]?.isAI
      && !game.players?.[2]?.isAI
      && game.players?.[2]?.opponentKind !== "training-ai"
      && rematchStatus.available !== false
    )
  }), [activeSeason, game, lobby, rematchStatus]);
  const babylonGameplayActive = Boolean(
    game
    && ["basic", "factions"].includes(game.gameMode)
    && (shouldUseProductionMatchRenderer() || game.rulesVersion === "gauntlet-duel-v12")
  );

  useEffect(() => {
    if (!menuAudioActive) return undefined;
    preloadHomeArea("matches");
    preloadHomeArea("identity");
    if (!ownerAuthorized) return undefined;
    const idleId = window.requestIdleCallback
      ? window.requestIdleCallback(() => preloadHomeArea("studio"), { timeout: 800 })
      : window.setTimeout(() => preloadHomeArea("studio"), 180);
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idleId);
      else window.clearTimeout(idleId);
    };
  }, [menuAudioActive, ownerAuthorized]);

  useEffect(() => {
    liveMatchSessionRef.current.update({
      game,
      player,
      role,
      connected: !matchReconnectPending
        && transportConnected
        && (role === "spectator" || game?.players?.[player]?.connected !== false),
      controlState: liveMatchControlState
    });
  }, [game, liveMatchControlState, matchReconnectPending, player, role, transportConnected]);

  useEffect(() => () => liveMatchSessionRef.current?.dispose(), []);

  useEffect(() => {
    setMatchReconnectPending(false);
    liveMatchSessionRef.current?.unfreezeCommands();
  }, [game?.matchId]);

  const [attackMode, setAttackMode] = useState(null);
  const [blockMode, setBlockMode] = useState(null);
  const [placementMode, setPlacementMode] = useState(null);
  const [abilityMode, setAbilityMode] = useState(null);

  const [selectedAttackCardIndex, setSelectedAttackCardIndex] = useState(null);
  const [selectedBlockCardIndex, setSelectedBlockCardIndex] = useState(null);
  const [selectedBlockCardIndexes, setSelectedBlockCardIndexes] = useState([]);
  const [selectedPlacementCardIndex, setSelectedPlacementCardIndex] = useState(null);
  const [payments, setPayments] = useState([]);
  const [expandedPower, setExpandedPower] = useState("commander");
  const PLAYING_DECK_VALUES = gameContent?.deckRules?.playingDeckValues || [];

  useEffect(() => {
    if (!matchDrawer) return undefined;

    const closeDrawer = (event) => {
      if (event.key === "Escape") setMatchDrawer(null);
    };

    window.addEventListener("keydown", closeDrawer);
    return () => window.removeEventListener("keydown", closeDrawer);
  }, [matchDrawer]);

  const contentRequest = useRef(null);
  const needsGameContent = homeArea !== "studio" && !publicView;
  const loadGameContent = useCallback(async () => {
    if (contentRequest.current) return contentRequest.current;
    setGameContentError("");
    const bundleController = new AbortController();
    let liveReady = false;
    let bundlePromise;
    const loadBundle = () => {
      bundlePromise ||= (async () => {
        try {
          const response = await fetch(process.env.PUBLIC_URL + "/startup-catalog.json", {
            signal: bundleController.signal
          });
          if (!response.ok) return;
          const catalog = await response.json();
          if (!liveReady && catalog.contentVersion && catalog.deckRules && catalog.campaigns) {
            setPublishedPortraits(catalog);
            setGameContent(catalog);
          }
        } catch { /* The live request or the retry screen remains available. */ }
      })();
      return bundlePromise;
    };
    const bundleTimer = setTimeout(loadBundle, 800);
    contentRequest.current = (async () => {
      try {
        const catalog = await fetchGameContent(SOCKET_URL, (url, options) => trackedGet("startup", url, options));
        liveReady = true;
        bundleController.abort();
        setPublishedPortraits(catalog);
        setGameContent(catalog);
      } catch (error) {
        await loadBundle();
        contentRequest.current = null;
        setGameContentError(error.message);
      } finally {
        clearTimeout(bundleTimer);
      }
    })();
    return contentRequest.current;
  }, []);

  useEffect(() => {
    if (needsGameContent && !gameContent) loadGameContent();
  }, [needsGameContent, gameContent, loadGameContent]);

  useEffect(() => {
    function handleGameplayHotkey(event) {
      const tagName = event.target?.tagName?.toLowerCase();
      if (tagName === "input" || tagName === "textarea" || tagName === "select" || event.target?.isContentEditable) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const key = event.key === "?" ? "?" : event.key.toLowerCase();
      if (key === "h" || key === "?") {
        event.preventDefault();
        setShowHotkeys((value) => !value);
        return;
      }

      const action = hotkeyActionsRef.current[key];
      if (action) {
        event.preventDefault();
        action();
      }
    }

    window.addEventListener("keydown", handleGameplayHotkey, true);
    return () => window.removeEventListener("keydown", handleGameplayHotkey, true);
  }, []);

  useEffect(() => {
    if (!factionVoice) return undefined;
    const timer = window.setTimeout(() => setFactionVoice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [factionVoice]);

  const idleMusicTrack = showCampaign && MUSIC_TRACKS[campaignMusicFaction]
    ? campaignMusicFaction
    : usesPlayModeMusic(playerRoute)
      ? "play"
      : menuMusicTrack;
  const activeMusicTrack = !game || role === "spectator" || !player
    ? idleMusicTrack
    : game.gameMode === "basic"
      ? "basic"
      : game.players[player]?.faction?.id || "menu";

  useEffect(() => {
    if (!account?.id) {
      setAccountSoundMuted(false);
      return;
    }
    try {
      const saved = JSON.parse(browserStorage.getItem(STORAGE_KEYS.accountSoundMuted) || "{}");
      setAccountSoundMuted(!!saved[account.id]);
    } catch {
      setAccountSoundMuted(false);
    }
  }, [account?.id]);

  function setSignedInSoundMuted(nextMuted) {
    if (!account?.id) return;
    setAccountSoundMuted(nextMuted);
    try {
      const saved = JSON.parse(browserStorage.getItem(STORAGE_KEYS.accountSoundMuted) || "{}");
      saved[account.id] = nextMuted;
      browserStorage.setItem(STORAGE_KEYS.accountSoundMuted, JSON.stringify(saved));
    } catch {
      browserStorage.setItem(STORAGE_KEYS.accountSoundMuted, JSON.stringify({ [account.id]: nextMuted }));
    }
  }

  function toggleMenuMasterMute() {
    const nextMuted = !(accountSoundMuted || menuAudioSettings.masterMuted);
    if (accountSoundMuted) setSignedInSoundMuted(false);
    updateMenuAudioSettings({ masterMuted: nextMuted });
  }

  const adminOpen = homeArea === "studio";
  const loadAuthoritativeAccount = useCallback(() => fetchAuthoritativeAccount({
    apiBaseUrl: SOCKET_URL,
    authToken
  }), [authToken]);

  useEffect(() => {
    if (!authToken || adminOpen) return;
    let active = true;
    loadAuthoritativeAccount()
      .then((updatedAccount) => { if (active) { setAccount(updatedAccount); setAuthError(""); } })
      .catch((accountError) => {
        if (!active) return;
        if (accountError.status !== 401) {
          setAuthError(accountError.message || "Your account could not be loaded. Please try again.");
          return;
        }
        browserStorage.removeItem(STORAGE_KEYS.authToken);
        setAuthToken("");
        setAccount(null);
      });
    return () => { active = false; };
  }, [adminOpen, authToken, loadAuthoritativeAccount]);

  useEffect(() => {
    const matchId = game?.matchId;
    const completed = game?.phase === "gameOver" || game?.winner != null;
    if (!matchId || !completed) {
      setCompletionEnvelope(null);
      setCompletionAccountReadyMatchId("");
      return undefined;
    }
    let cancelled = false;
    let attempt = 0;
    const loadCompletion = async () => {
      try {
        const response = await fetch(`${SOCKET_URL}/api/matches/${encodeURIComponent(matchId)}/completion`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load match completion.");
        const completion = data.completion || null;
        // A completed match still belongs in this device's library when the
        // player leaves the result view before the completion response arrives.
        if (authToken && completion?.matchId) {
          import("./matchHistory")
            .then(({ saveCompletedMatchFromServer }) => saveCompletedMatchFromServer({
              serverUrl: SOCKET_URL,
              matchId: completion.matchId,
              authToken
            }))
            .catch((localSaveError) => {
              console.warn("[MatchLibrary] Completed match could not be saved on this device.", localSaveError);
            });
        }
        if (cancelled) return;
        setCompletionEnvelope(completion);
        if (!authToken || !completion?.matchId) {
          setCompletionAccountReadyMatchId(matchId);
          return;
        }
        const refreshed = await completionAccountRefreshRef.current.refresh(
          matchId,
          loadAuthoritativeAccount
        );
        if (!cancelled) {
          setAccount(refreshed.account);
          setCompletionAccountReadyMatchId(matchId);
        }
      } catch (completionError) {
        if (!cancelled && attempt < 3) {
          attempt += 1;
          window.setTimeout(loadCompletion, 400 * attempt);
        }
      }
    };
    loadCompletion();
    return () => { cancelled = true; };
  }, [authToken, game?.matchId, game?.phase, game?.winner, loadAuthoritativeAccount]);

  const loadLeaderboard = useCallback(() => {
    fetch(`${SOCKET_URL}/api/leaderboard`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load leaderboard.");
        setLeaderboard((current) => retainEquivalentData(current, data.leaderboard || []));
        setActiveSeason((current) => retainEquivalentData(current, data.season || null));
        setPlayerSeasonStanding((current) => retainEquivalentData(current, data.playerStanding || null));
        setLifetimeLeaderboard((current) => retainEquivalentData(current, data.lifetimeLeaderboard || []));
        setLeaderboardError("");
      })
      .catch((leaderboardLoadError) => setLeaderboardError(leaderboardLoadError.message));
  }, [authToken]);

  const loadActiveSeasonMatches = useCallback(() => {
    fetch(`${SOCKET_URL}/api/seasons/active/matches`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load active seasonal matches.");
        setActiveSeason((current) => retainEquivalentData(current, data.season || current));
        setActiveSeasonMatches((current) => retainEquivalentData(current, data.matches || []));
        setActiveSeasonMatchesError("");
      })
      .catch((seasonError) => setActiveSeasonMatchesError(seasonError.message));
  }, []);

  const seasonDataVisible = homeArea === "matches" || homeArea === "compete";
  useEffect(() => {
    if (!adminOpen && !seasonDataVisible) loadLeaderboard();
  }, [adminOpen, loadLeaderboard, seasonDataVisible]);

  useEffect(() => {
    if (!seasonDataVisible) return undefined;
    const refreshVisibleSeasonData = () => {
      if (document.visibilityState === "hidden") return;
      loadLeaderboard();
      loadActiveSeasonMatches();
    };
    refreshVisibleSeasonData();
    const intervalId = window.setInterval(refreshVisibleSeasonData, 10000);
    document.addEventListener("visibilitychange", refreshVisibleSeasonData);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshVisibleSeasonData);
    };
  }, [loadActiveSeasonMatches, loadLeaderboard, seasonDataVisible]);

  const loadCompetitiveProfile = useCallback(async () => {
    if (!account?.id) {
      setCompetitiveProfile(null);
      setCompetitiveProfileError("");
      return;
    }
    setCompetitiveProfileLoading(true);
    try {
      const response = await trackedGet("profile", `${SOCKET_URL}/api/profiles/${encodeURIComponent(account.id)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load competitive profile.");
      setCompetitiveProfile(data.profile);
      setCompetitiveProfileError("");
    } catch (profileError) {
      setCompetitiveProfileError(profileError.message);
    } finally {
      setCompetitiveProfileLoading(false);
    }
  }, [account?.id]);

  useEffect(() => {
    if (homeArea === "profile" && identityView === "record") loadCompetitiveProfile();
  }, [homeArea, identityView, loadCompetitiveProfile]);

  useEffect(() => {
    const handlePopState = (event) => { if (event.defaultPrevented) return; setPublicView(getPublicViewFromLocation()); setShowCampaign(false); setShowCollection(false); setShowTutorial(false); };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!publicView) {
      setPublicViewData(null);
      setPublicViewError("");
      return;
    }
    let active = true;
    setPublicViewLoading(true);
    setPublicViewData(null);
    setPublicViewError("");
    if (publicView.type === "replay") {
      setPublicViewLoading(false);
      return undefined;
    }
    if (publicView.data) {
      setPublicViewData(publicView.data);
      setPublicViewLoading(false);
      return undefined;
    }
    const path = publicView.type === "match"
      ? `/api/matches/${encodeURIComponent(publicView.id)}`
      : `/api/profiles/${encodeURIComponent(publicView.id)}`;
    const controller = new AbortController();
    trackedGet("record", `${SOCKET_URL}${path}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load public record.");
        if (active) setPublicViewData(publicView.type === "match" ? data.match : data.profile);
      })
      .catch((viewError) => active && setPublicViewError(viewError.message))
      .finally(() => active && setPublicViewLoading(false));
    return () => { active = false; controller.abort(); };
  }, [publicView]);

  const loadFriends = useCallback(async (options = {}) => {
    if (!authToken) {
      setFriendsData({ friends: [], messages: [], challenges: [] });
      setSelectedFriendId("");
      return;
    }

    try {
      const response = await fetch(`${SOCKET_URL}/api/friends`, {
        signal: options?.signal,
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await response.json();
      if (browserStorage.getItem(STORAGE_KEYS.authToken) !== authToken) return;
      if (response.status === 401) {
        browserStorage.removeItem(STORAGE_KEYS.authToken);
        setAuthToken("");
        setAccount(null);
      }
      if (!response.ok) throw new Error(data.error || "Could not load friends.");
      const nextFriendsData = { friends: data.friends || [], messages: data.messages || [], challenges: data.challenges || [] };
      setFriendsData((current) => retainEquivalentData(current, nextFriendsData));
      setSelectedFriendId((current) => data.friends?.some((friend) => friend.id === current) ? current : "");
      setFriendsError("");
    } catch (friendLoadError) {
      if (options?.signal?.aborted) return;
      if (browserStorage.getItem(STORAGE_KEYS.authToken) !== authToken) return;
      setFriendsError(friendLoadError.message);
    }
  }, [authToken]);

  useEffect(() => {
    if (!authToken) {
      loadFriends();
      return undefined;
    }
    if (adminOpen) return undefined;
    const controller = new AbortController();
    let pending = false;
    const refreshVisibleFriends = async () => {
      if (document.visibilityState === "hidden" || pending) return;
      pending = true;
      try { await loadFriends({ signal: controller.signal }); }
      finally { pending = false; }
    };
    refreshVisibleFriends();
    const intervalId = window.setInterval(refreshVisibleFriends, 10000);
    document.addEventListener("visibilitychange", refreshVisibleFriends);
    return () => {
      window.clearInterval(intervalId);
      controller.abort();
      document.removeEventListener("visibilitychange", refreshVisibleFriends);
    };
  }, [authToken, adminOpen, loadFriends]);

  useEffect(() => {
    browserStorage.setItem(STORAGE_KEYS.friendReadAt, JSON.stringify(friendReadAt));
  }, [friendReadAt]);

  useEffect(() => {
    browserStorage.setItem(STORAGE_KEYS.menuAudioSettings, JSON.stringify(menuAudioSettings));
  }, [menuAudioSettings]);

  useEffect(() => {
    browserStorage.setItem(STORAGE_KEYS.menuMusicTrack, menuMusicTrack);
  }, [menuMusicTrack]);

  useEffect(() => {
    musicVolumeRef.current = musicVolume;
    musicStopRef.current?.setVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    if (musicStopRef.current) {
      musicStopRef.current.stop();
      musicStopRef.current = null;
    }
    setPlayingTitle(null);
    const menuMasterMuted = menuAudioActive && menuAudioSettings.masterMuted;
    // Dialogue is mixed over this player. Keeping dialogue activity out of this
    // lifecycle preserves the current track and playback position between lines.
    if (musicEnabled && !accountSoundMuted && !menuMasterMuted) {
      musicStopRef.current = startMusicTrack(activeMusicTrack, musicVolumeRef.current, soundtrackOverrides, setPlayingTitle);
    }
    return () => {
      if (musicStopRef.current) {
        musicStopRef.current.stop();
        musicStopRef.current = null;
      }
    };
  }, [activeMusicTrack, soundtrackOverrides, musicEnabled, accountSoundMuted, menuAudioActive, menuAudioSettings.masterMuted]);

  useEffect(() => {
    if (!accountSoundMuted) return;
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
    }
    window.speechSynthesis?.cancel();
    setFactionVoice(null);
  }, [accountSoundMuted]);

  const returnToMainMenu = useCallback(() => {
    clearDraftRequest();
    socket.emit("leaveRoom");
    clearReconnectInfo();
    resetSelections();
    setGame(null);
    setLobby(null);
    setDraftState(null);
    setRole(null);
    setPlayer(null);
    setRoomCodeInput("");
    setActionLog([]);
    setRematchStatus({ requestedBy: null, message: "" });
    setError("");
    setFactionVoice(null);
    setShowCampaign(false);
    setShowTutorial(false);
    setMatchmakingStatus({ inQueue: false, message: "" });
    setDraftLeagueStatus({ inQueue: false, message: "" });
  }, [clearDraftRequest]);

  useEffect(() => {
    const onAssign = (payload) => {
      if (menuQueuePendingRef.current) menuCueRef.current("matchReady");
      setError("");
      setRole(payload.role);
      setPlayer(payload.playerNum);
      liveMatchSessionRef.current.update({ role: payload.role, player: payload.playerNum });
      setMatchmakingStatus({ inQueue: false, message: "" });
      setDraftLeagueStatus({ inQueue: false, message: "" });
      saveReconnectInfo({ roomCode: payload.roomCode, reconnectToken: payload.reconnectToken, role: payload.role });
    };

    const onAssignSpectator = (payload) => {
      setError("");
      setRole("spectator");
      setPlayer(null);
      liveMatchSessionRef.current.update({ role: "spectator", player: null });
      saveReconnectInfo({ roomCode: payload.roomCode, role: "spectator" });
    };

    const onState = (newGame) => {
      finishEntry();
      setError("");
      const accepted = liveMatchSessionRef.current.update({ game: newGame });
      setMatchReconnectPending(false);
      if (!accepted) return;
      setGame(newGame);
      if (
        currentIdentityKey &&
        newGame?.phase === "gameOver" &&
        newGame?.gameMode === "basic" &&
        newGame?.players?.[2]?.opponentKind === "training-ai"
      ) {
        setTutorialCompletions((previous) => {
          if (previous[currentIdentityKey]) return previous;
          const next = { ...previous, [currentIdentityKey]: new Date().toISOString() };
          browserStorage.setItem(STORAGE_KEYS.tutorialCompletions, JSON.stringify(next));
          return next;
        });
      }
    };
    const onLobbyState = (newLobby) => {
      finishEntry();
      setMatchReconnectPending(false);
      setLobby(newLobby);
    };
    const onDraftState = (newDraft) => {
      finishEntry();
      setMatchReconnectPending(false);
      setDraftState(newDraft);
    };
    const onError = (msg) => {
      clearDraftRequest();
      if (/room is no longer active|could not reconnect to that player seat/i.test(String(msg || ""))) {
        returnToMainMenu();
        setMatchReconnectPending(false);
        setError("This table is no longer available. You can start or join another game.");
        return;
      }
      menuCueRef.current("denied");
      setError(msg);
    };
    const onPeek = (text) => setPeekResult(text);
    const onMatchmakingStatus = (status) => setMatchmakingStatus(status);
    const onDraftLeagueStatus = (status) => setDraftLeagueStatus(status);
    const onAccountUpdated = (updatedAccount) => {
      setAccount(updatedAccount);
      menuCueRef.current("success");
    };
    const onDraftDeckSaved = (payload) => {
      setDraftSaveMessage(payload?.message || "Draft deck saved.");
      menuCueRef.current("success");
    };
    const onGameEnded = () => {
      loadLeaderboard();
      loadCompetitiveProfile();
    };
    const onRematchStatus = (status) => setRematchStatus(status || { requestedBy: null, message: "" });
    const onRematchStarted = () => {
      resetSelections();
      setGame(null);
      setRematchStatus({ requestedBy: null, message: "" });
      setActionLog([]);
    };
    const attemptReconnect = () => {
      resetSelections();
      const reconnectToken = browserStorage.getItem(STORAGE_KEYS.reconnectToken);
      const roomCode = browserStorage.getItem(STORAGE_KEYS.roomCode);
      const savedRole = browserStorage.getItem(STORAGE_KEYS.role);
      const savedAuthToken = browserStorage.getItem(STORAGE_KEYS.authToken);
      if (roomCode && (reconnectToken || savedRole === "spectator")) {
        setMatchReconnectPending(true);
        liveMatchSessionRef.current.update({ connected: false });
        socket.emit("reconnectToRoom", { roomCode, reconnectToken, role: savedRole, authToken: savedAuthToken });
        return true;
      }
      setMatchReconnectPending(false);
      return false;
    };
    const onConnect = () => {
      setTransportConnected(true);
      attemptReconnect();
    };
    const onDisconnect = () => {
      setTransportConnected(false);
      setMatchReconnectPending(true);
      liveMatchSessionRef.current.update({ connected: false });
      resetSelections();
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("assign", onAssign);
    socket.on("assignSpectator", onAssignSpectator);
    socket.on("state", onState);
    socket.on("lobbyState", onLobbyState);
    socket.on("draftState", onDraftState);
    socket.on("errorMessage", onError);
    socket.on("peekResult", onPeek);
    socket.on("matchmakingStatus", onMatchmakingStatus);
    socket.on("draftLeagueStatus", onDraftLeagueStatus);
    socket.on("accountUpdated", onAccountUpdated);
    socket.on("draftDeckSaved", onDraftDeckSaved);
    socket.on("gameEnded", onGameEnded);
    socket.on("rematchStatus", onRematchStatus);
    socket.on("rematchStarted", onRematchStarted);
    attemptReconnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("assign", onAssign);
      socket.off("assignSpectator", onAssignSpectator);
      socket.off("state", onState);
      socket.off("lobbyState", onLobbyState);
      socket.off("draftState", onDraftState);
      socket.off("errorMessage", onError);
      socket.off("peekResult", onPeek);
      socket.off("matchmakingStatus", onMatchmakingStatus);
      socket.off("draftLeagueStatus", onDraftLeagueStatus);
      socket.off("accountUpdated", onAccountUpdated);
      socket.off("draftDeckSaved", onDraftDeckSaved);
      socket.off("gameEnded", onGameEnded);
      socket.off("rematchStatus", onRematchStatus);
      socket.off("rematchStarted", onRematchStarted);
    };
  }, [currentIdentityKey, loadCompetitiveProfile, loadLeaderboard, returnToMainMenu, clearDraftRequest, finishEntry]);

  useEffect(() => {
    if (Array.isArray(game?.eventLog)) {
      setActionLog(game.eventLog);
      return;
    }
    if (!game?.message) return;
    setActionLog((prev) => (prev[0]?.text === game.message ? prev : [{ text: game.message, turn: game.turn || 1, phase: game.phase || "game" }, ...prev].slice(0, 50)));
  }, [game?.eventLog, game?.message, game?.phase, game?.turn]);

  const speakFactionQuote = useCallback((voiceClip, voiceStyle) => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
    }
    window.speechSynthesis?.cancel();
    if (accountSoundMuted) return;
    voiceAudioRef.current = playFactionVoice({
      AudioCtor: window.Audio,
      source: voiceClip ? resolveAssetPath(voiceClip) : "",
      voiceStyle
    });
  }, [accountSoundMuted]);

  const announceCommander = useCallback((factionInput, event, commanderName = "Commander", detail = "") => {
    const factionId = typeof factionInput === "string" ? factionInput : factionInput?.id;
    if (!factionId || factionId === "basic") return;
    const faction = typeof factionInput === "object"
      ? factionInput
      : gameContent?.factions?.find((entry) => entry.id === factionId);
    const commander = faction?.commander;
    const baseQuote = commander?.announcements?.[event] || "Stand ready.";
    const [quote, quoteIndex] = event === "clicked"
      ? nextFactionQuote(`${factionId}:commander:${commanderName}`, commander?.interactionQuotes, baseQuote)
      : [baseQuote, 0];
    setFactionVoice({ quote, detail, speaker: commanderName, kind: event });
    const audioPool = commander?.announcementAudio?.[event];
    const audio = Array.isArray(audioPool) ? audioPool[quoteIndex % audioPool.length] : audioPool;
    speakFactionQuote(audio, commander?.voiceStyle);
  }, [gameContent?.factions, speakFactionQuote]);

  const announceGeneral = useCallback((factionId, general, detail = "General selected") => {
    if (!factionId || !general) return;
    const [quote, quoteIndex] = nextFactionQuote(`${factionId}:general:${general.id || general.name}`, general.interactionQuotes, general.clickedAnnouncement || "The general is ready.");
    setFactionVoice({ quote, detail, speaker: general.name || "General", kind: "clicked" });
    const audio = Array.isArray(general.clickedAudio) ? general.clickedAudio[quoteIndex % general.clickedAudio.length] : general.clickedAudio;
    speakFactionQuote(audio, general.voiceStyle);
  }, [speakFactionQuote]);

  const announceFactionFeatureClick = useCallback((featureRole) => {
    if (!game || role === "spectator" || !player) return;
    const currentPlayer = game.players?.[player];
    if (!currentPlayer?.faction || currentPlayer.faction.id === "basic") return;
    if (featureRole === "commander") {
      const now = Date.now();
      if (now - commanderClickRef.current < 650) return;
      commanderClickRef.current = now;
      announceCommander(currentPlayer.faction, "clicked", currentPlayer.faction.commander?.name || currentPlayer.faction.name, "Commander selected");
      return;
    }
    const feature = currentPlayer.faction[featureRole];
    if (!feature) return;
    if (featureRole === "general") {
      announceGeneral(currentPlayer.faction.id, feature);
      return;
    }
    if (featureRole === "city") {
      const [quote] = nextFactionQuote(`${currentPlayer.faction.id}:city:${feature.name}`, feature.interactionQuotes, feature.clickedAnnouncement || `${feature.name || "The city"} stands ready.`);
      setFactionVoice({ quote, speaker: feature.name || "City", kind: "clicked" });
      speakFactionQuote(feature.clickedSound, feature.voiceStyle);
    }
  }, [announceCommander, announceGeneral, game, player, role, speakFactionQuote]);

  useEffect(() => {
    const matchId = game?.matchId || "";
    const currentPlayer = role !== "spectator" && player ? game?.players?.[player] : null;
    const currentLife = Number(currentPlayer?.life);
    const tracker = commanderHealthRef.current;
    if (!matchId || !currentPlayer || currentPlayer.faction?.id === "basic") {
      commanderHealthRef.current = { matchId: "", previousLife: null, wounded: false, critical: false };
      return;
    }
    if (tracker.matchId !== matchId) {
      commanderHealthRef.current = { matchId, previousLife: currentLife, wounded: false, critical: false };
      return;
    }
    const event = currentLife <= 10 && !tracker.critical && tracker.previousLife > 10
      ? "critical"
      : currentLife <= 21 && currentLife > 10 && !tracker.wounded && tracker.previousLife > 21
        ? "wounded"
        : null;
    tracker.previousLife = currentLife;
    if (!event) return;
    if (event === "critical") {
      tracker.critical = true;
      tracker.wounded = true;
    } else {
      tracker.wounded = true;
    }
    announceCommander(
      currentPlayer.faction,
      event,
      currentPlayer.faction.commander?.name || currentPlayer.faction.name,
      event === "critical" ? `${currentLife} life · critical` : `${currentLife} life · wounded`
    );
  }, [announceCommander, game?.matchId, game?.players, player, role]);

  useEffect(() => {
    if (babylonGameplayActive) return;
    if (!game || role === "spectator" || !player) return;
    if (game.phase !== "priority") return;
    if (blockMode || attackMode || placementMode || abilityMode) return;

    const opponentNumber = game.gameMode === "freeForAll" ? null : player === 1 ? 2 : 1;
    const incomingHandAttacks = (game.handAttacks || []).filter(
      (a) => (game.gameMode === "freeForAll" ? a.targetPlayer === player : a.player === opponentNumber) && (!a.block || a.block.length === 0)
    );

    if (incomingHandAttacks.length === 1 && game.priority === player) {
      setBlockMode({ type: "handAttack", handAttackId: incomingHandAttacks[0].id });
      setHandSelectionRole("blocker");
    }
  }, [babylonGameplayActive, game, role, player, blockMode, attackMode, placementMode, abilityMode]);

  useEffect(() => {
    if (babylonGameplayActive) return;
    if (!blockMode || !game) return;
    if (game.phase !== "priority") {
      resetSelections();
      return;
    }
    if (blockMode.type === "handAttack") {
      const attack = (game.handAttacks || []).find((entry) => entry.id === blockMode.handAttackId);
      if (!attack || attack.block?.length > 0 || game.priorityPassed?.[player]) resetSelections();
      return;
    }
    const laneAttack = game.lanes?.[blockMode.lane]?.attack;
    if (!laneAttack || game.lanes?.[blockMode.lane]?.block?.length > 0 || game.priorityPassed?.[player]) resetSelections();
  }, [babylonGameplayActive, blockMode, game, player]);

  useEffect(() => {
    if (babylonGameplayActive) return undefined;
    function handleAdvanceHotkey(event) {
      if (event.code !== "Space" || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      const tagName = event.target?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tagName) || event.target?.isContentEditable) return;
      if (!game || role !== "player" || !player || game.phase === "gameOver" || game.winner != null) return;

      if (blockMode) {
        event.preventDefault();
        passCurrentBlock();
        return;
      }

      if (placementMode) {
        event.preventDefault();
        skipPlacement(placementMode.lane);
        return;
      }

      if (game.phase === "end") {
        const currentPlayer = game.gameMode === "freeForAll"
          ? game.currentEndPlacementPlayer
          : game.endPlacementStep === 0 ? game.endPlacementFirstPlayer : (game.endPlacementFirstPlayer === 1 ? 2 : 1);
        if (currentPlayer === player && Number.isInteger(game.endPlacementLaneIndex)) {
          event.preventDefault();
          skipPlacement(game.endPlacementLaneIndex);
        }
        return;
      }

      if (game.phase === "priority" && game.priority === player) {
        event.preventDefault();
        const opponentNumber = game.gameMode === "freeForAll" ? null : player === 1 ? 2 : 1;
        const incomingHandAttack = (game.handAttacks || []).find((attack) => (game.gameMode === "freeForAll" ? attack.targetPlayer === player : attack.player === opponentNumber) && (!attack.block || attack.block.length === 0));
        if (incomingHandAttack && !game.priorityPassed?.[player]) {
          passHandAttack(incomingHandAttack.id);
        } else {
          passPriority();
        }
      }
    }

    window.addEventListener("keydown", handleAdvanceHotkey);
    return () => window.removeEventListener("keydown", handleAdvanceHotkey);
  });

  function resetSelections() {
    setAttackMode(null);
    setBlockMode(null);
    setPlacementMode(null);
    setAbilityMode(null);
    setPayments([]);
    setSelectedAttackCardIndex(null);
    setSelectedBlockCardIndex(null);
    setSelectedBlockCardIndexes([]);
    setSelectedPlacementCardIndex(null);
    setHandSelectionRole("primary");
    setUseHeraBonus(false);
    setPeekResult("");
  }

  async function submitAuth() {
    playMenuCue("commit");
    setAuthError("");
    setAuthNotice("");
    try {
      const authPath = authMode === "forgot"
        ? "password-reset/request"
        : authMode === "reset"
          ? "password-reset/confirm"
          : authMode === "register" ? "register" : "login";
      const response = await fetch(`${SOCKET_URL}/api/auth/${authPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authForm)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Authentication failed.");
      if (authMode === "forgot") {
        setAuthNotice(data.message);
        setAuthForm((current) => ({ ...current, email: "" }));
        playMenuCue("success");
        return;
      }
      if (authMode === "reset") {
        setAuthMode("login");
        setAuthNotice(data.message);
        setAuthForm({ name: "", password: "", email: "", token: "" });
        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          url.searchParams.delete("resetToken");
          window.history.replaceState({}, "", url);
        }
        playMenuCue("success");
        return;
      }
      browserStorage.setItem(STORAGE_KEYS.authToken, data.token);
      setAuthToken(data.token);
      setAccount(data.account);
      setAuthForm({ name: "", password: "", email: "", token: "" });
      if (adminSignInRequested.current) {
        adminSignInRequested.current = false;
        navigateHomeArea("studio");
      } else if (returnToDraftAfterAuth) {
        setReturnToDraftAfterAuth(false);
        navigateHomeArea("draft");
      } else if (INITIAL_JOIN_ROOM_CODE && roomCodeInput) {
        navigateHomeArea("play", "tables");
      }
      playMenuCue("success");
    } catch (authSubmitError) {
      setAuthError(authSubmitError.message);
      playMenuCue("denied");
    }
  }

  async function updateRecoveryEmail() {
    if (!authToken) return;
    playMenuCue("commit");
    setAuthError("");
    setAuthNotice("");
    try {
      const response = await fetch(`${SOCKET_URL}/api/account/recovery-email`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ email: authForm.email })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Recovery email could not be saved.");
      setAccount(data.account);
      setAuthForm((current) => ({ ...current, email: "" }));
      setAuthNotice(data.message);
      playMenuCue("success");
    } catch (recoveryError) {
      setAuthError(recoveryError.message);
      playMenuCue("denied");
    }
  }

  async function selectAccountCosmetic(selected) {
    if (!authToken) return;
    try {
      const response = await fetch(`${SOCKET_URL}/api/account/progression`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ selected })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update progression.");
      setAccount(data.account);
      playMenuCue("success");
    } catch (progressionError) {
      setError(progressionError.message);
      playMenuCue("denied");
    }
  }

  async function openBoosterPack(packId) {
    if (!authToken || openingPackId) return;
    playMenuCue("commit");
    setOpeningPackId(packId);
    setLastOpenedPack([]);
    try {
      const response = await fetch(`${SOCKET_URL}/api/collection/open-pack`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ packId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not open booster pack.");
      setAccount(data.account);
      setLastOpenedPack(data.openedCards || []);
      playMenuCue("success");
    } catch (collectionError) {
      setError(collectionError.message);
      playMenuCue("denied");
    } finally {
      setOpeningPackId("");
    }
  }

  async function buyBoosterPack(packId) {
    if (!authToken) {
      playMenuCue("denied");
      setError("Sign in to buy collector variants.");
      return;
    }
    playMenuCue("commit");
    try {
      const response = await fetch(`${SOCKET_URL}/api/collection/collector-pack-purchase-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ productId: packId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Collector purchases are not configured yet.");
      window.open(data.checkoutUrl, "_blank", "noopener,noreferrer");
    } catch (purchaseError) {
      setError(purchaseError.message);
      playMenuCue("denied");
    }
  }

  async function buyGameplayPack(currency) {
    if (!authToken || economyPending) return;
    setEconomyPending(true);
    playMenuCue("commit");
    try {
      const response = await fetch(`${SOCKET_URL}/api/economy/buy-gameplay-pack`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ currency })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not buy a gameplay pack.");
      setAccount(data.account);
      playMenuCue("success");
    } catch (purchaseError) {
      setError(purchaseError.message);
      playMenuCue("denied");
    } finally {
      setEconomyPending(false);
    }
  }

  async function buyTimetwisters(productId) {
    if (!authToken || economyPending) return;
    setEconomyPending(true);
    playMenuCue("commit");
    try {
      const response = await fetch(`${SOCKET_URL}/api/economy/timetwister-purchase-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ productId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Timetwister checkout is not configured yet.");
      window.open(data.checkoutUrl, "_blank", "noopener,noreferrer");
    } catch (purchaseError) {
      setError(purchaseError.message);
      playMenuCue("denied");
    } finally {
      setEconomyPending(false);
    }
  }

  async function saveConstructedDeck(deckPayload) {
    if (!authToken) {
      playMenuCue("denied");
      throw new Error("Sign in to save a constructed deck.");
    }
    playMenuCue("commit");
    const response = await fetch(`${SOCKET_URL}/api/collection/save-constructed-deck`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
      body: JSON.stringify(deckPayload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not save constructed deck.");
    setAccount(data.account);
    playMenuCue("success");
    return data.savedConstructedDeck;
  }

  async function updateDeck(deckId, action, patch = {}) {
    if (!authToken) throw new Error("Sign in to update a deck.");
    const response = await fetch(`${SOCKET_URL}/api/decks/${encodeURIComponent(deckId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ action, ...patch })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not update deck.");
    setAccount(data.account);
    loadCompetitiveProfile();
    playMenuCue("success");
    return data.deck;
  }

  function signOut() {
    // Drop the transport as well as the UI identity: the server owns queues
    // and cached socket credentials. Never reconnect to the previous seat.
    returnToMainMenu();
    socket.disconnect();
    liveMatchSessionRef.current.update({ game: null, player: null, role: null, connected: false, controlState: {} });
    setPlayAsGuest(true);
    browserStorage.removeItem(STORAGE_KEYS.authToken);
    setAuthToken("");
    setAccount(null);
    setCompletionEnvelope(null);
    setLastOpenedPack([]);
    setOpeningPackId("");
    setFriendsData({ friends: [], messages: [], challenges: [] });
    setSelectedFriendId("");
    setFriendNameInput("");
    setFriendMessageInput("");
    setFriendsError("");
    socket.connect();
  }

  function playerIdentityPayload() {
    const reconnectToken = browserStorage.getItem(STORAGE_KEYS.reconnectToken) || "";
    if (authToken) return { authToken, reconnectToken };
    const normalizedGuestName = guestName.trim() || "Guest";
    browserStorage.setItem(STORAGE_KEYS.guestName, normalizedGuestName);
    return { guestName: normalizedGuestName, reconnectToken };
  }

  function openPublicView(type, id, data = null) {
    if (!id) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("match");
    url.searchParams.delete("profile");
    url.searchParams.delete("replay");
    url.searchParams.set(type, id);
    window.history.pushState({ gauntletPublicView: true }, "", url);
    setPublicView({ type, id, data });
  }

  function closeCollectorClaim(openCollection = false) {
    const url = new URL(window.location.href);
    url.searchParams.delete("claim");
    window.history.replaceState({}, "", url);
    setCollectorClaimToken("");
    if (openCollection) {
      navigateHomeArea("build");
      setShowCollection(true);
    }
  }

  function openReplay(matchId, replay = null, record = null) {
    if (!matchId) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("profile");
    url.searchParams.set("match", matchId);
    url.searchParams.set("replay", "1");
    window.history.pushState({ gauntletPublicView: true }, "", url);
    setPublicView({ type: "replay", id: matchId, replay, record });
  }

  function closePublicView() {
    if (window.history.state?.gauntletPublicView) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("match");
    url.searchParams.delete("profile");
    url.searchParams.delete("replay");
    window.history.pushState({}, "", url);
    setPublicView(null);
  }

  function openMatchesFromPublicView() {
    const url = new URL(window.location.href);
    url.searchParams.delete("match");
    url.searchParams.delete("profile");
    url.searchParams.delete("replay");
    window.history.replaceState({}, "", url);
    setPublicView(null);
    navigateHomeArea("matches");
  }

  function enterRoom(event, payload) {
    if (runDraftRequest("enter", event, payload)) playMenuCue("commit");
  }

  function createRoom() { if (!account) setPlayAsGuest(true); enterRoom("createRoom", playerIdentityPayload()); }
  function createFreeForAllRoom() { if (!account) setPlayAsGuest(true); enterRoom("createFreeForAllRoom", playerIdentityPayload()); }
  function createDraftRoom() { if (!account) setPlayAsGuest(true); enterRoom("createDraftRoom", { ...playerIdentityPayload(), setId: draftSetId }); }
  function createBotDraftRoom() { if (!account) setPlayAsGuest(true); enterRoom("createBotDraftRoom", { ...playerIdentityPayload(), setId: draftSetId }); }
  function createSealedRoom() { if (!account) setPlayAsGuest(true); enterRoom("createSealedRoom", { ...playerIdentityPayload(), setId: draftSetId }); }

  function startDraft() {
    runDraftRequest("start", "startDraft");
  }

  function pickDraftCard(cardCopyId) {
    if (draftState?.myCurrentPack?.pickedThisPass) return;
    runDraftRequest("pick", "draftPick", { cardCopyId });
  }

  function toggleDraftDeckCard(cardCopyId) {
    if (!draftState?.myPool) return;
    const currentIds = new Set((draftState.myDeckAdditions || []).map((card) => card.draftCopyId));
    const chosenCard = draftState.myPool.find((card) => card.draftCopyId === cardCopyId);
    const currentFactionIds = [...new Set((draftState.myDeckAdditions || []).map((card) => card.factionId).filter((id) => id && id !== "neutral"))];
    if (chosenCard && !currentIds.has(cardCopyId) && chosenCard.factionId !== "neutral" && currentFactionIds.length === 1 && chosenCard.factionId !== currentFactionIds[0]) {
      setError("Choose one faction. Reath cards work with all factions.");
      return;
    }
    if (chosenCard && !currentIds.has(cardCopyId)) {
      const chosenValue = getReplacementValue(chosenCard, PLAYING_DECK_VALUES);
      const chosenSuit = normalizeReplacementSuitId(chosenCard.suit);
      const slotOccupied = (draftState.myDeckAdditions || []).some((card) => (
        getReplacementValue(card, PLAYING_DECK_VALUES) === chosenValue
        && normalizeReplacementSuitId(card.suit) === chosenSuit
      ));
      if (chosenValue == null || slotOccupied) {
        setError(`Another card already replaces ${getCardRank(chosenCard)}${getSuitSymbol(chosenSuit)}.`);
        return;
      }
    }
    if (currentIds.has(cardCopyId)) currentIds.delete(cardCopyId);
    else currentIds.add(cardCopyId);
    setDraftSaveMessage("");
    const selections = draftState.myPool
      .filter((card) => currentIds.has(card.draftCopyId))
      .map((card) => ({ cardCopyId: card.draftCopyId }));
    runDraftRequest("build", "setDraftDeckAdditions", { cardCopyIds: [...currentIds], selections });
  }

  function saveDraftDeck() {
    setDraftSaveMessage("");
    runDraftRequest("save", "saveDraftDeck");
  }

  function startTutorialVsAi(mode = "basic") {
    if (!account) setPlayAsGuest(true);
    playMenuCue("commit");
    setShowTutorial(false);
    enterRoom("createAiTutorialRoom", { ...playerIdentityPayload(), mode });
  }

  function resumeSavedRoom() {
    const reconnectToken = browserStorage.getItem(STORAGE_KEYS.reconnectToken);
    const roomCode = browserStorage.getItem(STORAGE_KEYS.roomCode);
    const savedRole = browserStorage.getItem(STORAGE_KEYS.role);
    if (!roomCode) return;
    playMenuCue("commit");
    setError("");
    socket.emit("reconnectToRoom", {
      roomCode,
      reconnectToken,
      role: savedRole,
      authToken: browserStorage.getItem(STORAGE_KEYS.authToken)
    });
  }

  function startCampaignChapter(factionId, chapterId) {
    playMenuCue("commit");
    setShowCampaign(false);
    enterRoom("createCampaignRoom", { ...playerIdentityPayload(), factionId, chapterId });
  }

  function continueCampaignChapter(factionId, chapterId) {
    socket.emit("leaveRoom");
    resetSelections();
    setGame(null);
    setLobby(null);
    setRole(null);
    setPlayer(null);
    setActionLog([]);
    startCampaignChapter(factionId, chapterId);
  }

  function joinRoom(asSpectator = false) {
    if (!asSpectator && !account) setPlayAsGuest(true);
    playMenuCue("commit");
    enterRoom("joinRoom", { roomCode: roomCodeInput.trim(), asSpectator, ...(asSpectator ? { authToken } : playerIdentityPayload()) });
  }

  function spectateSeasonMatch(roomCode) {
    enterRoom("joinRoom", { roomCode, asSpectator: true, authToken });
  }

  function joinMatchmaking(bestOf = 1, preferences = { format: "factions", factionId: "rumin" }) {
    if (!authToken) {
      playMenuCue("denied");
      setMatchmakingStatus({ inQueue: false, message: "Sign in to use matchmaking." });
      return;
    }
    playMenuCue("commit");
    if (draftLeagueStatus.inQueue) { socket.emit("leaveDraftLeague"); setDraftLeagueStatus({ inQueue: false, message: "" }); }
    socket.emit("joinMatchmaking", {
      authToken, bestOf, gameMode: preferences.format,
      factionId: preferences.format === "factions" ? preferences.factionId : null,
      generalId: preferences.format === "factions" ? preferences.generalId : null
    });
  }

  function leaveMatchmaking() {
    socket.emit("leaveMatchmaking");
  }

  function joinDraftLeague(draftType = "player", bestOf = 1) {
    if (!authToken) {
      playMenuCue("denied");
      setDraftLeagueStatus({ inQueue: false, message: "Sign in to use draft league matchmaking." });
      return;
    }
    playMenuCue("commit");
    if (matchmakingStatus.inQueue) { socket.emit("leaveMatchmaking"); setMatchmakingStatus({ inQueue: false, message: "" }); }
    socket.emit("joinDraftLeague", { authToken, draftType, bestOf });
  }

  function leaveDraftLeague() {
    socket.emit("leaveDraftLeague");
  }

  function chooseFaction(factionId, generalId) {
    const faction = gameContent?.factions?.find((entry) => entry.id === factionId);
    const currentChoice = role === "player" && player ? lobby?.players?.[player] : null;
    const changingOnlyGeneral = currentChoice?.factionId === factionId && generalId && currentChoice?.generalId !== generalId;
    if (changingOnlyGeneral) {
      const general = (faction?.generals || (faction?.general ? [faction.general] : [])).find((entry) => entry.id === generalId);
      announceGeneral(factionId, general);
    } else {
      announceCommander(faction || factionId, "selected", faction?.commander?.name || faction?.name || "Commander", "Faction chosen");
    }
    socket.emit("selectFaction", { factionId, generalId });
  }

  function previewLobbyFaction(faction) {
    if (!faction?.id) return;
    setLobbyFactionPreviewId(faction.id);
    announceCommander(faction, "selected", faction.commander?.name || faction.name || "Commander", "Faction preview");
  }

  function setGameMode(mode) {
    socket.emit("setGameMode", { mode });
  }

  function startGame() {
    socket.emit("startGame");
  }

  function requestRematch() {
    socket.emit("requestRematch");
  }

  function declineRematch() {
    socket.emit("declineRematch");
  }

  async function submitFriendRequest() {
    setFriendsError("");
    try {
      const response = await fetch(`${SOCKET_URL}/api/friends`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ name: friendNameInput })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not add friend.");
      setFriendsData({ friends: data.friends || [], messages: data.messages || [], challenges: data.challenges || [] });
      setSelectedFriendId(data.friends?.find((friend) => friend.name.toLowerCase() === friendNameInput.trim().toLowerCase())?.id || selectedFriendId || data.friends?.[0]?.id || "");
      setFriendNameInput("");
    } catch (friendAddError) {
      setFriendsError(friendAddError.message);
    }
  }

  async function removeFriend(friendId) {
    setFriendsError("");
    try {
      const response = await fetch(`${SOCKET_URL}/api/friends/${friendId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove friend.");
      setFriendsData({ friends: data.friends || [], messages: data.messages || [], challenges: data.challenges || [] });
      setSelectedFriendId(data.friends?.[0]?.id || "");
      setFriendMessageInput("");
    } catch (friendRemoveError) {
      setFriendsError(friendRemoveError.message);
    }
  }

  async function sendFriendMessage(friendId) {
    setFriendsError("");
    try {
      const response = await fetch(`${SOCKET_URL}/api/friends/${friendId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ text: friendMessageInput })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send message.");
      setFriendsData({ friends: data.friends || [], messages: data.messages || [], challenges: data.challenges || [] });
      setSelectedFriendId(friendId);
      setFriendMessageInput("");
    } catch (friendMessageError) {
      setFriendsError(friendMessageError.message);
    }
  }

  function challengeFriend(friendId) {
    setFriendsError("");
    clearReconnectInfo();
    socket.emit("createFriendChallenge", { authToken, friendId }, (response) => {
      if (!response?.ok) {
        setFriendsError(response?.error || "Could not create friend challenge.");
        return;
      }
      loadFriends();
    });
  }

  function joinFriendChallenge(challenge) {
    setFriendsError("");
    clearReconnectInfo();
    socket.emit("joinRoom", {
      roomCode: challenge.roomCode,
      asSpectator: false,
      ...playerIdentityPayload()
    });
  }

  async function updateFriendChallenge(challengeId, action) {
    setFriendsError("");
    try {
      const response = await fetch(`${SOCKET_URL}/api/friend-challenges/${encodeURIComponent(challengeId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ action })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update challenge.");
      await loadFriends();
    } catch (challengeError) {
      setFriendsError(challengeError.message);
    }
  }


  function returnToMatches() {
    returnToMainMenu();
    navigateHomeArea("matches");
  }

  async function openEarnedCampaignPack(packId) {
    if (!packId || !authToken) return;
    await openBoosterPack(packId);
    returnToMainMenu();
    navigateHomeArea("build");
    setShowCollection("packs");
  }

  function returnToJourney() {
    returnToMainMenu();
    navigateHomeArea("journey");
  }

  function togglePayment(i) {
    if (attackMode?.from === "hand" && i === selectedAttackCardIndex) return;
    if (blockMode?.type === "handAttack" && selectedBlockCardIndexes.includes(i)) return;
    setPayments((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  }

  function selectAttackCard(i) {
    setSelectedAttackCardIndex(i);
    setPayments((prev) => prev.filter((x) => x !== i));
    setHandSelectionRole("payment");
  }

  function selectBlockCard(i) {
    setSelectedBlockCardIndex(selectedBlockCardIndexes.includes(i) ? null : i);
    setSelectedBlockCardIndexes((prev) => (prev.includes(i) ? [] : [i]));
    setPayments((prev) => prev.filter((x) => x !== i));
  }

  hotkeyActionsRef.current = {};

  const friendUnreadCounts = useMemo(() => (friendsData.friends || []).reduce((counts, friend) => {
    const lastRead = Date.parse(friendReadAt?.[account?.id]?.[friend.id] || 0);
    counts[friend.id] = (friendsData.messages || []).filter((message) => (
      message.fromId === friend.id &&
      message.toId === account?.id &&
      Date.parse(message.createdAt || 0) > lastRead
    )).length;
    return counts;
  }, {}), [account?.id, friendReadAt, friendsData.friends, friendsData.messages]);
  const friendUnreadTotal = useMemo(
    () => Object.values(friendUnreadCounts).reduce((sum, count) => sum + count, 0),
    [friendUnreadCounts]
  );

  function selectFriendWithReadReceipt(friendId, { markRead = true } = {}) {
    setSelectedFriendId(friendId);
    if (!markRead || !friendId || !account?.id) return;
    setFriendReadAt((prev) => ({
      ...prev,
      [account.id]: {
        ...(prev?.[account.id] || {}),
        [friendId]: new Date().toISOString()
      }
    }));
  }

  const canPlayAsPlayer = !!account || playAsGuest;
  const savedRoomCode = browserStorage.getItem(STORAGE_KEYS.roomCode) || "";
  const savedReconnectToken = browserStorage.getItem(STORAGE_KEYS.reconnectToken) || "";
  const savedRole = browserStorage.getItem(STORAGE_KEYS.role) || "";
  const hasSavedRoom = !!savedRoomCode && (!!savedReconnectToken || savedRole === "spectator");
  const completedCampaignChapters = Object.values(account?.progression?.campaign || {})
    .reduce((total, chapters) => total + (Array.isArray(chapters) ? chapters.length : 0), 0);
  const packCredits = Number(account?.collection?.packCredits || 0);
  const deckLibrary = account?.stats?.deckLibrary || { decks: [] };
  const activeDecks = (deckLibrary.decks || []).filter((deck) => !deck.archived);
  const constructedDecks = activeDecks.filter((deck) => deck.format === "constructed");
  const activeConstructedDeck = constructedDecks.find((deck) => deck.id === deckLibrary.activeConstructedDeckId)
    || constructedDecks[0]
    || account?.stats?.savedConstructedDeck
    || null;
  const featuredDecks = activeDecks.filter((deck) => deck.featured);
  const enrichedFeaturedDecks = featuredDecks.map((deck) => ({
    ...deck,
    featuredArt: getDeckFeaturedArt(deck, account?.collection?.collectorCatalog || [])
  }));
  const nextCampaignStep = getNextCampaignChapter(gameContent?.campaigns || {}, account?.progression?.campaign || {}, "rumin");
  if (collectorClaimToken) {
    return (
      <CollectorClaimScreen
        token={collectorClaimToken}
        serverUrl={SOCKET_URL}
        account={account}
        authToken={authToken}
        authMode={authMode}
        authForm={authForm}
        authError={authError}
        onAuthModeChange={setAuthMode}
        onAuthFormChange={setAuthForm}
        onSubmitAuth={submitAuth}
        onSignOut={signOut}
        onAccountUpdated={setAccount}
        onOpenCollection={() => closeCollectorClaim(true)}
        onDismiss={() => closeCollectorClaim(false)}
      />
    );
  }

  if (publicView?.type === "match") {
    return (
      <Suspense fallback={<SurfaceLoading label="match record" />}>
        <MatchRecordScreen
          match={publicViewData}
          loading={publicViewLoading}
          error={publicViewError}
          serverUrl={SOCKET_URL}
          onBack={closePublicView}
          onOpenProfile={(accountId) => openPublicView("profile", accountId)}
          onWatchReplay={(matchId) => openReplay(matchId)}
        />
      </Suspense>
    );
  }

  if (publicView?.type === "replay") {
    return (
      <Suspense fallback={<div className="loading">Loading replay...<progress className="sf-load-bar" aria-label="Loading replay" /></div>}>
        <MatchReplayScreen
          matchId={publicView.id}
          serverUrl={SOCKET_URL}
          initialReplay={publicView.replay}
          audioEnabled={!accountSoundMuted}
          onBack={() => publicView.record
            ? openPublicView("match", publicView.id, publicView.record)
            : openPublicView("match", publicView.id)}
          onOpenMatches={openMatchesFromPublicView}
        />
      </Suspense>
    );
  }

  if (publicView?.type === "profile") {
    return (
      <Suspense fallback={<SurfaceLoading label="player profile" />}>
        <PublicProfileScreen
          profile={publicViewData}
          loading={publicViewLoading}
          error={publicViewError}
          serverUrl={SOCKET_URL}
          onBack={closePublicView}
          onOpenMatch={(matchId) => openPublicView("match", matchId)}
          onOpenReplay={(matchId) => openReplay(matchId)}
        />
      </Suspense>
    );
  }

  if (homeArea === "studio" && !game && !lobby) {
    return (
      <main className="admin-page">
        <Suspense fallback={<SurfaceLoading label={brandText("SuitFire Admin", "Gauntlet Admin")} />}>
          <Studio
            serverUrl={SOCKET_URL}
            exitGuard={adminExitGuard}
            authToken={authToken}
            onSignIn={() => { adminSignInRequested.current = true; navigateHomeArea("profile"); }}
            onAuthorizedChange={setOwnerAuthorized}
            onClose={() => navigateHomeArea("journey")}
            onOpenMatch={(matchId) => openPublicView("match", matchId)}
            onOpenReplay={openReplay}
          />
        </Suspense>
      </main>
    );
  }

  if (!gameContent) {
    return (
      <main className="gauntlet-loading" style={{ "--loading-art": `url(${resolveAssetPath(presentationArt("/assets/gauntlet/kaiser-gauntlet.webp", { surface: "loading" }))})` }}>
        <section className="gauntlet-loading-shell" aria-labelledby="gauntlet-loading-title">
          <SuitFireBrand full />
          <div className="gauntlet-loading-copy">
            <span>Battle Net Terminal</span>
            <h1 id="gauntlet-loading-title">{gameContentError ? "Unable to connect" : brandText("Loading SuitFire", "Loading Gauntlet")}</h1>
            <p role="status" className={gameContentError ? "is-error" : ""}>
            {gameContentError || "Checking the server's game-content version..."}
            </p>
            {!gameContentError && <TransferProgress scope="startup" />}
            {gameContentError && <MenuButton onClick={loadGameContent}>Retry</MenuButton>}
          </div>
        </section>
      </main>
    );
  }

  if (openingTable) {
    return <main style={MENU_THEME.page}><div className="draft-entry">
      <h1>Opening your table</h1>
      {error ? <div className="draft-error" role="alert">{error}</div> : <><DraftProgress message={draftPending?.connecting ? "Connecting to the game server…" : role ? "Seat assigned. Waiting for the table state…" : "Waiting for the server to open your table…"} /><Elapsed attempt={openingTime} deadline={draftPending?.deadline} /></>}
      {(error || draftPending?.connecting || !draftPending) && <MenuButton variant="secondary" onClick={returnToMainMenu}>Main Menu</MenuButton>}
    </div></main>;
  }

  if (draftState || lobby?.gameMode === "draft") {
    return (
      <Suspense fallback={<DraftProgress message="Loading your draft…" />}><DraftScreen
        presentation={DRAFT_PRESENTATION}
        onCancelDraft={() => socket.emit("cancelDraft")}
        draft={draftState}
        lobby={lobby}
        player={player}
        isSpectator={role === "spectator"}
        account={account}
        deckRules={gameContent.deckRules}
        draftPending={draftPending}
        draftConnected={transportConnected && !matchReconnectPending}
        error={error}
        draftSaveMessage={draftSaveMessage}
        onBack={returnToMainMenu}
        onCopyRoom={copyRoomCode}
        onStartDraft={startDraft}
        onPickCard={pickDraftCard}
        onToggleDeckCard={toggleDraftDeckCard}
        onSaveDraftDeck={saveDraftDeck}
      /></Suspense>
    );
  }

  if (!role && !lobby) {
    const openCampaign = (factionId, chapterId = "") => {
      playMenuCue("panelOpen");
      setCampaignMusicFaction(factionId);
      setShowCampaign({ factionId, chapterId });
    };
    const openCollection = (view = "catalog") => { playMenuCue("panelOpen"); setShowCollection(view); };
    const collectionView = showCollection === true ? "packs" : showCollection;
    const savedDraftDecks = ["player", "bot", "sealed"].map((type) => activeDecks.find((deck) => deck.id === deckLibrary.activeDraftDeckIds?.[type]))
      .filter(Boolean);
    if (!savedDraftDecks.length && account?.stats?.savedDraftDeck) savedDraftDecks.push(account.stats.savedDraftDeck);
    let workflow = null;
    if (showCampaign) workflow = <CampaignScreen manifest={gameContent} onEnableGuest={() => setPlayAsGuest(true)} embedded key={showCampaign.factionId || "campaign"}
      initialFactionId={showCampaign.factionId} initialChapterId={showCampaign.chapterId}
      onFactionChange={setCampaignMusicFaction}
      onBack={() => navigateHomeArea("campaign")} onStartChapter={startCampaignChapter} canPlayAsPlayer={canPlayAsPlayer}
      account={account} campaigns={gameContent.campaigns} audioEnabled={!accountSoundMuted && !menuAudioSettings.masterMuted}
      />;
    else if (showCollection) workflow = <SetupFrame wide={collectionView === "decks"} title={collectionView === "decks" ? "Deck Editor" : collectionView === "catalog" ? "Card Collection" : "Earned Packs"}
      description="Owned cards, saved deck versions, and legal format choices." onBack={() => { if (confirmLeaveDeck()) setShowCollection(false); }}
      backLabel={playerRoute.view === "ranked" ? "Return to Ranked Setup" : playerRoute.page === "play" ? "Back to Play" : "Back to Decks & Cards"}>
      <CollectionPanel key={collectionView} onDirtyChange={setDeckDirty} account={account} initialView={collectionView} deckRules={gameContent.deckRules}
        lastOpenedPack={lastOpenedPack} openingPackId={openingPackId} onOpenPack={openBoosterPack} onBuyPack={buyBoosterPack}
        onBuyGameplayPack={buyGameplayPack} onBuyTimetwisters={buyTimetwisters} economyPending={economyPending}
        deckStore={{ endpoint: SOCKET_URL, token: authToken, accountId: account?.id, onAccount: setAccount }}
        onSaveConstructedDeck={saveConstructedDeck} onDeckAction={updateDeck} onOpenMatch={(id) => openPublicView("match", id)} />
      {!account && <MenuButton onClick={() => navigateHomeArea("profile")}>Sign in to save decks and open earned packs</MenuButton>}
    </SetupFrame>;
    else if (showTutorial) workflow = <TutorialScreen embedded onBack={() => setShowTutorial(false)}
      onPlayBasicAi={() => startTutorialVsAi("basic")} onPlayFactionAi={() => startTutorialVsAi("factions")} canPlayAsPlayer={canPlayAsPlayer} />;
    return <Suspense fallback={<SurfaceLoading label="Command Deck" />}>
      {gameContentError && <aside role="status">Showing the bundled game catalog. Online services may be unavailable. <button onClick={loadGameContent}>Reconnect</button></aside>}
      <PlayerMenuExperience authToken={authToken} serverUrl={SOCKET_URL} factionIds={Object.keys(gameContent.campaigns || {})} route={playerRoute} onNavigate={navigateHomeArea} account={account} ownerAuthorized={ownerAuthorized}
        playingTitle={playingTitle} musicPaused={!musicEnabled} audioMuted={effectiveMenuAudioSettings.masterMuted} onToggleAudio={toggleMenuMasterMute}
        content={gameContent} workflow={workflow}
        actions={{
          basicAi: () => startTutorialVsAi("basic"), factionAi: () => startTutorialVsAi("factions"),
          createDuel: createRoom, createFreeForAll: createFreeForAllRoom, createDraft: createDraftRoom, createBotDraft: createBotDraftRoom, createSealed: createSealedRoom, setDraftSet: setDraftSetId,
          roomCode: roomCodeInput, setRoomCode: setRoomCodeInput, joinRoom, pending: !!draftPending,
          resume: resumeSavedRoom, campaign: openCampaign, tutorial: () => setShowTutorial(true), collection: openCollection,
          signInForDraft: () => { setReturnToDraftAfterAuth(true); navigateHomeArea("profile"); },
          joinRanked: joinMatchmaking, leaveRanked: leaveMatchmaking, joinDraftQueue: joinDraftLeague, leaveDraftQueue: leaveDraftLeague,
          activateDeck: (id) => updateDeck(id, "activate"), joinChallenge: joinFriendChallenge, declineChallenge: (id) => updateFriendChallenge(id, "decline")
        }}
        state={{
          hasSavedRoom, savedRoomCode, completedChapters: completedCampaignChapters, nextCampaign: nextCampaignStep,
          packCredits, draftSetId, deck: activeConstructedDeck, constructedDecks: constructedDecks.map(deck => ({ ...deck, generalId: getCurrentDeckVersion(deck)?.generalId })), savedDraftDecks, ranked: matchmakingStatus, draftQueue: draftLeagueStatus,
          season: activeSeason, error, unread: friendUnreadTotal,
          invitations: (friendsData.challenges || []).filter((challenge) => challenge.toId === account?.id && challenge.status === "pending")
        }}
        slots={{
          account: <><AccountPanel account={account} mode={authMode} form={authForm} error={authError} notice={authNotice} onRecoveryEmail={updateRecoveryEmail} onModeChange={setAuthMode}
            onFormChange={setAuthForm} onSubmit={submitAuth} onSignOut={signOut} />
            {!account && <div className="cd-panel"><label htmlFor="guest-name">Guest name</label><input id="guest-name" value={guestName} onChange={(event) => setGuestName(event.target.value)} maxLength={24} /><p>Guest play is ready from Play. Your progress stays in this session.</p></div>}</>,
          profileIdentity: <IdentityDossierHero account={account} featuredDecks={enrichedFeaturedDecks} authToken={authToken} serverUrl={SOCKET_URL} onAccountUpdated={setAccount} />,
          profileExtras: <details className="cd-profile-extras"><summary>Portrait, featured decks & campaign achievements</summary>
            <CurrencyWallet economy={account?.economy} compact />
            <section className="cd-featured-decks" aria-labelledby="cd-featured-title"><div className="cd-section-line"><h2 id="cd-featured-title">Featured decks</h2><button disabled={!account} onClick={() => openCollection("decks")}>Manage Featured Decks</button></div>
              {enrichedFeaturedDecks.length ? <div className="cd-featured-grid">{enrichedFeaturedDecks.map((deck) => <article key={deck.id} className="cd-panel">
                {deck.format === "constructed" ? <DeckShowcase deck={deck} cards={[...(account?.collection?.catalog?.[deck.factionId] || []), ...(account?.collection?.catalog?.neutral || [])]} collectorCatalog={account?.collection?.collectorCatalog || []} compact /> : <DeckVisual deck={deck} decorative />}
                <h3>{deck.name}</h3><p>{deck.factionName || deck.factionId} · {deck.format === "draft" ? limitedDeckSourceLabel(deck.draftType) : "Constructed"}</p><p>{deck.record?.wins || 0} wins · {deck.record?.losses || 0} losses · {deck.record?.draws || 0} draws</p>
              </article>)}</div> : <p>Feature up to three decks from your Deck Library to display them here.</p>}
            </section>
            <ProgressionPanel account={account} campaigns={gameContent.campaigns} onSelectCosmetic={selectAccountCosmetic} />
          </details>,
          record: <Suspense fallback={<SurfaceLoading label="competitive record" />}><CompetitiveIdentityPanel profile={competitiveProfile} loading={competitiveProfileLoading} error={competitiveProfileError}
            onOpenProfile={(id) => openPublicView("profile", id)} onOpenMatch={(id) => openPublicView("match", id)} onOpenReplay={openReplay} /></Suspense>,
          economy: <Suspense fallback={<SurfaceLoading label="Gold and Library" />}><EconomyConsole serverUrl={SOCKET_URL} authToken={authToken} onAccountUpdated={setAccount} /></Suspense>,
          events: <Suspense fallback={<SurfaceLoading label="official events" />}>{playerRoute.view === "para"
            ? <ParaEventHub serverUrl={SOCKET_URL} authToken={authToken} socket={socket} onOpenMatch={(id) => openPublicView("match", id)} />
            : <EventHub serverUrl={SOCKET_URL} socket={socket} authToken={authToken} account={account} factions={gameContent.factions} onAccountUpdated={setAccount} onError={setError} />}</Suspense>,
          lore: <><Suspense fallback={<SurfaceLoading label="faction lore" />}><FactionLoreScreen embedded manifest={gameContent} onBack={() => navigateHomeArea("campaign")} onOpenCampaign={(factionId) => openCampaign(factionId)} /></Suspense><Suspense fallback={<p>Loading set reference…<progress className="sf-load-bar" aria-label="Loading set reference" /></p>}><LegaciesPanel set={gameContent.upcomingSets?.find((set) => set.id === "legacies")} /></Suspense></>,
          standings: <SeasonStandings season={activeSeason} standings={leaderboard} playerStanding={playerSeasonStanding} lifetimeStandings={lifetimeLeaderboard} error={leaderboardError} onOpenProfile={(id) => openPublicView("profile", id)} />,
          liveMatches: <ActiveSeasonMatches season={activeSeason} matches={activeSeasonMatches} error={activeSeasonMatchesError} onSpectate={spectateSeasonMatch} />,
          recentMatch: <Suspense fallback={<section className="cd-utility"><div><strong>Match history</strong><small>Loading saved games…<progress className="sf-load-bar" aria-label="Loading saved games" /></small></div><button onClick={() => navigateHomeArea("matches")}>Open Matches</button></section>}><RecentMatchShortcut account={account} authToken={authToken} serverUrl={SOCKET_URL} onOpenReplay={openReplay} onOpenMatches={() => navigateHomeArea("matches")} /></Suspense>,
          matches: <Suspense fallback={<SurfaceLoading label="match history" />}><MatchesHub account={account} authToken={authToken} serverUrl={SOCKET_URL}
            view={playerRoute.view || "recent"} hideStandings season={activeSeason} standings={leaderboard} playerStanding={playerSeasonStanding} lifetimeStandings={lifetimeLeaderboard} seasonError={leaderboardError}
            onOpenProfile={(id) => openPublicView("profile", id)} onOpenMatch={(id, record) => openPublicView("match", id, record || null)} onOpenReplay={openReplay}
            onOpenRanked={() => navigateHomeArea("compete", "ranked")} /></Suspense>,
          draftLibrary: <DeckLibraryPanel library={{ ...deckLibrary, decks: (deckLibrary.decks || []).filter((deck) => deck.format === "draft") }}
            collectorCatalog={account?.collection?.collectorCatalog || []} catalog={account?.collection?.catalog || {}} onSelect={() => {}}
            onNew={() => openCollection("decks")} onRename={(id, name) => updateDeck(id, "rename", { name })} onAction={(id, operation) => updateDeck(id, operation).catch((failure) => setError(failure.message))} onOpenMatch={(id) => openPublicView("match", id)} />,
          community: <FriendsPanel account={account} friendsData={friendsData} selectedFriendId={selectedFriendId} friendName={friendNameInput}
            messageText={friendMessageInput} error={friendsError} onSelectFriend={selectFriendWithReadReceipt} onFriendNameChange={setFriendNameInput}
            onMessageTextChange={setFriendMessageInput} onAddFriend={submitFriendRequest} onRemoveFriend={removeFriend} onSendMessage={sendFriendMessage}
            onChallengeFriend={challengeFriend} onJoinChallenge={joinFriendChallenge} onUpdateChallenge={updateFriendChallenge} onRefresh={loadFriends}
            unreadCounts={friendUnreadCounts} unreadTotal={friendUnreadTotal} view={playerRoute.view} />,
          rulebook: <RulebookPanel />,
          settings: <div className="cd-settings">
            <section className="cd-panel"><h2>Sound & Music</h2><p>Your existing music, interface, and ambience preferences.</p><MenuAudioControl inline trackKey={activeMusicTrack} onTrackChange={setMenuMusicTrack}
              musicEnabled={musicEnabled} musicVolume={musicVolume} onMusicToggle={() => setMusicEnabled((value) => !value)} onMusicVolumeChange={setMusicVolume}
              settings={menuAudioSettings} onSettingsChange={updateMenuAudioSettings} accountSoundMuted={accountSoundMuted}
              onMasterMuteToggle={toggleMenuMasterMute} playCue={playMenuCue} /></section>
            <section className="cd-panel"><h2>Display & Accessibility</h2><label className="cd-toggle-row"><input type="checkbox" checked={showHelperLabels} onChange={(event) => setShowHelperLabels(event.target.checked)} /> Show extra helper labels in gameplay</label>
              <p>Menus always explain each action. Keyboard focus is visible; motion follows your device’s reduced-motion setting. Browser zoom is supported.</p>
              <button onClick={() => { setShowHotkeys(true); }}>Gameplay keyboard shortcuts</button><HotkeyWindow visible={showHotkeys} onClose={() => setShowHotkeys(false)} />
            </section>{MENU_LAYOUT_CUSTOMIZATION_ENABLED && <section className="cd-panel"><h2>Page Layouts</h2><p>Arrange optional shortcuts from Profile or More on any supported landing page.</p><button onClick={() => navigateHomeArea("profile")}>Open Page Layout Preferences</button></section>}
            <section className="cd-panel"><h2>Support</h2><DonateButton onUnavailable={() => setSupportMessage("Support link coming soon.")} />{supportMessage && <p role="status">{supportMessage}</p>}</section>
          </div>
        }} />
    </Suspense>;
  }

  if (!game) {
    const myFactionId = role === "player" ? lobby?.players?.[player]?.factionId || null : null;
    const isBasicMode = lobby?.gameMode === "basic";
    const isFreeForAllMode = lobby?.gameMode === "freeForAll";
    const lobbyPlayerNumbers = Object.keys(lobby?.players || {}).map(Number).sort((a, b) => a - b);
    const connectedLobbyPlayers = lobbyPlayerNumbers.filter((p) => lobby?.players?.[p]?.connected);
    const lobbyFactions = lobby?.factions || [];
    const orderedLobbyFactions = orderFactionEntries(lobbyFactions);
    const focusedLobbyFactions = featuredFactionEntries(orderedLobbyFactions);
    const selectedLobbyFaction = lobbyFactions.find((faction) => faction.id === myFactionId);
    const visibleLobbyFactions = showAllLobbyFactions
      ? orderedLobbyFactions
      : selectedLobbyFaction && !focusedLobbyFactions.some((faction) => faction.id === selectedLobbyFaction.id)
        ? [...focusedLobbyFactions, selectedLobbyFaction]
        : focusedLobbyFactions;
    const lobbyPreviewFaction = lobbyFactions.find((faction) => faction.id === lobbyFactionPreviewId)
      || lobbyFactions.find((faction) => faction.id === myFactionId)
      || lobbyFactions[0]
      || null;
    const bothReady = isFreeForAllMode
      ? connectedLobbyPlayers.length >= 2 && connectedLobbyPlayers.every((p) => !!lobby?.players?.[p]?.factionId)
      : isBasicMode
        ? lobby?.players?.[1]?.connected && lobby?.players?.[2]?.connected
        : lobby?.players?.[1]?.factionId && lobby?.players?.[2]?.factionId;
    const myStartConfirmed = role === "player" ? !!lobby?.players?.[player]?.readyToStart : false;
    const lobbyReadyBar = (
      <div className="lobby-ready-bar">
        <div>
          <span>{myStartConfirmed ? "Ready confirmed" : "Final decision"}</span>
          <strong>{isFreeForAllMode ? "All seated players choose a faction and confirm." : "Both players must confirm before the match begins."}</strong>
        </div>
        <MenuButton onClick={startGame} disabled={!bothReady}>{myStartConfirmed ? "Waiting for Other Player" : "Confirm Start"}</MenuButton>
      </div>
    );

    return (
      <div className="lobby-page menu-page area-play" style={{ ...MENU_THEME.page, "--area-image": `url(${resolveAssetPath(AREA_BACKGROUNDS.play)})` }}>
        <div className="lobby-frame menu-frame" style={MENU_THEME.frame}>
        <div className="app-layout-122">
          <div>
            <SuitFireBrand full />
            <h1 className="app-layout-124">{brandText("SuitFire", "Gauntlet Online")}</h1>
          </div>
          <div className="app-layout-125">
            <HelperToggle enabled={showHelperLabels} onToggle={() => setShowHelperLabels((value) => !value)} light />
            <RoomCodeDisplay
              code={lobby?.roomCode}
              roleLabel={role === "spectator" ? "Spectator" : `Player ${player}`}
              onCopy={copyRoomCode}
              color="#bfdbfe"
            />
            <MenuButton variant="secondary" onClick={returnToMainMenu}>Main Menu</MenuButton>
          </div>
        </div>
        {copyNotice && <div className="app-layout-114">{copyNotice}</div>}
        <details className="lobby-share"><summary>{brandText("Share SuitFire · site QR code", "Share Gauntlet · site QR code")}</summary><ShareGameQrCard /></details>
        {account && <p className="app-layout-126"><strong>Account:</strong> {account.name}</p>}
        {error && <div className="app-layout-115"><strong>Error:</strong> {error}</div>}
        <MenuCard className="lobby-command-panel" title="Table Command">
          <div className="lobby-command-meta">
            <span><small>Format</small><strong>{isFreeForAllMode ? "Free-for-all" : isBasicMode ? "Basic Mode" : "Faction Mode"}</strong></span>
            <span><small>Spectators</small><strong>{lobby?.spectatorCount || 0}</strong></span>
          </div>
          <LobbySeatGrid lobby={lobby} />
          {role === "player" && !isFreeForAllMode && (
            <div className="lobby-mode-row">
              <div><span>Room rules</span><small>{player === 1 ? "Choose before both players confirm." : "Player 1 controls the room mode."}</small></div>
              <div>
                <MenuButton onClick={() => setGameMode("factions")} disabled={player !== 1 || !isBasicMode || lobby?.ranked}>Faction Mode</MenuButton>
                <MenuButton variant="secondary" onClick={() => setGameMode("basic")} disabled={player !== 1 || isBasicMode || lobby?.ranked}>Basic Mode</MenuButton>
              </div>
            </div>
          )}
          <HelperText enabled={showHelperLabels}>{isFreeForAllMode ? "Each connected seat must choose a faction and confirm. Empty seats can stay open." : "Both player seats need to be ready before the match begins."}</HelperText>
        </MenuCard>
        {role === "player" && (
          <>
            {!isBasicMode && lobbyPreviewFaction && (
              <section className="lobby-faction-command" aria-labelledby="lobby-faction-heading">
                <div className="lobby-section-heading">
                  <div><span>Choose Your Command</span><h2 id="lobby-faction-heading">Select Your Faction</h2></div>
                  <small>{myFactionId ? `${lobbyFactions.find((faction) => faction.id === myFactionId)?.name || "Faction"} selected` : "Start with one of four featured factions"}</small>
                </div>
                <div className="lobby-faction-tabs" role="tablist" aria-label="Factions">
                  {visibleLobbyFactions.map((faction) => {
                    const previewed = lobbyPreviewFaction.id === faction.id;
                    const selected = myFactionId === faction.id;
                    const factionTheme = getFactionTheme(faction.id);
                    return (
                      <button
                        key={faction.id}
                        type="button"
                        role="tab"
                        aria-selected={previewed}
                        className={`faction-${faction.id}`}
                        onClick={() => previewLobbyFaction(faction)}
                        style={{ "--faction-accent": factionTheme.primary }}
                      >
                        <span className="lobby-faction-thumb" style={{ backgroundImage: `url(${resolveAssetPath(getFactionArtwork(faction.id, faction.cardImage) || "/assets/gauntlet/ui/faction-art-unavailable.svg")})` }} />
                        <span><strong>{faction.name}</strong><small>{selected ? "Selected" : previewed ? "Viewing" : "Inspect"}</small></span>
                      </button>
                    );
                  })}
                </div>
                {orderedLobbyFactions.length > focusedLobbyFactions.length && <div className="lobby-roster-toggle"><span>{showAllLobbyFactions ? `Showing all ${orderedLobbyFactions.length} playable factions.` : "Featured roster: Rumin, Sheen, Frumo, and Bizi."}</span><button type="button" onClick={() => setShowAllLobbyFactions((value) => !value)}>{showAllLobbyFactions ? "Show featured four" : `Explore all ${orderedLobbyFactions.length} factions`}</button></div>}
                {lobbyReadyBar}
                {lobbyFactions.find((faction) => faction.id === myFactionId)?.generals && <FactionLoadoutPicker factions={lobbyFactions} factionId={myFactionId} generalId={lobby.players[player]?.generalId} showFaction={false} onChange={chooseFaction} />}
                <div className="lobby-faction-detail">
                  <FactionChoiceCard
                    faction={lobbyPreviewFaction}
                    selected={myFactionId === lobbyPreviewFaction.id}
                    onSelect={(factionId) => {
                      setLobbyFactionPreviewId(factionId);
                      chooseFaction(factionId);
                    }}
                  />
                </div>
              </section>
            )}
            {isBasicMode && (
              <>
                <MenuCard title="Basic Mode">
                  <p className="app-layout-127">{brandText("No faction cards, no faction powers, and no faction bonuses. Just the core SuitFire combat rules.", "No faction cards, no faction powers, and no faction bonuses. Just the core Gauntlet combat rules.")}</p>
                </MenuCard>
                {lobbyReadyBar}
              </>
            )}
          </>
        )}
        {role === "spectator" && <MenuCard title="Watching Lobby"><p>Waiting for the players to start the game.</p></MenuCard>}
        </div>
      </div>
    );
  }

  const isSpectator = role === "spectator";
  const me = !isSpectator ? game.players[player] : null;
  const isFreeForAllGame = game.gameMode === "freeForAll";
  const opponent = !isSpectator && !isFreeForAllGame ? game.players[player === 1 ? 2 : 1] : null;
  const isBasicGame = game.gameMode === "basic";
  const useBabylonMatchRenderer = babylonGameplayActive;
  const isMyPriority = !isSpectator && game.priority === player;
  const myTheme = !isSpectator && me ? getFactionTheme(me.faction.id) : FACTION_COLORS.default;
  const oppTheme = !isSpectator && opponent ? getFactionTheme(opponent.faction.id) : FACTION_COLORS.default;
  const boardBackground = !isSpectator && me ? getBoardBackground(me.faction.id) : "linear-gradient(135deg, #f8fafc 0%, #e5e7eb 100%)";
  const battlefieldTexture = getBattlefieldTexture(me?.faction?.id || opponent?.faction?.id || "rumin");
  const tabletopBoardBackground = `
    radial-gradient(circle at 50% 22%, rgba(255, 214, 140, 0.12), transparent 28%),
    ${battlefieldTexture},
    linear-gradient(180deg, rgba(8, 5, 3, 0.44), rgba(8, 5, 3, 0.76)),
    ${boardBackground},
    repeating-linear-gradient(90deg, rgba(92, 52, 25, 0.44) 0 2px, transparent 2px 140px),
    linear-gradient(90deg, #2a160b 0%, #5b341b 42%, #2b170d 100%)
  `;
  const gameIsOver = game.phase === "gameOver" || game.winner != null;
  const matchPlayerNumbers = Object.keys(game.players || {}).map(Number).sort((a, b) => a - b);
  const defeatPending = !gameIsOver && matchPlayerNumbers.length === 2
    && matchPlayerNumbers.some((playerNumber) => Number(game.players?.[playerNumber]?.life) <= 0);
  const defeatPendingMessage = defeatPending
    ? "Defeat pending — life is checked when both players pass to end active play. You may still attack, block, activate abilities, and regain life; higher life wins, and equal life is a draw."
    : "";

  if (useBabylonMatchRenderer) {
    return (
      <MatchRendererBoundary resetKey={game.matchId} onLeaveMatch={returnToMainMenu}>
        <Suspense fallback={<div className="loading">Loading the match display…<progress className="sf-load-bar" aria-label="Loading the match display" /><Elapsed /></div>}>
          <LiveBabylonMatchExperience
            key={game.matchId}
            session={liveMatchSessionRef.current}
            completion={completionEnvelope}
            campaignContinuationReady={!authToken || completionAccountReadyMatchId === game.matchId}
            onContinueCampaign={continueCampaignChapter}
            onContinueJourney={returnToJourney}
            onOpenReplay={gameIsOver && game.matchId ? () => openReplay(game.matchId) : null}
            onOpenMatches={returnToMatches}
            onOpenEarnedPack={openEarnedCampaignPack}
            options={{
              forceAccessible: !shouldUseProductionMatchRenderer(),
              audioEnabled: !accountSoundMuted,
              cardBackAsset: game.players?.[player]?.profile?.equipment?.cardBack?.url || resolveCardBackAsset(game.players?.[player]?.profile?.cosmetics?.selectedCardBack),
              serverUrl: SOCKET_URL,
              onAudioEnabledChange: (enabled) => {
                if (account?.id) setSignedInSoundMuted(!enabled);
                else setAccountSoundMuted(!enabled);
              },
              onRejectedAction: factionVoiceFor,
              commanderAnnouncement: factionVoice,
              onFactionCardClick: announceFactionFeatureClick,
              tutorialGuidance: game.players?.[2]?.opponentKind === "training-ai"
            }}
            onLeaveMatch={returnToMainMenu}
          />
        </Suspense>
      </MatchRendererBoundary>
    );
  }

  if (gameIsOver) {
    const resultProjection = projectPostMatchResult({ completion: completionEnvelope, game, playerNum: player });
    const isDraw = resultProjection.outcome === "draw";
    const didWin = !isSpectator && resultProjection.outcome === "win";
    const didLose = !isSpectator && resultProjection.outcome === "loss";
    const resultTitle = resultProjection.title;
    const resultDetail = resultProjection.finalMessage || (isDraw ? "The game ended in a draw." : `Player ${resultProjection.winnerPlayerNum} wins.`);
    const resultColor = isDraw ? "#dbeafe" : didWin ? "#dcfce7" : didLose ? "#fee2e2" : "#f3f4f6";
    const resultBorder = isDraw ? "#2563eb" : didWin ? "#16a34a" : didLose ? "#dc2626" : "#111827";
    const celebrationAccent = isDraw ? "#60a5fa" : didWin ? myTheme.primary : "#ef4444";
    const confettiPieces = Array.from({ length: 18 }, (_, index) => index);
    const nextCampaignChapter = completionEnvelope?.campaign?.nextMission?.status === "available"
      ? completionEnvelope.campaign.nextMission
      : null;
    const campaignClearType = completionEnvelope?.campaign?.firstClear ? "First clear" : completionEnvelope?.campaign?.repeatClear ? "Repeat clear" : null;
    const boosterCreditDelta = Number(completionEnvelope?.rewards?.boosterCreditDelta || 0);
    const campaignPackReward = completionEnvelope?.rewards?.campaignPack || null;
    const eventReward = completionEnvelope?.event || null;
    const unlockedCardStyles = completionEnvelope?.rewards?.cardStylesUnlocked || [];
    const goldDelta = Number(completionEnvelope?.rewards?.goldDelta || 0);
    const dailyQuestsCompleted = completionEnvelope?.rewards?.dailyQuestsCompleted || [];
    const unlockedAchievements = completionEnvelope?.rewards?.achievementsUnlocked || [];
    const unlockedCosmetics = completionEnvelope?.rewards?.cosmeticsUnlocked || [];
    const campaignEndDialogue = didWin && game.campaign ? buildCampaignEndDialogue(game.campaign) : [];
    const canRematch = !isSpectator
      && !game.campaign
      && game.gameMode !== "freeForAll"
      && lobby?.gameMode !== "draft"
      && !lobby?.players?.[1]?.isAI
      && !lobby?.players?.[2]?.isAI
      && !game.players?.[1]?.isAI
      && !game.players?.[2]?.isAI
      && game.players?.[2]?.opponentKind !== "training-ai";
    const rematchRequestedByMe = rematchStatus.requestedBy === player;
    const rematchRequestedByOpponent = !!rematchStatus.requestedBy && rematchStatus.requestedBy !== player;

    return (
      <div style={{ minHeight: "100dvh", boxSizing: "border-box", padding: 18, display: "grid", placeItems: "center", background: `${getBattlefieldTexture(me?.faction?.id || "rumin")}, ${boardBackground}`, fontFamily: "Arial, sans-serif" }}>
        <style>{`
          @keyframes gauntletConfettiFall {
            from { transform: translateY(-60px) rotate(0deg); opacity: 0; }
            18% { opacity: 1; }
            to { transform: translateY(380px) rotate(460deg); opacity: 0; }
          }
          @keyframes resultBannerPulse {
            0%, 100% { box-shadow: 0 18px 50px rgba(0,0,0,0.34), 0 0 0 rgba(255,255,255,0); }
            50% { box-shadow: 0 22px 64px rgba(0,0,0,0.42), 0 0 30px ${celebrationAccent}55; }
          }
          .result-confetti {
            position: absolute;
            inset: 0;
            pointer-events: none;
            overflow: hidden;
            border-radius: 18px;
          }
          .result-confetti span {
            position: absolute;
            top: -24px;
            width: 8px;
            height: 14px;
            background: ${celebrationAccent};
            animation: gauntletConfettiFall 1500ms ease-in infinite;
          }
        `}</style>
        <div style={{ position: "relative", overflow: "hidden", width: "min(760px, 100%)", border: `3px solid ${resultBorder}`, borderRadius: 18, background: `linear-gradient(180deg, rgba(255,247,220,0.96), ${resultColor})`, boxShadow: "0 18px 50px rgba(0,0,0,0.34)", padding: 28, textAlign: "center", animation: didWin ? "resultBannerPulse 1800ms ease-in-out infinite" : undefined }}>
          {didWin && (
            <div className="result-confetti">
              {confettiPieces.map((piece) => (
                <span key={piece} style={{ left: `${(piece * 37) % 100}%`, background: piece % 3 === 0 ? "#fde68a" : piece % 3 === 1 ? celebrationAccent : "#f97316", animationDelay: `${piece * 80}ms`, animationDuration: `${1200 + (piece % 5) * 120}ms` }} />
              ))}
            </div>
          )}
          <div style={{ color: myTheme.primary, fontSize: 13, fontWeight: "bold", textTransform: "uppercase", letterSpacing: 2, marginBottom: 8 }}>{didWin && game.campaign ? "After Battle" : "Match Result"}</div>
          <h1 className="app-layout-128">{resultTitle}</h1>
          <p className="app-layout-129">{resultDetail}</p>
          <div className="app-layout-130">
            <div><strong>Match ID:</strong> {resultProjection.matchId || "Pending"}</div>
            {game.campaign && <div><strong>Chapter outcome:</strong> {campaignClearType || (didWin ? "Cleared" : "Not cleared")}</div>}
            {campaignPackReward && <div><strong>Campaign reward:</strong> {campaignPackReward.name} × {campaignPackReward.count}</div>}
            {completionEnvelope && !campaignPackReward && <div><strong>Pack credits:</strong> {boosterCreditDelta > 0 ? `+${boosterCreditDelta}` : boosterCreditDelta}</div>}
            {eventReward && <div><strong>Event run:</strong> {eventReward.wins} win{eventReward.wins === 1 ? "" : "s"} · {eventReward.losses} loss{eventReward.losses === 1 ? "" : "es"}{eventReward.status === "complete" ? " · run complete" : ""}</div>}
            {unlockedCardStyles.map((styleId) => <div key={styleId}><strong>Card style earned:</strong> {styleId.split(":")[0].replaceAll("-", " ")}</div>)}
            {goldDelta > 0 && <div><strong>Daily quest gold:</strong> +{goldDelta.toLocaleString()}</div>}
            {dailyQuestsCompleted.length > 0 && <div><strong>Quests completed:</strong> {dailyQuestsCompleted.map((quest) => `${quest.name} (+${quest.gold} gold)`).join(", ")}</div>}
            {completionEnvelope?.season && <div><strong>{completionEnvelope.season.displayName}:</strong> {String(completionEnvelope.season.seriesResult || completionEnvelope.season.result).toUpperCase()} · {completionEnvelope.season.pointsDelta > 0 ? "+" : ""}{completionEnvelope.season.pointsDelta} points · {completionEnvelope.season.record?.points || 0} total{completionEnvelope.season.rank ? ` · rank #${completionEnvelope.season.rank}` : ""}</div>}
            {unlockedAchievements.length > 0 && <div><strong>Achievements:</strong> {unlockedAchievements.map((achievement) => achievement.name || achievement.id).join(", ")}</div>}
            {unlockedCosmetics.length > 0 && <div><strong>Cosmetics:</strong> {unlockedCosmetics.map((cosmetic) => cosmetic.id).join(", ")}</div>}
          </div>
          {didWin && game.campaign?.afterBattle && (
            <div style={{ margin: "0 auto 20px auto", maxWidth: 620, padding: 14, borderRadius: 10, background: "rgba(15,23,42,0.08)", border: `1px solid ${resultBorder}`, textAlign: "left", lineHeight: 1.45, color: "#2f1c10" }}>
              <strong>After Battle:</strong> {game.campaign.afterBattle}
            </div>
          )}
          {didWin && <Suspense fallback={null}>
            {game.campaign?.cinematic ? (
              <CampaignCinematic
                cinematic={game.campaign.cinematic}
                factionId={game.campaign.factionId}
                audioEnabled={!accountSoundMuted}
                lines={campaignEndDialogue}
                audio={game.campaign.endDialogueAudio}
                track={game.campaign.endDialogueTrack}
                autoPlayKey={`${game.campaign.chapterId}-cinematic`}
              />
            ) : (
              <CampaignDialogueBlock
                title="Ending Dialogue"
                factionId={game.campaign?.factionId}
                audioEnabled={!accountSoundMuted}
                lines={campaignEndDialogue}
                audio={game.campaign?.endDialogueAudio}
                track={game.campaign?.endDialogueTrack}
                autoPlayKey={game.campaign?.chapterId ? `${game.campaign.chapterId}-ending` : ""}
                light
              />
            )}
          </Suspense>}
          <div className="app-layout-131">
            {(resultProjection.canonicalAvailable
              ? resultProjection.participants
              : Object.keys(game.players || {}).map(Number).sort((a, b) => a - b).map((p) => ({
                  playerNum: p,
                  displayName: getGamePlayerName(game, p),
                  faction: game.players[p].faction,
                  finalLife: game.players[p].life
                }))).map((participant) => {
              const p = Number(participant.playerNum);
              const theme = getFactionTheme(participant.faction?.id || "basic");
              return (
                <div key={p} style={{ border: `1px solid ${theme.border}`, borderRadius: 8, background: "rgba(255,255,255,0.72)", padding: 12 }}>
                  <div style={{ fontWeight: "bold", color: theme.primary }}>{participant.displayName || `Player ${p}`} <span className="app-layout-132">(Player {p})</span> - {participant.faction?.name || "Basic"}</div>
                  <div>{participant.finalLife} life</div>
                </div>
              );
            })}
          </div>
          <div className="app-layout-133">
            {campaignPackReward && (
              <MenuButton
                disabled={Boolean(authToken) && completionAccountReadyMatchId !== game.matchId}
                onClick={() => openEarnedCampaignPack(campaignPackReward.packId)}
              >
                Open earned pack
              </MenuButton>
            )}
            {nextCampaignChapter && (
              <MenuButton
                disabled={Boolean(authToken) && completionAccountReadyMatchId !== game.matchId}
                onClick={() => continueCampaignChapter(completionEnvelope.campaign.factionId, nextCampaignChapter.chapterId)}
              >
                Next Mission: {nextCampaignChapter.title}
              </MenuButton>
            )}
            {game.campaign && (
              <MenuButton
                variant="secondary"
                onClick={() => {
                  socket.emit("leaveRoom");
                  resetSelections();
                  setGame(null);
                  setLobby(null);
                  setRole(null);
                  setPlayer(null);
                  setShowCampaign(true);
                }}
              >
                Campaign
              </MenuButton>
            )}
            {!game.campaign && <MenuButton onClick={returnToJourney}>Continue Journey</MenuButton>}
            {canRematch && (
              <MenuButton onClick={requestRematch} disabled={rematchRequestedByMe}>
                {rematchRequestedByOpponent ? "Accept Rematch" : rematchRequestedByMe ? "Rematch Requested" : "Request Rematch"}
              </MenuButton>
            )}
            {game.matchId && (
              <MenuButton variant="secondary" onClick={() => openReplay(game.matchId)}>Watch Replay</MenuButton>
            )}
            <MenuButton variant="secondary" onClick={returnToMatches}>Matches</MenuButton>
            {canRematch && rematchRequestedByOpponent && <MenuButton variant="secondary" onClick={declineRematch}>Decline</MenuButton>}
            <MenuButton variant={nextCampaignChapter || !game.campaign ? "secondary" : "primary"} onClick={returnToMainMenu}>Main Menu</MenuButton>
          </div>
          {canRematch && rematchStatus.message && <p className="app-layout-134">{rematchStatus.message}</p>}
        </div>
      </div>
    );
  }

  if (isFreeForAllGame) {
    const playerNumbers = Object.keys(game.players || {}).map(Number).sort((a, b) => a - b);
    const activePlayers = playerNumbers.filter((p) => !game.players[p]?.eliminated);
    const targetOptions = activePlayers.filter((p) => p !== player);
    const currentTarget = Number(attackMode?.targetPlayer) || targetOptions[0] || "";
    const hasAnyUnresolvedAttack = (game.handAttacks || []).length > 0 || (game.lanes || []).some((lane) => !!lane.attack);
    const incomingHandAttack = !isSpectator
      ? (game.handAttacks || []).find((a) => a.targetPlayer === player && (!a.block || a.block.length === 0))
      : null;
    const incomingLaneAttack = !isSpectator
      ? (game.lanes || [])
          .map((lane, laneIndex) => ({ lane, laneIndex }))
          .find(({ lane }) => lane.attack?.targetPlayer === player && (!lane.block || lane.block.length === 0))
      : null;
    const defenderMayBlock = !isSpectator && game.phase === "priority" && game.priority === player && !game.priorityPassed?.[player];
    const canDeclareAttack = !isSpectator && game.phase === "priority" && isMyPriority && !hasAnyUnresolvedAttack && !attackMode && !blockMode && !placementMode && !me?.eliminated;
    const activeAttackCard =
      !isSpectator &&
      (attackMode?.from === "hand" && selectedAttackCardIndex != null
        ? me.hand[selectedAttackCardIndex]
        : attackMode?.from === "lane"
          ? game.lanes[attackMode.lane]?.facedown?.[player]
          : null);
    const activeBlockCards = !isSpectator && blockMode?.type === "handAttack" ? selectedBlockCardIndexes.map((idx) => me.hand[idx]).filter(Boolean) : [];
    const activeBlockCard = !isSpectator && blockMode?.type === "laneAttack" ? game.lanes[blockMode.lane]?.facedown?.[player] : activeBlockCards[0] || null;
    const paymentTotal = !isSpectator ? payments.reduce((sum, i) => sum + getCardNumericValue(me.hand[i]), 0) : 0;
    const activeAttackRequired = activeAttackCard ? getCardNumericValue(activeAttackCard) : 0;
    const activeBlockRequired = blockMode?.type === "handAttack"
      ? activeBlockCards.reduce((sum, card) => sum + getCardNumericValue(card), 0)
      : activeBlockCard ? getCardNumericValue(activeBlockCard) : 0;
    const ffaAttackConfirmReason =
      attackMode && !activeAttackCard
        ? "Choose an attacking card first."
        : attackMode && !currentTarget
          ? "Choose a target player."
          : attackMode && paymentTotal < activeAttackRequired
            ? `Select payment cards worth at least ${activeAttackRequired}. Current payment is ${paymentTotal}.`
            : "";
    const ffaBlockConfirmReason =
      blockMode?.type === "handAttack" && activeBlockCards.length === 0
        ? "Choose exactly one card to block with."
        : blockMode?.type === "laneAttack" && !activeBlockCard
          ? "You need a face-down card in that lane to block."
          : blockMode && paymentTotal < activeBlockRequired
            ? `Select payment cards worth at least ${activeBlockRequired}. Current payment is ${paymentTotal}.`
            : "";
    const ffaPlacementConfirmReason = placementMode && selectedPlacementCardIndex == null ? "Choose a hand card to place face-down." : "";
    const currentEndLane = game.endPlacementLaneIndex;
    const currentEndPlayer = game.currentEndPlacementPlayer;
    const isMyEndPlacementTurn = !isSpectator && game.phase === "end" && currentEndPlayer === player;
    const ffaUndoRequest = game.undoRequest;
    const ffaUndoNeedsMe = !isSpectator && ffaUndoRequest?.approvalsNeeded?.includes(player) && !ffaUndoRequest?.approvals?.[player];

    const startFfaHandAttack = () => {
      resetSelections();
      setAttackMode({ from: "hand", targetPlayer: targetOptions[0] || "" });
    };
    const startFfaLaneAttack = (lane) => {
      resetSelections();
      setAttackMode({ from: "lane", lane, targetPlayer: targetOptions[0] || "" });
    };
    const confirmFfaAttack = () => {
      if (!attackMode) return;
      if (!currentTarget) {
        factionVoiceFor("Choose an opponent before confirming the attack.");
        return;
      }
      if (attackMode.from === "hand" && selectedAttackCardIndex == null) {
        factionVoiceFor("Choose an attacking card before confirming the attack.");
        return;
      }
      if (activeAttackCard && paymentTotal < activeAttackRequired) {
        factionVoiceFor(`Need ${activeAttackRequired} payment; selected ${paymentTotal}.`);
        return;
      }
      socket.emit("confirmAttack", {
        from: attackMode.from,
        lane: attackMode.lane,
        attackCardIndex: selectedAttackCardIndex,
        paymentIndexes: payments,
        useHeraBonus,
        targetPlayer: currentTarget
      });
      resetSelections();
    };
    const confirmFfaBlock = () => {
      if (!blockMode) return;
      if (blockMode.type === "handAttack" && selectedBlockCardIndexes.length === 0) return;
      socket.emit("confirmBlock", {
        lane: blockMode.type === "laneAttack" ? blockMode.lane : null,
        handAttackId: blockMode.type === "handAttack" ? blockMode.handAttackId : null,
        blockCardIndex: selectedBlockCardIndexes[0] ?? null,
        blockCardIndexes: selectedBlockCardIndexes,
        paymentIndexes: payments,
        useHeraBonus
      });
      resetSelections();
    };
    const passFfaBlock = () => {
      socket.emit("confirmBlock", {
        lane: blockMode?.type === "laneAttack" ? blockMode.lane : incomingLaneAttack?.laneIndex ?? null,
        handAttackId: blockMode?.type === "handAttack" ? blockMode.handAttackId : incomingHandAttack?.id ?? null,
        blockCardIndex: -1,
        blockCardIndexes: [],
        paymentIndexes: [],
        useHeraBonus: false
      });
      resetSelections();
    };
    const confirmFfaPlacement = () => {
      if (!placementMode || selectedPlacementCardIndex == null) return;
      socket.emit("placeFacedown", { lane: placementMode.lane, handIndex: selectedPlacementCardIndex });
      resetSelections();
    };
    const skipFfaPlacement = (lane) => {
      socket.emit("skipEndPlacement", { lane });
      resetSelections();
    };
    const startFfaHandBlock = () => {
      if (!incomingHandAttack) return;
      resetSelections();
      setBlockMode({ type: "handAttack", handAttackId: incomingHandAttack.id });
    };
    const startFfaLaneBlock = () => {
      if (!incomingLaneAttack) return;
      resetSelections();
      setBlockMode({ type: "laneAttack", lane: incomingLaneAttack.laneIndex });
    };
    const ffaQuickActionPad = !isSpectator && game.phase !== "gameOver" ? (
      <div
        className="near-hand-actions ffa-quick-actions"
        style={{
          border: `2px solid ${myTheme.border}`,
          borderRadius: 10,
          background: myTheme.light,
          padding: 10,
          display: "grid",
          alignContent: "start",
          gap: 8,
          minWidth: 190
        }}
      >
        <div style={{ fontSize: 12, fontWeight: "bold", color: myTheme.primary, textTransform: "uppercase" }}>Quick Actions</div>
        {(attackMode || blockMode) && (
          <div className="app-layout-135">
            Payment {paymentTotal}/{attackMode ? activeAttackRequired : activeBlockRequired || "-"}
          </div>
        )}
        {attackMode && (
          <>
            <div className="app-layout-136">
              {attackMode.from === "hand" ? "Choose an attack card, target, and payment." : "Choose a target and payment."}
            </div>
            <QuickActionButton className="quick-action-primary" onClick={confirmFfaAttack} reason={ffaAttackConfirmReason}>Confirm Attack</QuickActionButton>
            <QuickActionButton className="quick-action-secondary" onClick={resetSelections}>Cancel</QuickActionButton>
          </>
        )}
        {blockMode && (
          <>
            <div className="app-layout-136">Choose block cards if needed, then pay at least the block value.</div>
            <QuickActionButton className="quick-action-primary" onClick={confirmFfaBlock} disabled={!!ffaBlockConfirmReason} reason={ffaBlockConfirmReason}>Confirm Block</QuickActionButton>
            <QuickActionButton className="quick-action-danger" onClick={passFfaBlock}>Take Damage</QuickActionButton>
            <QuickActionButton className="quick-action-secondary" onClick={resetSelections}>Cancel</QuickActionButton>
          </>
        )}
        {placementMode && (
          <>
            <div className="app-layout-136">Choose one hand card to place face-down in lane {placementMode.lane + 1}.</div>
            <QuickActionButton className="quick-action-primary" onClick={confirmFfaPlacement} disabled={!!ffaPlacementConfirmReason} reason={ffaPlacementConfirmReason}>Place Facedown</QuickActionButton>
            <QuickActionButton className="quick-action-secondary" onClick={() => skipFfaPlacement(placementMode.lane)}>Skip Lane</QuickActionButton>
            <QuickActionButton className="quick-action-secondary" onClick={resetSelections}>Cancel</QuickActionButton>
          </>
        )}
        {!attackMode && !blockMode && !placementMode && (
          <>
            {incomingHandAttack && defenderMayBlock && <QuickActionButton className="quick-action-primary" onClick={startFfaHandBlock}>Block with Cards</QuickActionButton>}
            {incomingHandAttack && defenderMayBlock && <QuickActionButton className="quick-action-danger" onClick={passFfaBlock}>Take {incomingHandAttack.effectiveValue} Damage</QuickActionButton>}
            {incomingLaneAttack && defenderMayBlock && <QuickActionButton className="quick-action-primary" onClick={startFfaLaneBlock}>Block Lane</QuickActionButton>}
            {incomingLaneAttack && defenderMayBlock && <QuickActionButton className="quick-action-danger" onClick={passFfaBlock}>Take Damage</QuickActionButton>}
            {canDeclareAttack && <QuickActionButton className="quick-action-primary" onClick={startFfaHandAttack}>Attack from Hand</QuickActionButton>}
            {game.phase === "priority" && isMyPriority && <QuickActionButton className="quick-action-primary" onClick={passPriority}>Pass / Continue</QuickActionButton>}
            {game.phase === "end" && isMyEndPlacementTurn && <QuickActionButton className="quick-action-secondary" onClick={() => skipFfaPlacement(currentEndLane)}>Skip Lane {currentEndLane + 1}</QuickActionButton>}
          </>
        )}
        {(ffaAttackConfirmReason || ffaBlockConfirmReason || ffaPlacementConfirmReason) && (
          <div className="app-layout-137">{ffaAttackConfirmReason || ffaBlockConfirmReason || ffaPlacementConfirmReason}</div>
        )}
        <div className="app-layout-136">{game.message || "Choose an action."}</div>
      </div>
    ) : null;

    return (
      <div style={{ minHeight: "100dvh", boxSizing: "border-box", padding: 10, background: boardBackground, fontFamily: "Arial, sans-serif", color: "#111827" }}>
        <CardInspectModal card={inspectedCard} artFactionId={me?.faction?.id} onClose={() => setInspectedCard(null)} />
        {showDiscardViewer && (
          <DiscardPileModal
            game={game}
            playerNumbers={matchPlayerNumbers}
            onClose={() => setShowDiscardViewer(false)}
            onInspect={setInspectedCard}
            onPreview={setPreviewedCard}
          />
        )}
        <style>{`
          .ffa-hand { display: grid; grid-template-columns: repeat(auto-fit, minmax(86px, 1fr)); gap: 6px; }
          .ffa-hand-content { display: grid; grid-template-columns: minmax(0, 1fr) 220px; gap: 8px; align-items: start; }
          .ffa-card { min-height: 112px !important; font-size: 11px !important; padding: 5px !important; }
          .quick-action-button { border: 1px solid rgba(17, 24, 39, 0.24); border-radius: 8px; padding: 9px 10px; font-weight: 800; cursor: pointer; box-shadow: 0 1px 0 rgba(255,255,255,0.4) inset; }
          .quick-action-button:disabled { opacity: 0.45; cursor: not-allowed; }
          .quick-action-primary { background: #1f2937; color: white; }
          .quick-action-secondary { background: rgba(255,255,255,0.78); color: #111827; }
          .quick-action-danger { background: #b91c1c; color: white; }
          @media (max-width: 760px) {
            .ffa-root { padding: 6px !important; }
            .ffa-grid { grid-template-columns: 1fr !important; }
            .ffa-hand-content { grid-template-columns: 1fr !important; }
            .ffa-hand {
              display: flex !important;
              overflow-x: auto !important;
              overflow-y: hidden !important;
              gap: 4px !important;
              padding-bottom: 6px !important;
              touch-action: pan-x !important;
              scroll-snap-type: x proximity;
            }
            .ffa-card {
              flex: 0 0 92px !important;
              width: 92px !important;
              min-width: 92px !important;
              min-height: 132px !important;
              scroll-snap-align: start;
            }
          }
        `}</style>
        <div className="ffa-root app-layout-138" >
          <div className="app-layout-139">
            <div>
              <h2 className="app-layout-127">{brandText("SuitFire", "Gauntlet Online")}</h2>
              <div className="app-layout-140">Free-for-all - Turn {game.turn} - {game.phase} - Priority Player {game.priority}</div>
            </div>
            <div className="app-layout-141">
              <RoomCodeDisplay code={game.roomCode} roleLabel={isSpectator ? "Spectator" : `Player ${player}`} onCopy={copyRoomCode} />
              <button onClick={() => setShowHotkeys((value) => !value)}>Shortcuts</button>
              {!isSpectator && <button onClick={() => setShowOpponentAbilities((value) => !value)}>{showOpponentAbilities ? "Hide Abilities" : "Show Abilities"}</button>}
              <HelperToggle enabled={showHelperLabels} onToggle={() => setShowHelperLabels((value) => !value)} />
              <button onClick={returnToMainMenu}>Main Menu</button>
            </div>
          </div>
          <HotkeyWindow visible={showHotkeys} onClose={() => setShowHotkeys(false)} />
          {copyNotice && <div className="app-layout-142">{copyNotice}</div>}
          {error && <div className="app-layout-143">{error}</div>}
          {defeatPending && <div className="defeat-pending-banner" role="alert"><strong>Defeat pending</strong><span>{defeatPendingMessage.replace(/^Defeat pending —\s*/, "")}</span></div>}
          <div className="app-layout-144">
            {playerNumbers.map((p) => {
              const pTheme = getFactionTheme(game.players[p].faction.id);
              return (
                <div key={p} style={{ border: `2px solid ${game.priority === p ? "#f59e0b" : pTheme.border}`, borderRadius: 8, background: game.players[p].eliminated ? "rgba(31,41,55,0.18)" : "rgba(255,255,255,0.9)", padding: 8 }}>
                  <strong style={{ color: pTheme.primary }}>{getGamePlayerName(game, p)} {p === player ? "(You)" : ""}</strong>
                  <div>Player {p} - {game.players[p].faction.name}</div>
                  <div>{game.players[p].life} life - {game.players[p].connected ? "Connected" : "Disconnected"}</div>
                  {p !== player && <div>{game.players[p].handCount ?? game.players[p].hand?.length ?? 0} cards in hand</div>}
                  {game.players[p].eliminated && <div className="app-layout-145">Eliminated</div>}
                  {p !== player && showOpponentAbilities && (
                    <div style={{ borderTop: `1px solid ${pTheme.border}`, marginTop: 6, paddingTop: 6, fontSize: 12, display: "grid", gap: 6, textAlign: "center" }}>
                      {["commander", "city", "general"].map((key) => game.players[p].faction?.[key] && (
                        <div key={key} style={{ border: `1px solid ${pTheme.border}`, borderRadius: 7, padding: 7, background: "rgba(255,255,255,0.62)" }}>
                          <span className="app-layout-146">{key}</span>
                          <strong style={{ display: "block", color: pTheme.primary }}>{game.players[p].faction[key].name}</strong>
                          <div>{game.players[p].faction[key].text}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <CombatStrip game={game} />
          <div className="ffa-grid app-layout-147" >
            <div className="app-layout-148">
              <SectionCard title="Lanes" borderColor="#111" background="rgba(255,255,255,0.92)" style={{ padding: 8 }}>
                <div className="app-layout-149">
                  {game.lanes.map((lane, i) => (
                    <div key={i} style={{ border: `2px solid ${lane.attack ? "#991b1b" : "#111"}`, borderRadius: 8, padding: 7, background: lane.attack ? "#fff1f2" : "#f8fafc", fontSize: 12 }}>
                      <strong>Lane {i + 1}</strong>
                      <div className="app-layout-150">
                        {playerNumbers.map((p) => (
                          <LaneCardLabel key={p} label={`P${p}`} card={lane.facedown?.[p]} hidden={p !== player && !!lane.facedown?.[p]} />
                        ))}
                      </div>
                      {lane.attack && <div className="app-layout-151"><strong>Attack:</strong> P{lane.attack.player} to P{lane.attack.targetPlayer} {getCardShortLabel(lane.attack.card)} ({lane.attack.effectiveValue})</div>}
                      {lane.block?.length > 0 && <div><strong>Blocks:</strong> {lane.block.map((entry, idx) => <span key={idx}> P{entry.player}:{getCardShortLabel(entry.card)} ({entry.effectiveValue || 0})</span>)}</div>}
                      {!isSpectator && canDeclareAttack && lane.facedown?.[player] && !lane.attack && <button onClick={() => startFfaLaneAttack(i)} className="app-layout-151">Attack</button>}
                      {!isSpectator && defenderMayBlock && lane.attack?.targetPlayer === player && lane.block.length === 0 && <button onClick={() => { resetSelections(); setBlockMode({ type: "laneAttack", lane: i }); }} className="app-layout-151">Block Lane</button>}
                      {!isSpectator && isMyEndPlacementTurn && i === currentEndLane && !game.endPlaced?.[player]?.[i] && <div className="app-layout-151"><button onClick={() => { resetSelections(); setPlacementMode({ lane: i }); }}>Place</button><button onClick={() => skipFfaPlacement(i)} className="app-layout-152">Skip</button></div>}
                    </div>
                  ))}
                </div>
              </SectionCard>
              {!isSpectator && <SectionCard title={`Your Hand (${me.hand.length})`} borderColor={myTheme.border} background="rgba(255,255,255,0.96)" style={{ padding: 8 }}>
                <div className="ffa-hand-content">
                  <div className="ffa-hand">
                    {me.hand.map((card, i) => {
                      const selected = payments.includes(i) || selectedAttackCardIndex === i || selectedBlockCardIndexes.includes(i) || selectedPlacementCardIndex === i;
                      return (
                        <div key={card.id || i} className="ffa-card">
                          <CardBox card={card} artFactionId={me?.faction?.id} selected={selected} accent={myTheme.primary} bg={selected ? "#dbeafe" : "white"} onInspect={setInspectedCard} onPreview={setPreviewedCard}>
                            {(attackMode?.from === "hand" || blockMode?.type === "handAttack" || placementMode || attackMode || blockMode) && (
                              <div className="card-action-rail">
                                {attackMode?.from === "hand" && <button onClick={() => selectAttackCard(i)} className="app-layout-153">Attack</button>}
                                {blockMode?.type === "handAttack" && <button onClick={() => selectBlockCard(i)} className="app-layout-153">{selectedBlockCardIndexes.includes(i) ? "Remove" : "Block"}</button>}
                                {placementMode && <button onClick={() => setSelectedPlacementCardIndex(i)} className="app-layout-153">Place</button>}
                                {(attackMode || blockMode) && <button onClick={() => togglePayment(i)} className="app-layout-153">Pay</button>}
                              </div>
                            )}
                            <div className="card-actions app-layout-154" >
                              <div className="app-layout-155">Index {i}</div>
                            </div>
                          </CardBox>
                        </div>
                      );
                    })}
                  </div>
                  {ffaQuickActionPad}
                </div>
              </SectionCard>}
            </div>
            {!isSpectator && <SectionCard title="Actions" borderColor={myTheme.border} background="rgba(255,255,255,0.96)" style={{ padding: 10, alignSelf: "start" }}>
              <p className="app-layout-45">{game.message || "Choose an action."}</p>
              {ffaUndoRequest && (
                <div className="app-layout-156">
                  <strong>Undo requested:</strong> Player {ffaUndoRequest.requester} wants to undo {ffaUndoRequest.label}.
                  {ffaUndoNeedsMe && <div className="app-layout-157"><button onClick={() => respondUndo(true)}>Approve Undo</button><button onClick={() => respondUndo(false)}>Decline</button></div>}
                </div>
              )}
              <HelperText enabled={showHelperLabels}>This panel shows the detailed setup for the action you are currently building.</HelperText>
              {!attackMode && !blockMode && !placementMode && <p className="app-layout-158">Use Quick Actions beside your hand for the main turn commands.</p>}
              {attackMode && <div className="app-layout-159">
                <label>Target <select value={currentTarget} onChange={(e) => setAttackMode((prev) => ({ ...prev, targetPlayer: Number(e.target.value) }))}>{targetOptions.map((p) => <option key={p} value={p}>Player {p}</option>)}</select></label>
                <div>Selected: {activeAttackCard ? getCardShortLabel(activeAttackCard) : "none"} - Pay {paymentTotal}/{activeAttackRequired}</div>
                <button onClick={confirmFfaAttack} title={ffaAttackConfirmReason || ""}>Confirm Attack</button>
                <button onClick={resetSelections}>Cancel</button>
              </div>}
              {blockMode && <div className="app-layout-159">
                <div>Block payment: {paymentTotal}/{activeBlockRequired || "-"}</div>
                <button onClick={confirmFfaBlock} disabled={activeBlockRequired <= 0 || paymentTotal < activeBlockRequired}>Confirm Block</button>
                <button onClick={passFfaBlock} className="app-layout-160">Take Damage</button>
                <button onClick={resetSelections}>Cancel</button>
              </div>}
              {placementMode && <div className="app-layout-159">
                <div>Place in lane {placementMode.lane + 1}: {selectedPlacementCardIndex != null ? getCardShortLabel(me.hand[selectedPlacementCardIndex]) : "choose a card"}</div>
                <button onClick={confirmFfaPlacement} disabled={selectedPlacementCardIndex == null}>Confirm Placement</button>
                <button onClick={resetSelections}>Cancel</button>
              </div>}
              <div className="app-layout-161">
                <button onClick={requestUndo}>Request Undo</button>
                <button onClick={concedeGame} className="app-layout-160">Concede</button>
              </div>
              <PaymentLogPanel game={game} />
            </SectionCard>}
          </div>
        </div>
      </div>
    );
  }

  const opponentNumber = !isSpectator ? (player === 1 ? 2 : 1) : null;
  const hasIncomingAttack =
    !isSpectator &&
    ((game.handAttacks || []).some((a) => a.player === opponentNumber) ||
      (game.lanes || []).some((lane) => lane.attack && lane.attack.player === opponentNumber));
  const defenderMayBlock = !isSpectator && game.phase === "priority" && game.priority === player && !game.priorityPassed?.[player];
  const incomingHandAttack = !isSpectator
    ? (game.handAttacks || []).find((a) => a.player === opponentNumber && (!a.block || a.block.length === 0))
    : null;
  const incomingLaneAttack = !isSpectator
    ? (game.lanes || [])
        .map((lane, laneIndex) => ({ lane, laneIndex }))
        .find(({ lane }) => lane.attack?.player === opponentNumber && (!lane.block || lane.block.length === 0))
    : null;

  const hasAnyUnresolvedAttack =
    (game.handAttacks || []).length > 0 || (game.lanes || []).some((lane) => !!lane.attack);

  const canDeclareAttack =
    !isSpectator &&
    game.winner == null &&
    game.phase === "priority" &&
    isMyPriority &&
    !hasAnyUnresolvedAttack &&
    !attackMode &&
    !blockMode &&
    !placementMode &&
    !abilityMode;

  const activeAttackCard =
    !isSpectator &&
    (attackMode?.from === "hand" && selectedAttackCardIndex != null
      ? me.hand[selectedAttackCardIndex]
      : attackMode?.from === "lane"
        ? game.lanes[attackMode.lane]?.facedown?.[player]
        : null);

  const activeBlockCards =
    !isSpectator && blockMode?.type === "handAttack"
      ? selectedBlockCardIndexes.map((idx) => me.hand[idx]).filter(Boolean)
      : [];
  const activeBlockCard =
    !isSpectator && blockMode?.type === "laneAttack"
      ? game.lanes[blockMode.lane]?.facedown?.[player]
      : activeBlockCards[0] || (selectedBlockCardIndex != null ? me.hand[selectedBlockCardIndex] : null);
  const activeBlockRequired =
    blockMode?.type === "handAttack"
      ? activeBlockCards.reduce((sum, card) => sum + getCardNumericValue(card), 0)
      : activeBlockCard
        ? getCardNumericValue(activeBlockCard)
        : 0;
  const activePlacementCard = !isSpectator && placementMode && selectedPlacementCardIndex != null ? me.hand[selectedPlacementCardIndex] : null;

  const heraBonusAvailable =
    !isSpectator &&
    me.faction.id === "bizi" &&
    !me.turnData.heraUsed &&
    (me.turnData.suitsPlayedThisTurn || []).length > 0 &&
    payments.some((i) => me.hand[i] && me.turnData.suitsPlayedThisTurn.includes(me.hand[i].suit));

  const paymentTotal =
    !isSpectator
      ? payments.reduce((sum, i) => sum + getCardNumericValue(me.hand[i]), 0) + (useHeraBonus && heraBonusAvailable ? 2 : 0)
      : 0;
  const meerusFreeAttackApplies =
    activeAttackCard &&
    mechanicFamily(me?.faction) === "rumin" &&
    (me?.turnData?.attacksDeclaredThisTurn || 0) === 2 &&
    me?.turnData?.meerusFreeAttackAvailable &&
    getCardNumericValue(activeAttackCard) <= 3;
  const activeAttackRequired = activeAttackCard ? (meerusFreeAttackApplies ? 0 : getCardNumericValue(activeAttackCard)) : 0;
  const paymentWarning =
    attackMode && activeAttackCard && paymentTotal < activeAttackRequired
      ? `Need ${activeAttackRequired} payment; selected ${paymentTotal}.`
      : blockMode && activeBlockRequired > 0 && paymentTotal < activeBlockRequired
        ? `Need ${activeBlockRequired} payment; selected ${paymentTotal}.`
        : "";
  const attackConfirmReason =
    attackMode && !activeAttackCard
      ? "Choose an attacking card first."
      : attackMode && paymentTotal < activeAttackRequired
        ? `Select payment cards worth at least ${activeAttackRequired}. Current payment is ${paymentTotal}.`
        : "";
  const blockConfirmReason =
    blockMode?.type === "handAttack" && activeBlockCards.length === 0
      ? "Choose exactly one card to block with."
      : blockMode?.type === "laneAttack" && !activeBlockCard
        ? "You need a face-down card in that lane to block."
        : blockMode && paymentTotal < activeBlockRequired
          ? `Select payment cards worth at least ${activeBlockRequired}. Current payment is ${paymentTotal}.`
          : "";
  const placementConfirmReason = placementMode && !activePlacementCard ? "Choose a hand card to place face-down." : "";

  const currentEndLane = game.endPlacementLaneIndex;
  const isMyEndPlacementTurn =
    !isSpectator &&
    game.phase === "end" &&
    currentEndLane >= 0 &&
    currentEndLane <= 2 &&
    game.endPlacementFirstPlayer != null &&
    (() => {
      const first = game.endPlacementFirstPlayer;
      const second = first === 1 ? 2 : 1;
      const currentPlayer = game.endPlacementStep === 0 ? first : second;
      return currentPlayer === player;
    })();

  const clickableTargets = isSpectator
    ? { poleaPlaceLanes: [], poleaSwitchableLanes: [], poleaPeekTargets: [], poleaBuffLaneCards: [], poleaBuffLaneAttacks: [], poleaBuffHandAttacks: [], lafayetteLanes: [], focusLaneCards: [], focusLaneAttacks: [], focusHandAttacks: [] }
    : {
        poleaPlaceLanes: [0, 1, 2].filter((laneIdx) => !game.lanes[laneIdx].facedown[player]),
        poleaSwitchableLanes: [0, 1, 2].filter((laneIdx) => !!game.lanes[laneIdx].facedown[player]),
        poleaPeekTargets: [1, 2].flatMap((p) => [0, 1, 2].filter((laneIdx) => !!game.lanes[laneIdx].facedown[p]).map((laneIdx) => ({ targetPlayer: p, lane: laneIdx }))),
        poleaBuffLaneCards: [0, 1, 2].filter((laneIdx) => !!game.lanes[laneIdx].facedown[player]),
        poleaBuffLaneAttacks: [0, 1, 2].filter((laneIdx) => game.lanes[laneIdx].attack && game.lanes[laneIdx].attack.player === player),
        poleaBuffHandAttacks: game.handAttacks.filter((a) => a.player === player),
        lafayetteLanes: [0, 1, 2].filter((laneIdx) => !!game.lanes[laneIdx].facedown[player]),
        focusLaneCards: [0, 1, 2].filter((laneIdx) => !!game.lanes[laneIdx].facedown[player]),
        focusLaneAttacks: [0, 1, 2].filter((laneIdx) => game.lanes[laneIdx].attack && game.lanes[laneIdx].attack.player === player),
        focusHandAttacks: game.handAttacks.filter((a) => a.player === player)
      };

  function startAttackFromHand() { resetSelections(); setAttackMode({ from: "hand" }); setHandSelectionRole("attacker"); }
  function startAttackFromLane(lane) { resetSelections(); setAttackMode({ lane, from: "lane" }); setHandSelectionRole("payment"); }
  function startBlockLaneAttack(lane) { resetSelections(); setBlockMode({ type: "laneAttack", lane }); setHandSelectionRole("payment"); }
  function startPlacement(lane) { resetSelections(); setPlacementMode({ lane }); setHandSelectionRole("placement"); }

  function startPolea() {
    resetSelections();
    setAbilityMode({ type: "polea", mode: "", handIndex: "", lane: "", laneA: "", laneB: "", targetPlayer: "", targetType: "", handAttackId: "" });
  }

  function startLafayette() { resetSelections(); setAbilityMode({ type: "lafayette", lane: "", handIndex: "" }); }
  function startFocus() { resetSelections(); setAbilityMode({ type: "focus", targetType: "", lane: "", handAttackId: "" }); }

  function activateStandardHandCard(index) {
    const card = me?.hand?.[index];
    if (!card) return;
    setPreviewedCard(card);

    if (abilityMode?.type === "polea" && String(abilityMode.mode) === "1") {
      setAbilityMode((previous) => ({ ...previous, handIndex: index }));
      return;
    }
    if (abilityMode?.type === "lafayette") {
      setAbilityMode((previous) => ({ ...previous, handIndex: index }));
      return;
    }
    if (placementMode) {
      setSelectedPlacementCardIndex(index);
      return;
    }
    if (attackMode?.from === "hand") {
      if (handSelectionRole === "attacker" || selectedAttackCardIndex == null) selectAttackCard(index);
      else togglePayment(index);
      return;
    }
    if (attackMode?.from === "lane") {
      togglePayment(index);
      return;
    }
    if (blockMode?.type === "handAttack") {
      if (handSelectionRole === "blocker") selectBlockCard(index);
      else togglePayment(index);
      return;
    }
    if (blockMode?.type === "laneAttack") {
      togglePayment(index);
      return;
    }
    if (canDeclareAttack) {
      startAttackFromHand();
      setSelectedAttackCardIndex(index);
      setHandSelectionRole("payment");
    }
  }

  function handCardInteractionLabel(index) {
    if (placementMode) return `Select ${getCardShortLabel(me.hand[index])} for lane ${placementMode.lane + 1}`;
    if (attackMode?.from === "hand" && (handSelectionRole === "attacker" || selectedAttackCardIndex == null)) return `Choose ${getCardShortLabel(me.hand[index])} as attacker`;
    if (blockMode?.type === "handAttack" && handSelectionRole === "blocker") return `Toggle ${getCardShortLabel(me.hand[index])} as blocker`;
    if (attackMode || blockMode) return `Toggle ${getCardShortLabel(me.hand[index])} as payment`;
    if (canDeclareAttack) return `Attack with ${getCardShortLabel(me.hand[index])}`;
    return `Inspect ${getCardShortLabel(me.hand[index])}`;
  }

  function confirmAttack() {
    if (!attackMode) return;
    if (attackMode.from === "hand" && selectedAttackCardIndex == null) {
      factionVoiceFor("Choose an attacking card before confirming the attack.");
      return;
    }
    if (activeAttackCard && paymentTotal < activeAttackRequired) {
      factionVoiceFor(`Need ${activeAttackRequired} payment; selected ${paymentTotal}.`);
      return;
    }
    socket.emit("confirmAttack", { from: attackMode.from, lane: attackMode.lane, attackCardIndex: selectedAttackCardIndex, paymentIndexes: payments, useHeraBonus, targetPlayer: attackMode.targetPlayer });
    resetSelections();
  }

  function confirmBlock() {
    if (!blockMode) return;
    if (blockMode.type === "handAttack" && selectedBlockCardIndexes.length === 0) return;
    if (blockMode.type === "laneAttack" && !activeBlockCard) return;
    socket.emit("confirmBlock", {
      lane: blockMode.type === "laneAttack" ? blockMode.lane : null,
      handAttackId: blockMode.type === "handAttack" ? blockMode.handAttackId : null,
      blockCardIndex: selectedBlockCardIndexes[0] ?? null,
      blockCardIndexes: selectedBlockCardIndexes,
      paymentIndexes: payments,
      useHeraBonus
    });
    resetSelections();
  }

  function passHandAttack(handAttackId) {
    resetSelections();
    socket.emit("confirmBlock", {
      lane: null,
      handAttackId,
      blockCardIndex: -1,
      blockCardIndexes: [],
      paymentIndexes: [],
      useHeraBonus: false
    });
  }

  function passLaneAttack(lane) {
    resetSelections();
    socket.emit("confirmBlock", {
      lane,
      handAttackId: null,
      blockCardIndex: -1,
      blockCardIndexes: [],
      paymentIndexes: [],
      useHeraBonus: false
    });
  }

  function passCurrentBlock() {
    if (blockMode?.type === "handAttack") {
      passHandAttack(blockMode.handAttackId);
      return;
    }
    if (blockMode?.type === "laneAttack") {
      passLaneAttack(blockMode.lane);
      return;
    }
    passPriority();
  }

  function confirmPlacement() {
    if (!placementMode || selectedPlacementCardIndex == null) return;
    socket.emit("placeFacedown", { lane: placementMode.lane, handIndex: selectedPlacementCardIndex });
    resetSelections();
  }

  function confirmAbility() {
    if (!abilityMode) return;

    if (abilityMode.type === "polea") {
      const mode = Number(abilityMode.mode);
      if (![1, 2, 3, 4].includes(mode)) return;

      if (mode === 1) socket.emit("usePolea", { mode, handIndex: Number(abilityMode.handIndex), lane: Number(abilityMode.lane) });
      if (mode === 2) socket.emit("usePolea", { mode, laneA: Number(abilityMode.laneA), laneB: Number(abilityMode.laneB) });
      if (mode === 3) socket.emit("usePolea", { mode, targetPlayer: Number(abilityMode.targetPlayer), lane: Number(abilityMode.lane) });
      if (mode === 4) {
        const payload = { mode, targetType: abilityMode.targetType };
        if (abilityMode.targetType === "laneCard" || abilityMode.targetType === "laneAttack") payload.lane = Number(abilityMode.lane);
        if (abilityMode.targetType === "handAttack") payload.handAttackId = abilityMode.handAttackId;
        socket.emit("usePolea", payload);
      }
    }

    if (abilityMode.type === "lafayette") socket.emit("useLafayette", { lane: Number(abilityMode.lane), handIndex: Number(abilityMode.handIndex) });

    if (abilityMode.type === "focus") {
      const payload = { targetType: abilityMode.targetType };
      if (abilityMode.targetType === "laneCard" || abilityMode.targetType === "laneAttack") payload.lane = Number(abilityMode.lane);
      if (abilityMode.targetType === "handAttack") payload.handAttackId = abilityMode.handAttackId;
      socket.emit("useFocusBuff", payload);
    }

    resetSelections();
  }

  function skipPlacement(lane) { socket.emit("skipEndPlacement", { lane }); resetSelections(); }
  function passPriority() { socket.emit("passPriority"); resetSelections(); }
  function requestUndo() { socket.emit("requestUndo"); }
  function respondUndo(approve) { socket.emit("respondUndo", { approve }); }
  function concedeGame() {
    if (window.confirm("Concede this game? This will immediately give your opponent the win.")) {
      socket.emit("concedeGame");
      resetSelections();
    }
  }
  function offerDraw() {
    const accepting = game.drawOfferBy && game.drawOfferBy !== player;
    const prompt = accepting
      ? "Accept the intentional draw offer? This will end the game as a draw."
      : "Offer an intentional draw to your opponent?";
    if (window.confirm(prompt)) {
      socket.emit("offerDraw");
      resetSelections();
    }
  }

  function confirmCurrentAction() {
    if (attackMode) {
      confirmAttack();
      return;
    }
    if (blockMode) {
      confirmBlock();
      return;
    }
    if (placementMode) {
      confirmPlacement();
      return;
    }
    if (abilityMode) {
      confirmAbility();
    }
  }

  function startIncomingBlock() {
    if (!defenderMayBlock) return;
    if (incomingHandAttack) {
      resetSelections();
      setBlockMode({ type: "handAttack", handAttackId: incomingHandAttack.id });
      setHandSelectionRole("blocker");
      return;
    }
    if (incomingLaneAttack) {
      resetSelections();
      setBlockMode({ type: "laneAttack", lane: incomingLaneAttack.laneIndex });
    }
  }

  function startFirstLaneAttack() {
    if (!canDeclareAttack) return;
    const laneIndex = game.lanes.findIndex((lane) => lane.facedown?.[player] && !lane.attack);
    if (laneIndex >= 0) startAttackFromLane(laneIndex);
  }

  async function copyRoomCode(code, mode = "code") {
    if (!code) return;
    const value = mode === "link" ? roomJoinUrl(code) : code;
    const label = mode === "link" ? "join link" : `room ${code}`;
    try {
      await navigator.clipboard.writeText(value);
      setCopyNotice(`Copied ${label}.`);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = value;
      textArea.setAttribute("readonly", "");
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopyNotice(copied ? `Copied ${label}.` : `Select ${value} and press Ctrl+C to copy it.`);
    }
  }

  hotkeyActionsRef.current = {
    a: () => { if (canDeclareAttack) startAttackFromHand(); },
    l: startFirstLaneAttack,
    b: startIncomingBlock,
    t: () => { if (blockMode || hasIncomingAttack) passCurrentBlock(); },
    p: () => { if (!isSpectator && game.phase === "priority" && game.priority === player) passPriority(); },
    e: () => { if (isMyEndPlacementTurn) startPlacement(currentEndLane); },
    s: () => { if (isMyEndPlacementTurn) skipPlacement(currentEndLane); },
    c: confirmCurrentAction,
    x: resetSelections,
    escape: resetSelections
  };

  function phaseHelpText() {
    if (isSpectator) return "Watching game.";
    if (game.winner != null || game.phase === "gameOver") return "Game over.";
    if (game.phase === "priority") {
      if (hasIncomingAttack && game.priorityPassed?.[player]) return "You passed on this attack. Waiting to move to damage.";
      if (hasIncomingAttack) return "You may block or take damage before declaring a new attack.";
      if (hasAnyUnresolvedAttack) return "Combat is unresolved. Finish blocks and damage before another attack.";
      return isMyPriority ? "It is your priority. You may attack, use abilities, or pass." : "Waiting for the other player.";
    }
    if (game.phase === "damage") return "Damage is resolving automatically.";
    if (game.phase === "end") return isMyEndPlacementTurn ? `End of Turn: Lane ${currentEndLane + 1}. Place one facedown card or skip.` : `End of Turn: Lane ${currentEndLane + 1}. Waiting for the other player.`;
    return "";
  }

  function quickActionHelpText() {
    if (game.phase === "damage" && game.message && /waiting/i.test(game.message)) return game.message;
    return phaseHelpText();
  }

  function phaseDisplayName() {
    if (game.phase === "priority") return "Command";
    if (game.phase === "damage") return "Resolving";
    if (game.phase === "end") return "Set Lanes";
    if (game.phase === "gameOver") return "Game Over";
    return game.phase;
  }

  function matchCoachState() {
    if (isSpectator) return {
      title: "Watching the match",
      instruction: "Follow the highlighted attacker, blocker, and projected damage above the lanes.",
      why: "Spectators can inspect public cards, but only seated players can make decisions."
    };
    if (game.winner != null || game.phase === "gameOver") return {
      title: "Match complete",
      instruction: "Review the result and rewards, then continue or return to the menu.",
      why: "No further game actions are available after the winner is recorded."
    };
    if (attackMode) {
      if (!activeAttackCard) return {
        title: "Choose your attacker",
        instruction: "Tap one card in your hand to attack with.",
        why: "An attack cannot be confirmed until an attacking card is selected."
      };
      if (paymentTotal < activeAttackRequired) return {
        title: "Pay for the attack",
        instruction: `Tap other hand cards until payment reaches ${activeAttackRequired}. Current payment: ${paymentTotal}.`,
        why: "The attacking card is not spent as payment. Other selected cards must total at least its value."
      };
      return {
        title: "Attack ready",
        instruction: `Confirm ${getCardShortLabel(activeAttackCard)} with ${paymentTotal} payment.`,
        why: "The selected payment now meets the attack's required value."
      };
    }
    if (blockMode) {
      if (blockMode.type === "handAttack" && activeBlockCards.length === 0) return {
        title: "Choose a blocker",
        instruction: "Tap a hand card to block the incoming attack, or choose Take Damage.",
        why: "A hand attack can only be stopped after you commit at least one blocking card."
      };
      if (blockMode.type === "laneAttack" && !activeBlockCard) return {
        title: "This lane is open",
        instruction: "Choose Take Damage; there is no card in this lane that can block.",
        why: "Lane attacks must be blocked by your face-down card in that same lane."
      };
      if (paymentTotal < activeBlockRequired) return {
        title: "Pay for the block",
        instruction: `Tap payment cards until payment reaches ${activeBlockRequired}. Current payment: ${paymentTotal}.`,
        why: "Blocking also costs payment equal to the blocking card's value."
      };
      return {
        title: "Defense ready",
        instruction: "Confirm the block, or choose Take Damage if you changed your mind.",
        why: "Your blocker and its required payment are selected."
      };
    }
    if (placementMode) return {
      title: `Set Lane ${placementMode.lane + 1}`,
      instruction: activePlacementCard ? `Place ${getCardShortLabel(activePlacementCard)} face-down, or skip this lane.` : "Tap a hand card to place face-down, or skip this lane.",
      why: "At end of turn, each player gets one chance to prepare the highlighted lane."
    };
    if (abilityMode) return {
      title: "Resolve the faction ability",
      instruction: "Complete the highlighted choices, then confirm the ability or cancel.",
      why: "Other actions pause while a faction ability is being configured."
    };
    if (game.phase === "damage") return {
      title: "Resolving combat",
      instruction: "Review the combat totals while the server applies damage.",
      why: "Players cannot declare another action during automatic damage resolution."
    };
    if (game.phase === "end") return isMyEndPlacementTurn ? {
      title: `Your Lane ${currentEndLane + 1} placement`,
      instruction: "Place one hand card face-down in the highlighted lane, or skip.",
      why: "The turn cannot finish until both players place or skip for this lane."
    } : {
      title: "Opponent is setting a lane",
      instruction: "Inspect your hand and lanes while the opponent places or skips.",
      why: "End-of-turn lane placement follows a fixed player order."
    };
    if (hasIncomingAttack) return defenderMayBlock ? {
      title: "You are under attack",
      instruction: "Choose Block with Cards / Block Lane, or accept the displayed damage.",
      why: "You must answer the unresolved attack before you can attack or use another action."
    } : {
      title: "Your response is locked in",
      instruction: "Review the combat calculation while the opponent finishes the exchange.",
      why: "You already passed or responded to this attack."
    };
    if (hasAnyUnresolvedAttack) return {
      title: "Waiting for defense",
      instruction: "Your attacker remains shown in the combat ledger until the opponent responds.",
      why: "Only one combat exchange resolves at a time."
    };
    if (!isMyPriority) return {
      title: `${getGamePlayerName(game, game.priority)} is acting`,
      instruction: "Inspect cards and plan your next action while you wait.",
      why: "Only the player with priority may attack, use an active ability, or pass."
    };
    return {
      title: "Choose your action",
      instruction: "Tap a hand card to attack, use Attack from Lane, open a faction power, or Pass / Continue.",
      why: "You have priority and there is no unresolved combat."
    };
  }

  const matchCoach = matchCoachState();

  function factionVoiceFor(message) {
    if (!message || isSpectator || !me) return;
    announceCommander(me.faction, "denied", me.faction.commander?.name || me.faction.name, message);
  }

  function handlePowerClick(power) {
    setExpandedPower(power.id);
    if (isSpectator || !me) return;
    announceFactionFeatureClick(power.id);
  }

  const undoRequest = game.undoRequest;
  const undoNeedsMyApproval = !isSpectator && undoRequest?.approvalsNeeded?.includes(player) && !undoRequest?.approvals?.[player];
  const drawActionLabel = game.drawOfferBy && game.drawOfferBy !== player ? "Accept Draw" : game.drawOfferBy === player ? "Draw Offered" : "Offer Draw";
  const actionControls = !isSpectator && game.phase !== "gameOver" ? (
    <div className="action-icon-dock">
      <ActionIconButton icon="↶" label="Request Undo" onClick={requestUndo} iconOnly />
      <ActionIconButton icon="☰" label="Main Menu" onClick={returnToMainMenu} iconOnly />
      <ActionIconButton icon="½" label={drawActionLabel} onClick={offerDraw} disabled={game.drawOfferBy === player} iconOnly />
      <ActionIconButton icon="×" label="Concede" onClick={concedeGame} danger iconOnly />
    </div>
  ) : null;

  const nearHandActionPad = !isSpectator && game.phase !== "gameOver" ? (
    <div
      className="near-hand-actions"
      style={{
        border: `1px solid ${myTheme.border}`,
        borderRadius: 6,
        background: "rgba(12,8,5,0.84)",
        padding: 8,
        display: "grid",
        alignContent: "start",
        gap: 6,
        minWidth: 0,
        maxHeight: "none",
        overflow: "visible"
      }}
    >
      <div className="context-action-title">Current Action</div>
      {(attackMode || blockMode) && (
        <div className="context-payment-total app-layout-162" >
          Payment {paymentTotal}/{attackMode ? activeAttackRequired : activeBlockRequired || "-"}
        </div>
      )}
      {activeAttackCard && (
        <button type="button" className="active-combat-selection is-attacker" onClick={() => setInspectedCard(activeAttackCard)}>
          <span className="active-combat-rank" aria-hidden="true">{getCardRank(activeAttackCard)}{getSuitSymbol(activeAttackCard?.suit)}</span>
          <span><small>You are attacking with</small><strong>{getCardShortLabel(activeAttackCard)}</strong><em>{getCardNumericValue(activeAttackCard)} power</em></span>
        </button>
      )}
      {activeBlockCard && (
        <button type="button" className="active-combat-selection is-blocker" onClick={() => setInspectedCard(activeBlockCard)}>
          <span className="active-combat-rank" aria-hidden="true">{getCardRank(activeBlockCard)}{getSuitSymbol(activeBlockCard?.suit)}</span>
          <span><small>You are blocking with</small><strong>{getCardShortLabel(activeBlockCard)}</strong><em>{getCardNumericValue(activeBlockCard)} block</em></span>
        </button>
      )}
      {attackMode?.from === "hand" && (
        <div className="selection-role-switch" aria-label="Attack card selection mode">
          <button type="button" className={handSelectionRole === "attacker" ? "is-active" : ""} onClick={() => setHandSelectionRole("attacker")}>Attacker</button>
          <button type="button" className={handSelectionRole === "payment" ? "is-active" : ""} onClick={() => setHandSelectionRole("payment")} disabled={selectedAttackCardIndex == null}>Payment</button>
        </div>
      )}
      {blockMode?.type === "handAttack" && (
        <div className="selection-role-switch" aria-label="Block card selection mode">
          <button type="button" className={handSelectionRole === "blocker" ? "is-active" : ""} onClick={() => setHandSelectionRole("blocker")}>Blockers</button>
          <button type="button" className={handSelectionRole === "payment" ? "is-active" : ""} onClick={() => setHandSelectionRole("payment")} disabled={activeBlockCards.length === 0}>Payment</button>
        </div>
      )}
      {attackMode && (
        <>
          <QuickActionButton className="quick-action-primary" onClick={confirmAttack} reason={attackConfirmReason}>Confirm Attack</QuickActionButton>
          <QuickActionButton className="quick-action-secondary" onClick={resetSelections}>Cancel</QuickActionButton>
        </>
      )}
      {blockMode && (
        <>
          <QuickActionButton className="quick-action-primary" onClick={confirmBlock} disabled={!!blockConfirmReason} reason={blockConfirmReason}>Confirm Block</QuickActionButton>
          <QuickActionButton className="quick-action-danger" onClick={passCurrentBlock}>Take Damage</QuickActionButton>
          <QuickActionButton className="quick-action-secondary" onClick={resetSelections}>Cancel</QuickActionButton>
        </>
      )}
      {placementMode && (
        <>
          <div className="mobile-action-detail">
            <strong>Lane {placementMode.lane + 1}</strong>
            <span>{activePlacementCard ? `Selected: ${getCardShortLabel(activePlacementCard)}` : "Choose a hand card, then place it face-down."}</span>
          </div>
          <QuickActionButton className="quick-action-primary" onClick={confirmPlacement} disabled={!!placementConfirmReason} reason={placementConfirmReason}>Place Facedown</QuickActionButton>
          <QuickActionButton className="quick-action-secondary" onClick={() => skipPlacement(placementMode.lane)}>Skip Lane</QuickActionButton>
          <QuickActionButton className="quick-action-secondary" onClick={resetSelections}>Cancel</QuickActionButton>
        </>
      )}
      {abilityMode && (
        <>
          <div className="mobile-action-detail">
            {abilityMode.type === "polea" && (
              <>
                <label>Mode
                  <select value={abilityMode.mode} onChange={(e) => setAbilityMode((prev) => ({ ...prev, mode: e.target.value, handIndex: "", lane: "", laneA: "", laneB: "", targetPlayer: "", targetType: "", handAttackId: "" }))}>
                    <option value="">Select mode</option>
                    <option value="1">Put hand card into empty lane</option>
                    <option value="2">Switch lane cards</option>
                    <option value="3">Look at face-down card</option>
                    <option value="4">Give +1 value</option>
                  </select>
                </label>
                {String(abilityMode.mode) === "1" && (
                  <>
                    <label>Hand card
                      <select value={abilityMode.handIndex} onChange={(e) => setAbilityMode((prev) => ({ ...prev, handIndex: e.target.value }))}>
                        <option value="">Select hand card</option>
                        {me.hand.map((card, idx) => <option key={card.id} value={idx}>{idx}: {getCardShortLabel(card)}</option>)}
                      </select>
                    </label>
                    <label>Empty lane
                      <select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))}>
                        <option value="">Select lane</option>
                        {clickableTargets.poleaPlaceLanes.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}
                      </select>
                    </label>
                  </>
                )}
                {String(abilityMode.mode) === "2" && (
                  <>
                    <label>First lane
                      <select value={abilityMode.laneA} onChange={(e) => setAbilityMode((prev) => ({ ...prev, laneA: e.target.value }))}>
                        <option value="">Select lane</option>
                        {clickableTargets.poleaSwitchableLanes.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}
                      </select>
                    </label>
                    <label>Second lane
                      <select value={abilityMode.laneB} onChange={(e) => setAbilityMode((prev) => ({ ...prev, laneB: e.target.value }))}>
                        <option value="">Select lane</option>
                        {clickableTargets.poleaSwitchableLanes.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}
                      </select>
                    </label>
                  </>
                )}
                {String(abilityMode.mode) === "3" && (
                  <label>Face-down target
                    <select value={abilityMode.targetPlayer !== "" && abilityMode.lane !== "" ? `${abilityMode.targetPlayer}-${abilityMode.lane}` : ""} onChange={(e) => { const [targetPlayer, lane] = e.target.value.split("-"); setAbilityMode((prev) => ({ ...prev, targetPlayer: targetPlayer ?? "", lane: lane ?? "" })); }}>
                      <option value="">Select face-down card</option>
                      {clickableTargets.poleaPeekTargets.map((t, idx) => <option key={`${t.targetPlayer}-${t.lane}-${idx}`} value={`${t.targetPlayer}-${t.lane}`}>Player {t.targetPlayer} - Lane {t.lane + 1}</option>)}
                    </select>
                  </label>
                )}
                {String(abilityMode.mode) === "4" && (
                  <>
                    <label>Target type
                      <select value={abilityMode.targetType} onChange={(e) => setAbilityMode((prev) => ({ ...prev, targetType: e.target.value, lane: "", handAttackId: "" }))}>
                        <option value="">Select target type</option>
                        <option value="laneCard">Your face-down lane card</option>
                        <option value="laneAttack">Your lane attack</option>
                        <option value="handAttack">Your hand attack</option>
                      </select>
                    </label>
                    {(abilityMode.targetType === "laneCard" || abilityMode.targetType === "laneAttack") && (
                      <label>Lane
                        <select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))}>
                          <option value="">Select lane</option>
                          {(abilityMode.targetType === "laneCard" ? clickableTargets.poleaBuffLaneCards : clickableTargets.poleaBuffLaneAttacks).map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}
                        </select>
                      </label>
                    )}
                    {abilityMode.targetType === "handAttack" && (
                      <label>Hand attack
                        <select value={abilityMode.handAttackId} onChange={(e) => setAbilityMode((prev) => ({ ...prev, handAttackId: e.target.value }))}>
                          <option value="">Select hand attack</option>
                          {clickableTargets.poleaBuffHandAttacks.map((a) => <option key={a.id} value={a.id}>{a.id} - {getCardShortLabel(a.card)}</option>)}
                        </select>
                      </label>
                    )}
                  </>
                )}
              </>
            )}
            {abilityMode.type === "lafayette" && (
              <>
                <label>Lane card
                  <select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))}>
                    <option value="">Select lane</option>
                    {clickableTargets.lafayetteLanes.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}
                  </select>
                </label>
                <label>Hand card
                  <select value={abilityMode.handIndex} onChange={(e) => setAbilityMode((prev) => ({ ...prev, handIndex: e.target.value }))}>
                    <option value="">Select hand card</option>
                    {me.hand.map((card, idx) => <option key={card.id} value={idx}>{idx}: {getCardShortLabel(card)}</option>)}
                  </select>
                </label>
              </>
            )}
            {abilityMode.type === "focus" && (
              <>
                <span>Acceleration: {me.accelerationCounters}</span>
                <label>Target type
                  <select value={abilityMode.targetType} onChange={(e) => setAbilityMode((prev) => ({ ...prev, targetType: e.target.value, lane: "", handAttackId: "" }))}>
                    <option value="">Select target type</option>
                    <option value="laneCard">Your face-down lane card</option>
                    <option value="laneAttack">Your lane attack</option>
                    <option value="handAttack">Your hand attack</option>
                  </select>
                </label>
                {(abilityMode.targetType === "laneCard" || abilityMode.targetType === "laneAttack") && (
                  <label>Lane
                    <select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))}>
                      <option value="">Select lane</option>
                      {(abilityMode.targetType === "laneCard" ? clickableTargets.focusLaneCards : clickableTargets.focusLaneAttacks).map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}
                    </select>
                  </label>
                )}
                {abilityMode.targetType === "handAttack" && (
                  <label>Hand attack
                    <select value={abilityMode.handAttackId} onChange={(e) => setAbilityMode((prev) => ({ ...prev, handAttackId: e.target.value }))}>
                      <option value="">Select hand attack</option>
                      {clickableTargets.focusHandAttacks.map((a) => <option key={a.id} value={a.id}>{a.id} - {getCardShortLabel(a.card)}</option>)}
                    </select>
                  </label>
                )}
              </>
            )}
          </div>
          <QuickActionButton className="quick-action-primary" onClick={confirmAbility}>Confirm Ability</QuickActionButton>
          <QuickActionButton className="quick-action-secondary" onClick={resetSelections}>Cancel</QuickActionButton>
        </>
      )}
      {!attackMode && !blockMode && !placementMode && !abilityMode && (
        <>
          {hasIncomingAttack && incomingHandAttack && defenderMayBlock && <QuickActionButton className="quick-action-primary" onClick={startIncomingBlock}>Block with Cards</QuickActionButton>}
          {hasIncomingAttack && incomingHandAttack && defenderMayBlock && <QuickActionButton className="quick-action-danger" onClick={() => passHandAttack(incomingHandAttack.id)}>Take {incomingHandAttack.effectiveValue} Damage</QuickActionButton>}
          {hasIncomingAttack && incomingLaneAttack && defenderMayBlock && <QuickActionButton className="quick-action-primary" onClick={() => startBlockLaneAttack(incomingLaneAttack.laneIndex)}>Block Lane</QuickActionButton>}
          {hasIncomingAttack && incomingLaneAttack && defenderMayBlock && <QuickActionButton className="quick-action-danger" onClick={() => passLaneAttack(incomingLaneAttack.laneIndex)}>Take Damage</QuickActionButton>}
          {canDeclareAttack && <div className="direct-card-prompt">Select a card in your hand to attack.</div>}
          {game.phase === "priority" && isMyPriority && <QuickActionButton className="quick-action-primary" onClick={passPriority}>Pass / Continue</QuickActionButton>}
          {game.phase === "end" && isMyEndPlacementTurn && !game.lanes[currentEndLane]?.facedown?.[player] && <QuickActionButton className="quick-action-primary" onClick={() => startPlacement(currentEndLane)}>Place Lane {currentEndLane + 1}</QuickActionButton>}
          {game.phase === "end" && isMyEndPlacementTurn && <QuickActionButton className="quick-action-secondary" onClick={() => skipPlacement(currentEndLane)}>Skip Lane {currentEndLane + 1}</QuickActionButton>}
        </>
      )}
      {(attackConfirmReason || blockConfirmReason || placementConfirmReason) && (
        <div className="app-layout-163">{attackConfirmReason || blockConfirmReason || placementConfirmReason}</div>
      )}
      {paymentWarning && <div className="app-layout-164">{paymentWarning}</div>}
      {(attackMode || blockMode || placementMode || abilityMode || (game.phase === "damage" && game.message && /waiting/i.test(game.message))) && (
        <div style={{ color: game.phase === "damage" && game.message && /waiting/i.test(game.message) ? "#f7d99e" : TABLETOP_THEME.muted, fontSize: 12, fontWeight: game.phase === "damage" && game.message && /waiting/i.test(game.message) ? "bold" : "normal" }}>
          {normalizeCardDisplayText(quickActionHelpText())}
        </div>
      )}
    </div>
  ) : null;
  const sidePreviewCard = previewedCard || inspectedCard;
  const deckCountSummary = matchPlayerNumbers.map((p) => `P${p} ${game.players?.[p]?.deckCount ?? game.players?.[p]?.deck?.length ?? 0}`).join(" / ");
  const discardCountSummary = matchPlayerNumbers.map((p) => `P${p} ${game.players?.[p]?.discardCount ?? game.players?.[p]?.discard?.length ?? 0}`).join(" / ");

  const factionActionUnavailableReason = game.phase !== "priority"
    ? "Faction actions are available during priority."
    : !isMyPriority
      ? "Wait until you have priority."
      : "";
  const powerCards = !isSpectator && !isBasicGame
    ? [
        {
          id: "commander",
          title: "Commander",
          feature: me.faction.commander,
          actions: me.faction.id === "frumo" ? [{
            label: "Use Polea",
            onClick: startPolea,
            disabled: !!factionActionUnavailableReason || me.turnData.poleaUsed,
            reason: factionActionUnavailableReason || (me.turnData.poleaUsed ? "Polea has already been used this turn." : "Choose a Polea action.")
          }] : me.faction.id === "bizi" ? [{
            label: "Use Focus",
            onClick: startFocus,
            disabled: !!factionActionUnavailableReason || me.turnData.focusBuffUsed || me.accelerationCounters <= 0,
            reason: factionActionUnavailableReason || (me.turnData.focusBuffUsed ? "Focus has already been used this turn." : me.accelerationCounters <= 0 ? "Gain an acceleration counter before using Focus." : "Spend an acceleration counter.")
          }] : []
        },
        { id: "city", title: "City", feature: me.faction.city },
        {
          id: "general",
          title: "General",
          feature: me.faction.general,
          actions: me.faction.id === "frumo" ? [{
            label: "Use Lafayette",
            onClick: startLafayette,
            disabled: !!factionActionUnavailableReason || me.turnData.lafayetteUsed,
            reason: factionActionUnavailableReason || (me.turnData.lafayetteUsed ? "Lafayette has already been used this turn." : "Swap a lane card with a hand card.")
          }] : []
        }
      ]
    : [];
  const selectedPower = powerCards.find((power) => power.id === expandedPower) || powerCards[0];
  const normalizedEvents = (actionLog || [])
    .map((entry, index) => (typeof entry === "string" ? { id: `legacy-${index}`, text: entry, turn: game.turn || 1, phase: game.phase || "game" } : entry))
    .filter((entry) => entry?.text)
    .slice()
    .sort((a, b) => {
      const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
      const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
      return bTime - aTime;
    });
  const recentTurnFloor = Math.max(1, (game.turn || 1) - 1);
  const currentTurnEvents = normalizedEvents.filter((entry) => (entry.turn || 1) >= recentTurnFloor);
  function renderEventEntry(entry, idx, compact = false) {
    return (
      <div key={entry.id || `${entry.text}-${idx}`} style={{ padding: compact ? 8 : 10, borderRadius: 8, background: idx === 0 && !compact ? myTheme.light : "#f3f4f6", border: "1px solid rgba(0,0,0,0.06)" }}>
        <div className="app-layout-165">Turn {entry.turn || 1} - {entry.phase || "game"}</div>
        <div>{normalizeCardDisplayText(entry.text)}</div>
      </div>
    );
  }

  let rightPanel;

  if (isSpectator) {
    rightPanel = <div><h3 className="app-layout-45">Spectator View</h3><p>You are watching this match.</p><p><strong>Spectators:</strong> {game.spectatorCount || 0}</p></div>;
  } else if (attackMode) {
    rightPanel = (
      <div>
        <h3 style={{ marginTop: 0, color: myTheme.primary }}>Attack Setup</h3>
        <div style={{ marginBottom: 10, padding: 10, borderRadius: 10, background: myTheme.light }}>
          <p className="app-layout-127"><strong>From:</strong> {attackMode.from}</p>
          {attackMode.from === "lane" && <p className="app-layout-166"><strong>Lane:</strong> {attackMode.lane + 1}</p>}
          <p className="app-layout-166"><strong>Selected attack card:</strong> {activeAttackCard ? getCardShortLabel(activeAttackCard) : "None selected"}</p>
        </div>
        {me.faction.id === "bizi" && !me.turnData.heraUsed && (me.turnData.suitsPlayedThisTurn || []).length > 0 && <label className="app-layout-167"><input type="checkbox" checked={useHeraBonus} onChange={(e) => setUseHeraBonus(e.target.checked)} /> Use Hera payment bonus</label>}
        <p><strong>Payment total:</strong> {paymentTotal}</p>
        <p><strong>Required:</strong> {activeAttackCard ? activeAttackRequired : "-"}</p>
        {meerusFreeAttackApplies && <p style={{ color: myTheme.primary, fontWeight: "bold" }}>Meerus: this third attack costs 0.</p>}
        {paymentWarning && <div className="app-layout-168">{paymentWarning}</div>}
        <button onClick={confirmAttack} disabled={!activeAttackCard} className="app-layout-169">Confirm Attack</button>
        <button onClick={resetSelections}>Cancel</button>
      </div>
    );
  } else if (blockMode) {
    if (blockMode.type === "handAttack") {
      const attack = game.handAttacks.find((a) => a.id === blockMode.handAttackId);
      const required = activeBlockRequired;

      rightPanel = (
        <div>
          <h3 style={{ marginTop: 0, color: oppTheme.primary }}>Block Hand Attack</h3>
          <div style={{ marginBottom: 10, padding: 10, borderRadius: 10, background: oppTheme.light }}>
            <p className="app-layout-127"><strong>Incoming attack:</strong> {attack ? `${getCardShortLabel(attack.card)} (effective ${attack.effectiveValue})` : "None"}</p>
            <p className="app-layout-166"><strong>Selected block cards:</strong> {activeBlockCards.length > 0 ? activeBlockCards.map(getCardShortLabel).join(", ") : "None selected"}</p>
          </div>
          {me.faction.id === "bizi" && !me.turnData.heraUsed && (me.turnData.suitsPlayedThisTurn || []).length > 0 && <label className="app-layout-167"><input type="checkbox" checked={useHeraBonus} onChange={(e) => setUseHeraBonus(e.target.checked)} /> Use Hera payment bonus</label>}
          <p><strong>Payment total:</strong> {paymentTotal}</p>
          <p><strong>Required:</strong> {activeBlockCards.length > 0 ? required : "-"}</p>
          {paymentWarning && <div className="app-layout-168">{paymentWarning}</div>}
          <button onClick={confirmBlock} disabled={activeBlockCards.length === 0 || paymentTotal < required} className="app-layout-169">Confirm Block</button>
          <button onClick={passCurrentBlock} className="app-layout-169">Pass / Take Damage</button>
          <button onClick={resetSelections}>Cancel</button>
        </div>
      );
    } else {
      const laneAttack = game.lanes[blockMode.lane]?.attack;
      const laneBlocker = game.lanes[blockMode.lane]?.facedown?.[player];
      const required = laneBlocker ? getCardNumericValue(laneBlocker) : 0;

      rightPanel = (
        <div>
          <h3 style={{ marginTop: 0, color: oppTheme.primary }}>Block Lane Attack</h3>
          <div style={{ marginBottom: 10, padding: 10, borderRadius: 10, background: oppTheme.light }}>
            <p className="app-layout-127"><strong>Lane:</strong> {blockMode.lane + 1}</p>
            <p className="app-layout-166"><strong>Incoming attack:</strong> {laneAttack ? `${getCardShortLabel(laneAttack.card)} (effective ${laneAttack.effectiveValue})` : "None"}</p>
            <p className="app-layout-166"><strong>Lane blocker:</strong> {laneBlocker ? getCardShortLabel(laneBlocker) : "No card in this lane"}</p>
          </div>
          <p><strong>Payment total:</strong> {paymentTotal}</p>
          <p><strong>Required:</strong> {laneBlocker ? required : "-"}</p>
          {paymentWarning && <div className="app-layout-168">{paymentWarning}</div>}
          <button onClick={confirmBlock} disabled={!laneBlocker || paymentTotal < required} className="app-layout-169">Confirm Lane Block</button>
          <button onClick={passCurrentBlock} className="app-layout-169">Pass / Take Damage</button>
          <button onClick={resetSelections}>Cancel</button>
        </div>
      );
    }
  } else if (placementMode) {
    rightPanel = (
      <div>
        <h3 style={{ marginTop: 0, color: myTheme.primary }}>Facedown Placement</h3>
        <div style={{ marginBottom: 10, padding: 10, borderRadius: 10, background: myTheme.light }}>
          <p className="app-layout-127"><strong>Lane:</strong> {placementMode.lane + 1}</p>
          <p className="app-layout-166"><strong>Selected card:</strong> {activePlacementCard ? getCardShortLabel(activePlacementCard) : "None selected"}</p>
        </div>
        <button onClick={confirmPlacement} disabled={!activePlacementCard} className="app-layout-169">Confirm Placement</button>
        <button onClick={resetSelections}>Cancel</button>
      </div>
    );
  } else if (abilityMode?.type === "polea") {
    rightPanel = (
      <div>
        <h3 style={{ marginTop: 0, color: myTheme.primary }}>Polea Ability</h3>
        <label className="app-layout-167">Mode
          <select value={abilityMode.mode} onChange={(e) => setAbilityMode((prev) => ({ ...prev, mode: e.target.value, handIndex: "", lane: "", laneA: "", laneB: "", targetPlayer: "", targetType: "", handAttackId: "" }))} className="app-layout-170">
            <option value="">Select mode</option><option value="1">Put hand card into empty lane</option><option value="2">Switch up to 2 lane cards you control</option><option value="3">Look at 1 face-down card</option><option value="4">Give +1 value until end of turn</option>
          </select>
        </label>
        {String(abilityMode.mode) === "1" && <><label className="app-layout-167">Choose hand card<select value={abilityMode.handIndex} onChange={(e) => setAbilityMode((prev) => ({ ...prev, handIndex: e.target.value }))} className="app-layout-170"><option value="">Select hand card</option>{me.hand.map((card, idx) => <option key={card.id} value={idx}>{idx}: {getCardShortLabel(card)}</option>)}</select></label><label className="app-layout-167">Choose empty lane<select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))} className="app-layout-170"><option value="">Select lane</option>{clickableTargets.poleaPlaceLanes.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}</select></label></>}
        {String(abilityMode.mode) === "2" && <><label className="app-layout-167">First occupied lane<select value={abilityMode.laneA} onChange={(e) => setAbilityMode((prev) => ({ ...prev, laneA: e.target.value }))} className="app-layout-170"><option value="">Select lane</option>{clickableTargets.poleaSwitchableLanes.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}</select></label><label className="app-layout-167">Second occupied lane<select value={abilityMode.laneB} onChange={(e) => setAbilityMode((prev) => ({ ...prev, laneB: e.target.value }))} className="app-layout-170"><option value="">Select lane</option>{clickableTargets.poleaSwitchableLanes.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}</select></label></>}
        {String(abilityMode.mode) === "3" && <><label className="app-layout-167">Choose face-down target<select value={abilityMode.targetPlayer !== "" && abilityMode.lane !== "" ? `${abilityMode.targetPlayer}-${abilityMode.lane}` : ""} onChange={(e) => { const [targetPlayer, lane] = e.target.value.split("-"); setAbilityMode((prev) => ({ ...prev, targetPlayer: targetPlayer ?? "", lane: lane ?? "" })); }} className="app-layout-170"><option value="">Select face-down card</option>{clickableTargets.poleaPeekTargets.map((t, idx) => <option key={`${t.targetPlayer}-${t.lane}-${idx}`} value={`${t.targetPlayer}-${t.lane}`}>Player {t.targetPlayer} - Lane {t.lane + 1}</option>)}</select></label>{peekResult && <div className="app-layout-171"><strong>Peek Result:</strong> {peekResult}</div>}</>}
        {String(abilityMode.mode) === "4" && <><label className="app-layout-167">Target type<select value={abilityMode.targetType} onChange={(e) => setAbilityMode((prev) => ({ ...prev, targetType: e.target.value, lane: "", handAttackId: "" }))} className="app-layout-170"><option value="">Select target type</option><option value="laneCard">Your face-down lane card</option><option value="laneAttack">Your lane attack</option><option value="handAttack">Your hand attack</option></select></label>{abilityMode.targetType === "laneCard" && <label className="app-layout-167">Choose lane card<select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))} className="app-layout-170"><option value="">Select lane</option>{clickableTargets.poleaBuffLaneCards.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}</select></label>}{abilityMode.targetType === "laneAttack" && <label className="app-layout-167">Choose lane attack<select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))} className="app-layout-170"><option value="">Select attacking lane</option>{clickableTargets.poleaBuffLaneAttacks.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}</select></label>}{abilityMode.targetType === "handAttack" && <label className="app-layout-167">Choose hand attack<select value={abilityMode.handAttackId} onChange={(e) => setAbilityMode((prev) => ({ ...prev, handAttackId: e.target.value }))} className="app-layout-170"><option value="">Select hand attack</option>{clickableTargets.poleaBuffHandAttacks.map((a) => <option key={a.id} value={a.id}>{a.id} - {getCardShortLabel(a.card)}</option>)}</select></label>}</>}
        <button onClick={confirmAbility} className="app-layout-169">Confirm Ability</button><button onClick={resetSelections}>Cancel</button>
      </div>
    );
  } else if (abilityMode?.type === "lafayette") {
    rightPanel = (
      <div><h3 style={{ marginTop: 0, color: myTheme.primary }}>Lafayette Ability</h3><label className="app-layout-167">Lane with your face-down card<select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))} className="app-layout-170"><option value="">Select lane</option>{clickableTargets.lafayetteLanes.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}</select></label><label className="app-layout-167">Hand card to swap in<select value={abilityMode.handIndex} onChange={(e) => setAbilityMode((prev) => ({ ...prev, handIndex: e.target.value }))} className="app-layout-170"><option value="">Select hand card</option>{me.hand.map((card, idx) => <option key={card.id} value={idx}>{idx}: {getCardShortLabel(card)}</option>)}</select></label><button onClick={confirmAbility} className="app-layout-169">Confirm Ability</button><button onClick={resetSelections}>Cancel</button></div>
    );
  } else if (abilityMode?.type === "focus") {
    rightPanel = (
      <div><h3 style={{ marginTop: 0, color: myTheme.primary }}>Focus Ability</h3><p><strong>Acceleration Counters:</strong> {me.accelerationCounters}</p><label className="app-layout-167">Target type<select value={abilityMode.targetType} onChange={(e) => setAbilityMode((prev) => ({ ...prev, targetType: e.target.value, lane: "", handAttackId: "" }))} className="app-layout-170"><option value="">Select target type</option><option value="laneCard">Your face-down lane card</option><option value="laneAttack">Your lane attack</option><option value="handAttack">Your hand attack</option></select></label>{abilityMode.targetType === "laneCard" && <label className="app-layout-167">Choose lane card<select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))} className="app-layout-170"><option value="">Select lane</option>{clickableTargets.focusLaneCards.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}</select></label>}{abilityMode.targetType === "laneAttack" && <label className="app-layout-167">Choose lane attack<select value={abilityMode.lane} onChange={(e) => setAbilityMode((prev) => ({ ...prev, lane: e.target.value }))} className="app-layout-170"><option value="">Select attacking lane</option>{clickableTargets.focusLaneAttacks.map((laneIdx) => <option key={laneIdx} value={laneIdx}>Lane {laneIdx + 1}</option>)}</select></label>}{abilityMode.targetType === "handAttack" && <label className="app-layout-167">Choose hand attack<select value={abilityMode.handAttackId} onChange={(e) => setAbilityMode((prev) => ({ ...prev, handAttackId: e.target.value }))} className="app-layout-170"><option value="">Select hand attack</option>{clickableTargets.focusHandAttacks.map((a) => <option key={a.id} value={a.id}>{a.id} - {getCardShortLabel(a.card)}</option>)}</select></label>}<button onClick={confirmAbility} className="app-layout-169">Confirm Ability</button><button onClick={resetSelections}>Cancel</button></div>
    );
  } else {
    rightPanel = <div><h3 style={{ marginTop: 0, color: myTheme.primary }}>Action Panel</h3><p>No action selected.</p>{!isSpectator && <p className="app-layout-158">Choose an attack, block, placement, or faction ability from the left.</p>}</div>;
  }

  return (
    <div className={`game-root focused-match-screen phase-${game.phase}${hasIncomingAttack ? " state-incoming" : ""}${attackMode ? " state-attack" : ""}${blockMode ? " state-block" : ""}${placementMode ? " state-placement" : ""}`} style={{ padding: 8, fontFamily: "Arial, sans-serif", height: "100dvh", boxSizing: "border-box", overflow: "hidden", display: "grid", gridTemplateRows: "auto auto minmax(0, 1fr)", background: tabletopBoardBackground, backgroundAttachment: "fixed", color: TABLETOP_THEME.text, "--focus-faction": myTheme.primary, "--focus-faction-border": myTheme.border }}>
      <CardInspectModal card={inspectedCard} artFactionId={!isBasicGame ? me?.faction?.id : null} onClose={() => setInspectedCard(null)} />
      {showDiscardViewer && (
        <DiscardPileModal
          game={game}
          playerNumbers={matchPlayerNumbers}
          onClose={() => setShowDiscardViewer(false)}
          onInspect={setInspectedCard}
          onPreview={setPreviewedCard}
        />
      )}
      <style>{`
        .game-root button {
          border-radius: 5px;
          border: 1px solid rgba(205,154,86,0.54);
          background: linear-gradient(180deg, #7a4a22 0%, #4c2a16 48%, #1e120b 100%);
          color: #f5ead5;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.18), inset 0 -10px 18px rgba(0,0,0,0.22), 0 2px 8px rgba(0,0,0,0.24);
          transition: transform 120ms ease, box-shadow 120ms ease, filter 120ms ease, border-color 120ms ease;
          cursor: pointer;
        }
        .game-root button:not(:disabled):hover {
          transform: translateY(-1px);
          border-color: rgba(247,217,158,0.76);
          filter: brightness(1.08);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -10px 18px rgba(0,0,0,0.2), 0 6px 16px rgba(0,0,0,0.34);
        }
        .game-root button:not(:disabled):active {
          transform: translateY(1px) scale(0.985);
          box-shadow: inset 0 2px 10px rgba(0,0,0,0.42), 0 1px 4px rgba(0,0,0,0.28);
        }
        .game-root button:disabled {
          opacity: 0.48;
          filter: grayscale(0.6);
          box-shadow: none;
        }
        .game-root select,
        .game-root input {
          border-radius: 4px;
          border: 1px solid rgba(205,154,86,0.42);
          background: rgba(16,10,7,0.84);
          color: #f5ead5;
        }
        .mobile-action-detail {
          display: none;
        }
        .mobile-life-hud {
          display: none;
        }
        .mobile-turn-coach {
          display: none;
        }
        .match-guide-drawer {
          display: grid;
          gap: 12px;
        }
        .match-guide-drawer section {
          padding: 12px;
          border: 1px solid rgba(205,154,86,0.42);
          border-radius: 8px;
          background: rgba(255,239,207,0.06);
        }
        .match-guide-drawer h3,
        .match-guide-drawer p {
          margin: 0 0 8px;
        }
        .match-guide-drawer ol {
          display: grid;
          gap: 8px;
          margin: 0;
          padding-left: 22px;
        }
        .match-guide-now {
          border-color: ${myTheme.border} !important;
          box-shadow: inset 4px 0 0 ${myTheme.primary};
        }
        .match-guide-now > span {
          color: #f1c779;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }
        .match-guide-now > div {
          padding: 8px;
          border-radius: 5px;
          background: rgba(0,0,0,0.26);
          color: #dbeafe;
        }
        .match-guide-actions {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }
        .incoming-attack-banner {
          margin-bottom: 6px;
          padding: 8px 10px;
          border-radius: 7px;
          border: 2px solid #dc2626;
          background: linear-gradient(180deg, rgba(127,29,29,0.98), rgba(45,12,12,0.98));
          color: #fff7ed;
          display: flex;
          justify-content: space-between;
          gap: 10px;
          align-items: center;
          flex: 0 0 auto;
          font-weight: 800;
          box-shadow: 0 8px 22px rgba(0,0,0,0.26), inset 0 0 0 1px rgba(254,202,202,0.24);
        }
        .incoming-attack-banner button,
        .incoming-attack-pill button {
          border: 1px solid rgba(254,202,202,0.5);
          border-radius: 5px;
          background: rgba(255,255,255,0.12);
          color: #fff7ed;
          font-weight: 800;
          cursor: pointer;
        }
        .incoming-attack-pill {
          margin-bottom: 6px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          align-self: flex-start;
          padding: 5px 8px;
          border-radius: 999px;
          border: 1px solid rgba(254,202,202,0.65);
          background: rgba(127,29,29,0.96);
          color: #fff7ed;
          font-size: 12px;
          font-weight: 800;
        }
        .compact-power-card {
          position: relative;
          overflow: hidden;
          padding: 0 !important;
        }
        .compact-power-select {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: 46px minmax(0, 1fr);
          gap: 6px;
          width: 100%;
          min-width: 0;
          padding: 4px;
          border: 0;
          background: transparent;
          box-shadow: none;
          text-align: left;
          cursor: pointer;
        }
        .compact-power-select:hover,
        .compact-power-select:focus-visible {
          background: rgba(255,255,255,0.16);
          box-shadow: none;
          transform: none;
        }
        .compact-power-actions {
          position: relative;
          z-index: 2;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(84px, 1fr));
          gap: 3px;
          padding: 0 4px 4px;
        }
        .compact-power-actions button {
          min-height: 22px;
          padding: 3px 5px;
          border: 1px solid ${myTheme.border};
          border-radius: 3px;
          background: rgba(22,12,6,0.88);
          color: #fff4d6;
          font-size: 9px;
          font-weight: 900;
          cursor: pointer;
        }
        .compact-power-actions button:disabled {
          border-color: rgba(82,50,26,0.45);
          background: rgba(42,31,22,0.5);
          color: #806f59;
          cursor: not-allowed;
        }
        .compact-power-card::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(110deg, transparent 0 36%, rgba(255,255,255,0.26) 48%, transparent 60%);
          transform: translateX(-120%);
          transition: transform 280ms ease;
          pointer-events: none;
        }
        .compact-power-card:hover::after,
        .compact-power-card-active::after {
          transform: translateX(120%);
        }
        .compact-power-portrait {
          width: 46px;
          height: 52px;
          border-radius: 9px;
          overflow: hidden;
          background: radial-gradient(circle at 50% 28%, rgba(247,217,158,0.3), transparent 38%), #111;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.2), 0 6px 12px rgba(0,0,0,0.28);
        }
        .match-top-frame {
          display: grid;
          grid-template-columns: 186px minmax(0, 1fr) 270px;
          gap: 8px;
          align-items: stretch;
          min-height: 92px;
          margin-bottom: 6px;
        }
        .gauntlet-logo-panel,
        .top-opponent-panel,
        .top-action-panel,
        .bottom-player-panel,
        .table-side-panel {
          border: 1px solid rgba(205,154,86,0.42);
          border-radius: 6px;
          background: ${TABLETOP_THEME.panel};
          box-shadow: ${TABLETOP_THEME.shadow};
          outline: none;
        }
        .gauntlet-logo-panel {
          display: grid;
          align-content: center;
          padding: 10px 14px;
        }
        .gauntlet-logo-panel h2 {
          font-family: Georgia, serif;
          font-size: 27px;
          line-height: 0.92;
          margin: 0;
          letter-spacing: 0;
        }
        .top-opponent-panel {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 8px;
          align-items: stretch;
          padding: 8px;
        }
        .top-opponent-panel.has-story {
          grid-template-columns: minmax(250px, 0.95fr) minmax(250px, 0.78fr) auto;
        }
        .top-story-brief {
          position: relative;
          min-width: 0;
          padding: 7px 10px;
          overflow: visible;
          border-left: 3px solid ${myTheme.primary};
          background: linear-gradient(90deg, rgba(8,13,18,0.86), rgba(18,12,8,0.42));
          color: ${TABLETOP_THEME.text};
        }
        .top-story-brief > strong {
          display: block;
          margin-top: 1px;
          overflow: hidden;
          color: #fff4d6;
          font-family: Georgia, serif;
          font-size: 14px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .top-story-brief > p {
          display: -webkit-box;
          margin: 2px 0 0;
          overflow: hidden;
          color: ${TABLETOP_THEME.muted};
          font-size: 10px;
          line-height: 1.2;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }
        .top-story-brief .match-story-dialogue {
          margin-top: 3px;
        }
        .top-story-brief .match-story-dialogue[open] {
          position: absolute;
          z-index: 40;
          top: calc(100% - 3px);
          left: 7px;
          width: min(430px, 60vw);
          max-height: 260px;
          padding: 9px;
          overflow: auto;
          border: 1px solid rgba(205,154,86,0.62);
          border-radius: 5px;
          background: rgba(10,7,5,0.98);
          box-shadow: 0 14px 32px rgba(0,0,0,0.52);
        }
        .top-state-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          align-content: center;
          justify-content: flex-end;
          width: min(360px, 31vw);
        }
        .top-opponent-panel.has-story .top-state-pills {
          width: auto;
          flex-wrap: nowrap;
        }
        .deck-slot {
          min-height: 0;
          min-width: 72px;
          border: 1px solid rgba(205,154,86,0.28);
          border-radius: 5px;
          display: grid;
          grid-template-rows: auto 1fr auto;
          gap: 4px;
          place-items: center;
          color: ${TABLETOP_THEME.muted};
          background: rgba(8,5,3,0.34);
          font-family: Georgia, serif;
          font-size: 11px;
          padding: 5px 7px;
          text-align: center;
        }
        button.deck-slot {
          cursor: pointer;
          background: rgba(8,5,3,0.34);
          color: ${TABLETOP_THEME.muted};
          font-family: Georgia, serif;
          box-shadow: none;
        }
        button.deck-slot:hover,
        button.deck-slot:focus-visible {
          border-color: rgba(247,217,158,0.7);
          box-shadow: 0 0 0 2px rgba(245,158,11,0.18), 0 4px 12px rgba(0,0,0,0.28);
        }
        .deck-slot-live {
          border-color: rgba(34,197,94,0.48);
          box-shadow: inset 0 0 0 1px rgba(34,197,94,0.16), 0 4px 12px rgba(0,0,0,0.24);
        }
        .deck-slot.compact {
          grid-template-rows: 1fr;
          min-width: 54px;
          font-size: 12px;
          padding: 8px 9px;
        }
        .deck-slot-card {
          width: 34px;
          height: 48px;
          border: 1px solid rgba(247,217,158,0.58);
          border-radius: 4px;
          display: grid;
          place-items: center;
          color: #ffe5a9;
          background:
            radial-gradient(circle at 50% 42%, rgba(247,217,158,0.28), transparent 24%),
            linear-gradient(135deg, rgba(42,24,13,0.98), rgba(9,6,4,0.98));
          box-shadow: inset 0 0 0 2px rgba(0,0,0,0.36), 0 4px 10px rgba(0,0,0,0.38);
          font-size: 16px;
          line-height: 1;
        }
        .deck-slot-card.empty {
          color: rgba(247,217,158,0.46);
          background: linear-gradient(180deg, rgba(25,15,9,0.78), rgba(7,5,4,0.82));
          font-size: 9px;
          text-transform: uppercase;
        }
        .deck-slot-card.status-card {
          width: 46px;
          font-size: 10px;
          padding: 0 4px;
        }
        .deck-slot-count {
          color: #fff4d6;
          font-family: Arial, sans-serif;
          font-size: 10px;
          font-weight: 800;
          line-height: 1.15;
          max-width: 86px;
          overflow-wrap: anywhere;
        }
        .top-action-panel {
          display: grid;
          grid-template-rows: auto 1fr;
          gap: 6px;
          padding: 8px;
        }
        .top-action-panel .music-control {
          display: grid;
          min-width: 0;
        }
        .top-action-panel .music-control > div {
          gap: 6px !important;
          font-size: 11px !important;
        }
        .top-action-panel .music-control input {
          width: 86px !important;
        }
        .top-action-icons {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 42px 42px;
          gap: 8px;
          align-items: center;
        }
        .action-icon-dock {
          display: grid;
          grid-template-columns: repeat(4, 42px);
          gap: 8px;
          align-items: center;
          justify-content: end;
        }
        .match-table-frame {
          min-height: 0;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(236px, 270px);
          grid-template-rows: minmax(0, 1fr);
          gap: 10px;
          overflow: hidden;
        }
        .table-main-panel {
          min-height: 0;
          display: grid;
          grid-template-rows: auto minmax(0, 1fr);
          gap: 6px;
          overflow: hidden;
        }
        .match-command-row {
          display: grid;
          grid-template-columns: minmax(0, 1.3fr) minmax(280px, 0.7fr);
          gap: 6px;
          align-items: stretch;
          min-height: 0;
        }
        .current-play-panel {
          justify-self: stretch;
          width: 100%;
          border: 1px solid rgba(132,181,201,0.42);
          border-left: 4px solid #6fa8c8;
          border-radius: 5px;
          background: linear-gradient(100deg, rgba(11,28,42,0.96), rgba(20,15,11,0.92));
          color: ${TABLETOP_THEME.text};
          padding: 8px 12px;
          text-align: left;
          box-shadow: 0 8px 22px rgba(0,0,0,0.3), inset 0 1px rgba(255,255,255,0.05);
          min-height: 0;
          max-height: none;
          overflow: hidden;
        }
        .match-command-actions {
          min-width: 0;
          display: grid;
        }
        .match-command-actions .near-hand-actions {
          height: 100%;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          align-content: center !important;
          overflow: hidden !important;
        }
        .match-command-actions .near-hand-actions > div:first-child,
        .match-command-actions .near-hand-actions > div:not(.mobile-action-detail) {
          grid-column: 1 / -1;
        }
        .match-command-actions .near-hand-actions > .mobile-action-detail {
          grid-column: 1 / -1;
        }
        .current-play-panel.is-my-decision {
          border-left-color: #e9bd61;
          background: linear-gradient(100deg, rgba(50,37,20,0.96), rgba(11,28,42,0.94) 64%);
        }
        .current-play-panel.is-incoming {
          border-color: rgba(239,68,68,0.74);
          border-left-color: #ef4444;
          background: linear-gradient(100deg, rgba(78,20,20,0.96), rgba(23,15,13,0.94) 62%);
        }
        .decision-kicker {
          display: block;
          margin-bottom: 2px;
          color: #9fc6d8;
          font-size: 10px;
          font-weight: 900;
          text-transform: uppercase;
        }
        .current-play-panel.is-my-decision .decision-kicker { color: #f7d99e; }
        .current-play-panel.is-incoming .decision-kicker { color: #fecaca; }
        .current-play-panel strong {
          color: #f7d99e;
          font-family: Georgia, serif;
        }
        .bottom-player-panel {
          display: grid;
          grid-template-columns: minmax(180px, 230px) minmax(0, 1fr);
          gap: 8px;
          align-items: stretch;
          padding: 7px;
          min-height: 0;
          max-height: 220px;
          overflow: hidden;
        }
        .bottom-left-actions {
          min-height: 0;
          display: grid;
          grid-template-rows: minmax(0, 1fr);
          gap: 7px;
          overflow: hidden;
        }
        .table-side-panel {
          min-height: 0;
          display: grid;
          grid-template-rows: auto minmax(0, 1fr) minmax(160px, 0.58fr);
          gap: 8px;
          padding: 8px;
          overflow: hidden;
        }
        .table-side-panel > .section-card-shell {
          min-height: 0;
          overflow: hidden;
          margin-bottom: 0 !important;
        }
        .passive-status-actions button,
        .passive-status-actions select,
        .passive-status-actions label {
          display: none !important;
        }
        .passive-status-actions {
          color: ${TABLETOP_THEME.text};
        }
        .card-preview-panel {
          min-height: 0;
          border: 1px solid rgba(247,217,158,0.42);
          border-radius: 5px;
          background: linear-gradient(180deg, rgba(20,12,7,0.74), rgba(6,4,3,0.68));
          padding: 8px;
          display: grid;
          align-content: stretch;
          justify-items: center;
          gap: 8px;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.04);
          overflow: hidden;
        }
        .card-preview-panel h3 {
          margin: 0;
          font-family: Georgia, serif;
          text-transform: uppercase;
          letter-spacing: 0;
          font-size: 16px;
        }
        .card-preview-panel .card-box {
          width: min(154px, 100%) !important;
          min-width: 0 !important;
          min-height: 148px !important;
          max-height: 100% !important;
        }
        .card-preview-panel .card-box button {
          min-height: 22px !important;
          padding-top: 3px !important;
          padding-bottom: 3px !important;
        }
        .game-root .section-card-shell {
          position: relative;
        }
        .game-root .board-lanes,
        .game-root .power-section,
        .game-root .response-strip,
        .game-root .recent-events-section,
        .game-root .opponent-intel,
        .game-root .game-side > .section-card-shell,
        .game-root > .section-card-shell {
          background: ${TABLETOP_THEME.panel} !important;
          border-color: ${TABLETOP_THEME.goldSoft} !important;
          color: ${TABLETOP_THEME.text};
          border-radius: 7px !important;
          box-shadow: ${TABLETOP_THEME.shadow};
          outline: none;
        }
        .game-root .board-lanes::before,
        .game-root .power-section::before,
        .game-root .response-strip::before,
        .game-root .recent-events-section::before,
        .game-root .game-side > .section-card-shell::before {
          content: none;
        }
        .game-root h2,
        .game-root h3 {
          color: #f7d99e;
          text-shadow: 0 1px 2px rgba(0,0,0,0.58);
        }
        .game-root p,
        .game-root span,
        .game-root label,
        .game-root div {
          scrollbar-color: rgba(205,154,86,0.66) rgba(16,10,7,0.7);
        }
        .game-root .lane-card {
          background: linear-gradient(180deg, rgba(40,28,20,0.94), rgba(11,14,16,0.95)) !important;
          border-color: rgba(205,174,112,0.56) !important;
          border-radius: 6px !important;
          color: ${TABLETOP_THEME.text};
          min-height: clamp(118px, 22dvh, 158px) !important;
          padding: 6px !important;
          overflow: hidden !important;
          justify-content: flex-start !important;
          gap: 3px !important;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.1), inset 0 -24px 48px rgba(0,0,0,0.34), 0 10px 24px rgba(0,0,0,0.36), 0 0 0 1px rgba(0,0,0,0.8) !important;
        }
        .game-root .lane-card > p {
          color: #ffe1a3;
          text-align: center;
          letter-spacing: 0;
          text-transform: uppercase;
          margin-bottom: 4px !important;
          text-shadow: 0 1px 3px rgba(0,0,0,0.72);
        }
        .lane-card-line {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          align-items: baseline;
          padding: 2px 4px;
          border-bottom: 1px solid rgba(247,217,158,0.18);
          background: rgba(255,239,207,0.05);
          border-radius: 4px;
          font-size: 12px;
        }
        .lane-card-line span {
          color: ${TABLETOP_THEME.muted};
          font-size: 9px;
          text-transform: uppercase;
          font-weight: 800;
        }
        .lane-card-line strong {
          color: #fff4d6;
          font-size: 12px;
        }
        .lane-card-line.has-card {
          align-items: stretch;
          border: 1px solid rgba(247,217,158,0.26);
          background: linear-gradient(180deg, rgba(247,217,158,0.14), rgba(255,239,207,0.05));
        }
        .lane-card-inspect {
          display: grid;
          justify-items: end;
          min-width: 0;
          padding: 3px 5px !important;
          border: 1px solid rgba(247,217,158,0.4) !important;
          background: rgba(7,16,26,0.72) !important;
          box-shadow: none !important;
          text-align: right;
        }
        .lane-card-inspect strong {
          overflow: hidden;
          max-width: 100%;
          color: #fff4d6 !important;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .lane-card-inspect small {
          color: #c7d6dc;
          font-size: 8px;
          font-weight: 800;
          text-transform: uppercase;
        }
        .lane-combat-ledger {
          display: grid;
          gap: 4px;
          padding: 4px;
          border: 1px solid rgba(248,113,113,0.55);
          border-radius: 5px;
          background: rgba(69,10,10,0.58);
        }
        .lane-combat-card {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: center;
          gap: 2px 5px;
          padding: 4px 5px !important;
          text-align: left;
        }
        .lane-combat-card span {
          grid-column: 1 / -1;
          color: #fecaca;
          font-size: 8px;
          font-weight: 900;
          text-transform: uppercase;
        }
        .lane-combat-card strong {
          overflow: hidden;
          color: #fff;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .lane-combat-card em {
          color: #fff4d6;
          font-size: 9px;
          font-style: normal;
          font-weight: 900;
        }
        .lane-block-list {
          display: grid;
          gap: 2px;
        }
        .lane-block-list button {
          padding: 3px 4px !important;
          font-size: 9px !important;
          text-align: left;
        }
        .lane-combat-total {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 4px;
          border-radius: 4px;
          background: rgba(0,0,0,0.3);
          color: #fee2e2;
          font-size: 9px;
          font-weight: 800;
        }
        .lane-combat-total strong {
          color: #fff;
        }
        .game-root .card-box button {
          color: #23160d;
          background: linear-gradient(180deg, #f7dfb9, #c7965d);
          border-color: rgba(82,50,26,0.45);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.42);
        }
        .game-root .card-action-rail {
          position: absolute;
          left: 5px;
          right: 5px;
          top: 44px;
          z-index: 8;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(42px, 1fr));
          gap: 3px;
          padding: 3px;
          border: 1px solid rgba(82,50,26,0.4);
          border-radius: 5px;
          background: linear-gradient(180deg, rgba(255,247,237,0.98), rgba(232,194,142,0.96));
          box-shadow: 0 5px 12px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.54);
        }
        .game-root .card-action-rail button {
          min-height: 25px;
          padding: 4px 5px;
          font-size: 10px;
          line-height: 1.05;
          font-weight: 900;
          border-radius: 4px;
          cursor: pointer;
        }
        .game-root .card-face-art-button {
          position: absolute;
          inset: 3px;
          z-index: 1;
          width: calc(100% - 6px);
          height: calc(100% - 6px);
          margin: 0;
          padding: 0;
          overflow: hidden;
          border: 0;
          border-radius: 4px;
          background: #090704;
          box-shadow: none;
          cursor: zoom-in;
        }
        .game-root .card-face-art-button:not(:disabled):hover,
        .game-root .card-face-art-button:not(:disabled):active {
          transform: none;
          filter: brightness(1.04);
          box-shadow: none;
        }
        .game-root .card-face-art {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: contain;
        }
        .game-root .card-box-art .card-action-rail {
          top: 7px;
          background: rgba(7,16,26,0.92);
          border-color: rgba(241,199,121,0.64);
        }
        .game-root .hand-section {
          background: transparent !important;
          border: 0 !important;
          outline: 0 !important;
          box-shadow: none !important;
          color: ${TABLETOP_THEME.text};
        }
        .game-root .hand-card-row {
          padding: 4px 2px 7px 2px;
        }
        .game-root .hand-section h3 {
          margin-bottom: 6px !important;
        }
        .game-root .top-play-area {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(300px, 0.7fr);
          gap: 8px;
          align-items: start;
          flex: 0 0 auto;
          margin-bottom: 8px;
        }
        .game-root .tabletop-status-strip {
          display: grid;
          grid-template-columns: repeat(4, minmax(120px, 1fr));
          gap: 7px;
          padding: 6px;
          margin-bottom: 8px;
          border-top: 1px solid rgba(205,154,86,0.28);
          border-bottom: 1px solid rgba(205,154,86,0.28);
          background: rgba(10,7,5,0.42);
        }
        .game-root .player-intel-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(260px, 0.72fr);
          gap: 8px;
          align-items: stretch;
          margin-bottom: 8px;
        }
        .player-frame-stack {
          display: grid;
          grid-template-rows: auto auto;
          gap: 8px;
          min-height: 100%;
        }
        .player-frame-row {
          display: flex;
          gap: 8px;
        }
        .player-frame-row-bottom {
          align-items: end;
        }
        .player-frame {
          width: 100%;
          min-width: 0;
          border: 1px solid;
          border-radius: 6px;
          padding: 9px 10px;
          display: grid;
          grid-template-columns: 32px minmax(0, 1fr);
          align-items: start;
          gap: 6px;
          box-shadow: ${TABLETOP_THEME.shadow};
        }
        .player-frame > .player-avatar {
          grid-row: 1 / span 2;
        }
        .player-frame-top {
          border-bottom-width: 3px;
        }
        .player-frame-bottom {
          border-top-width: 3px;
        }
        .player-frame-stats {
          grid-column: 2;
          display: flex;
          gap: 6px 10px;
          align-items: center;
          justify-content: flex-start;
          flex-wrap: wrap;
          color: #f5ead5;
          font-weight: 800;
          font-size: 12px;
          min-width: 0;
        }
        .player-frame-stats > span {
          min-width: 0;
          max-width: min(40vw, 430px);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .player-frame-stats > .player-ccg-summary {
          flex: 1 1 240px;
          max-width: 100%;
          display: -webkit-box;
          line-height: 1.15;
          text-overflow: clip;
          white-space: normal;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }
        .player-stat-icon {
          color: #f7d99e;
          margin-right: 4px;
          text-shadow: 0 1px 2px rgba(0,0,0,0.7);
        }
        .game-root .opponent-intel {
          margin-bottom: 0 !important;
          min-height: 100%;
        }
        .game-root .near-hand-actions {
          max-height: 132px;
          overflow: auto;
          padding: 6px !important;
        }
        .game-root .board-lanes {
          min-height: 0;
          height: auto;
          display: flex;
          flex-direction: column;
          justify-content: start;
          align-self: stretch;
          padding: 6px 8px !important;
          margin-bottom: 0 !important;
          overflow: hidden;
        }
        .game-root .board-lanes h3 {
          font-size: 14px !important;
          margin-bottom: 4px !important;
        }
        .game-root .lane-grid {
          align-items: stretch;
          min-height: 0;
        }
        .game-root .lane-card {
          min-height: 116px !important;
        }
        .game-root .game-side {
          gap: 8px;
        }
        .game-root .recent-events-list > div,
        .game-root .payment-log-list > div {
          background: rgba(14,9,6,0.62);
          border-color: rgba(205,154,86,0.24) !important;
          color: ${TABLETOP_THEME.text};
        }
        .game-root .recent-events-list > div {
          background: linear-gradient(180deg, rgba(62,39,22,0.92), rgba(20,13,8,0.94)) !important;
          border: 1px solid rgba(247,217,158,0.5) !important;
          color: #fff7e6 !important;
          box-shadow: inset 3px 0 0 rgba(245,158,11,0.82), 0 4px 12px rgba(0,0,0,0.2);
        }
        .game-root .recent-events-list > div div:first-child {
          color: #f7d99e !important;
          font-weight: 800;
        }
        .game-root .quick-action-button {
          border: 1px solid rgba(205,154,86,0.6);
          border-radius: 5px;
        }
        .game-root .icon-action-button {
          min-width: 42px;
          min-height: 38px;
          padding: 6px 8px;
          display: inline-grid;
          grid-template-columns: auto 1fr;
          gap: 6px;
          align-items: center;
          border-radius: 5px;
          font-size: 12px;
          font-weight: 800;
        }
        .game-root .icon-action-mark {
          width: 20px;
          height: 20px;
          display: inline-grid;
          place-items: center;
          border: 1px solid rgba(247,217,158,0.42);
          border-radius: 4px;
          color: #f7d99e;
          background: rgba(8,5,3,0.38);
          font-size: 14px;
          line-height: 1;
        }
        .game-root .icon-action-label {
          white-space: nowrap;
        }
        .game-root .icon-action-only {
          width: 42px;
          height: 38px;
          padding: 5px;
          grid-template-columns: 1fr;
          justify-items: center;
        }
        .game-root .icon-action-only .icon-action-mark {
          width: 26px;
          height: 26px;
        }
        .game-root .icon-action-danger {
          color: #fecaca;
          border-color: rgba(248,113,113,0.64);
          background: linear-gradient(180deg, #571c16, #24100c);
        }
        .game-root .icon-action-danger .icon-action-mark {
          color: #fecaca;
          border-color: rgba(248,113,113,0.56);
        }
        .game-main {
          display: grid;
          grid-template-rows: minmax(112px, 0.64fr) auto minmax(190px, 1fr);
          gap: 5px;
          overflow: hidden !important;
          padding-right: 0 !important;
          min-height: 0;
        }
        .board-lanes { order: 1; }
        .response-strip { order: 2; }
        .power-section { order: 3; }
        .bottom-player-panel { order: 4; }
        .hand-content {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 0;
          align-items: stretch;
        }
        .hand-card-row {
          display: grid;
          grid-template-columns: repeat(8, minmax(0, 1fr));
          gap: 5px;
          overflow-x: hidden;
          overflow-y: hidden;
          padding-bottom: 5px;
        }
        .game-root .bottom-player-panel .card-box {
          width: 100% !important;
          min-width: 0 !important;
          height: 150px !important;
          min-height: 150px !important;
          padding-bottom: 46px !important;
          overflow: hidden;
        }
        .game-root .bottom-player-panel .card-box:not(.card-box-art) button[title] {
          height: 44px !important;
        }
        .game-root .bottom-player-panel .card-box-art {
          padding-bottom: 3px !important;
        }
        .game-root .bottom-player-panel .card-actions {
          margin-top: auto;
          display: grid !important;
          gap: 3px !important;
          min-height: 44px;
          position: absolute;
          left: 6px;
          right: 6px;
          bottom: 6px;
          z-index: 3;
        }
        .game-root .bottom-player-panel .card-actions > div:first-child,
        .game-root .bottom-player-panel .card-actions .helper-text {
          display: none !important;
        }
        .game-root .bottom-player-panel .card-actions button {
          min-height: 24px !important;
          padding: 4px 4px !important;
          line-height: 1.05 !important;
          font-weight: 800;
        }
        .game-root .power-section {
          max-height: none;
          overflow: hidden;
          margin-bottom: 0 !important;
        }
        .power-detail-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 7px;
          margin-top: 7px;
          align-items: stretch;
        }
        .power-story {
          min-width: 0;
          display: grid;
          grid-template-columns: auto minmax(0, 1fr);
          gap: 6px;
          align-items: baseline;
          padding: 4px 6px;
          border: 1px solid;
          border-radius: 5px;
          background: rgba(255,247,220,0.92);
          color: #29170d;
          font-size: 11px;
        }
        .power-story span {
          color: #513621;
        }
        .power-turn-stats {
          display: grid;
          grid-template-columns: repeat(5, minmax(46px, auto));
          gap: 4px;
        }
        .power-turn-stats > span {
          display: grid;
          align-content: center;
          justify-items: center;
          min-width: 48px;
          padding: 3px 4px;
          border: 1px solid rgba(205,154,86,0.32);
          border-radius: 4px;
          background: rgba(8,5,3,0.32);
          color: #fff4d6;
          font-size: 11px;
        }
        .power-turn-stats strong {
          color: ${TABLETOP_THEME.muted};
          font-size: 8px;
          text-transform: uppercase;
        }
        .game-root .response-strip {
          display: none !important;
        }
        .recent-events-section {
          flex: 1 1 220px;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .recent-events-list {
          flex: 1 1 auto;
          min-height: 0;
          max-height: min(46dvh, 560px);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding-right: 4px;
        }
        .quick-action-button {
          width: 100%;
          min-height: 36px;
          border: 0;
          border-radius: 10px;
          padding: 8px 10px;
          color: #fff;
          font-size: 14px;
          font-weight: 800;
          letter-spacing: 0;
          box-shadow: 0 3px 0 rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.22);
          cursor: pointer;
          transition: transform 120ms ease, filter 120ms ease, box-shadow 120ms ease;
        }
        .quick-action-button:not(:disabled):hover {
          transform: translateY(-1px);
          filter: brightness(1.08);
          box-shadow: 0 6px 14px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.28);
        }
        .quick-action-button:not(:disabled):active {
          transform: translateY(1px) scale(0.985);
          box-shadow: inset 0 2px 10px rgba(0,0,0,0.35);
        }
        .quick-action-button:disabled {
          cursor: not-allowed;
          filter: grayscale(0.65);
          opacity: 0.55;
          box-shadow: none;
        }
        .quick-action-primary {
          background: linear-gradient(180deg, ${myTheme.primary}, ${myTheme.border});
        }
        .quick-action-secondary {
          background: linear-gradient(180deg, #475569, #1f2937);
        }
        .quick-action-danger {
          background: linear-gradient(180deg, #dc2626, #7f1d1d);
        }
        .top-action-icons {
          display: flex;
          min-width: 0;
          align-items: center;
          justify-content: flex-end;
          gap: 4px;
          overflow: hidden;
        }
        .action-icon-dock {
          display: flex;
          min-width: 0;
          align-items: center;
          justify-content: flex-end;
          gap: 4px;
        }
        .game-root .icon-action-only {
          width: 34px;
          min-width: 34px;
          height: 34px;
          min-height: 34px;
          padding: 3px;
        }
        .game-root .icon-action-only .icon-action-mark {
          width: 24px;
          height: 24px;
          border: 0;
          background: transparent;
        }
        .story-kicker {
          display: block;
          color: ${myTheme.primary};
          font-size: 9px;
          font-weight: 900;
          text-transform: uppercase;
        }
        .match-story-dialogue {
          margin-top: 5px;
          color: #f7d99e;
          font-size: 9px;
        }
        .match-story-dialogue summary {
          cursor: pointer;
          font-weight: 800;
          text-transform: uppercase;
        }
        .combat-tableau {
          display: grid;
          gap: 5px;
          margin-top: 6px;
        }
        .combat-scene {
          position: relative;
          display: grid;
          grid-template-columns: 44px minmax(120px, 1fr) 34px minmax(92px, auto);
          gap: 7px;
          align-items: center;
          padding: 5px 7px;
          border: 1px solid rgba(241,199,121,0.48);
          border-radius: 5px;
          background: linear-gradient(90deg, rgba(42,24,13,0.92), rgba(7,16,26,0.94));
          color: #fff4d6;
        }
        .combat-direction-badge {
          position: absolute;
          top: -7px;
          left: 7px;
          z-index: 2;
          padding: 2px 7px;
          border-radius: 999px;
          background: #92400e;
          color: #fff7ed;
          font-size: 7px;
          font-weight: 900;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .combat-scene.is-incoming .combat-direction-badge {
          background: #b91c1c;
        }
        .combat-scene.is-incoming {
          border-color: rgba(248,113,113,0.82);
          background: linear-gradient(90deg, rgba(72,20,16,0.94), rgba(18,15,13,0.96));
          box-shadow: inset 3px 0 0 #ef4444;
        }
        .combat-card {
          width: 40px;
          height: 56px;
          padding: 0 !important;
          overflow: hidden;
          border: 0 !important;
          border-radius: 3px !important;
          background: #090704 !important;
          box-shadow: 0 5px 12px rgba(0,0,0,0.42) !important;
          cursor: zoom-in;
        }
        .combat-card img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: contain;
        }
        .combat-card-fallback {
          display: grid;
          height: 100%;
          place-content: center;
          color: #29170d;
          background: #f7dfb9;
          font-size: 16px;
        }
        .combat-story {
          display: grid;
          min-width: 0;
          gap: 1px;
        }
        .combat-kicker {
          color: #f1c779;
          font-size: 8px;
          font-weight: 900;
          text-transform: uppercase;
        }
        .combat-story > strong {
          overflow: hidden;
          color: #fff;
          font-size: 12px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .combat-story > span:not(.combat-kicker),
        .combat-story small {
          color: #c7d6dc;
          font-size: 9px;
        }
        .combat-arrow {
          display: grid;
          justify-items: center;
          color: #f1c779;
        }
        .combat-arrow span {
          font-size: 20px;
          line-height: 1;
        }
        .combat-arrow i {
          width: 100%;
          height: 1px;
          margin-top: 3px;
          background: currentColor;
        }
        .combat-impact {
          display: grid;
          justify-items: center;
          gap: 3px;
          color: #fecaca;
          text-align: center;
        }
        .combat-impact span,
        .combat-impact small,
        .combat-impact em {
          font-size: 8px;
          font-style: normal;
        }
        .combat-math {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .combat-math > b {
          display: grid;
          min-width: 30px;
          padding: 3px 5px;
          border-radius: 4px;
          background: rgba(255,255,255,0.08);
          color: #fff;
          font-size: 18px;
          line-height: 1;
        }
        .combat-math > b small {
          color: #c7d6dc;
          font-size: 6px;
          font-weight: 900;
          text-transform: uppercase;
        }
        .combat-math > b.has-damage {
          background: rgba(220,38,38,0.48);
          color: #fff;
        }
        .combat-math > b.is-stopped {
          background: rgba(22,101,52,0.5);
          color: #dcfce7;
        }
        .combat-math > i {
          color: #f1c779;
          font-style: normal;
          font-weight: 900;
        }
        .combat-block-cards {
          display: flex;
          max-width: 100%;
          gap: 3px;
          overflow-x: auto;
        }
        .combat-block-cards button {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          flex: 0 0 auto;
          gap: 1px 5px;
          min-width: 92px;
          padding: 3px 5px !important;
          text-align: left;
        }
        .combat-block-cards button > span:not(.combat-block-rank) {
          grid-column: 1 / -1;
          color: #fecaca;
          font-size: 7px;
          font-weight: 900;
          text-transform: uppercase;
        }
        .combat-block-cards button strong,
        .combat-block-cards button em {
          color: #fff;
          font-size: 9px;
          font-style: normal;
        }
        .combat-block-rank {
          grid-row: 1 / 3;
          align-self: center;
          padding: 3px 5px;
          border-radius: 4px;
          background: #f7dfb9;
          color: #29170d !important;
          font-size: 12px !important;
          font-weight: 900;
        }
        .active-combat-selection {
          display: grid;
          grid-template-columns: 46px minmax(0, 1fr);
          align-items: center;
          gap: 8px;
          width: 100%;
          padding: 7px !important;
          border: 2px solid #f1c779 !important;
          border-radius: 7px !important;
          background: linear-gradient(135deg, rgba(90,46,13,0.96), rgba(18,15,13,0.98)) !important;
          color: #fff4d6 !important;
          text-align: left;
        }
        .active-combat-selection.is-blocker {
          border-color: #7dd3fc !important;
          background: linear-gradient(135deg, rgba(12,74,110,0.95), rgba(18,15,13,0.98)) !important;
        }
        .active-combat-rank {
          display: grid;
          min-height: 54px;
          place-content: center;
          border-radius: 5px;
          background: #f7dfb9;
          color: #29170d;
          font-size: 18px;
          font-weight: 900;
        }
        .active-combat-selection > span:last-child {
          display: grid;
          gap: 1px;
          min-width: 0;
        }
        .active-combat-selection small,
        .active-combat-selection em {
          font-size: 8px;
          font-style: normal;
          font-weight: 900;
          text-transform: uppercase;
        }
        .active-combat-selection strong {
          overflow: hidden;
          color: #fff;
          font-size: 12px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .table-side-panel {
          grid-template-rows: minmax(150px, 0.42fr) auto minmax(0, 1fr);
        }
        .card-preview-panel {
          align-content: start;
          padding: 6px;
        }
        .card-preview-panel h3 {
          font-size: 12px;
        }
        .card-preview-panel .card-box {
          width: min(108px, 100%) !important;
          min-width: 0 !important;
          min-height: 0 !important;
          height: 142px !important;
          padding: 0 !important;
          border: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
        }
        .card-preview-panel .card-face-art-button {
          inset: 0 !important;
          width: 100% !important;
          height: 100% !important;
        }
        .hand-card-item {
          display: grid;
          width: 100%;
          max-width: 88px;
          min-width: 0;
          grid-template-rows: minmax(0, 1fr) auto;
          align-items: end;
          justify-self: center;
          gap: 4px;
        }
        .game-root .bottom-player-panel .hand-card-item > .card-box {
          width: 100% !important;
          min-width: 0 !important;
          height: 142px !important;
          min-height: 142px !important;
          padding-bottom: 3px !important;
        }
        .game-root .bottom-player-panel .hand-card-item > .card-box-art {
          padding: 0 !important;
          border: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
        }
        .game-root .bottom-player-panel .hand-card-item > .card-box-art .card-face-art-button {
          inset: 0;
          width: 100%;
          height: 100%;
          background: transparent;
          border-radius: 4px;
        }
        .game-root .bottom-player-panel .hand-card-item.has-actions > .card-box {
          height: 118px !important;
          min-height: 118px !important;
        }
        .hand-card-item.is-selected > .card-box-art {
          filter: drop-shadow(0 0 5px ${myTheme.primary});
        }
        .hand-card-actions {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 3px;
        }
        .hand-card-actions button {
          min-width: 0;
          min-height: 24px;
          padding: 3px 2px !important;
          overflow: hidden;
          border-radius: 3px !important;
          font-size: 9px !important;
          font-weight: 900;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .hand-card-actions button.is-active {
          color: #fff4d6 !important;
          border-color: ${myTheme.primary} !important;
          background: ${myTheme.primary} !important;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.3) !important;
        }
        @media (max-width: 1500px) and (min-width: 761px) {
          .table-side-panel {
            grid-template-rows: minmax(138px, 0.34fr) auto minmax(0, 1fr) !important;
          }
        }
        @media (min-width: 1501px) and (min-height: 800px) {
          .game-main {
            grid-template-rows: minmax(116px, 0.58fr) auto minmax(252px, 1fr);
          }
          .bottom-player-panel {
            max-height: none;
          }
          .hand-card-row {
            display: flex;
            justify-content: center;
            align-items: end;
            gap: 12px;
          }
          .hand-card-item {
            flex: 0 0 116px;
            width: 116px;
            max-width: 116px;
          }
          .game-root .bottom-player-panel .hand-card-item > .card-box {
            width: 116px !important;
            height: 184px !important;
            min-height: 184px !important;
          }
          .game-root .bottom-player-panel .hand-card-item.has-actions > .card-box {
            height: 168px !important;
            min-height: 168px !important;
          }
          .table-side-panel {
            grid-template-rows: minmax(270px, 0.5fr) auto minmax(0, 1fr);
          }
          .card-preview-panel {
            padding: 10px;
            gap: 10px;
          }
          .card-preview-panel h3 {
            font-size: 14px;
          }
          .card-preview-panel .card-box {
            width: 136px !important;
            height: 212px !important;
          }
        }
        @media (max-height: 760px) and (min-width: 761px) {
          .game-main {
            grid-template-rows: minmax(96px, 0.5fr) auto minmax(186px, 1fr);
          }
          .game-root .lane-card {
            min-height: 72px !important;
          }
          .game-root .board-lanes {
            padding: 4px 7px !important;
          }
          .game-root .board-lanes h3 {
            margin-bottom: 2px !important;
          }
          .bottom-player-panel {
            gap: 4px;
            padding: 4px;
          }
          .game-root .hand-card-row {
            padding-bottom: 1px;
          }
          .match-command-actions .near-hand-actions {
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            align-content: start !important;
            gap: 4px !important;
          }
          .match-command-actions .near-hand-actions > div:first-child {
            display: none;
          }
          .match-command-actions .quick-action-button {
            min-height: 30px;
            padding: 5px 6px;
            font-size: 11px;
          }
          .game-root .power-section {
            min-height: 78px;
            padding: 4px !important;
          }
          .power-section .compact-power-select {
            grid-template-columns: 34px minmax(0, 1fr);
            gap: 4px;
            padding: 2px 4px;
          }
          .power-section .compact-power-portrait {
            width: 34px;
            height: 34px;
            border-radius: 5px;
          }
          .power-section .compact-power-actions {
            padding: 0 3px 3px;
          }
          .power-section .compact-power-actions button {
            min-height: 18px;
            padding: 2px 3px;
            font-size: 8px;
          }
          .power-section .power-detail-row {
            display: none;
          }
        }
        @media (max-width: 760px) {
          .game-root {
            height: 100dvh !important;
            min-height: 100dvh !important;
            overflow: hidden !important;
            padding: 4px !important;
            display: flex !important;
            flex-direction: column !important;
            grid-template-rows: 82px auto minmax(0, 1fr) !important;
            gap: 4px !important;
          }
          .match-top-frame {
            grid-template-columns: minmax(0, 1fr) auto !important;
            min-height: 0 !important;
            max-height: 82px !important;
            height: 82px !important;
            gap: 4px !important;
            margin-bottom: 0 !important;
            overflow: hidden !important;
          }
          .mobile-life-hud {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            flex: 0 0 auto;
            align-items: center;
            gap: 3px;
            padding: 4px 6px;
            border: 1px solid rgba(205,154,86,0.52);
            border-radius: 6px;
            background: linear-gradient(180deg, rgba(16,10,7,0.96), rgba(8,5,3,0.94));
            color: #fff4d6;
            box-shadow: 0 4px 14px rgba(0,0,0,0.28);
            font-size: 10px;
            line-height: 1.05;
            min-height: 0;
          }
          .mobile-life-hud span {
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            text-align: center;
          }
          .mobile-life-hud strong {
            color: #f7d99e;
          }
          .incoming-attack-banner {
            padding: 5px 7px !important;
            font-size: 11px !important;
            line-height: 1.12 !important;
            margin-bottom: 3px !important;
          }
          .incoming-attack-banner button {
            padding: 3px 5px !important;
            font-size: 10px !important;
          }
          .incoming-attack-pill {
            margin-bottom: 3px !important;
            padding: 3px 7px !important;
            font-size: 10px !important;
          }
          .gauntlet-logo-panel {
            display: none !important;
          }
          .top-opponent-panel {
            grid-template-columns: minmax(0, 1fr) auto !important;
            gap: 4px !important;
            padding: 4px !important;
            height: 82px !important;
            min-height: 0 !important;
            overflow: hidden !important;
          }
          .top-story-brief {
            display: none !important;
          }
          .top-action-panel {
            padding: 4px !important;
            align-content: start !important;
            height: 82px !important;
            min-height: 0 !important;
            overflow: hidden !important;
          }
          .top-action-icons {
            grid-template-columns: 36px 36px !important;
            gap: 4px !important;
          }
          .action-icon-dock {
            display: none !important;
          }
          .top-state-pills {
            width: auto !important;
            max-width: 112px !important;
            gap: 3px !important;
          }
          .deck-slot {
            min-width: 48px !important;
            padding: 3px 4px !important;
            font-size: 9px !important;
            gap: 2px !important;
          }
          .deck-slot-card {
            width: 22px !important;
            height: 30px !important;
            font-size: 10px !important;
          }
          .deck-slot-card.status-card {
            width: 34px !important;
            font-size: 8px !important;
          }
          .deck-slot-count {
            font-size: 8px !important;
            max-width: 48px !important;
          }
          .deck-slot.compact {
            display: none !important;
          }
          .player-frame {
            padding: 5px 6px !important;
            gap: 2px !important;
          }
          .player-frame strong {
            font-size: 12px !important;
          }
          .player-frame-stats {
            font-size: 10px !important;
            gap: 3px 6px !important;
          }
          .player-frame-stats > .player-ccg-summary {
            flex-basis: 100% !important;
          }
          .match-table-frame {
            grid-template-columns: 1fr !important;
            flex: 1 1 auto !important;
            min-height: 0 !important;
            gap: 4px !important;
            overflow: hidden !important;
          }
          .table-side-panel {
            display: none !important;
          }
          .table-main-panel {
            grid-template-rows: auto minmax(0, 1fr) !important;
            gap: 4px !important;
            overflow: hidden !important;
          }
          .match-command-row {
            grid-template-columns: minmax(0, 1.12fr) minmax(142px, 0.88fr) !important;
            gap: 3px !important;
          }
          .current-play-panel {
            width: 100% !important;
            max-height: none !important;
            padding: 5px 6px !important;
            font-size: 10px !important;
            line-height: 1.18 !important;
          }
          .decision-kicker {
            font-size: 8px !important;
          }
          .current-play-panel > div {
            font-size: 9px !important;
            margin-top: 2px !important;
            line-height: 1.18 !important;
          }
          .current-play-panel [style*="grid-template-columns"] {
            grid-template-columns: 1fr !important;
          }
          .mobile-turn-coach {
            display: grid !important;
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 3px 6px;
            margin-top: 4px;
            padding: 5px 6px;
            border: 1px solid rgba(241,199,121,0.52);
            border-radius: 6px;
            background: rgba(255,239,207,0.09);
          }
          .mobile-turn-coach > div {
            display: grid;
            min-width: 0;
          }
          .mobile-turn-coach > div span {
            color: #f1c779;
            font-size: 7px !important;
            font-weight: 900;
            text-transform: uppercase;
          }
          .mobile-turn-coach > div strong {
            overflow: hidden;
            color: #fff;
            font-size: 10px;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .mobile-turn-coach p {
            grid-column: 1 / -1;
            margin: 0;
            color: #dbeafe;
            font-size: 9px;
            line-height: 1.25;
          }
          .mobile-turn-coach button {
            grid-column: 2;
            grid-row: 1;
            min-height: 28px;
            padding: 3px 7px !important;
            font-size: 9px;
          }
          .combat-tableau {
            margin-top: 3px;
          }
          .combat-scene {
            grid-template-columns: 72px minmax(0, 1fr) !important;
            gap: 8px;
            min-height: 112px;
            padding: 10px 8px 7px;
          }
          .combat-card {
            width: 68px;
            height: 96px;
          }
          .combat-arrow {
            display: none;
          }
          .combat-story > strong {
            font-size: 14px;
            white-space: normal;
          }
          .combat-story small {
            display: none;
          }
          .combat-card-summary {
            display: block !important;
            color: #fff4d6 !important;
            font-size: 12px !important;
            font-weight: 800;
            white-space: normal;
          }
          .combat-impact {
            grid-column: 1 / -1;
            grid-template-columns: auto minmax(0, 1fr);
            justify-items: stretch;
            align-items: center;
            padding-top: 6px;
            border-top: 1px solid rgba(254,202,202,0.24);
            text-align: left;
          }
          .combat-impact > span {
            display: none;
          }
          .combat-math {
            justify-content: center;
            gap: 3px;
          }
          .combat-math > b {
            min-width: 48px;
            padding: 6px 7px;
            font-size: 22px;
            text-align: center;
          }
          .combat-math > b small {
            display: block !important;
            font-size: 6px !important;
          }
          .combat-result-copy {
            display: block !important;
            color: #fff !important;
            font-size: 11px !important;
            font-weight: 900;
            text-align: center;
          }
          .combat-block-cards {
            grid-column: 1 / -1;
          }
          .combat-block-cards button {
            min-height: 46px;
            min-width: 148px;
          }
          .active-combat-selection {
            grid-template-columns: 58px minmax(0, 1fr);
            min-height: 76px;
          }
          .active-combat-rank {
            min-height: 62px;
            font-size: 22px;
          }
          .active-combat-selection strong {
            font-size: 13px;
            white-space: normal;
          }
          .active-combat-selection small,
          .active-combat-selection em {
            font-size: 9px;
          }
          .game-main {
            display: grid !important;
            grid-template-rows: minmax(108px, 0.66fr) auto minmax(262px, 1.38fr) !important;
            gap: 4px !important;
            overflow: hidden !important;
            padding-right: 0 !important;
            min-height: 0 !important;
          }
          .board-lanes {
            order: 1 !important;
            min-height: 0 !important;
            padding: 4px !important;
            overflow-x: auto !important;
            overflow-y: auto !important;
            touch-action: pan-x pan-y !important;
          }
          .power-section {
            order: 2 !important;
            max-height: none !important;
            min-height: 0 !important;
            padding: 3px 4px !important;
            overflow: hidden !important;
            margin-bottom: 0 !important;
          }
          .power-section h3,
          .power-section button {
            font-size: 10px !important;
          }
          .power-section .section-card-shell {
            padding: 4px !important;
          }
          .power-section [style*="grid-template-columns"] {
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 4px !important;
          }
          .power-section img,
          .power-section span[style*="width: 46"] {
            width: 24px !important;
            height: 24px !important;
          }
          .bottom-player-panel {
            order: 3 !important;
            grid-template-columns: 1fr !important;
            grid-template-rows: auto minmax(0, 1fr) !important;
            gap: 4px !important;
            max-height: none !important;
            min-height: 0 !important;
            padding: 4px !important;
            overflow: hidden !important;
          }
          .bottom-left-actions {
            grid-template-rows: auto !important;
            gap: 4px !important;
          }
          .bottom-left-actions .player-frame-row {
            display: none !important;
          }
          .near-hand-actions {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            align-items: stretch !important;
            max-height: none !important;
            min-width: 0 !important;
            padding: 4px !important;
            gap: 3px !important;
            overflow: hidden !important;
          }
          .match-command-actions .near-hand-actions {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            align-content: start !important;
          }
          .match-command-actions .near-hand-actions > div:not(:first-child) {
            grid-column: 1 / -1 !important;
          }
          .near-hand-actions > div:first-child {
            display: none !important;
          }
          .near-hand-actions > div:not(:first-child) {
            grid-column: span 3;
            font-size: 9px !important;
            padding: 2px 4px !important;
            line-height: 1.1 !important;
          }
          .mobile-action-detail {
            display: grid !important;
            grid-column: span 3;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 3px 5px;
            max-height: none;
            overflow: hidden;
            border: 1px solid rgba(247,217,158,0.28);
            border-radius: 6px;
            background: rgba(255,239,207,0.08);
            color: #fff4d6;
          }
          .mobile-action-detail label,
          .mobile-action-detail span,
          .mobile-action-detail strong {
            display: grid;
            gap: 2px;
            min-width: 0;
            font-size: 9px !important;
            line-height: 1.05 !important;
          }
          .mobile-action-detail select {
            min-width: 0;
            width: 100%;
            height: 22px;
            font-size: 9px !important;
            padding: 1px 2px;
          }
          .quick-action-button {
            min-height: 24px !important;
            padding: 3px 5px !important;
            font-size: 10px !important;
            border-radius: 6px !important;
            line-height: 1.05 !important;
          }
          .hand-section {
            position: static !important;
            box-shadow: none !important;
            min-height: 0 !important;
            overflow: hidden !important;
          }
          .hand-section h3 {
            font-size: 12px !important;
            margin: 0 0 2px 0 !important;
          }
          .hand-content {
            grid-template-columns: 1fr !important;
            min-height: 0 !important;
          }
          .hand-card-row {
            display: flex !important;
            align-items: stretch !important;
            gap: 3px !important;
            overflow-x: auto !important;
            overflow-y: hidden !important;
            padding: 1px 2px 6px !important;
            touch-action: pan-x !important;
            min-height: 160px !important;
            max-height: 170px !important;
            scroll-snap-type: x proximity;
            scrollbar-width: thin;
          }
          .hand-card-item {
            flex: 0 0 88px;
            width: 88px;
            max-width: 88px;
          }
          .game-root .bottom-player-panel .hand-card-item > .card-box {
            width: 88px !important;
            height: 142px !important;
            min-height: 142px !important;
          }
          .hand-card-actions {
            gap: 2px;
          }
          .hand-card-actions button {
            min-height: 19px !important;
            padding: 2px 1px !important;
            font-size: 8px !important;
          }
          .card-box {
            flex: 0 0 96px !important;
            width: 96px !important;
            min-width: 96px !important;
            min-height: 0 !important;
            height: 158px !important;
            padding: 2px !important;
            font-size: 8px !important;
            border-radius: 5px !important;
            gap: 1px !important;
            scroll-snap-align: start;
          }
          .card-box > div:first-child div:first-child {
            font-size: 12px !important;
          }
          .card-box > div:first-child div:nth-child(2) {
            font-size: 10px !important;
          }
          .card-box:not(.card-box-art) > button[title] {
            height: 22px !important;
            margin: 1px 0 !important;
          }
          .power-detail-row {
            grid-template-columns: minmax(0, 1fr) !important;
            gap: 3px !important;
            margin-top: 3px !important;
          }
          .power-story {
            grid-template-columns: 1fr !important;
            gap: 1px !important;
            padding: 3px 4px !important;
            font-size: 8px !important;
          }
          .power-turn-stats {
            grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
            gap: 2px !important;
          }
          .power-turn-stats > span {
            min-width: 0 !important;
            padding: 2px !important;
            font-size: 8px !important;
          }
          .power-turn-stats strong {
            font-size: 7px !important;
          }
          .card-box > button[title] + div {
            margin-bottom: 0 !important;
          }
          .card-box > button[title] + div div {
            font-size: 8px !important;
            line-height: 1.05 !important;
          }
          .card-box button:not([title]) {
            font-size: 8px !important;
            padding: 1px 2px !important;
            min-height: 16px !important;
            line-height: 1 !important;
          }
          .card-action-rail {
            top: 34px !important;
            left: 3px !important;
            right: 3px !important;
            grid-template-columns: 1fr !important;
            gap: 2px !important;
            padding: 2px !important;
          }
          .card-action-rail button {
            min-height: 18px !important;
            font-size: 9px !important;
            padding: 2px 3px !important;
          }
          .card-box [style*="bottom: 50"] {
            display: none !important;
          }
          .card-box [style*="display: grid"][style*="gap: 4"] {
            gap: 1px !important;
          }
          .lane-grid {
            grid-template-columns: repeat(3, minmax(138px, 1fr)) !important;
            gap: 5px !important;
            overflow: visible !important;
            min-height: 0 !important;
            padding-bottom: 4px;
          }
          .lane-card {
            min-height: 0 !important;
            height: 100% !important;
            min-width: 138px !important;
            padding: 5px !important;
            font-size: 10px !important;
          }
          .lane-card > p {
            font-size: 10px !important;
            margin-bottom: 2px !important;
          }
          .lane-card-line {
            display: grid !important;
            grid-template-columns: 1fr !important;
            align-items: stretch !important;
            gap: 2px !important;
            padding: 3px !important;
          }
          .lane-card-line > span {
            font-size: 8px !important;
            line-height: 1.1 !important;
          }
          .lane-card-line > strong {
            padding: 4px;
            color: #fff4d6 !important;
            font-size: 11px !important;
            line-height: 1.1 !important;
            text-align: center;
          }
          .lane-card-inspect {
            min-height: 38px !important;
            justify-items: center !important;
            text-align: center !important;
          }
          .lane-card-inspect strong {
            font-size: 12px !important;
          }
          .lane-card-inspect small {
            display: block !important;
            font-size: 7px !important;
          }
          .lane-combat-ledger {
            padding: 4px !important;
          }
          .lane-combat-card {
            min-height: 40px;
          }
          .lane-combat-card strong {
            font-size: 11px;
          }
          .lane-combat-total {
            flex-wrap: wrap;
            font-size: 9px;
          }
          .recent-events-section {
            display: none !important;
          }
          .recent-events-list {
            max-height: 120px !important;
          }
          .music-control { display: none !important; }
          .card-preview-panel { display: none !important; }
        }
      `}</style>
      <div className="match-top-frame">
        <div className="gauntlet-logo-panel">
          <h2>{brandText("SuitFire", "Gauntlet Online")}</h2>
          <div className={`focus-priority-chip${isMyPriority ? " is-active" : ""}`}>Turn {game.turn} / {isMyPriority ? "Your priority" : `${getGamePlayerName(game, game.priority)} acting`}</div>
        </div>
        <div className={`top-opponent-panel${game.campaign ? " has-story" : ""}`}>
          <PlayerFrameRow game={game} player={player} placement="opponents" />
          {game.campaign && (
            <aside className="top-story-brief" aria-label="Campaign story">
              <span className="story-kicker">Current Chapter</span>
              <strong>{game.campaign.title}</strong>
              <button type="button" onClick={() => setMatchDrawer("chapter")}>Read Chapter</button>
            </aside>
          )}
          <div className="top-state-pills">
            <div className="deck-slot deck-slot-live" title={`Cards in deck: ${deckCountSummary}`}><span>Decks</span><span className="deck-slot-card">D</span><span className="deck-slot-count">{deckCountSummary}</span></div>
            <button type="button" className="deck-slot deck-slot-live" onClick={() => setShowDiscardViewer(true)} title="View discard piles"><span>Discard</span><span className="deck-slot-card empty">View</span><span className="deck-slot-count">{discardCountSummary}</span></button>
          </div>
        </div>
        <div className="top-action-panel">
          <div className="top-action-icons">
            <ActionIconButton icon={"\u2630"} label="Match Menu" onClick={() => setMatchDrawer("menu")} iconOnly />
            <ActionIconButton icon="?" label="What do I do?" onClick={() => setMatchDrawer("guide")} iconOnly />
          </div>
        </div>
      </div>
      <HotkeyWindow visible={showHotkeys} onClose={() => setShowHotkeys(false)} />
      {game.campaign && (
        <Suspense fallback={null}><CampaignDialogueBlock
          factionId={game.campaign.factionId}
          lines={game.campaign.startDialogue || game.campaign.dialogue}
          audio={game.campaign.startDialogueAudio || game.campaign.dialogueAudio}
          track={game.campaign.startDialogueTrack || game.campaign.dialogueTrack}
          audioEnabled={!accountSoundMuted}
          autoPlayKey={game.campaign.chapterId ? `${game.matchId || "campaign"}-${game.campaign.chapterId}-opening` : ""}
          audioOnly
        /></Suspense>
      )}

      {copyNotice && <div className="app-layout-172">{copyNotice}</div>}
      {error && <div className="app-layout-173"><strong>Error:</strong> {error}</div>}
      {defeatPending && <div className="defeat-pending-banner" role="alert"><strong>Defeat pending</strong><span>{defeatPendingMessage.replace(/^Defeat pending —\s*/, "")}</span></div>}
      {!isSpectator && me && (
        <div className="mobile-life-hud" aria-label="Player life summary">
          <span><strong>You</strong> {me.life} life</span>
          <span>{me.hand?.length || 0} hand</span>
          <span><strong>{opponent ? getGamePlayerName(game, opponent === game.players[1] ? 1 : 2) : "Opp"}</strong> {opponent?.life ?? "-"} life</span>
        </div>
      )}
      {factionVoice && (
        <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, border: `2px solid ${myTheme.border}`, background: myTheme.light }}>
          <div style={{ color: myTheme.primary, fontSize: 10, fontWeight: 900, letterSpacing: ".1em", textTransform: "uppercase" }}>{factionVoice.speaker || me?.faction?.commander?.name || "Commander"}</div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 16, fontStyle: "italic", color: myTheme.primary }}>"{factionVoice.quote}"</div>
          <div className="app-layout-174">{factionVoice.detail}</div>
        </div>
      )}

      {(game.winner != null || game.phase === "gameOver") && (
        <div style={{ marginBottom: 16, padding: 16, borderRadius: 12, border: "2px solid #111", background: game.winner == null ? "#f3f4f6" : "#dcfce7", fontSize: 20, fontWeight: "bold" }}>
          {game.winner == null ? "Game Over — Draw" : `Game Over — Player ${game.winner} wins!`}
          {game.winner === player && game.campaign?.afterBattle && (
            <div className="app-layout-175">
              <strong>After Battle:</strong> {game.campaign.afterBattle}
            </div>
          )}
        </div>
      )}

      <div className="match-table-frame">
        <div className="table-main-panel">
          <div className="match-command-row">
            <div
              className={`current-play-panel${isMyPriority ? " is-my-decision" : ""}${hasIncomingAttack ? " is-incoming" : ""}`}
              role={hasIncomingAttack ? "alert" : "status"}
            >
            <span className="decision-kicker">
              {hasIncomingAttack
                ? "Incoming attack"
                : isSpectator
                  ? "Match status"
                  : isMyPriority
                    ? "Your decision"
                    : `${getGamePlayerName(game, game.priority)} has priority`}
            </span>
            <strong>{hasIncomingAttack ? "Defend Yourself" : game.phase === "priority" ? (isMyPriority ? "Choose Your Action" : "Opponent Acting") : phaseDisplayName()}</strong>
            <div style={{ fontSize: 12, marginTop: 3, color: TABLETOP_THEME.muted }}>
              {phaseHelpText()}
            </div>
            <div className="mobile-turn-coach" role="status" aria-live="polite">
              <div><span>What now</span><strong>{matchCoach.title}</strong></div>
              <p>{matchCoach.instruction}</p>
              <button type="button" onClick={() => setMatchDrawer("guide")}>Why?</button>
            </div>
              <CombatStrip game={game} perspectivePlayer={player} onInspect={setInspectedCard} />
            </div>
            {!isSpectator && <div className="match-command-actions">{nearHandActionPad}</div>}
          </div>
          <button type="button" className="focus-event-ticker" onClick={() => setMatchDrawer("events")}>
            <span>Latest</span>
            <strong>{normalizedEvents[0] ? normalizeCardDisplayText(normalizedEvents[0].text) : "The match is ready."}</strong>
            <em>Open Log</em>
          </button>
        <div className="game-main app-layout-176" >
          <div className="app-layout-177">
            <p><strong>Player 1:</strong> {game.players[1].faction.name} — {game.players[1].life} life — {game.players[1].connected ? "Connected" : "Disconnected"}</p>
            <p><strong>Player 2:</strong> {game.players[2].faction.name} — {game.players[2].life} life — {game.players[2].connected ? "Connected" : "Disconnected"}</p>
          </div>

          {!isSpectator && (
            <>
              {!isBasicGame && <SectionCard className="power-section" borderColor={myTheme.border} background={myTheme.light} style={{ padding: 8, marginBottom: 6 }}>
                <div className="focus-faction-header">
                  <strong>{me.faction.name}</strong>
                  <button type="button" onClick={() => setMatchDrawer("faction")}>Faction Details</button>
                </div>
                <div className="focus-power-strip app-layout-178" >
                  {powerCards.map((power) => (
                    <CompactPowerCard
                      key={power.id}
                      title={power.title}
                      feature={power.feature}
                      factionId={me.faction?.id}
                      theme={myTheme}
                      expanded={selectedPower?.id === power.id}
                      onToggle={() => { handlePowerClick(power); setMatchDrawer("faction"); }}
                      actions={power.actions}
                    />
                  ))}
                </div>
              </SectionCard>}
              {isBasicGame && <SectionCard className="power-section" borderColor={myTheme.border} background="rgba(255,255,255,0.96)" style={{ padding: 8, marginBottom: 6 }}>
                <strong>Basic Mode:</strong>{brandText(" Core SuitFire rules only. No faction powers or faction bonuses.\n              ", " Core Gauntlet rules only. No faction powers or faction bonuses.\n              ")}</SectionCard>}

              <div className="bottom-player-panel">
                <div className="bottom-left-actions">
                  <PlayerFrameRow game={game} player={player} placement="self" />
                </div>
                <SectionCard title={`Your Hand (${me.hand.length})`} borderColor={myTheme.border} background="rgba(255,255,255,0.96)" style={{ padding: 0, marginBottom: 0 }} className="hand-section">
                <div className="hand-content">
                  <div className="hand-card-row">
                    {me.hand.map((card, i) => {
                      const isSelectedPayment = payments.includes(i);
                      const isSelectedAttack = selectedAttackCardIndex === i;
                      const isSelectedBlock = selectedBlockCardIndexes.includes(i);
                      const isSelectedPlacement = selectedPlacementCardIndex === i;
                      let bg = "white";
                      if (isSelectedAttack) bg = "#dbeafe";
                      else if (isSelectedBlock) bg = "#dcfce7";
                      else if (isSelectedPlacement) bg = "#f3e8ff";
                      else if (isSelectedPayment) bg = "#fee2e2";
                      const selected = isSelectedAttack || isSelectedBlock || isSelectedPlacement || isSelectedPayment;
                      const directInteractionActive = !!(placementMode || attackMode || blockMode || canDeclareAttack);
                      const unavailableForRole = (attackMode?.from === "hand" && handSelectionRole === "payment" && isSelectedAttack)
                        || (blockMode?.type === "handAttack" && handSelectionRole === "payment" && isSelectedBlock)
                        || (blockMode?.type === "handAttack" && handSelectionRole === "blocker" && isSelectedPayment);
                      const interactionState = isSelectedAttack
                        ? " selected-attacker"
                        : isSelectedBlock
                          ? " selected-blocker"
                          : isSelectedPayment
                            ? " selected-payment"
                            : isSelectedPlacement
                              ? " selected-placement"
                              : unavailableForRole
                                ? " is-unavailable"
                                : directInteractionActive
                                  ? " is-available"
                                  : "";
                      return (
                        <div key={card.id || i} className={`hand-card-item${selected ? " is-selected" : ""}${interactionState}`}>
                          <CardBox
                            card={card}
                            artFactionId={!isBasicGame ? me.faction.id : null}
                            bg={bg}
                            selected={selected}
                            accent={myTheme.primary}
                            onInspect={setInspectedCard}
                            onPreview={setPreviewedCard}
                            onActivate={directInteractionActive ? () => activateStandardHandCard(i) : undefined}
                            interactionLabel={handCardInteractionLabel(i)}
                            interactionPressed={selected}
                            interactionDisabled={unavailableForRole}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </SectionCard>
              </div>
            </>
          )}

          <SectionCard className="board-lanes" title="Lanes" borderColor="#111" background="rgba(255,255,255,0.92)" style={{ padding: 8, marginBottom: 6 }}>
            <div className="lane-grid app-layout-179" >
            {game.lanes.map((lane, i) => {
              const attacker = lane.attack?.player ?? null;
              const defender = attacker ? (attacker === 1 ? 2 : 1) : null;
              const iAmDefender = !isSpectator && defender === player;
              const myLaneDone = !isSpectator ? game.endPlaced?.[player]?.[i] : false;
              return (
                <div key={i} className={`lane-card${lane.attack ? " has-combat" : ""}${game.phase === "end" && i === currentEndLane ? " is-active-lane" : ""}${game.phase === "end" && i !== currentEndLane ? " is-dimmed-lane" : ""}${canDeclareAttack && lane.facedown[player] && !lane.attack ? " is-legal-lane" : ""}`} style={{ border: `2px solid ${lane.attack ? oppTheme.border : "#111"}`, borderRadius: 8, padding: 7, minHeight: lane.attack || lane.block.length > 0 ? 170 : 132, background: lane.attack ? "#fff7f7" : "#fafafa", display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 2px 8px rgba(0,0,0,0.12)", fontSize: 12 }}>
                  <p className="app-layout-180"><strong>Lane {i + 1}</strong></p>
                  {!isSpectator ? (
                    <div className="app-layout-181">
                      <LaneCardLabel label="Your lane card" card={lane.facedown[player]} onInspect={setInspectedCard} />
                      <LaneCardLabel label="Opponent lane card" card={lane.facedown[player === 1 ? 2 : 1]} hidden={!!lane.facedown[player === 1 ? 2 : 1]} />
                    </div>
                  ) : (
                    <div className="app-layout-181">
                      <LaneCardLabel label="Player 1 lane card" card={lane.facedown[1]} hidden={!!lane.facedown[1]} />
                      <LaneCardLabel label="Player 2 lane card" card={lane.facedown[2]} hidden={!!lane.facedown[2]} />
                    </div>
                  )}
                  {(lane.attack || lane.block.length > 0) && (
                    <div className="lane-combat-ledger app-layout-182">
                      {lane.attack && (
                        <button type="button" className="lane-combat-card" onClick={() => setInspectedCard(lane.attack.card)} title={`Inspect attacker ${getCardShortLabel(lane.attack.card)}`}>
                          <span>Attacker / P{lane.attack.player}</span>
                          <strong>{getCardShortLabel(lane.attack.card)}</strong>
                          <em>{lane.attack.effectiveValue || 0} power</em>
                        </button>
                      )}
                      {lane.attack?.notes?.length > 0 && <div><strong>Bonuses:</strong> {lane.attack.notes.join(", ")}</div>}
                      {lane.block.length > 0 && <div className="lane-block-list"><strong>Blocked by:</strong> {lane.block.map((entry, idx) => <button type="button" onClick={() => setInspectedCard(entry.card)} title={`Inspect blocker ${getCardShortLabel(entry.card)}`} key={idx} className="app-layout-183">P{entry.player} {getCardShortLabel(entry.card)} ({entry.effectiveValue || 0})</button>)}</div>}
                      {lane.attack && (
                        <div className="lane-combat-total" aria-label="Projected combat result">
                          <span>{lane.attack.effectiveValue || 0} attack</span>
                          <b>−</b>
                          <span>{lane.block.reduce((sum, entry) => sum + (entry.effectiveValue || 0), 0)} block</span>
                          <b>=</b>
                          <strong>{Math.max(0, (lane.attack.effectiveValue || 0) - lane.block.reduce((sum, entry) => sum + (entry.effectiveValue || 0), 0))} damage</strong>
                        </div>
                      )}
                    </div>
                  )}
                  {!isSpectator && canDeclareAttack && !lane.attack && lane.facedown[player] && <div className="app-layout-184"><button onClick={() => startAttackFromLane(i)}>Attack from Lane</button></div>}
                  {defenderMayBlock && lane.attack && iAmDefender && lane.block.length === 0 && <div className="app-layout-184"><button onClick={() => startBlockLaneAttack(i)}>Block This Lane Attack</button></div>}
                  {!isSpectator && game.phase === "end" && i === currentEndLane && isMyEndPlacementTurn && !myLaneDone && !lane.facedown[player] && <div className="app-layout-184"><button onClick={() => startPlacement(i)} className="app-layout-183">Place Facedown Here</button><button onClick={() => skipPlacement(i)}>Skip This Lane</button></div>}
                  {!isSpectator && game.phase === "end" && i === currentEndLane && isMyEndPlacementTurn && !myLaneDone && lane.facedown[player] && <div className="app-layout-184"><button onClick={() => skipPlacement(i)}>Lane Already Filled - Mark Done</button></div>}
                </div>
              );
            })}
            </div>
          </SectionCard>

        </div>
        </div>

        <nav className="focus-utility-dock" aria-label="Match information">
          <button type="button" onClick={() => sidePreviewCard && setInspectedCard(sidePreviewCard)} disabled={!sidePreviewCard} title="Inspect previewed card">Card</button>
          <button type="button" onClick={() => setMatchDrawer("events")}>Log</button>
          {!isBasicGame && !isSpectator && <button type="button" onClick={() => setMatchDrawer("faction")}>Powers</button>}
          <button type="button" onClick={() => setMatchDrawer("details")}>Details</button>
        </nav>
        {sidePreviewCard && !inspectedCard && (
          <aside className="focus-card-preview" aria-label={`Card preview: ${getCardShortLabel(sidePreviewCard)}`}>
            <CardBox card={sidePreviewCard} artFactionId={!isBasicGame ? me?.faction?.id : null} onInspect={setInspectedCard} />
          </aside>
        )}
        {matchDrawer && (
          <div className="focus-drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setMatchDrawer(null); }}>
            <aside className="focus-match-drawer" role="dialog" aria-modal="true" aria-label={`${matchDrawer} drawer`}>
              <header>
                <div>
                  <span>{brandText("SuitFire Match", "Gauntlet Match")}</span>
                  <h2>{matchDrawer === "events" ? "Combat Log" : matchDrawer === "faction" ? `${me?.faction?.name || "Faction"} Powers` : matchDrawer === "chapter" ? game.campaign?.title || "Chapter" : matchDrawer === "guide" ? "What Do I Do?" : matchDrawer === "menu" ? "Match Menu" : "Match Details"}</h2>
                </div>
                <button type="button" onClick={() => setMatchDrawer(null)} aria-label="Close drawer">Close</button>
              </header>

              {matchDrawer === "events" && (
                <div className="focus-drawer-scroll recent-events-list">
                  {normalizedEvents.length === 0 ? <p>No events yet.</p> : normalizedEvents.map((entry, idx) => renderEventEntry(entry, idx, idx > currentTurnEvents.length - 1))}
                </div>
              )}

              {matchDrawer === "details" && (
                <div className="focus-drawer-scroll focus-match-details">
                  <div className="focus-detail-summary">
                    <span><strong>Mode</strong>{phaseDisplayName()}</span>
                    <span><strong>Turn</strong>{game.turn}</span>
                    <span><strong>Priority</strong>{getGamePlayerName(game, game.priority)}</span>
                  </div>
                  <p>{phaseHelpText()}</p>
                  {undoRequest && (
                    <div className="focus-notice">
                      <strong>Undo requested:</strong> Player {undoRequest.requester} wants to undo {undoRequest.label}.
                      {undoNeedsMyApproval && <div><button onClick={() => respondUndo(true)}>Approve Undo</button><button onClick={() => respondUndo(false)}>Decline</button></div>}
                    </div>
                  )}
                  {game.drawOfferBy && game.phase !== "gameOver" && <div className="focus-notice">{game.drawOfferBy === player ? "You offered an intentional draw." : `Player ${game.drawOfferBy} offered an intentional draw.`}</div>}
                  <div className="passive-status-actions">{rightPanel}</div>
                  {!isSpectator && <OpponentIntelPanel game={game} player={player} showAbilities={showOpponentAbilities} onToggleAbilities={() => setShowOpponentAbilities((value) => !value)} />}
                  <PaymentLogPanel game={game} />
                </div>
              )}

              {matchDrawer === "guide" && (
                <div className="focus-drawer-scroll match-guide-drawer">
                  <section className="match-guide-now">
                    <span>Right now</span>
                    <h3>{matchCoach.title}</h3>
                    <p>{matchCoach.instruction}</p>
                    <div><strong>Why?</strong> {matchCoach.why}</div>
                  </section>
                  <section>
                    <h3>How a turn works</h3>
                    <ol>
                      <li><strong>Priority:</strong> only the highlighted player can begin an action.</li>
                      <li><strong>Attack:</strong> choose an attacker, then pay with other cards whose total meets its value.</li>
                      <li><strong>Defense:</strong> the defender blocks and pays for the blocker, or accepts the damage.</li>
                      <li><strong>Damage:</strong> the game displays and applies attack minus block automatically.</li>
                      <li><strong>Set lanes:</strong> each player places one face-down card in the highlighted lane or skips.</li>
                    </ol>
                  </section>
                  <section>
                    <h3>Why a button may be unavailable</h3>
                    <p>You may be waiting for priority, answering an unresolved attack, missing the required payment, lacking a card in that lane, or waiting for the other player to place. The “Right now” explanation above identifies the current reason.</p>
                  </section>
                  <div className="match-guide-actions">
                    <button type="button" onClick={() => setShowHotkeys((value) => !value)}>Show keyboard shortcuts</button>
                    <button type="button" onClick={() => { setMatchDrawer(null); setShowTutorial(true); }}>Open full tutorial</button>
                  </div>
                </div>
              )}

              {matchDrawer === "faction" && !isBasicGame && !isSpectator && (
                <div className="focus-drawer-scroll focus-faction-details">
                  {powerCards.map((power) => (
                    <article key={power.id} style={{ borderColor: myTheme.border }}>
                      {power.feature?.image && <img src={resolveAssetPath(presentationArt(power.feature.image, { factionId: me.faction?.id, speaker: power.feature.name, surface: power.title === "City" ? "faction" : "portrait" }))} alt="" />}
                      <div><span>{power.title}</span><h3>{power.feature?.name}</h3><p>{power.feature?.text}</p></div>
                      {power.actions.map((action) => <button key={action.label} type="button" onClick={action.onClick} disabled={action.disabled} title={action.reason || action.label}>{action.label}</button>)}
                    </article>
                  ))}
                  <div className="power-turn-stats">
                    <span><strong>Attacks</strong>{me.turnData.attacksDeclaredThisTurn}</span>
                    <span><strong>Blocks</strong>{me.turnData.blocksDeclaredThisTurn}</span>
                    <span><strong>Prev suit</strong>{getSuitSymbol(me.turnData.previousAttackSuit) || "None"}</span>
                    <span><strong>Prev value</strong>{me.turnData.previousPlayedValue ?? "None"}</span>
                    <span><strong>Acceleration</strong>{me.accelerationCounters}</span>
                    {me.faction?.id === "voltari" && <span title="Charge persists between turns. Voltari cards generate and spend it, up to 6."><strong>Charge</strong>{me.chargeCounters || 0}/6</span>}
                    {me.faction?.id === "xendra" && <span title="At 6 Insanity, you fracture: lose 2 life, then return to 2 Insanity."><strong>Insanity</strong>{me.insanityCounters || 0}/6</span>}
                    {me.faction?.id === "morphlings" && <span title="Continuity persists. At 6, cohere: gain 1 life, ready an end-turn draw, then return to 2."><strong>Continuity</strong>{me.continuityCounters || 0}/6</span>}
                  </div>
                </div>
              )}

              {matchDrawer === "chapter" && game.campaign && (
                <div className="focus-drawer-scroll focus-chapter-drawer">
                  <p>{game.campaign.story}</p>
                  <Suspense fallback={null}><CampaignDialogueBlock factionId={game.campaign.factionId} audioEnabled={!accountSoundMuted} title="Voices from the chapter" lines={game.campaign.startDialogue || game.campaign.dialogue} audio={game.campaign.startDialogueAudio || game.campaign.dialogueAudio} track={game.campaign.startDialogueTrack || game.campaign.dialogueTrack} compact /></Suspense>
                </div>
              )}

              {matchDrawer === "menu" && (
                <div className="focus-drawer-scroll focus-match-menu">
                  <RoomCodeDisplay code={game.roomCode} roleLabel={isSpectator ? "Spectator" : `P${player}`} onCopy={copyRoomCode} />
                  <MusicControl playingTitle={playingTitle} trackKey={activeMusicTrack} enabled={musicEnabled} volume={musicVolume} onToggle={() => setMusicEnabled((value) => !value)} onVolumeChange={setMusicVolume} account={account} soundMuted={accountSoundMuted} onSoundMutedChange={setSignedInSoundMuted} />
                  <div className="focus-menu-actions">{actionControls}</div>
                  <button type="button" onClick={() => setShowHotkeys((value) => !value)}>Keyboard Shortcuts</button>
                  <button type="button" onClick={() => setShowHelperLabels((value) => !value)}>{showHelperLabels ? "Hide Hints" : "Show Hints"}</button>
                  {game.campaign && <button type="button" onClick={() => setMatchDrawer("chapter")}>Current Chapter</button>}
                  <button type="button" onClick={() => setMatchDrawer("details")}>Match Details</button>
                  <button type="button" onClick={() => setMatchDrawer("events")}>Combat Log</button>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
