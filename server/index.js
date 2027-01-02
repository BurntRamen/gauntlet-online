const { accountBrand } = require("./brandPreview");
const { handSize: configuredHandSize, SUITS: PLAYING_SUITS, VALUES: PLAYING_VALUES } = require("../shared/duel-rules/gameConfig");
const encounterDefaults = require("./encounterDefinitions.json");
const { campaignDifficulty } = require("../shared/duel-rules/encounterContract");
const { resolveCampaignFactionCards } = require("../shared/duel-rules/campaignDeckPlan");
const { configuredCombatBonus, cardEffect, hasCardEffect, cardParameter, factionMechanicId, factionParameter } = require("../shared/duel-rules/effectRegistry");
const { resolvePrinting, canUsePrinting } = require("../shared/duel-rules/printings");
const { resolveComposition, compositionPayload } = require("../shared/duel-rules/deckContract");
const PORT = process.env.PORT || 4000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
const CLIENT_URLS = (process.env.CLIENT_URLS || "")
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = [
  CLIENT_URL,
  "http://localhost:3000",
  "https://gauntlet-online.vercel.app",
  ...CLIENT_URLS
];
const runtimeStorage = require("./runtimeStorage").runtimeStorageConfig();
const runtimeStorageStatus = require("./runtimeStorage").inspectRuntimeStorage(runtimeStorage);
const ACCOUNT_DATA_FILE = runtimeStorage.paths.accounts;
const FACTION_STATS_DATA_FILE = runtimeStorage.paths.factions;
const MATCH_DATA_FILE = runtimeStorage.paths.matches;
const MATCH_ARCHIVE_DATA_DIR = runtimeStorage.paths.archive;
const MATCH_ARCHIVE_BUCKET = process.env.MATCH_ARCHIVE_BUCKET || "gauntlet-match-archives";
const ACCOUNT_AVATAR_DATA_DIR = runtimeStorage.paths.avatars;
const ACCOUNT_AVATAR_BUCKET = process.env.ACCOUNT_AVATAR_BUCKET || "gauntlet-profile-images";
const ACCOUNT_AVATAR_MAX_BYTES = 1024 * 1024;
const ROOM_STATE_DATA_FILE = runtimeStorage.paths.rooms;
const DEFAULT_ACCOUNT_AUTH_SECRET = "dev-gauntlet-auth-secret-change-me";
const DEVELOPMENT_AUTH_SECRETS = new Set([
  DEFAULT_ACCOUNT_AUTH_SECRET,
  "local-development-secret-change-me"
]);
const ACCOUNT_AUTH_SECRET = process.env.ACCOUNT_AUTH_SECRET || DEFAULT_ACCOUNT_AUTH_SECRET;
const ACCOUNT_SESSION_TTL_MS = Math.max(60 * 1000, Number(process.env.ACCOUNT_SESSION_TTL_MS) || 7 * 24 * 60 * 60 * 1000);
const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const MATCH_ARCHIVE_REQUIRED = process.env.MATCH_ARCHIVE_REQUIRED === "true" || !(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
const PACK_PURCHASE_URL = process.env.PACK_PURCHASE_URL || "";
const FRIEND_CHALLENGE_TTL_MS = 15 * 60 * 1000;
const RUMIN_ARMABLE_EFFECT_IDS = new Set([
  "gilded-scale-legionary",
  "coin-scale-spear",
  "rumie-vault-shield",
  "imperial-scale-pike",
  "aurelian-clawblade",
  "triumphal-ram",
  "kaisers-gold-claw"
]);

function validateAuthConfiguration(nodeEnv = process.env.NODE_ENV, authSecret = ACCOUNT_AUTH_SECRET) {
  if (nodeEnv === "production" && DEVELOPMENT_AUTH_SECRETS.has(authSecret)) {
    throw new Error("ACCOUNT_AUTH_SECRET must be set to a non-default value in production.");
  }
}

validateAuthConfiguration();

const { createSocketBoundary } = require("./socketBoundary");
const {
  EVENT_DEFINITIONS,
  applyEventResult,
  eventAvailability,
  eventById,
  listEventDefinitions,
  normalizeEventProgress,
  resignEventRun,
  startEventRun
} = require("./events");
const express = require("express");
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const cors = require("cors");
const { Server } = require("socket.io");
const {
  WEEKLY_ACTIVITY_TIERS,
  advanceWeeklyActivity,
  isoWeekId,
  normalizeWeeklyActivity
} = require("./activityPackRewards");
const {
  buildPasswordResetUrl,
  createPasswordReset,
  isValidEmail,
  normalizeEmail,
  passwordResetMatches,
  sendPasswordResetEmail
} = require("./accountRecovery");
const {
  CARD_CONTENT_VERSION: DUEL_CARD_CONTENT_VERSION,
  COMMAND_SCHEMA_VERSION: DUEL_COMMAND_SCHEMA_VERSION,
  EVENT_SCHEMA_VERSION: DUEL_EVENT_SCHEMA_VERSION,
  HAND_SIZE: BASIC_HAND_SIZE,
  RULES_VERSION: DUEL_RULES_VERSION,
  SCHEMA_VERSION: DUEL_SCHEMA_VERSION,
  STARTING_LIFE: BASIC_STARTING_LIFE,
  applyCommand: applySharedDuelCommand,
  catalogTriggerActive,
  cardValue: getSharedBasicCardValue,
  createSeededRandom: createSharedSeededRandom,
  getActionAvailability: getSharedActionAvailability,
  getLegalActions: getSharedLegalActions,
  projectForPerspective: projectSharedDuelForPerspective
} = require("../shared/duel-rules");
const paidSupportAi = require("./paidSupportAi");
const {
  buildAccountMatchIndexEntry,
  buildParaMatchExport,
  buildMatchRecord,
  captureAuditEvent,
  captureLeagueEvidence,
  createLocalMatchStore,
  createMatchMetadata,
  publicMatchRecord,
  publicMatchSummary,
  projectMatchPerspective,
  recordCombatResolution
} = require("./matchRecords");
const {
  buildReplayTimeline,
  replayAvailability
} = require("./matchReplay");
const {
  buildCompletionEnvelope,
  createFinalizeCompletedMatch,
  receiptKey
} = require("./matchCompletion");
const { createMatchPersistence } = require("./matchPersistence");
const {
  MatchArchiveError,
  buildMatchPreview,
  createArtifact,
  createLocalArchiveBackend,
  createMatchArchive,
  createSupabaseArchiveBackend
} = require("./matchArchive");
const {
  createRoomLifecycle,
  getRoomLifecycleAction,
  getRoomLifecycleConfig,
  markRoomCompleted,
  syncRoomPresence,
  touchRoom
} = require("./roomLifecycle");
const { createRoomStateStore, isRoomRecoveryEnabled } = require("./roomStateStore");
const { createPlayerLayoutStore, registerPlayerLayoutRoutes } = require("./playerLayouts");
const {
  ACTIVE_SEASON,
  applySeasonResult,
  buildSeasonMatchIdentity,
  buildSeasonProfile,
  buildSeasonStandings,
  getActiveSeason,
  normalizeSeasonStats,
  publicSeasonDefinition
} = require("./seasons");
const {
  GAMEPLAY_PACK_PRICES,
  TIMETWISTER_PRODUCTS,
  applyDailyQuestProgress,
  buyGameplayPackCredit,
  grantTimetwisters,
  normalizeEconomy,
  resolveTimetwisterProduct
} = require("./economy");
const {
  BASE_PLAYING_DECK_SIZE,
  BIZI_COLLECTION_CARDS,
  CAMPAIGN_NARRATION,
  COLLECTOR_VARIANTS,
  COLLECTION_CARDS,
  DRAFT_CARD_SUITS,
  DRAFT_SETS,
  FREE_GAMEPLAY_ACQUISITION,
  FRUMO_COLLECTION_CARDS,
  INDELA_COLLECTION_CARDS,
  MAX_CONSTRUCTED_ADDITIONS,
  MAX_CONSTRUCTED_DECK_SIZE,
  MAX_CONSTRUCTED_REPLACEMENTS,
  MAX_REPLACEMENTS_PER_VALUE,
  NEUTRAL_COLLECTION_CARDS,
  NEUTRAL_FACTION_ID,
  PLAYING_DECK_VALUES,
  PAID_COLLECTOR_ACQUISITION,
  RUMIN_COLLECTION_CARDS,
  SHEEN_COLLECTION_CARDS,
  campaignChapters,
  factionsData,
  getCollectorVariantById: getSourceCollectorVariantById,
  getFactionById,
  getGameplayCardById: getSourceGameplayCardById,
  getPublicGameContent: getSourceGameContent,
  listFactions
} = require("./gameContent");
const {
  COLLECTOR_REDEMPTION_RECEIPT_VERSION,
  PHYSICAL_COLLECTOR_PRODUCT_TYPE,
  issueCollectorEntitlement,
  publicCollectorEntitlementProduct,
  resolveCollectorEntitlementProduct,
  verifyCollectorEntitlement
} = require("./collectorEntitlements");

let contentPublication = null;
let paraRuntime = null;
let goldEconomy = null;
let remoteOperations = null;
function getPublicGameContent() { return contentPublication ? contentPublication.active().manifest : getSourceGameContent(); }
const { available: contentAvailable, cardsFor, assertConstructedCards } = require("./releaseCatalog");
function getGameplayCardById(id) { return contentPublication ? contentPublication.lookupCard(id) : getSourceGameplayCardById(id); }
function getCollectorVariantById(id) { return contentPublication ? contentPublication.lookupVariant(id) : getSourceCollectorVariantById(id); }
const { createAuthoredBaseline, pinGameContent } = require("./authoredContent");
const { createContentPublication, registerContentPublicationRoutes } = require("./contentPublication");

const COLLECTOR_ENTITLEMENT_SECRET = process.env.COLLECTOR_ENTITLEMENT_SECRET
  || crypto.createHmac("sha256", ACCOUNT_AUTH_SECRET).update("gauntlet.collector-entitlement.v1 signing key").digest("hex");
const PUBLIC_CLIENT_URL = process.env.PUBLIC_CLIENT_URL
  || (CLIENT_URL.startsWith("https://") ? CLIENT_URL : "https://gauntlet-online.vercel.app");
const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const PASSWORD_RESET_FROM_EMAIL = process.env.PASSWORD_RESET_FROM_EMAIL || "";
const FACE_CARD_VALUES = new Set([11, 12, 13, 14]);
const FACE_CARD_ODDS = Object.freeze({ jack: 55, queen: 20, king: 20, ace: 5 });
let passwordResetMailer = sendPasswordResetEmail;

const localMatchStore = createLocalMatchStore(MATCH_DATA_FILE);
const matchArchive = createMatchArchive({
  required: MATCH_ARCHIVE_REQUIRED,
  backend: SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
    ? createSupabaseArchiveBackend({
        bucket: MATCH_ARCHIVE_BUCKET,
        supabaseRequest,
        storageRequest: supabaseStorageRequest
      })
    : createLocalArchiveBackend(MATCH_ARCHIVE_DATA_DIR)
});
const roomLifecycleConfig = getRoomLifecycleConfig();
const remoteRoomsEnabled = process.env.GAUNTLET_ROOM_STATE_PROVIDER === "supabase";
const remoteOperationsEnabled = process.env.GAUNTLET_OPERATIONAL_PROVIDER === "supabase";
if (process.env.GAUNTLET_OPERATIONAL_PROVIDER && !["local","supabase"].includes(process.env.GAUNTLET_OPERATIONAL_PROVIDER)) throw new Error("Unsupported operational-state provider.");
if (remoteOperationsEnabled && !remoteRoomsEnabled) throw new Error("Remote operations require remote rooms so game settlement shares the durable response boundary.");
if (process.env.GAUNTLET_ROOM_STATE_PROVIDER && !["local", "supabase"].includes(process.env.GAUNTLET_ROOM_STATE_PROVIDER)) throw new Error("Unsupported room-state provider.");
if (remoteRoomsEnabled && (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY)) throw new Error("Remote room recovery requires server Supabase credentials.");
const roomStateStore = remoteRoomsEnabled ? require("./remoteRoomStateStore").createRemoteRoomStateStore({ request: supabaseRequest }) : createRoomStateStore(ROOM_STATE_DATA_FILE, {
  strict: runtimeStorage.required,
  enabled: isRoomRecoveryEnabled(process.env.ROOM_STATE_RECOVERY_ENABLED)
});
let roomLifecycleTimer = null;
let roomLifecycleSweepRunning = false;

function isAllowedOrigin(origin) {
  return !origin || ALLOWED_ORIGINS.includes(origin);
}

const corsOptions = {
  origin(origin, callback) {
    callback(isAllowedOrigin(origin) ? null : new Error("Not allowed by CORS"), isAllowedOrigin(origin));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  credentials: true
};

const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);
server.on("listening", () => require("./contentAssets").setDeliveryOrigin(process.env.RENDER_EXTERNAL_URL || `http://127.0.0.1:${server.address().port}`));
const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true
  }
});

app.use(cors(corsOptions));
app.use((req, res, next) => {
  if (!req.path.startsWith("/api/")) return next();
  const start = process.hrtime.bigint();
  const writeHead = res.writeHead;
  res.writeHead = function (...args) {
    const duration = Number(process.hrtime.bigint() - start) / 1e6;
    this.setHeader("Server-Timing", "app;dur=" + duration.toFixed(1));
    return writeHead.apply(this, args);
  };
  next();
});
const { createGauntletAdminAuthorization } = require("./adminAuthorization");
const gauntletAdminAuthorization = createGauntletAdminAuthorization({
  requireAccount: requireAccountRecord,
  simplyId: process.env.GAUNTLET_ADMIN_SIMPLY_ACCOUNT_ID,
  burntRamenId: process.env.GAUNTLET_ADMIN_BURNT_RAMEN_ACCOUNT_ID
});
// Protect the entire namespace, including existing operations, future routes,
// and direct route requests. Owner credentials alone cannot bypass this gate.
app.use(["/api/admin", "/admin/gauntlet"], gauntletAdminAuthorization.middleware);
app.get(["/api/admin/access", "/admin/gauntlet", "/admin/gauntlet/{*section}"], (req, res) => {
  res.json({ authorized: true, accountId: req.gauntletAdminAccount.id });
});
app.use("/api/admin/match-archive/import", express.json({ limit: "6mb" }));
app.use("/api/admin/authoring/assets/upload", express.json({ limit: "14mb" }));
app.use("/api/admin/authoring/assets/upload", (error, req, res, next) => {
  if (!error) return next();
  res.status(error.status === 413 ? 413 : 400).json({ error: "Upload request is invalid or too large. Use an image up to 3 MiB or PCM WAV audio up to 10 MiB." });
});
app.use("/api/admin/authoring", express.json({ limit: "160kb" }));
app.use("/api/account/avatar", express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "1mb" }));
app.use("/api/payments/webhook", express.raw({ type: "application/json", limit: "64kb" }));
app.use(express.json({ limit: "20kb" }));
// Parse bounded request bodies before joining the writer queue. Include
// profile reads: binding an existing opening balance is a ledger write.
// Published content, standings and the completion projection are read-only.
const MATCH_COMPLETION_PATH = /^\/api\/matches\/[0-9a-f-]{36}\/completion\/?$/i;
app.use((req, res, next) => {
  const committedRead = ["GET", "HEAD"].includes(req.method)
    && (["/api/game-content", "/api/leaderboard"].includes(req.path) || MATCH_COMPLETION_PATH.test(req.path));
  if (!remoteOperationsEnabled || committedRead || !req.path.startsWith("/api/")
    || ["/api/content-assets/", "/api/admin/authoring", "/api/admin/workshops"].some(prefix => req.path.startsWith(prefix))) return next();
  return require("./durableHttpBoundary").durableHttpMiddleware(durableRooms)(req, res, next);
});

function getRequestAddress(req) {
  return String(req.ip || req.socket?.remoteAddress || "unknown").slice(0, 80);
}

function accountFingerprint(name) {
  const key = accountNameKey(name);
  return key ? crypto.createHash("sha256").update(key).digest("hex").slice(0, 12) : null;
}

function logAuthFailure(event, req, details = {}) {
  console.warn("[AuthSecurity]", JSON.stringify({
    timestamp: new Date().toISOString(),
    event,
    path: req.path,
    address: getRequestAddress(req),
    account: accountFingerprint(details.accountName),
    reason: details.reason || null
  }));
}

function createAuthRateLimiter({ event, windowMs, maxAttempts }) {
  const attempts = new Map();
  return function authRateLimiter(req, res, next) {
    const now = Date.now();
    const key = getRequestAddress(req);
    if (!attempts.has(key) && attempts.size >= 10000) {
      for (const [storedKey, storedEntry] of attempts) {
        if (storedEntry.resetAt <= now) attempts.delete(storedKey);
      }
      if (attempts.size >= 10000) attempts.delete(attempts.keys().next().value);
    }
    const current = attempts.get(key);
    const entry = !current || current.resetAt <= now
      ? { count: 0, resetAt: now + windowMs }
      : current;
    entry.count += 1;
    attempts.set(key, entry);
    if (entry.count <= maxAttempts) {
      next();
      return;
    }
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.set("Retry-After", String(retryAfterSeconds));
    logAuthFailure(event, req, { accountName: req.body?.name, reason: "rate_limited" });
    res.status(429).json({ error: "Too many attempts. Please try again later." });
  };
}

const registerRateLimit = createAuthRateLimiter({ event: "register_rejected", windowMs: 15 * 60 * 1000, maxAttempts: 5 });
const loginRateLimit = createAuthRateLimiter({ event: "login_rejected", windowMs: 15 * 60 * 1000, maxAttempts: 10 });
const passwordResetRateLimit = createAuthRateLimiter({ event: "password_reset_rejected", windowMs: 15 * 60 * 1000, maxAttempts: 5 });

app.get("/", (_req, res) => {
  res.send("Gauntlet server is running.");
});

app.get("/api/storage-status", async (_req, res) => {
  try {
    const [matchStorage, archiveStorage, profileImages, privateAuthoring] = await Promise.all([
      matchPersistence.getMode(),
      matchArchive.probe(),
      getAccountAvatarStorageStatus(),
      privateAuthoringStore ? privateAuthoringStore.probe().catch(() => ({ provider: "supabase-private", available: false })) : { provider: "github-or-local", available: null }
    ]);
    const matchStorageStatus = publicMatchStorageStatus();
    res.json({
      accountStorage: SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY ? "supabase-configured" : "local-json",
      profileImages,
      runtimeStorage: runtimeStorageStatus,
      activeRooms: { ...roomStateStore.status(), ...(durableRooms?.status() || {}), durableVolume: runtimeStorageStatus.persistentMountVerified },
      privateAuthoring,
      runtimeBackups: { enabled: runtimeBackupService.status().enabled, lastSuccessfulAt: runtimeBackupService.status().lastSuccessfulAt, failed: !!runtimeBackupService.status().lastError, running: runtimeBackupService.status().running },
      matchStorage,
      matchStorageCapabilities: matchStorageStatus.capabilities,
      matchArchive: archiveStorage,
      paraLeague: { enabled: !!paraRuntime?.enabled },
      goldEconomy: { enabled: !!goldEconomy?.enabled, openingBalancePolicy: process.env.GAUNTLET_GOLD_MIGRATION === "legacy-opening-v1" ? "legacy-opening-v1" : "disabled" },
      passwordResetEmailConfigured: Boolean(RESEND_API_KEY && PASSWORD_RESET_FROM_EMAIL),
      supabaseConfigured: !!(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY)
    });
  } catch (error) {
    console.error("[Storage] Failed to determine match storage capability", error);
    res.status(503).json({
      accountStorage: SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY ? "supabase-configured" : "local-json",
      matchStorage: "unavailable",
      supabaseConfigured: !!(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY)
    });
  }
});

// ============ ACCOUNT AUTH ============
function projectEconomyAccount(account) {
  if (!account || !goldEconomy?.enabled) return account;
  return require("./ledgerAccountProjection").projectLedgerAccount(account, goldEconomy.accountGrants(account.id), {
    collection: normalizeCollection, progression: normalizeProgression, library: normalizeDeckLibrary, syncDecks: syncLegacyDeckPointers
  });
}
function loadAccountStore() {
  const store = require("./accountStore").read(ACCOUNT_DATA_FILE);
  store.accounts = store.accounts.map(projectEconomyAccount);
  return store;
}
function saveAccountStore(store) { return require("./accountStore").save(ACCOUNT_DATA_FILE, store); }

function emptyFactionStatsStore() {
  return {
    factions: {},
    matchups: {},
    totalGames: 0,
    updatedAt: null
  };
}

function loadLocalFactionStatsStore() {
  try {
    if (!fs.existsSync(FACTION_STATS_DATA_FILE)) return emptyFactionStatsStore();
    const parsed = JSON.parse(fs.readFileSync(FACTION_STATS_DATA_FILE, "utf8"));
    return {
      ...emptyFactionStatsStore(),
      ...parsed,
      factions: parsed.factions || {},
      matchups: parsed.matchups || {}
    };
  } catch (error) {
    console.error("[FactionStats] Failed to load local faction stats", error);
    return emptyFactionStatsStore();
  }
}

function saveLocalFactionStatsStore(store) {
  fs.mkdirSync(path.dirname(FACTION_STATS_DATA_FILE), { recursive: true });
  fs.writeFileSync(FACTION_STATS_DATA_FILE, JSON.stringify(store, null, 2));
}

function normalizeAccountName(name) {
  return String(name || "").trim().replace(/\s+/g, " ");
}

function accountNameKey(name) {
  return normalizeAccountName(name).toLowerCase();
}

function isValidAccountName(name) {
  return /^[A-Za-z0-9 _-]{3,24}$/.test(name);
}

function normalizeGuestName(name) {
  return normalizeAccountName(name || "Guest");
}

function isValidGuestName(name) {
  return /^[A-Za-z0-9 _-]{2,24}$/.test(name);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(String(password), salt, 150000, 32, "sha256").toString("hex");
  return { salt, hash };
}

function verifyPassword(password, account) {
  const candidate = hashPassword(password, account.passwordSalt);
  return crypto.timingSafeEqual(Buffer.from(candidate.hash, "hex"), Buffer.from(account.passwordHash, "hex"));
}

function base64Url(input) {
  return Buffer.from(input).toString("base64url");
}

function signAuthPayload(payload) {
  const body = base64Url(JSON.stringify(payload));
  const signature = crypto.createHmac("sha256", ACCOUNT_AUTH_SECRET).update(body).digest("base64url");
  return `${body}.${signature}`;
}

function verifyAuthToken(token, now = Date.now()) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [body, signature] = token.split(".");
  const expected = crypto.createHmac("sha256", ACCOUNT_AUTH_SECRET).update(body).digest("base64url");
  const signatureBuffer = Buffer.from(signature || "");
  const expectedBuffer = Buffer.from(expected);
  if (signatureBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.id || !payload.name || !Number.isFinite(payload.iat) || !Number.isFinite(payload.exp)) return null;
    if (payload.exp <= now || payload.iat > now + 60 * 1000 || payload.exp <= payload.iat) return null;
    return payload;
  } catch (_error) {
    return null;
  }
}

const PROGRESSION_COSMETICS = {
  titles: {
    recruit: { id: "recruit", name: "Recruit", requirement: "Create an account." },
    firstVictor: { id: "firstVictor", name: "First Victor", requirement: "Win your first game." },
    campaigner: { id: "campaigner", name: "Campaigner", requirement: "Clear a campaign chapter." },
    ruminChampion: { id: "ruminChampion", name: "Rumin Champion", requirement: "Win with Rumin." },
    sheenChampion: { id: "sheenChampion", name: "Sheen Champion", requirement: "Win with Sheen." },
    frumoChampion: { id: "frumoChampion", name: "Frumo Champion", requirement: "Win with Frumo." },
    biziChampion: { id: "biziChampion", name: "Bizi Champion", requirement: "Win with Bizi." }
  },
  cardBacks: {
    classic: { id: "classic", name: "Classic Gauntlet", requirement: "Default card back.", asset: "/assets/gauntlet/match/gauntlet-card-back-official.jpg" },
    arenaCircuit: { id: "arenaCircuit", name: "Arena Circuit", requirement: "Complete 10 matches.", asset: "/assets/gauntlet/card-backs/arena-circuit-v1.webp" },
    victorGold: { id: "victorGold", name: "Victor Gold", requirement: "Win your first game.", asset: "/assets/gauntlet/card-backs/victor-gold-v1.webp" },
    campaignMap: { id: "campaignMap", name: "Campaign Map", requirement: "Clear a campaign chapter.", asset: "/assets/gauntlet/card-backs/campaign-map-v1.webp" }
  },
  factionBadges: {
    none: { id: "none", name: "No Badge", requirement: "Default." },
    rumin: { id: "rumin", name: "Rumin Laurel", requirement: "Win with Rumin." },
    sheen: { id: "sheen", name: "Sheen Root", requirement: "Win with Sheen." },
    frumo: { id: "frumo", name: "Frumo Tide", requirement: "Win with Frumo." },
    bizi: { id: "bizi", name: "Bizi Gear", requirement: "Win with Bizi." }
  }
};

function getPlayableCollectionCard(card, overrides = {}, manifest = null) {
  const published = (manifest || contentPublication?.active().manifest)?.cards.find((entry) => entry.id === card.id);
  card = { ...card, ...published, ...overrides };
  return {
    ...card,
    rulesText: published?.text || card.rulesText || card.text || `Draft ${card.type}. Value ${card.value}.`,
    text: card.text || `Draft ${card.type}. Value ${card.value}.`
  };
}

const EARNED_GAMEPLAY_PACK_CARD_COUNT = 13;
const EARNED_GAMEPLAY_PACK_SLOTS = Object.freeze([
  "common", "common", "common", "common", "common", "common", "common",
  "uncommon", "uncommon", "uncommon", "rare", "wild", "face"
]);

const BOOSTER_PRODUCTS = {
  "initiative-all-factions": {
    id: "initiative-all-factions",
    name: "Initiative All-Faction Pack",
    displayName: "Initiative",
    subtitle: "Every Suit. Many Factions.",
    setId: "initiative",
    setNumber: 1,
    setName: "Initiative",
    productType: "earned-gameplay-pack",
    pool: "all-factions",
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    artPath: "/assets/gauntlet/packs/initiative-set-1-suits.png",
    guaranteedSuits: [...DRAFT_CARD_SUITS],
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: "A 13-card all-faction reward with every suit represented and one guaranteed face card (J, Q, K, or A)."
  },
  "rumin-foundation": {
    id: "rumin-foundation",
    name: "Rumin Foundation Pack",
    productType: "earned-gameplay-pack",
    setId: "initiative",
    setNumber: 1,
    setName: "Initiative",
    factionId: "rumin",
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: "A free-play reward with one guaranteed face card. Earn credits through first-time campaign clears."
  },
  "sheen-foundation": {
    id: "sheen-foundation",
    name: "Sheen Foundation Pack",
    productType: "earned-gameplay-pack",
    setId: "initiative",
    setNumber: 1,
    setName: "Initiative",
    factionId: "sheen",
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: "A free-play reward with one guaranteed face card. Earn credits through first-time campaign clears."
  },
  "frumo-foundation": {
    id: "frumo-foundation",
    name: "Frumo Foundation Pack",
    productType: "earned-gameplay-pack",
    setId: "initiative",
    setNumber: 1,
    setName: "Initiative",
    factionId: "frumo",
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: "A free-play reward with one guaranteed face card. Earn credits through first-time campaign clears."
  },
  "bizi-foundation": {
    id: "bizi-foundation",
    name: "Bizi Foundation Pack",
    productType: "earned-gameplay-pack",
    setId: "initiative",
    setNumber: 1,
    setName: "Initiative",
    factionId: "bizi",
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: "A free-play reward with one guaranteed face card. Earn credits through first-time campaign clears."
  },
  "zynarth-foundation": {
    id: "zynarth-foundation",
    name: "Zynarth Foundation Pack",
    productType: "earned-gameplay-pack",
    setId: "reath-beyond",
    setNumber: 4,
    setName: "Reath Beyond",
    factionId: "zynarth",
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: "A seeded Zynarth reward with one guaranteed face card. Earn credits through first-time campaign clears."
  },
  "astral-vanguard-foundation": {
    id: "astral-vanguard-foundation",
    name: "Astral Vanguard Foundation Pack",
    productType: "earned-gameplay-pack",
    setId: "reath-beyond",
    setNumber: 4,
    setName: "Reath Beyond",
    factionId: "astral-vanguard",
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: "A seeded Astral Vanguard reward with one guaranteed face card. Earn credits through first-time campaign clears."
  },
  "indela-foundation": {
    id: "indela-foundation",
    name: "Indela Foundation Pack",
    productType: "earned-gameplay-pack",
    setId: "legacies",
    setNumber: 2,
    setName: "Legacies",
    factionId: "indela",
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: "A seeded Indela reward with one guaranteed face card. Earn credits through first-time campaign clears."
  }
};

// Every playable faction has a seeded earned pack. Existing named packs retain
// their release metadata; newly completed catalogs inherit the set that owns
// the faction, including the playable Voltari and XenDra Convergence set.
for (const faction of listFactions()) {
  const packId = `${faction.id}-foundation`;
  if (BOOSTER_PRODUCTS[packId]) continue;
  const set = DRAFT_SETS.find((entry) => entry.factionIds.includes(faction.id));
  BOOSTER_PRODUCTS[packId] = {
    id: packId,
    name: `${faction.name} Foundation Pack`,
    productType: "earned-gameplay-pack",
    setId: set?.id || "convergence",
    setNumber: set?.number || 5,
    setName: set?.name || "Convergence",
    factionId: faction.id,
    artPath: faction.cardImage || null,
    cardCount: EARNED_GAMEPLAY_PACK_CARD_COUNT,
    slots: [...EARNED_GAMEPLAY_PACK_SLOTS],
    faceCardOdds: FACE_CARD_ODDS,
    description: `A seeded ${faction.name} reward with one guaranteed face card. Earn credits through first-time campaign clears.`
  };
}

// Earned gameplay packs share one predictable physical footprint. The first
// four slots are reserved for suit coverage when the pack is opened.
for (const pack of Object.values(BOOSTER_PRODUCTS)) {
  pack.cardCount = EARNED_GAMEPLAY_PACK_CARD_COUNT;
  pack.guaranteedSuits = [...DRAFT_CARD_SUITS];
  pack.slots = [...EARNED_GAMEPLAY_PACK_SLOTS];
}

const FACTION_COLLECTOR_PACK_PRODUCTS = Object.fromEntries(Object.values(BOOSTER_PRODUCTS).filter((pack) => pack.factionId).map((pack) => {
  const id = `${pack.factionId}-collector`;
  return [id, {
    id,
    legacyPackId: pack.id,
    name: `${getFactionById(pack.factionId)?.name || pack.factionId} Collector Pack`,
    productType: PAID_COLLECTOR_ACQUISITION,
    scope: "faction",
    setId: pack.setId,
    setNumber: pack.setNumber,
    setName: pack.setName,
    factionId: pack.factionId,
    factionIds: [pack.factionId],
    variantCount: 8,
    priceUsd: 1,
    description: "Animated collector variants only. Does not unlock gameplay cards, deck copies, abilities, or competitive actions."
  }];
}));

const SET_COLLECTOR_PACK_PRODUCTS = {
  "initiative-set-collector": {
    id: "initiative-set-collector",
    name: "Initiative Collector Pack",
    displayName: "Initiative",
    subtitle: "Four founding factions",
    productType: PAID_COLLECTOR_ACQUISITION,
    scope: "set",
    setId: "initiative",
    setNumber: 1,
    setName: "Initiative",
    factionIds: ["rumin", "sheen", "frumo", "bizi"],
    variantCount: 8,
    priceUsd: 1,
    artPath: "/assets/gauntlet/packs/initiative-set-1-suits.png",
    available: true,
    description: "Eight animated collector variants drawn from Rumin, Sheen, Frumo, and Bizi. Cosmetic only."
  },
  "legacies-set-collector": {
    id: "legacies-set-collector",
    name: "Legacies Collector Pack",
    displayName: "Legacies",
    subtitle: "The second age of Reath",
    productType: PAID_COLLECTOR_ACQUISITION,
    scope: "set",
    setId: "legacies",
    setNumber: 2,
    setName: "Legacies",
    factionIds: ["indela"],
    plannedFactionIds: ["mekan", "jali", "gracus", "indela"],
    variantCount: 8,
    priceUsd: 1,
    available: true,
    description: "Eight animated Indela collector variants. Mekan, Jali, and Gracus will enter this pool when their card catalogs are released. Cosmetic only."
  },
  "fractured-realms-set-collector": {
    id: "fractured-realms-set-collector",
    name: "Fractured Realms Collector Pack",
    displayName: "Fractured Realms",
    subtitle: "Set 3 catalog in development",
    productType: PAID_COLLECTOR_ACQUISITION,
    scope: "set",
    setId: "fractured-realms",
    setNumber: 3,
    setName: "Fractured Realms",
    factionIds: [],
      plannedFactionIds: ["mtano", "mercaw", "ingles", "russo"],
    variantCount: 8,
    priceUsd: 1,
    artPath: "/assets/gauntlet/packs/fractured-realms-set-3.png",
    available: false,
    unavailableReason: "Fractured Realms cards are not in the playable catalog yet, so purchases are paused until every paid pack can be fulfilled.",
    description: "Set 3 will contain animated collector variants for M'Tano, Mercaw, Ingles, and Russo."
  }
};

const COLLECTOR_PACK_PRODUCTS = {
  ...SET_COLLECTOR_PACK_PRODUCTS,
  ...FACTION_COLLECTOR_PACK_PRODUCTS
};

const WELCOME_COLLECTOR_GRANT_VERSION = 1;
const WELCOME_COLLECTOR_VARIANT_IDS = Object.freeze([
  "sheen-rootwatch-initiate:collector-foil",
  "zynarth-spore-runner:collector-foil",
  "indela-student-of-flame:collector-foil"
]);
const WELCOME_COLLECTOR_PROVENANCE = Object.freeze({
  entitlementId: "welcome-collector-v1",
  productId: "welcome-collector-styles",
  acquisition: "free-welcome-grant",
  issuanceSource: "automatic-account-welcome",
  acquiredAt: null
});

for (const variantId of WELCOME_COLLECTOR_VARIANT_IDS) {
  if (!getCollectorVariantById(variantId)?.paid) throw new Error(`Invalid welcome collector variant ${variantId}.`);
}
for (const event of EVENT_DEFINITIONS) {
  for (const tier of event.rewardTiers) {
    if (tier.cardStyleId && !getCollectorVariantById(tier.cardStyleId)?.paid) {
      throw new Error(`Invalid event collector variant ${tier.cardStyleId}.`);
    }
  }
}

function emptyProgression() {
  return {
    achievements: {},
    campaign: {},
    matchHistory: [],
    cosmetics: {
      unlockedTitles: ["recruit"],
      unlockedCardBacks: ["classic"],
      unlockedFactionBadges: ["none"],
      selectedTitle: "recruit",
      selectedCardBack: "classic",
      selectedFactionBadge: "none"
    }
  };
}

function emptyCollection() {
  return {
    schemaVersion: 3,
    cards: {},
    gameplayEntitlements: {},
    collectorVariants: {},
    selectedVariants: {},
    packCredits: 0,
    earnedPackCredits: 0,
    weeklyActivity: normalizeWeeklyActivity(),
    purchasedPacks: 0,
    purchasedCollectorPacks: 0,
    openedPacks: 0,
    openedGameplayPacks: 0,
    openedCollectorPacks: 0,
    collectorIssuanceReceipts: {},
    collectorRedemptionReceipts: {},
    collectorVariantProvenance: {},
    welcomeCollectorGrant: null,
    lastPack: null,
    lastGameplayPack: null,
    lastCollectorPack: null
  };
}

function normalizeCollectorIssuanceReceipts(value = {}) {
  const receipts = {};
  for (const [entitlementId, receipt] of Object.entries(value || {})) {
    if (!receipt || typeof receipt !== "object" || String(receipt.entitlementId || "") !== String(entitlementId)) continue;
    receipts[String(entitlementId)] = {
      entitlementId: String(entitlementId),
      accountId: String(receipt.accountId || ""),
      productId: String(receipt.productId || ""),
      productType: String(receipt.productType || PHYSICAL_COLLECTOR_PRODUCT_TYPE),
      issuanceSource: String(receipt.issuanceSource || "owner-manual-fulfillment"),
      issuedAt: receipt.issuedAt || null,
      expiresAt: receipt.expiresAt || null,
      externalReferenceHash: String(receipt.externalReferenceHash || "")
    };
  }
  return receipts;
}

function normalizeCollectorRedemptionReceipts(value = {}) {
  const receipts = {};
  for (const [entitlementId, receipt] of Object.entries(value || {})) {
    if (!receipt || typeof receipt !== "object" || String(receipt.entitlementId || "") !== String(entitlementId)) continue;
    const variantIds = Array.isArray(receipt.grantedVariantIds)
      ? receipt.grantedVariantIds.map(String).filter((variantId) => !!getCollectorVariantById(variantId))
      : [];
    receipts[String(entitlementId)] = {
      receiptVersion: Number(receipt.receiptVersion || COLLECTOR_REDEMPTION_RECEIPT_VERSION),
      entitlementId: String(entitlementId),
      productId: String(receipt.productId || ""),
      productType: String(receipt.productType || PHYSICAL_COLLECTOR_PRODUCT_TYPE),
      redeemedAt: receipt.redeemedAt || null,
      grantedVariantIds: variantIds,
      acquisition: String(receipt.acquisition || PHYSICAL_COLLECTOR_PRODUCT_TYPE),
      issuanceSource: String(receipt.issuanceSource || "owner-manual-fulfillment"),
      externalReferenceHash: String(receipt.externalReferenceHash || "")
    };
  }
  return receipts;
}

function buildCollectorVariantProvenance(receipts = {}) {
  const provenance = {};
  for (const receipt of Object.values(receipts)) {
    for (const variantId of receipt.grantedVariantIds || []) {
      provenance[variantId] = provenance[variantId] || [];
      provenance[variantId].push({
        entitlementId: receipt.entitlementId,
        productId: receipt.productId,
        acquisition: receipt.acquisition,
        issuanceSource: receipt.issuanceSource,
        acquiredAt: receipt.redeemedAt
      });
    }
  }
  return provenance;
}

function normalizeOwnershipCounts(value = {}) {
  return Object.fromEntries(Object.entries(value || {})
    .map(([id, count]) => [String(id), Math.max(0, Math.floor(Number(count || 0)))])
    .filter(([, count]) => count > 0));
}

function normalizeCollection(stats = {}) {
  const base = emptyCollection();
  const collection = stats.collection || {};
  const legacyCards = normalizeOwnershipCounts(collection.cards);
  const gameplayEntitlements = normalizeOwnershipCounts(collection.gameplayEntitlements);
  for (const card of NEUTRAL_COLLECTION_CARDS) gameplayEntitlements[card.id] = Math.max(gameplayEntitlements[card.id] || 0, 1);
  for (const [gameplayCardId, count] of Object.entries(legacyCards)) {
    gameplayEntitlements[gameplayCardId] = Math.max(gameplayEntitlements[gameplayCardId] || 0, count);
  }
  const collectorVariants = normalizeOwnershipCounts(collection.collectorVariants);
  for (const variantId of WELCOME_COLLECTOR_VARIANT_IDS) {
    collectorVariants[variantId] = Math.max(collectorVariants[variantId] || 0, 1);
  }
  for (const [gameplayCardId, count] of Object.entries(gameplayEntitlements)) {
    const gameplayCard = getGameplayCardById(gameplayCardId);
    if (!gameplayCard) continue;
    collectorVariants[gameplayCard.defaultVariantId] = Math.max(
      collectorVariants[gameplayCard.defaultVariantId] || 0,
      count
    );
  }
  const selectedVariants = {};
  for (const [gameplayCardId, variantId] of Object.entries(collection.selectedVariants || {})) {
    const variant = getCollectorVariantById(String(variantId));
    if (!variant || variant.gameplayCardId !== gameplayCardId) continue;
    if (!canUsePrinting(variant, collectorVariants)) continue;
    selectedVariants[gameplayCardId] = variant.variantId;
  }
  const openedGameplayPacks = Math.max(0, Number(collection.openedGameplayPacks ?? collection.openedPacks ?? 0));
  const purchasedCollectorPacks = Math.max(0, Number(collection.purchasedCollectorPacks ?? collection.purchasedPacks ?? 0));
  const lastGameplayPack = collection.lastGameplayPack || collection.lastPack || null;
  const collectorIssuanceReceipts = normalizeCollectorIssuanceReceipts(collection.collectorIssuanceReceipts);
  const collectorRedemptionReceipts = normalizeCollectorRedemptionReceipts(collection.collectorRedemptionReceipts);
  const collectorVariantProvenance = buildCollectorVariantProvenance(collectorRedemptionReceipts);
  for (const variantId of WELCOME_COLLECTOR_VARIANT_IDS) {
    collectorVariantProvenance[variantId] = [WELCOME_COLLECTOR_PROVENANCE, ...(collectorVariantProvenance[variantId] || [])];
  }
  return {
    schemaVersion: 3,
    cards: { ...base.cards, ...gameplayEntitlements },
    gameplayEntitlements,
    collectorVariants,
    selectedVariants,
    packCredits: Math.max(0, Number(collection.packCredits || 0)),
    earnedPackCredits: Math.max(0, Number(collection.earnedPackCredits || 0)),
    weeklyActivity: normalizeWeeklyActivity(collection.weeklyActivity),
    purchasedPacks: purchasedCollectorPacks,
    purchasedCollectorPacks,
    openedPacks: openedGameplayPacks,
    openedGameplayPacks,
    openedCollectorPacks: Math.max(0, Number(collection.openedCollectorPacks || 0)),
    collectorIssuanceReceipts,
    collectorRedemptionReceipts,
    collectorVariantProvenance,
    welcomeCollectorGrant: {
      version: WELCOME_COLLECTOR_GRANT_VERSION,
      variantIds: [...WELCOME_COLLECTOR_VARIANT_IDS]
    },
    lastPack: lastGameplayPack,
    lastGameplayPack,
    lastCollectorPack: collection.lastCollectorPack || null
  };
}

function publicCollectorVariant(variant, content = null) {
  const manifest = content && typeof content === "object" ? content : getPublicGameContent();
  const published = manifest.collectorVariants.find((entry) => entry.variantId === variant.variantId);
  const gameplayCard = manifest.cards.find((entry) => entry.id === variant.gameplayCardId);
  return {
    ...variant,
    ...published,
    gameplay: gameplayCard ? {
      gameplayCardId: gameplayCard.gameplayCardId,
      name: gameplayCard.name,
      factionId: gameplayCard.factionId
    } : null
  };
}

function collectionSummary(stats = {}) {
  const manifest = getPublicGameContent();
  const visibleCards = manifest.cards.filter(card => contentAvailable(card, "library") || contentAvailable(card, "constructed") || Number(stats.collection?.gameplayEntitlements?.[card.id]) > 0);
  const catalog = Object.fromEntries([...new Set(visibleCards.map((card) => card.factionId))].map((factionId) => [
    factionId,
    visibleCards.filter((card) => card.factionId === factionId).map((card) => getPlayableCollectionCard(card, {}, manifest))
  ]));
  return {
    ...normalizeCollection(stats),
    catalog,
    collectorCatalog: manifest.collectorVariants.map((variant) => publicCollectorVariant(variant, manifest)),
    boosters: Object.fromEntries(Object.entries(BOOSTER_PRODUCTS).map(([id, pack]) => [id, { ...pack, slots: [...packComposition.resolve(manifest).slots], wildMythicPercent: packComposition.resolve(manifest).wildMythicPercent }])),
    collectorPacks: COLLECTOR_PACK_PRODUCTS,
    packStore: {
      checkoutConfigured: Boolean(PACK_PURCHASE_URL),
      currency: "USD",
      purchasesGrantCompetitivePower: false
    }
  };
}

const DRAFT_PACKS_PER_PLAYER = 3;
const SEALED_PACKS_PER_PLAYER = 6;
const DRAFT_PACK_SLOTS = [...EARNED_GAMEPLAY_PACK_SLOTS];
const DRAFT_BOT_NAMES = [
  "Atlas Surveyor",
  "Copperline Drafter",
  "Grove Analyst",
  "Ristus Picker",
  "Marble Seat",
  "Signal Adept",
  "Canopy Scout"
];

function createDraftPlayerSeat() {
  return {
    socket: null,
    connected: false,
    reconnectToken: null,
    accountId: null,
    accountName: null,
    isGuest: false,
    readyToStart: false
  };
}

function getDraftSet(setId = "initiative") {
  return contentPublication ? contentPublication.lookupSet(setId) : DRAFT_SETS.find(set => set.id === setId);
}

function normalizeDraftType(draftType) {
  return draftType === "bot" || draftType === "sealed" ? draftType : "player";
}

function bindLimitedRelease(draft, manifest, format, resolved) {
  const set = manifest.draftSets.find(set => set.id === (draft.setId || "initiative"));
  if (!set?.[format === "sealed" ? "sealedAvailable" : "draftAvailable"]) throw new Error("This set is no longer available in the published release. Choose an available set.");
  draft.factionIds = [...set.factionIds]; draft.setName = set.name;
  draft.contentVersion = manifest.contentVersion;
  draft.resolvedContent = clonePlain(resolved);
}

const packComposition = require("../shared/duel-rules/packComposition");
function createDraftPack(ownerPlayer, factionIds, manifest = getPublicGameContent(), setId = null, format = "draft") {
  const recipe = packComposition.resolve(manifest, setId);
  const pool = cardsFor(manifest, format, { setId });
  const availableFactionIds = (factionIds || [])
    .filter((factionId) => pool.some((card) => card.factionId === factionId));
  if (!availableFactionIds.includes(NEUTRAL_FACTION_ID) && pool.some(card => card.factionId === NEUTRAL_FACTION_ID)) availableFactionIds.push(NEUTRAL_FACTION_ID);
  if (availableFactionIds.length === 0) throw new Error("The selected set does not have a draft card catalog yet.");
  const eligiblePool = pool.filter((card) => availableFactionIds.includes(card.factionId));
  const pickDraftCard = (slot, suit = null) => {
    const rarity = slot === "face" ? null : packComposition.rarity(slot, recipe, crypto.randomInt);
    const exact = eligiblePool.filter((card) => (
      (!suit || card.suit === suit)
      && (slot === "face" ? FACE_CARD_VALUES.has(Number(card.value)) : card.rarity === rarity)
    ));
    const suitFallback = suit ? eligiblePool.filter((card) => card.suit === suit) : [];
    const candidates = exact.length ? exact : suitFallback;
    if (!candidates.length) return null;
    return getPlayableCollectionCard(candidates[crypto.randomInt(candidates.length)], {}, manifest);
  };
  const guaranteedSuitCards = DRAFT_CARD_SUITS.map((suit) => pickDraftCard("common", suit));
  if (guaranteedSuitCards.some((card) => !card)) {
    throw new Error("That draft set cannot guarantee one card from every suit.");
  }
  const remainingCards = recipe.slots.slice(DRAFT_CARD_SUITS.length).map((slot) => pickDraftCard(slot));
  const cards = [...guaranteedSuitCards, ...remainingCards].filter(Boolean).map((card) => ({
    ...card,
    suit: card.suit,
    replacementSuit: card.suit,
    draftCopyId: crypto.randomUUID()
  }));
  if (cards.length !== DRAFT_PACK_SLOTS.length) {
    throw new Error(`Draft pack produced ${cards.length} cards instead of ${DRAFT_PACK_SLOTS.length}.`);
  }
  return {
    id: crypto.randomUUID(),
    ownerPlayer,
    cards
  };
}

function createBaseDeckSummary() {
  return {
    name: "Standard 52-card Gauntlet deck",
    cardCount: 52,
    note: "Every drafted or constructed faction card replaces its fixed rank-and-suit slot in this 52-card deck."
  };
}

function getReplacementCardValue(card) {
  const value = Number(card?.value);
  return PLAYING_DECK_VALUES.includes(value) ? value : null;
}

function normalizeDeckSuit(suit) {
  const key = String(suit || "").toLowerCase();
  const map = {
    "♠": "spades",
    "â™ ": "spades",
    spade: "spades",
    spades: "spades",
    "♥": "hearts",
    "â™¥": "hearts",
    heart: "hearts",
    hearts: "hearts",
    "♦": "diamonds",
    "â™¦": "diamonds",
    diamond: "diamonds",
    diamonds: "diamonds",
    "♣": "clubs",
    "â™£": "clubs",
    club: "clubs",
    clubs: "clubs"
  };
  return map[key] || (DRAFT_CARD_SUITS.includes(key) ? key : null);
}

function normalizeReplacementSuit(card) {
  const definitionId = card?.gameplayCardId || card?.definitionId || card?.id;
  const definition = definitionId ? getGameplayCardById(definitionId) : null;
  return normalizeDeckSuit(definition?.suit || card?.replacementSuit || card?.suit);
}

function getReplacementValueCounts(cards = []) {
  return cards.reduce((counts, card) => {
    const value = getReplacementCardValue(card);
    if (value == null) return counts;
    counts[value] = (counts[value] || 0) + 1;
    return counts;
  }, {});
}

function getReplacementSlotCounts(cards = []) {
  return cards.reduce((counts, card) => {
    const value = getReplacementCardValue(card);
    const suit = normalizeReplacementSuit(card);
    if (value == null || !suit) return counts;
    const key = `${value}:${suit}`;
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
}

function filterValidReplacementCards(cards = [], factionId = null) {
  const valueCounts = {};
  const occupiedSlots = new Set();
  return (Array.isArray(cards) ? cards : []).filter((card) => {
    if (!card) return false;
    if (factionId && card.factionId !== factionId && card.factionId !== NEUTRAL_FACTION_ID) return false;
    const value = getReplacementCardValue(card);
    const suit = normalizeReplacementSuit(card);
    if (value == null || !suit) return false;
    const slot = `${value}:${suit}`;
    if (occupiedSlots.has(slot)) return false;
    valueCounts[value] = (valueCounts[value] || 0) + 1;
    if (valueCounts[value] > MAX_REPLACEMENTS_PER_VALUE) return false;
    occupiedSlots.add(slot);
    return true;
  });
}

function validateReplacementCardSet(cards = [], { factionId = null, requireOneFaction = true } = {}) {
  const selectedCards = Array.isArray(cards) ? cards.filter(Boolean) : [];
  const factionIds = [...new Set(selectedCards.map((card) => card.factionId).filter((id) => id && id !== NEUTRAL_FACTION_ID))];
  if (requireOneFaction && factionIds.length > 1) {
    throw new Error("Decks can only include cards from one faction.");
  }
  if (factionId && factionIds.some((id) => id !== factionId)) {
    throw new Error("Decks can only include cards from the chosen faction.");
  }
  const valueCounts = getReplacementValueCounts(selectedCards);
  const slotCounts = getReplacementSlotCounts(selectedCards);
  for (const [value, count] of Object.entries(valueCounts)) {
    if (count > MAX_REPLACEMENTS_PER_VALUE) {
      throw new Error(`You can only swap up to ${MAX_REPLACEMENTS_PER_VALUE} cards of value ${value}.`);
    }
  }
  for (const [slot, count] of Object.entries(slotCounts)) {
    if (count > 1) {
      const [value, suit] = slot.split(":");
      throw new Error(`Only one card can replace the ${value} of ${suit}.`);
    }
  }
  if (selectedCards.some((card) => getReplacementCardValue(card) == null)) {
    throw new Error("Every deck card must have a value from 2 through Ace.");
  }
  return {
    factionIds,
    valueCounts,
    slotCounts,
    replacementCount: selectedCards.length
  };
}

function applyDeckReplacements(deck, replacementCards, faction, createReplacementCard) {
  const validReplacements = filterValidReplacementCards(replacementCards, faction?.id);
  for (const card of validReplacements) {
    const value = getReplacementCardValue(card);
    const targetSuit = normalizeReplacementSuit(card);
    const baseIndex = deck.findIndex((entry) => (
      !entry.draftCard &&
      getBaseCardValue(entry) === value &&
      normalizeDeckSuit(entry.suit) === targetSuit
    ));
    if (baseIndex < 0) continue;
    const replacementCard = { ...card, suit: targetSuit, replacementSuit: targetSuit };
    deck.splice(baseIndex, 1);
    deck.push(createReplacementCard(replacementCard, faction));
  }
}

const DECK_LIBRARY_SCHEMA_VERSION = 2;

function getLegacyDeckIdentity(deck, format) {
  const fingerprint = crypto.createHash("sha256").update(JSON.stringify({
    format,
    factionId: deck?.factionId || null,
    draftType: deck?.draftType || null,
    savedAt: deck?.savedAt || null,
    gameplayCardQuantities: deck?.gameplayCardQuantities || deck?.cardQuantities || null,
    cardSuitChoices: deck?.cardSuitChoices || null,
    collectorVariantSelections: deck?.collectorVariantSelections || null,
    cards: (deck?.cards || []).map((card) => ({ id: card.id, value: card.value, suit: card.suit }))
  })).digest("hex").slice(0, 24);
  return {
    deckId: `legacy-deck-${fingerprint}`,
    versionId: `legacy-version-${fingerprint}`
  };
}

function normalizeDeckBoxId(value) {
  return ["classic", "faction", "obsidian"].includes(value) ? value : "classic";
}

function normalizeFrontCardSlot(value) {
  return typeof value === "string" && /^(?:[2-9]|1[0-4]):(?:spades|hearts|diamonds|clubs)$/.test(value) ? value : null;
}

function normalizeDeckVersion(version = {}) {
  const gameplayCardQuantities = normalizeOwnershipCounts(version.gameplayCardQuantities || version.cardQuantities);
  const collectorVariantSelections = Object.fromEntries(Object.entries(version.collectorVariantSelections || {})
    .map(([gameplayCardId, variantId]) => [String(gameplayCardId), String(variantId || "")])
    .filter(([, variantId]) => !!variantId));
  const normalized = {
    ...version,
    deckBoxId: normalizeDeckBoxId(version.deckBoxId),
    frontCardSlot: normalizeFrontCardSlot(version.frontCardSlot),
    cardQuantities: gameplayCardQuantities,
    gameplayCardQuantities,
    collectorVariantSelections
  };
  if (Array.isArray(version.cards)) return normalized;
  const mechanicalConfiguration = {
    factionId: version.factionId || null,
    generalId: version.generalId || null,
    gameplayCardQuantities,
    cardSuitChoices: clonePlain(version.cardSuitChoices || {})
  };
  const presentationConfiguration = version.presentationConfiguration || { collectorVariantSelections, deckBoxId: normalized.deckBoxId, frontCardSlot: normalized.frontCardSlot };
  return {
    ...normalized,
    mechanicalConfiguration,
    presentationConfiguration,
    gameplayConfigurationHash: version.gameplayConfigurationHash
      || crypto.createHash("sha256").update(stableJson(mechanicalConfiguration)).digest("hex"),
    collectorConfigurationHash: version.collectorConfigurationHash
      || crypto.createHash("sha256").update(stableJson(presentationConfiguration)).digest("hex")
  };
}

function createDeckRecordFromLegacy(deck, format, ownerId = null) {
  if (!deck) return null;
  const legacyIdentity = getLegacyDeckIdentity(deck, format);
  const identity = {
    deckId: deck.deckId || legacyIdentity.deckId,
    versionId: deck.versionId || legacyIdentity.versionId
  };
  const createdAt = deck.savedAt || new Date(0).toISOString();
  return {
    id: identity.deckId,
    ownerId,
    name: deck.name || `${deck.factionName || deck.factionId || "Gauntlet"} ${format === "draft" ? "Draft" : "Constructed"} Deck`,
    factionId: deck.factionId || "basic",
    factionName: deck.factionName || getFactionById(deck.factionId)?.name || deck.factionId || "Basic",
    format,
    source: format === "draft" ? "draft" : "legacy-migration",
    draftType: format === "draft" ? normalizeDraftType(deck.draftType) : null,
    coverId: deck.factionId || "basic",
    archived: false,
    featured: false,
    createdAt,
    updatedAt: createdAt,
    currentVersionId: identity.versionId,
    versions: [normalizeDeckVersion({
      ...clonePlain(deck),
      id: identity.versionId,
      createdAt,
      source: format === "draft" ? "draft" : "legacy-migration"
    })],
    record: { wins: 0, losses: 0, draws: 0, recentMatchIds: [] }
  };
}

function normalizeDeckRecord(record, ownerId = null) {
  if (!record?.id || !record.format) return null;
  const versions = Array.isArray(record.versions)
    ? record.versions.filter((version) => version?.id).map(normalizeDeckVersion)
    : [];
  if (versions.length === 0) return null;
  const currentVersionId = versions.some((version) => version.id === record.currentVersionId)
    ? record.currentVersionId
    : versions[versions.length - 1].id;
  return {
    ...record,
    ownerId: record.ownerId || ownerId,
    source: record.source || getDeckRecordVersion(record)?.source || "unknown",
    archived: !!record.archived,
    featured: !!record.featured,
    versions,
    currentVersionId,
    record: {
      wins: Number(record.record?.wins || 0),
      losses: Number(record.record?.losses || 0),
      draws: Number(record.record?.draws || 0),
      recentMatchIds: Array.isArray(record.record?.recentMatchIds) ? record.record.recentMatchIds.slice(0, 10) : []
    }
  };
}

function normalizeDeckLibrary(stats = {}, ownerId = null) {
  const raw = stats.deckLibrary || {};
  const decks = (Array.isArray(raw.decks) ? raw.decks : [])
    .map((deck) => normalizeDeckRecord(deck, ownerId))
    .filter(Boolean);
  const addLegacyDeck = (legacyDeck, format) => {
    if (!legacyDeck) return;
    if (legacyDeck.deckId && decks.some((deck) => deck.id === legacyDeck.deckId)) return;
    const migrated = createDeckRecordFromLegacy(legacyDeck, format, ownerId);
    if (migrated && !decks.some((deck) => deck.id === migrated.id)) decks.push(migrated);
  };
  addLegacyDeck(stats.savedConstructedDeck, "constructed");
  addLegacyDeck(stats.savedDraftDeck, "draft");

  const activeConstructedDeckId = decks.some((deck) => deck.id === raw.activeConstructedDeckId && deck.format === "constructed" && !deck.archived)
    ? raw.activeConstructedDeckId
    : decks.find((deck) => deck.format === "constructed" && !deck.archived)?.id || null;
  const activeDraftDeckIds = {
    player: decks.some((deck) => deck.id === raw.activeDraftDeckIds?.player && deck.format === "draft" && normalizeDraftType(deck.draftType) === "player" && !deck.archived)
      ? raw.activeDraftDeckIds.player
      : decks.find((deck) => deck.format === "draft" && normalizeDraftType(deck.draftType) === "player" && !deck.archived)?.id || null,
    bot: decks.some((deck) => deck.id === raw.activeDraftDeckIds?.bot && deck.format === "draft" && deck.draftType === "bot" && !deck.archived)
      ? raw.activeDraftDeckIds.bot
      : decks.find((deck) => deck.format === "draft" && deck.draftType === "bot" && !deck.archived)?.id || null,
    sealed: decks.some((deck) => deck.id === raw.activeDraftDeckIds?.sealed && deck.format === "draft" && deck.draftType === "sealed" && !deck.archived)
      ? raw.activeDraftDeckIds.sealed
      : decks.find((deck) => deck.format === "draft" && deck.draftType === "sealed" && !deck.archived)?.id || null
  };
  const library = {
    schemaVersion: DECK_LIBRARY_SCHEMA_VERSION,
    decks,
    activeConstructedDeckId,
    activeDraftDeckIds,
    featuredDeckIds: decks.filter((deck) => deck.featured && !deck.archived).map((deck) => deck.id).slice(0, 3)
  };
  stats.deckLibrary = library;
  return library;
}

function getDeckRecordVersion(record) {
  return record?.versions?.find((version) => version.id === record.currentVersionId) || record?.versions?.[record.versions.length - 1] || null;
}

function getActiveDeckRecord(stats = {}, format, draftType = "player") {
  const library = normalizeDeckLibrary(stats);
  const deckId = format === "constructed"
    ? library.activeConstructedDeckId
    : library.activeDraftDeckIds[normalizeDraftType(draftType)];
  return library.decks.find((deck) => deck.id === deckId && !deck.archived) || null;
}

function getSavedDraftDeck(stats = {}, requestedDraftType = null) {
  const libraryRecord = requestedDraftType
    ? getActiveDeckRecord(stats, "draft", requestedDraftType)
    : getActiveDeckRecord(stats, "draft", stats.savedDraftDeck?.draftType || "player")
      || getActiveDeckRecord(stats, "draft", "bot")
      || getActiveDeckRecord(stats, "draft", "sealed");
  const libraryVersion = getDeckRecordVersion(libraryRecord);
  const deck = libraryVersion ? {
    ...libraryVersion,
    name: libraryRecord.name,
    factionId: libraryRecord.factionId,
    factionName: libraryRecord.factionName,
    draftType: libraryRecord.draftType,
    deckId: libraryRecord.id,
    versionId: libraryVersion.id
  } : stats.savedDraftDeck;
  if (!deck || !Array.isArray(deck.cards) || deck.cards.length === 0 || !deck.factionId) return null;
  const cards = filterValidReplacementCards(deck.cards, deck.factionId)
    .filter((card) => card && (card.factionId === deck.factionId || card.factionId === NEUTRAL_FACTION_ID) && Number.isFinite(Number(card.value)))
    .map((card) => getPlayableCollectionCard(card, {
      suit: normalizeReplacementSuit(card),
      replacementSuit: normalizeReplacementSuit(card)
    }));
  if (cards.length === 0) return null;
  return {
    name: deck.name || `${deck.factionName || deck.factionId} Draft Deck`,
    factionId: deck.factionId,
    factionName: deck.factionName || getFactionById(deck.factionId)?.name || deck.factionId,
    generalId: deck.generalId || getFactionById(deck.factionId)?.general?.id || null,
    draftType: normalizeDraftType(deck.draftType),
    baseCardCount: BASE_PLAYING_DECK_SIZE,
    maxCardCount: BASE_PLAYING_DECK_SIZE,
    cardCount: BASE_PLAYING_DECK_SIZE,
    replacementCount: cards.length,
    additionCount: cards.length,
    valueCounts: getReplacementValueCounts(cards),
    savedAt: deck.savedAt || null,
    deckId: deck.deckId || null,
    versionId: deck.versionId || null,
    cards
  };
}

function getCollectionCatalogCard(cardId) {
  return getGameplayCardById(cardId);
}

function resolveCollectorVariantSelections(collection, gameplayCardQuantities, requestedSelections = {}) {
  const selections = {};
  const variants = getPublicGameContent().collectorVariants;
  for (const gameplayCardId of Object.keys(gameplayCardQuantities || {})) {
    const gameplayCard = getGameplayCardById(gameplayCardId);
    if (!gameplayCard) continue;
    const requestedVariantId = requestedSelections[gameplayCardId]
      || collection.selectedVariants?.[gameplayCardId]
      || gameplayCard.defaultVariantId;
    const variant = resolvePrinting(gameplayCardId, variants, requestedVariantId, gameplayCard.defaultVariantId);
    if (!variant || variant.gameplayCardId !== gameplayCardId) {
      throw new Error(`Choose a collector variant made for ${gameplayCard.name}.`);
    }
    if (!canUsePrinting(variant, collection.collectorVariants)) {
      throw new Error(`You do not own the ${variant.name} collector variant.`);
    }
    selections[gameplayCardId] = variant.variantId;
  }
  return selections;
}

function expandConstructedCardQuantities(gameplayCardQuantities = {}, factionId, cardSuitChoices = {}, collectorVariantSelections = {}) {
  const manifest = getPublicGameContent();
  return Object.entries(gameplayCardQuantities)
    .flatMap(([cardId, quantity]) => {
      const count = Math.min(1, Math.max(0, Math.floor(Number(quantity || 0))));
      const card = getCollectionCatalogCard(cardId);
      if (!card || (card.factionId !== factionId && card.factionId !== NEUTRAL_FACTION_ID) || count <= 0) return [];
      const variant = resolvePrinting(cardId, manifest.collectorVariants, collectorVariantSelections[cardId], card.defaultVariantId);
      if (!variant) throw new Error("Saved printing is unavailable or belongs to another card.");
      return Array.from({ length: count }, () => {
        const suit = card.suit;
        return getPlayableCollectionCard(card, {
          gameplayCardId: card.gameplayCardId,
          variantId: variant?.variantId || card.defaultVariantId,
          collector: variant ? {
            edition: variant.edition,
            finish: variant.finish,
            frame: variant.frame,
            border: variant.border,
            art: variant.art,
            animated: variant.animated === true,
            animationStyle: variant.animationStyle || null,
            motionProfile: variant.motionProfile || null
          } : null,
          suit,
          replacementSuit: suit
        }, manifest);
      });
    });
}

function getSavedConstructedDeck(stats = {}, selection = null, { competitive = false, inspect = false } = {}) {
  const libraryRecord = getActiveDeckRecord(stats, "constructed");
  const libraryVersion = getDeckRecordVersion(libraryRecord);
  const deck = libraryVersion ? {
    ...libraryVersion,
    name: libraryRecord.name,
    factionId: libraryRecord.factionId,
    factionName: libraryRecord.factionName,
    deckId: libraryRecord.id,
    versionId: libraryVersion.id
  } : stats.savedConstructedDeck;
  const gameplayCardQuantities = deck?.gameplayCardQuantities || deck?.cardQuantities;
  if (!deck || !deck.factionId || !gameplayCardQuantities || typeof gameplayCardQuantities !== "object") return null;
  if (selection && (deck.factionId !== selection.factionId || (selection.generalId !== undefined && (deck.generalId || getFactionById(deck.factionId)?.general?.id || null) !== selection.generalId))) return null;
  const savedDefinitions = Object.entries(gameplayCardQuantities).filter(([, count]) => Number(count) > 0).map(([id]) => getGameplayCardById(id));
  assertConstructedCards(savedDefinitions);
  if (savedDefinitions.some(card => !card)) return null;
  const collection = normalizeCollection(stats);
  if (!competitive && !inspect && savedDefinitions.some(card => !(Number(collection.gameplayEntitlements?.[card.id]) > 0))) throw Object.assign(new Error("This deck uses ranked/event card access. Earn the selected cards to use it in casual or campaign play, or choose a different deck."), { status: 422, code: "CONTENT_DECK_UNAVAILABLE" });
  let collectorVariantSelections;
  try {
    collectorVariantSelections = resolveCollectorVariantSelections(
      collection,
      gameplayCardQuantities,
      deck.collectorVariantSelections || {}
    );
  } catch (error) {
    throw Object.assign(new Error("Your saved printing selection is unavailable or not owned. Edit or choose another deck; ownership and saved references are retained."), { code: "CONTENT_DECK_UNAVAILABLE", status: 422 });
  }
  const cards = expandConstructedCardQuantities(
    gameplayCardQuantities,
    deck.factionId,
    deck.cardSuitChoices,
    collectorVariantSelections
  );
  try {
    validateReplacementCardSet(cards, { factionId: deck.factionId });
  } catch (error) {
    return null;
  }
  if (cards.length > MAX_CONSTRUCTED_REPLACEMENTS) return null;
  const canonicalQuantities = Object.fromEntries(cards.map((card) => [card.gameplayCardId || card.id, 1]));
  const canonicalSuitChoices = Object.fromEntries(cards.map((card) => [card.gameplayCardId || card.id, [card.suit]]));
  return {
    name: deck.name || `${deck.factionName || deck.factionId} Constructed Deck`,
    deckType: "constructed",
    generalId: deck.generalId || getFactionById(deck.factionId)?.general?.id || null,
    factionId: deck.factionId,
    factionName: deck.factionName || getFactionById(deck.factionId)?.name || deck.factionId,
    baseCardCount: BASE_PLAYING_DECK_SIZE,
    maxCardCount: MAX_CONSTRUCTED_DECK_SIZE,
    cardCount: BASE_PLAYING_DECK_SIZE,
    replacementCount: cards.length,
    additionCount: cards.length,
    valueCounts: getReplacementValueCounts(cards),
    cardQuantities: canonicalQuantities,
    gameplayCardQuantities: canonicalQuantities,
    cardSuitChoices: canonicalSuitChoices,
    accessMode: deck.accessMode || "earned",
    cardBackId: normalizeProgression(stats).cosmetics.unlockedCardBacks.includes(deck.cardBackId) ? deck.cardBackId : null,
    deckBoxId: normalizeDeckBoxId(deck.deckBoxId),
    frontCardSlot: normalizeFrontCardSlot(deck.frontCardSlot),
    collectorVariantSelections,
    gameplayConfigurationHash: deck.gameplayConfigurationHash || null,
    collectorConfigurationHash: deck.collectorConfigurationHash || null,
    savedAt: deck.savedAt || null,
    deckId: deck.deckId || null,
    versionId: deck.versionId || null,
    cards
  };
}

function validateConstructedDeckPayload(stats = {}, payload = {}) {
  if (payload.accessMode != null && !["earned", "competitive"].includes(payload.accessMode)) throw new Error("Choose earned or competitive card access.");
  if (payload.cardBackId != null && !normalizeProgression(stats).cosmetics.unlockedCardBacks.includes(payload.cardBackId)) throw new Error("Choose an unlocked card back.");
  if (payload.frontCardSlot != null && !normalizeFrontCardSlot(payload.frontCardSlot)) {
    throw new Error("Choose a valid front card from the 52-card deck.");
  }
  if (payload.generalId && !getFactionById(payload.factionId, payload.generalId)) throw new Error("Choose a General belonging to this faction.");
  if (payload.deckBoxId != null && !["classic", "faction", "obsidian"].includes(payload.deckBoxId)) {
    throw new Error("Choose a valid deck box.");
  }
  const factionId = String(payload.factionId || "");
  const faction = getFactionById(factionId);
  if (!faction || faction.campaignOnly) throw new Error("Choose a valid faction for the constructed deck.");
  const requestedQuantities = payload.gameplayCardQuantities || payload.cardQuantities;
  const requested = requestedQuantities && typeof requestedQuantities === "object" ? requestedQuantities : {};
  const requestedVariantSelections = payload.collectorVariantSelections && typeof payload.collectorVariantSelections === "object"
    ? payload.collectorVariantSelections
    : {};
  const collection = normalizeCollection(stats);
  const sanitized = {};
  for (const [cardId, rawQuantity] of Object.entries(requested)) {
    const quantity = Math.max(0, Math.floor(Number(rawQuantity || 0)));
    if (quantity <= 0) continue;
    const card = getCollectionCatalogCard(cardId);
    if (quantity !== 1 || !Number.isFinite(quantity)) throw new Error(card ? `${card.name} occupies only the ${card.value} of ${card.suit}; a deck can include it once.` : "Choose a valid gameplay card.");
    const entitled = Math.max(0, Math.floor(Number(collection.gameplayEntitlements?.[cardId] || 0)));
    if (payload.accessMode !== "competitive" && quantity > entitled) throw new Error(`You have earned ${entitled} gameplay cop${entitled === 1 ? "y" : "ies"} of ${card?.name || cardId}.`);
    sanitized[cardId] = quantity;
  }
  const collectorVariantSelections = resolveCollectorVariantSelections(collection, sanitized, requestedVariantSelections);
  // The player saver, Admin decks, shop fulfillment and opponents share the
  // same slot, faction, release availability and printing contract.
  const loadout = require("../shared/duel-rules/deckContract").resolveComposition({
    factionId, generalId: payload.generalId || faction.general?.id || null,
    cards: Object.keys(sanitized).map(cardId => ({ cardId, printingId: collectorVariantSelections[cardId] }))
  }, getPublicGameContent(), { channel: "constructed", ownership: collection, allCards: payload.accessMode === "competitive" });
  const totalReplacements = loadout.replacementCount, valueCounts = {}, slotCounts = {}, sanitizedSuitChoices = {};
  for (const card of loadout.cards) {
    valueCounts[card.value] = (valueCounts[card.value] || 0) + 1;
    slotCounts[`${card.value}:${card.suit}`] = 1;
    sanitizedSuitChoices[card.id] = [card.suit];
  }

  return {
    name: String(payload.name || `${faction.name} Constructed Deck`).slice(0, 80),
    generalId: payload.generalId || faction.general?.id || null,
    factionId,
    factionName: faction.name,
    baseCardCount: BASE_PLAYING_DECK_SIZE,
    maxCardCount: MAX_CONSTRUCTED_DECK_SIZE,
    cardCount: BASE_PLAYING_DECK_SIZE,
    replacementCount: totalReplacements,
    additionCount: totalReplacements,
    valueCounts,
    slotCounts,
    legality: {
      valid: true,
      errors: [],
      replacementCount: totalReplacements,
      cardCount: BASE_PLAYING_DECK_SIZE
    },
    cardQuantities: sanitized,
    gameplayCardQuantities: sanitized,
    cardSuitChoices: sanitizedSuitChoices,
    accessMode: payload.accessMode || "earned",
    cardBackId: payload.cardBackId || null,
    deckBoxId: normalizeDeckBoxId(payload.deckBoxId),
    frontCardSlot: normalizeFrontCardSlot(payload.frontCardSlot),
    collectorVariantSelections,
    savedAt: new Date().toISOString()
  };
}

function makeDeckVersion(deck, source = "constructed-editor") {
  const createdAt = new Date().toISOString();
  return normalizeDeckVersion({
    ...clonePlain(deck),
    id: crypto.randomUUID(),
    createdAt,
    source,
    savedAt: createdAt
  });
}

function syncLegacyDeckPointers(stats = {}) {
  const library = normalizeDeckLibrary(stats);
  const constructedRecord = library.decks.find((deck) => deck.id === library.activeConstructedDeckId && !deck.archived);
  const constructedVersion = getDeckRecordVersion(constructedRecord);
  stats.savedConstructedDeck = constructedRecord && constructedVersion ? {
    ...clonePlain(constructedVersion),
    name: constructedRecord.name,
    factionId: constructedRecord.factionId,
    factionName: constructedRecord.factionName,
    deckId: constructedRecord.id,
    versionId: constructedVersion.id
  } : null;

  const activeDraftRecords = Object.values(library.activeDraftDeckIds || {})
    .map((deckId) => library.decks.find((deck) => deck.id === deckId && !deck.archived))
    .filter(Boolean)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const draftRecord = activeDraftRecords[0] || null;
  const draftVersion = getDeckRecordVersion(draftRecord);
  stats.savedDraftDeck = draftRecord && draftVersion ? {
    ...clonePlain(draftVersion),
    name: draftRecord.name,
    factionId: draftRecord.factionId,
    factionName: draftRecord.factionName,
    draftType: draftRecord.draftType,
    deckId: draftRecord.id,
    versionId: draftVersion.id
  } : null;
  return library;
}

function saveConstructedDeckToLibrary(stats = {}, payload = {}, ownerId = null) {
  const validated = validateConstructedDeckPayload(stats, payload);
  const library = normalizeDeckLibrary(stats, ownerId);
  const existing = payload.deckId
    ? library.decks.find((deck) => deck.id === payload.deckId && deck.format === "constructed" && !deck.archived)
    : null;
  if (payload.deckId && !existing) throw new Error("That constructed deck could not be found.");
  const version = makeDeckVersion(validated);
  const now = version.createdAt;
  let record;
  if (existing) {
    existing.name = validated.name;
    existing.factionId = validated.factionId;
    existing.factionName = validated.factionName;
    existing.coverId = payload.coverId || existing.coverId || validated.factionId;
    existing.updatedAt = now;
    existing.currentVersionId = version.id;
    existing.versions = [...existing.versions, version];
    record = existing;
  } else {
    record = {
      id: crypto.randomUUID(),
      ownerId,
      name: validated.name,
      factionId: validated.factionId,
      factionName: validated.factionName,
      format: "constructed",
      source: "constructed-editor",
      draftType: null,
      coverId: payload.coverId || validated.factionId,
      archived: false,
      featured: false,
      createdAt: now,
      updatedAt: now,
      currentVersionId: version.id,
      versions: [version],
      record: { wins: 0, losses: 0, draws: 0, recentMatchIds: [] }
    };
    library.decks.push(record);
  }
  library.activeConstructedDeckId = record.id;
  stats.deckLibrary = library;
  syncLegacyDeckPointers(stats);
  return { record, playableDeck: getSavedConstructedDeck(stats, null, { inspect: true }) };
}

function saveDraftDeckToLibrary(stats = {}, savedDraftDeck, ownerId = null) {
  const library = normalizeDeckLibrary(stats, ownerId);
  const version = makeDeckVersion(savedDraftDeck, "draft");
  const now = version.createdAt;
  const record = {
    id: crypto.randomUUID(),
    ownerId,
    name: savedDraftDeck.name,
    factionId: savedDraftDeck.factionId,
    factionName: savedDraftDeck.factionName,
    format: "draft",
    source: "draft",
    draftType: normalizeDraftType(savedDraftDeck.draftType),
    coverId: savedDraftDeck.factionId,
    archived: false,
    featured: false,
    createdAt: now,
    updatedAt: now,
    currentVersionId: version.id,
    versions: [version],
    record: { wins: 0, losses: 0, draws: 0, recentMatchIds: [] }
  };
  library.decks.push(record);
  library.activeDraftDeckIds[record.draftType] = record.id;
  stats.deckLibrary = library;
  syncLegacyDeckPointers(stats);
  return record;
}

function updateDeckLibraryRecord(stats = {}, deckId, patch = {}) {
  const library = normalizeDeckLibrary(stats);
  const record = library.decks.find((deck) => deck.id === deckId);
  if (!record) throw new Error("Deck not found.");
  const action = patch.action;
  if (action === "duplicate") {
    const version = getDeckRecordVersion(record);
    const duplicateVersion = makeDeckVersion(version, "duplicate");
    const now = duplicateVersion.createdAt;
    const duplicate = {
      ...clonePlain(record),
      id: crypto.randomUUID(),
      name: String(patch.name || `${record.name} Copy`).trim().slice(0, 80),
      source: "duplicate",
      archived: false,
      featured: false,
      createdAt: now,
      updatedAt: now,
      currentVersionId: duplicateVersion.id,
      versions: [duplicateVersion],
      record: { wins: 0, losses: 0, draws: 0, recentMatchIds: [] }
    };
    library.decks.push(duplicate);
    stats.deckLibrary = library;
    syncLegacyDeckPointers(stats);
    return duplicate;
  }
  if (action === "archive") {
    record.archived = true;
    record.featured = false;
  } else if (action === "restore") {
    record.archived = false;
  } else if (action === "activate") {
    if (record.archived) throw new Error("Restore this deck before activating it.");
    if (record.format === "constructed") library.activeConstructedDeckId = record.id;
    else library.activeDraftDeckIds[normalizeDraftType(record.draftType)] = record.id;
  } else if (action === "feature") {
    if (record.archived) throw new Error("Restore this deck before featuring it.");
    const featuredCount = library.decks.filter((deck) => deck.featured && !deck.archived && deck.id !== record.id).length;
    if (!record.featured && featuredCount >= 3) throw new Error("You can feature up to three decks.");
    record.featured = !record.featured;
  } else if (action === "rename") {
    const name = String(patch.name || "").trim().slice(0, 80);
    if (!name) throw new Error("Deck name is required.");
    record.name = name;
  } else {
    throw new Error("Unknown deck action.");
  }
  record.updatedAt = new Date().toISOString();
  stats.deckLibrary = library;
  syncLegacyDeckPointers(stats);
  return record;
}

function applyDeckResult(stats = {}, deckVersionId, result, matchId) {
  if (!deckVersionId || !["win", "loss", "draw"].includes(result)) return;
  const library = normalizeDeckLibrary(stats);
  const record = library.decks.find((deck) => deck.versions.some((version) => version.id === deckVersionId));
  if (!record) return;
  const field = result === "win" ? "wins" : result === "loss" ? "losses" : "draws";
  record.record[field] = (record.record[field] || 0) + 1;
  if (matchId) record.record.recentMatchIds = [matchId, ...(record.record.recentMatchIds || []).filter((id) => id !== matchId)].slice(0, 10);
  stats.deckLibrary = library;
}

function normalizeProgression(stats = {}) {
  const base = emptyProgression();
  const progression = stats.progression || {};
  const matchHistory = [...new Map((Array.isArray(progression.matchHistory) ? progression.matchHistory : [])
    .map((entry) => {
      const matchId = entry?.matchId || entry?.id || null;
      if (!matchId) return null;
      return [matchId, {
        matchId,
        recordVersion: Number(entry.recordVersion || 2),
        completedAt: entry.completedAt || null,
        deckVersionId: entry.deckVersionId || null
      }];
    })
    .filter(Boolean)).values()].slice(0, 30);
  const unlockedCardBacks = [...new Set([...(base.cosmetics.unlockedCardBacks || []), ...((progression.cosmetics || {}).unlockedCardBacks || [])])];
  if (Math.max(Number(stats.gamesPlayed || 0), matchHistory.length) >= 10 && !unlockedCardBacks.includes("arenaCircuit")) {
    unlockedCardBacks.push("arenaCircuit");
  }
  return {
    achievements: { ...base.achievements, ...(progression.achievements || {}) },
    campaign: { ...base.campaign, ...(progression.campaign || {}) },
    // Durable compatibility index only. These references intentionally do not
    // duplicate result, opponent, faction, life, or campaign facts from record v2.
    matchHistory,
    cosmetics: {
      ...base.cosmetics,
      ...(progression.cosmetics || {}),
      unlockedTitles: [...new Set([...(base.cosmetics.unlockedTitles || []), ...((progression.cosmetics || {}).unlockedTitles || [])])],
      unlockedCardBacks,
      selectedCardBack: unlockedCardBacks.includes(progression.cosmetics?.selectedCardBack) ? progression.cosmetics.selectedCardBack : "classic",
      unlockedFactionBadges: [...new Set([...(base.cosmetics.unlockedFactionBadges || []), ...((progression.cosmetics || {}).unlockedFactionBadges || [])])]
    }
  };
}

function progressionSummary(stats = {}) {
  const progression = normalizeProgression(stats);
  return {
    ...progression,
    definitions: PROGRESSION_COSMETICS
  };
}

function normalizeAccountAvatar(stats = {}, accountId = "") {
  const avatar = stats?.profile?.avatar;
  const revision = String(avatar?.revision || "");
  const mimeType = String(avatar?.mimeType || "");
  if (!accountId || !/^[a-f0-9]{20}$/i.test(revision) || !["image/webp", "image/jpeg", "image/png"].includes(mimeType)) return null;
  return {
    revision,
    mimeType,
    updatedAt: avatar.updatedAt || null,
    path: `/api/profiles/${encodeURIComponent(accountId)}/avatar?v=${encodeURIComponent(revision)}`
  };
}

function publicAccountProfile(account) {
  const progression = normalizeProgression(account?.stats || {});
  return {
    avatar: normalizeAccountAvatar(account?.stats || {}, account?.id),
    equipment: goldEconomy?.enabled && account?.id ? require("./cosmeticEquipment").selected(account, goldEconomy.accountGrants(account.id)) : {},
    cosmetics: {
      selectedCardBack: progression.cosmetics?.selectedCardBack || "classic"
    }
  };
}

function publicAccountStats(stats = {}) {
  if (!stats || typeof stats !== "object") return {};
  const { privateIdentity: _privateIdentity, ...publicStats } = stats;
  const profile = stats.profile && typeof stats.profile === "object" ? { ...stats.profile } : null;
  const economy = normalizeEconomy(stats);
  delete economy.purchaseReceipts;
  if (profile?.avatar && typeof profile.avatar === "object") {
    const { inlineData: _privatePortraitBytes, ...avatar } = profile.avatar;
    profile.avatar = avatar;
  }
  const { _accountRevision, operatorAudit: _privateOperatorAudit, ledgerProjection: _privateLedgerProjection, accountCommerce: _privateCommerce, equipment: _privateEquipment, ...visible } = publicStats;
  return profile ? { ...visible, profile, economy } : { ...visible, economy };
}

function normalizePrivateIdentity(stats = {}) {
  const stored = stats.privateIdentity && typeof stats.privateIdentity === "object" ? stats.privateIdentity : {};
  return {
    ...stored,
    email: isValidEmail(stored.email) ? normalizeEmail(stored.email) : "",
    authVersion: Math.max(1, Number(stored.authVersion) || 1)
  };
}

function economySummary(stats = {}) {
  const economy = normalizeEconomy(stats);
  delete economy.purchaseReceipts;
  return {
    ...economy,
    gameplayPackPrices: GAMEPLAY_PACK_PRICES,
    timetwisterProducts: TIMETWISTER_PRODUCTS,
    checkoutConfigured: Boolean(PACK_PURCHASE_URL)
  };
}

function publicAccount(account) {
  account = projectEconomyAccount(account);
  const stats = account.stats || {};
  normalizeDeckLibrary(stats, account.id);
  const economy = { ...economySummary(stats), ...(goldEconomy?.enabled ? goldEconomy.wallet(account) : {}) };
  const profile = publicAccountProfile(account), visible = publicAccountStats(stats);
  if (visible.deckLibrary) visible.deckLibrary = { ...visible.deckLibrary, decks: visible.deckLibrary.decks.map(deck => ({ ...deck, appearance: profile.equipment.deckBox })) };
  return {
    id: account.id,
    name: account.name,
    brandPreview: accountBrand(account),
    createdAt: account.createdAt,
    lastLoginAt: account.lastLoginAt || null,
    identity: { recoveryEmailConfigured: Boolean(normalizePrivateIdentity(stats).email) },
    profile,
    stats: { ...visible, economy },
    economy,
    progression: progressionSummary(stats),
    collection: collectionSummary(stats),
    events: normalizeEventProgress(stats)
  };
}

function publicFriend(account) {
  return {
    id: account.id,
    name: account.name,
    lastSeenAt: account.lastSeenAt || null,
    profile: publicAccountProfile(account)
  };
}

function publicFriendMessage(message) {
  return {
    id: message.id,
    fromId: message.fromId,
    fromName: message.fromName,
    toId: message.toId,
    toName: message.toName,
    text: message.text,
    createdAt: message.createdAt
  };
}

function issueAccountSession(account, now = Date.now()) {
  const authVersion = normalizePrivateIdentity(account.stats || {}).authVersion;
  return {
    token: signAuthPayload({ id: account.id, name: account.name, av: authVersion, iat: now, exp: now + ACCOUNT_SESSION_TTL_MS }),
    account: publicAccount(account)
  };
}

function isAccountSessionCurrent(account, payload) {
  return normalizePrivateIdentity(account?.stats || {}).authVersion === Math.max(1, Number(payload?.av) || 1);
}

function findAccountByName(store, name) {
  const key = accountNameKey(name);
  return store.accounts.find((account) => account.nameKey === key) || null;
}

function findAccountByEmail(accounts, email) {
  const key = normalizeEmail(email);
  return accounts.find((account) => normalizePrivateIdentity(account.stats || {}).email === key) || null;
}

async function listAccountRecords() {
  if (useSupabaseStore()) {
    return (await supabaseRequest("gauntlet_accounts?select=*")).map(accountFromSupabaseRow);
  }
  return loadAccountStore().accounts;
}

async function persistAccountIdentity(account) {
  if (useSupabaseStore()) {
    await patchSupabaseAccount(account.id, {
      stats: account.stats,
      password_salt: account.passwordSalt,
      password_hash: account.passwordHash,
      last_seen_at: new Date().toISOString()
    });
    return;
  }
  const store = loadAccountStore();
  const stored = store.accounts.find((entry) => entry.id === account.id);
  if (!stored) throw new Error("Account not found.");
  stored.stats = account.stats;
  stored.passwordSalt = account.passwordSalt;
  stored.passwordHash = account.passwordHash;
  stored.lastSeenAt = new Date().toISOString();
  saveAccountStore(store);
}

function useSupabaseStore() {
  return !!(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

async function supabaseRequest(pathname, options = {}) {
  const response = await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${pathname}`, {
    ...options,
    headers: {
      ...supabaseAdminAuthHeaders(),
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const message = data?.message || data?.error || `Supabase request failed (${response.status})`;
    const error = new Error(message);
    error.name = "SupabaseRequestError";
    error.status = response.status;
    error.code = data?.code || null;
    error.details = data?.details || null;
    error.hint = data?.hint || null;
    error.pathname = pathname;
    throw error;
  }
  return data;
}

function supabaseAdminAuthHeaders(apiKey = SUPABASE_SERVICE_ROLE_KEY) {
  const normalized = String(apiKey || "").trim();
  if (!normalized) return {};
  return {
    apikey: normalized,
    ...(!normalized.startsWith("sb_secret_") ? { Authorization: `Bearer ${normalized}` } : {})
  };
}

async function supabaseStorageRequest(pathname, options = {}) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Supabase Storage is not configured.");
  const response = await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/storage/v1/${pathname}`, {
    signal: options.signal || AbortSignal.timeout(30000),
    redirect: "error",
    method: options.method || "GET",
    headers: {
      ...supabaseStorageAuthHeaders(),
      ...(options.headers || {})
    },
    body: options.body
  });
  if (options.notFound && response.status === 404) return null;
  if (!response.ok) {
    let detail = null;
    try { detail = await response.json(); } catch { detail = null; }
    const error = new Error(detail?.message || detail?.error || `Supabase Storage request failed (${response.status}).`);
    error.status = response.status;
    error.code = detail?.errorCode || detail?.statusCode || null;
    throw error;
  }
  if (options.raw) {
    const bytes = await response.arrayBuffer();
    return Buffer.from(bytes);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function supabaseStorageAuthHeaders(apiKey = SUPABASE_SERVICE_ROLE_KEY) {
  const normalized = String(apiKey || "").trim();
  if (!normalized) return {};
  // Supabase's Storage client uses the backend key as both the project API key
  // and the bearer token. This differs from Edge Functions, where opaque
  // sb_secret_* keys must not be sent as bearer tokens.
  return {
    apikey: normalized,
    Authorization: `Bearer ${normalized}`
  };
}

let accountAvatarBucketReady = false;

function detectAccountAvatarMimeType(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 12) return "";
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return "";
}

function accountAvatarExtension(mimeType) {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/jpeg") return "jpg";
  return "webp";
}

function accountAvatarObjectKey(accountId, avatar) {
  return `${accountId}/${avatar.revision}.${accountAvatarExtension(avatar.mimeType)}`;
}

function accountAvatarUploadHeaders(mimeType) {
  return {
    "Content-Type": mimeType,
    // Match @supabase/storage-js: raw uploads use a single max-age directive.
    "Cache-Control": "max-age=31536000",
    "x-upsert": "false"
  };
}

function encodedStorageObjectPath(bucket, objectKey, authenticated = false) {
  const prefix = authenticated ? "object/authenticated" : "object";
  return `${prefix}/${encodeURIComponent(bucket)}/${objectKey.split("/").map(encodeURIComponent).join("/")}`;
}

async function ensureAccountAvatarBucket() {
  if (accountAvatarBucketReady || !useSupabaseStore()) return;
  const existing = await supabaseStorageRequest(`bucket/${encodeURIComponent(ACCOUNT_AVATAR_BUCKET)}`, { notFound: true });
  if (!existing) {
    try {
      await supabaseStorageRequest("bucket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: ACCOUNT_AVATAR_BUCKET,
          name: ACCOUNT_AVATAR_BUCKET,
          public: false,
          file_size_limit: ACCOUNT_AVATAR_MAX_BYTES,
          allowed_mime_types: ["image/webp", "image/jpeg", "image/png"]
        })
      });
    } catch (error) {
      if (![400, 409].includes(Number(error.status))) throw error;
      const concurrent = await supabaseStorageRequest(`bucket/${encodeURIComponent(ACCOUNT_AVATAR_BUCKET)}`, { notFound: true });
      if (!concurrent) throw error;
    }
  } else if (existing.public !== false) {
    throw new Error(`Profile image bucket ${ACCOUNT_AVATAR_BUCKET} must be private.`);
  }
  accountAvatarBucketReady = true;
}

async function getAccountAvatarStorageStatus() {
  if (!useSupabaseStore()) return { mode: "local-json", available: true };
  try {
    await ensureAccountAvatarBucket();
    return { mode: "supabase-storage", available: true, bucket: ACCOUNT_AVATAR_BUCKET };
  } catch (error) {
    console.error("[Profiles] Profile image storage probe failed", {
      status: Number(error?.status) || null,
      code: error?.code || null,
      message: error?.message || "Unknown profile image storage error"
    });
    return {
      mode: "account-jsonb-fallback",
      available: true,
      primaryAvailable: false,
      primaryCode: error?.code || (error?.status ? `HTTP_${error.status}` : "STORAGE_UNAVAILABLE")
    };
  }
}

function inlineAccountAvatarRecord(avatar, bytes) {
  return { ...avatar, inlineData: bytes.toString("base64") };
}

function readInlineAccountAvatar(stats, avatar) {
  const stored = stats?.profile?.avatar;
  if (!stored || stored.revision !== avatar.revision || stored.mimeType !== avatar.mimeType) return null;
  const encoded = String(stored.inlineData || "");
  if (!encoded || encoded.length > Math.ceil(ACCOUNT_AVATAR_MAX_BYTES / 3) * 4 + 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return null;
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length < 128 || bytes.length > ACCOUNT_AVATAR_MAX_BYTES) return null;
  if (Number(stored.byteSize || 0) !== bytes.length || detectAccountAvatarMimeType(bytes) !== avatar.mimeType) return null;
  return bytes;
}

async function persistAccountAvatar(accountId, avatar, bytes) {
  try {
    await writeAccountAvatar(accountId, avatar, bytes);
    return avatar;
  } catch (error) {
    if (!useSupabaseStore()) throw error;
    console.warn("[Profiles] Supabase Storage unavailable; using private account-record portrait fallback", {
      accountId,
      status: Number(error?.status) || null,
      code: error?.code || null
    });
    return inlineAccountAvatarRecord(avatar, bytes);
  }
}

async function writeAccountAvatar(accountId, avatar, bytes) {
  const objectKey = accountAvatarObjectKey(accountId, avatar);
  if (useSupabaseStore()) {
    await ensureAccountAvatarBucket();
    try {
      await supabaseStorageRequest(encodedStorageObjectPath(ACCOUNT_AVATAR_BUCKET, objectKey), {
        method: "POST",
        headers: accountAvatarUploadHeaders(avatar.mimeType),
        body: bytes,
        raw: true
      });
    } catch (error) {
      if (![400, 409].includes(Number(error.status))) throw error;
      const existing = await supabaseStorageRequest(encodedStorageObjectPath(ACCOUNT_AVATAR_BUCKET, objectKey, true), { raw: true, notFound: true });
      if (!existing || !existing.equals(bytes)) throw error;
    }
    return;
  }
  const target = path.join(ACCOUNT_AVATAR_DATA_DIR, ...objectKey.split("/"));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
}

async function readAccountAvatar(accountId, avatar, stats = {}) {
  const inlineBytes = readInlineAccountAvatar(stats, avatar);
  if (inlineBytes) return inlineBytes;
  const objectKey = accountAvatarObjectKey(accountId, avatar);
  if (useSupabaseStore()) {
    await ensureAccountAvatarBucket();
    return supabaseStorageRequest(encodedStorageObjectPath(ACCOUNT_AVATAR_BUCKET, objectKey, true), { raw: true, notFound: true });
  }
  const target = path.join(ACCOUNT_AVATAR_DATA_DIR, ...objectKey.split("/"));
  return fs.existsSync(target) ? fs.readFileSync(target) : null;
}

function getPublicDeckShowcase(deck) {
  if (deck.format !== "constructed") return {};
  const version = getDeckRecordVersion(deck) || {};
  const cards = expandConstructedCardQuantities(version.gameplayCardQuantities || version.cardQuantities || {}, deck.factionId, version.cardSuitChoices, version.collectorVariantSelections);
  const frontCardSlot = normalizeFrontCardSlot(version.frontCardSlot)
    || cards.map((card) => `${card.value}:${card.suit}`).sort((left, right) => {
      const [leftValue, leftSuit] = left.split(":");
      const [rightValue, rightSuit] = right.split(":");
      return Number(leftValue) - Number(rightValue) || DRAFT_CARD_SUITS.indexOf(leftSuit) - DRAFT_CARD_SUITS.indexOf(rightSuit);
    })[0] || "14:spades";
  const [value, suit] = frontCardSlot.split(":");
  return {
    deckBoxId: normalizeDeckBoxId(version.deckBoxId),
    frontCardSlot,
    frontCard: cards.find((card) => Number(card.value) === Number(value) && card.suit === suit) || { value: Number(value), suit }
  };
}

function getPublicDeckFeaturedArt(deck, limit = 3) {
  const versions = Array.isArray(deck?.versions) ? deck.versions : [];
  const version = versions.find((entry) => entry.id === deck.currentVersionId) || versions[versions.length - 1] || deck || {};
  const quantities = version.gameplayCardQuantities || version.cardQuantities || {};
  const ids = Object.entries(quantities).filter(([, count]) => Number(count || 0) > 0).map(([id]) => id);
  if (ids.length === 0 && Array.isArray(version.cards)) {
    ids.push(...version.cards.map((card) => card?.gameplayCardId || card?.definitionId || card?.id).filter(Boolean));
  }
  return [...new Set(ids.map((id) => getCollectorVariantById(`${id}:standard`)?.art).filter(Boolean))].slice(0, limit);
}

function buildPublicPlayerProfile(account, matchRecords = [], options = {}) {
  const stats = account?.stats || {};
  const appearance = publicAccountProfile(account);
  const library = normalizeDeckLibrary(stats, account?.id);
  const ranked = {
    wins: Number(stats.rankedGamesWon || 0),
    losses: Number(stats.rankedGamesLost || 0),
    draws: Number(stats.rankedGamesDrawn || 0)
  };
  ranked.gamesPlayed = ranked.wins + ranked.losses + ranked.draws;
  ranked.winRate = ranked.wins + ranked.losses > 0 ? Math.round((ranked.wins / (ranked.wins + ranked.losses)) * 1000) / 10 : 0;
  const all = {
    wins: Number(stats.gamesWon || 0),
    losses: Number(stats.gamesLost || 0),
    draws: Number(stats.gamesDrawn || 0)
  };
  all.gamesPlayed = all.wins + all.losses + all.draws;
  all.winRate = all.wins + all.losses > 0 ? Math.round((all.wins / (all.wins + all.losses)) * 1000) / 10 : 0;

  const factionRecords = {};
  const verifiedAll = { wins: 0, losses: 0, draws: 0 };
  const verifiedRanked = { wins: 0, losses: 0, draws: 0 };
  let largestAttack = null;
  let totalDamageDealt = 0;
  let totalDamagePrevented = 0;
  for (const record of matchRecords) {
    const participant = record.participants?.find((entry) => entry.accountId === account.id);
    if (!participant) continue;
    const factionId = participant.faction?.id || "basic";
    factionRecords[factionId] = factionRecords[factionId] || {
      factionId,
      factionName: participant.faction?.name || factionId,
      wins: 0,
      losses: 0,
      draws: 0
    };
    const resultField = participant.result === "win" ? "wins" : participant.result === "loss" ? "losses" : participant.result === "draw" ? "draws" : null;
    if (resultField) {
      factionRecords[factionId][resultField] += 1;
      verifiedAll[resultField] += 1;
      if (record.ranked) verifiedRanked[resultField] += 1;
    }
    const playerCombat = record.combatStats?.byPlayer?.[String(participant.playerNum)] || {};
    totalDamageDealt += Number(playerCombat.damageDealt || 0);
    totalDamagePrevented += Number(playerCombat.damagePrevented || 0);
    if (record.notableMoments?.largestAttack?.playerNum === participant.playerNum) {
      const candidate = { ...record.notableMoments.largestAttack, matchId: record.matchId };
      if (!largestAttack || candidate.value > largestAttack.value) largestAttack = candidate;
    }
  }

  const progression = normalizeProgression(stats);
  const cosmetics = progression.cosmetics || {};
  for (const record of [verifiedAll, verifiedRanked]) {
    record.gamesPlayed = record.wins + record.losses + record.draws;
    record.winRate = record.wins + record.losses > 0 ? Math.round((record.wins / (record.wins + record.losses)) * 1000) / 10 : 0;
  }
  const resolvedAll = all.gamesPlayed === 0 && verifiedAll.gamesPlayed > 0 ? verifiedAll : all;
  const resolvedRanked = ranked.gamesPlayed === 0 && verifiedRanked.gamesPlayed > 0 ? verifiedRanked : ranked;
  const publicCampaigns = getPublicGameContent().campaigns || {};
  const campaignRecords = Object.entries(publicCampaigns).map(([factionId, campaign]) => {
    const completedChapterIds = [...new Set(progression.campaign?.[factionId] || [])];
    return {
      factionId,
      factionName: campaign.factionName,
      title: campaign.commanderName,
      pitch: campaign.pitch,
      coverImage: campaign.coverImage,
      completed: (campaign.chapters || []).filter(chapter => completedChapterIds.includes(chapter.id)).length,
      historicalCompleted: completedChapterIds.length,
      total: campaign.chapters?.length || 0
    };
  });
  const selectedTitle = cosmetics.selectedTitle || "recruit";
  const selectedFactionBadge = cosmetics.selectedFactionBadge || "none";
  const selectedCardBack = cosmetics.selectedCardBack || "classic";
  return {
    profileVersion: 2,
    accountId: account.id,
    displayName: account.name,
    memberSince: account.createdAt,
    lastSeenAt: account.lastSeenAt || null,
    avatar: appearance.avatar,
    equipment: appearance.equipment,
    identity: {
      selectedTitle,
      selectedTitleName: appearance.equipment.title?.name || PROGRESSION_COSMETICS.titles[selectedTitle]?.name || selectedTitle,
      selectedFactionBadge,
      selectedFactionBadgeName: PROGRESSION_COSMETICS.factionBadges[selectedFactionBadge]?.name || selectedFactionBadge,
      selectedCardBack,
      selectedCardBackName: PROGRESSION_COSMETICS.cardBacks[selectedCardBack]?.name || selectedCardBack
    },
    competitiveRecord: {
      ranked: resolvedRanked,
      all: resolvedAll,
      activeSeason: buildSeasonProfile(stats, options.seasonStanding || null, options.season || ACTIVE_SEASON)
    },
    verifiedMatchCount: matchRecords.length,
    factionRecords: Object.values(factionRecords).sort((a, b) => b.wins - a.wins || a.factionName.localeCompare(b.factionName)),
    notableStats: { largestAttack, totalDamageDealt, totalDamagePrevented },
    achievements: Object.values(progression.achievements || {}).map((achievement) => ({
      id: achievement.id,
      name: achievement.name,
      description: achievement.description,
      unlockedAt: achievement.unlockedAt
    })),
    campaignRecords,
    featuredDecks: library.decks.filter((deck) => deck.featured && !deck.archived).slice(0, 3).map((deck) => ({
      appearance: appearance.equipment.deckBox,
      id: deck.id,
      name: deck.name,
      factionId: deck.factionId,
      factionName: deck.factionName,
      format: deck.format,
      draftType: deck.draftType,
      coverId: deck.coverId,
      currentVersionId: deck.currentVersionId,
      featuredArt: getPublicDeckFeaturedArt(deck),
      ...getPublicDeckShowcase(deck),
      updatedAt: deck.updatedAt,
      record: clonePlain(deck.record || { wins: 0, losses: 0, draws: 0, recentMatchIds: [] })
    })),
    recentMatches: matchRecords.slice(0, 12).map((record) => ({
      ...publicMatchSummary(record, { accountId: account.id }),
      replay: replayAvailability(record, publicMatchStorageStatus())
    })),
    unavailableMatchReferences: normalizeProgression(stats).matchHistory
      .filter((reference) => !matchRecords.some((record) => record.matchId === reference.matchId))
      .slice(0, 12)
  };
}

function normalizeFriendChallenges(stats = {}, now = Date.now()) {
  const challenges = Array.isArray(stats.friendChallenges) ? stats.friendChallenges : [];
  const normalized = challenges
    .filter((challenge) => challenge?.id && challenge?.roomCode && challenge?.fromId && challenge?.toId)
    .map((challenge) => {
      const next = { ...challenge };
      if (next.status === "pending" && Date.parse(next.expiresAt || 0) <= now) next.status = "expired";
      return next;
    })
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 30);
  stats.friendChallenges = normalized;
  return normalized;
}

function publicFriendChallenge(challenge) {
  return {
    id: challenge.id,
    fromId: challenge.fromId,
    fromName: challenge.fromName,
    toId: challenge.toId,
    toName: challenge.toName,
    roomCode: challenge.roomCode,
    mode: challenge.mode || "factions",
    bestOf: challenge.bestOf === 3 ? 3 : 1,
    status: challenge.status,
    createdAt: challenge.createdAt,
    expiresAt: challenge.expiresAt,
    respondedAt: challenge.respondedAt || null
  };
}

function addFriendChallenge(stats = {}, challenge) {
  const challenges = normalizeFriendChallenges(stats).filter((entry) => entry.id !== challenge.id);
  stats.friendChallenges = [clonePlain(challenge), ...challenges].slice(0, 30);
  return challenge;
}

function setFriendChallengeStatus(stats = {}, challengeId, status, respondedAt = new Date().toISOString()) {
  const challenge = normalizeFriendChallenges(stats).find((entry) => entry.id === challengeId);
  if (!challenge) return null;
  challenge.status = status;
  challenge.respondedAt = respondedAt;
  return challenge;
}

function matchRecordToSupabaseRow(record) {
  return {
    id: record.matchId,
    series_id: record.seriesId,
    mode: record.mode,
    rules_version: record.rulesVersion,
    content_version: record.contentVersion,
    ranked: record.ranked,
    started_at: record.startedAt,
    completed_at: record.completedAt,
    completion_reason: record.completionReason,
    winner_player_num: record.winnerPlayerNum,
    participant_account_ids: record.participants.map((participant) => participant.accountId).filter(Boolean),
    record
  };
}

async function persistMatchRecord(record, options = {}) {
  if (record?.completion?.status === "finalized") {
    options.archive = await matchArchive.store(record);
  }
  return matchPersistence.persist(record, options);
}

async function findMatchRecordById(matchId) {
  const archived = await matchArchive.findById(matchId);
  if (archived) return archived.record;
  return matchPersistence.findById(matchId);
}

async function findPublishedMatchRecordById(matchId) {
  if (hasPendingMatchResult(matchId)) return null;
  const record = await findMatchRecordById(matchId);
  return hasPendingMatchResult(matchId) ? null : record;
}

async function findDeferredMatchRecord(matchId) {
  const journalRead = matchPersistence.findById(matchId).then((record) => ({ record }), (error) => ({ error }));
  const archived = await matchArchive.findById(matchId);
  if (archived) return archived.record;
  const journal = await journalRead;
  if (journal.error) throw journal.error;
  return journal.record;
}

async function findDeferredSettlement(matchId) {
  const archiveRead = matchArchive.findById(matchId)
    .then((archived) => ({ archived }), (error) => ({ error }));
  const preferred = await matchPersistence.findPreferredSettlement(matchId);
  if (!preferred.available) return { preferred, archived: null };
  const result = await archiveRead;
  const alreadyCommitted = preferred.record?.completion?.status === "finalized";
  if (result.error && !alreadyCommitted) throw result.error;
  const archive = matchArchive.status();
  if (!alreadyCommitted && (!archive.available || !archive.durable)) {
    return { preferred: { available: false, record: null }, archived: result.archived?.record || null };
  }
  // Preserve any verified copy for conflict checks. A finalized SQL result
  // also lets the archive stage recover after a missing object or failed read.
  return { preferred, archived: result.archived?.record || null };
}

async function findCommittedCompletionRecord(matchId) {
  const stored = await matchPersistence.findById(matchId);
  // The preferred finalization transaction applies the very same validated
  // record and its account consequences. Standalone imports and older recovery
  // flows can still have a verified archive without a finalized journal row.
  if (stored?.recordVersion === 2 && stored.completion?.status === "finalized"
    && String(stored.matchId).toLowerCase() === matchId) return stored;
  const archived = await matchArchive.findById(matchId);
  return archived?.record || stored;
}

const committedReadRequests = new Map();
const STANDINGS_READ = "standings";
const COMMITTED_ACCOUNT_COLUMNS = "id,name,stats";
const COMMITTED_STANDINGS_COLUMNS = [
  "id", "name", "stats->seasons",
  "stats->rankedGamesPlayed", "stats->rankedGamesWon", "stats->rankedGamesLost", "stats->rankedGamesDrawn",
  "stats->gamesPlayed", "stats->gamesWon", "stats->gamesLost", "stats->gamesDrawn",
  "stats->privateIdentity->authVersion", "stats->collection->packCredits"
].join(",");

function shareCommittedRead(key, load) {
  const existing = committedReadRequests.get(key);
  if (existing) return existing;

  const pending = load().finally(() => {
    if (committedReadRequests.get(key) === pending) committedReadRequests.delete(key);
  });
  committedReadRequests.set(key, pending);
  return pending;
}

function readCommittedStandingsAccounts() {
  if (!useSupabaseStore()) return require("./accountStore").read(ACCOUNT_DATA_FILE).accounts;
  return shareCommittedRead(STANDINGS_READ, async () => {
    const rows = await supabaseRequest(`gauntlet_accounts?select=${COMMITTED_STANDINGS_COLUMNS}`);
    return rows.map(({ id, name, authVersion, packCredits, ...stats }) => ({
      id, name, stats: { ...stats, privateIdentity: { authVersion }, collection: { packCredits } }
    }));
  });
}

async function readCommittedCompletionAccount(accountId) {
  if (!useSupabaseStore()) {
    return require("./accountStore").read(ACCOUNT_DATA_FILE).accounts.find((account) => account.id === accountId) || null;
  }
  const rows = await supabaseRequest(`gauntlet_accounts?id=eq.${encodeURIComponent(accountId)}&select=${COMMITTED_ACCOUNT_COLUMNS}`);
  return rows?.[0] || null;
}

function accountWithCurrentSession(account, session) {
  return account && session && account.id === session.id && isAccountSessionCurrent(account, session) ? account : null;
}

async function listMatchRecordsByAccount(accountId, limit = 30) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 30, 100));
  const archiveIndexes = await matchArchive.list({ accountId, limit: safeLimit });
  const archived = (await Promise.all(archiveIndexes.map((entry) => matchArchive.findById(entry.matchId))))
    .filter(Boolean)
    .map((entry) => entry.record);
  const mode = await matchPersistence.getMode();
  let indexedMatchIds = [];
  if (mode === "compatibility") {
    const account = await findSupabaseAccountById(accountId);
    indexedMatchIds = normalizeProgression(account?.stats || {}).matchHistory.map((entry) => entry.matchId || entry.id);
  }
  const legacyRecords = await matchPersistence.listByAccount(accountId, safeLimit, indexedMatchIds);
  const recordsById = new Map([...legacyRecords, ...archived].filter(Boolean).map((record) => [record.matchId, record]));
  return [...recordsById.values()]
    .filter((record) => (!record.completion || record.completion.status === "finalized")
      && !hasPendingMatchResult(record.matchId))
    .sort((left, right) => Date.parse(right.completedAt || 0) - Date.parse(left.completedAt || 0))
    .slice(0, safeLimit);
}

async function commitCompatibilityAccountApplications(_matchId, accountApplications = []) {
  for (const application of accountApplications) {
    await recordAccountGameResult(application.accountId, application.result, {
      ...(application.context || {}),
      compatibilityPersistence: true,
      deferPersistence: false
    });
  }
}

const matchPersistence = createMatchPersistence({
  useSupabaseStore,
  supabaseRequest,
  localStore: localMatchStore,
  toPreferredRow: matchRecordToSupabaseRow,
  commitCompatibilityApplications: commitCompatibilityAccountApplications
});

function publicMatchStorageStatus() {
  const { mode, capabilities } = matchPersistence.status();
  const archive = matchArchive.status();
  const archiveDurable = archive.available && archive.durable;
  return {
    mode: archiveDurable ? "canonical-json-archive" : mode,
    legacyMode: mode,
    archive,
    capabilities: archiveDurable ? {
      ...capabilities,
      completeRecordV2: "durable",
      publicRecordAfterProcessReplacement: true,
      completionAfterProcessReplacement: true,
      auditHistoryAfterProcessReplacement: true,
      canonicalJsonArchive: "durable",
      archiveIntegrityVerification: true
    } : { ...capabilities, canonicalJsonArchive: "unavailable", archiveIntegrityVerification: false }
  };
}

function getNextCampaignMission(account, factionId, chapterId, result, setup = encounterDefaults[chapterId]) {
  if (result !== "win" || !factionId || !chapterId) return null;
  if (setup && setup.winRoute !== "first-uncompleted") throw new Error("Unsupported encounter routing policy.");
  const chapters = activeCampaignChapters(factionId);
  const completed = account?.progression?.campaign?.[factionId]
    || normalizeProgression(account?.stats || {}).campaign[factionId]
    || [];
  const next = chapters.find((chapter) => !completed.includes(chapter.id));
  if (!next) return { status: "complete", factionId, chapterId: null, title: "Campaign complete" };
  const enriched = getCampaignChapter(factionId, next.id);
  return {
    status: "available",
    factionId,
    chapterId: next.id,
    title: enriched?.title || next.title,
    opponentName: enriched?.opponentName || next.opponentName,
    chapterNumber: chapters.findIndex((entry) => entry.id === next.id) + 1
  };
}

async function commitAccountConsequence(consequence) {
  const storageMode = await matchPersistence.getMode();
  return recordAccountGameResult(consequence.accountId, consequence.result, {
    ...consequence.context,
    compatibilityPersistence: useSupabaseStore() && storageMode !== "preferred",
    deferPersistence: false
  });
}

async function applyFinalizedMatchEffects(record) {
  try { paraRuntime?.settle(record); }
  catch (error) { paraRuntime.failed(record.matchId, error); }
  try { goldEconomy?.ingest(record); }
  catch (error) { try { goldEconomy.failed(record.matchId, error); } catch { console.error("Gold evidence audit unavailable; canonical match remains finalized."); } }
}

const finalizeCompletedMatch = createFinalizeCompletedMatch({
  findMatchRecord: findMatchRecordById,
  findDeferredMatchRecord,
  findDeferredSettlement,
  readPreferredSettlement: (matchId) => matchPersistence.findPreferredSettlement(matchId),
  persistDeferredSettlement: (record, options) => {
    createArtifact(record);
    return matchPersistence.persistPreferredSettlement(record, options);
  },
  persistMatchRecord,
  applyAccountConsequence: commitAccountConsequence,
  // Preparing facts does not mutate account state.
  prepareAccountConsequence: (consequence, { includeAccountProjection = true } = {}) => recordAccountGameResult(
    consequence.accountId,
    consequence.result,
    { ...consequence.context, deferPersistence: true, includeAccountProjection }
  ),
  recoverFinalizedConsequences: async ({ consequences }) => {
    for (const consequence of consequences) await commitAccountConsequence(consequence);
  },
  onFinalized: applyFinalizedMatchEffects,
  buildEnvelope: buildCompletionEnvelope,
  buildNextMission: async ({ account, factionId, chapterId, result, setup }) => getNextCampaignMission(account, factionId, chapterId, result, setup)
});

async function loadFactionStatsStore() {
  if (!useSupabaseStore()) return loadLocalFactionStatsStore();
  const rows = await supabaseRequest("gauntlet_faction_stats?id=eq.global&select=data");
  return {
    ...emptyFactionStatsStore(),
    ...(rows?.[0]?.data || {})
  };
}

async function saveFactionStatsStore(store) {
  const nextStore = {
    ...emptyFactionStatsStore(),
    ...store,
    factions: store.factions || {},
    matchups: store.matchups || {},
    updatedAt: new Date().toISOString()
  };
  if (useSupabaseStore()) {
    await supabaseRequest("gauntlet_faction_stats?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([{ id: "global", data: nextStore, updated_at: nextStore.updatedAt }])
    });
    return nextStore;
  }
  saveLocalFactionStatsStore(nextStore);
  return nextStore;
}

function accountFromSupabaseRow(row) {
  if (!row) return null;
  return projectEconomyAccount({
    id: row.id,
    name: row.name,
    nameKey: row.name_key,
    passwordSalt: row.password_salt,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
    lastSeenAt: row.last_seen_at,
    stats: row.stats || {}
  });
}

async function findSupabaseAccountByName(name) {
  const rows = await supabaseRequest(`gauntlet_accounts?name_key=eq.${encodeURIComponent(accountNameKey(name))}&select=*`);
  return accountFromSupabaseRow(rows?.[0]);
}

async function findSupabaseAccountById(id) {
  if (!id) return null;
  const rows = await supabaseRequest(`gauntlet_accounts?id=eq.${encodeURIComponent(id)}&select=*`);
  return accountFromSupabaseRow(rows?.[0]);
}

async function patchSupabaseAccount(id, patch) {
  await supabaseRequest(`gauntlet_accounts?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(patch)
  });
  if (patch.stats) committedReadRequests.delete(STANDINGS_READ);
}

async function getAccountFromToken(token) {
  const payload = verifyAuthToken(token);
  if (!payload) return null;
  if (useSupabaseStore()) {
    const account = await findSupabaseAccountById(payload.id);
    return account && isAccountSessionCurrent(account, payload) ? publicAccount(account) : null;
  }

  const store = loadAccountStore();
  const account = store.accounts.find((entry) => entry.id === payload.id);
  if (!account || !isAccountSessionCurrent(account, payload)) return null;
  return publicAccount(account);
}

async function getAccountRecordFromToken(token) {
  const payload = verifyAuthToken(token);
  if (!payload) return null;
  if (useSupabaseStore()) {
    const account = await findSupabaseAccountById(payload.id);
    return account && isAccountSessionCurrent(account, payload) ? account : null;
  }

  const store = loadAccountStore();
  const account = store.accounts.find((entry) => entry.id === payload.id) || null;
  return account && isAccountSessionCurrent(account, payload) ? account : null;
}

async function getAccountStatsById(accountId) {
  if (!accountId) return {};
  if (useSupabaseStore()) return (await findSupabaseAccountById(accountId))?.stats || {};
  return loadAccountStore().accounts.find((entry) => entry.id === accountId)?.stats || {};
}

async function requireAccountRecord(req, res) {
  const authHeader = req.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const payload = verifyAuthToken(token);
  if (!payload) {
    logAuthFailure("session_rejected", req, { reason: "invalid_or_expired" });
    res.status(401).json({ error: "Not signed in." });
    return null;
  }

  if (useSupabaseStore()) {
    const account = await findSupabaseAccountById(payload.id);
    if (!account || !isAccountSessionCurrent(account, payload)) {
      res.status(401).json({ error: "Not signed in." });
      return null;
    }
    return { source: "supabase", account };
  }

  const store = loadAccountStore();
  const account = store.accounts.find((entry) => entry.id === payload.id);
  if (!account || !isAccountSessionCurrent(account, payload)) {
    res.status(401).json({ error: "Not signed in." });
    return null;
  }

  account.friends = Array.isArray(account.friends) ? account.friends : [];
  account.messages = Array.isArray(account.messages) ? account.messages : [];
  return { source: "local", store, account };
}

async function persistAccountContext(context, stats) {
  const now = new Date().toISOString();
  if (context.source === "supabase") {
    await patchSupabaseAccount(context.account.id, { stats, last_seen_at: now });
    return findSupabaseAccountById(context.account.id);
  }
  context.account.stats = stats;
  context.account.lastSeenAt = now;
  saveAccountStore(context.store);
  return context.account;
}

function getLocalFriendPayload(store, account) {
  const friendIds = new Set(Array.isArray(account.friends) ? account.friends : []);
  const friends = store.accounts
    .filter((entry) => friendIds.has(entry.id))
    .map(publicFriend)
    .sort((a, b) => a.name.localeCompare(b.name));
  const messages = (account.messages || [])
    .map(publicFriendMessage)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const challenges = normalizeFriendChallenges(account.stats || {}).map(publicFriendChallenge);
  return { friends, messages, challenges };
}

async function getSupabaseFriendPayload(account) {
  const friendRows = await supabaseRequest(`gauntlet_friends?account_id=eq.${encodeURIComponent(account.id)}&select=friend_id`);
  const friendIds = friendRows.map((row) => row.friend_id);
  const friends = friendIds.length > 0
    ? (await supabaseRequest(`gauntlet_accounts?id=in.(${friendIds.join(",")})&select=id,name,last_seen_at`))
        .map(accountFromSupabaseRow)
        .map(publicFriend)
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];

  const messageRows = await supabaseRequest(`gauntlet_friend_messages?or=(from_id.eq.${encodeURIComponent(account.id)},to_id.eq.${encodeURIComponent(account.id)})&select=*&order=created_at.asc`);
  const participantIds = [...new Set(messageRows.flatMap((message) => [message.from_id, message.to_id]))];
  const participantRows = participantIds.length > 0
    ? await supabaseRequest(`gauntlet_accounts?id=in.(${participantIds.join(",")})&select=id,name`)
    : [];
  const namesById = new Map(participantRows.map((row) => [row.id, row.name]));
  const messages = messageRows.map((message) => publicFriendMessage({
    id: message.id,
    fromId: message.from_id,
    fromName: namesById.get(message.from_id) || "Unknown",
    toId: message.to_id,
    toName: namesById.get(message.to_id) || "Unknown",
    text: message.text,
    createdAt: message.created_at
  }));

  const challenges = normalizeFriendChallenges(account.stats || {}).map(publicFriendChallenge);
  return { friends, messages, challenges };
}

async function getFriendPayload(context) {
  if (context.source === "supabase") return getSupabaseFriendPayload(context.account);
  return getLocalFriendPayload(context.store, context.account);
}

async function persistFriendChallenge(challenge) {
  if (useSupabaseStore()) {
    const [sender, recipient] = await Promise.all([
      findSupabaseAccountById(challenge.fromId),
      findSupabaseAccountById(challenge.toId)
    ]);
    if (!sender || !recipient) throw new Error("Friend account not found.");
    const senderStats = sender.stats || {};
    const recipientStats = recipient.stats || {};
    addFriendChallenge(senderStats, challenge);
    addFriendChallenge(recipientStats, challenge);
    await Promise.all([
      patchSupabaseAccount(sender.id, { stats: senderStats }),
      patchSupabaseAccount(recipient.id, { stats: recipientStats })
    ]);
    return challenge;
  }

  const store = loadAccountStore();
  const sender = store.accounts.find((account) => account.id === challenge.fromId);
  const recipient = store.accounts.find((account) => account.id === challenge.toId);
  if (!sender || !recipient) throw new Error("Friend account not found.");
  sender.stats = sender.stats || {};
  recipient.stats = recipient.stats || {};
  addFriendChallenge(sender.stats, challenge);
  addFriendChallenge(recipient.stats, challenge);
  saveAccountStore(store);
  return challenge;
}

async function updateFriendChallengeStatus(challengeId, actorId, status) {
  const allowedStatuses = new Set(["accepted", "declined", "cancelled"]);
  if (!allowedStatuses.has(status)) throw new Error("Unknown challenge response.");
  const respondedAt = new Date().toISOString();

  if (useSupabaseStore()) {
    const actor = await findSupabaseAccountById(actorId);
    const challenge = normalizeFriendChallenges(actor?.stats || {}).find((entry) => entry.id === challengeId);
    if (!challenge || challenge.status !== "pending") throw new Error("That challenge is no longer available.");
    if (status === "cancelled" ? challenge.fromId !== actorId : challenge.toId !== actorId) throw new Error("That challenge is not yours to update.");
    const [sender, recipient] = await Promise.all([
      findSupabaseAccountById(challenge.fromId),
      findSupabaseAccountById(challenge.toId)
    ]);
    for (const account of [sender, recipient]) {
      if (!account) continue;
      account.stats = account.stats || {};
      setFriendChallengeStatus(account.stats, challengeId, status, respondedAt);
    }
    await Promise.all([sender, recipient].filter(Boolean).map((account) => patchSupabaseAccount(account.id, { stats: account.stats })));
    return { ...challenge, status, respondedAt };
  }

  const store = loadAccountStore();
  const actor = store.accounts.find((account) => account.id === actorId);
  const challenge = normalizeFriendChallenges(actor?.stats || {}).find((entry) => entry.id === challengeId);
  if (!challenge || challenge.status !== "pending") throw new Error("That challenge is no longer available.");
  if (status === "cancelled" ? challenge.fromId !== actorId : challenge.toId !== actorId) throw new Error("That challenge is not yours to update.");
  for (const account of store.accounts.filter((entry) => entry.id === challenge.fromId || entry.id === challenge.toId)) {
    account.stats = account.stats || {};
    setFriendChallengeStatus(account.stats, challengeId, status, respondedAt);
  }
  saveAccountStore(store);
  return { ...challenge, status, respondedAt };
}

async function acceptFriendChallengeForRoom(roomCode, accountId) {
  if (!accountId) return null;
  const account = useSupabaseStore()
    ? await findSupabaseAccountById(accountId)
    : loadAccountStore().accounts.find((entry) => entry.id === accountId);
  const challenge = normalizeFriendChallenges(account?.stats || {}).find((entry) => (
    entry.roomCode === roomCode && entry.toId === accountId && entry.status === "pending"
  ));
  return challenge ? updateFriendChallengeStatus(challenge.id, accountId, "accepted") : null;
}

async function touchAccountStats(accountId, field) {
  if (!accountId) return;
  if (useSupabaseStore()) {
    const account = await findSupabaseAccountById(accountId);
    if (!account) return;
    const stats = account.stats || {};
    stats[field] = (stats[field] || 0) + 1;
    await patchSupabaseAccount(accountId, { stats, last_seen_at: new Date().toISOString() });
    return;
  }

  const store = loadAccountStore();
  const account = store.accounts.find((entry) => entry.id === accountId);
  if (!account) return;
  account.stats = account.stats || {};
  account.stats[field] = (account.stats[field] || 0) + 1;
  account.lastSeenAt = new Date().toISOString();
  saveAccountStore(store);
}

function unlockProgressionItem(progression, bucket, id) {
  const key = bucket === "titles" ? "unlockedTitles" : bucket === "cardBacks" ? "unlockedCardBacks" : "unlockedFactionBadges";
  if (!progression.cosmetics[key].includes(id)) progression.cosmetics[key].push(id);
}

function awardAchievement(progression, id, name, description, unlockedAt) {
  if (progression.achievements[id]) return;
  progression.achievements[id] = { id, name, description, unlockedAt };
}

function applyProgressionForResult(stats, result, context = {}) {
  const now = context.completedAt || new Date().toISOString();
  const progression = normalizeProgression(stats);
  const factionId = context.factionId || "basic";
  const factionName = context.factionName || (factionId === "basic" ? "Basic" : factionId);

  // Every completed account game grants one gameplay pack credit. Weekly
  // activity tiers grant additional credits immediately, so there is no
  // separate claim button or end-of-week job that can be missed.
  const completionCollection = normalizeCollection(stats);
  const weeklyReward = advanceWeeklyActivity(completionCollection.weeklyActivity, now);
  const completedGamePackCredits = 1;
  completionCollection.packCredits += completedGamePackCredits + weeklyReward.bonusPackCredits;
  completionCollection.earnedPackCredits += completedGamePackCredits + weeklyReward.bonusPackCredits;
  completionCollection.weeklyActivity = weeklyReward.activity;
  stats.collection = completionCollection;

  // Compatibility/account index only: immutable match facts remain in record
  // v2. Keep the smallest useful durable reference, keyed by match ID.
  if (context.matchId) {
    progression.matchHistory = progression.matchHistory.filter((entry) => entry.matchId !== context.matchId);
    progression.matchHistory.unshift({
      matchId: context.matchId,
      recordVersion: Number(context.matchIndex?.recordVersion || 2),
      completedAt: context.matchIndex?.completedAt || now,
      deckVersionId: context.matchIndex?.deckVersionId || context.deckVersionId || null
    });
  }
  progression.matchHistory = progression.matchHistory.slice(0, 30);

  if (Math.max(Number(stats.gamesPlayed || 0), progression.matchHistory.length) >= 10) {
    unlockProgressionItem(progression, "cardBacks", "arenaCircuit");
  }

  if (result === "win") {
    awardAchievement(progression, "first-win", "First Win", "Win your first account game.", now);
    unlockProgressionItem(progression, "titles", "firstVictor");
    unlockProgressionItem(progression, "cardBacks", "victorGold");

    if (factionId && factionId !== "basic") {
      awardAchievement(progression, `win-${factionId}`, `${factionName} Victory`, `Win a game with ${factionName}.`, now);
      unlockProgressionItem(progression, "titles", `${factionId}Champion`);
      unlockProgressionItem(progression, "factionBadges", factionId);
    }

    if ((context.life ?? 1) <= 10) awardAchievement(progression, "comeback", "Comeback", "Win while ending at 10 life or less.", now);
    if ((context.life ?? 0) >= 42) awardAchievement(progression, "perfect-defense", "Perfect Defense", "Win without losing life.", now);
  }

  if (context.campaign && result === "win") {
    const campaignFaction = context.campaign.factionId;
    const completed = Array.isArray(progression.campaign[campaignFaction]) ? progression.campaign[campaignFaction] : [];
    const firstChapterClear = !completed.includes(context.campaign.chapterId);
    if (firstChapterClear) {
      completed.push(context.campaign.chapterId);
      const collection = normalizeCollection(stats);
      collection.packCredits += 1;
      collection.earnedPackCredits += 1;
      stats.collection = collection;
    }
    progression.campaign[campaignFaction] = completed;
    awardAchievement(progression, "first-campaign-clear", "Campaigner", "Clear a campaign chapter.", now);
    unlockProgressionItem(progression, "titles", "campaigner");
    unlockProgressionItem(progression, "cardBacks", "campaignMap");
  }

  if (context.event?.eventId && context.event?.runId) {
    const applied = applyEventResult(stats, context.event.eventId, context.event.runId, result, { now });
    stats.events = applied.progress;
    if (applied.rewards.length) {
      const collection = normalizeCollection(stats);
      for (const reward of applied.rewards) {
        const credits = Math.max(0, Number(reward.boosterCredits || 0));
        collection.packCredits += credits;
        collection.earnedPackCredits += credits;
        const gold = Math.max(0, Number(reward.gold || 0));
        if (gold) {
          const economy = normalizeEconomy(stats, { now });
          economy.gold += gold;
          economy.totals.goldEarned += gold;
          stats.economy = economy;
        }
        if (reward.cardStyleId && getCollectorVariantById(reward.cardStyleId)) {
          collection.collectorVariants[reward.cardStyleId] = Math.max(1, Number(collection.collectorVariants[reward.cardStyleId] || 0));
        }
      }
      stats.collection = collection;
    }
  }

  stats.progression = progression;
}

function accountConsequenceFacts(beforeStats, afterStats, result, context = {}) {
  const beforeProgression = normalizeProgression(beforeStats);
  const afterProgression = normalizeProgression(afterStats);
  const beforeCollection = normalizeCollection(beforeStats);
  const afterCollection = normalizeCollection(afterStats);
  const beforeEconomy = normalizeEconomy(beforeStats, { now: context.completedAt });
  const afterEconomy = normalizeEconomy(afterStats, { now: context.completedAt });
  const achievementsUnlocked = Object.keys(afterProgression.achievements)
    .filter((id) => !beforeProgression.achievements[id])
    .map((id) => afterProgression.achievements[id]);
  const cosmeticsUnlocked = [
    ["titles", afterProgression.cosmetics.unlockedTitles, beforeProgression.cosmetics.unlockedTitles],
    ["cardBacks", afterProgression.cosmetics.unlockedCardBacks, beforeProgression.cosmetics.unlockedCardBacks],
    ["factionBadges", afterProgression.cosmetics.unlockedFactionBadges, beforeProgression.cosmetics.unlockedFactionBadges]
  ].flatMap(([bucket, after, before]) => after.filter((id) => !before.includes(id)).map((id) => ({ bucket, id })));
  const firstClear = Boolean(
    context.campaign
    && result === "win"
    && !((beforeProgression.campaign[context.campaign.factionId] || []).includes(context.campaign.chapterId))
  );
  const beforeSeason = context.season ? normalizeSeasonStats(beforeStats, context.season) : null;
  const afterSeason = context.season ? normalizeSeasonStats(afterStats, context.season) : null;
  const seasonMatch = context.matchId
    ? afterSeason?.recentMatches?.find((entry) => entry.matchId === context.matchId) || null
    : null;
  const beforeEventRun = context.event ? normalizeEventProgress(beforeStats).runs[context.event.eventId] : null;
  const afterEventRun = context.event ? normalizeEventProgress(afterStats).runs[context.event.eventId] : null;
  const cardStylesUnlocked = Object.keys(afterCollection.collectorVariants || {})
    .filter((id) => !beforeCollection.collectorVariants?.[id]);
  const boosterCreditDelta = afterCollection.packCredits - beforeCollection.packCredits;
  const completedWeekId = isoWeekId(context.completedAt || new Date().toISOString());
  const beforeWeeklyBonus = beforeCollection.weeklyActivity.weekId === completedWeekId
    ? beforeCollection.weeklyActivity.bonusPackCredits
    : 0;
  const afterWeeklyBonus = afterCollection.weeklyActivity.weekId === completedWeekId
    ? afterCollection.weeklyActivity.bonusPackCredits
    : 0;
  const weeklyPackCredits = Math.max(0, afterWeeklyBonus - beforeWeeklyBonus);
  const campaignPackCredits = firstClear ? 1 : 0;
  const completedGamePackCredits = boosterCreditDelta > 0 ? 1 : 0;
  const eventPackCredits = Math.max(0, boosterCreditDelta - completedGamePackCredits - weeklyPackCredits - campaignPackCredits);
  return {
    result,
    boosterCreditDelta,
    boosterCreditReason: firstClear
      ? "campaign_first_clear"
      : weeklyPackCredits > 0
        ? "weekly_activity"
        : eventPackCredits > 0
          ? "event_win_milestone"
          : boosterCreditDelta > 0
            ? "game_completed"
            : null,
    boosterCreditBreakdown: {
      completedGame: completedGamePackCredits,
      weeklyActivity: weeklyPackCredits,
      campaignFirstClear: campaignPackCredits,
      eventMilestone: eventPackCredits
    },
    weeklyActivity: {
      ...afterCollection.weeklyActivity,
      tiers: WEEKLY_ACTIVITY_TIERS,
      bonusAwarded: weeklyPackCredits
    },
    cardStylesUnlocked,
    goldDelta: afterEconomy.gold - beforeEconomy.gold,
    dailyQuestsCompleted: afterEconomy.daily.quests
      .filter((quest) => quest.rewardClaimedAt && !beforeEconomy.daily.quests.find((entry) => entry.id === quest.id)?.rewardClaimedAt)
      .map((quest) => ({ id: quest.id, name: quest.name, gold: quest.gold })),
    achievementsUnlocked,
    cosmeticsUnlocked,
    campaign: context.campaign ? {
      factionId: context.campaign.factionId,
      chapterId: context.campaign.chapterId,
      title: context.campaign.title,
      outcome: result === "win" ? "cleared" : "not-cleared",
      clearType: result === "win" ? (firstClear ? "first-clear" : "repeat-clear") : null,
      firstClear
    } : null,
    season: context.season ? {
      season: clonePlain(context.season),
      result,
      seriesResult: seasonMatch?.seriesResult || null,
      pointsDelta: Number(afterSeason?.points || 0) - Number(beforeSeason?.points || 0),
      record: buildSeasonProfile(afterStats, null, context.season).record
    } : null,
    event: context.event ? {
      eventId: context.event.eventId,
      runId: context.event.runId,
      result,
      winsBefore: Number(beforeEventRun?.wins || 0),
      wins: Number(afterEventRun?.wins || 0),
      losses: Number(afterEventRun?.losses || 0),
      status: afterEventRun?.status || null,
      cardStylesUnlocked
    } : null,
    progression: { campaign: afterProgression.campaign }
  };
}

function publicAccountProjection(account) {
  if (!account) return null;
  return {
    id: account.id,
    name: account.name,
    profile: publicAccountProfile(account),
    stats: publicAccountStats(account.stats || {}),
    economy: economySummary(account.stats || {}),
    progression: progressionSummary(account.stats || {}),
    collection: collectionSummary(account.stats || {}),
    events: normalizeEventProgress(account.stats || {})
  };
}

async function recordAccountGameResult(accountId, result, context = {}) {
  if (!accountId || !["win", "loss", "draw"].includes(result)) return null;
  const matchId = context.matchId || null;
  const key = matchId ? receiptKey(matchId, accountId) : null;
  if (useSupabaseStore()) {
    const account = await findSupabaseAccountById(accountId);
    if (!account) return null;
    const stats = account.stats || {};
    const receipts = stats.matchConsequenceReceipts || {};
    if (key && receipts[key]) return {
      alreadyApplied: true,
      account: context.includeAccountProjection === false ? null : publicAccountProjection(account),
      ...receipts[key]
    };
    const beforeStats = JSON.parse(JSON.stringify(stats));
    stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
    if (result === "win") stats.gamesWon = (stats.gamesWon || 0) + 1;
    if (result === "loss") stats.gamesLost = (stats.gamesLost || 0) + 1;
    if (result === "draw") stats.gamesDrawn = (stats.gamesDrawn || 0) + 1;
    if (context.ranked !== false) {
      stats.rankedGamesPlayed = (stats.rankedGamesPlayed || 0) + 1;
      if (result === "win") stats.rankedGamesWon = (stats.rankedGamesWon || 0) + 1;
      if (result === "loss") stats.rankedGamesLost = (stats.rankedGamesLost || 0) + 1;
      if (result === "draw") stats.rankedGamesDrawn = (stats.rankedGamesDrawn || 0) + 1;
    }
    if (context.draftLeague) {
      stats.draftLeagueGamesPlayed = (stats.draftLeagueGamesPlayed || 0) + 1;
      if (result === "win") stats.draftLeagueGamesWon = (stats.draftLeagueGamesWon || 0) + 1;
      if (result === "loss") stats.draftLeagueGamesLost = (stats.draftLeagueGamesLost || 0) + 1;
      if (result === "draw") stats.draftLeagueGamesDrawn = (stats.draftLeagueGamesDrawn || 0) + 1;
    }
    applySeasonResult(stats, result, context);
    applyDeckResult(stats, context.deckVersionId, result, context.matchId);
    applyProgressionForResult(stats, result, context);
    if (!goldEconomy?.enabled && !context.para) applyDailyQuestProgress(stats, result, context);
    const facts = accountConsequenceFacts(beforeStats, stats, result, context);
    if (key && context.compatibilityPersistence) {
      stats.matchConsequenceReceipts = { ...receipts, [key]: facts };
      await patchSupabaseAccount(accountId, { stats, last_seen_at: new Date().toISOString() });
    } else if (key && !context.deferPersistence) {
      stats.matchConsequenceReceipts = { ...receipts, [key]: facts };
      const rpcResult = await supabaseRequest("rpc/apply_gauntlet_account_consequence", {
        method: "POST",
        body: JSON.stringify({
          p_match_id: matchId,
          p_account_id: accountId,
          p_result: result,
          p_consequence: facts,
          p_next_stats: stats
        })
      });
      if (rpcResult?.alreadyApplied) {
        const receiptRows = await supabaseRequest(`gauntlet_match_consequence_receipts?match_id=eq.${encodeURIComponent(matchId)}&account_id=eq.${encodeURIComponent(accountId)}&select=consequence`);
        const currentAccount = await findSupabaseAccountById(accountId);
        return { alreadyApplied: true, account: publicAccountProjection(currentAccount), ...(receiptRows?.[0]?.consequence || facts) };
      }
    } else if (!context.deferPersistence) {
      await patchSupabaseAccount(accountId, { stats, last_seen_at: new Date().toISOString() });
    }
    return {
      alreadyApplied: false,
      account: context.includeAccountProjection === false ? null : publicAccountProjection({ ...account, stats }),
      ...(context.deferPersistence ? { nextStats: stats } : {}),
      ...facts
    };
  }

  const store = loadAccountStore();
  const storedAccount = store.accounts.find((entry) => entry.id === accountId);
  if (!storedAccount) return null;
  const account = context.deferPersistence ? clonePlain(storedAccount) : storedAccount;

  account.stats = account.stats || {};
  const receipts = account.stats.matchConsequenceReceipts || {};
  if (key && receipts[key]) return { alreadyApplied: true, account: publicAccountProjection(account), ...receipts[key] };
  const beforeStats = JSON.parse(JSON.stringify(account.stats));
  account.stats.gamesPlayed = (account.stats.gamesPlayed || 0) + 1;
  if (result === "win") account.stats.gamesWon = (account.stats.gamesWon || 0) + 1;
  if (result === "loss") account.stats.gamesLost = (account.stats.gamesLost || 0) + 1;
  if (result === "draw") account.stats.gamesDrawn = (account.stats.gamesDrawn || 0) + 1;
  if (context.ranked !== false) {
    account.stats.rankedGamesPlayed = (account.stats.rankedGamesPlayed || 0) + 1;
    if (result === "win") account.stats.rankedGamesWon = (account.stats.rankedGamesWon || 0) + 1;
    if (result === "loss") account.stats.rankedGamesLost = (account.stats.rankedGamesLost || 0) + 1;
    if (result === "draw") account.stats.rankedGamesDrawn = (account.stats.rankedGamesDrawn || 0) + 1;
  }
  if (context.draftLeague) {
    account.stats.draftLeagueGamesPlayed = (account.stats.draftLeagueGamesPlayed || 0) + 1;
    if (result === "win") account.stats.draftLeagueGamesWon = (account.stats.draftLeagueGamesWon || 0) + 1;
    if (result === "loss") account.stats.draftLeagueGamesLost = (account.stats.draftLeagueGamesLost || 0) + 1;
    if (result === "draw") account.stats.draftLeagueGamesDrawn = (account.stats.draftLeagueGamesDrawn || 0) + 1;
  }
  applySeasonResult(account.stats, result, context);
  applyDeckResult(account.stats, context.deckVersionId, result, context.matchId);
  applyProgressionForResult(account.stats, result, context);
  if (!goldEconomy?.enabled && !context.para) applyDailyQuestProgress(account.stats, result, context);
  const facts = accountConsequenceFacts(beforeStats, account.stats, result, context);
  if (context.deferPersistence) {
    return { alreadyApplied: false, account: publicAccountProjection(account), nextStats: clonePlain(account.stats), ...facts };
  }
  if (key) account.stats.matchConsequenceReceipts = { ...receipts, [key]: facts };
  account.lastSeenAt = new Date().toISOString();
  saveAccountStore(store);
  return { alreadyApplied: false, account: publicAccountProjection(account), ...facts };
}

async function saveAccountDraftDeck(accountId, draftDeck) {
  if (!accountId || !draftDeck) return null;
  const draftLegality = validateReplacementCardSet(draftDeck.cards, { factionId: draftDeck.factionId });
  const savedDraftDeck = {
    name: draftDeck.name,
    factionId: draftDeck.factionId,
    factionName: draftDeck.factionName,
    setId: draftDeck.setId || null,
    setName: draftDeck.setName || null,
    draftType: normalizeDraftType(draftDeck.draftType),
    baseCardCount: BASE_PLAYING_DECK_SIZE,
    maxCardCount: BASE_PLAYING_DECK_SIZE,
    cardCount: BASE_PLAYING_DECK_SIZE,
    replacementCount: draftDeck.cards.length,
    additionCount: draftDeck.cards.length,
    valueCounts: getReplacementValueCounts(draftDeck.cards),
    slotCounts: draftLegality.slotCounts,
    legality: {
      valid: true,
      errors: [],
      replacementCount: draftLegality.replacementCount,
      cardCount: BASE_PLAYING_DECK_SIZE
    },
    savedAt: new Date().toISOString(),
    cards: draftDeck.cards.map((card) => ({
      id: card.id,
      name: card.name,
      type: card.type,
      rarity: card.rarity,
      value: card.value,
      suit: normalizeReplacementSuit(card),
      replacementSuit: normalizeReplacementSuit(card),
      factionId: card.factionId,
      text: card.text || "",
      rulesText: card.rulesText || card.text || ""
    }))
  };

  if (useSupabaseStore()) {
    const account = await findSupabaseAccountById(accountId);
    if (!account) return null;
    const stats = account.stats || {};
    saveDraftDeckToLibrary(stats, savedDraftDeck, accountId);
    await patchSupabaseAccount(accountId, { stats, last_seen_at: savedDraftDeck.savedAt });
    return publicAccount(await findSupabaseAccountById(accountId));
  }

  const store = loadAccountStore();
  const account = store.accounts.find((entry) => entry.id === accountId);
  if (!account) return null;
  account.stats = account.stats || {};
  saveDraftDeckToLibrary(account.stats, savedDraftDeck, accountId);
  account.lastSeenAt = savedDraftDeck.savedAt;
  saveAccountStore(store);
  return publicAccount(account);
}

function getFactionStatsPlayerEntries(game) {
  return Object.keys(game.players || {})
    .map(Number)
    .sort((a, b) => a - b)
    .map((playerNum) => ({
      playerNum,
      factionId: game.players[playerNum]?.faction?.id,
      factionName: game.players[playerNum]?.faction?.name
    }))
    .filter((entry) => entry.factionId && entry.factionId !== "basic");
}

function ensureFactionStatsEntry(store, factionId, factionName) {
  if (!store.factions[factionId]) {
    store.factions[factionId] = {
      factionId,
      factionName: factionName || factionId,
      games: 0,
      wins: 0,
      losses: 0,
      draws: 0
    };
  }
  if (factionName) store.factions[factionId].factionName = factionName;
  return store.factions[factionId];
}

function ensureMatchupStatsEntry(store, factionA, factionB) {
  const sortedIds = [factionA.factionId, factionB.factionId].sort();
  const key = sortedIds.join("__");
  if (!store.matchups[key]) {
    store.matchups[key] = {
      key,
      factions: sortedIds,
      factionNames: {
        [factionA.factionId]: factionA.factionName || factionA.factionId,
        [factionB.factionId]: factionB.factionName || factionB.factionId
      },
      games: 0,
      wins: {},
      draws: 0
    };
  }
  store.matchups[key].factionNames[factionA.factionId] = factionA.factionName || factionA.factionId;
  store.matchups[key].factionNames[factionB.factionId] = factionB.factionName || factionB.factionId;
  return store.matchups[key];
}

function applyFactionGameResult(store, game) {
  const entries = getFactionStatsPlayerEntries(game);
  if (entries.length < 2) return false;

  store.totalGames = (store.totalGames || 0) + 1;
  const winningPlayerNum = game.winner == null ? null : game.winner;
  for (const entry of entries) {
    const stats = ensureFactionStatsEntry(store, entry.factionId, entry.factionName);
    stats.games += 1;
    if (!winningPlayerNum) stats.draws += 1;
    else if (entry.playerNum === winningPlayerNum) stats.wins += 1;
    else stats.losses += 1;
  }

  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      if (entries[i].factionId === entries[j].factionId) continue;
      const matchup = ensureMatchupStatsEntry(store, entries[i], entries[j]);
      matchup.games += 1;
      if (!winningPlayerNum) {
        matchup.draws += 1;
      } else if (entries[i].playerNum === winningPlayerNum || entries[j].playerNum === winningPlayerNum) {
        const winningFactionId = game.players[winningPlayerNum]?.faction?.id;
        matchup.wins[winningFactionId] = (matchup.wins[winningFactionId] || 0) + 1;
      }
    }
  }

  return true;
}

let factionStatsWrites = Promise.resolve();
async function recordFactionGameStats(game) {
  if (!game || game.gameMode === "basic") return;
  factionStatsWrites = factionStatsWrites.then(async () => {
    try {
      const store = await loadFactionStatsStore();
      if (applyFactionGameResult(store, game)) await saveFactionStatsStore(store);
    } catch (error) {
      console.error("[FactionStats] Failed to record faction stats", error);
    }
  });
  await factionStatsWrites;
}

function getFactionStatsSummary(store) {
  const factionRows = Object.values(store.factions || {})
    .map((entry) => ({
      ...entry,
      winRate: entry.games > 0 ? Number(((entry.wins / entry.games) * 100).toFixed(2)) : 0
    }))
    .sort((a, b) => b.winRate - a.winRate || b.games - a.games || a.factionName.localeCompare(b.factionName));

  const matchupRows = Object.values(store.matchups || {})
    .map((entry) => {
      const [firstFactionId, secondFactionId] = entry.factions;
      const firstWins = entry.wins?.[firstFactionId] || 0;
      const secondWins = entry.wins?.[secondFactionId] || 0;
      return {
        key: entry.key,
        factions: entry.factions,
        factionNames: entry.factionNames || {},
        games: entry.games || 0,
        draws: entry.draws || 0,
        wins: entry.wins || {},
        firstFactionId,
        secondFactionId,
        firstWinRate: entry.games > 0 ? Number(((firstWins / entry.games) * 100).toFixed(2)) : 0,
        secondWinRate: entry.games > 0 ? Number(((secondWins / entry.games) * 100).toFixed(2)) : 0
      };
    })
    .sort((a, b) => b.games - a.games || a.key.localeCompare(b.key));

  return {
    totalGames: store.totalGames || 0,
    updatedAt: store.updatedAt || null,
    factions: factionRows,
    matchups: matchupRows
  };
}

function getAccountMatchProfile(account) {
  const hasRankedStats =
    (account.stats?.rankedGamesPlayed || 0) > 0 ||
    (account.stats?.rankedGamesWon || 0) > 0 ||
    (account.stats?.rankedGamesLost || 0) > 0 ||
    (account.stats?.rankedGamesDrawn || 0) > 0;
  const wins = hasRankedStats ? account.stats?.rankedGamesWon || 0 : account.stats?.gamesWon || 0;
  const losses = hasRankedStats ? account.stats?.rankedGamesLost || 0 : account.stats?.gamesLost || 0;
  const draws = hasRankedStats ? account.stats?.rankedGamesDrawn || 0 : account.stats?.gamesDrawn || 0;
  const decidedGames = wins + losses;
  const gamesPlayed = wins + losses + draws;
  const winRatio = decidedGames > 0 ? wins / decidedGames : 0.5;
  return { wins, losses, draws, gamesPlayed, winRatio };
}

function getDraftLeagueProfile(account) {
  const wins = account.stats?.draftLeagueGamesWon || 0;
  const losses = account.stats?.draftLeagueGamesLost || 0;
  const draws = account.stats?.draftLeagueGamesDrawn || 0;
  const gamesPlayed = account.stats?.draftLeagueGamesPlayed || wins + losses + draws;
  const decidedGames = wins + losses;
  const winRatio = decidedGames > 0 ? wins / decidedGames : 0.5;
  return { wins, losses, draws, gamesPlayed, winRatio };
}

function pickCollectionCard(factionId, rarity, manifest = getPublicGameContent(), channel = "earnedPacks", setId = null) {
  manifest ||= getPublicGameContent();
  const cardPool = cardsFor(manifest, channel, { factionId, rarity, setId });
  if (cardPool.length === 0) return null;
  return getPlayableCollectionCard(cardPool[crypto.randomInt(cardPool.length)], {}, manifest);
}

function pickCollectionCardFromPool(rarity, manifest = getPublicGameContent()) {
  const cardPool = cardsFor(manifest, "earnedPacks", { rarity }).filter((card) => card.factionId !== NEUTRAL_FACTION_ID);
  if (cardPool.length === 0) return null;
  return getPlayableCollectionCard(cardPool[crypto.randomInt(cardPool.length)], {}, manifest);
}

function pickCollectionCardForSuit(factionId, suit, rarity = "common", manifest = null) {
  manifest ||= getPublicGameContent();
  const eligible = cardsFor(manifest, "earnedPacks", factionId ? { factionId, rarity } : { rarity }).filter((card) => (
    card.factionId !== NEUTRAL_FACTION_ID && card.suit === suit
  ));
  const fallback = cardsFor(manifest, "earnedPacks", factionId ? { factionId } : {}).filter((card) => (
    card.factionId !== NEUTRAL_FACTION_ID && card.suit === suit
  ));
  const pool = eligible.length > 0 ? eligible : fallback;
  if (pool.length === 0) return null;
  return getPlayableCollectionCard(pool[crypto.randomInt(pool.length)], {}, manifest);
}

function resolveFaceCardValue(randomInt = crypto.randomInt) {
  const roll = randomInt(100);
  if (roll < FACE_CARD_ODDS.jack) return 11;
  if (roll < FACE_CARD_ODDS.jack + FACE_CARD_ODDS.queen) return 12;
  if (roll < FACE_CARD_ODDS.jack + FACE_CARD_ODDS.queen + FACE_CARD_ODDS.king) return 13;
  return 14;
}

function pickFaceCard(factionId = null, manifest = null, randomInt = crypto.randomInt) {
  manifest ||= getPublicGameContent();
  const value = resolveFaceCardValue(randomInt);
  const cardPool = COLLECTION_CARDS.filter((card) => (
    card.factionId !== NEUTRAL_FACTION_ID
    && (!factionId || card.factionId === factionId)
    && FACE_CARD_VALUES.has(Number(card.value))
    && card.value === value
  ));
  if (cardPool.length === 0) return null;
  return getPlayableCollectionCard(cardPool[randomInt(cardPool.length)], {}, manifest);
}

function pickBoosterCard(factionId, slot, manifest = getPublicGameContent()) {
  if (slot === "face") return pickFaceCard(factionId, manifest);
  return factionId
    ? pickCollectionCard(factionId, resolveBoosterSlot(slot, manifest), manifest)
    : pickCollectionCardFromPool(resolveBoosterSlot(slot, manifest), manifest);
}

function resolveBoosterSlot(slot, manifest) {
  return packComposition.rarity(slot, packComposition.resolve(manifest), crypto.randomInt);
}

function openCollectionBooster(stats, packId) {
  const manifest = getPublicGameContent(), recipe = packComposition.resolve(manifest);
  const pack = BOOSTER_PRODUCTS[packId];
  if (!pack) throw new Error("Unknown earned gameplay pack.");

  const collection = normalizeCollection(stats);
  if (collection.packCredits <= 0) {
    throw new Error("You need an earned gameplay-pack credit. Clear a new campaign chapter to earn one.");
  }
  const guaranteedSuits = pack.guaranteedSuits || DRAFT_CARD_SUITS;
  const guaranteedCards = guaranteedSuits
    .map((suit) => pickCollectionCardForSuit(pack.factionId || null, suit, "common", manifest))
    .filter(Boolean);
  if (guaranteedCards.length !== guaranteedSuits.length) {
    throw new Error(`${pack.name} cannot guarantee one card from every suit.`);
  }
  const remainingSlots = recipe.slots.slice(guaranteedSuits.length);
  const openedCards = guaranteedCards.concat(remainingSlots
    .map((slot) => pickBoosterCard(pack.pool === "all-factions" ? null : pack.factionId, slot, manifest))
    .filter(Boolean));
  if (openedCards.length !== pack.cardCount) {
    throw new Error(`${pack.name} produced ${openedCards.length} cards instead of ${pack.cardCount}.`);
  }

  openedCards.forEach((card) => {
    collection.gameplayEntitlements[card.gameplayCardId] = (collection.gameplayEntitlements[card.gameplayCardId] || 0) + 1;
    collection.collectorVariants[card.defaultVariantId] = (collection.collectorVariants[card.defaultVariantId] || 0) + 1;
  });

  collection.packCredits -= 1;
  collection.openedGameplayPacks += 1;
  collection.openedPacks = collection.openedGameplayPacks;
  collection.cards = { ...collection.gameplayEntitlements };
  collection.lastGameplayPack = {
    packId,
    productType: FREE_GAMEPLAY_ACQUISITION,
    openedAt: new Date().toISOString(),
    gameplayCardIds: openedCards.map((card) => card.gameplayCardId),
    variantIds: openedCards.map((card) => card.defaultVariantId),
    cardIds: openedCards.map((card) => card.gameplayCardId)
  };
  collection.lastPack = collection.lastGameplayPack;
  stats.collection = collection;

  const progression = normalizeProgression(stats);
  awardAchievement(progression, "first-booster", "First Pack", "Open your first earned gameplay pack.", collection.lastGameplayPack.openedAt);
  stats.progression = progression;

  return openedCards.map((card) => ({
    ...card,
    variantId: card.defaultVariantId,
    acquisition: FREE_GAMEPLAY_ACQUISITION
  }));
}

function resolveCollectorPackProduct(productId) {
  if (COLLECTOR_PACK_PRODUCTS[productId]) return COLLECTOR_PACK_PRODUCTS[productId];
  const legacyPack = BOOSTER_PRODUCTS[productId];
  if (!legacyPack) return null;
  if (legacyPack.factionId) return COLLECTOR_PACK_PRODUCTS[`${legacyPack.factionId}-collector`] || null;
  return Object.values(SET_COLLECTOR_PACK_PRODUCTS).find((product) => product.setId === legacyPack.setId) || null;
}

function grantPurchasedCollectorPack(stats, productId, options = {}) {
  const product = resolveCollectorPackProduct(productId);
  if (!product) throw new Error("Unknown collector pack.");
  if (product.available === false) throw new Error(product.unavailableReason || `${product.name} is not available yet.`);
  const eligibleFactionIds = new Set(product.factionIds || (product.factionId ? [product.factionId] : []));
  const eligibleVariants = getPublicGameContent().collectorVariants.filter((variant) => (
    variant.paid
    && variant.acquisition === PAID_COLLECTOR_ACQUISITION
    && eligibleFactionIds.has(getGameplayCardById(variant.gameplayCardId)?.factionId)
  ));
  if (eligibleVariants.length === 0) throw new Error(`${product.name} has no released collector variants to grant.`);
  const requestedVariantIds = Array.isArray(options.variantIds) ? options.variantIds.map(String) : null;
  if (requestedVariantIds && requestedVariantIds.length !== product.variantCount) {
    throw new Error(`${product.name} must grant exactly ${product.variantCount} collector variants.`);
  }
  const grantedVariants = requestedVariantIds
    ? requestedVariantIds.map((variantId) => {
        const variant = getCollectorVariantById(variantId);
        if (!variant || !eligibleVariants.some((candidate) => candidate.variantId === variant.variantId)) {
          throw new Error(`Collector variant ${variantId} is not valid for ${product.name}.`);
        }
        return variant;
      })
    : Array.from({ length: product.variantCount }, () => eligibleVariants[crypto.randomInt(eligibleVariants.length)]);
  const collection = normalizeCollection(stats);
  for (const variant of grantedVariants) {
    collection.collectorVariants[variant.variantId] = (collection.collectorVariants[variant.variantId] || 0) + 1;
  }
  collection.purchasedCollectorPacks += 1;
  collection.purchasedPacks = collection.purchasedCollectorPacks;
  collection.openedCollectorPacks += 1;
  collection.lastCollectorPack = {
    productId: product.id,
    productType: PAID_COLLECTOR_ACQUISITION,
    openedAt: options.openedAt || new Date().toISOString(),
    variantIds: grantedVariants.map((variant) => variant.variantId),
    provenance: options.provenance || "purchase-fulfillment"
  };
  collection.cards = { ...collection.gameplayEntitlements };
  stats.collection = collection;
  return grantedVariants.map(publicCollectorVariant);
}

function redemptionVariants(receipt) {
  return (receipt?.grantedVariantIds || [])
    .map((variantId) => getCollectorVariantById(variantId))
    .filter(Boolean)
    .map(publicCollectorVariant);
}

function redeemCollectorEntitlementStats(stats, entitlement, options = {}) {
  const collection = normalizeCollection(stats);
  const existing = collection.collectorRedemptionReceipts?.[entitlement.entitlementId];
  if (existing) {
    stats.collection = collection;
    return { alreadyRedeemed: true, receipt: existing, grantedVariants: redemptionVariants(existing) };
  }

  const product = resolveCollectorEntitlementProduct(entitlement.productId);
  if (!product || product.productType !== entitlement.productType) throw new Error("Unknown physical collector product.");
  const redeemedAt = options.redeemedAt || new Date().toISOString();
  const grantedVariants = grantPurchasedCollectorPack(stats, product.collectorPackId, {
    variantIds: [...product.variantIds],
    openedAt: redeemedAt,
    provenance: `${PHYSICAL_COLLECTOR_PRODUCT_TYPE}:${entitlement.issuanceSource}`
  });
  const nextCollection = normalizeCollection(stats);
  const receipt = {
    receiptVersion: COLLECTOR_REDEMPTION_RECEIPT_VERSION,
    entitlementId: entitlement.entitlementId,
    productId: product.id,
    productType: product.productType,
    redeemedAt,
    grantedVariantIds: grantedVariants.map((variant) => variant.variantId),
    acquisition: PHYSICAL_COLLECTOR_PRODUCT_TYPE,
    issuanceSource: entitlement.issuanceSource,
    externalReferenceHash: entitlement.externalReferenceHash
  };
  nextCollection.collectorRedemptionReceipts = {
    ...nextCollection.collectorRedemptionReceipts,
    [receipt.entitlementId]: receipt
  };
  nextCollection.collectorVariantProvenance = buildCollectorVariantProvenance(nextCollection.collectorRedemptionReceipts);
  nextCollection.lastCollectorPack = {
    ...nextCollection.lastCollectorPack,
    physicalProductId: product.id,
    entitlementId: entitlement.entitlementId,
    productType: product.productType,
    provenance: receipt.acquisition,
    issuanceSource: receipt.issuanceSource
  };
  stats.collection = nextCollection;
  return { alreadyRedeemed: false, receipt, grantedVariants };
}

function buildCompetitiveCapabilitySnapshot(stats = {}) {
  const collection = normalizeCollection(stats);
  return {
    rulesVersion: DUEL_RULES_VERSION,
    startingLife: BASIC_STARTING_LIFE,
    deckLimits: {
      basePlayingDeckSize: BASE_PLAYING_DECK_SIZE,
      maxConstructedDeckSize: MAX_CONSTRUCTED_DECK_SIZE,
      maxConstructedReplacements: MAX_CONSTRUCTED_REPLACEMENTS,
      maxReplacementsPerValue: MAX_REPLACEMENTS_PER_VALUE
    },
    winConditions: {
      lifeDepletion: "a player with zero or less life loses",
      simultaneousLifeDepletion: "higher remaining life wins; equal life draws",
      concession: "the conceding player loses"
    },
    gameplayPool: getPublicGameContent().cards
      .filter((card) => Number(collection.gameplayEntitlements[card.gameplayCardId] || 0) > 0)
      .map((card) => ({
        gameplayCardId: card.gameplayCardId,
        copies: Number(collection.gameplayEntitlements[card.gameplayCardId]),
        factionId: card.factionId,
        type: card.type,
        value: card.value,
        rulesText: card.text
      }))
      .sort((left, right) => left.gameplayCardId.localeCompare(right.gameplayCardId)),
    factions: listFactions().map((faction) => ({
      id: faction.id,
      commander: faction.commander.text,
      general: faction.general.text,
      city: faction.city.text
    }))
  };
}

async function requireArchiveAccess(req, res, record) {
  const context = await requireAccountRecord(req, res);
  if (!context) return null;
  if (gauntletAdminAuthorization.isAllowed(context.account)) return { owner: true, account: context.account };
  if (!(record.participants || []).some((participant) => participant.accountId === context.account.id)) {
    res.status(403).json({ error: "This match does not belong to your account." });
    return null;
  }
  return { owner: false, account: context.account };
}

async function archiveProjectionForRecord(record) {
  const archived = await matchArchive.findById(record.matchId);
  return archived ? { ...archived.index, integrity: "verified" } : null;
}

app.get("/api/matches/:matchId", async (req, res) => {
  const matchId = String(req.params.matchId || "");
  if (!/^[0-9a-f-]{36}$/i.test(matchId)) {
    res.status(400).json({ error: "Invalid match ID." });
    return;
  }
  try {
    const record = await findPublishedMatchRecordById(matchId);
    if (!record || record.completion?.status === "pending") {
      res.status(404).json({ error: "Match not found." });
      return;
    }
    const archive = await archiveProjectionForRecord(record);
    const replay = replayAvailability(record, publicMatchStorageStatus());
    res.json({
      match: {
        ...publicMatchRecord(record),
        replay,
        archive: archive
          ? { status: archive.archiveStatus, integrity: archive.integrity, sha256: archive.sha256, byteSize: archive.byteSize }
          : { status: "unavailable", integrity: "unavailable" }
      },
      preview: buildMatchPreview(record, archive, replay)
    });
  } catch (error) {
    console.error("[Matches] Failed to load public match", error);
    res.status(503).json({ error: "Match records are temporarily unavailable." });
  }
});

app.get("/api/matches/:matchId/archive", async (req, res) => {
  const matchId = String(req.params.matchId || "");
  if (!/^[0-9a-f-]{36}$/i.test(matchId)) {
    res.status(400).json({ error: "Invalid match ID." });
    return;
  }
  try {
    if (hasPendingMatchResult(matchId)) {
      res.status(404).json({ error: "Completed match JSON not found." });
      return;
    }
    const archived = await matchArchive.findById(matchId);
    const record = archived?.record || await matchPersistence.findById(matchId);
    if (!record || record.completion?.status !== "finalized" || hasPendingMatchResult(matchId)) {
      res.status(404).json({ error: "Completed match JSON not found." });
      return;
    }
    if (!await requireArchiveAccess(req, res, record)) return;
    const artifact = archived?.artifact || createArtifact(record);
    res.set("Cache-Control", "private, no-store");
    res.set("Content-Type", "application/json; charset=utf-8");
    res.set("Content-Disposition", `attachment; filename="gauntlet-match-${matchId}.json"`);
    res.set("Digest", `sha-256=${Buffer.from(artifact.sha256, "hex").toString("base64")}`);
    res.send(artifact.json);
  } catch (error) {
    console.error("[MatchArchive] Failed to export canonical JSON", { matchId, code: error.code, message: error.message });
    res.status(error instanceof MatchArchiveError ? 422 : 503).json({ error: "Archived match JSON could not be verified.", code: error.code || null });
  }
});

app.get(["/api/matches/:matchId/replay", "/api/matches/:matchId/export/history"], async (req, res) => {
  const matchId = String(req.params.matchId || "");
  if (!/^[0-9a-f-]{36}$/i.test(matchId)) {
    res.status(400).json({ error: "Invalid match ID." });
    return;
  }
  try {
    const record = await findPublishedMatchRecordById(matchId);
    if (!record || record.completion?.status === "pending") {
      res.status(404).json({ error: "Match replay not found." });
      return;
    }
    const replay = buildReplayTimeline(record, publicMatchStorageStatus());
    if (req.path.endsWith("/export/history")) {
      const { buildMatchTranscript, formatMatchTranscript } = require("../shared/match-history/transcript");
      res.type("text/plain; charset=utf-8");
      res.set("Content-Disposition", `attachment; filename="gauntlet-match-${matchId}.txt"`);
      res.send(formatMatchTranscript(buildMatchTranscript(replay)));
      return;
    }
    res.json({ replay });
  } catch (error) {
    if (error?.name === "MatchReplayIntegrityError") {
      console.error("[Replay] Authoritative evidence failed closed", { matchId, code: error.code, message: error.message });
      res.status(422).json({ error: "Authoritative replay evidence failed integrity validation.", code: error.code });
      return;
    }
    console.error("[Replay] Failed to load match replay", error);
    res.status(503).json({ error: "Match replay is temporarily unavailable." });
  }
});

app.get("/api/matches/:matchId/completion", async (req, res) => {
  const matchId = String(req.params.matchId || "").toLowerCase();
  res.set("Cache-Control", "private, no-store");
  if (!/^[0-9a-f-]{36}$/i.test(matchId)) {
    res.status(400).json({ error: "Invalid match ID." });
    return;
  }
  try {
    if (hasPendingMatchResult(matchId)) {
      res.status(202).json({ pending: true });
      return;
    }
    const record = await shareCommittedRead(matchId, () => findCommittedCompletionRecord(matchId));
    if (!record?.completion || record.completion.status !== "finalized") {
      if (hasPendingMatchResult(matchId)) {
        res.status(202).json({ pending: true });
        return;
      }
      res.status(404).json({ error: "Completed match not found." });
      return;
    }
    const authHeader = req.get("authorization") || "";
    const session = verifyAuthToken(authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "");
    const participant = session && record.participants?.find((entry) => entry.accountId === session.id);
    let account = null;
    let accountConsequence = null;
    if (participant) {
      const consequence = record.completion.consequences?.find((entry) => entry.accountId === session.id) || null;
      const accounts = record.season && consequence?.season ? await readCommittedStandingsAccounts() : [];
      const candidate = accounts.find((entry) => entry.id === session.id) || await readCommittedCompletionAccount(session.id);
      account = accountWithCurrentSession(candidate, session);
      if (account) {
        accountConsequence = consequence;
        if (record.season && accountConsequence?.season) {
          const standing = buildSeasonStandings(accounts, record.season).find((entry) => entry.accountId === account.id);
          accountConsequence = { ...accountConsequence, season: { ...accountConsequence.season, rank: standing?.rank || null } };
        }
      }
    }
    if (hasPendingMatchResult(matchId)) {
      res.status(202).json({ pending: true });
      return;
    }
    const envelope = buildCompletionEnvelope({
      record,
      playerNum: (account ? participant.playerNum : record.participants?.[0]?.playerNum) || 1,
      consequence: accountConsequence,
      account,
      nextMission: accountConsequence?.nextMission || null
    });
    res.json({ completion: envelope });
  } catch (error) {
    console.error("[Matches] Failed to load completion envelope", error);
    res.status(503).json({ error: "Match completion is temporarily unavailable." });
  }
});

app.get("/api/game-content", (_req, res) => {
  // Public deployment diagnostics only; do not expose configuration or data.
  res.set("X-Gauntlet-Rules-Version", DUEL_RULES_VERSION);
  const deployedCommit = process.env.RENDER_GIT_COMMIT || "";
  if (/^[a-f0-9]{40}$/i.test(deployedCommit)) res.set("X-Gauntlet-Commit", deployedCommit);
  res.set("Cache-Control", "public, max-age=0, must-revalidate");
  try {
    res.type("json").send(contentPublication.publicManifestJson());
  }
  catch { res.status(503).json({ error: "Published content is unavailable." }); }
});

app.get("/api/matches/:matchId/export/para", async (req, res) => {
  const matchId = String(req.params.matchId || "");
  if (!/^[0-9a-f-]{36}$/i.test(matchId)) {
    res.status(400).json({ error: "Invalid match ID." });
    return;
  }
  try {
    const record = await findPublishedMatchRecordById(matchId);
    if (!record || record.completion?.status === "pending") {
      res.status(404).json({ error: "Match not found." });
      return;
    }
    const version = req.query.version == null ? "1" : String(req.query.version).toLowerCase();
    if (!["1", "2", "v1", "v2"].includes(version)) {
      res.status(400).json({ error: "Unsupported Para export version." });
      return;
    }
    const matchUrl = `${CLIENT_URL.replace(/\/$/, "")}/?match=${encodeURIComponent(matchId)}`;
    res.json(buildParaMatchExport(record, matchUrl, new Date().toISOString(), {
      version,
      storage: publicMatchStorageStatus()
    }));
  } catch (error) {
    console.error("[Matches] Failed to export match", error);
    res.status(503).json({ error: "Match export is temporarily unavailable." });
  }
});

app.get("/api/account/matches", async (req, res) => {
  try {
    const context = await requireAccountRecord(req, res);
    if (!context) return;
    const records = await listMatchRecordsByAccount(context.account.id, req.query.limit);
    const safeLimit = Math.max(1, Math.min(Number(req.query.limit) || 30, 100));
    const references = normalizeProgression(context.account.stats || {}).matchHistory
      .filter((reference) => !hasPendingMatchResult(reference.matchId)).slice(0, safeLimit);
    const availableIds = new Set(records.map((record) => record.matchId));
    const matches = await Promise.all(records.map(async (record) => {
      const archive = await archiveProjectionForRecord(record);
      const replay = replayAvailability(record, publicMatchStorageStatus());
      return {
        ...publicMatchSummary(record, { accountId: context.account.id }),
        replay,
        archive: archive
          ? { status: archive.archiveStatus, integrity: archive.integrity, sha256: archive.sha256, byteSize: archive.byteSize }
          : { status: "unavailable", integrity: "unavailable", sha256: null, byteSize: 0 },
        preview: buildMatchPreview(record, archive, replay)
      };
    }));
    res.json({
      matches,
      unavailableMatchReferences: references.filter((reference) => !availableIds.has(reference.matchId)),
      storage: publicMatchStorageStatus()
    });
  } catch (error) {
    console.error("[Matches] Failed to load account matches", error);
    res.status(503).json({ error: "Match records are temporarily unavailable." });
  }
});

app.get("/api/profiles/:accountId", async (req, res) => {
  const accountId = String(req.params.accountId || "");
  if (!/^[0-9a-f-]{36}$/i.test(accountId)) {
    res.status(400).json({ error: "Invalid profile ID." });
    return;
  }
  try {
    const account = useSupabaseStore()
      ? await findSupabaseAccountById(accountId)
      : loadAccountStore().accounts.find((entry) => entry.id === accountId);
    if (!account) {
      res.status(404).json({ error: "Profile not found." });
      return;
    }
    const records = await listMatchRecordsByAccount(account.id, 100);
    const season = require("./seasons").getCurrentSeason();
    const accounts = useSupabaseStore()
      ? (await supabaseRequest("gauntlet_accounts?select=*")).map(accountFromSupabaseRow)
      : loadAccountStore().accounts;
    const seasonStanding = buildSeasonStandings(accounts, season).find((entry) => entry.accountId === account.id) || null;
    res.json({
      profile: { ...buildPublicPlayerProfile(account, records, { season, seasonStanding }), ...(paraRuntime?.enabled ? { para: paraRuntime.profile(account.id) } : {}) },
      storage: publicMatchStorageStatus()
    });
  } catch (error) {
    console.error("[Profiles] Failed to load public profile", error);
    res.status(503).json({ error: "Player profiles are temporarily unavailable." });
  }
});

app.get("/api/profiles/:accountId/avatar", async (req, res) => {
  const accountId = String(req.params.accountId || "");
  if (!/^[0-9a-f-]{36}$/i.test(accountId)) {
    res.status(400).json({ error: "Invalid profile ID." });
    return;
  }
  try {
    const account = useSupabaseStore()
      ? await findSupabaseAccountById(accountId)
      : loadAccountStore().accounts.find((entry) => entry.id === accountId);
    const avatar = normalizeAccountAvatar(account?.stats || {}, accountId);
    if (!account || !avatar || (req.query.v && String(req.query.v) !== avatar.revision)) {
      res.status(404).json({ error: "Profile portrait not found." });
      return;
    }
    const bytes = await readAccountAvatar(accountId, avatar, account.stats || {});
    if (!bytes) {
      res.status(404).json({ error: "Profile portrait not found." });
      return;
    }
    res.set("Content-Type", avatar.mimeType);
    res.set("Content-Length", String(bytes.length));
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    res.set("ETag", `\"avatar-${avatar.revision}\"`);
    res.send(bytes);
  } catch (error) {
    console.error("[Profiles] Failed to load profile portrait", { accountId, message: error.message });
    res.status(503).json({ error: "Profile portrait is temporarily unavailable." });
  }
});

app.post("/api/auth/register", registerRateLimit, async (req, res) => {
  const name = normalizeAccountName(req.body?.name);
  const password = String(req.body?.password || "");
  const email = normalizeEmail(req.body?.email);

  if (!isValidAccountName(name)) {
    logAuthFailure("register_rejected", req, { accountName: name, reason: "invalid_name" });
    res.status(400).json({ error: "Account name must be 3-24 characters using letters, numbers, spaces, hyphens, or underscores." });
    return;
  }
  if (password.length < 8) {
    logAuthFailure("register_rejected", req, { accountName: name, reason: "invalid_password_length" });
    res.status(400).json({ error: "Password must be at least 8 characters." });
    return;
  }
  if (email && !isValidEmail(email)) {
    logAuthFailure("register_rejected", req, { accountName: name, reason: "invalid_email" });
    res.status(400).json({ error: "Enter a valid recovery email address." });
    return;
  }

  const passwordResult = hashPassword(password);
  const now = new Date().toISOString();
  const account = {
    id: crypto.randomUUID(),
    name,
    nameKey: accountNameKey(name),
    passwordSalt: passwordResult.salt,
    passwordHash: passwordResult.hash,
    createdAt: now,
    lastLoginAt: now,
    lastSeenAt: now,
    friends: [],
    messages: [],
    stats: {
      gamesCreated: 0,
      gamesJoined: 0,
      gamesSpectated: 0,
      progression: emptyProgression(),
      collection: emptyCollection(),
      ...(email ? { privateIdentity: { email, authVersion: 1, emailUpdatedAt: now } } : {})
    }
  };

  try {
    if (useSupabaseStore()) {
      if (await findSupabaseAccountByName(name)) {
        logAuthFailure("register_rejected", req, { accountName: name, reason: "name_taken" });
        res.status(409).json({ error: "That account name is already taken." });
        return;
      }
      if (email && findAccountByEmail(await listAccountRecords(), email)) {
        logAuthFailure("register_rejected", req, { accountName: name, reason: "email_taken" });
        res.status(409).json({ error: "That recovery email is already attached to an account." });
        return;
      }
      await supabaseRequest("gauntlet_accounts", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          id: account.id,
          name: account.name,
          name_key: account.nameKey,
          password_salt: account.passwordSalt,
          password_hash: account.passwordHash,
          created_at: account.createdAt,
          last_login_at: account.lastLoginAt,
          last_seen_at: account.lastSeenAt,
          stats: account.stats
        })
      });
    } else {
      const store = loadAccountStore();
      if (findAccountByName(store, name)) {
        logAuthFailure("register_rejected", req, { accountName: name, reason: "name_taken" });
        res.status(409).json({ error: "That account name is already taken." });
        return;
      }
      if (email && findAccountByEmail(store.accounts, email)) {
        logAuthFailure("register_rejected", req, { accountName: name, reason: "email_taken" });
        res.status(409).json({ error: "That recovery email is already attached to an account." });
        return;
      }
      store.accounts.push(account);
      saveAccountStore(store);
    }

    res.json(issueAccountSession(account));
  } catch (error) {
    logAuthFailure("register_failed", req, { accountName: name, reason: "storage_error" });
    console.error("[Accounts] Register failed", error);
    res.status(500).json({ error: "Could not create account." });
  }
});

app.post("/api/auth/password-reset/request", passwordResetRateLimit, async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const genericResponse = { message: "If that email is attached to a Gauntlet account, a recovery link is on its way." };
  if (!isValidEmail(email)) {
    res.json(genericResponse);
    return;
  }

  try {
    const account = findAccountByEmail(await listAccountRecords(), email);
    if (!account) {
      res.json(genericResponse);
      return;
    }
    const reset = createPasswordReset();
    const identity = normalizePrivateIdentity(account.stats || {});
    account.stats = account.stats || {};
    account.stats.privateIdentity = {
      ...identity,
      passwordResetTokenHash: reset.tokenHash,
      passwordResetRequestedAt: reset.requestedAt,
      passwordResetExpiresAt: reset.expiresAt
    };
    await persistAccountIdentity(account);
    await passwordResetMailer({
      apiKey: RESEND_API_KEY,
      fromEmail: PASSWORD_RESET_FROM_EMAIL,
      toEmail: identity.email,
      accountName: account.name,
      resetUrl: buildPasswordResetUrl(PUBLIC_CLIENT_URL, reset.token)
    });
  } catch (error) {
    console.error("[Accounts] Password reset request could not be delivered", { message: error.message });
  }
  res.json(genericResponse);
});

app.post("/api/auth/password-reset/confirm", passwordResetRateLimit, async (req, res) => {
  const token = String(req.body?.token || "");
  const password = String(req.body?.password || "");
  if (password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters." });
    return;
  }

  try {
    const accounts = await listAccountRecords();
    const account = accounts.find((entry) => passwordResetMatches(normalizePrivateIdentity(entry.stats || {}), token));
    if (!account) {
      res.status(400).json({ error: "That password-reset link is invalid or has expired." });
      return;
    }
    const passwordResult = hashPassword(password);
    const identity = normalizePrivateIdentity(account.stats || {});
    const now = new Date().toISOString();
    account.passwordSalt = passwordResult.salt;
    account.passwordHash = passwordResult.hash;
    account.stats = account.stats || {};
    account.stats.privateIdentity = {
      email: identity.email,
      authVersion: identity.authVersion + 1,
      emailUpdatedAt: identity.emailUpdatedAt || now,
      passwordChangedAt: now
    };
    await persistAccountIdentity(account);
    res.json({ message: "Password updated. You can sign in with your new password." });
  } catch (error) {
    console.error("[Accounts] Password reset failed", { message: error.message });
    res.status(503).json({ error: "Password reset is temporarily unavailable." });
  }
});

app.post("/api/auth/login", loginRateLimit, async (req, res) => {
  const name = normalizeAccountName(req.body?.name);
  const password = String(req.body?.password || "");

  try {
    const account = useSupabaseStore()
      ? await findSupabaseAccountByName(name)
      : findAccountByName(loadAccountStore(), name);

    if (!account || !verifyPassword(password, account)) {
      logAuthFailure("login_rejected", req, { accountName: name, reason: "invalid_credentials" });
      res.status(401).json({ error: "Invalid account name or password." });
      return;
    }

    account.lastLoginAt = new Date().toISOString();
    account.lastSeenAt = account.lastLoginAt;
    if (useSupabaseStore()) {
      await patchSupabaseAccount(account.id, { last_login_at: account.lastLoginAt, last_seen_at: account.lastSeenAt });
    } else {
      const store = loadAccountStore();
      const localAccount = store.accounts.find((entry) => entry.id === account.id);
      localAccount.lastLoginAt = account.lastLoginAt;
      localAccount.lastSeenAt = account.lastSeenAt;
      saveAccountStore(store);
    }

    res.json(issueAccountSession(account));
  } catch (error) {
    logAuthFailure("login_failed", req, { accountName: name, reason: "storage_error" });
    console.error("[Accounts] Login failed", error);
    res.status(500).json({ error: "Could not sign in." });
  }
});

app.get("/api/auth/me", async (req, res) => {
  const authHeader = req.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const account = await getAccountFromToken(token);
  if (!account) {
    logAuthFailure("session_rejected", req, { reason: "invalid_or_expired" });
    res.status(401).json({ error: "Not signed in." });
    return;
  }
  res.json({ account });
});

app.patch("/api/account/recovery-email", passwordResetRateLimit, async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  const email = normalizeEmail(req.body?.email);
  if (!isValidEmail(email)) {
    res.status(400).json({ error: "Enter a valid recovery email address." });
    return;
  }
  try {
    const existing = findAccountByEmail(await listAccountRecords(), email);
    if (existing && existing.id !== context.account.id) {
      res.status(409).json({ error: "That recovery email is already attached to an account." });
      return;
    }
    const identity = normalizePrivateIdentity(context.account.stats || {});
    context.account.stats = context.account.stats || {};
    context.account.stats.privateIdentity = {
      ...identity,
      email,
      emailUpdatedAt: new Date().toISOString(),
      passwordResetTokenHash: undefined,
      passwordResetRequestedAt: undefined,
      passwordResetExpiresAt: undefined
    };
    await persistAccountIdentity(context.account);
    res.json({ account: publicAccount(context.account), message: "Recovery email saved." });
  } catch (error) {
    console.error("[Accounts] Recovery email update failed", { accountId: context.account.id, message: error.message });
    res.status(503).json({ error: "Recovery email could not be saved." });
  }
});

app.get("/api/events", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ events: listEventDefinitions().map(event => goldEconomy?.enabled ? { ...event, entryDisabledReason: "New legacy runs are closed after the Gold cutover. Existing runs keep their promised rewards.", availability: { ...event.availability, canEnter: false } } : event) });
});

app.post("/api/events/:eventId/join", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  const event = eventById(String(req.params.eventId || ""));
  if (!event) {
    res.status(404).json({ error: "Event not found." });
    return;
  }
  try {
    const stats = context.account.stats || {};
    if (goldEconomy?.enabled && normalizeEventProgress(stats).runs[event.id]?.status !== "active") {
      return res.status(409).json({ error: "New legacy event runs are closed. Existing runs retain their rewards; official events are available through Para League." });
    }
    const started = startEventRun(stats, event.id);
    if (started.created) {
      const collection = normalizeCollection(stats);
      const entryCost = Math.max(0, Number(event.entryCost?.amount || 0));
      if (collection.packCredits < entryCost) {
        res.status(409).json({ error: `This event costs ${entryCost} booster credit${entryCost === 1 ? "" : "s"}.` });
        return;
      }
      collection.packCredits -= entryCost;
      stats.collection = collection;
    }
    stats.events = started.progress;
    const updated = await persistAccountContext(context, stats);
    res.json({ account: publicAccount(updated), event, run: started.run, created: started.created });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not join the event." });
  }
});

app.post("/api/events/:eventId/resign", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  try {
    const stats = context.account.stats || {};
    const resigned = resignEventRun(stats, String(req.params.eventId || ""));
    stats.events = resigned.progress;
    const updated = await persistAccountContext(context, stats);
    res.json({ account: publicAccount(updated), run: resigned.run });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not resign the event run." });
  }
});

registerPlayerLayoutRoutes(app, {
  requireAccount: requireAccountRecord,
  store: createPlayerLayoutStore({
    filePath: runtimeStorage.paths.layouts,
    useSupabase: useSupabaseStore,
    supabaseRequest,
    getFactionIds: () => Object.keys(getPublicGameContent().campaigns || {})
  })
});

app.put("/api/account/avatar", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const declaredMimeType = String(req.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const detectedMimeType = detectAccountAvatarMimeType(bytes);
  if (!detectedMimeType || detectedMimeType !== declaredMimeType) {
    res.status(415).json({ error: "Upload a valid PNG, JPG, or WEBP portrait." });
    return;
  }
  if (bytes.length < 128 || bytes.length > ACCOUNT_AVATAR_MAX_BYTES) {
    res.status(413).json({ error: "The prepared portrait must be smaller than 1 MB." });
    return;
  }

  try {
    const updatedAt = new Date().toISOString();
    const avatar = {
      revision: crypto.createHash("sha256").update(bytes).digest("hex").slice(0, 20),
      mimeType: detectedMimeType,
      byteSize: bytes.length,
      updatedAt
    };
    const stats = context.account.stats || {};
    const current = normalizeAccountAvatar(stats, context.account.id);
    const storedAvatar = stats?.profile?.avatar;
    const avatarRecord = current?.revision === avatar.revision && storedAvatar?.inlineData
      ? inlineAccountAvatarRecord(avatar, bytes)
      : await persistAccountAvatar(context.account.id, avatar, bytes);
    stats.profile = { ...(stats.profile || {}), avatar: avatarRecord };

    if (context.source === "supabase") {
      await patchSupabaseAccount(context.account.id, { stats, last_seen_at: updatedAt });
      const updated = await findSupabaseAccountById(context.account.id);
      res.json({ account: publicAccount(updated) });
      return;
    }

    context.account.stats = stats;
    context.account.lastSeenAt = updatedAt;
    saveAccountStore(context.store);
    res.json({ account: publicAccount(context.account) });
  } catch (error) {
    console.error("[Profiles] Failed to save profile portrait", { accountId: context.account.id, message: error.message });
    res.status(503).json({ error: "The profile portrait could not be saved." });
  }
});

app.patch("/api/account/progression", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;

  const selected = req.body?.selected || {};
  const stats = context.account.stats || {};
  const progression = normalizeProgression(stats);
  const cosmetics = progression.cosmetics;

  if (selected.title && cosmetics.unlockedTitles.includes(selected.title)) cosmetics.selectedTitle = selected.title;
  if (selected.cardBack && cosmetics.unlockedCardBacks.includes(selected.cardBack)) cosmetics.selectedCardBack = selected.cardBack;
  if (selected.factionBadge && cosmetics.unlockedFactionBadges.includes(selected.factionBadge)) cosmetics.selectedFactionBadge = selected.factionBadge;

  stats.progression = progression;

  if (context.source === "supabase") {
    await patchSupabaseAccount(context.account.id, { stats, last_seen_at: new Date().toISOString() });
    const updated = await findSupabaseAccountById(context.account.id);
    res.json({ account: publicAccount(updated) });
    return;
  }

  context.account.stats = stats;
  context.account.lastSeenAt = new Date().toISOString();
  saveAccountStore(context.store);
  res.json({ account: publicAccount(context.account) });
});

app.post("/api/collection/open-pack", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;

  const packId = String(req.body?.packId || "rumin-foundation");
  try {
    const stats = context.account.stats || {};
    const openedCards = openCollectionBooster(stats, packId);

    if (context.source === "supabase") {
      await patchSupabaseAccount(context.account.id, { stats, last_seen_at: new Date().toISOString() });
      const updated = await findSupabaseAccountById(context.account.id);
      res.json({ account: publicAccount(updated), openedCards });
      return;
    }

    context.account.stats = stats;
    context.account.lastSeenAt = new Date().toISOString();
    saveAccountStore(context.store);
    res.json({ account: publicAccount(context.account), openedCards });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not open booster pack." });
  }
});

async function deckPurchaseCapability() {
  const authority = { gold: goldEconomy?.enabled ? "finite-gold-ledger" : "account", timetwisters: "account", gems: goldEconomy?.status().gemsEnabled ? "finite-gold-ledger" : "disabled" };
  if (!useSupabaseStore()) return { ready: true, storage: "atomic-account-file", authority };
  try {
    const version = await supabaseRequest("rpc/gauntlet_account_write_capability", { method: "POST", body: "{}" });
    if (version === 1) return { ready: true, storage: "supabase-revision-guard", authority };
  } catch { /* Absence is a capability failure, never permission to debit. */ }
  return { ready: false, reason: "Deck purchases require the account concurrency migration on this service's database." };
}
async function equipCosmetic(accountId, input) {
  return withCollectorAccountLock(accountId, async () => {
    if (!(await deckPurchaseCapability()).ready) throw Object.assign(new Error("Equipment selection requires verified account storage."), { status: 503 });
    const store = useSupabaseStore() ? null : loadAccountStore();
    const account = store ? store.accounts.find(row => row.id === accountId) : await findSupabaseAccountById(accountId);
    if (!account) throw Object.assign(new Error("Account unavailable."), { status: 401 });
    const grant = input?.entitlementId === "default" ? null : goldEconomy.access(account, input?.entitlementId).grant;
    const stats = require("./cosmeticEquipment").prepareSelection(account, input, grant);
    if (store) { account.stats = stats; saveAccountStore(store); }
    else await patchSupabaseAccount(accountId, { stats });
    return publicAccount({ ...account, stats });
  });
}
async function refundDeckProduct(accountId, input, actor) {
  return withCollectorAccountLock(accountId, async () => {
    if (!(await deckPurchaseCapability()).ready) throw Object.assign(new Error("Refunds require verified atomic account storage."), { status: 503 });
    const store = useSupabaseStore() ? null : loadAccountStore();
    const account = store ? store.accounts.find(row => row.id === accountId) : await findSupabaseAccountById(accountId);
    if (!account) throw Object.assign(new Error("Account unavailable."), { status: 404 });
    const result = require("./accountCommerce").prepareRefund(account, input, actor, { normalizeCollection, normalizeProgression });
    if (!result.alreadyRefunded) {
      if (store) { account.stats = result.stats; saveAccountStore(store); }
      else await patchSupabaseAccount(accountId, { stats: result.stats });
    }
    return result.receipt;
  });
}
async function purchaseDeckProduct(accountId, input) {
  return withCollectorAccountLock(accountId, async () => {
    if (!(await deckPurchaseCapability()).ready) throw Object.assign(new Error("Deck purchases are not configured safely yet. No payment was taken."), { status: 503 });
    const store = useSupabaseStore() ? null : loadAccountStore();
    const account = store ? store.accounts.find(row => row.id === accountId) : await findSupabaseAccountById(accountId);
    if (!account) throw Object.assign(new Error("Account unavailable."), { status: 401 });
    const adapters = { normalizeCollection, normalizeProgression, saveDeck: saveConstructedDeckToLibrary };
    const prior = account.stats?.economy?.purchaseReceipts?.[`deck:${input?.requestId}`];
    if (goldEconomy?.enabled && ["gold", "gems"].includes(input?.currency) && (!prior || prior.ledgerPurchaseId)) {
      const result = goldEconomy.purchaseDeck(account, input, contentPublication.active(), adapters);
      return { account: publicAccount(account), receipt: result.receipt, alreadyPurchased: !!prior };
    }
    const result = require("./deckCommerce").preparePurchase(account, input, contentPublication.active(), adapters);
    if (!result.alreadyPurchased) {
      if (store) { account.stats = result.stats; saveAccountStore(store); }
      else await patchSupabaseAccount(accountId, { stats: result.stats, last_seen_at: result.receipt.purchasedAt });
    }
    const updated = store ? account : await findSupabaseAccountById(accountId);
    return { account: publicAccount(updated), receipt: result.receipt, alreadyPurchased: result.alreadyPurchased };
  });
}
app.get("/api/economy/deck-products", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const resolved = contentPublication.active();
  const offers = resolved.manifest.deckOffers.filter(offer => offer.status === "available");
  const ids = new Set(offers.flatMap(offer => offer.template.composition.cards.map(card => card.cardId)));
  res.json({ offers, cards: resolved.manifest.cards.filter(card => ids.has(card.id)), collectorVariants: resolved.manifest.collectorVariants.filter(variant => ids.has(variant.gameplayCardId)), capability: await deckPurchaseCapability(), releaseId: resolved.releaseId });
});
app.get("/api/economy/deck-receipts", async (req, res) => {
  const context = await requireAccountRecord(req, res); if (!context) return;
  res.set("Cache-Control", "no-store");
  res.json({ receipts: Object.entries(normalizeEconomy(context.account.stats).purchaseReceipts).filter(([key]) => key.startsWith("deck:")).map(([, receipt]) => receipt).sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt)) });
});
app.post("/api/economy/buy-deck-product", async (req, res) => {
  try {
    const context = await requireAccountRecord(req, res); if (!context) return;
    res.json(await purchaseDeckProduct(context.account.id, req.body));
  } catch (error) { res.status(error.status || 409).json({ error: error.message || "Purchase was not confirmed. Retry the same request.", purchaseRejected: error.purchaseRejected === true }); }
});

app.post("/api/economy/buy-gameplay-pack", async (req, res) => {
  if (goldEconomy?.enabled) return res.status(409).json({ error: "Currency purchases of gameplay packs are retired. Existing cards and pack credits remain owned." });
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  try {
    const stats = context.account.stats || {};
    const purchase = buyGameplayPackCredit(stats, String(req.body?.currency || "gold"));
    const collection = normalizeCollection(stats);
    collection.packCredits += 1;
    stats.collection = collection;
    const updatedAt = new Date().toISOString();
    if (context.source === "supabase") {
      await patchSupabaseAccount(context.account.id, { stats, last_seen_at: updatedAt });
      const updated = await findSupabaseAccountById(context.account.id);
      res.json({ account: publicAccount(updated), purchase: { currency: purchase.currency, price: purchase.price } });
      return;
    }
    context.account.stats = stats;
    context.account.lastSeenAt = updatedAt;
    saveAccountStore(context.store);
    res.json({ account: publicAccount(context.account), purchase: { currency: purchase.currency, price: purchase.price } });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not buy a gameplay pack." });
  }
});

app.post("/api/economy/timetwister-purchase-link", async (req, res) => {
  if (goldEconomy?.enabled) return res.status(409).json({ error: "Gem payments are inactive. Existing premium balances are preserved." });
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  const product = resolveTimetwisterProduct(String(req.body?.productId || ""));
  if (!product) {
    res.status(400).json({ error: "Unknown Timetwister bundle." });
    return;
  }
  if (!PACK_PURCHASE_URL) {
    res.status(400).json({ error: "Timetwister checkout is not configured yet." });
    return;
  }
  const separator = PACK_PURCHASE_URL.includes("?") ? "&" : "?";
  res.json({
    product,
    checkoutUrl: `${PACK_PURCHASE_URL}${separator}product=${encodeURIComponent(product.id)}&productType=timetwisters&account=${encodeURIComponent(context.account.id)}`
  });
});

async function sendCollectorPackPurchaseLink(req, res) {
  const context = await requireAccountRecord(req, res);
  if (!context) return;

  const requestedProductId = String(req.body?.productId || req.body?.packId || "rumin-collector");
  const product = resolveCollectorPackProduct(requestedProductId);
  if (!product) {
    res.status(400).json({ error: "Unknown collector pack." });
    return;
  }
  if (product.available === false) {
    res.status(409).json({ error: product.unavailableReason || `${product.name} is not available yet.` });
    return;
  }
  if (!PACK_PURCHASE_URL) {
    res.status(400).json({ error: "Collector-pack purchases are not configured yet. Add PACK_PURCHASE_URL on the server to connect the $1 collector checkout link." });
    return;
  }

  const separator = PACK_PURCHASE_URL.includes("?") ? "&" : "?";
  res.json({
    product,
    checkoutUrl: `${PACK_PURCHASE_URL}${separator}pack=${encodeURIComponent(product.id)}&product=${encodeURIComponent(product.id)}&productType=${encodeURIComponent(PAID_COLLECTOR_ACQUISITION)}&account=${encodeURIComponent(context.account.id)}`
  });
}

app.post("/api/collection/collector-pack-purchase-link", sendCollectorPackPurchaseLink);
app.post("/api/collection/pack-purchase-link", sendCollectorPackPurchaseLink);

const collectorRedemptionQueues = new Map();
function requireOwnerAuthorization(req, res) {
  if (req.gauntletAdminAccount) return true;
  res.status(403).json({ error: "Gauntlet Admin authorization required." });
  return false;
}

app.route("/api/admin/session").get(adminSessionStatus).post(adminSessionStatus);
function adminSessionStatus(req, res) {
  res.set("Cache-Control", "no-store");
  res.json({ authorized: true, accountId: req.gauntletAdminAccount.id });
}

async function findCollectorFulfillmentAccount(input = {}) {
  const accountId = String(input.accountId || "").trim();
  const accountName = normalizeAccountName(input.accountName || input.account || "");
  if (useSupabaseStore()) {
    if (accountId) return findSupabaseAccountById(accountId);
    if (accountName) return findSupabaseAccountByName(accountName);
    return null;
  }
  const store = loadAccountStore();
  if (accountId) return store.accounts.find((account) => account.id === accountId) || null;
  return accountName ? findAccountByName(store, accountName) : null;
}

app.post("/api/admin/economy/fulfill-timetwisters", async (req, res) => {
  if (goldEconomy?.enabled) return res.status(409).json({ error: "New Gem fulfillment requires the separately approved payment ledger." });
  if (!requireOwnerAuthorization(req, res)) return;
  const account = await findCollectorFulfillmentAccount(req.body || {});
  if (!account) {
    res.status(404).json({ error: "Gauntlet account was not found." });
    return;
  }
  try {
    const stats = account.stats || {};
    const result = grantTimetwisters(stats, String(req.body?.productId || ""), String(req.body?.transactionId || ""));
    if (!result.alreadyGranted) {
      if (useSupabaseStore()) await patchSupabaseAccount(account.id, { stats, last_seen_at: new Date().toISOString() });
      else {
        const store = loadAccountStore();
        const stored = store.accounts.find((entry) => entry.id === account.id);
        if (!stored) throw new Error("Gauntlet account was not found.");
        stored.stats = stats;
        stored.lastSeenAt = new Date().toISOString();
        saveAccountStore(store);
      }
    }
    const updated = useSupabaseStore() && !result.alreadyGranted ? await findSupabaseAccountById(account.id) : { ...account, stats };
    res.json({ account: publicAccount(updated), product: result.product, alreadyGranted: result.alreadyGranted });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not fulfill Timetwisters." });
  }
});

function verifyCollectorClaimToken(token, res) {
  const verification = verifyCollectorEntitlement(token, COLLECTOR_ENTITLEMENT_SECRET);
  if (!verification.valid) {
    res.status(400).json({ code: verification.code, error: verification.message });
    return null;
  }
  const product = resolveCollectorEntitlementProduct(verification.payload.productId);
  if (!product || product.productType !== verification.payload.productType) {
    res.status(400).json({ code: "UNKNOWN_COLLECTOR_PRODUCT", error: "Unknown physical collector product." });
    return null;
  }
  return { entitlement: verification.payload, product };
}

function collectorClaimResponse(account, entitlement, product, receipt = null) {
  return {
    entitlement: {
      schemaVersion: entitlement.schemaVersion,
      entitlementId: entitlement.entitlementId,
      productId: entitlement.productId,
      productType: entitlement.productType,
      issuanceSource: entitlement.issuanceSource,
      issuedAt: entitlement.issuedAt,
      expiresAt: entitlement.expiresAt
    },
    boundAccount: { id: account.id, name: account.name },
    product: publicCollectorEntitlementProduct(product),
    status: receipt ? "already-redeemed" : "available",
    receipt
  };
}

async function withCollectorAccountLock(accountId, task) {
  const previous = collectorRedemptionQueues.get(accountId) || Promise.resolve();
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const tail = previous.catch(() => {}).then(() => gate);
  collectorRedemptionQueues.set(accountId, tail);
  await previous.catch(() => {});
  try {
    return await task();
  } finally {
    release();
    if (collectorRedemptionQueues.get(accountId) === tail) collectorRedemptionQueues.delete(accountId);
  }
}

async function persistCollectorEntitlementRedemption(accountId, entitlement, redeemedAt = new Date().toISOString()) {
  return withCollectorAccountLock(accountId, async () => {
    if (useSupabaseStore()) {
      const account = await findSupabaseAccountById(accountId);
      if (!account) throw new Error("Gauntlet account was not found.");
      const stats = account.stats || {};
      const result = redeemCollectorEntitlementStats(stats, entitlement, { redeemedAt });
      if (!result.alreadyRedeemed) {
        await patchSupabaseAccount(accountId, { stats, last_seen_at: redeemedAt });
      }
      const updated = result.alreadyRedeemed ? account : await findSupabaseAccountById(accountId);
      return { ...result, account: publicAccount(updated) };
    }

    const store = loadAccountStore();
    const account = store.accounts.find((entry) => entry.id === accountId);
    if (!account) throw new Error("Gauntlet account was not found.");
    account.stats = account.stats || {};
    const result = redeemCollectorEntitlementStats(account.stats, entitlement, { redeemedAt });
    if (!result.alreadyRedeemed) {
      account.lastSeenAt = redeemedAt;
      saveAccountStore(store);
    }
    return { ...result, account: publicAccount(account) };
  });
}

async function persistCollectorEntitlementIssuance(accountId, entitlement) {
  return withCollectorAccountLock(accountId, async () => {
    const recordIssuance = (account) => {
      account.stats = account.stats || {};
      const collection = normalizeCollection(account.stats);
      const existing = collection.collectorIssuanceReceipts?.[entitlement.entitlementId];
      if (existing) return { account, receipt: existing, alreadyIssued: true };
      const receipt = {
        entitlementId: entitlement.entitlementId,
        accountId,
        productId: entitlement.productId,
        productType: entitlement.productType,
        issuanceSource: entitlement.issuanceSource,
        issuedAt: entitlement.issuedAt,
        expiresAt: entitlement.expiresAt,
        externalReferenceHash: entitlement.externalReferenceHash
      };
      collection.collectorIssuanceReceipts = {
        ...collection.collectorIssuanceReceipts,
        [receipt.entitlementId]: receipt
      };
      account.stats.collection = collection;
      return { account, receipt, alreadyIssued: false };
    };

    if (useSupabaseStore()) {
      const account = await findSupabaseAccountById(accountId);
      if (!account) throw new Error("Gauntlet account was not found.");
      const result = recordIssuance(account);
      if (!result.alreadyIssued) await patchSupabaseAccount(accountId, { stats: account.stats, last_seen_at: entitlement.issuedAt });
      return result;
    }

    const store = loadAccountStore();
    const account = store.accounts.find((entry) => entry.id === accountId);
    if (!account) throw new Error("Gauntlet account was not found.");
    const result = recordIssuance(account);
    if (!result.alreadyIssued) saveAccountStore(store);
    return result;
  });
}

app.post("/api/admin/collector-entitlements/issue", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!requireOwnerAuthorization(req, res)) return;
  try {
    const account = await findCollectorFulfillmentAccount(req.body || {});
    if (!account) {
      res.status(404).json({ error: "Gauntlet account was not found." });
      return;
    }
    const issued = issueCollectorEntitlement({
      accountId: account.id,
      productId: req.body?.productId,
      issuanceSource: req.body?.issuanceSource || req.body?.source,
      externalReference: req.body?.externalReference || req.body?.orderReference,
      expiresAt: req.body?.expiresAt || null
    }, COLLECTOR_ENTITLEMENT_SECRET);
    await persistCollectorEntitlementIssuance(account.id, issued.payload);
    res.json({
      entitlement: collectorClaimResponse(account, issued.payload, resolveCollectorEntitlementProduct(issued.payload.productId)).entitlement,
      product: publicCollectorEntitlementProduct(resolveCollectorEntitlementProduct(issued.payload.productId)),
      token: issued.token,
      claimUrl: `${PUBLIC_CLIENT_URL.replace(/\/$/, "")}/?claim=${encodeURIComponent(issued.token)}`,
      nonTransferable: true
    });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not issue collector entitlement." });
  }
});

app.post("/api/collection/collector-entitlement/preview", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  const verified = verifyCollectorClaimToken(req.body?.token, res);
  if (!verified) return;
  if (verified.entitlement.accountId !== context.account.id) {
    res.status(403).json({
      code: "ENTITLEMENT_ACCOUNT_MISMATCH",
      error: "This collector entitlement belongs to another Gauntlet account."
    });
    return;
  }
  const collection = normalizeCollection(context.account.stats || {});
  const receipt = collection.collectorRedemptionReceipts?.[verified.entitlement.entitlementId] || null;
  res.json(collectorClaimResponse(context.account, verified.entitlement, verified.product, receipt));
});

app.post("/api/collection/collector-entitlement/redeem", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  const verified = verifyCollectorClaimToken(req.body?.token, res);
  if (!verified) return;
  if (verified.entitlement.accountId !== context.account.id) {
    res.status(403).json({
      code: "ENTITLEMENT_ACCOUNT_MISMATCH",
      error: "This collector entitlement belongs to another Gauntlet account."
    });
    return;
  }
  try {
    const result = await persistCollectorEntitlementRedemption(context.account.id, verified.entitlement);
    res.json({
      ...collectorClaimResponse(result.account, verified.entitlement, verified.product, result.receipt),
      alreadyRedeemed: result.alreadyRedeemed,
      grantedVariants: result.grantedVariants,
      account: result.account
    });
  } catch (_error) {
    res.status(500).json({ error: "Could not redeem collector entitlement." });
  }
});

app.post("/api/collection/save-constructed-deck", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;

  try {
    const stats = context.account.stats || {};
    const { record, playableDeck: savedConstructedDeck } = saveConstructedDeckToLibrary(stats, req.body || {}, context.account.id);

    if (context.source === "supabase") {
      await patchSupabaseAccount(context.account.id, { stats, last_seen_at: savedConstructedDeck.savedAt });
      const updated = await findSupabaseAccountById(context.account.id);
      res.json({ account: publicAccount(updated), savedConstructedDeck, deck: record });
      return;
    }

    context.account.stats = stats;
    context.account.lastSeenAt = savedConstructedDeck.savedAt;
    saveAccountStore(context.store);
    res.json({ account: publicAccount(context.account), savedConstructedDeck, deck: record });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not save constructed deck." });
  }
});

app.patch("/api/decks/:deckId", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  try {
    const stats = context.account.stats || {};
    const deck = updateDeckLibraryRecord(stats, String(req.params.deckId || ""), req.body || {});
    const updatedAt = new Date().toISOString();
    if (context.source === "supabase") {
      await patchSupabaseAccount(context.account.id, { stats, last_seen_at: updatedAt });
      const updated = await findSupabaseAccountById(context.account.id);
      res.json({ account: publicAccount(updated), deck });
      return;
    }
    context.account.stats = stats;
    context.account.lastSeenAt = updatedAt;
    saveAccountStore(context.store);
    res.json({ account: publicAccount(context.account), deck });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not update deck." });
  }
});

app.get("/api/friends", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  res.json(await getFriendPayload(context));
});

app.post("/api/friends", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;

  const friendName = normalizeAccountName(req.body?.name);
  const friend = context.source === "supabase"
    ? await findSupabaseAccountByName(friendName)
    : findAccountByName(context.store, friendName);
  if (!friend) {
    res.status(404).json({ error: "No account found with that name." });
    return;
  }
  if (friend.id === context.account.id) {
    res.status(400).json({ error: "You cannot add yourself as a friend." });
    return;
  }

  if (context.source === "supabase") {
    const rows = [
      { account_id: context.account.id, friend_id: friend.id },
      { account_id: friend.id, friend_id: context.account.id }
    ];
    await supabaseRequest("gauntlet_friends?on_conflict=account_id,friend_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows)
    });
    await patchSupabaseAccount(context.account.id, { last_seen_at: new Date().toISOString() });
  } else {
    friend.friends = Array.isArray(friend.friends) ? friend.friends : [];
    if (!context.account.friends.includes(friend.id)) context.account.friends.push(friend.id);
    if (!friend.friends.includes(context.account.id)) friend.friends.push(context.account.id);
    context.account.lastSeenAt = new Date().toISOString();
    saveAccountStore(context.store);
  }
  res.json(await getFriendPayload(context));
});

app.delete("/api/friends/:friendId", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;

  const friendId = req.params.friendId;
  if (context.source === "supabase") {
    await supabaseRequest(`gauntlet_friends?account_id=eq.${encodeURIComponent(context.account.id)}&friend_id=eq.${encodeURIComponent(friendId)}`, { method: "DELETE" });
    await supabaseRequest(`gauntlet_friends?account_id=eq.${encodeURIComponent(friendId)}&friend_id=eq.${encodeURIComponent(context.account.id)}`, { method: "DELETE" });
    await patchSupabaseAccount(context.account.id, { last_seen_at: new Date().toISOString() });
  } else {
    const friend = context.store.accounts.find((entry) => entry.id === friendId);
    context.account.friends = context.account.friends.filter((id) => id !== friendId);
    if (friend) {
      friend.friends = Array.isArray(friend.friends) ? friend.friends.filter((id) => id !== context.account.id) : [];
    }
    context.account.lastSeenAt = new Date().toISOString();
    saveAccountStore(context.store);
  }
  res.json(await getFriendPayload(context));
});

app.post("/api/friends/:friendId/messages", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;

  const friend = context.source === "supabase"
    ? await findSupabaseAccountById(req.params.friendId)
    : context.store.accounts.find((entry) => entry.id === req.params.friendId);
  const isFriend = context.source === "supabase"
    ? (await supabaseRequest(`gauntlet_friends?account_id=eq.${encodeURIComponent(context.account.id)}&friend_id=eq.${encodeURIComponent(req.params.friendId)}&select=friend_id`)).length > 0
    : !!friend && context.account.friends.includes(friend.id);
  if (!friend || !isFriend) {
    res.status(404).json({ error: "Friend not found." });
    return;
  }

  const text = String(req.body?.text || "").trim().slice(0, 500);
  if (!text) {
    res.status(400).json({ error: "Enter a message first." });
    return;
  }

  const now = new Date().toISOString();
  const message = {
    id: crypto.randomUUID(),
    fromId: context.account.id,
    fromName: context.account.name,
    toId: friend.id,
    toName: friend.name,
    text,
    createdAt: now
  };
  if (context.source === "supabase") {
    await supabaseRequest("gauntlet_friend_messages", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        id: message.id,
        from_id: message.fromId,
        to_id: message.toId,
        text: message.text,
        created_at: message.createdAt
      })
    });
    await patchSupabaseAccount(context.account.id, { last_seen_at: now });
  } else {
    friend.messages = Array.isArray(friend.messages) ? friend.messages : [];
    context.account.messages.push(message);
    friend.messages.push(message);
    context.account.lastSeenAt = now;
    saveAccountStore(context.store);
  }
  res.json(await getFriendPayload(context));
});

app.patch("/api/friend-challenges/:challengeId", async (req, res) => {
  const context = await requireAccountRecord(req, res);
  if (!context) return;
  try {
    const status = req.body?.action === "cancel" ? "cancelled" : req.body?.action === "decline" ? "declined" : "";
    if (!status) {
      res.status(400).json({ error: "Choose decline or cancel." });
      return;
    }
    const challenge = await updateFriendChallengeStatus(req.params.challengeId, context.account.id, status);
    const roomState = getRoom(challenge.roomCode);
    if (roomState?.friendChallengeId === challenge.id) {
      roomState.invitedAccountId = null;
      io.to(roomState.roomCode).emit("friendChallengeStatus", {
        challengeId: challenge.id,
        status,
        message: status === "declined" ? `${challenge.toName} declined the challenge.` : `${challenge.fromName} cancelled the challenge.`
      });
    }
    res.json({ challenge });
  } catch (error) {
    res.status(400).json({ error: error.message || "Could not update challenge." });
  }
});

app.get("/api/admin/account-stats", async (req, res) => {
  if (!requireOwnerAuthorization(req, res)) return;

  const accounts = useSupabaseStore()
    ? (await supabaseRequest("gauntlet_accounts?select=*")).map(accountFromSupabaseRow)
    : loadAccountStore().accounts;
  res.json({
    storage: useSupabaseStore() ? "supabase" : "local-json",
    totalAccounts: accounts.length,
    accounts: accounts.map((account) => ({
      name: account.name,
      createdAt: account.createdAt,
      lastLoginAt: account.lastLoginAt || null,
      lastSeenAt: account.lastSeenAt || null,
      gamesCreated: account.stats?.gamesCreated || 0,
      gamesJoined: account.stats?.gamesJoined || 0,
      gamesSpectated: account.stats?.gamesSpectated || 0,
      gamesWon: account.stats?.gamesWon || 0,
      gamesLost: account.stats?.gamesLost || 0,
      gamesDrawn: account.stats?.gamesDrawn || 0
    }))
  });
});

app.get("/api/admin/faction-stats", async (req, res) => {
  if (!requireOwnerAuthorization(req, res)) return;

  try {
    const store = await loadFactionStatsStore();
    res.json(getFactionStatsSummary(store));
  } catch (error) {
    console.error("[FactionStats] Failed to load faction stats", error);
    res.status(500).json({ error: "Could not load faction stats." });
  }
});

app.get("/api/leaderboard", async (req, res) => {
  // Use the committed account rows for standings and viewer authentication.
  // Rendering an account profile can open a Gold wallet.
  res.set("Cache-Control", "private, no-store");
  const accounts = await readCommittedStandingsAccounts();
  const lifetimeLeaderboard = accounts
    .map((account) => {
      const hasRankedStats =
        (account.stats?.rankedGamesPlayed || 0) > 0 ||
        (account.stats?.rankedGamesWon || 0) > 0 ||
        (account.stats?.rankedGamesLost || 0) > 0 ||
        (account.stats?.rankedGamesDrawn || 0) > 0;
      const wins = hasRankedStats ? account.stats?.rankedGamesWon || 0 : account.stats?.gamesWon || 0;
      const losses = hasRankedStats ? account.stats?.rankedGamesLost || 0 : account.stats?.gamesLost || 0;
      const draws = hasRankedStats ? account.stats?.rankedGamesDrawn || 0 : account.stats?.gamesDrawn || 0;
      const gamesPlayed = wins + losses + draws;
      const decidedGames = wins + losses;
      const winRate = decidedGames > 0 ? Math.round((wins / decidedGames) * 1000) / 10 : 0;
      return {
        accountId: account.id,
        name: account.name,
        wins,
        losses,
        draws,
        gamesPlayed,
        winRate
      };
    })
    .filter((entry) => entry.gamesPlayed > 0)
    .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || a.losses - b.losses || a.name.localeCompare(b.name))
    .slice(0, 25);

  const season = require("./seasons").getCurrentSeason();
  const standings = buildSeasonStandings(accounts, season);
  const authHeader = req.get("authorization") || "";
  const viewerSession = verifyAuthToken(authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "");
  const viewer = viewerSession && accountWithCurrentSession(accounts.find((account) => account.id === viewerSession.id), viewerSession);
  res.json({
    season: publicSeasonDefinition(season),
    standings: standings.slice(0, 25),
    playerStanding: viewer ? standings.find((entry) => entry.accountId === viewer.id) || null : null,
    leaderboard: standings.slice(0, 25),
    lifetimeLeaderboard
  });
});

function profileForDeck(player) {
  const profile = clonePlain(player.profile || {}), back = player.savedConstructedDeck?.cardBackId;
  if (profile.equipment) profile.equipment = require("./cosmeticEquipment").revalidate(profile.equipment, player.accountId && goldEconomy?.enabled ? goldEconomy.accountGrants(player.accountId) : []);
  if (back && PROGRESSION_COSMETICS.cardBacks[back]) profile.cosmetics = { ...profile.cosmetics, selectedCardBack: back };
  return Object.keys(profile).length ? profile : null;
}

function getCampaignNarration(chapterId) {
  return CAMPAIGN_NARRATION[chapterId] || {};
}

function getCampaignChapter(factionId, chapterId, resolved = null) {
  const published = resolved || contentPublication?.active();
  if (published) return published.manifest.campaigns[factionId]?.chapters.find((entry) => entry.id === chapterId) || null;
  const chapter = (campaignChapters[factionId] || []).find((entry) => entry.id === chapterId) || null;
  return chapter ? { ...chapter, ...getCampaignNarration(chapter.id) } : null;
}

function buildCampaignEndDialogue(chapter = {}, faction = null) {
  if (Array.isArray(chapter.endDialogue) && chapter.endDialogue.length > 0) {
    return chapter.endDialogue;
  }
  const playableName = chapter.playableName || faction?.commander?.name || faction?.name || "Commander";
  const opponentName = chapter.opponentName || "Opponent";
  const lines = [];
  if (chapter.afterBattle) lines.push(`Narrator: ${chapter.afterBattle}`);
  lines.push(`${playableName}: This victory will shape what comes next.`);
  lines.push(`${opponentName}: Then carry it carefully. The next battle will remember this one.`);
  return lines;
}

function activeCampaignChapters(factionId, resolved = null) {
  return (resolved || contentPublication?.active())?.manifest.campaigns[factionId]?.chapters || campaignChapters[factionId] || [];
}

function getCampaignChapterIndex(factionId, chapterId, resolved = null) {
  return activeCampaignChapters(factionId, resolved).findIndex((chapter) => chapter.id === chapterId);
}

function getCampaignEncounterSetup(factionId, chapterId) {
  return activeCampaignChapters(factionId).find((chapter) => chapter.id === chapterId)?.setup
    || encounterDefaults[chapterId];
}

function isCampaignChapterUnlocked(stats = {}, factionId, chapterId, resolved = null) {
  const chapters = activeCampaignChapters(factionId, resolved);
  const chapterIndex = getCampaignChapterIndex(factionId, chapterId, resolved);
  if (chapterIndex <= 0) return chapterIndex === 0;
  const progression = normalizeProgression(stats);
  const completed = Array.isArray(progression.campaign[factionId]) ? progression.campaign[factionId] : [];
  return completed.includes(chapters[chapterIndex - 1]?.id);
}

function getCampaignDifficulty(factionId, chapterId, setup) {
  const resolvedSetup = setup || getCampaignEncounterSetup(factionId, chapterId);
  if (!resolvedSetup) throw new Error("Unknown encounter setup.");
  return campaignDifficulty(resolvedSetup);
}

function getCampaignDeckAdditions(factionId, chapterIndex, side = "player", setup, manifest = getPublicGameContent()) {
  const chapterId = manifest.campaigns[factionId]?.chapters[chapterIndex]?.id;
  const resolvedSetup = setup || getCampaignEncounterSetup(factionId, chapterId);
  const chapters = manifest.campaigns[factionId]?.chapters || [];
  const explicitIds = resolvedSetup?.[side === "player" ? "playerAdditions" : "bossAdditions"] || [];
  return resolveCampaignFactionCards({ cards: manifest.cards, factionId, chapterIndex, chapterCount: chapters.length, explicitIds })
    .filter(card => contentAvailable(card, "encounters"))
    .map((card) => getPlayableCollectionCard(card, { suit: card.suit, replacementSuit: card.suit }, manifest));
}

function getCampaignBossAbility(factionId, chapterIndex, chapter = {}) {
  const setup = chapter.setup || encounterDefaults[chapter.id || activeCampaignChapters(factionId)[chapterIndex]?.id];
  return setup ? clonePlain(setup.bossAbility) : null;
}

function getCampaignBossPowerProfile(faction, chapter = {}, bossAbility = null) {
  const opponentName = chapter.opponentName || "Campaign Boss";
  const title = chapter.title || "Campaign Battle";
  const factionName = faction?.name || "Faction";
  return {
    commander: {
      name: opponentName,
      image: faction?.commander?.image || faction?.cardImage || null,
      text: bossAbility?.text || "This opponent uses scripted campaign attacks."
    },
    city: {
      name: `${title} Battlefield`,
      image: faction?.city?.image || faction?.cardImage || null,
      text: `Campaign arena for ${opponentName}. The boss follows the ${factionName} story battle script instead of the normal player city ability.`
    },
    general: {
      name: `${opponentName} Tactics`,
      image: faction?.general?.image || faction?.cardImage || null,
      text: `Each boss turn, ${opponentName} has up to ${getCampaignDifficulty(faction?.id, chapter.id, chapter.setup).attacksPerTurn} scripted actions shared between attacks and blocks.`
    }
  };
}

const basicGameProfile = {
  id: "basic",
  name: "Basic Gauntlet",
  cardImage: null,
  commander: null,
  city: null,
  general: null
};

function getLobbyGameMode(roomState) {
  if (roomState.lobby.gameMode === "draft") return "draft";
  if (roomState.lobby.gameMode === "freeForAll") return "freeForAll";
  return roomState.lobby.gameMode === "basic" ? "basic" : "factions";
}

function normalizeDuelPlayerIds(game) {
  if (!game || !["basic", "factions"].includes(game.gameMode)) return game;
  // Unversioned saved duels predate paid support; never opt them into v12.
  if (!game.rulesVersion) game.rulesVersion = "gauntlet-duel-v11";
  for (const playerNum of [1, 2]) {
    if (game.players?.[playerNum]) game.players[playerNum].id = playerNum;
  }
  return game;
}

// ============ GAME STATE STORAGE ============
const rooms = new Map();
const durableRooms = remoteRoomsEnabled ? require("./durableRoomBoundary").createDurableRoomBoundary({
  rooms,
  store: roomStateStore,
  additionalState: () => remoteOperations?.comparisonState() || null,
  beforeCommit: async () => { await remoteOperations?.save(); }
}) : null;
durableRooms?.wrapBroadcast(io.sockets.adapter);
const runRoomOperation = work => durableRooms ? durableRooms.run(work) : work();
let roomStatePersistTimer = null;
let roomRecoveryInitialized = false;
const matchmakingQueue = [];
const eventMatchmakingQueues = new Map();
const draftLeagueQueues = {
  player: [],
  bot: [],
  sealed: []
};

function listSpectatableSeasonMatches(season = getActiveSeason()) {
  if (!season) return [];
  return [...rooms.values()]
    .filter((roomState) => roomState.ranked
      && !roomState.draftLeague
      && roomState.season?.seasonId === season.seasonId
      && roomState.game
      && roomState.game.phase !== "gameOver"
      && roomState.lifecycle?.status !== "completed")
    .map((roomState) => {
      const game = roomState.game;
      const series = roomState.bestOf3Series || game.bestOf3Series || null;
      return {
        roomCode: roomState.roomCode,
        matchId: game.matchId || roomState.matchMetadata?.matchId || null,
        season: clonePlain(roomState.season),
        mode: game.gameMode || roomState.lobby.gameMode || "factions",
        format: roomState.season.format,
        bestOf: Number(series?.bestOf || 1),
        seriesScore: series ? clonePlain(series.scores || {}) : null,
        turn: Number(game.turn || 1),
        spectatorCount: roomState.lobby.spectators.length,
        players: [1, 2].map((playerNum) => ({
          playerNum,
          displayName: game.players?.[playerNum]?.accountName
            || roomState.lobby.players?.[playerNum]?.accountName
            || `Player ${playerNum}`,
          factionId: game.players?.[playerNum]?.faction?.id
            || roomState.lobby.players?.[playerNum]?.factionId
            || null,
          factionName: game.players?.[playerNum]?.faction?.name || null
        }))
      };
    })
    .sort((a, b) => a.roomCode.localeCompare(b.roomCode));
}

app.get("/api/seasons/active", (_req, res) => {
  const season = getActiveSeason();
  if (!season) {
    res.status(404).json({ error: "No competitive season is active." });
    return;
  }
  res.json({ season: publicSeasonDefinition(season) });
});

app.get("/api/seasons/active/matches", (_req, res) => {
  const season = getActiveSeason();
  if (!season) {
    res.json({ season: null, matches: [] });
    return;
  }
  res.json({ season: publicSeasonDefinition(season), matches: listSpectatableSeasonMatches(season) });
});

function studioActiveRooms() {
  const now = Date.now();
  return [...rooms.values()].map((roomState) => {
    const game = roomState.game || null;
    const startedAt = roomState.matchMetadata?.startedAt || roomState.lifecycle?.createdAt || null;
    return {
      roomCode: roomState.roomCode,
      matchId: game?.matchId || roomState.matchMetadata?.matchId || null,
      mode: game?.gameMode || roomState.lobby?.gameMode || "lobby",
      ranked: !!roomState.ranked,
      season: roomState.season ? publicSeasonDefinition(roomState.season) : null,
      turn: Number(game?.turn || 0),
      phase: game?.phase || (roomState.draft ? "draft" : "lobby"),
      lifecycleStatus: roomState.lifecycle?.status || "active",
      spectatorCount: Number(roomState.lobby?.spectators?.length || 0),
      startedAt,
      ageSeconds: startedAt ? Math.max(0, Math.round((now - Date.parse(startedAt)) / 1000)) : null,
      players: Object.entries(game?.players || roomState.lobby?.players || {}).map(([playerNum, player]) => ({
        playerNum: Number(playerNum),
        displayName: player?.accountName || player?.guestName || `Player ${playerNum}`,
        factionId: player?.faction?.id || player?.factionId || null,
        connected: player?.connected !== false
      }))
    };
  }).sort((left, right) => Number(right.ageSeconds || 0) - Number(left.ageSeconds || 0));
}

async function loadStudioAccounts() {
  return useSupabaseStore()
    ? (await supabaseRequest("gauntlet_accounts?select=*")).map(accountFromSupabaseRow)
    : loadAccountStore().accounts;
}

async function studioMatchState(accounts) {
  const recordsById = new Map();
  const [results, archiveIndexes] = await Promise.all([
    Promise.allSettled(accounts.map((account) => listMatchRecordsByAccount(account.id, 30))),
    matchArchive.list({ limit: 30 })
  ]);
  results.forEach((result) => {
    if (result.status !== "fulfilled") return;
    result.value.forEach((record) => recordsById.set(record.matchId, record));
  });
  const archivedRecords = await Promise.all(archiveIndexes.map((entry) => matchArchive.findById(entry.matchId)));
  archivedRecords.filter(Boolean).forEach((entry) => recordsById.set(entry.record.matchId, entry.record));
  const records = [...recordsById.values()].sort((left, right) => Date.parse(right.completedAt || 0) - Date.parse(left.completedAt || 0));
  const availableIds = new Set(recordsById.keys());
  const unavailableReferences = new Map();
  accounts.forEach((account) => {
    normalizeProgression(account.stats || {}).matchHistory.forEach((reference) => {
      if (!availableIds.has(reference.matchId)) unavailableReferences.set(reference.matchId, reference);
    });
  });
  return {
    records,
    unavailableReferences: [...unavailableReferences.values()]
  };
}

function studioCollectorState(accounts) {
  const issuances = [];
  const redemptions = [];
  accounts.forEach((account) => {
    const collection = normalizeCollection(account.stats || {});
    Object.values(collection.collectorIssuanceReceipts || {}).forEach((receipt) => issuances.push({
      ...receipt,
      account: { id: account.id, name: account.name },
      redeemed: !!collection.collectorRedemptionReceipts?.[receipt.entitlementId]
    }));
    Object.values(collection.collectorRedemptionReceipts || {}).forEach((receipt) => redemptions.push({
      ...receipt,
      account: { id: account.id, name: account.name }
    }));
  });
  return {
    issuedCount: issuances.length,
    redeemedCount: redemptions.length,
    pendingCount: issuances.filter((receipt) => !receipt.redeemed).length,
    issuances: issuances.sort((left, right) => Date.parse(right.issuedAt || 0) - Date.parse(left.issuedAt || 0)).slice(0, 50),
    redemptions: redemptions.sort((left, right) => Date.parse(right.redeemedAt || 0) - Date.parse(left.redeemedAt || 0)).slice(0, 50)
  };
}

const { buildCatalog, createAdminData, registerAdminRoutes } = require("./adminData");
const adminRuntime = {
      progression: normalizeProgression,
      collection: normalizeCollection,
      decks: normalizeDeckLibrary,
      season: () => publicSeasonDefinition(require("./seasons").getCurrentSeason()),
      encounter: (factionId, chapter, index) => ({
        difficulty: getCampaignDifficulty(factionId, chapter.id, chapter.setup),
        bossAbility: getCampaignBossAbility(factionId, index, chapter),
        deckPlan: Object.fromEntries(["player", "boss"].map((side) => [side, {
          additions: (chapter.setup || encounterDefaults[chapter.id])[side === "player" ? "playerAdditions" : "bossAdditions"],
          suitAssignment: "Randomized at match creation"
        }]))
      })
    };
const publicationBaseline = createAuthoredBaseline(buildCatalog(adminRuntime));
if (process.env.GAUNTLET_MEDIA_PROVIDER && process.env.GAUNTLET_MEDIA_PROVIDER !== "supabase") throw new Error("Unsupported immutable media provider.");
const mediaStore = process.env.GAUNTLET_MEDIA_PROVIDER === "supabase" ? require("./remoteMediaStore").createRemoteMediaStore({ request: supabaseRequest, storageRequest: supabaseStorageRequest,
  maxBytes: Number(process.env.GAUNTLET_MEDIA_MAX_BYTES || 256 * 1024 * 1024), imageUploadBytes:Number(process.env.GAUNTLET_MEDIA_IMAGE_UPLOAD_BYTES||3*1024*1024),audioUploadBytes:Number(process.env.GAUNTLET_MEDIA_AUDIO_UPLOAD_BYTES||10*1024*1024) }) : null;
if (mediaStore && !useSupabaseStore()) throw new Error("Immutable media requires server Supabase credentials.");
if (process.env.GAUNTLET_PRIVATE_AUTHORING_PROVIDER && !["supabase", "github"].includes(process.env.GAUNTLET_PRIVATE_AUTHORING_PROVIDER)) throw new Error("Unsupported private authoring provider.");
const privateAuthoringStore = process.env.GAUNTLET_PRIVATE_AUTHORING_PROVIDER === "supabase"
  ? require("./privateAuthoringStore").createPrivateAuthoringStore({ request: supabaseRequest }) : null;
if (privateAuthoringStore && (!useSupabaseStore() || process.env.GAUNTLET_CONTENT_PROVIDER === "file")) throw new Error("Private Supabase authoring requires backend Supabase credentials and the GitHub publication provider.");
contentPublication = (process.env.GAUNTLET_CONTENT_PROVIDER === "github" || ((process.env.NODE_ENV === "production" || process.env.RENDER === "true") && process.env.GAUNTLET_CONTENT_PROVIDER !== "file"))
  ? require("./githubContentPublication").createGitHubContentPublication({ baseline: publicationBaseline, draftStore: privateAuthoringStore, mediaStore, dataOnly: process.env.GAUNTLET_DATA_RELEASES === "true", runtimeCapabilities: () => paraRuntime?.status() || { enabled: false }, economyCapabilities: () => goldEconomy?.status() || { enabled: false } })
  : createContentPublication({
  baseline: publicationBaseline,
  mediaStore,
  directory: runtimeStorage.paths.content,
  provider: process.env.GAUNTLET_CONTENT_PUBLICATION_PROVIDER || "local",
  runtimeCapabilities: () => paraRuntime?.status() || { enabled: false },
  economyCapabilities: () => goldEconomy?.status() || { enabled: false },
  writable: process.env.NODE_ENV !== "production" || !!process.env.GAUNTLET_CONTENT_DATA_DIR || runtimeStorageStatus.persistentMountVerified
});
registerContentPublicationRoutes(app, contentPublication);
require("./seasons").setSeasonProvider(() => {
  const resolved = contentPublication.active();
  return (resolved.manifest.competition?.ranked || []).map(row => require("./competitionConfig").season(row, resolved.releaseId));
});
require("./events").setEventProvider(() => {
  const resolved = contentPublication.active();
  return (resolved.manifest.competition?.events || []).map(row => require("./competitionConfig").event(row, resolved.releaseId));
});
require("./adminWorkshopData").registerAdminWorkshopRoutes(app, { publication: contentPublication });
const { createParaRuntime, registerParaRoutes } = require("./paraRuntime");
paraRuntime = createParaRuntime({ filename: runtimeStorage.paths.para && remoteOperationsEnabled ? ":memory:" : runtimeStorage.paths.para, publication: contentPublication });
registerParaRoutes(app, paraRuntime, requireAccountRecord);
goldEconomy = require("./goldEconomy").createGoldEconomy({ legacyGoldImport: process.env.GAUNTLET_GOLD_MIGRATION === "legacy-opening-v1", gemsEnabled: process.env.GAUNTLET_GEMS_ENABLED === "true", filename: runtimeStorage.paths.economy && remoteOperationsEnabled ? ":memory:" : runtimeStorage.paths.economy, publication: contentPublication });
if(remoteOperationsEnabled) remoteOperations=require("./remoteOperationalStore").createRemoteOperationalStore({request:supabaseRequest,
  stores:{...(paraRuntime.enabled?{para:paraRuntime.persistence}:{}),...(goldEconomy.enabled?{gold:goldEconomy.persistence}:{})}});
const paymentService = require("./paymentService").createPaymentService({ ledger: goldEconomy.payments });
require("./paymentService").registerPaymentRoutes(app, paymentService, { requireAccount: requireAccountRecord });
require("./economyRoutes").registerEconomyRoutes(app, goldEconomy, { paymentService, requireAccount: requireAccountRecord, records: listMatchRecordsByAccount, findRecord: findPublishedMatchRecordById,
  listAccounts: loadStudioAccounts, refundDeck: refundDeckProduct, equip: equipCosmetic, accountView: publicAccount,
  findAccount: async (id) => useSupabaseStore() ? findSupabaseAccountById(id) : loadAccountStore().accounts.find((a) => a.id === id) });
const paraQueue = new Map();
function removeFromParaQueue(socketId) { for (const [id, entry] of paraQueue) if (entry.socketId === socketId) paraQueue.delete(id); }
async function recoverParaMatches() {
  return paraRuntime.recover(findMatchRecordById, (id) => [...rooms.values()].some((room) => room.game?.matchId === id));
}
const { createAdminPlaytests, registerAdminPlaytestRoutes } = require("./adminPlaytest");
const adminPlaytests = createAdminPlaytests({ publication: contentPublication, chooseAi: chooseSemanticTrainingAiCommand,
  createGame(resolved, selection, id) {
    const factionId = selection.factionId || "rumin";
    const opponentFactionId = selection.opponentFactionId || factionId;
    if (!resolved.factions[factionId]) throw Object.assign(new Error("Unknown faction."), { status: 422 });
    const room = { roomCode: id, lobby: { gameMode: "factions", players: {
      1: { factionId, accountName: "Admin playtest", connected: true },
      2: { factionId: opponentFactionId, accountName: resolved.manifest.trainingOpponent.name, opponentKind: "training-ai", connected: true, isAI: true }
    } } };
    if (selection.encounterId) {
      prepareCampaignRoom(room, resolved, factionId, selection.encounterId);
      room.lobby.players[2].accountName = room.lobby.campaign.opponentName;
    } else {
      // Populate both decks from the selected draft faction to exercise its effects.
      for (const player of [1, 2]) room.lobby.players[player].savedConstructedDeck = { cards: resolved.manifest.cards.filter((card) => card.factionId === room.lobby.players[player].factionId).map((card, index) => ({ ...card, suit: DRAFT_CARD_SUITS[index % 4] })) };
      if (selection.templateId) {
        const template = resolved.manifest.deckTemplates.find(row => row.id === selection.templateId);
        const loadout = resolveComposition(template.composition, resolved.manifest);
        room.lobby.players[1].generalId = loadout.general.id;
        room.lobby.players[1].savedConstructedDeck = { cards: loadout.cards, templateId: template.id, templateRevision: template.revision };
      }
    }
    createGameFromLobby(room, { contentRelease: resolved, isolatedPlaytest: true, ruleModifierId: selection.ruleModifierId, seed: "gauntlet-admin-playtest", matchMetadata: { matchId: id, startedAt: new Date().toISOString() } });
    return room.game;
  }
});
registerAdminPlaytestRoutes(app, adminPlaytests);
const { createPlayerMetadataEditor, registerPlayerMetadataRoutes } = require("./adminPlayerMetadata");
const { createPlayerRepairService, registerPlayerRepairRoutes } = require("./adminPlayerRepairs");
registerPlayerRepairRoutes(app, { authorize: requireOwnerAuthorization, service: createPlayerRepairService({ useSupabase: useSupabaseStore, request: supabaseRequest, accountFile: ACCOUNT_DATA_FILE }) });
registerPlayerMetadataRoutes(app, {
  authorize: requireOwnerAuthorization,
  edit: createPlayerMetadataEditor({ useSupabase: useSupabaseStore, request: supabaseRequest,
    accountFile: ACCOUNT_DATA_FILE, normalizeName: normalizeAccountName, validName: isValidAccountName })
});
registerAdminRoutes(app, {
  authorize: requireOwnerAuthorization,
  data: createAdminData({
    useSupabase: useSupabaseStore,
    request: supabaseRequest,
    accountFile: ACCOUNT_DATA_FILE,
    matchFile: MATCH_DATA_FILE,
    persistence: matchPersistence,
    archive: matchArchive,
    environment: process.env.NODE_ENV,
    backendCommit: process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT || null,
    roomRecovery: isRoomRecoveryEnabled(process.env.ROOM_STATE_RECOVERY_ENABLED),
    runtimeStorage: () => ({ ...runtimeStorageStatus, operations:remoteOperations?.status() || {configured:false,provider:"local",health:"unconfigured"}, checkpoint: { ...roomStateStore.status(), ...(durableRooms?.status() || {}) }, backups: runtimeBackupService.status() }),
    deckSchemaVersion: DECK_LIBRARY_SCHEMA_VERSION,
    adminAccountCount: gauntletAdminAuthorization.configuredAccounts,
    para: paraRuntime,
    gold: goldEconomy,
    deckCapability: deckPurchaseCapability,
    projectAccount: projectEconomyAccount,
    loadAccounts: loadStudioAccounts,
    runtime: adminRuntime,
    publication: contentPublication
  })
});

app.get("/api/admin/overview", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!requireOwnerAuthorization(req, res)) return;
  try {
    const accounts = await loadStudioAccounts();
    const season = require("./seasons").getCurrentSeason();
    const matchState = await studioMatchState(accounts);
    const storage = publicMatchStorageStatus();
    const recentRecords = await Promise.all(matchState.records.slice(0, 30).map(async (record) => {
      const replay = replayAvailability(record, storage);
      const archive = await archiveProjectionForRecord(record);
      let actionCount = 0;
      if (replay.available) {
        try { actionCount = buildReplayTimeline(record, storage).actions.length; } catch { actionCount = 0; }
      }
      return {
        ...publicMatchSummary(record),
        replay: { ...replay, actionCount },
        preview: buildMatchPreview(record, archive, replay),
        archive: archive
          ? { status: archive.archiveStatus, integrity: archive.integrity, sha256: archive.sha256, byteSize: archive.byteSize, objectKey: archive.objectKey }
          : { status: "unavailable", integrity: "unavailable", sha256: null, byteSize: 0, objectKey: null },
        recordV2Available: Number(record.recordVersion) === 2,
        paraExportAvailable: Number(record.recordVersion) === 2
      };
    }));
    const standings = buildSeasonStandings(accounts, season);
    const seasonGames = Math.round(standings.reduce((total, entry) => total + Number(entry.gamesPlayed || 0), 0) / 2);
    res.json({
      generatedAt: new Date().toISOString(),
      system: {
        backendReachable: true,
        backendCommit: process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT || null,
        accountStorage: useSupabaseStore() ? "supabase-configured" : "local-json",
        matchStorage: storage.mode,
        matchStorageCapabilities: storage.capabilities,
        matchArchive: storage.archive,
        supabaseConfigured: !!(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY),
        activeSeason: publicSeasonDefinition(season)
      },
      accounts: {
        total: accounts.length,
        activeRecently: accounts.filter((account) => Date.parse(account.lastSeenAt || 0) > Date.now() - 7 * 24 * 60 * 60 * 1000).length
      },
      activePlay: {
        rooms: studioActiveRooms(),
        rankedQueue: matchmakingQueue.length,
        draftQueues: { player: draftLeagueQueues.player.length, bot: draftLeagueQueues.bot.length, sealed: draftLeagueQueues.sealed.length }
      },
      matches: {
        recent: recentRecords,
        exactFrameReplayCount: recentRecords.filter((record) => record.replay.mode === "public-state-frames").length,
        eventOnlyReplayCount: recentRecords.filter((record) => record.replay.mode === "event-only").length,
        unavailableReferenceCount: matchState.unavailableReferences.length,
        unavailableReferences: matchState.unavailableReferences.slice(0, 50)
      },
      season: {
        definition: publicSeasonDefinition(season),
        participantCount: standings.length,
        gameCount: seasonGames,
        standings: standings.slice(0, 50),
        activeMatchCount: studioActiveRooms().filter((room) => room.season?.seasonId === season.seasonId).length
      },
      collector: studioCollectorState(accounts)
    });
  } catch (error) {
    console.error("[Studio] Failed to load operational overview", error);
    res.status(503).json({ error: "Studio operations are temporarily unavailable." });
  }
});

function archiveErrorStatus(error) {
  if (error?.code === "ARCHIVE_CONFLICT") return 409;
  if (error?.code === "ARCHIVE_UNAVAILABLE") return 503;
  return error instanceof MatchArchiveError ? 422 : 503;
}

app.post("/api/admin/match-archive/import/preview", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!requireOwnerAuthorization(req, res)) return;
  try {
    const inspection = matchArchive.inspect(req.body?.record);
    const existing = await matchArchive.findById(inspection.artifact.record.matchId);
    if (existing && existing.artifact.sha256 !== inspection.artifact.sha256) {
      throw new MatchArchiveError("ARCHIVE_CONFLICT", "This match ID is already archived with a different SHA-256.");
    }
    res.json({
      verified: true,
      status: existing ? "already-archived" : "ready-to-import",
      sha256: inspection.artifact.sha256,
      byteSize: inspection.artifact.byteSize,
      preview: inspection.preview
    });
  } catch (error) {
    res.status(archiveErrorStatus(error)).json({ error: error.message || "Match archive validation failed.", code: error.code || null });
  }
});

app.post("/api/admin/match-archive/import/commit", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!requireOwnerAuthorization(req, res)) return;
  try {
    const inspection = matchArchive.inspect(req.body?.record);
    if (inspection.artifact.sha256 !== String(req.body?.expectedSha256 || "").toLowerCase()) {
      throw new MatchArchiveError("ARCHIVE_HASH_MISMATCH", "The import changed after preview; preview the JSON again before committing.");
    }
    const result = await matchArchive.store(inspection.artifact.record, { imported: true });
    if (result.status === "degraded") throw new MatchArchiveError("ARCHIVE_UNAVAILABLE", "Durable archive storage is unavailable.", result.error);
    res.status(result.created ? 201 : 200).json({
      status: result.status,
      matchId: result.artifact.record.matchId,
      sha256: result.artifact.sha256,
      byteSize: result.artifact.byteSize,
      preview: buildMatchPreview(result.artifact.record, { ...result.index, integrity: "verified" })
    });
  } catch (error) {
    res.status(archiveErrorStatus(error)).json({ error: error.message || "Match archive import failed.", code: error.code || null });
  }
});

app.post("/api/admin/match-archive/:matchId/verify", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!requireOwnerAuthorization(req, res)) return;
  try {
    res.json(await matchArchive.verify(String(req.params.matchId || "")));
  } catch (error) {
    res.status(archiveErrorStatus(error)).json({ verified: false, error: error.message || "Archive verification failed.", code: error.code || null });
  }
});

app.post("/api/admin/match-archive/archive-process-local", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!requireOwnerAuthorization(req, res)) return;
  const results = [];
  for (const record of localMatchStore.load().matches) {
    if (Number(record?.recordVersion) !== 2 || record?.completion?.status !== "finalized") continue;
    try {
      const archived = await matchArchive.store(record, { imported: true });
      results.push({ matchId: record.matchId, status: archived.status, sha256: archived.artifact.sha256 });
    } catch (error) {
      results.push({ matchId: record.matchId, status: "failed", code: error.code || null, error: error.message });
    }
  }
  res.json({ processed: results.length, results });
});

function persistRoomsNow(now = Date.now()) {
  if (durableRooms) return durableRooms.checkpoint();
  if (roomStatePersistTimer) {
    clearTimeout(roomStatePersistTimer);
    roomStatePersistTimer = null;
  }
  return roomStateStore.saveRooms(rooms.values(), now);
}

function scheduleRoomStatePersist() {
  if (durableRooms) return; // The enclosing operation commits before its outbox is delivered.
  if (!roomRecoveryInitialized || !roomStateStore.enabled || roomStatePersistTimer) return;
  roomStatePersistTimer = setTimeout(() => {
    roomStatePersistTimer = null;
    try {
      roomStateStore.saveRooms(rooms.values());
    } catch (error) {
      console.error("[Rooms] Could not persist active-room state", error);
    }
  }, 50);
  roomStatePersistTimer.unref?.();
}

function initializeRoomRecovery(now = Date.now()) {
  if (roomRecoveryInitialized) return { enabled: roomStateStore.enabled, restored: 0, alreadyInitialized: true };
  const install = recoveredRooms => {
    for (const roomState of recoveredRooms) {
      normalizeDuelPlayerIds(roomState.game);
      if (!rooms.has(roomState.roomCode)) rooms.set(roomState.roomCode, roomState);
    }
    roomRecoveryInitialized = true;
    for (const roomState of recoveredRooms) {
      if (roomState.pendingFinalization?.deferredRanked) scheduleRankedFinalization(roomState);
    }
    return { enabled: roomStateStore.enabled, restored: recoveredRooms.length, alreadyInitialized: false };
  };
  const recovered = roomStateStore.loadRooms(now);
  return durableRooms ? recovered.then(install) : install(recovered);
}

function makeReconnectToken() {
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

function createRoom() {
  let roomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  while (rooms.has(roomCode)) {
    roomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  }
  const roomState = {
    roomCode,
    lifecycle: createRoomLifecycle(),
    lobby: {
      gameMode: "factions",
      players: {
        1: { socket: null, connected: false, factionId: null, reconnectToken: null },
        2: { socket: null, connected: false, factionId: null, reconnectToken: null }
      },
      spectators: []
    },
    game: null,
    damageConfirmed: { 1: false, 2: false },
    ranked: false
  };
  rooms.set(roomCode, roomState);
  return roomState;
}

function createFreeForAllRoom() {
  const roomState = createRoom();
  roomState.lobby.gameMode = "freeForAll";
  roomState.lobby.players = {
    1: { socket: null, connected: false, factionId: null, reconnectToken: null },
    2: { socket: null, connected: false, factionId: null, reconnectToken: null },
    3: { socket: null, connected: false, factionId: null, reconnectToken: null },
    4: { socket: null, connected: false, factionId: null, reconnectToken: null }
  };
  roomState.damageConfirmed = { 1: false, 2: false, 3: false, 4: false };
  return roomState;
}

function createDraftRoom(options = {}) {
  const draftSet = getDraftSet(options.setId);
  const sealed = !!options.sealed;
  if (!(sealed ? draftSet?.sealedAvailable : draftSet?.draftAvailable)) {
    throw new Error(draftSet?.unavailableReason || `That set is not available for ${sealed ? "sealed" : "draft"} yet.`);
  }
  let roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  while (rooms.has(roomCode)) {
    roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  const players = {};
  for (let playerNum = 1; playerNum <= 8; playerNum++) {
    players[playerNum] = createDraftPlayerSeat();
  }

  const roomState = {
    roomCode,
    lifecycle: createRoomLifecycle(),
    lobby: {
      gameMode: "draft",
      players,
      spectators: []
    },
    game: null,
    draft: {
      setId: draftSet.id,
      setName: draftSet.name,
      factionIds: [...draftSet.factionIds],
      status: "lobby",
      maxPlayers: sealed ? 1 : 8,
      packsPerPlayer: sealed ? SEALED_PACKS_PER_PLAYER : DRAFT_PACKS_PER_PLAYER,
      packSize: DRAFT_PACK_SLOTS.length,
      activePlayers: [],
      round: 0,
      pickNumber: 0,
      direction: "left",
      unopenedPacks: {},
      currentPacks: {},
      draftedPools: {},
      deckAdditions: {},
      completedAt: null,
      baseDeck: createBaseDeckSummary(),
      sealed,
      botDraft: !!options.botDraft,
      botPickLog: []
    },
    damageConfirmed: { 1: false, 2: false }
  };
  if (options.botDraft) {
    for (let playerNum = 2; playerNum <= 8; playerNum++) {
      const bot = roomState.lobby.players[playerNum];
      bot.connected = true;
      bot.accountId = null;
      bot.accountName = DRAFT_BOT_NAMES[playerNum - 2] || `Draft Bot ${playerNum - 1}`;
      bot.isGuest = false;
      bot.isAI = true;
      bot.reconnectToken = `BOT-${roomCode}-${playerNum}`;
    }
  }
  rooms.set(roomCode, roomState);
  return roomState;
}

function openSealedPool(roomState, playerNum = 1) {
  const draft = roomState.draft;
  if (!draft?.sealed) throw new Error("That room is not a sealed event.");
  const key = String(playerNum);
  const resolved = contentPublication.active(), manifest = resolved.manifest;
  bindLimitedRelease(draft, manifest, "sealed", resolved);
  draft.status = "building";
  draft.activePlayers = [playerNum];
  draft.round = 0;
  draft.pickNumber = 0;
  draft.direction = null;
  draft.unopenedPacks = {};
  draft.currentPacks = {};
  draft.draftedPools = { [key]: [] };
  draft.deckAdditions = { [key]: [] };
  for (let packIndex = 0; packIndex < SEALED_PACKS_PER_PLAYER; packIndex++) {
    draft.draftedPools[key].push(...createDraftPack(playerNum, draft.factionIds, manifest, draft.setId, "sealed").cards);
  }
  draft.completedAt = new Date().toISOString();
}

function getLobbyPlayerNumbers(roomState) {
  return Object.keys(roomState.lobby.players).map(Number).sort((a, b) => a - b);
}

function getConnectedLobbyPlayerNumbers(roomState) {
  return getLobbyPlayerNumbers(roomState).filter((playerNum) => (
    roomState.lobby.players[playerNum].socket ||
    roomState.lobby.players[playerNum].connected ||
    roomState.lobby.players[playerNum].isAI
  ));
}

function isFreeForAllRoom(roomState) {
  return roomState?.lobby?.gameMode === "freeForAll" || roomState?.game?.gameMode === "freeForAll";
}

function isDraftRoom(roomState) {
  return roomState?.lobby?.gameMode === "draft" || !!roomState?.draft;
}

function removeFromMatchmaking(socketId) {
  removeFromParaQueue(socketId);
  const index = matchmakingQueue.findIndex((entry) => entry.socketId === socketId);
  if (index >= 0) matchmakingQueue.splice(index, 1);
  removeFromEventMatchmaking(socketId);
}

function removeFromEventMatchmaking(socketId) {
  for (const [eventId, queue] of eventMatchmakingQueues) {
    const index = queue.findIndex((entry) => entry.socketId === socketId);
    if (index >= 0) queue.splice(index, 1);
    if (!queue.length) eventMatchmakingQueues.delete(eventId);
  }
}

function removeFromDraftLeague(socketId) {
  for (const queue of Object.values(draftLeagueQueues)) {
    const index = queue.findIndex((entry) => entry.socketId === socketId);
    if (index >= 0) queue.splice(index, 1);
  }
}

function getMatchTolerance(waitMs) {
  return Math.min(1, 0.35 + Math.floor(waitMs / 20000) * 0.15);
}

function findMatchForEntryInQueue(entry, queue) {
  const now = Date.now();
  let best = null;
  let bestScore = Infinity;

  for (const candidate of queue) {
    if (candidate.socketId === entry.socketId || candidate.accountId === entry.accountId) continue;
    const tolerance = Math.max(getMatchTolerance(now - entry.joinedAt), getMatchTolerance(now - candidate.joinedAt));
    const ratioGap = Math.abs(entry.winRatio - candidate.winRatio);
    if (ratioGap > tolerance) continue;
    const gamesGap = Math.abs(entry.gamesPlayed - candidate.gamesPlayed);
    const score = ratioGap + Math.min(gamesGap, 20) / 200;
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }

  return best;
}

function findMatchForEntry(entry) {
  return findMatchForEntryInQueue(entry, matchmakingQueue.filter((candidate) => (
    (candidate.bestOf || 1) === (entry.bestOf || 1)
    && (candidate.gameMode || "factions") === (entry.gameMode || "factions")
    && candidate.season?.seasonId === entry.season?.seasonId
  )));
}

function findDraftLeagueMatchForEntry(entry) {
  const queue = draftLeagueQueues[entry.draftType] || draftLeagueQueues.player;
  return findMatchForEntryInQueue(entry, queue.filter((candidate) => candidate.bestOf === entry.bestOf));
}

function findEventMatchForEntry(entry) {
  return findMatchForEntryInQueue(entry, eventMatchmakingQueues.get(entry.eventId) || []);
}

function createMatchedRoom(entryA, entryB, options = {}) {
  const roomState = createRoom();
  roomState.ranked = options.ranked !== false;
  roomState.lobby.gameMode = entryA.gameMode === "basic" ? "basic" : "factions";
  roomState.season = roomState.ranked ? clonePlain(entryA.season || buildSeasonMatchIdentity(getActiveSeason(), entryA.bestOf || 1)) : null;
  if ((entryA.bestOf || 1) === 3) {
    roomState.seriesId = crypto.randomUUID();
    roomState.bestOf3Series = {
      bestOf: 3,
      targetWins: 2,
      gameNumber: 1,
      scores: { 1: 0, 2: 0 }
    };
  }
  const firstEntry = Math.random() < 0.5 ? entryA : entryB;
  const secondEntry = firstEntry === entryA ? entryB : entryA;
  const assignments = [
    { playerNum: 1, entry: firstEntry },
    { playerNum: 2, entry: secondEntry }
  ];

  if (options.event) {
    roomState.event = {
      eventId: options.event.id,
      name: options.event.name,
      definition: clonePlain(options.event),
      entries: Object.fromEntries(assignments.map(({ playerNum, entry }) => [playerNum, {
        accountId: entry.accountId,
        runId: entry.runId
      }]))
    };
  }

  for (const assignment of assignments) {
    const lobbyPlayer = roomState.lobby.players[assignment.playerNum];
    lobbyPlayer.reconnectToken = makeReconnectToken();
    lobbyPlayer.accountId = assignment.entry.accountId;
    lobbyPlayer.accountName = assignment.entry.accountName;
    lobbyPlayer.profile = clonePlain(assignment.entry.profile || null);
    lobbyPlayer.isGuest = false;
    lobbyPlayer.factionId = assignment.entry.factionId || null;
    lobbyPlayer.generalId = assignment.entry.generalId || null;
    lobbyPlayer.savedConstructedDeck = assignment.entry.savedConstructedDeck || null;
  }

  for (const assignment of assignments) {
    const playerSocket = io.sockets.sockets.get(assignment.entry.socketId);
    if (playerSocket) {
      attachPlayerSocket(roomState, playerSocket, assignment.playerNum);
      const statusEvent = options.event ? "eventMatchmakingStatus" : "matchmakingStatus";
      playerSocket.emit(statusEvent, {
        inQueue: false,
        message: `${options.event?.name || roomState.season?.displayName || "Ranked"} ${entryA.bestOf === 3 ? "best-of-3 m" : "m"}atch found. Room ${roomState.roomCode}.`,
        bestOf: entryA.bestOf || 1,
        season: clonePlain(roomState.season),
        eventId: options.event?.id || null
      });
    }
  }

  emitLobbyState(roomState);
  return roomState;
}

function createDraftLeagueRoom(entryA, entryB) {
  const roomState = createRoom();
  roomState.ranked = true;
  roomState.draftLeague = true;
  roomState.draftLeagueMatch = {
    matchedAt: new Date().toISOString(),
    playerAccountIds: [entryA.accountId, entryB.accountId],
    draftType: entryA.draftType,
    bestOf: entryA.bestOf || 1
  };
  if ((entryA.bestOf || 1) === 3) {
    roomState.seriesId = crypto.randomUUID();
    roomState.bestOf3Series = {
      bestOf: 3,
      targetWins: 2,
      gameNumber: 1,
      scores: { 1: 0, 2: 0 }
    };
  }

  const firstEntry = Math.random() < 0.5 ? entryA : entryB;
  const secondEntry = firstEntry === entryA ? entryB : entryA;
  const assignments = [
    { playerNum: 1, entry: firstEntry },
    { playerNum: 2, entry: secondEntry }
  ];

  for (const assignment of assignments) {
    const lobbyPlayer = roomState.lobby.players[assignment.playerNum];
    lobbyPlayer.reconnectToken = makeReconnectToken();
    lobbyPlayer.accountId = assignment.entry.accountId;
    lobbyPlayer.accountName = assignment.entry.accountName;
    lobbyPlayer.profile = clonePlain(assignment.entry.profile || null);
    lobbyPlayer.isGuest = false;
    lobbyPlayer.factionId = assignment.entry.savedDraftDeck.factionId;
    lobbyPlayer.savedDraftDeck = assignment.entry.savedDraftDeck;
  }

  for (const assignment of assignments) {
    const playerSocket = io.sockets.sockets.get(assignment.entry.socketId);
    if (playerSocket) {
      attachPlayerSocket(roomState, playerSocket, assignment.playerNum);
      playerSocket.emit("draftLeagueStatus", {
        inQueue: false,
        message: `${entryA.bestOf === 3 ? "Best-of-3 " : ""}${entryA.draftType === "sealed" ? "Sealed" : "Draft"} league match found. Using your saved ${assignment.entry.savedDraftDeck.factionName} deck.`,
        roomCode: roomState.roomCode
      });
    }
  }

  createGameFromLobby(roomState);
  roomState.game.draftLeague = true;
  if (roomState.bestOf3Series) roomState.game.bestOf3Series = clonePlain(roomState.bestOf3Series);
  roomState.game.message = `${roomState.bestOf3Series ? "Best-of-3 d" : "D"}raft league match started. Player ${roomState.game.priority} has priority.`;
  emitState(roomState);
  return roomState;
}

function getRoom(roomCode) {
  return rooms.get(roomCode);
}

function deleteRoom(roomCode) {
  const roomState = rooms.get(roomCode);
  if (!roomState) return false;
  if (roomState.pendingFinalization) return false;
  if (roomState.aiMoveTimer) clearTimeout(roomState.aiMoveTimer);
  const socketIds = [
    ...getLobbyPlayerNumbers(roomState).map((playerNum) => roomState.lobby.players[playerNum].socket),
    ...(roomState.lobby.spectators || [])
  ].filter(Boolean);
  for (const socketId of socketIds) {
    const socket = io.sockets.sockets.get(socketId);
    if (!socket) continue;
    socket.leave(roomCode);
    if (socket.data.roomCode === roomCode) {
      socket.data.roomCode = null;
      socket.data.role = null;
      socket.data.playerNum = null;
    }
  }
  rooms.delete(roomCode);
  scheduleRoomStatePersist();
  return true;
}

function canOfferRematch(roomState) {
  const players = roomState?.lobby?.players || {};
  return !roomState?.para && !!roomState?.game
    && !roomState.pendingFinalization
    && (roomState.game.phase === "gameOver" || roomState.game.winner != null)
    && !roomState.draft
    && !roomState.event
    && !roomState.lobby.campaign
    && roomState.lobby.gameMode !== "freeForAll"
    && !players[1]?.isAI
    && !players[2]?.isAI
    && !!players[1]?.accountName
    && !!players[2]?.accountName;
}

function emitRematchStatus(roomState, message = "") {
  scheduleRoomStatePersist();
  io.to(roomState.roomCode).emit("rematchStatus", {
    available: canOfferRematch(roomState),
    requestedBy: roomState.rematch?.requestedBy || null,
    message
  });
}

function resetRoomForRematch(roomState) {
  roomState.game = null;
  roomState.damageConfirmed = { 1: false, 2: false };
  roomState.lifecycle = createRoomLifecycle();
  roomState.rematch = null;
  roomState.bestOf3Series = null;
  for (const playerNum of [1, 2]) {
    const lobbyPlayer = roomState.lobby.players[playerNum];
    lobbyPlayer.connected = !!lobbyPlayer.socket;
    lobbyPlayer.readyToStart = false;
  }
  io.to(roomState.roomCode).emit("rematchStarted", { roomCode: roomState.roomCode });
  emitLobbyState(roomState);
}

async function abandonActiveRoom(roomState, reason = "reconnect_timeout", now = Date.now()) {
  const game = roomState?.game;
  if (!game || game.phase === "gameOver") return null;
  game.phase = "gameOver";
  game.winner = null;
  game.drawOfferBy = null;
  game.message = reason === "server_shutdown"
    ? "Match abandoned because the game server shut down before completion."
    : "Match abandoned after every human player exceeded the reconnect grace period.";
  const completedAt = new Date(now).toISOString();
  await recordFinalGameStats(roomState, {
    completionReason: "abandoned",
    abandonmentReason: reason,
    completedAt
  });
  markRoomCompleted(roomState, completedAt, reason);
  emitState(roomState);
  return roomState.matchMetadata?.recordedMatchId || roomState.matchMetadata?.matchId || null;
}

async function sweepRoomLifecycle(options = {}) {
  if (roomLifecycleSweepRunning) return { skipped: true, abandoned: 0, deleted: 0 };
  roomLifecycleSweepRunning = true;
  const now = options.now ?? Date.now();
  const config = options.config || roomLifecycleConfig;
  const result = { skipped: false, abandoned: 0, deleted: 0, actions: [] };
  try {
    await recoverParaMatches();
    for (const roomState of [...rooms.values()]) {
      if (roomState.pendingFinalization) {
        try {
          if (roomState.pendingFinalization.deferredRanked && durableRooms) {
            durableRooms.output(() => scheduleRankedFinalization(roomState));
          } else {
            await recordFinalGameStats(roomState, roomState.pendingFinalization);
          }
        }
        catch { console.error("[Rooms] Pending match finalization will retry; its private checkpoint was retained."); }
        continue;
      }
      if (roomState.para && roomState.game?.phase !== "gameOver") {
        const official = paraRuntime.event(roomState.para.eventId);
        if (official.status === "cancelled" || now >= Date.parse(official.definition.endsAt)) {
          await abandonActiveRoom(roomState, official.status === "cancelled" ? "event_cancelled" : "event_window_closed", now);
          continue;
        }
        const absent = [1, 2].filter((n) => !roomState.lobby.players[n].socket && now - Date.parse(roomState.lobby.players[n].paraDisconnectedAt || roomState.recoveredAt || new Date(now).toISOString()) >= config.reconnectGraceMs);
        if (absent.length === 1 && roomState.lobby.players[3 - absent[0]].socket) {
          roomState.game.phase = "gameOver"; roomState.game.winner = 3 - absent[0];
          roomState.game.message = "Official match forfeited after the reconnect grace period.";
          await recordFinalGameStats(roomState, { completionReason: "disconnect_forfeit", completedAt: new Date(now).toISOString() });
          emitState(roomState); continue;
        }
      }
      if (roomState.game?.phase !== "gameOver" && roomState.game?.mechanicQueue?.length) {
        mechanicChoices.stamp(roomState.game, now, config.reconnectGraceMs);
        const choice = roomState.game.mechanicQueue[0];
        if (now >= choice.deadline) {
          const command = mechanicChoices.command(roomState.game, { timeout: true });
          if (command) await executeSemanticDuelCommand(roomState, choice.player, { commandId: `timeout-${choice.id}`, baseRevision: roomState.game.revision, command: { ...command, decisionTimeout: true } }, { authority: "server", system: true, saveUndo: false });
        }
      }
      const action = getRoomLifecycleAction(roomState, now, config);
      if (action === "abandon_match") {
        await abandonActiveRoom(roomState, "reconnect_timeout", now);
        result.abandoned += 1;
        result.actions.push({ roomCode: roomState.roomCode, action });
      } else if (action.startsWith("delete_")) {
        deleteRoom(roomState.roomCode);
        result.deleted += 1;
        result.actions.push({ roomCode: roomState.roomCode, action });
      }
    }
    return result;
  } finally {
    roomLifecycleSweepRunning = false;
  }
}

function startRoomLifecycleSweep() {
  if (roomLifecycleTimer) return roomLifecycleTimer;
  roomLifecycleTimer = setInterval(() => {
    Promise.resolve(runRoomOperation(() => sweepRoomLifecycle())).catch((error) => console.error("[Rooms] Lifecycle sweep failed", error));
  }, roomLifecycleConfig.sweepIntervalMs);
  roomLifecycleTimer.unref?.();
  return roomLifecycleTimer;
}

function stopRoomLifecycleSweep() {
  if (!roomLifecycleTimer) return;
  clearInterval(roomLifecycleTimer);
  roomLifecycleTimer = null;
}

function persistActiveRoomsForShutdown(now = Date.now()) {
  return persistRoomsNow(now);
}

async function attachSavedConstructedDeckForLobbyPlayer(roomState, playerNum) {
  const lobbyPlayer = roomState?.lobby?.players?.[playerNum];
  if (!lobbyPlayer?.accountId || lobbyPlayer.isGuest || !lobbyPlayer.factionId) {
    if (lobbyPlayer) lobbyPlayer.savedConstructedDeck = null;
    return;
  }
  lobbyPlayer.savedConstructedDeck = null;
  const savedConstructedDeck = getSavedConstructedDeck(await getAccountStatsById(lobbyPlayer.accountId), { factionId: lobbyPlayer.factionId, generalId: lobbyPlayer.generalId });
  lobbyPlayer.savedConstructedDeck = savedConstructedDeck?.factionId === lobbyPlayer.factionId
    && (savedConstructedDeck.generalId || null) === (lobbyPlayer.generalId || null) ? savedConstructedDeck : null;
}

async function attachSavedConstructedDecksForLobby(roomState) {
  if (!roomState || getLobbyGameMode(roomState) === "basic") return;
  await Promise.all(getLobbyPlayerNumbers(roomState).map((playerNum) => (
    attachSavedConstructedDeckForLobbyPlayer(roomState, playerNum)
  )));
}

function getRoomForSocket(socket, { updateActivity = true } = {}) {
  for (const [code, room] of rooms) {
    if (getLobbyPlayerNumbers(room).some((playerNum) => room.lobby.players[playerNum].socket === socket.id) ||
        room.lobby.spectators.includes(socket.id)) {
      if (updateActivity) touchRoom(room);
      return room;
    }
  }
  return null;
}

function sanitizeLobbyPlayer(player) {
  return {
    connected: player.connected,
    factionId: player.factionId,
    generalId: player.generalId || null,
    accountName: player.accountName || null,
    profile: clonePlain(player.profile || null),
    isGuest: !!player.isGuest,
    readyToStart: !!player.readyToStart,
    isAI: !!player.isAI
  };
}

function emitLobbyState(roomState) {
  touchRoom(roomState);
  scheduleRoomStatePersist();
  const players = {};
  getLobbyPlayerNumbers(roomState).forEach((playerNum) => {
    players[playerNum] = sanitizeLobbyPlayer(roomState.lobby.players[playerNum]);
  });
  io.to(roomState.roomCode).emit("lobbyState", {
    roomCode: roomState.roomCode,
    gameMode: getLobbyGameMode(roomState),
    players,
    ranked: Boolean(roomState.ranked),
    factions: getPublicGameContent().factions.filter((faction) => !faction.campaignOnly && (!faction.draftRules || !isFreeForAllRoom(roomState))),
    spectatorCount: roomState.lobby.spectators.length
  });
}

function sanitizeDraftForViewer(roomState, viewerPlayerNum = null) {
  const draft = roomState.draft;
  if (!draft) return null;
  const players = {};
  getLobbyPlayerNumbers(roomState).forEach((playerNum) => {
    players[playerNum] = sanitizeLobbyPlayer(roomState.lobby.players[playerNum]);
  });
  const playerKey = viewerPlayerNum ? String(viewerPlayerNum) : null;
  const myCurrentPack = playerKey ? draft.currentPacks[playerKey] || null : null;
  const myPool = playerKey ? draft.draftedPools[playerKey] || [] : [];
  const myDeckAdditions = playerKey ? draft.deckAdditions[playerKey] || [] : [];

  const poolCounts = {};
  Object.keys(draft.draftedPools || {}).forEach((key) => {
    poolCounts[key] = draft.draftedPools[key]?.length || 0;
  });

  return {
    roomCode: roomState.roomCode,
    status: draft.status,
    league: !!draft.league,
    botDraft: !!draft.botDraft,
    sealed: !!draft.sealed,
    setId: draft.setId,
    setName: draft.setName,
    factionIds: [...(draft.factionIds || [])],
    maxPlayers: draft.maxPlayers,
    packsPerPlayer: draft.packsPerPlayer,
    packSize: draft.packSize,
    activePlayers: draft.activePlayers,
    round: draft.round,
    pickNumber: draft.pickNumber,
    direction: draft.direction,
    players,
    spectatorCount: roomState.lobby.spectators.length,
    baseDeck: draft.baseDeck,
    myCurrentPack,
    myPool,
    myDeckAdditions,
    poolCounts,
    deckAdditionCounts: Object.fromEntries(Object.entries(draft.deckAdditions || {}).map(([key, cards]) => [key, cards.length])),
    completedAt: draft.completedAt
  };
}

function emitDraftState(roomState) {
  if (!roomState.draft) return;
  touchRoom(roomState);
  scheduleRoomStatePersist();
  for (const playerNum of getLobbyPlayerNumbers(roomState)) {
    const socketId = roomState.lobby.players[playerNum].socket;
    if (socketId) io.to(socketId).emit("draftState", sanitizeDraftForViewer(roomState, playerNum));
  }
  for (const socketId of roomState.lobby.spectators) {
    io.to(socketId).emit("draftState", sanitizeDraftForViewer(roomState, null));
  }
}

function sanitizeGameForViewer(game, viewerPlayerNum, spectatorCount, completionPending = false) {
  // Full evidence is used for durable recovery and replay, outside live state.
  const liveGame = { ...game };
  delete liveGame.serverAuditEvents;
  delete liveGame.serverCombatStats;
  delete liveGame.serverLeagueEvidence;
  delete liveGame.serverPublicReplayFrames;
  const visibleGame = projectSharedDuelForPerspective(liveGame, viewerPlayerNum);
  if (game.gameMode === "freeForAll") visibleGame.currentEndPlacementPlayer = game.phase === "end" ? getCurrentEndPlacementPlayer(game) : null;
  for (const [rawPlayerNum, playerState] of Object.entries(visibleGame.players || {})) {
    const playerNum = Number(rawPlayerNum);
    const realPlayer = game.players?.[playerNum];
    playerState.handCount = realPlayer?.hand?.length || 0;
    playerState.deckCount = realPlayer?.deck?.length || 0;
    playerState.discardCount = realPlayer?.discard?.length || 0;
    if (viewerPlayerNum !== playerNum) playerState.hand = [];
    playerState.deck = [];
  }
  for (const [laneIndex, lane] of (visibleGame.lanes || []).entries()) {
    for (const playerNum of [1, 2]) {
      if (viewerPlayerNum !== playerNum && lane.facedown?.[playerNum] && !lane.facedown[playerNum].revealed && !lane.facedown[playerNum].zynarthEgg) {
        lane.facedown[playerNum] = {
          id: `hidden-lane-${laneIndex}-p${playerNum}`,
          hidden: true
        };
      }
    }
  }
  if (game.gameMode !== "basic" && game.gameMode !== "factions") {
    visibleGame.legalActions = viewerPlayerNum
      ? getSharedLegalActions(game, viewerPlayerNum)
      : [];
    visibleGame.actionAvailability = viewerPlayerNum
      ? getSharedActionAvailability(game, viewerPlayerNum)
      : { laneAttacks: [], factionAbilities: [], handAttack: { available: false, unavailableReason: "Spectators cannot act." } };
  }
  visibleGame.snapshotSchemaVersion = Number(game.snapshotSchemaVersion || game.schemaVersion || DUEL_SCHEMA_VERSION);
  visibleGame.commandSchemaVersion = Number(game.commandSchemaVersion || DUEL_COMMAND_SCHEMA_VERSION);
  visibleGame.eventSchemaVersion = Number(game.eventSchemaVersion || DUEL_EVENT_SCHEMA_VERSION);
  visibleGame.rulesVersion = game.rulesVersion || visibleGame.rulesVersion;
  visibleGame.cardContentVersion = game.cardContentVersion || DUEL_CARD_CONTENT_VERSION;
  visibleGame.spectatorCount = spectatorCount;
  if (completionPending) visibleGame.completionPending = true;
  return visibleGame;
}

function acknowledgeMatchControl(ack, roomState, {
  accepted = true,
  code = null,
  message = "Match control accepted."
} = {}) {
  if (typeof ack !== "function") return;
  const result = {
    accepted,
    revision: Number(roomState?.game?.revision || 0),
    snapshotSequence: Number(roomState?.game?.snapshotSequence || 0),
    message
  };
  if (!accepted) result.rejection = { code: code || "CONTROL_REJECTED", message };
  ack(result);
}

function emitState(roomState, { incrementRevision = true } = {}) {
  if (!roomState.game) return;
  if (incrementRevision) {
    roomState.game.revision = Number(roomState.game.revision || 0) + 1;
  }
  roomState.game.snapshotSequence = Number(roomState.game.snapshotSequence || 0) + 1;
  touchRoom(roomState);
  captureGameEvent(roomState.game);
  scheduleRoomStatePersist();
  const spectatorCount = roomState.lobby.spectators.length;
  const completionPending = roomState.pendingFinalization?.deferredRanked === true;

  for (const playerNum of getLobbyPlayerNumbers(roomState)) {
    const socketId = roomState.lobby.players[playerNum].socket;
    if (!socketId) continue;
    io.to(socketId).emit("state", sanitizeGameForViewer(roomState.game, playerNum, spectatorCount, completionPending));
  }

  for (const socketId of roomState.lobby.spectators) {
    io.to(socketId).emit("state", sanitizeGameForViewer(roomState.game, null, spectatorCount, completionPending));
  }
}

function getOtherPlayer(playerNum) {
  return playerNum === 1 ? 2 : 1;
}

function getActivePlayerNumbers(game) {
  return Object.keys(game.players || {})
    .map(Number)
    .filter((playerNum) => !game.players[playerNum].eliminated)
    .sort((a, b) => a - b);
}

function getNextActivePlayer(game, playerNum) {
  const active = getActivePlayerNumbers(game);
  if (active.length === 0) return playerNum;
  const currentIndex = active.indexOf(playerNum);
  return active[(currentIndex + 1 + active.length) % active.length] || active[0];
}

function getPlayerNumberBySocket(roomState, socketId) {
  for (const playerNum of getLobbyPlayerNumbers(roomState)) {
    if (roomState.lobby.players[playerNum].socket === socketId) return playerNum;
  }
  return null;
}

async function getReconnectPlayerNumber(roomState, reconnectToken, authToken) {
  const account = await getAccountFromToken(authToken);
  for (const playerNum of getLobbyPlayerNumbers(roomState)) {
    const lobbyPlayer = roomState.lobby.players[playerNum];
    if (reconnectToken && lobbyPlayer.reconnectToken === reconnectToken) return playerNum;
    if (account?.id && lobbyPlayer.accountId === account.id) return playerNum;
  }
  return null;
}

function getDisconnectedSeatForIdentity(roomState, identity, reconnectToken) {
  for (const playerNum of getLobbyPlayerNumbers(roomState)) {
    const lobbyPlayer = roomState.lobby.players[playerNum];
    if (lobbyPlayer.socket) continue;
    if (reconnectToken && lobbyPlayer.reconnectToken === reconnectToken) return playerNum;
    if (identity.type === "account" && lobbyPlayer.accountId && lobbyPlayer.accountId === identity.id) return playerNum;
  }
  return null;
}

function attachPlayerSocket(roomState, socket, playerNum) {
  const lobbyPlayer = roomState.lobby.players[playerNum];
  lobbyPlayer.socket = socket.id;
  lobbyPlayer.connected = true;
  if (!lobbyPlayer.reconnectToken) lobbyPlayer.reconnectToken = makeReconnectToken();
  if (roomState.game?.players?.[playerNum]) roomState.game.players[playerNum].connected = true;
  touchRoom(roomState);

  socket.join(roomState.roomCode);
  socket.data.roomCode = roomState.roomCode;
  socket.data.role = "player";
  socket.data.playerNum = playerNum;

  socket.emit("assign", {
    role: "player",
    playerNum,
    roomCode: roomState.roomCode,
    reconnectToken: lobbyPlayer.reconnectToken
  });
}

function detachSocketFromRoom(roomState, socket, { leaveSocket = true, intentional = false } = {}) {
  for (const p of getLobbyPlayerNumbers(roomState)) {
    if (roomState.lobby.players[p].socket === socket.id) {
      if (roomState.para) roomState.lobby.players[p].paraDisconnectedAt = new Date().toISOString();
      roomState.lobby.players[p].connected = false;
      roomState.lobby.players[p].socket = null;
      if (roomState.game?.players?.[p]) roomState.game.players[p].connected = false;
      if (intentional && !roomState.game && (!roomState.draft || roomState.draft.status === "lobby")) {
        roomState.lobby.players[p] = { socket: null, connected: false, factionId: null, reconnectToken: null };
        resetStartConfirmations(roomState);
      }
    }
  }

  roomState.lobby.spectators = roomState.lobby.spectators.filter((socketId) => socketId !== socket.id);
  if (leaveSocket) socket.leave(roomState.roomCode);
  socket.data.roomCode = null;
  socket.data.role = null;
  socket.data.playerNum = null;
  touchRoom(roomState);

  if (roomState.draft) {
    emitLobbyState(roomState);
    emitDraftState(roomState);
    return;
  }
  if (roomState.game) emitState(roomState, { incrementRevision: false });
  else emitLobbyState(roomState);
}

function roomPlayersReady(roomState) {
  if (isFreeForAllRoom(roomState)) {
    const seated = getConnectedLobbyPlayerNumbers(roomState);
    return seated.length >= 2 && seated.every((playerNum) => roomState.lobby.players[playerNum].factionId);
  }
  if (getLobbyGameMode(roomState) === "basic") {
    return roomState.lobby.players[1].socket && (roomState.lobby.players[2].socket || roomState.lobby.players[2].isAI);
  }
  return roomState.lobby.players[1].factionId && roomState.lobby.players[2].factionId;
}

function resetStartConfirmations(roomState) {
  for (const playerNum of getLobbyPlayerNumbers(roomState)) {
    roomState.lobby.players[playerNum].readyToStart = false;
  }
}

function playersConfirmedStart(roomState) {
  const seated = getConnectedLobbyPlayerNumbers(roomState);
  return seated.length >= 2 && seated.every((playerNum) => roomState.lobby.players[playerNum].readyToStart || roomState.lobby.players[playerNum].isAI);
}

function getConnectedDraftPlayers(roomState) {
  const connected = getConnectedLobbyPlayerNumbers(roomState);
  if (roomState.draft?.botDraft) return connected;
  return connected.filter((playerNum) => !roomState.lobby.players[playerNum].isAI);
}

function startDraft(roomState) {
  const draft = roomState.draft;
  // Resolve the release once for all 192 cards. Resolving/cloning the full
  // catalog per card blocks Socket.IO heartbeats on the production instance.
  const resolved = contentPublication.active(), manifest = resolved.manifest;
  bindLimitedRelease(draft, manifest, "draft", resolved);
  const activePlayers = getConnectedDraftPlayers(roomState);
  draft.status = "drafting";
  draft.activePlayers = activePlayers;
  draft.round = 1;
  draft.pickNumber = 1;
  draft.direction = "left";
  draft.unopenedPacks = {};
  draft.currentPacks = {};
  draft.draftedPools = {};
  draft.deckAdditions = {};
  draft.completedAt = null;

  activePlayers.forEach((playerNum) => {
    const key = String(playerNum);
    draft.unopenedPacks[key] = [];
    draft.draftedPools[key] = [];
    draft.deckAdditions[key] = [];
    for (let packIndex = 0; packIndex < DRAFT_PACKS_PER_PLAYER; packIndex++) {
      draft.unopenedPacks[key].push(createDraftPack(playerNum, draft.factionIds, manifest, draft.setId, "draft"));
    }
    draft.currentPacks[key] = draft.unopenedPacks[key].shift();
  });
}

function advanceDraftAfterPick(roomState) {
  const draft = roomState.draft;
  const activeKeys = draft.activePlayers.map(String);
  const allPicked = activeKeys.every((key) => !draft.currentPacks[key] || draft.currentPacks[key].pickedThisPass);
  if (!allPicked) return;

  const packsWithCards = activeKeys.filter((key) => (draft.currentPacks[key]?.cards || []).length > 0);
  if (packsWithCards.length > 0) {
    const previousPacks = {};
    activeKeys.forEach((key) => {
      if (draft.currentPacks[key]) {
        draft.currentPacks[key].pickedThisPass = false;
        previousPacks[key] = draft.currentPacks[key];
      }
    });

    activeKeys.forEach((key, index) => {
      const fromIndex = draft.direction === "left"
        ? (index + 1) % activeKeys.length
        : (index - 1 + activeKeys.length) % activeKeys.length;
      draft.currentPacks[key] = previousPacks[activeKeys[fromIndex]] || null;
    });
    draft.pickNumber += 1;
    return;
  }

  const nextRound = draft.round + 1;
  if (nextRound > DRAFT_PACKS_PER_PLAYER) {
    draft.status = "building";
    draft.completedAt = new Date().toISOString();
    activeKeys.forEach((key) => {
      draft.currentPacks[key] = null;
    });
    return;
  }

  draft.round = nextRound;
  draft.pickNumber = 1;
  draft.direction = nextRound % 2 === 0 ? "right" : "left";
  activeKeys.forEach((key) => {
    draft.currentPacks[key] = draft.unopenedPacks[key]?.shift() || null;
  });
}

function getDraftBotPreferredFaction(pool = []) {
  const counts = pool.reduce((acc, card) => {
    if (card?.factionId) acc[card.factionId] = (acc[card.factionId] || 0) + 1;
    return acc;
  }, {});
  let bestFaction = null;
  let bestCount = 0;
  for (const [factionId, count] of Object.entries(counts)) {
    if (count > bestCount) {
      bestFaction = factionId;
      bestCount = count;
    }
  }
  return bestCount >= 2 ? bestFaction : null;
}

function scoreDraftBotCard(card, pool = []) {
  const rarityScore = { common: 1, uncommon: 4, rare: 9, mythic: 14 }[card?.rarity] || 2;
  const preferredFaction = getDraftBotPreferredFaction(pool);
  const factionScore = preferredFaction && card?.factionId === preferredFaction ? 8 : 0;
  const earlyFlexScore = !preferredFaction && pool.length < 4 ? (card?.rarity === "rare" || card?.rarity === "mythic" ? 4 : 0) : 0;
  const curveScore = Math.max(0, 8 - Math.abs((Number(card?.value) || 5) - 5));
  const typeScore = card?.type === "unit" ? 2 : card?.type === "weapon" ? 1 : 0;
  return rarityScore * 10 + factionScore + earlyFlexScore + curveScore + typeScore + crypto.randomInt(5);
}

function makeBotDraftPick(roomState, playerNum) {
  const draft = roomState.draft;
  const key = String(playerNum);
  const pack = draft.currentPacks[key];
  if (!pack || pack.pickedThisPass || !pack.cards?.length) return false;
  const pool = draft.draftedPools[key] || [];
  let bestIndex = 0;
  let bestScore = -Infinity;
  pack.cards.forEach((card, index) => {
    const score = scoreDraftBotCard(card, pool);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });
  const [card] = pack.cards.splice(bestIndex, 1);
  draft.draftedPools[key].push(card);
  pack.pickedThisPass = true;
  draft.botPickLog = draft.botPickLog || [];
  draft.botPickLog.push(`${roomState.lobby.players[playerNum].accountName || `Bot ${playerNum}`} picked a ${card.rarity || "draft"} ${card.factionId || "neutral"} card.`);
  return true;
}

function runBotDraftPicks(roomState) {
  const draft = roomState.draft;
  if (!draft?.botDraft || draft.status !== "drafting") return;
  let guard = 0;
  while (draft.status === "drafting" && guard < 200) {
    guard++;
    let pickedAny = false;
    for (const playerNum of draft.activePlayers || []) {
      if (!roomState.lobby.players[playerNum]?.isAI) continue;
      pickedAny = makeBotDraftPick(roomState, playerNum) || pickedAny;
    }
    const activeKeys = draft.activePlayers.map(String);
    const waitingOnHuman = activeKeys.some((key) => {
      const playerNum = Number(key);
      const pack = draft.currentPacks[key];
      return !roomState.lobby.players[playerNum]?.isAI && pack && !pack.pickedThisPass && (pack.cards || []).length > 0;
    });
    advanceDraftAfterPick(roomState);
    if (waitingOnHuman || !pickedAny) break;
  }
}

async function getFriendAccountForChallenge(accountId, friendId) {
  if (useSupabaseStore()) {
    const friendship = await supabaseRequest(`gauntlet_friends?account_id=eq.${encodeURIComponent(accountId)}&friend_id=eq.${encodeURIComponent(friendId)}&select=friend_id`);
    return friendship.length > 0 ? findSupabaseAccountById(friendId) : null;
  }
  const store = loadAccountStore();
  const account = store.accounts.find((entry) => entry.id === accountId);
  return account?.friends?.includes(friendId) ? store.accounts.find((entry) => entry.id === friendId) || null : null;
}

async function requirePlayerIdentity(socket, authToken, guestName) {
  const account = await getAccountFromToken(authToken || socket.data.authToken);
  if (account) {
    socket.data.authToken = authToken || socket.data.authToken;
    socket.data.account = account;
    return { type: "account", id: account.id, name: account.name, profile: clonePlain(account.profile || null) };
  }

  const normalizedGuestName = normalizeGuestName(guestName);
  if (isValidGuestName(normalizedGuestName)) {
    return { type: "guest", id: null, name: normalizedGuestName, profile: null };
  }

  socket.emit("errorMessage", "Sign in, create an account, or enter a 2-24 character guest name.");
  return null;
}

function resetPriorityPassed(game) {
  if (game.gameMode === "freeForAll") {
    game.priorityPassed = {};
    getActivePlayerNumbers(game).forEach((playerNum) => {
      game.priorityPassed[playerNum] = false;
    });
    return;
  }
  game.priorityPassed = { 1: false, 2: false };
}

function enterDamagePhase(game, message = "Damage phase. Click Resolve Damage.") {
  game.phase = "damage";
  game.message = message;
  if (game.gameMode === "freeForAll") {
    return getActivePlayerNumbers(game).reduce((confirmed, playerNum) => {
      confirmed[playerNum] = false;
      return confirmed;
    }, {});
  }
  return { 1: false, 2: false };
}

function captureGameEvent(game) {
  if (!game?.message) return;
  game.eventLog = Array.isArray(game.eventLog) ? game.eventLog : [];
  const last = game.eventLog[game.eventLog.length - 1];
  if (last && last.text === game.message && last.turn === game.turn && last.phase === game.phase) return;
  const event = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    turn: game.turn || 1,
    phase: game.phase || "setup",
    text: game.message,
    createdAt: new Date().toISOString()
  };
  game.eventLog.push(event);
  captureAuditEvent(game, event.createdAt);
  if (game.eventLog.length > 300) game.eventLog = game.eventLog.slice(-300);
}

function describeCardValue(card, effectiveValue, notes = []) {
  const base = getBaseCardValue(card);
  const total = Number.isFinite(effectiveValue) ? effectiveValue : getCardCurrentValue(card);
  const valueText = total !== base ? `value ${base} -> ${total}` : `value ${total}`;
  const noteText = Array.isArray(notes) && notes.length > 0 ? `; ${notes.join(", ")}` : "";
  return `${card?.name || "card"} (${valueText}${noteText})`;
}

function describeCardList(cards) {
  if (!Array.isArray(cards) || cards.length === 0) return "none";
  return cards.map((card) => card?.name || "card").join(", ");
}

function getHandCardsByIndexes(player, indexes) {
  return (Array.isArray(indexes) ? indexes : [])
    .map((index) => player.hand[Number(index)])
    .filter(Boolean);
}

function recordPaymentLog(game, entry) {
  if (!game) return;
  if (!Array.isArray(game.paymentLog)) game.paymentLog = [];
  game.paymentLog.push({
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    turn: game.turn || 1,
    phase: game.phase,
    createdAt: new Date().toISOString(),
    ...entry
  });
  if (game.paymentLog.length > 80) game.paymentLog = game.paymentLog.slice(-80);
}

function clonePlain(value) {
  return JSON.parse(JSON.stringify(value));
}

function cloneGameForUndo(game) {
  const snapshot = clonePlain(game);
  delete snapshot.undoRequest;
  return snapshot;
}

function clearUndoRequest(game) {
  if (game) game.undoRequest = null;
}

function getUndoSnapshots(roomState) {
  if (!roomState.undoSnapshots) roomState.undoSnapshots = {};
  if (roomState.undoSnapshot) {
    roomState.undoSnapshots[roomState.undoSnapshot.requester] = roomState.undoSnapshot;
    roomState.undoSnapshot = null;
  }
  return roomState.undoSnapshots;
}

function saveUndoSnapshot(roomState, playerNum, label) {
  if (!roomState?.game || roomState.game.phase === "gameOver") return;
  const snapshots = getUndoSnapshots(roomState);
  snapshots[playerNum] = {
    requester: playerNum,
    label,
    game: cloneGameForUndo(roomState.game),
    damageConfirmed: clonePlain(roomState.damageConfirmed || {})
  };
  clearUndoRequest(roomState.game);
}

function getUndoApprovalPlayers(roomState, requester) {
  return getLobbyPlayerNumbers(roomState)
    .filter((playerNum) => playerNum !== requester)
    .filter((playerNum) => roomState.game?.players?.[playerNum] && !roomState.game.players[playerNum].eliminated)
    .filter((playerNum) => !roomState.lobby.players[playerNum]?.isAI);
}

function restoreUndoSnapshot(roomState, requester) {
  const snapshots = getUndoSnapshots(roomState);
  const snapshot = snapshots[requester];
  if (!snapshot) return false;
  const currentRevision = Number(roomState.game?.revision || 0);
  const currentSnapshotSequence = Number(roomState.game?.snapshotSequence || 0);
  roomState.game = normalizeDuelPlayerIds(clonePlain(snapshot.game));
  roomState.game.revision = currentRevision;
  roomState.game.snapshotSequence = currentSnapshotSequence;
  roomState.damageConfirmed = clonePlain(snapshot.damageConfirmed || {});
  roomState.game.message = `Undo approved. Reverted Player ${snapshot.requester}'s most recent move: ${snapshot.label}.`;
  roomState.game.undoRequest = null;
  roomState.undoSnapshots = {};
  roomState.undoSnapshot = null;
  return true;
}

function createTurnData() {
  return {
    attacksDeclaredThisTurn: 0,
    blocksDeclaredThisTurn: 0,
    damageTakenThisTurn: 0,
    previousAttackSuit: null,
    previousPlayedValue: null,
    suitsPlayedThisTurn: [],
    paymentSuitsThisTurn: [],
    ruminSharedSuitBuffsUsed: 0,
    ruminSenateVaultGuardUsed: false,
    ruminCountingHouseAegisUsed: false,
    biziDifferentSuitBuffsUsed: 0,
    meerusFreeAttackAvailable: false,
    beliHighCostAttackBuffAvailable: false,
    sheenNextAttackBonus: 0,
    sheenNextBlockBonus: 0,
    sheenEndTurnDraws: 0,
    beliCanopyShieldUsed: false,
    beliAwakenedReady: false,
    ruminNextWeaponArmBonus: 0,
    ruminJewelBankUsed: false,
    frumoLaneSwappedThisTurn: false,
    frumoNextPaymentBonus: 0,
    frumoNextActionBonus: 0,
    frumoRiptideSmugglerUsed: false,
    poleaSunkenOrderUsed: false,
    biziVoltageBonusUsed: false,
    biziFirstOverpayRewardUsed: false,
    biziClockworkCaravanUsed: false,
    biziEndTurnDraws: 0,
    biziPrimeSignalBonus: 0,
    tangLifeGainUsed: false,
    ristusConsecutiveBuffUsed: false,
    poleaUsed: false,
    lafayetteUsed: false,
    focusBuffUsed: false,
    heraUsed: false
  };
}

function removeIndexesFromHandToDiscard(player, indexes) {
  const sorted = [...indexes].sort((a, b) => b - a);
  for (const idx of sorted) {
    if (idx >= 0 && idx < player.hand.length) {
      player.discard.push(player.hand[idx]);
      player.hand.splice(idx, 1);
    }
  }
}

function validateHandIndexes(player, indexes, excludedIndexes = []) {
  const rawIndexes = Array.isArray(indexes) ? indexes : [];
  const validIndexes = [];
  const seen = new Set();
  const excluded = new Set(Array.isArray(excludedIndexes) ? excludedIndexes : [excludedIndexes]);

  for (const rawIndex of rawIndexes) {
    const index = Number(rawIndex);
    if (!Number.isInteger(index) || index < 0 || index >= player.hand.length) {
      return { error: "Invalid payment card" };
    }
    if (excluded.has(index)) {
      return { error: "Selected card cannot also be payment" };
    }
    if (seen.has(index)) {
      return { error: "Duplicate payment card" };
    }
    seen.add(index);
    validIndexes.push(index);
  }

  return { indexes: validIndexes };
}

function removeSelectedCardsAndPayments(player, selectedIndexes, paymentIndexes) {
  const selectedCards = [];
  const removals = [
    ...selectedIndexes.map((index) => ({ index, role: "selected" })),
    ...paymentIndexes.map((index) => ({ index, role: "payment" }))
  ].sort((a, b) => b.index - a.index);

  for (const removal of removals) {
    const [card] = player.hand.splice(removal.index, 1);
    if (removal.role === "selected") selectedCards.unshift(card);
    else player.discard.push(card);
  }

  return selectedCards;
}

function removeSelectedCardAndPayments(player, selectedIndex, paymentIndexes) {
  return removeSelectedCardsAndPayments(player, [selectedIndex], paymentIndexes)[0] || null;
}

function registerCardPlayed(player, card) {
  const value = getBaseCardValue(card);
  if (card?.suit && !player.turnData.suitsPlayedThisTurn.includes(card.suit)) {
    player.turnData.suitsPlayedThisTurn.push(card.suit);
  }
  player.turnData.previousPlayedValue = value || null;
}

function applyPlayedCardBonuses(player, card) {
  const notes = [];
  const value = getBaseCardValue(card);

  if (
    factionMechanicId(player) === "frumo" &&
    !player.turnData.ristusConsecutiveBuffUsed &&
    player.turnData.previousPlayedValue != null &&
    Math.abs(value - player.turnData.previousPlayedValue) === 1
  ) {
    card.tempBuff = (card.tempBuff || 0) + 2;
    if (hasCardEffect(card, "poleas-moonlit-map")) {
      const amount = cardParameter(card, "blockBonus");
      card.tempBuff += amount;
      notes.push(`X Marks the Spot +${amount}`);
    }
    player.turnData.ristusConsecutiveBuffUsed = true;
    notes.push("Ristus +2 consecutive value");
  }

  registerCardPlayed(player, card);
  return notes;
}

function getCardCurrentValue(card) {
  return getBaseCardValue(card) + (card?.tempBuff || 0);
}



function cardHasType(card, type) {
  return String(card?.type || "").toLowerCase() === type;
}

function getPlayerControlledLaneCards(game, playerNum) {
  return (game?.lanes || [])
    .map((lane, laneIndex) => ({ lane, laneIndex, card: lane.facedown?.[playerNum] }))
    .filter((entry) => entry.card);
}

function getPlayerVisibleCards(game, playerNum) {
  const player = game.players[playerNum];
  return [
    ...(player.hand || []),
    ...(player.discard || []),
    ...getPlayerControlledLaneCards(game, playerNum).map((entry) => entry.card),
    ...(game.handAttacks || []).filter((attack) => attack.player === playerNum).map((attack) => attack.card),
    ...(game.lanes || []).filter((lane) => lane.attack?.player === playerNum).map((lane) => lane.attack.card)
  ].filter(Boolean);
}

function playerHasVisibleEffect(game, playerNum, id) {
  return getPlayerVisibleCards(game, playerNum).some((card) => hasCardEffect(card, id));
}

function getPlayerSupportCards(game, playerNum) {
  return [
    ...getPlayerControlledLaneCards(game, playerNum).map((entry) => entry.card),
    ...(game.handAttacks || []).filter((attack) => attack.player === playerNum).map((attack) => attack.card),
    ...(game.lanes || []).filter((lane) => lane.attack?.player === playerNum).map((lane) => lane.attack.card)
  ].filter(Boolean);
}

function controlledParameter(game, playerNum, effectId, key) {
  const source = getPlayerSupportCards(game, playerNum).find(card => hasCardEffect(card, effectId));
  return cardParameter(source, key);
}

function playerControlsEffect(game, playerNum, id) {
  return getPlayerSupportCards(game, playerNum).some((card) => hasCardEffect(card, id));
}

function addPaymentSuits(player, paymentCards) {
  for (const card of paymentCards || []) {
    if (card?.suit && !player.turnData.paymentSuitsThisTurn.includes(card.suit)) {
      player.turnData.paymentSuitsThisTurn.push(card.suit);
    }
  }
}

function drawCards(player, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (!player.deck?.length) break;
    player.hand.push(player.deck.pop());
    drawn++;
  }
  return drawn;
}

function gainLifeFromBlocking(game, playerNum, amount, notes = []) {
  const player = game.players[playerNum];
  player.life += amount;
  if (playerControlsEffect(game, playerNum, "roots-that-remember")) {
    player.turnData.sheenNextBlockBonus = (player.turnData.sheenNextBlockBonus || 0) + controlledParameter(game, playerNum, "roots-that-remember", "nextBlockBonus");
    notes.push(`Eternal Archive next block +${controlledParameter(game, playerNum, "roots-that-remember", "nextBlockBonus")}`);
  }
}

function clearCardBuff(card) {
  if (card && card.tempBuff) delete card.tempBuff;
}

function clearEndTurnBuffs(game) {
  for (const p of [1, 2]) {
    const player = game.players[p];
    player.hand.forEach(clearCardBuff);
    player.deck.forEach(clearCardBuff);
    player.discard.forEach(clearCardBuff);
  }
  game.lanes.forEach((lane) => {
    clearCardBuff(lane.facedown[1]);
    clearCardBuff(lane.facedown[2]);
    clearCardBuff(lane.attack?.card);
    lane.block.forEach((block) => clearCardBuff(block.card));
  });
  game.handAttacks.forEach((attack) => {
    clearCardBuff(attack.card);
    attack.block.forEach((block) => clearCardBuff(block.card));
  });
}

function armRuminWeaponsForAttack(game, playerNum, attackCard, attackNumber, source, notes) {
  const player = game.players[playerNum];
  if (factionMechanicId(player) !== "rumin" || source !== "hand") return { value: 0, armedCards: [] };

  const weaponEntries = getPlayerControlledLaneCards(game, playerNum)
    .filter((entry) => (
      entry.card.factionId === "rumin"
      && cardHasType(entry.card, "armament")
      && RUMIN_ARMABLE_EFFECT_IDS.has(cardEffect(entry.card)?.id)
    ));
  if (weaponEntries.length === 0) return { value: 0, armedCards: [] };

  const shouldArmAll = hasCardEffect(attackCard, "rumie-market-colossus");
  const entriesToArm = shouldArmAll ? weaponEntries : weaponEntries.slice(0, 1);
  let value = 0;
  const armedCards = [];

  for (const entry of entriesToArm) {
    const weapon = entry.card;
    let bonus = 0;
    if (hasCardEffect(weapon, "gilded-scale-legionary")) {
      bonus = player.turnData.paymentSuitsThisTurn?.includes("♦") ? 2 : 0;
    } else if (hasCardEffect(weapon, "coin-scale-spear")) bonus = cardParameter(weapon, "armBonus");
    else if (hasCardEffect(weapon, "rumie-vault-shield")) bonus = cardParameter(weapon, "armBonus");
    else if (hasCardEffect(weapon, "imperial-scale-pike")) bonus = player.turnData.previousAttackSuit && player.turnData.previousAttackSuit === attackCard.suit ? cardParameter(weapon, "matchingSuitWeaponBonus") : cardParameter(weapon, "otherSuitWeaponBonus");
    else if (hasCardEffect(weapon, "aurelian-clawblade")) bonus = cardParameter(weapon, "armBonus");
    else if (hasCardEffect(weapon, "triumphal-ram")) bonus = getBaseCardValue(attackCard) >= 8 ? 5 : 4;
    else if (hasCardEffect(weapon, "kaisers-gold-claw")) bonus = attackNumber === 4 ? 6 : 5;
    else bonus = Math.max(1, Math.floor(getBaseCardValue(weapon) / 2));

    if (player.turnData.ruminNextWeaponArmBonus) {
      bonus += player.turnData.ruminNextWeaponArmBonus;
      notes.push(`Corporate Banner armed weapon +${player.turnData.ruminNextWeaponArmBonus}`);
      player.turnData.ruminNextWeaponArmBonus = 0;
    }
    if (shouldArmAll) bonus += cardParameter(attackCard, "weaponBonus");
    if (attackNumber === 4 && playerControlsEffect(game, playerNum, "basilisk-standard")) {
      const amount = controlledParameter(game, playerNum, "basilisk-standard", "weaponBonus");
      bonus += amount;
      notes.push(`Market Rally Drum +${amount}`);
    }

    value += bonus;
    armedCards.push(weapon);
    game.lanes[entry.laneIndex].facedown[playerNum] = null;
    notes.push(`${weapon.name} armed +${bonus}`);
  }

  return { value, armedCards };
}

function calculateAttackBonuses(game, playerNum, card, source) {
  const player = game.players[playerNum];
  const notes = [];
  let value = 0;
  const attackNumber = player.turnData.attacksDeclaredThisTurn + 1;
  const cardBaseValue = getBaseCardValue(card);
  const configuredBonus = configuredCombatBonus(card);
  if (configuredBonus && catalogTriggerActive(player, card, configuredBonus.trigger, {kind:"attack", source, attackNumber, baseValue:cardBaseValue})) {
    value += configuredBonus.bonus;
    notes.push(`${card.name} +${configuredBonus.bonus}`);
  }

  if (factionMechanicId(player) === "rumin") {
    if (attackNumber === 4) {
      value += factionParameter(player, "fourthAttackBonus");
      notes.push(`Kaiser fourth attack +${factionParameter(player, "fourthAttackBonus")}`);
    }
    if (
      attackNumber > 1 &&
      player.turnData.ruminSharedSuitBuffsUsed < 2 &&
      player.turnData.previousAttackSuit === card.suit
    ) {
      value += 1;
      player.turnData.ruminSharedSuitBuffsUsed += 1;
      notes.push("Rumie shared suit +1");
    }
  }

  if (factionMechanicId(player) === "sheen" && player.turnData.beliHighCostAttackBuffAvailable && cardBaseValue >= 10) {
    value += factionParameter(player, "largeAttackBonus");
    player.turnData.beliHighCostAttackBuffAvailable = false;
    notes.push(`Beli high-cost attack +${factionParameter(player, "largeAttackBonus")}`);
  }
  if (player.turnData.sheenNextAttackBonus) {
    value += player.turnData.sheenNextAttackBonus;
    notes.push(`Sheen next attack +${player.turnData.sheenNextAttackBonus}`);
    player.turnData.sheenNextAttackBonus = 0;
  }
  if (hasCardEffect(card, "thornroot-counterstroke") && (player.turnData.damageTakenThisTurn || 0) === 0) {
    const amount = cardParameter(card, "attackBonus");
    value += amount;
    notes.push(`Thorned Refuge no damage +${amount}`);
  }
  if (hasCardEffect(card, "nus-calm-command") && player.turnData.blocksDeclaredThisTurn >= cardParameter(card, "minimumBlocks")) {
    value += cardParameter(card, "attackBonus");
    notes.push(`Tranquility Chamber +${cardParameter(card, "minimumBlocks")}`);
  }
  if (hasCardEffect(card, "beli-awakened") && player.turnData.beliAwakenedReady) {
    const amount = cardParameter(card, "attackBonus");
    value += amount;
    notes.push(`Vital Grove +${amount}`);
    player.turnData.beliAwakenedReady = false;
  }

  if (
    factionMechanicId(player) === "bizi" &&
    attackNumber > 1 &&
    player.turnData.biziDifferentSuitBuffsUsed < 2 &&
    player.turnData.previousAttackSuit &&
    player.turnData.previousAttackSuit !== card.suit
  ) {
    value += 1;
    player.turnData.biziDifferentSuitBuffsUsed += 1;
    notes.push("Constanti different suit +1");
    if (playerControlsEffect(game, playerNum, "constanti-conduit")) {
      const amount = controlledParameter(game, playerNum, "constanti-conduit", "attackBonus");
      value += amount;
      notes.push(`Signal Line +${amount}`);
    }
    if (hasCardEffect(card, "dune-circuit-runner")) {
      value += 1;
      notes.push("Hovercraft +1");
    }
    if (hasCardEffect(card, "railspike-marshal")) {
      value += 1;
      notes.push("Iron Express +1");
    }
    if (playerControlsEffect(game, playerNum, "desert-logic-engine")) {
      const amount = controlledParameter(game, playerNum, "desert-logic-engine", "attackBonus");
      value += amount;
      notes.push(`Battle Alarm +${amount}`);
    }
  }
  if (factionMechanicId(player) === "bizi" && hasCardEffect(card, "sandstorm-processor") && (player.accelerationCounters || 0) >= cardParameter(card, "minimumAcceleration")) {
    value += cardParameter(card, "attackBonus");
    notes.push(`Searchlight Beacon +${cardParameter(card, "minimumAcceleration")}`);
  }
  if (factionMechanicId(player) === "bizi" && hasCardEffect(card, "constanti-sunforge") && (player.accelerationCounters || 0) > 0) {
    const spent = Math.min(cardParameter(card, "maxAccelerationSpend"), player.accelerationCounters || 0);
    player.accelerationCounters = Math.max(0, (player.accelerationCounters || 0) - spent);
    value += spent * cardParameter(card, "bonusPerAcceleration");
    notes.push(`Armored Battleship spent ${spent} counter${spent === 1 ? "" : "s"} +${spent * cardParameter(card, "bonusPerAcceleration")}`);
  }
  if (factionMechanicId(player) === "bizi" && hasCardEffect(card, "voltaric-ultimatum") && (player.accelerationCounters || 0) >= cardParameter(card, "accelerationCost")) {
    player.accelerationCounters -= cardParameter(card, "accelerationCost");
    const amount = cardParameter(card, "attackBonus");
    value += amount;
    notes.push(`Incinerator Turret spent 2 acceleration +${amount}`);
  }
  if (factionMechanicId(player) === "bizi" && player.turnData.biziPrimeSignalBonus) {
    value += player.turnData.biziPrimeSignalBonus;
    notes.push(`Interference Matrix +${player.turnData.biziPrimeSignalBonus}`);
    player.turnData.biziPrimeSignalBonus = 0;
  }

  if (player.faction?.id === "frumo") {
    if (source === "lane" && hasCardEffect(card, "tideglass-cutlass") && player.turnData.frumoLaneSwappedThisTurn) {
      const amount = cardParameter(card, "attackBonus");
      value += amount;
      notes.push(`Turning of the Tides swapped lane +${amount}`);
    }
    if (hasCardEffect(card, "pressure-lock-pistol") && player.turnData.previousPlayedValue != null && Math.abs(cardBaseValue - player.turnData.previousPlayedValue) === cardParameter(card, "rankDifference")) {
      const amount = cardParameter(card, "attackBonus");
      value += amount;
      notes.push(`Opening Salvo consecutive +${amount}`);
    }
    if (source === "lane" && hasCardEffect(card, "ristus-blackwake") && game.lanes.some((lane) => !lane.facedown[playerNum])) {
      const amount = cardParameter(card, "attackBonus");
      value += amount;
      notes.push(`Coastal Raid empty lane +${amount}`);
    }
    if (source === "lane" && hasCardEffect(card, "ballast-hook") && game.lanes.some((lane) => !lane.facedown[playerNum])) {
      const amount = cardParameter(card, "attackBonus");
      value += amount;
      notes.push(`Anchor's Hold empty lane +${amount}`);
    }
    if (source === "lane" && hasCardEffect(card, "captains-bad-wager") && player.turnData.previousPlayedValue != null && player.turnData.previousPlayedValue % 2 === 0) {
      const amount = cardParameter(card, "attackBonus");
      value += amount;
      notes.push(`Sink or Swim previous even value +${amount}`);
    }
    if (player.turnData.frumoNextActionBonus) {
      value += player.turnData.frumoNextActionBonus;
      notes.push(`Frumo next action +${player.turnData.frumoNextActionBonus}`);
      player.turnData.frumoNextActionBonus = 0;
    }
  }

  const armed = armRuminWeaponsForAttack(game, playerNum, card, attackNumber, source, notes);
  value += armed.value;
  return { value, notes, armedCards: armed.armedCards };
}

function getAttackPaymentRequirement(player, card) {
  const attackNumber = player.turnData.attacksDeclaredThisTurn + 1;
  const required = getBaseCardValue(card);

  if (
    factionMechanicId(player) === "rumin" &&
    attackNumber === 2 &&
    player.turnData.meerusFreeAttackAvailable &&
    required <= 3
  ) {
    return { required: 0, freeAttackUsed: true };
  }
  if (factionMechanicId(player) === "rumin" && attackNumber === 1 && hasCardEffect(card, "tax-road-scout")) {
    return { required: Math.max(0, required - cardParameter(card, "costReduction")), freeAttackUsed: false };
  }

  return { required, freeAttackUsed: false };
}

function getPaymentTotal(player, paymentIndexes, useHeraBonus, context = {}) {
  let total = 0;
  const paymentCards = paymentIndexes.map((idx) => player.hand[idx]).filter(Boolean);
  for (const idx of paymentIndexes) {
    if (player.hand[idx]) total += getBaseCardValue(player.hand[idx]);
  }
  const notes = [];
  const consume = {
    ruminJewelBank: false,
    frumoNextPaymentBonus: false,
    biziVoltageBonus: false
  };

  if (context.action === "attack" && hasCardEffect(context.card, "forum-ledger-runner") && player.turnData.attacksDeclaredThisTurn === 0 && paymentCards.length > 0) {
    const amount = cardParameter(context.card, "paymentBonus");
    total += amount;
    notes.push(`Stockbroker's Gloves payment +${amount}`);
  }
  if (context.action === "attack" && context.card?.factionId === "rumin" && !player.turnData.ruminJewelBankUsed && paymentCards.some((card) => hasCardEffect(card, "jewel-bank-contract"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "jewel-bank-contract")), "nextPaymentBonus");
    total += amount;
    consume.ruminJewelBank = true;
    notes.push(`Board of Directors' Insignia payment +${amount}`);
  }
  if (context.action === "attack" && factionMechanicId(player) === "rumin" && player.turnData.attacksDeclaredThisTurn === 3 && paymentCards.some((card) => hasCardEffect(card, "edict-of-the-vault"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "edict-of-the-vault")), "paymentBonus");
    total += amount;
    notes.push(`Battle Cry Horn payment +${amount}`);
  }
  if (context.action === "block" && player.turnData.blocksDeclaredThisTurn > 0 && paymentCards.some((card) => hasCardEffect(card, "harmony-ward"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "harmony-ward")), "paymentBonus");
    total += amount;
    notes.push(`Harmony Lab payment +${amount}`);
  }
  if (paymentCards.some((card) => hasCardEffect(card, "sunken-coin")) && context.game?.lanes?.some((lane) => !lane.facedown?.[context.playerNum])) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "sunken-coin")), "paymentBonus");
    total += amount;
    notes.push(`Collect Tribute payment +${amount}`);
  }
  if (player.turnData.frumoNextPaymentBonus) {
    total += player.turnData.frumoNextPaymentBonus;
    notes.push(`Hit & Run payment +${player.turnData.frumoNextPaymentBonus}`);
    consume.frumoNextPaymentBonus = true;
  }
  if (!player.turnData.biziVoltageBonusUsed && context.card?.factionId === "bizi" && paymentCards.some((card) => hasCardEffect(card, "voltage-ration"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "voltage-ration")), "paymentBonus");
    total += amount;
    consume.biziVoltageBonus = true;
    notes.push(`Ammo Depot payment +${amount}`);
  }
  if (!player.turnData.biziVoltageBonusUsed && context.card?.factionId === "bizi" && paymentCards.some((card) => hasCardEffect(card, "brass-spark"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "brass-spark")), "paymentBonus");
    total += amount;
    consume.biziVoltageBonus = true;
    notes.push(`Spare Part Scrapyard payment +${amount}`);
  }
  if (context.card?.factionId === "bizi" && paymentCards.some((card) => hasCardEffect(card, "heras-calibration"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "heras-calibration")), "paymentBonus");
    total += amount;
    notes.push(`Signal Relay payment +${amount}`);
  }

  let heraUsedNow = false;
  const hasHeraPaymentCard = paymentCards.some((card) => player.turnData.suitsPlayedThisTurn.includes(card.suit));
  if (
    useHeraBonus &&
    factionMechanicId(player) === "bizi" &&
    !player.turnData.heraUsed &&
    player.turnData.suitsPlayedThisTurn.length > 0 &&
    hasHeraPaymentCard
  ) {
    total += 2;
    heraUsedNow = true;
  }
  return { total, heraUsedNow, notes, consume };
}

function consumePaymentBonuses(player, payment) {
  if (!payment?.consume) return;
  if (payment.consume.ruminJewelBank) player.turnData.ruminJewelBankUsed = true;
  if (payment.consume.frumoNextPaymentBonus) player.turnData.frumoNextPaymentBonus = 0;
  if (payment.consume.biziVoltageBonus) player.turnData.biziVoltageBonusUsed = true;
}

function finalizeAttackDeclaration(player, card, attackBonus, freeUsed) {
  const playedNotes = applyPlayedCardBonuses(player, card);
  let effectiveValue = getCardCurrentValue(card) + (attackBonus.value || 0);
  const notes = [...playedNotes, ...attackBonus.notes];
  if (freeUsed) notes.push("Meerus free attack");
  player.turnData.attacksDeclaredThisTurn++;
  player.turnData.previousAttackSuit = card?.suit;
  if (factionMechanicId(player) === "rumin" && player.turnData.attacksDeclaredThisTurn === 1) {
    player.turnData.meerusFreeAttackAvailable = true;
  }
  if (factionMechanicId(player) === "rumin" && player.turnData.attacksDeclaredThisTurn >= 2) {
    player.turnData.meerusFreeAttackAvailable = false;
  }
  return { effectiveValue, notes };
}

function applyBlockBonuses(game, playerNum, card, context = {}) {
  const player = game.players[playerNum];
  const playedNotes = applyPlayedCardBonuses(player, card);
  let effectiveValue = getCardCurrentValue(card);
  const notes = [...playedNotes];
  const configuredBonus = configuredCombatBonus(card);
  if (configuredBonus && catalogTriggerActive(player, card, configuredBonus.trigger, {
    kind:"block", source:context.isLaneBlock ? "lane" : "hand", blockNumber:Number(player.turnData.blocksDeclaredThisTurn || 0) + 1,
    attackSource:context.attack?.source, attacker:context.attack?.card
  })) {
    effectiveValue += configuredBonus.bonus;
    notes.push(`${card.name} +${configuredBonus.bonus}`);
  }
  const faction = player.faction?.id;
  if (faction === "sheen") {
    effectiveValue += 1;
    notes.push("Emperor Nu +1");
    if (player.turnData.blocksDeclaredThisTurn >= 2) {
      effectiveValue += 1;
      notes.push("Emperor Nu third block +2");
    }
  }
  if (player.turnData.sheenNextBlockBonus) {
    effectiveValue += player.turnData.sheenNextBlockBonus;
    notes.push(`Sheen next block +${player.turnData.sheenNextBlockBonus}`);
    player.turnData.sheenNextBlockBonus = 0;
  }
  if (hasCardEffect(card, "rootwatch-initiate") && player.turnData.blocksDeclaredThisTurn > 0) {
    effectiveValue += 1;
    notes.push("Root Haven +1");
  }
  if (hasCardEffect(card, "living-bark-guard") && context.attack?.source === "hand") {
    effectiveValue += 1;
    notes.push("Barkskin Bastion +1");
  }
  if (hasCardEffect(card, "seedwall-acolyte") && player.turnData.blocksDeclaredThisTurn === 0) {
    effectiveValue += 1;
    notes.push("Sapling Sanctuary first block +1");
  }
  if (hasCardEffect(card, "ringroot-bastion") && context.isLaneBlock) {
    effectiveValue += 2;
    notes.push("Rootbind Refuge lane block +2");
  }
  if (hasCardEffect(card, "marble-phalanx") && context.isLaneBlock) {
    const amount = cardParameter(card, "blockBonus");
    effectiveValue += amount;
    notes.push(`Ballistic Shield +${amount}`);
  }
  if (hasCardEffect(card, "nus-verdant-edict") && player.turnData.blocksDeclaredThisTurn === 2) {
    const amount = cardParameter(card, "blockBonus");
    effectiveValue += amount;
    notes.push(`Verdant Dome third block upgrade +${amount}`);
  }
  if (playerControlsEffect(game, playerNum, "emperors-heartwood")) {
    const amount = controlledParameter(game, playerNum, "emperors-heartwood", "blockBonus");
    effectiveValue += amount;
    notes.push(`Evergreen Arbor +${amount}`);
  }
  if (hasCardEffect(card, "gearplate-shield") && (player.accelerationCounters || 0) > 0) {
    player.accelerationCounters -= 1;
    const amount = cardParameter(card, "blockBonus");
    effectiveValue += amount;
    notes.push(`Bunker Defenses spent 1 acceleration +${amount}`);
  }
  if (hasCardEffect(card, "heat-sink-matrix") && (player.accelerationCounters || 0) > 0) {
    player.accelerationCounters -= 1;
    const amount = cardParameter(card, "blockBonus");
    effectiveValue += amount;
    notes.push(`Smoke Screen spent 1 acceleration +${amount}`);
  }
  if (context.isLaneBlock && hasCardEffect(card, "coral-hull-guard")) {
    const amount = cardParameter(card, "blockBonus");
    effectiveValue += amount;
    player.turnData.frumoLaneSwappedThisTurn = true;
    notes.push(`Frozen Barrier lane feint +${amount}`);
  }
  if (player.turnData.frumoNextActionBonus) {
    effectiveValue += player.turnData.frumoNextActionBonus;
    notes.push(`Frumo next action +${player.turnData.frumoNextActionBonus}`);
    player.turnData.frumoNextActionBonus = 0;
  }
  return { effectiveValue, notes };
}

function applyBlockPaymentCardEffects(game, playerNum, blockEntries, paymentCards = []) {
  if (!blockEntries.length) return;
  if (paymentCards.some((card) => hasCardEffect(card, "mossbound-staff"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "mossbound-staff")), "blockBonus");
    blockEntries[0].effectiveValue += amount;
    blockEntries[0].notes.push(`Negotiation Grounds block +${amount}`);
  }
  if (player.turnData.blocksDeclaredThisTurn > 0 && paymentCards.some((card) => hasCardEffect(card, "sapling-chorus"))) {
    const amount = cardParameter(paymentCards.find(card => hasCardEffect(card, "sapling-chorus")), "blockBonus");
    blockEntries[0].effectiveValue += amount;
    blockEntries[0].notes.push(`Floral Canopy block +${amount}`);
  }
}

function finalizeBlockDeclaration(game, playerNum, blockEntries = []) {
  const player = game.players[playerNum];
  player.turnData.blocksDeclaredThisTurn++;
  if (factionMechanicId(player) === "sheen" && player.turnData.blocksDeclaredThisTurn === 2) {
    if (!player.turnData.tangLifeGainUsed) {
      const notes = blockEntries[0]?.notes || [];
      gainLifeFromBlocking(game, playerNum, 1, notes);
      player.turnData.tangLifeGainUsed = true;
    }
    player.turnData.beliHighCostAttackBuffAvailable = true;
  }
  if (blockEntries.some((entry) => hasCardEffect(entry.card, "beli-vinebinder")) && player.turnData.blocksDeclaredThisTurn >= 2) {
    player.turnData.sheenNextAttackBonus = (player.turnData.sheenNextAttackBonus || 0) + cardParameter(blockEntries.find(entry => hasCardEffect(entry.card, "beli-vinebinder")).card, "nextAttackBonus");
    blockEntries[0]?.notes.push(`Entwined Thicket next attack +${cardParameter(blockEntries.find(entry => hasCardEffect(entry.card, "beli-vinebinder")).card, "nextAttackBonus")}`);
  }
  if (blockEntries.some((entry) => hasCardEffect(entry.card, "tangs-patient-hand")) && player.turnData.blocksDeclaredThisTurn >= 2) {
    gainLifeFromBlocking(game, playerNum, cardParameter(blockEntries.find(entry => hasCardEffect(entry.card, "tangs-patient-hand")).card, "healOnBlock"), blockEntries[0]?.notes || []);
    player.turnData.sheenEndTurnDraws = (player.turnData.sheenEndTurnDraws || 0) + cardParameter(blockEntries.find(entry => hasCardEffect(entry.card, "tangs-patient-hand")).card, "endTurnDraw");
    blockEntries[0]?.notes.push("Meditation Retreat draw at end of turn");
  }
  if (blockEntries.some((entry) => hasCardEffect(entry.card, "emperors-heartwood")) && player.turnData.blocksDeclaredThisTurn >= 3) {
    gainLifeFromBlocking(game, playerNum, cardParameter(blockEntries.find(entry => hasCardEffect(entry.card, "emperors-heartwood")).card, "healOnBlock"), blockEntries[0]?.notes || []);
    blockEntries[0]?.notes.push(`Evergreen Arbor +${cardParameter(blockEntries.find(entry => hasCardEffect(entry.card, "emperors-heartwood")).card, "healOnBlock")} life`);
  }
}

function addAccelerationIfOverpaid(game, playerNum, paid, required, card = null, notes = []) {
  const player = game.players[playerNum];
  if (factionMechanicId(player) === "bizi" && paid - required >= 2) {
    let gained = 1;
    if (hasCardEffect(card, "copperline-technician")) gained += cardParameter(card, "accelerationOnOverpay");
    if (playerControlsEffect(game, playerNum, "regnum-voltage-bank") && !player.turnData.biziFirstOverpayRewardUsed) {
      const amount = controlledParameter(game, playerNum, "regnum-voltage-bank", "accelerationOnOverpay");
      gained += amount;
      player.life += controlledParameter(game, playerNum, "regnum-voltage-bank", "healOnOverpay");
      player.turnData.biziFirstOverpayRewardUsed = true;
      notes.push(`Gold Mine +${amount} life and +${amount} counter`);
    }
    player.accelerationCounters = (player.accelerationCounters || 0) + gained;
    notes.push(`Bizi overpay +${gained} acceleration`);
    for (const visibleCard of getPlayerSupportCards(game, playerNum)) {
      if (hasCardEffect(visibleCard, "solar-array-adept")) {
        visibleCard.tempBuff = (visibleCard.tempBuff || 0) + cardParameter(visibleCard, "bonusPerAcceleration");
        notes.push(`Electrostatic Field +${cardParameter(visibleCard, "bonusPerAcceleration")}`);
      }
    }
  }
}

function applyOverpayCardRewards(game, playerNum, paid, required, card = null, notes = []) {
  const player = game.players[playerNum];
  if (paid - required < 2) return;
  if (hasCardEffect(card, "senate-vault-guard") && !player.turnData.ruminSenateVaultGuardUsed) {
    const amount = cardParameter(card, "healOnOverpay");
    player.life += amount;
    player.turnData.ruminSenateVaultGuardUsed = true;
    notes.push(`Hedge Fund Vest overpay +${amount} life`);
  }
  if (card?.factionId === "rumin" && playerControlsEffect(game, playerNum, "counting-house-aegis") && !player.turnData.ruminCountingHouseAegisUsed) {
    const amount = controlledParameter(game, playerNum, "counting-house-aegis", "healOnOverpay");
    player.life += amount;
    player.turnData.ruminCountingHouseAegisUsed = true;
    notes.push(`Diversified Portfolio overpay +${amount} life`);
  }
  if (hasCardEffect(card, "clockwork-caravan") && !player.turnData.biziClockworkCaravanUsed) {
    player.turnData.biziEndTurnDraws = (player.turnData.biziEndTurnDraws || 0) + cardParameter(card, "endTurnDraw");
    player.turnData.biziClockworkCaravanUsed = true;
    notes.push("Energy Transporter draw at end of turn");
  }
}

function applyAfterAttackDeclared(game, playerNum, attack, payment) {
  freeForAllMechanics.trigger(game, playerNum, attack.card, "attack", { attack, payment });
  const player = game.players[playerNum];
  const card = attack.card;
  const notes = attack.notes || [];

  if (hasCardEffect(card, "marble-market-tribune")) {
    player.turnData.ruminNextWeaponArmBonus = (player.turnData.ruminNextWeaponArmBonus || 0) + cardParameter(card, "nextWeaponBonus");
    notes.push(`Corporate Banner next armed weapon +${cardParameter(card, "nextWeaponBonus")}`);
  }
  if ((attack.attachedCards || []).some((weapon) => hasCardEffect(weapon, "aurelian-clawblade")) && (payment.total || 0) - (payment.required || 0) >= 2) {
    const amount = cardParameter(attack.attachedCards.find(weapon => hasCardEffect(weapon, "aurelian-clawblade")), "healOnOverpay");
    player.life += amount;
    notes.push(`Executive Authority Blade overpay +${amount} life`);
  }
  if (hasCardEffect(card, "focus-prime-signal")) {
    player.accelerationCounters = (player.accelerationCounters || 0) + cardParameter(card, "accelerationOnPlacement");
    player.turnData.biziPrimeSignalBonus = Math.min(cardParameter(card, "bonusCap"), player.accelerationCounters || 0);
    notes.push(`Interference Matrix +2 acceleration; next card +${player.turnData.biziPrimeSignalBonus}`);
  }
  if (hasCardEffect(card, "leviathan-salvage") && notes.some((note) => /Ristus|consecutive/i.test(note))) {
    const amount = cardParameter(card, "healOnConsecutive");
    player.life += amount;
    notes.push(`Loot the Hold +${amount} life`);
  }
}

function applyLaneEntryTriggers(game, playerNum, card, laneIndex, socket = null) {
  const player = game.players[playerNum];
  const notes = [];
  if (hasCardEffect(card, "deckhand-diver")) {
    const top = player.deck[player.deck.length - cardParameter(card, "peekDepth")];
    if (socket) socket.emit("peekResult", top ? `Top deck card: ${top.name}` : "Your deck is empty.");
    notes.push("Deep Dive peeked at top deck card");
  }
  if (hasCardEffect(card, "ristus-rises")) {
    card.tempBuff = (card.tempBuff || 0) + cardParameter(card, "placementBonus");
    player.turnData.frumoLaneSwappedThisTurn = true;
    notes.push(`Tidal Surge +${cardParameter(card, "placementBonus")}`);
  }
  if (hasCardEffect(card, "kelpcloak-trickster")) {
    player.turnData.frumoLaneSwappedThisTurn = player.turnData.frumoLaneSwappedThisTurn || Boolean(cardParameter(card, "countsAsLaneSwap"));
    notes.push("Sudden Scheme enabled lane-swap bonuses");
  }
  if (hasCardEffect(card, "abyssal-switchboard")) {
    player.turnData.frumoNextActionBonus = (player.turnData.frumoNextActionBonus || 0) + cardParameter(card, "nextActionBonus");
    notes.push(`Coordinated Strike next action +${cardParameter(card, "nextActionBonus")}`);
  }
  if (hasCardEffect(card, "riptide-smuggler") && !player.turnData.frumoRiptideSmugglerUsed) {
    card.tempBuff = (card.tempBuff || 0) + cardParameter(card, "nextAttackBonus");
    player.turnData.frumoRiptideSmugglerUsed = true;
    notes.push(`Hauntling Lure +${cardParameter(card, "nextAttackBonus")}`);
  }
  if (notes.length > 0) {
    game.message = `Player ${playerNum} placed ${card.name || "a card"} in lane ${laneIndex + 1}. ${notes.join(", ")}.`;
  }
}

function hasPendingAttacks(game) {
  return (game.handAttacks && game.handAttacks.length > 0) ||
    (game.lanes && game.lanes.some(l => l.attack));
}

function getAttackDefender(game, attack) {
  if (!attack) return null;
  if (game.gameMode === "freeForAll") return attack.targetPlayer || null;
  return getOtherPlayer(attack.player);
}

function getPendingAttackParticipants(game) {
  const attack = getPendingAttackList(game)[0] || null;
  if (!attack) return null;
  return { attack, attacker: attack.player, defender: getAttackDefender(game, attack) };
}

function getPriorityPlayerList(game) {
  return game.gameMode === "freeForAll" ? getActivePlayerNumbers(game) : [1, 2];
}

function allPriorityPlayersPassed(game) {
  return getPriorityPlayerList(game).every((playerNum) => !!game.priorityPassed?.[playerNum]);
}

function allDamagePlayersConfirmed(roomState) {
  const game = roomState.game;
  const confirmPlayers = game.gameMode === "freeForAll" ? getActivePlayerNumbers(game) : [1, 2];
  return confirmPlayers.every((playerNum) => !!roomState.damageConfirmed?.[playerNum]);
}

function getWaitingDamagePlayers(roomState) {
  const game = roomState.game;
  const confirmPlayers = game.gameMode === "freeForAll" ? getActivePlayerNumbers(game) : [1, 2];
  return confirmPlayers.filter((playerNum) => !roomState.damageConfirmed?.[playerNum]);
}

async function resolveCombatAndResumePriority(roomState) {
  const game = roomState.game;
  resolveDamage(game, roomState);
  if (game.gameMode === "freeForAll" && await finishGameIfLifeCheckFails(roomState)) {
    return true;
  }
  game.phase = "priority";
  game.priority = game.gameMode === "freeForAll"
    ? (game.mostRecentAttackDefender && !game.players[game.mostRecentAttackDefender]?.eliminated ? game.mostRecentAttackDefender : getActivePlayerNumbers(game)[0])
    : game.mostRecentAttackDefender || getOtherPlayer(game.priority);
  game.lastActivePlayer = game.priority;
  game.mostRecentAttackDefender = null;
  roomState.damageConfirmed = game.gameMode === "freeForAll"
    ? getActivePlayerNumbers(game).reduce((confirmed, playerNum) => {
        confirmed[playerNum] = false;
        return confirmed;
      }, {})
    : { 1: false, 2: false };
  resetPriorityPassed(game);
  game.message = `${game.lastDamageSummary ? `${game.lastDamageSummary} ` : ""}Damage resolved automatically. Player ${game.priority} has priority. Life totals will be checked at end of turn.`;
  return false;
}

async function handleFreeForAllPriorityPass(roomState, playerNum) {
  const game = roomState.game;
  game.priorityPassed[playerNum] = true;

  if (hasPendingAttacks(game)) {
    const participants = getPendingAttackParticipants(game);
    if (!participants?.defender) {
      return resolveCombatAndResumePriority(roomState);
    }
    if (playerNum === participants.defender) {
      game.priority = participants.attacker;
      game.message = `Player ${playerNum} chose not to block. Player ${participants.attacker} can pass to damage.`;
      return false;
    }
    if (playerNum === participants.attacker && game.priorityPassed[participants.defender]) {
      return resolveCombatAndResumePriority(roomState);
    }
    game.priority = participants.defender;
    game.message = `Player ${playerNum} passed priority. Player ${participants.defender} can respond.`;
    return false;
  }

  game.message = `Player ${playerNum} passed priority.`;
  if (allPriorityPlayersPassed(game)) {
    if (await finishGameIfLifeCheckFails(roomState)) return true;
    startEndPhase(game);
    resetPriorityPassed(game);
  } else {
    game.priority = getNextActivePlayer(game, playerNum);
  }
  return false;
}

function getControlledTargetCard(game, playerNum, targetType, lane, handAttackId) {
  const laneIndex = Number(lane);

  if (targetType === "laneCard") {
    if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex >= game.lanes.length) return null;
    return game.lanes[laneIndex].facedown[playerNum] || null;
  }

  if (targetType === "laneAttack") {
    if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex >= game.lanes.length) return null;
    const attack = game.lanes[laneIndex].attack;
    return attack?.player === playerNum ? attack.card : null;
  }

  if (targetType === "handAttack") {
    const attack = game.handAttacks.find((a) => a.id === handAttackId);
    return attack?.player === playerNum ? attack.card : null;
  }

  return null;
}

function canUsePriorityAbility(socket, game, playerNum, expectedFaction) {
  if (game.phase !== "priority") {
    socket.emit("errorMessage", "Not in priority phase");
    return false;
  }
  if (game.priority !== playerNum) {
    socket.emit("errorMessage", "Not your priority");
    return false;
  }
  if (game.players[playerNum].faction?.id !== expectedFaction) {
    socket.emit("errorMessage", "Wrong faction for this ability");
    return false;
  }
  return true;
}

function getBaseCardValue(card) {
  return getSharedBasicCardValue(card);
}

function applyGameOverState(game) {
  if (game.gameMode === "freeForAll") {
    const activePlayers = getActivePlayerNumbers(game);
    if (activePlayers.length > 1 && activePlayers.every((playerNum) => game.players[playerNum].life > 0)) return false;
    const bestLife = Math.max(...activePlayers.map((playerNum) => game.players[playerNum].life));
    const winners = activePlayers.filter((playerNum) => game.players[playerNum].life === bestLife);
    game.phase = "gameOver";
    game.winner = winners.length === 1 ? winners[0] : null;
    game.message = game.winner == null
      ? `Free-for-all ended in a draw at ${bestLife} life.`
      : `Free-for-all complete. Player ${game.winner} wins with ${bestLife} life!`;
    return true;
  }
  const p1Life = game.players[1].life;
  const p2Life = game.players[2].life;

  if (p1Life > 0 && p2Life > 0) return false;

  game.phase = "gameOver";
  if (p1Life === p2Life) {
    game.winner = null;
    game.message = `End of turn life check: both players are tied at ${p1Life}. Game Over - Draw!`;
  } else {
    game.winner = p1Life > p2Life ? 1 : 2;
    game.message = `End of turn life check: Player ${game.winner} has the higher life total and wins!`;
  }

  return true;
}

async function finishGameIfLifeCheckFails(roomState) {
  const game = roomState.game;
  if (!game || !applyGameOverState(game)) return false;
  captureGameEvent(game);
  await recordFinalGameStats(roomState, { completionReason: "life_total" });
  if (continueBestOf3Series(roomState)) {
    emitState(roomState);
    return true;
  }
  io.to(roomState.roomCode).emit("gameEnded", { winner: game.winner, tie: game.winner == null });
  return true;
}

function continueBestOf3Series(roomState) {
  const completedGame = roomState.game;
  const series = roomState.bestOf3Series;
  if (!completedGame || !series || completedGame.gameMode === "freeForAll") return false;
  const isDraftLeagueSeries = !!completedGame.draftLeague || !!roomState.draftLeague;

  if (completedGame.winner != null) {
    const key = String(completedGame.winner);
    series.scores[key] = (series.scores[key] || 0) + 1;
  }

  const p1Score = series.scores[1] || series.scores["1"] || 0;
  const p2Score = series.scores[2] || series.scores["2"] || 0;
  if (p1Score >= series.targetWins || p2Score >= series.targetWins) {
    const seriesWinner = p1Score > p2Score ? 1 : 2;
    completedGame.bestOf3Series = clonePlain(series);
    completedGame.message = `${completedGame.message} Best-of-3 complete: Player ${seriesWinner} wins the series ${p1Score}-${p2Score}.`;
    return false;
  }

  const priorMessage = completedGame.message;
  series.gameNumber = (series.gameNumber || 1) + 1;
  roomState.lifecycle = createRoomLifecycle();
  createGameFromLobby(roomState);
  if (isDraftLeagueSeries) roomState.game.draftLeague = true;
  roomState.game.bestOf3Series = clonePlain(series);
  roomState.game.message = `${priorMessage} Best-of-3 score is ${p1Score}-${p2Score}. Starting game ${series.gameNumber}. Player ${roomState.game.priority} has priority.`;
  return true;
}

function buildAccountResultContext(roomState, matchRecord, playerNum) {
  const perspective = projectMatchPerspective(matchRecord, { playerNum });
  const eventEntry = roomState.event?.entries?.[playerNum] || roomState.event?.entries?.[String(playerNum)] || null;
  return {
    ranked: matchRecord.ranked,
    draftLeague: !!roomState.draft?.league || !!roomState.draftLeague,
    matchId: matchRecord.matchId,
    deckVersionId: perspective?.player?.deck?.deckVersionId || null,
    completedAt: matchRecord.completedAt,
    mode: matchRecord.mode,
    factionId: perspective?.player?.faction?.id || "basic",
    factionName: perspective?.player?.faction?.name || "Basic",
    opponentName: perspective?.opponent?.displayName || "Opponent",
    life: perspective?.player?.finalLife ?? null,
    opponentLife: perspective?.opponent?.finalLife ?? null,
    campaign: matchRecord.campaign ? clonePlain(matchRecord.campaign) : null,
    season: matchRecord.season ? clonePlain(matchRecord.season) : null,
    series: matchRecord.series ? clonePlain(matchRecord.series) : null,
    event: roomState.event && eventEntry ? {
      eventId: roomState.event.eventId,
      runId: eventEntry.runId
    } : null,
    playerNum,
    matchIndex: buildAccountMatchIndexEntry(matchRecord, { playerNum })
  };
}

async function recordFinalGameStats(roomState, options = {}) {
  if (roomState.finalizationPromise) return roomState.finalizationPromise;
  roomState.finalizationPromise = finalizeRoomGameStats(roomState, options);
  try { return await roomState.finalizationPromise; }
  finally { delete roomState.finalizationPromise; }
}

function stageMatchFinalization(roomState, options) {
  const pending = roomState.pendingFinalization ||= {
    completedAt: options.completedAt || new Date().toISOString(),
    completionReason: options.completionReason || "life_total",
    abandonmentReason: options.abandonmentReason || null,
    ...(options.deferredRanked ? { deferredRanked: true, concededBy: options.concededBy ?? null } : {})
  };
  const { completedAt, completionReason, abandonmentReason } = pending;
  const game = roomState.game;
  if (!(game.serverLeagueEvidence || []).some((entry) => ["match.ended", "match.abandoned"].includes(entry.eventType))) {
    captureLeagueEvidence(game, {
      command: { type: "finalizeMatch" },
      events: [{
        id: `${game.matchId}:final:${completionReason}`,
        type: completionReason === "abandoned" ? "match.abandoned" : "match.ended",
        winner: game.winner ?? null,
        completionReason,
        abandonmentReason
      }],
      timestamp: completedAt
    });
  }
  captureGameEvent(game);
  return pending;
}

function hasPendingMatchResult(matchId) {
  const identity = String(matchId || "").toLowerCase();
  for (const room of rooms.values()) {
    if (room.game?.matchId === identity && (room.pendingFinalization || room.finalizationPromise)) return true;
  }
  return false;
}

const rankedFinalizationWorkers = new WeakSet();
const committedRankedRecords = new WeakMap();

function isPendingRankedMatch(roomState, matchId) {
  return roomState.pendingFinalization?.deferredRanked && rooms.get(roomState.roomCode) === roomState
    && roomState.game?.phase === "gameOver" && roomState.game.matchId === matchId;
}

function prepareRankedFinalization(roomState) {
  const pending = roomState.pendingFinalization;
  const sequence = durableRooms.operationSequence();
  try {
    const input = buildRoomFinalization(roomState, pending);
    const prepared = finalizeCompletedMatch.prepareDeferredRankedMatch(input);
    return { pending, input, prepared, sequence };
  } catch {
    return null;
  }
}

function scheduleRankedFinalization(roomState, preparation = null) {
  if (!durableRooms || rankedFinalizationWorkers.has(roomState)) return;
  rankedFinalizationWorkers.add(roomState);
  const matchId = roomState.game?.matchId;
  setImmediate(() => {
    runRankedFinalization(roomState, matchId, preparation)
      .catch(() => { console.error("[Rooms] Ranked result will retry from its committed checkpoint."); })
      .finally(() => rankedFinalizationWorkers.delete(roomState));
  });
}

async function runRankedFinalization(roomState, matchId, preparation) {
  const settled = await runRoomOperation(async () => {
    if (!isPendingRankedMatch(roomState, matchId)) return null;
    const prior = committedRankedRecords.get(roomState);
    if (prior?.matchId === matchId) return prior;

    const currentPreparation = preparation?.pending === roomState.pendingFinalization ? preparation : null;
    const input = currentPreparation?.input || buildRoomFinalization(roomState, roomState.pendingFinalization);
    if (input.record.matchId !== matchId) throw new Error("Ranked settlement does not match its terminal room.");
    // Only the shared account/room writer can establish that an unversioned
    // account had no intervening writer after its read.
    const uninterruptedPreparation = remoteOperationsEnabled && currentPreparation
      && durableRooms.operationSequence() === currentPreparation.sequence + 1;
    const record = await finalizeCompletedMatch.settleDeferredRankedMatch({
      ...input,
      prepared: currentPreparation?.prepared,
      uninterruptedPreparation
    });
    if (!record) {
      await finishDeferredRankedMatch(roomState);
      return null;
    }
    committedReadRequests.delete(matchId);
    committedReadRequests.delete(STANDINGS_READ);
    const publish = prepareRankedSeasonDelivery(roomState, record);
    durableRooms.output(() => {
      committedRankedRecords.set(roomState, record);
      publish?.();
    });
    return record;
  });
  if (!settled) return;

  // The authoritative SQL record is sufficient to recover this upload after a
  // restart. An immutable archive write needs no ownership of the room writer.
  const archive = await matchArchive.store(settled);
  if (!archive.index || archive.status === "degraded" || !matchArchive.status().durable) {
    throw new Error("Ranked archive durability has not been confirmed.");
  }
  await runRoomOperation(async () => {
    if (isPendingRankedMatch(roomState, matchId)) await finishDeferredRankedMatch(roomState, settled);
  });
}

async function finishDeferredRankedMatch(roomState, settledRecord = null) {
  const pending = roomState.pendingFinalization;
  if (!pending?.deferredRanked || rooms.get(roomState.roomCode) !== roomState) return;
  await recordFinalGameStats(roomState, { terminalCheckpointCommitted: true, settledRecord });
  if (settledRecord) durableRooms.output(() => committedRankedRecords.delete(roomState));
  const winner = roomState.game.winner;
  io.to(roomState.roomCode).emit("gameEnded", { winner, tie: winner == null, concededBy: pending.concededBy });
  emitRematchStatus(roomState);
  emitState(roomState, { incrementRevision: false });
}

function prepareRankedSeasonDelivery(roomState, record, onlyPlayerNum = null) {
  if (!record.season) return null;
  const recipients = [];
  for (const consequence of record.completion.consequences || []) {
    const playerNum = Number(consequence.playerNum);
    if (onlyPlayerNum !== null && playerNum !== onlyPlayerNum) continue;
    const seat = roomState.lobby.players[playerNum];
    if (!consequence.season || !consequence.accountId || !seat?.socket || seat.accountId !== consequence.accountId) continue;
    recipients.push({ playerNum, accountId: seat.accountId, socketId: seat.socket, season: { ...record.season, ...consequence.season } });
  }
  if (!recipients.length) return null;

  const { matchId } = record;
  let readyRanks = null;
  const rankings = Promise.resolve().then(readCommittedStandingsAccounts).then((accounts) => {
    readyRanks = new Map(buildSeasonStandings(accounts, record.season).map((standing) => [standing.accountId, standing.rank]));
    return readyRanks;
  }).catch(() => null);

  function publish(ranks, requireRank = false) {
    if (rooms.get(roomState.roomCode) !== roomState || roomState.game?.matchId !== matchId
      || roomState.game.phase !== "gameOver") return;
    for (const recipient of recipients) {
      const { playerNum, accountId, socketId, season } = recipient;
      const seat = roomState.lobby.players[playerNum];
      const socket = io.sockets.sockets.get(socketId);
      if (seat?.socket !== socketId || seat.accountId !== accountId || !socket?.connected
        || socket.data.roomCode !== roomState.roomCode || socket.data.role !== "player" || socket.data.playerNum !== playerNum) continue;
      const rank = ranks?.get(accountId) ?? null;
      if (requireRank && rank === null) continue;
      socket.emit("rankedSeasonSettled", { matchId, playerNum, season: { ...season, rank } });
    }
  }

  return () => {
    publish(readyRanks);
    if (!readyRanks) void rankings.then((ranks) => { if (ranks) publish(ranks, true); });
  };
}

function buildRoomFinalization(roomState, pending) {
  const { completedAt, completionReason, abandonmentReason } = pending;
  const record = buildMatchRecord(roomState, {
    completedAt,
    completionReason,
    abandonmentReason
  });

  const consequences = [];
  const shouldApplyAccountConsequences = !roomState.para && completionReason !== "abandoned" && (!isTrainingAiRoom(roomState) || !!roomState.game.campaign);
  if (shouldApplyAccountConsequences) {
    for (const playerNum of getLobbyPlayerNumbers(roomState)) {
      const accountId = roomState.lobby.players[playerNum].accountId;
      if (!accountId) continue;
      const result = projectMatchPerspective(record, { playerNum })?.outcome || "unknown";
      consequences.push({
        accountId,
        playerNum,
        result,
        context: buildAccountResultContext(roomState, record, playerNum)
      });
    }
  }
  return { record, consequences };
}

async function finalizeRoomGameStats(roomState, options = {}) {
  const game = roomState.game;
  if (!game || game.statsRecorded || game.phase !== "gameOver") return;
  const settledRecord = options.settledRecord;
  const pending = settledRecord ? roomState.pendingFinalization : stageMatchFinalization(roomState, options);
  const { completedAt, completionReason, abandonmentReason } = pending;
  // The deferred ranked receipt and terminal outcome have already been
  // committed together. Other callers still checkpoint before external writes.
  if (roomRecoveryInitialized && !options.terminalCheckpointCommitted) await persistRoomsNow();
  let finalized;
  let publishRankedSeason = null;
  if (settledRecord) {
    // SQL saved the exact record and both accounts; the caller verified its
    // archive before entering this ledger and room cleanup stage.
    await applyFinalizedMatchEffects(settledRecord);
    finalized = { record: settledRecord, alreadyFinalized: false, envelope: null };
  } else {
    finalized = await finalizeCompletedMatch.finalizeCompletedMatch({
      ...buildRoomFinalization(roomState, pending),
      playerNum: 1,
      durableTerminalIntent: options.terminalCheckpointCommitted === true && pending.deferredRanked === true
    });
    committedReadRequests.delete(finalized.record.matchId);
    if (finalized.record.season) committedReadRequests.delete(STANDINGS_READ);
    if (options.terminalCheckpointCommitted && pending.deferredRanked) {
      publishRankedSeason = prepareRankedSeasonDelivery(roomState, finalized.record);
    }
  }
  roomState.matchMetadata.recordedMatchId = finalized.record.matchId;
  markRoomCompleted(roomState, completedAt, abandonmentReason || completionReason);
  const updateFactionStats = !finalized.alreadyFinalized && completionReason !== "abandoned" && !isTrainingAiRoom(roomState);
  const deferFactionStats = durableRooms && options.terminalCheckpointCommitted;
  if (updateFactionStats && !deferFactionStats) {
    await recordFactionGameStats(game);
  }
  game.statsRecorded = true;
  delete roomState.pendingFinalization;
  try {
    if (roomRecoveryInitialized) await persistRoomsNow();
  } catch (error) {
    // Publication is unconfirmed. Keep completion reads pending until recovery
    // reconciles the checkpoint.
    roomState.pendingFinalization = pending;
    game.statsRecorded = false;
    throw error;
  }
  if (publishRankedSeason) durableRooms.output(publishRankedSeason);
  // Aggregate faction analytics independently of publishing both ranked
  // accounts. A single queue still orders its read/modify/write operations.
  if (updateFactionStats && deferFactionStats) {
    durableRooms.output(() => { void recordFactionGameStats(game); });
  }
  return finalized.envelope;
}

function resolveDamage(game, roomState) {
  if (game.gameMode === "freeForAll") {
    resolveFreeForAllDamage(game, roomState);
    return;
  }
  const damageMessages = [];

  function resolveAttackDamage(attack, laneLabel = "") {
    const totalBlock = (attack.block || []).reduce((sum, block) => sum + (block.effectiveValue || 0), 0);
    const totalPrevent = (attack.block || []).reduce((sum, block) => sum + (block.preventDamage || 0), 0);
    const rawDamage = Math.max(0, (attack.effectiveValue || 0) - totalBlock);
    const damage = Math.max(0, rawDamage - totalPrevent);
    const defender = getAttackDefender(game, attack);
    const blockedText = totalBlock > 0 ? ` after ${totalBlock} block${totalPrevent ? ` and ${totalPrevent} prevention` : ""}` : "";
    recordCombatResolution(game, {
      attackerPlayerNum: attack.player,
      defenderPlayerNum: defender,
      attackValue: attack.effectiveValue,
      blockValue: totalBlock,
      preventionValue: totalPrevent,
      damage
    });

    if (damage > 0) {
      game.players[defender].life -= damage;
      game.players[defender].turnData.damageTakenThisTurn = (game.players[defender].turnData.damageTakenThisTurn || 0) + damage;
      damageMessages.push(`${laneLabel}${describeCardValue(attack.card, attack.effectiveValue, attack.notes)}${blockedText} = ${damage} damage to Player ${defender}`);
    } else {
      damageMessages.push(`${laneLabel}${describeCardValue(attack.card, attack.effectiveValue, attack.notes)} was fully blocked by ${totalBlock}${totalPrevent ? ` with ${totalPrevent} prevention` : ""}`);
      for (const block of attack.block || []) {
        if (hasCardEffect(block.card, "quiet-grove-sentinel")) gainLifeFromBlocking(game, block.player, cardParameter(block.card, "healOnCleanBlock"), block.notes || []);
        if (hasCardEffect(block.card, "raincall-mender")) gainLifeFromBlocking(game, block.player, cardParameter(block.card, "healOnCleanBlock"), block.notes || []);
        if (hasCardEffect(block.card, "beli-awakened")) game.players[block.player].turnData.beliAwakenedReady = true;
      }
    }

    game.players[attack.player].discard.push(attack.card);
    (attack.attachedCards || []).forEach((card) => game.players[attack.player].discard.push(card));
    for (const block of attack.block || []) {
      game.players[block.player].discard.push(block.card);
    }
  }

  for (const attack of game.handAttacks) {
    resolveAttackDamage(attack, "Hand attack ");
  }
  
  for (let i = 0; i < game.lanes.length; i++) {
    const lane = game.lanes[i];
    if (lane.attack) {
      lane.attack.block = lane.block || [];
      resolveAttackDamage(lane.attack, `Lane ${i + 1} attack `);
      lane.attack = null;
      lane.block = [];
    }
  }
  
  game.handAttacks = [];
  roomState.damageConfirmed = { 1: false, 2: false };
  if (damageMessages.length > 0) {
    game.lastDamageSummary = damageMessages.join(" ");
    game.message = game.lastDamageSummary;
    captureGameEvent(game);
  }
}

function resolveFreeForAllDamage(game, roomState) {
  const damageMessages = [];
  const attacks = [
    ...(game.handAttacks || []),
    ...(game.lanes || []).map((lane, laneIndex) => lane.attack ? { ...lane.attack, laneIndex } : null).filter(Boolean)
  ];

  for (const attack of attacks) {
    const totalBlock = (attack.block || []).reduce((sum, block) => sum + (block.effectiveValue || 0), 0);
    const damage = Math.max(0, (attack.effectiveValue || 0) - totalBlock);
    const defender = attack.targetPlayer;
    recordCombatResolution(game, {
      attackerPlayerNum: attack.player,
      defenderPlayerNum: defender,
      attackValue: attack.effectiveValue,
      blockValue: totalBlock,
      preventionValue: 0,
      damage
    });
    if (damage > 0) {
      game.players[defender].life -= damage;
      damageMessages.push(`Player ${attack.player} hit Player ${defender} for ${damage}.`);
    } else {
      damageMessages.push(`Player ${defender} fully blocked Player ${attack.player}'s attack.`);
      for (const block of attack.block || []) {
        if (hasCardEffect(block.card, "quiet-grove-sentinel")) gainLifeFromBlocking(game, block.player, cardParameter(block.card, "healOnCleanBlock"), block.notes || []);
        if (hasCardEffect(block.card, "raincall-mender")) gainLifeFromBlocking(game, block.player, cardParameter(block.card, "healOnCleanBlock"), block.notes || []);
        if (hasCardEffect(block.card, "beli-awakened")) game.players[block.player].turnData.beliAwakenedReady = true;
      }
    }
    freeForAllMechanics.trigger(game, attack.player, attack.card, "combatEnd", { attack, payment: attack.payment });
    for (const block of attack.block || []) freeForAllMechanics.trigger(game, block.player, block.card, "combatEnd", { attack, block, payment: block.payment });
    game.players[attack.player].discard.push(attack.card);
    (attack.block || []).forEach((block) => game.players[block.player].discard.push(block.card));
  }

  game.lanes.forEach((lane) => {
    lane.attack = null;
    lane.block = [];
  });
  game.handAttacks = [];
  getActivePlayerNumbers(game).forEach((playerNum) => {
    if (game.players[playerNum].life <= 0) game.players[playerNum].eliminated = true;
  });
  roomState.damageConfirmed = {};
  getActivePlayerNumbers(game).forEach((playerNum) => {
    roomState.damageConfirmed[playerNum] = false;
  });
  if (damageMessages.length > 0) {
    game.lastDamageSummary = damageMessages.join(" ");
    game.message = game.lastDamageSummary;
    captureGameEvent(game);
  }
}

function startEndPhase(game) {
  game.phase = "end";
  game.endPlacementLaneIndex = 0;
  game.endPlacementFirstPlayer = game.startingPriorityThisTurn;
  game.endPlacementStep = 0;
  if (game.gameMode === "freeForAll") {
    game.endPlaced = {};
    getActivePlayerNumbers(game).forEach((playerNum) => {
      game.endPlaced[playerNum] = [false, false, false];
    });
  } else {
    game.endPlaced = { 1: [false, false, false], 2: [false, false, false] };
  }
  game.message = "End of Turn Phase - Place facedown cards in lanes";
}

async function advanceEndPlacement(roomState) {
  const game = roomState.game;
  game.endPlacementStep++;
  
  const activeCount = game.gameMode === "freeForAll" ? getActivePlayerNumbers(game).length : 2;
  if (game.gameMode === "freeForAll" ? getCurrentEndPlacementPlayer(game) == null : game.endPlacementStep >= activeCount) {
    game.endPlacementLaneIndex++;
    game.endPlacementStep = 0;
  }
  
  if (game.endPlacementLaneIndex >= 3) {
    const playerNumbers = game.gameMode === "freeForAll" ? getActivePlayerNumbers(game) : [1, 2];
    const endTurnMessages = [];
    for (const p of playerNumbers) {
      const player = game.players[p];
      if (player.turnData.sheenEndTurnDraws) {
        const drawn = drawCards(player, player.turnData.sheenEndTurnDraws);
        if (drawn > 0) endTurnMessages.push(`Player ${p} drew ${drawn} extra card${drawn === 1 ? "" : "s"} from Sheen draft cards.`);
      }
      if (player.turnData.biziEndTurnDraws) {
        const drawn = drawCards(player, player.turnData.biziEndTurnDraws);
        if (drawn > 0) endTurnMessages.push(`Player ${p} drew ${drawn} extra card${drawn === 1 ? "" : "s"} from Bizi draft cards.`);
      }
      while (player.hand.length < configuredHandSize(game) && player.deck.length > 0) {
        player.hand.push(player.deck.pop());
      }
    }

    game.phase = "priority";
    game.turn++;
    game.priority = game.gameMode === "freeForAll" ? getNextActivePlayer(game, game.startingPriorityThisTurn) : getOtherPlayer(game.startingPriorityThisTurn);
    game.startingPriorityThisTurn = game.priority;
    game.lastActivePlayer = game.priority;
    game.mostRecentAttackDefender = null;
    resetPriorityPassed(game);
    
    clearEndTurnBuffs(game);
    for (const p of playerNumbers) {
      game.players[p].turnData = createTurnData();
    }
    if (game.campaign) {
      game.campaign.bossAttacksThisTurn = 0;
      game.campaign.bossActionsThisTurn = 0;
      const bossHealing = Number(game.campaign.bossAbility?.healAtTurnStart || 0);
      if (bossHealing > 0 && game.players[2]) {
        game.players[2].life += bossHealing;
        endTurnMessages.push(`${game.campaign.bossAbility.name} restored ${bossHealing} life.`);
      }
    }
    game.message = `${endTurnMessages.length > 0 ? `${endTurnMessages.join(" ")} ` : ""}Turn ${game.turn} - Player ${game.priority} has priority`;
  }
}

function isTrainingAiRoom(roomState) {
  return !!roomState?.lobby?.players?.[2]?.isAI;
}

function getCurrentEndPlacementPlayer(game) {
  if (game.gameMode === "freeForAll") {
    const order = game.playerOrder || Object.keys(game.players).map(Number).sort((a, b) => a - b);
    const startIndex = Math.max(0, order.indexOf(game.endPlacementFirstPlayer));
    const rotated = [...order.slice(startIndex), ...order.slice(0, startIndex)];
    return rotated.find((p) => !game.players[p]?.eliminated && !game.endPlaced?.[p]?.[game.endPlacementLaneIndex]) ?? null;
  }
  return game.endPlacementStep === 0 ? game.endPlacementFirstPlayer : getOtherPlayer(game.endPlacementFirstPlayer);
}

function findSemanticAiPaymentCardIds(hand, required, excludedCardIds = []) {
  const excluded = new Set(excludedCardIds);
  const candidates = (hand || [])
    .filter((card) => !excluded.has(card.id))
    .map((card) => ({ card, value: getSharedBasicCardValue(card) }))
    .sort((left, right) => left.value - right.value);
  const cardIds = [];
  let total = 0;
  for (const candidate of candidates) {
    if (total >= Number(required || 0)) break;
    cardIds.push(candidate.card.id);
    total += candidate.value;
  }
  return total >= Number(required || 0) ? cardIds : null;
}

function campaignBossCanUseBlockerValue(game, card) {
  if (!game?.campaign || !card) return true;
  const value = getSharedBasicCardValue(card);
  const minValue = Number(game.campaign.minAttackValue || 1);
  const maxValue = Number(game.campaign.maxAttackValue || 14);
  return value >= minValue && value <= maxValue;
}

function getCampaignBossActionLimit(game) {
  const campaign = game?.campaign;
  if (!campaign) return 0;
  return Math.max(0, Number(campaign.actionsPerTurn ?? campaign.attacksPerTurn ?? 0));
}

function getCampaignBossActionsThisTurn(game) {
  const campaign = game?.campaign;
  if (!campaign) return 0;
  return Math.max(0, Number(campaign.bossActionsThisTurn ?? campaign.bossAttacksThisTurn ?? 0));
}

function campaignBossHasAction(game, playerNum) {
  if (!game?.campaign || Number(playerNum) !== 2) return true;
  return getCampaignBossActionsThisTurn(game) < getCampaignBossActionLimit(game);
}

function spendCampaignBossAction(game, playerNum, kind = "action") {
  if (!game?.campaign || Number(playerNum) !== 2) return;
  const campaign = game.campaign;
  campaign.bossActionsThisTurn = getCampaignBossActionsThisTurn(game) + 1;
  if (kind === "attack") {
    campaign.bossAttacksThisTurn = Number(campaign.bossAttacksThisTurn || 0) + 1;
  }
}

function chooseSemanticTrainingAiCommand(game) {
  if (game.mechanicQueue?.[0]?.player === 2) return mechanicChoices.command(game);
  const legalActions = getSharedLegalActions(game, 2);
  if (legalActions.length === 0) return null;
  const ai = game.players[2];
  const pending = getPendingAttackList(game)[0] || null;

  if (game.phase === "end") {
    const placement = legalActions.find((action) => action.type === "placeFacedown");
    return placement
      ? { type: "placeFacedown", laneIndex: placement.laneIndex, cardId: placement.cardId }
      : { type: "skipPlacement", laneIndex: game.endPlacementLaneIndex };
  }

  if (pending?.targetPlayer === 2) {
    if (pending.block?.length) {
      return legalActions.some((action) => action.type === "passPriority")
        ? { type: "passPriority" }
        : null;
    }
    if (game.campaign && !campaignBossHasAction(game, 2)) {
      return { type: "declineBlock", attackId: pending.id };
    }
    const laneBlock = legalActions.find((action) => action.type === "declareLaneBlock");
    if (laneBlock) {
      const blocker = game.lanes[laneBlock.laneIndex]?.facedown?.[2];
      if (blocker && campaignBossCanUseBlockerValue(game, blocker)) {
        const command = paidSupportAi.combatChoices(game, laneBlock, { type: "declareLaneBlock", laneIndex: laneBlock.laneIndex });
        const paymentCardIds = paidSupportAi.enabled(game)
          ? paidSupportAi.paymentCardIds(game, command)
          : findSemanticAiPaymentCardIds(ai.hand, getSharedBasicCardValue(blocker));
        if (paymentCardIds) return { ...command, paymentCardIds };
      }
    }
    const handBlock = legalActions.find((action) => action.type === "declareHandBlock");
    if (handBlock) {
      const eligibleIds = new Set(handBlock.validSourceEntities.map(entity => entity.cardId));
      const blockers = [...ai.hand]
        .filter((card) => eligibleIds.has(card.id) && campaignBossCanUseBlockerValue(game, card))
        .sort((left, right) => getSharedBasicCardValue(left) - getSharedBasicCardValue(right));
      for (const blocker of blockers) {
        const command = paidSupportAi.combatChoices(game, handBlock, {
          type: "declareHandBlock", attackId: pending.id, blockerCardIds: [blocker.id]
        });
        const paymentCardIds = paidSupportAi.enabled(game)
          ? paidSupportAi.paymentCardIds(game, command, [blocker.id])
          : findSemanticAiPaymentCardIds(ai.hand, getSharedBasicCardValue(blocker), [blocker.id]);
        if (paymentCardIds) {
          return {
            ...command,
            paymentCardIds
          };
        }
      }
    }
    return { type: "declineBlock", attackId: pending.id };
  }

  if (pending) {
    return legalActions.some((action) => action.type === "passPriority")
      ? { type: "passPriority" }
      : null;
  }

  if (
    game.campaign
    && campaignBossHasAction(game, 2)
  ) {
    const preparation = require("./encounterAiProfiles").prepareSupport(game, legalActions, paidSupportAi.chooseSupport);
    if (preparation) return preparation;
    return { type: "declareCampaignBossAttack", system: true };
  }

  const supportCommand = paidSupportAi.chooseSupport(game, legalActions);
  if (supportCommand) return supportCommand;

  if (aiNeedsLaneSetup(game)) return { type: "passPriority" };

  const attacks = legalActions
    .filter((action) => ["declareLaneAttack", "declareHandAttack"].includes(action.type))
    .sort((left, right) => {
      if (left.type !== right.type) return left.type === "declareLaneAttack" ? -1 : 1;
      return Number(left.requiredPayment || 0) - Number(right.requiredPayment || 0);
    });
  for (const action of attacks) {
    const excludedCardIds = action.type === "declareHandAttack" ? [action.cardId] : [];
    const command = paidSupportAi.combatChoices(game, action, action.type === "declareLaneAttack"
      ? { type: "declareLaneAttack", laneIndex: action.laneIndex }
      : { type: "declareHandAttack", cardId: action.cardId, attackerCardId: action.cardId });
    const paymentCardIds = paidSupportAi.enabled(game)
      ? paidSupportAi.paymentCardIds(game, command, excludedCardIds)
      : findSemanticAiPaymentCardIds(ai.hand, action.requiredPayment, excludedCardIds);
    if (!paymentCardIds) continue;
    return { ...command, paymentCardIds };
  }
  return { type: "passPriority" };
}

async function applySemanticAutomatedCommand(roomState, selectedCommand) {
  const game = roomState.game;
  const isSystem = selectedCommand.system === true;
  const source = isSystem ? "campaign" : "training-ai";
  const command = { ...selectedCommand };
  delete command.system;
  const result = await executeSemanticDuelCommand(roomState, 2, {
    commandId: `${game.matchId}-${source}-${Number(game.revision || 0) + 1}`,
    baseRevision: Number(game.revision || 0),
    commandSchemaVersion: DUEL_COMMAND_SCHEMA_VERSION,
    eventSchemaVersion: DUEL_EVENT_SCHEMA_VERSION,
    rulesVersion: game.rulesVersion || DUEL_RULES_VERSION,
    command
  }, {
    system: isSystem,
    authority: "server",
    saveUndo: false
  });
  if (!result.accepted) {
    console.error(`[${source}] Shared command rejected: ${result.rejection?.message || command.type}`);
    return null;
  }
  return result;
}

async function aiResolveDamageIfReady(roomState) {
  const game = roomState.game;
  if (game.phase !== "damage") return false;
  await resolveCombatAndResumePriority(roomState);
  return true;
}

function getPendingAttackList(game) {
  return [
    ...(game.handAttacks || []),
    ...(game.lanes || []).map((lane) => lane.attack).filter(Boolean)
  ];
}

function aiNeedsLaneSetup(game) {
  const ai = game.players[2];
  return ai.hand.length > 0 && game.lanes.some((lane) => !lane.facedown[2]);
}

async function runTrainingAi(roomState) {
  if (!isTrainingAiRoom(roomState) || !roomState.game || roomState.game.phase === "gameOver") return;
  if (
    roomState.game.mechanicQueue?.[0]?.player !== 2
    && roomState.game.phase !== "end"
    && (roomState.game.phase !== "priority" || roomState.game.priority !== 2)
  ) return;

  const selectedCommand = chooseSemanticTrainingAiCommand(roomState.game);
  if (!selectedCommand) return;
  await applySemanticAutomatedCommand(roomState, selectedCommand);
}

function scheduleTrainingAi(roomState) {
  if (!isTrainingAiRoom(roomState) || roomState.aiMoveTimer) return;
  roomState.aiMoveDueAt = roomState.aiMoveDueAt || Date.now() + 650;
  roomState.aiMoveTimer = setTimeout(() => {
    Promise.resolve(runRoomOperation(() => {
      roomState.aiMoveTimer = null;
      delete roomState.aiMoveDueAt;
      return runTrainingAi(roomState);
    })).catch((error) => console.error("[TrainingAI] Failed", error));
  }, Math.max(0, roomState.aiMoveDueAt - Date.now()));
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function duelCommandFingerprint(playerNum, envelope, authority = "player") {
  const command = clonePlain(envelope.command || {});
  if (command.targets && typeof command.targets === "object") {
    for (const [key, value] of Object.entries(command.targets)) {
      if (command[key] != null && stableJson(command[key]) === stableJson(value)) delete command.targets[key];
    }
    if (Object.keys(command.targets).length === 0) delete command.targets;
  }
  return crypto.createHash("sha256").update(stableJson({
    actorPlayerId: Number(playerNum),
    baseRevision: Number(envelope.baseRevision),
    commandSchemaVersion: Number(envelope.commandSchemaVersion || DUEL_COMMAND_SCHEMA_VERSION),
    rulesVersion: envelope.rulesVersion || DUEL_RULES_VERSION,
    authority,
    command
  })).digest("hex");
}

function getCachedDuelCommand(roomState, commandId) {
  const cached = commandId ? roomState.duelCommandResults?.[commandId] : null;
  if (!cached) return null;
  if (cached.result) return cached;
  return { fingerprint: null, result: cached };
}

function cacheDuelCommand(roomState, commandId, fingerprint, result) {
  if (!commandId) return;
  roomState.duelCommandResults = roomState.duelCommandResults || {};
  roomState.duelCommandResults[commandId] = { fingerprint, result };
  const cachedIds = Object.keys(roomState.duelCommandResults);
  if (cachedIds.length > 100) {
    cachedIds.slice(0, cachedIds.length - 100)
      .forEach((cachedCommandId) => delete roomState.duelCommandResults[cachedCommandId]);
  }
}

function rejectDuelCommand(roomState, envelope, code, message) {
  return {
    commandId: envelope.commandId || null,
    accepted: false,
    revision: Number(roomState?.game?.revision || 0),
    snapshotSequence: Number(roomState?.game?.snapshotSequence || 0),
    rejection: { code, message }
  };
}

const mechanicChoices = require("./mechanicChoices");
const freeForAllMechanics = require("./freeForAllMechanics");
async function executeSemanticDuelCommand(roomState, playerNum, envelope = {}, internal = {}) {
  if (!roomState?.game || !playerNum) {
    return rejectDuelCommand(roomState, envelope, "MATCH_UNAVAILABLE", "The match is not available.");
  }
  if (!["basic", "factions"].includes(roomState.game.gameMode)) {
    return rejectDuelCommand(
      roomState,
      envelope,
      "COMPATIBILITY_REQUIRED",
      "This match mode still uses the compatibility socket adapter."
    );
  }
  if (!envelope.command || typeof envelope.command.type !== "string") {
    return rejectDuelCommand(roomState, envelope, "INVALID_COMMAND", "A semantic duel command is required.");
  }
  if (envelope.command.type === "playSupport" && (typeof envelope.commandId !== "string" || !envelope.commandId.trim() || !Number.isSafeInteger(envelope.baseRevision))) {
    return rejectDuelCommand(roomState, envelope, "INVALID_COMMAND", "Support play requires a stable command ID and expected revision.");
  }
  if (
    envelope.commandSchemaVersion != null
    && Number(envelope.commandSchemaVersion) !== DUEL_COMMAND_SCHEMA_VERSION
  ) {
    return rejectDuelCommand(roomState, envelope, "COMMAND_SCHEMA_MISMATCH", "Reload before submitting another match action.");
  }
  if (envelope.rulesVersion && envelope.rulesVersion !== roomState.game.rulesVersion) {
    return rejectDuelCommand(roomState, envelope, "RULES_VERSION_MISMATCH", "This match uses a different rules version. Reload to continue.");
  }

  const commandId = envelope.commandId || `${roomState.game.matchId}-server-${crypto.randomUUID()}`;
  const normalizedEnvelope = { ...envelope, commandId };
  const authority = internal.authority === "server" ? "server" : "player";
  const cacheKey = authority === "server" ? `server:${commandId}` : commandId;
  const fingerprint = duelCommandFingerprint(playerNum, normalizedEnvelope, authority);
  const cached = getCachedDuelCommand(roomState, cacheKey);
  if (cached) {
    if (cached.fingerprint && cached.fingerprint !== fingerprint) {
      return rejectDuelCommand(
        roomState,
        normalizedEnvelope,
        "COMMAND_ID_CONFLICT",
        "That command identifier was already used for a different action."
      );
    }
    return cached.result;
  }

  const applied = applySharedDuelCommand(roomState.game, {
    commandId,
    baseRevision: Number(envelope.baseRevision),
    actorPlayerId: playerNum,
    system: internal.system === true,
    command: envelope.command
  });
  if (!applied.accepted) {
    const rejected = {
      commandId: applied.commandId,
      accepted: false,
      revision: applied.revision,
      snapshotSequence: Number(roomState.game.snapshotSequence || 0),
      rejection: applied.rejection
    };
    cacheDuelCommand(roomState, cacheKey, fingerprint, rejected);
    scheduleRoomStatePersist();
    return rejected;
  }

  // A support receipt can outlive the transport cache after many other
  // commands. A retry must not append duplicate evidence or another undo.
  if (applied.duplicate) {
    const accepted = { commandId, accepted: true, revision: Number(roomState.game.revision || 0), snapshotSequence: Number(roomState.game.snapshotSequence || 0) };
    cacheDuelCommand(roomState, cacheKey, fingerprint, accepted);
    return accepted;
  }
  if (internal.saveUndo !== false) {
    saveUndoSnapshot(roomState, playerNum, applied.actionLogEntry?.label || envelope.command.type);
  }
  const historyBeforeGame = roomState.game;
  roomState.game = applied.state;
  mechanicChoices.stamp(roomState.game, Date.now(), roomLifecycleConfig.reconnectGraceMs);
  captureLeagueEvidence(roomState.game, {
    beforeGame: historyBeforeGame,
    commandId,
    actorPlayerNum: playerNum,
    command: envelope.command,
    events: applied.animationEvents,
    timestamp: new Date().toISOString()
  });
  let deferRankedResult = false;
  if (roomState.game.phase === "gameOver") {
    const concededBy = envelope.command.type === "concede" ? playerNum : null;
    const completionReason = concededBy == null ? "life" : "concession";
    deferRankedResult = Boolean(durableRooms && roomRecoveryInitialized && roomState.ranked
      && !roomState.bestOf3Series && !roomState.draftLeague && !roomState.draft
      && !roomState.para && !roomState.event && !roomState.game.campaign);
    if (deferRankedResult) {
      stageMatchFinalization(roomState, { completionReason, deferredRanked: true, concededBy });
    } else {
      await recordFinalGameStats(roomState, { completionReason });
    }
    if (!deferRankedResult && !continueBestOf3Series(roomState)) {
      io.to(roomState.roomCode).emit("gameEnded", {
        winner: roomState.game.winner,
        tie: roomState.game.winner == null,
        concededBy
      });
    }
  }

  const accepted = {
    commandId,
    accepted: true,
    revision: Number(roomState.game.revision || 0),
    snapshotSequence: Number(roomState.game.snapshotSequence || 0) + 1
  };
  cacheDuelCommand(roomState, cacheKey, fingerprint, accepted);
  emitState(roomState, { incrementRevision: false });
  accepted.snapshotSequence = Number(roomState.game.snapshotSequence || accepted.snapshotSequence);
  const stored = getCachedDuelCommand(roomState, cacheKey);
  if (stored) stored.result.snapshotSequence = accepted.snapshotSequence;
  if (deferRankedResult) {
    // Read while the terminal checkpoint is in flight. Its outbox starts
    // settlement only after the terminal state and command receipt are saved.
    const preparation = prepareRankedFinalization(roomState);
    durableRooms.output(() => scheduleRankedFinalization(roomState, preparation));
  }
  scheduleTrainingAi(roomState);
  return accepted;
}

const LEGACY_SEMANTIC_CHOICE_FIELDS = [
  "forumLedgerPaymentCardId",
  "useJewelBankBonus",
  "armWeaponCardIds",
  "useBeliAwakenedBonus",
  "useSandstormProcessor",
  "sunforgeAccelerationToSpend",
  "useVoltaricUltimatum",
  "primeSignalBonus",
  "accelerationBlockerCardIds",
  "useDeckhandDiverPeek",
  "lastGambleChoice",
  "useMeerusFreeAttack"
];

function copyLegacySemanticChoices(payload = {}) {
  return Object.fromEntries(
    LEGACY_SEMANTIC_CHOICE_FIELDS
      .filter((field) => payload[field] !== undefined)
      .map((field) => [field, clonePlain(payload[field])])
  );
}

function legacyHandCardIds(player, indexes = [], field = "payment") {
  return (Array.isArray(indexes) ? indexes : [])
    .map((index) => {
      const normalized = Number(index);
      return player?.hand?.[normalized]?.id || `invalid-${field}-index-${index}`;
    });
}

async function executeLegacySemanticDuelCommand(roomState, socket, playerNum, command, label) {
  const result = await executeSemanticDuelCommand(roomState, playerNum, {
    commandId: `${roomState.game.matchId}-legacy-${label}-${crypto.randomUUID()}`,
    baseRevision: Number(roomState.game.revision || 0),
    commandSchemaVersion: DUEL_COMMAND_SCHEMA_VERSION,
    eventSchemaVersion: DUEL_EVENT_SCHEMA_VERSION,
    rulesVersion: roomState.game.rulesVersion || DUEL_RULES_VERSION,
    command
  });
  if (!result.accepted) {
    socket.emit("errorMessage", result.rejection?.message || "That action is unavailable.");
  }
  return result;
}

function prepareCampaignRoom(roomState, resolvedContent, factionId, chapterId) {
  const faction = resolvedContent.factions[factionId];
  const chapter = getCampaignChapter(factionId, chapterId, resolvedContent);
  if (!faction || !chapter?.setup) throw new Error("Unknown encounter.");
  const difficulty = getCampaignDifficulty(factionId, chapterId, chapter.setup);
  const chapterIndex = Math.max(0, getCampaignChapterIndex(factionId, chapterId, resolvedContent));
  const playerCampaignCards = getCampaignDeckAdditions(factionId, chapterIndex, "player", chapter.setup, resolvedContent.manifest);
  const opponentTemplate = chapter.opponentDeckId && resolvedContent.manifest.deckTemplates.find(row => row.id === chapter.opponentDeckId);
  if (chapter.opponentDeckId && (!opponentTemplate?.destinations.encounter || opponentTemplate.composition.factionId !== factionId || chapter.setup.bossAdditions.length)) throw new Error("This encounter's authored opponent deck is incompatible. Correct the deck assignment and legacy additions before starting.");
  const bossCampaignCards = opponentTemplate ? resolveComposition(opponentTemplate.composition, resolvedContent.manifest, { channel: "encounters" }).cards : getCampaignDeckAdditions(factionId, chapterIndex, "boss", chapter.setup, resolvedContent.manifest);
  if (opponentTemplate) roomState.lobby.players[2].generalId = opponentTemplate.composition.generalId;
  const bossAbility = getCampaignBossAbility(factionId, chapterIndex, chapter);
  const bossPowerProfile = getCampaignBossPowerProfile(faction, chapter, bossAbility);
  roomState.lobby.gameMode = "factions";
  roomState.lobby.campaign = {
    aiProfile: require("./encounterAiProfiles").profile(chapter.aiProfile),
    aiContractVersion: require("./encounterAiProfiles").VERSION,
    ...(opponentTemplate ? { opponentTemplate: { id: opponentTemplate.id, revision: opponentTemplate.revision, name: opponentTemplate.name, composition: clonePlain(opponentTemplate.composition) } } : {}),
    setup: clonePlain(chapter.setup),
    ...(chapter.ruleModifierId ? { ruleModifierId: chapter.ruleModifierId } : {}),
    factionId,
    chapterId,
    title: chapter.title,
    image: chapter.image || null,
    story: chapter.story,
    beforeBattle: chapter.beforeBattle || chapter.story,
    afterBattle: chapter.afterBattle || "",
    opponentName: chapter.opponentName,
    playableName: chapter.playableName || faction.commander?.name || faction.name,
    dialogue: chapter.dialogue || [],
    startDialogue: chapter.dialogue || [],
    dialogueAudio: chapter.dialogueAudio || [],
    startDialogueAudio: chapter.dialogueAudio || [],
    dialogueTrack: chapter.dialogueTrack || null,
    startDialogueTrack: chapter.dialogueTrack || null,
    endDialogue: buildCampaignEndDialogue(chapter, faction),
    endDialogueAudio: chapter.endDialogueAudio || [],
    endDialogueTrack: chapter.endDialogueTrack || null,
    cinematic: clonePlain(chapter.cinematic || null),
    playerCampaignCardCount: playerCampaignCards.length,
    bossCampaignCardCount: bossCampaignCards.length,
    bossAbility,
    bossPowerProfile,
    ...difficulty,
    bossAttacksThisTurn: 0,
    bossActionsThisTurn: 0
  };

  roomState.lobby.players[1].campaignDeckAdditions = playerCampaignCards;
  roomState.lobby.players[2].campaignDeckAdditions = bossCampaignCards;
  return { difficulty, bossAbility, bossPowerProfile };
}

function createGameFromLobby(roomState, options = {}) {
  const resolvedContent = options.contentRelease || roomState.draft?.resolvedContent || contentPublication.active();
  if (!options.contentRelease && roomState.draft?.contentVersion && roomState.draft.contentVersion !== resolvedContent.releaseId) throw Object.assign(new Error("This limited session has no recoverable release binding. Its pool is retained; restore its original content before starting a match."), { code: "CONTENT_LIMITED_RELEASE_UNAVAILABLE", status: 422 });
  const modifierId = options.ruleModifierId || roomState.lobby.campaign?.ruleModifierId;
  const ruleModifier = modifierId && resolvedContent.manifest.ruleModifiers?.find(row => row.definition.id === modifierId);
  if (modifierId && (!ruleModifier || (!options.isolatedPlaytest && !roomState.lobby.campaign) || isFreeForAllRoom(roomState))) throw Object.assign(new Error("Select a published modifier for a campaign or isolated test."), { status: 422 });
  for (const player of Object.values(roomState.lobby.players)) {
    const faction = resolvedContent.factions[player.factionId];
    if (faction?.origin === "admin-faction-v1" && (isFreeForAllRoom(roomState) || !options.isolatedPlaytest && (!roomState.lobby.campaign || faction.status === "archived"))) throw Object.assign(new Error("Authored factions are available only in active campaigns or isolated engine tests."), { status: 422 });
  }
  // Recheck queued/cached decks against this game's release, before changing
  // the room. A publication may have changed legality while players waited.
  // The private harness also needs to test cards before they become legal.
  for (const player of Object.values(roomState.lobby.players)) if (!options.isolatedPlaytest && !player.savedDraftDeck?.cards?.length) {
    assertConstructedCards((player.savedConstructedDeck?.cards || []).map(card => resolvedContent.manifest.cards.find(row => row.id === (card.gameplayCardId || card.id))));
  }
  if (isFreeForAllRoom(roomState)) {
    createFreeForAllGameFromLobby(roomState, resolvedContent);
    return;
  }
  roomState.matchMetadata = options.matchMetadata
    ? clonePlain(options.matchMetadata)
    : createMatchMetadata({
        seriesId: roomState.seriesId || null,
        gameNumber: roomState.bestOf3Series?.gameNumber || 1
      });
  const gameMode = getLobbyGameMode(roomState);
  const factionFor = player => {
    const faction = clonePlain(resolvedContent.factions[player.factionId]);
    if (player.generalId && faction?.generals) faction.general = faction.generals.find(g => g.id === player.generalId);
    if (!faction || player.generalId && faction.general?.id !== player.generalId) throw Object.assign(new Error("Choose a valid faction and General from this match's release."), { status: 422 });
    return faction;
  };
  const faction1 = gameMode === "basic" ? basicGameProfile : factionFor(roomState.lobby.players[1]);
  const faction2 = gameMode === "basic" ? basicGameProfile : factionFor(roomState.lobby.players[2]);
  const matchId = roomState.matchMetadata?.matchId || `room-${roomState.roomCode}`;
  const seed = String(options.seed || `${matchId}:game:${roomState.bestOf3Series?.gameNumber || 1}`);
  const random = createSharedSeededRandom(seed);
  const startingPriority = random() < 0.5 ? 1 : 2;
  
  const suits = PLAYING_SUITS;
  const values = PLAYING_VALUES;
  const rankNames = { 11: "J", 12: "Q", 13: "K", 14: "A" };
  
  function createDraftCardForDeck(card, faction, playerNum, replacementIndex) {
    const definitionId = card.gameplayCardId || card.definitionId || card.id || card.draftCopyId || `replacement-${replacementIndex}`;
    return {
      id: `${matchId}-p${playerNum}-replacement-${replacementIndex}-${definitionId}`,
      definitionId,
      gameplayCardId: definitionId,
      variantId: card.variantId || `${definitionId}:standard`,
      collector: clonePlain(card.collector || null),
      value: Number(card.value),
      suit: normalizeReplacementSuit(card),
      name: card.name,
      rank: String(card.value),
      faction: card.factionId === NEUTRAL_FACTION_ID ? "Reath" : faction.name,
      factionId: card.factionId || faction.id,
      image: card.image || (card.factionId === NEUTRAL_FACTION_ID ? `/assets/gauntlet/constructed/neutral/${definitionId}.webp` : faction.cardImage),
      rarity: card.rarity || "common",
      type: card.type || "draft",
      text: card.text || "",
      rulesText: card.rulesText || card.text || "",
      draftCard: true
    };
  }

  function createDeck(playerNum, faction, replacementCards = []) {
    const deck = [];
    for (let suitIndex = 0; suitIndex < suits.length; suitIndex += 1) {
      const suit = suits[suitIndex];
      for (const value of values) {
        deck.push({
          id: `${matchId}-p${playerNum}-${suitIndex}-${rankNames[value] || value}`,
          value: value,
          suit: suit,
          name: `${rankNames[value] || value} of ${suit}`,
          rank: rankNames[value] || String(value),
          faction: faction.name,
          factionId: faction.id,
          image: faction.cardImage
        });
      }
    }
    let replacementIndex = 0;
    applyDeckReplacements(
      deck,
      replacementCards,
      faction,
      (card, replacementFaction) => createDraftCardForDeck(
        card,
        replacementFaction,
        playerNum,
        replacementIndex++
      )
    );
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function getLobbyDeckReplacements(playerNum) {
    const lobbyPlayer = roomState.lobby.players[playerNum];
    const replacements = [];
    if (lobbyPlayer.savedDraftDeck?.cards?.length) replacements.push(...lobbyPlayer.savedDraftDeck.cards);
    else if (lobbyPlayer.savedConstructedDeck?.cards?.length) replacements.push(...lobbyPlayer.savedConstructedDeck.cards);
    if (lobbyPlayer.campaignDeckAdditions?.length) replacements.push(...lobbyPlayer.campaignDeckAdditions);
    return replacements;
  }
  
  const game = {
    schemaVersion: DUEL_SCHEMA_VERSION,
    snapshotSchemaVersion: DUEL_SCHEMA_VERSION,
    commandSchemaVersion: DUEL_COMMAND_SCHEMA_VERSION,
    eventSchemaVersion: DUEL_EVENT_SCHEMA_VERSION,
    rulesVersion: DUEL_RULES_VERSION,
    cardContentVersion: DUEL_CARD_CONTENT_VERSION,
    matchId,
    seed,
    revision: 0,
    snapshotSequence: 0,
    lastCommandId: null,
    lastEvents: [],
    eventSequence: 0,
    actionHistory: [],
    roomCode: roomState.roomCode,
    gameMode,
    phase: "priority",
    turn: 1,
    priority: startingPriority,
    startingPriorityThisTurn: startingPriority,
    lastActivePlayer: startingPriority,
    mostRecentAttackDefender: null,
    priorityPassed: { 1: false, 2: false },
    players: {
      1: {
        id: 1,
        accountId: roomState.lobby.players[1].accountId || null,
        accountName: roomState.lobby.players[1].accountName || null,
        profile: profileForDeck(roomState.lobby.players[1]),
        faction: faction1,
        life: BASIC_STARTING_LIFE,
        hand: [],
        deck: createDeck(1, faction1, getLobbyDeckReplacements(1)),
        discard: [],
        lanes: [null, null, null],
        connected: true,
        turnData: createTurnData(),
        accelerationCounters: 0
      },
      2: {
        id: 2,
        accountId: roomState.lobby.players[2].accountId || null,
        accountName: roomState.lobby.players[2].accountName || null,
        opponentKind: roomState.lobby.players[2].opponentKind || (roomState.lobby.campaign ? "campaign-boss" : null),
        profile: profileForDeck(roomState.lobby.players[2]),
        faction: faction2,
        life: BASIC_STARTING_LIFE,
        hand: [],
        deck: createDeck(2, faction2, getLobbyDeckReplacements(2)),
        discard: [],
        lanes: [null, null, null],
        connected: true,
        turnData: createTurnData(),
        accelerationCounters: 0
      }
    },
    lanes: [
      { facedown: { 1: null, 2: null }, attack: null, block: [] },
      { facedown: { 1: null, 2: null }, attack: null, block: [] },
      { facedown: { 1: null, 2: null }, attack: null, block: [] }
    ],
    handAttacks: [],
    paymentLog: [],
    lastDamageSummary: "",
    endPlacementLaneIndex: 0,
    endPlacementFirstPlayer: null,
    endPlacementStep: 0,
    endPlaced: { 1: [false, false, false], 2: [false, false, false] },
    winner: null,
    drawOfferBy: null,
    message: `Turn 1 - Player ${startingPriority} starts with priority`,
    eventLog: []
  };
  
  pinGameContent(game, resolvedContent);
  if (roomState.lobby.campaign) {
    game.campaign = clonePlain(roomState.lobby.campaign);
    const profile = game.campaign.bossPowerProfile;
    Object.assign(game.players[2].faction, { commander: profile.commander, city: profile.city, general: profile.general });
    game.players[2].life = game.campaign.bossLife;
    game.players[2].opponentKind = "campaign-boss";
  }
  if (ruleModifier) require("../shared/duel-rules/ruleModifierContract").apply(game, ruleModifier, roomState.lobby.campaign ? "campaign" : "test");
  for (const player of [1, 2]) for (let i = 0; i < game.config.handSize; i++) if (game.players[player].deck.length) game.players[player].hand.push(game.players[player].deck.pop());
  if (game.players[2]?.opponentKind === "training-ai") game.players[2].accountName = resolvedContent.manifest.trainingOpponent.name;
  roomState.game = game;
  captureLeagueEvidence(game, {
    command: { type: "matchStarted" },
    events: [
      { id: `${matchId}:match-started`, type: "match.started" },
      ...(ruleModifier ? [{ id: `${matchId}:modifier`, type: "ruleModifier.applied", ruleModifier: clonePlain(game.ruleModifier), message: require("../shared/duel-rules/ruleModifierContract").explain(ruleModifier.definition) }] : []),
      { id: `${matchId}:initial-draw:p1`, type: "cards.drawn", player: 1, count: game.config.handSize },
      { id: `${matchId}:initial-draw:p2`, type: "cards.drawn", player: 2, count: game.config.handSize },
      { id: `${matchId}:initial-priority`, type: "priority.granted", player: startingPriority }
    ],
    timestamp: roomState.matchMetadata?.startedAt || new Date().toISOString()
  });
  roomState.damageConfirmed = { 1: false, 2: false };
}

function createFreeForAllGameFromLobby(roomState, resolvedContent = contentPublication.active()) {
  if (Object.values(roomState.lobby.players).some(p => resolvedContent.factions[p.factionId]?.origin === "admin-faction-v1")) throw Object.assign(new Error("Authored factions do not support Free-For-All."), { status: 422 });
  // V1 authored mechanics use the two-seat priority/target contract. Reject
  // unsupported decks before creating any multiplayer state or evidence.
  for (const player of Object.values(roomState.lobby.players)) {
    for (const card of player.savedConstructedDeck?.cards || []) {
      const definition = resolvedContent.manifest.cards.find(row => row.id === (card.gameplayCardId || card.definitionId || card.id));
      const problem = definition && freeForAllMechanics.reason(definition);
      if (problem) throw Object.assign(new Error(`${definition.name}: ${problem}`), { status: 422 });
    }
  }
  roomState.matchMetadata = createMatchMetadata();
  const seatedPlayers = getConnectedLobbyPlayerNumbers(roomState).filter((playerNum) => roomState.lobby.players[playerNum].factionId);
  const startingPriority = seatedPlayers[Math.floor(Math.random() * seatedPlayers.length)];
  const suits = DRAFT_CARD_SUITS;
  const values = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  const rankNames = { 11: "J", 12: "Q", 13: "K", 14: "A" };

  function createAddedCardForDeck(card, faction) {
    return {
      id: `constructed-${card.id || card.draftCopyId}-${Math.random().toString(36).slice(2)}-${Date.now()}`,
      definitionId: card.gameplayCardId || card.definitionId || card.id || null,
      gameplayCardId: card.gameplayCardId || card.definitionId || card.id || null,
      variantId: card.variantId || `${card.gameplayCardId || card.definitionId || card.id}:standard`,
      collector: clonePlain(card.collector || null),
      value: Number(card.value),
      suit: normalizeReplacementSuit(card),
      name: card.name,
      rank: String(card.value),
      faction: faction.name,
      factionId: faction.id,
      image: card.image || faction.cardImage,
      rarity: card.rarity || "common",
      type: card.type || "constructed",
      text: card.text || "",
      rulesText: card.rulesText || card.text || "",
      draftCard: true
    };
  }

  function createDeck(faction, replacementCards = []) {
    const deck = [];
    for (const suit of suits) {
      for (const value of values) {
        deck.push({
          id: `card-${Math.random().toString(36).slice(2)}-${Date.now()}`,
          value,
          suit,
          name: `${rankNames[value] || value} of ${suit}`,
          rank: rankNames[value] || String(value),
          faction: faction.name,
          factionId: faction.id,
          image: faction.cardImage
        });
      }
    }
    applyDeckReplacements(deck, replacementCards, faction, createAddedCardForDeck);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  const players = {};
  const facedownTemplate = {};
  const endPlaced = {};
  const priorityPassed = {};
  const damageConfirmed = {};

  seatedPlayers.forEach((playerNum) => {
    const faction = getFactionById(roomState.lobby.players[playerNum].factionId);
    const addedCards = roomState.lobby.players[playerNum].savedConstructedDeck?.cards || [];
    players[playerNum] = {
      accountId: roomState.lobby.players[playerNum].accountId || null,
      accountName: roomState.lobby.players[playerNum].accountName || null,
      profile: profileForDeck(roomState.lobby.players[playerNum]),
      faction,
      life: BASIC_STARTING_LIFE,
      hand: [],
      deck: createDeck(faction, addedCards),
      discard: [],
      lanes: [null, null, null],
      connected: true,
      turnData: createTurnData(),
      accelerationCounters: 0,
      eliminated: false
    };
    facedownTemplate[playerNum] = null;
    endPlaced[playerNum] = [false, false, false];
    priorityPassed[playerNum] = false;
    damageConfirmed[playerNum] = false;
  });

  const game = {
    roomCode: roomState.roomCode,
    gameMode: "freeForAll",
    matchId: roomState.matchMetadata.matchId,
    playerOrder: seatedPlayers,
    phase: "priority",
    turn: 1,
    priority: startingPriority,
    startingPriorityThisTurn: startingPriority,
    lastActivePlayer: startingPriority,
    mostRecentAttackDefender: null,
    priorityPassed,
    players,
    lanes: [
      { facedown: { ...facedownTemplate }, attack: null, block: [] },
      { facedown: { ...facedownTemplate }, attack: null, block: [] },
      { facedown: { ...facedownTemplate }, attack: null, block: [] }
    ],
    handAttacks: [],
    paymentLog: [],
    lastDamageSummary: "",
    endPlacementLaneIndex: 0,
    endPlacementFirstPlayer: null,
    endPlacementStep: 0,
    endPlaced,
    winner: null,
    drawOfferBy: null,
    message: `Free-for-all started. Player ${startingPriority} starts with priority.`,
    eventLog: []
  };

  seatedPlayers.forEach((playerNum) => {
    for (let i = 0; i < resolvedContent.manifest.gameConfig.handSize; i++) {
      if (players[playerNum].deck.length > 0) players[playerNum].hand.push(players[playerNum].deck.pop());
    }
  });

  pinGameContent(game, resolvedContent);
  roomState.game = game;
  roomState.damageConfirmed = damageConfirmed;
}

// ============ SOCKET HANDLERS ============
io.on("connection", (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);
  durableRooms?.wrapSocket(socket);
  const onClientEvent = createSocketBoundary(socket, { getRoomForSocket, run: runRoomOperation,
    output: send => durableRooms ? durableRooms.output(send) : send() });

  onClientEvent("leaveParaQueue", () => { removeFromParaQueue(socket.id); socket.emit("paraStatus", { message: "Left queue. Your run is retained." }); });
  onClientEvent("joinParaQueue", async ({ authToken, attemptId, factionId, cards = [] } = {}, ack) => {
    const reply = (value) => { socket.emit("paraStatus", value); if (typeof ack === "function") ack(value); };
    try {
      if (!paraRuntime.enabled) throw new Error(paraRuntime.status().reason);
      const account = await getAccountRecordFromToken(authToken);
      if (!account || socket.data.roomCode) throw new Error("Sign in and leave your current room first.");
      const { event } = paraRuntime.canPlay(attemptId, account.id);
      const resolved = paraRuntime.content(event.id);
      const classic = event.definition.format === "classic";
      if (!classic && !resolved.manifest.factions.some((faction) => faction.id === factionId)) throw new Error("Choose a legal faction.");
      if (!Array.isArray(cards) || cards.length > MAX_CONSTRUCTED_REPLACEMENTS || (classic && cards.length)) throw new Error("Invalid official deck.");
      const officialCards = cards.map((selection) => {
        const card = resolved.manifest.cards.find((c) => c.id === selection.id && c.factionId === factionId);
        if (!card || !DRAFT_CARD_SUITS.includes(selection.suit)) throw new Error("Choose cards and suits from the equal official pool.");
        return { ...card, gameplayCardId: card.id, variantId: `${card.id}:standard`, suit: selection.suit, replacementSuit: selection.suit };
      });
      validateReplacementCardSet(officialCards, { factionId });
      removeFromMatchmaking(socket.id); removeFromDraftLeague(socket.id);
      paraQueue.delete(account.id);
      const entry = { accountId: account.id, accountName: account.name, socketId: socket.id, attemptId, eventId: event.id, factionId, cards: officialCards };
      let opponent;
      for (const candidate of paraQueue.values()) {
        if (!io.sockets.sockets.has(candidate.socketId)) { paraQueue.delete(candidate.accountId); continue; }
        try { paraRuntime.canPlay(candidate.attemptId, candidate.accountId); } catch { paraQueue.delete(candidate.accountId); continue; }
        if (candidate.eventId === event.id) { opponent = candidate; break; }
      }
      if (!opponent) { paraQueue.set(account.id, entry); reply({ inQueue: true, message: "Waiting for an official human opponent. Entry is free." }); return; }
      paraQueue.delete(opponent.accountId);
      const room = createRoom();
      try {
        room.lobby.gameMode = classic ? "basic" : "factions";
        const entries = Math.random() < 0.5 ? [entry, opponent] : [opponent, entry];
        entries.forEach((item, i) => Object.assign(room.lobby.players[i + 1], { accountId: item.accountId, accountName: item.accountName, reconnectToken: makeReconnectToken(), isGuest: false, factionId: classic ? null : item.factionId, savedConstructedDeck: classic ? null : { name: "Official Para deck", factionId: item.factionId, cards: item.cards, replacementCount: item.cards.length } }));
        room.para = { eventId: event.id, seasonId: event.seasonId, releaseId: event.release.id, attemptIds: entries.map((item) => item.attemptId) };
        createGameFromLobby(room, { contentRelease: resolved });
        room.game.para = clonePlain(room.para);
        paraRuntime.reserve(room.game.matchId, entries[0].attemptId, entries[1].attemptId);
        entries.forEach((item, i) => { const playerSocket = io.sockets.sockets.get(item.socketId); attachPlayerSocket(room, playerSocket, i + 1); playerSocket.emit("paraStatus", { inQueue: false, message: "Official match started." }); });
        await persistRoomsNow(); emitState(room); reply({ inQueue: false, message: "Official match started." });
      } catch (error) { deleteRoom(room.roomCode); throw error; }
    } catch (error) { reply({ inQueue: false, error: error.message }); }
  });

  // Deterministic browser qualification setup. This hook is unavailable in
  // normal server runs and only moves an already-started campaign to the
  // final authoritative life check; the browser still submits passPriority.
  if (process.env.E2E_TEST === "true") {
    onClientEvent("e2ePrepareCampaignCompletion", (ack) => {
      const roomState = getRoomForSocket(socket);
      if (!roomState?.game?.campaign) {
        if (typeof ack === "function") ack({ ok: false, error: "Campaign test state unavailable." });
        return;
      }
      if (roomState.aiMoveTimer) {
        clearTimeout(roomState.aiMoveTimer);
        roomState.aiMoveTimer = null;
      }
      roomState.game.players[2].life = 0;
      roomState.game.priority = 1;
      roomState.game.priorityPassed = { 1: false, 2: true };
      roomState.game.handAttacks = [];
      roomState.game.lanes.forEach((lane) => {
        lane.attack = null;
        lane.block = [];
      });
      roomState.damageConfirmed = { 1: false, 2: false };
      roomState.game.message = "Qualification state prepared. Player 1 must pass priority to finish.";
      emitState(roomState);
      if (typeof ack === "function") ack({ ok: true });
    });
  }

  onClientEvent("joinMatchmaking", async ({ authToken, bestOf = 1, gameMode = "factions", factionId, generalId } = {}) => {
    console.log("[Socket] joinMatchmaking");
    const requestedBestOf = Number(bestOf) === 3 ? 3 : 1;
    const season = buildSeasonMatchIdentity(getActiveSeason(), requestedBestOf);
    if (!season) { socket.emit("matchmakingStatus", { inQueue: false, message: "This ranked format has no open season." }); return; }
    const account = await getAccountRecordFromToken(authToken || socket.data.authToken);
    if (!account) {
      socket.emit("matchmakingStatus", { inQueue: false, message: "Sign in to use matchmaking." });
      return;
    }
    if (socket.data.roomCode) {
      socket.emit("matchmakingStatus", { inQueue: false, message: "Leave your current room before entering matchmaking." });
      return;
    }
    if ([...rooms.values()].some(room => room.pendingFinalization?.deferredRanked
      && Object.values(room.lobby.players).some(player => player.accountId === account.id))) {
      socket.emit("matchmakingStatus", { inQueue: false, message: "Your previous ranked result is still saving. Try again in a moment." });
      return;
    }

    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const selectedMode = gameMode === "basic" ? "basic" : "factions";
    const selectedFaction = selectedMode === "factions" && factionId ? getFactionById(factionId, generalId) : null;
    if (selectedMode === "factions" && factionId && (!selectedFaction || selectedFaction.campaignOnly)) {
      socket.emit("matchmakingStatus", { inQueue: false, message: "Choose a valid ranked faction and General." });
      return;
    }
    const savedDeck = selectedFaction ? getSavedConstructedDeck(account.stats || {}, { factionId: selectedFaction.id, generalId: selectedFaction.general?.id || null }, { competitive: true }) : null;
    const profile = getAccountMatchProfile(account);
    const entry = {
      socketId: socket.id,
      accountId: account.id,
      accountName: account.name,
      profile: publicAccountProfile(account),
      bestOf: requestedBestOf,
      season,
      gameMode: selectedMode,
      factionId: selectedFaction?.id || null,
      generalId: selectedFaction?.general?.id || null,
      savedConstructedDeck: savedDeck?.factionId === selectedFaction?.id
        && (savedDeck?.generalId || null) === (selectedFaction?.general?.id || null) ? savedDeck : null,
      winRatio: profile.winRatio,
      gamesPlayed: profile.gamesPlayed,
      joinedAt: Date.now()
    };

    const match = findMatchForEntry(entry);
    if (match) {
      removeFromMatchmaking(match.socketId);
      createMatchedRoom(entry, match);
      return;
    }

    matchmakingQueue.push(entry);
    socket.data.authToken = authToken || socket.data.authToken;
    const queueSize = matchmakingQueue.filter((candidate) => (
      (candidate.bestOf || 1) === requestedBestOf && (candidate.gameMode || "factions") === selectedMode
    )).length;
    socket.emit("matchmakingStatus", {
      inQueue: true,
      message: `Searching ${season.displayName} ${selectedMode === "basic" ? "Classic" : "Faction"} Ranked${requestedBestOf === 3 ? " best-of-3" : ""} for a similar record... ${queueSize} player${queueSize === 1 ? "" : "s"} in this queue.`,
      queueSize,
      bestOf: requestedBestOf,
      season: buildSeasonMatchIdentity(getActiveSeason(), requestedBestOf)
    });
  });

  onClientEvent("leaveMatchmaking", () => {
    removeFromMatchmaking(socket.id);
    socket.emit("matchmakingStatus", { inQueue: false, message: "Left matchmaking queue." });
  });

  onClientEvent("joinEventMatchmaking", async ({ authToken, eventId, factionId, generalId } = {}) => {
    const account = await getAccountRecordFromToken(authToken || socket.data.authToken);
    let event = eventById(String(eventId || ""));
    if (!account || !event) {
      socket.emit("eventMatchmakingStatus", { inQueue: false, message: account ? "Choose a valid event." : "Sign in to play events." });
      return;
    }
    if (socket.data.roomCode) {
      socket.emit("eventMatchmakingStatus", { inQueue: false, message: "Leave your current room before entering an event queue." });
      return;
    }
    const run = normalizeEventProgress(account.stats || {}).runs[event.id];
    if (!run || run.status !== "active") {
      socket.emit("eventMatchmakingStatus", { inQueue: false, message: "Enter this event before searching for a match." });
      return;
    }
    if (!eventAvailability(event).canPlay) {
      socket.emit("eventMatchmakingStatus", { inQueue: false, eventId: event.id, message: "This scheduled event is not currently live." });
      return;
    }
    event = run.definition || event;
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const selectedFaction = event.format === "factions" && factionId ? getFactionById(factionId, generalId) : null;
    if (event.format === "factions" && (!selectedFaction || selectedFaction.campaignOnly)) {
      socket.emit("eventMatchmakingStatus", { inQueue: false, message: "Choose a valid faction and General for this event." });
      return;
    }
    const savedDeck = selectedFaction ? getSavedConstructedDeck(account.stats || {}, { factionId: selectedFaction.id, generalId: selectedFaction.general?.id || null }, { competitive: true }) : null;
    const profile = getAccountMatchProfile(account);
    const entry = {
      socketId: socket.id,
      accountId: account.id,
      accountName: account.name,
      profile: publicAccountProfile(account),
      eventId: event.id,
      runId: run.id,
      bestOf: 1,
      gameMode: event.format,
      factionId: selectedFaction?.id || null,
      generalId: selectedFaction?.general?.id || null,
      savedConstructedDeck: savedDeck?.factionId === selectedFaction?.id
        && (savedDeck?.generalId || null) === (selectedFaction?.general?.id || null) ? savedDeck : null,
      winRatio: profile.winRatio,
      gamesPlayed: profile.gamesPlayed,
      joinedAt: Date.now()
    };
    const match = findEventMatchForEntry(entry);
    if (match) {
      removeFromEventMatchmaking(match.socketId);
      createMatchedRoom(entry, match, { ranked: false, event });
      return;
    }
    const queue = eventMatchmakingQueues.get(event.id) || [];
    queue.push(entry);
    eventMatchmakingQueues.set(event.id, queue);
    socket.data.authToken = authToken || socket.data.authToken;
    socket.emit("eventMatchmakingStatus", {
      inQueue: true,
      eventId: event.id,
      queueSize: queue.length,
      message: `Searching ${event.name}... ${queue.length} player${queue.length === 1 ? "" : "s"} in this queue.`
    });
  });

  onClientEvent("leaveEventMatchmaking", () => {
    removeFromEventMatchmaking(socket.id);
    socket.emit("eventMatchmakingStatus", { inQueue: false, message: "Left event queue." });
  });

  onClientEvent("joinDraftLeague", async ({ authToken, draftType = "player", bestOf = 1 } = {}) => {
    console.log("[Socket] joinDraftLeague");
    const requestedDraftType = normalizeDraftType(draftType);
    const requestedBestOf = Number(bestOf) === 3 ? 3 : 1;
    const account = await getAccountRecordFromToken(authToken || socket.data.authToken);
    if (!account) {
      socket.emit("draftLeagueStatus", { inQueue: false, message: "Sign in to use draft league matchmaking." });
      return;
    }
    if (socket.data.roomCode) {
      socket.emit("draftLeagueStatus", { inQueue: false, message: "Leave your current room before entering the draft league queue." });
      return;
    }
    const savedDraftDeck = getSavedDraftDeck(account.stats || {}, requestedDraftType);
    if (!savedDraftDeck) {
      socket.emit("draftLeagueStatus", { inQueue: false, message: "Save a one-faction draft deck before entering the draft league queue." });
      return;
    }
    if ((savedDraftDeck.draftType || "player") !== requestedDraftType) {
      socket.emit("draftLeagueStatus", {
        inQueue: false,
        message: `Your saved deck is from ${savedDraftDeck.draftType === "sealed" ? "sealed" : `a ${savedDraftDeck.draftType === "bot" ? "bot" : "player"} draft`}. Save a ${requestedDraftType === "sealed" ? "sealed" : `${requestedDraftType} draft`} deck before entering this queue.`
      });
      return;
    }

    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const profile = getDraftLeagueProfile(account);
    const entry = {
      socketId: socket.id,
      accountId: account.id,
      accountName: account.name,
      profile: publicAccountProfile(account),
      savedDraftDeck,
      draftType: requestedDraftType,
      bestOf: requestedBestOf,
      winRatio: profile.winRatio,
      gamesPlayed: profile.gamesPlayed,
      joinedAt: Date.now()
    };

    const match = findDraftLeagueMatchForEntry(entry);
    if (match) {
      removeFromDraftLeague(match.socketId);
      createDraftLeagueRoom(entry, match);
      return;
    }

    const queue = draftLeagueQueues[requestedDraftType] || draftLeagueQueues.player;
    queue.push(entry);
    socket.data.authToken = authToken || socket.data.authToken;
    socket.emit("draftLeagueStatus", {
      inQueue: true,
      message: `Searching for a ${requestedBestOf === 3 ? "best-of-3 " : ""}${requestedDraftType === "sealed" ? "sealed" : `${requestedDraftType} draft`} league opponent... ${queue.length} player${queue.length === 1 ? "" : "s"} in this queue.`,
      queueSize: queue.length,
      draftType: requestedDraftType,
      bestOf: requestedBestOf
    });
  });

  onClientEvent("leaveDraftLeague", () => {
    removeFromDraftLeague(socket.id);
    socket.emit("draftLeagueStatus", { inQueue: false, message: "Left draft league queue." });
  });
  
  onClientEvent("createRoom", async ({ authToken, guestName } = {}) => {
    console.log("[Socket] createRoom");
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const identity = await requirePlayerIdentity(socket, authToken, guestName);
    if (!identity) return;
    const roomState = createRoom();
    roomState.lobby.players[1].socket = socket.id;
    roomState.lobby.players[1].connected = true;
    roomState.lobby.players[1].reconnectToken = makeReconnectToken();
    roomState.lobby.players[1].accountId = identity.id;
    roomState.lobby.players[1].accountName = identity.name;
    roomState.lobby.players[1].profile = clonePlain(identity.profile || null);
    roomState.lobby.players[1].isGuest = identity.type === "guest";
    await touchAccountStats(identity.id, "gamesCreated");
    attachPlayerSocket(roomState, socket, 1);
    emitLobbyState(roomState);
  });

  onClientEvent("createFriendChallenge", async ({ authToken, friendId } = {}, ack) => {
    console.log("[Socket] createFriendChallenge");
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    if (getRoomForSocket(socket)) {
      if (typeof ack === "function") ack({ ok: false, error: "Leave your current room before challenging a friend." });
      return;
    }
    const identity = await requirePlayerIdentity(socket, authToken, "");
    if (!identity || identity.type !== "account") {
      if (typeof ack === "function") ack({ ok: false, error: "Sign in to challenge a friend." });
      return;
    }
    const friend = await getFriendAccountForChallenge(identity.id, String(friendId || ""));
    if (!friend) {
      if (typeof ack === "function") ack({ ok: false, error: "Friend not found." });
      return;
    }

    const roomState = createRoom();
    const lobbyPlayer = roomState.lobby.players[1];
    lobbyPlayer.socket = socket.id;
    lobbyPlayer.connected = true;
    lobbyPlayer.reconnectToken = makeReconnectToken();
    lobbyPlayer.accountId = identity.id;
    lobbyPlayer.accountName = identity.name;
    lobbyPlayer.profile = clonePlain(identity.profile || null);
    lobbyPlayer.isGuest = false;
    const createdAt = new Date();
    const challenge = {
      id: crypto.randomUUID(),
      fromId: identity.id,
      fromName: identity.name,
      toId: friend.id,
      toName: friend.name,
      roomCode: roomState.roomCode,
      mode: "factions",
      bestOf: 1,
      status: "pending",
      createdAt: createdAt.toISOString(),
      expiresAt: new Date(createdAt.getTime() + FRIEND_CHALLENGE_TTL_MS).toISOString(),
      respondedAt: null
    };
    roomState.friendChallengeId = challenge.id;
    roomState.invitedAccountId = friend.id;
    roomState.friendChallengeExpiresAt = challenge.expiresAt;
    try {
      await touchAccountStats(identity.id, "gamesCreated");
      await persistFriendChallenge(challenge);
      attachPlayerSocket(roomState, socket, 1);
      emitLobbyState(roomState);
      if (typeof ack === "function") ack({ ok: true, roomCode: roomState.roomCode, challenge: publicFriendChallenge(challenge) });
    } catch (error) {
      rooms.delete(roomState.roomCode);
      if (typeof ack === "function") ack({ ok: false, error: error.message || "Could not create friend challenge." });
    }
  });

  onClientEvent("createFreeForAllRoom", async ({ authToken, guestName } = {}, ack) => {
    console.log("[Socket] createFreeForAllRoom");
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const identity = await requirePlayerIdentity(socket, authToken, guestName);
    if (!identity) {
      if (typeof ack === "function") ack({ ok: false, error: "Sign in or enter a guest name first." });
      return;
    }
    const roomState = createFreeForAllRoom();
    const lobbyPlayer = roomState.lobby.players[1];
    lobbyPlayer.socket = socket.id;
    lobbyPlayer.connected = true;
    lobbyPlayer.reconnectToken = makeReconnectToken();
    lobbyPlayer.accountId = identity.id;
    lobbyPlayer.accountName = identity.name;
    lobbyPlayer.profile = clonePlain(identity.profile || null);
    lobbyPlayer.isGuest = identity.type === "guest";
    await touchAccountStats(identity.id, "gamesCreated");
    attachPlayerSocket(roomState, socket, 1);
    emitLobbyState(roomState);
    if (typeof ack === "function") ack({ ok: true, roomCode: roomState.roomCode, gameMode: "freeForAll" });
  });

  onClientEvent("createDraftRoom", async ({ authToken, guestName, setId } = {}, ack) => {
    console.log("[Socket] createDraftRoom");
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const identity = await requirePlayerIdentity(socket, authToken, guestName);
    if (!identity) {
      if (typeof ack === "function") ack({ ok: false, error: "Sign in or enter a guest name first." });
      return;
    }
    const draftSet = getDraftSet(setId);
    if (!draftSet?.draftAvailable) {
      if (typeof ack === "function") ack({ ok: false, error: draftSet?.unavailableReason || "That set is not available for draft yet." });
      return;
    }
    const roomState = createDraftRoom({ setId: draftSet.id });
    const lobbyPlayer = roomState.lobby.players[1];
    lobbyPlayer.socket = socket.id;
    lobbyPlayer.connected = true;
    lobbyPlayer.reconnectToken = makeReconnectToken();
    lobbyPlayer.accountId = identity.id;
    lobbyPlayer.accountName = identity.name;
    lobbyPlayer.profile = clonePlain(identity.profile || null);
    lobbyPlayer.isGuest = identity.type === "guest";
    await touchAccountStats(identity.id, "gamesCreated");
    attachPlayerSocket(roomState, socket, 1);
    emitLobbyState(roomState);
    emitDraftState(roomState);
    if (typeof ack === "function") ack({ ok: true, roomCode: roomState.roomCode, gameMode: "draft" });
  });

  onClientEvent("createBotDraftRoom", async ({ authToken, guestName, setId } = {}, ack) => {
    console.log("[Socket] createBotDraftRoom");
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const identity = await requirePlayerIdentity(socket, authToken, guestName);
    if (!identity) {
      if (typeof ack === "function") ack({ ok: false, error: "Sign in or enter a guest name first." });
      return;
    }
    const draftSet = getDraftSet(setId);
    if (!draftSet?.draftAvailable) {
      if (typeof ack === "function") ack({ ok: false, error: draftSet?.unavailableReason || "That set is not available for draft yet." });
      return;
    }
    const roomState = createDraftRoom({ botDraft: true, setId: draftSet.id });
    const lobbyPlayer = roomState.lobby.players[1];
    lobbyPlayer.socket = socket.id;
    lobbyPlayer.connected = true;
    lobbyPlayer.reconnectToken = makeReconnectToken();
    lobbyPlayer.accountId = identity.id;
    lobbyPlayer.accountName = identity.name;
    lobbyPlayer.profile = clonePlain(identity.profile || null);
    lobbyPlayer.isGuest = identity.type === "guest";
    await touchAccountStats(identity.id, "gamesCreated");
    attachPlayerSocket(roomState, socket, 1);
    startDraft(roomState);
    runBotDraftPicks(roomState);
    emitLobbyState(roomState);
    emitDraftState(roomState);
    if (typeof ack === "function") ack({ ok: true, roomCode: roomState.roomCode, gameMode: "draft", botDraft: true });
  });

  onClientEvent("createSealedRoom", async ({ authToken, guestName, setId } = {}, ack) => {
    console.log("[Socket] createSealedRoom");
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const identity = await requirePlayerIdentity(socket, authToken, guestName);
    if (!identity) {
      if (typeof ack === "function") ack({ ok: false, error: "Sign in or enter a guest name first." });
      return;
    }
    const draftSet = getDraftSet(setId);
    if (!draftSet?.sealedAvailable) {
      if (typeof ack === "function") ack({ ok: false, error: draftSet?.unavailableReason || "That set is not available for sealed yet." });
      return;
    }
    const roomState = createDraftRoom({ sealed: true, setId: draftSet.id });
    const lobbyPlayer = roomState.lobby.players[1];
    lobbyPlayer.socket = socket.id;
    lobbyPlayer.connected = true;
    lobbyPlayer.reconnectToken = makeReconnectToken();
    lobbyPlayer.accountId = identity.id;
    lobbyPlayer.accountName = identity.name;
    lobbyPlayer.profile = clonePlain(identity.profile || null);
    lobbyPlayer.isGuest = identity.type === "guest";
    await touchAccountStats(identity.id, "gamesCreated");
    attachPlayerSocket(roomState, socket, 1);
    openSealedPool(roomState, 1);
    emitLobbyState(roomState);
    emitDraftState(roomState);
    if (typeof ack === "function") ack({ ok: true, roomCode: roomState.roomCode, gameMode: "draft", sealed: true });
  });

  onClientEvent("createAiTutorialRoom", async ({ authToken, guestName, mode } = {}) => {
    console.log("[Socket] createAiTutorialRoom");
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const identity = await requirePlayerIdentity(socket, authToken, guestName);
    if (!identity) return;

    const aiMode = mode === "factions" ? "factions" : "basic";
    const aiFaction = listFactions()[Math.floor(Math.random() * listFactions().length)];
    const roomState = createRoom();
    roomState.lobby.gameMode = aiMode;
    roomState.lobby.players[1].socket = socket.id;
    roomState.lobby.players[1].connected = true;
    roomState.lobby.players[1].reconnectToken = makeReconnectToken();
    roomState.lobby.players[1].accountId = identity.id;
    roomState.lobby.players[1].accountName = identity.name;
    roomState.lobby.players[1].profile = clonePlain(identity.profile || null);
    roomState.lobby.players[1].isGuest = identity.type === "guest";
    roomState.lobby.players[2].connected = true;
    roomState.lobby.players[2].accountId = null;
    roomState.lobby.players[2].accountName = contentPublication.active().manifest.trainingOpponent.name;
    roomState.lobby.players[2].opponentKind = "training-ai";
    roomState.lobby.players[2].factionId = aiMode === "factions" ? aiFaction.id : null;
    roomState.lobby.players[2].isGuest = false;
    roomState.lobby.players[2].isAI = true;
    await touchAccountStats(identity.id, "gamesCreated");
    attachPlayerSocket(roomState, socket, 1);

    if (aiMode === "factions") {
      emitLobbyState(roomState);
      return;
    }

    createGameFromLobby(roomState);
    roomState.game.players[2].connected = true;
    roomState.game.players[2].opponentKind = "training-ai";
    roomState.game.message = `Tutorial game started. Player ${roomState.game.priority} has priority.`;
    emitState(roomState);
    scheduleTrainingAi(roomState);
  });

  onClientEvent("createCampaignRoom", async ({ authToken, guestName, factionId, chapterId } = {}) => {
    console.log(`[Socket] createCampaignRoom: faction=${factionId}, chapter=${chapterId}`);
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    const identity = await requirePlayerIdentity(socket, authToken, guestName);
    if (!identity) return;

    const resolvedContent = contentPublication.active();
    const faction = resolvedContent.factions[factionId];
    const chapter = getCampaignChapter(factionId, chapterId, resolvedContent);
    if (!faction || !chapter) {
      socket.emit("errorMessage", "Choose a valid campaign chapter.");
      return;
    }
    const accountStats = identity.type === "account"
      ? (useSupabaseStore()
          ? (await findSupabaseAccountById(identity.id))?.stats || {}
          : (loadAccountStore().accounts.find((entry) => entry.id === identity.id)?.stats || {}))
      : {};
    if (!isCampaignChapterUnlocked(accountStats, factionId, chapterId, resolvedContent)) {
      socket.emit("errorMessage", "Complete the previous chapter with this account to unlock that battle.");
      return;
    }

    const campaignConstructedDeck = getSavedConstructedDeck(accountStats, { factionId });
    const roomState = createRoom();
    const { difficulty, bossAbility } = prepareCampaignRoom(roomState, resolvedContent, factionId, chapterId);
    roomState.lobby.players[1].socket = socket.id;
    roomState.lobby.players[1].connected = true;
    roomState.lobby.players[1].reconnectToken = makeReconnectToken();
    roomState.lobby.players[1].accountId = identity.id;
    roomState.lobby.players[1].accountName = identity.name;
    roomState.lobby.players[1].profile = clonePlain(identity.profile || null);
    roomState.lobby.players[1].factionId = factionId;
    roomState.lobby.players[1].isGuest = identity.type === "guest";
    roomState.lobby.players[1].savedConstructedDeck = campaignConstructedDeck?.factionId === factionId ? campaignConstructedDeck : null;
    roomState.lobby.players[2].connected = true;
    roomState.lobby.players[2].accountId = null;
    roomState.lobby.players[2].accountName = chapter.opponentName;
    roomState.lobby.players[2].factionId = factionId;
    roomState.lobby.players[2].isGuest = false;
    roomState.lobby.players[2].isAI = true;
    await touchAccountStats(identity.id, "gamesCreated");
    attachPlayerSocket(roomState, socket, 1);

    createGameFromLobby(roomState, { contentRelease: resolvedContent });
    roomState.game.message = `${chapter.title}: ${chapter.beforeBattle || chapter.story} ${chapter.opponentName} starts at ${difficulty.bossLife} life and has ${difficulty.attacksPerTurn} scripted actions per turn shared between attacks and blocks.${bossAbility ? ` Boss ability: ${bossAbility.text}` : ""} Player ${roomState.game.priority} has priority.`;
    emitState(roomState);
    scheduleTrainingAi(roomState);
  });

  onClientEvent("joinRoom", async ({ roomCode, asSpectator = false, authToken, guestName, reconnectToken } = {}) => {
    console.log(`[Socket] joinRoom: ${roomCode}, spectator: ${asSpectator}`);
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    if (!roomCode) {
      socket.emit("errorMessage", "Enter a room code.");
      return;
    }
    const normalized = roomCode.trim().toUpperCase();
    const roomState = getRoom(normalized);
    if (!roomState) {
      socket.emit("errorMessage", "Room not found.");
      return;
    }
    if (asSpectator) {
      roomState.lobby.spectators.push(socket.id);
      socket.join(normalized);
      socket.data.roomCode = normalized;
      socket.data.role = "spectator";
      socket.emit("assignSpectator", { role: "spectator", roomCode: normalized });
      const spectatorAccount = await getAccountFromToken(authToken);
      if (spectatorAccount) await touchAccountStats(spectatorAccount.id, "gamesSpectated");
      if (roomState.draft) {
        emitLobbyState(roomState);
        emitDraftState(roomState);
        return;
      }
      if (roomState.game) emitState(roomState, { incrementRevision: false });
      else emitLobbyState(roomState);
      return;
    }
    const identity = await requirePlayerIdentity(socket, authToken, guestName);
    if (!identity) return;
    const reconnectSeat = getDisconnectedSeatForIdentity(roomState, identity, reconnectToken);
    if (reconnectSeat) {
      attachPlayerSocket(roomState, socket, reconnectSeat);
      if (roomState.draft) {
        emitLobbyState(roomState);
        if (roomState.draft.botDraft) runBotDraftPicks(roomState);
        emitDraftState(roomState);
        return;
      }
      if (roomState.game) {
        emitState(roomState, { incrementRevision: false });
        scheduleTrainingAi(roomState);
      } else emitLobbyState(roomState);
      return;
    }
    if (roomState.game || (roomState.draft && roomState.draft.status !== "lobby")) {
      socket.emit("errorMessage", "This table has already started. Join as a spectator, or create a new table to play.");
      return;
    }
    if (roomState.invitedAccountId) {
      if (Date.parse(roomState.friendChallengeExpiresAt || 0) <= Date.now()) {
        socket.emit("errorMessage", "That friend challenge has expired.");
        return;
      }
      if (identity.type !== "account" || identity.id !== roomState.invitedAccountId) {
        socket.emit("errorMessage", "That player seat is reserved for the invited friend.");
        return;
      }
    }
    const openSeat = getLobbyPlayerNumbers(roomState).find((seat) => !roomState.lobby.players[seat].socket && !roomState.lobby.players[seat].reconnectToken);
    if (openSeat) {
      if (roomState.lobby.players[openSeat].isAI) {
        socket.emit("errorMessage", "That seat is reserved.");
        return;
      }
      roomState.lobby.players[openSeat].reconnectToken = makeReconnectToken();
      roomState.lobby.players[openSeat].accountId = identity.id;
      roomState.lobby.players[openSeat].accountName = identity.name;
      roomState.lobby.players[openSeat].profile = clonePlain(identity.profile || null);
      roomState.lobby.players[openSeat].isGuest = identity.type === "guest";
      await touchAccountStats(identity.id, "gamesJoined");
      attachPlayerSocket(roomState, socket, openSeat);
      if (identity.type === "account") await acceptFriendChallengeForRoom(roomState.roomCode, identity.id);
      roomState.invitedAccountId = null;
      emitLobbyState(roomState);
      if (roomState.draft) emitDraftState(roomState);
      return;
    }
    socket.emit("errorMessage", "Room is full. Join as spectator instead.");
  });

  onClientEvent("reconnectToRoom", async ({ roomCode, reconnectToken, authToken, role } = {}) => {
    console.log(`[Socket] reconnectToRoom: ${roomCode}`);
    if (!roomCode) {
      socket.emit("errorMessage", "No room to reconnect to.");
      return;
    }

    const normalized = String(roomCode).trim().toUpperCase();
    const roomState = getRoom(normalized);
    if (!roomState) {
      socket.emit("errorMessage", "That room is no longer active.");
      return;
    }

    const playerNum = await getReconnectPlayerNumber(roomState, reconnectToken, authToken);
    if (playerNum) {
      attachPlayerSocket(roomState, socket, playerNum);
      if (roomState.draft) {
        emitLobbyState(roomState);
        if (roomState.draft.botDraft) runBotDraftPicks(roomState);
        emitDraftState(roomState);
        return;
      }
      if (roomState.game) {
        emitState(roomState, { incrementRevision: false });
        const settled = committedRankedRecords.get(roomState);
        if (settled?.matchId === roomState.game.matchId && isPendingRankedMatch(roomState, settled.matchId)) {
          const publish = prepareRankedSeasonDelivery(roomState, settled, playerNum);
          if (publish) durableRooms.output(publish);
        }
        scheduleTrainingAi(roomState);
      } else emitLobbyState(roomState);
      return;
    }

    const requestedRole = role || socket.data.role;
    if (requestedRole === "spectator") {
      if (!roomState.lobby.spectators.includes(socket.id)) roomState.lobby.spectators.push(socket.id);
      socket.join(normalized);
      socket.data.roomCode = normalized;
      socket.data.role = "spectator";
      socket.emit("assignSpectator", { role: "spectator", roomCode: normalized });
      if (roomState.draft) {
        emitLobbyState(roomState);
        emitDraftState(roomState);
        return;
      }
      if (roomState.game) emitState(roomState, { incrementRevision: false });
      else emitLobbyState(roomState);
      return;
    }

    socket.emit("errorMessage", "Could not reconnect to that player seat.");
  });

  onClientEvent("requestRematch", (ack) => {
    const roomState = getRoomForSocket(socket);
    const playerNum = roomState ? getPlayerNumberBySocket(roomState, socket.id) : null;
    if (!roomState || !playerNum || !canOfferRematch(roomState)) {
      const message = "Rematch is available after a completed two-player duel.";
      socket.emit("errorMessage", message);
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "REMATCH_UNAVAILABLE", message });
      return;
    }
    if (!roomState.rematch) {
      roomState.rematch = { requestedBy: playerNum, requestedAt: new Date().toISOString() };
      const message = `${roomState.lobby.players[playerNum].accountName} requested a rematch.`;
      emitRematchStatus(roomState, message);
      acknowledgeMatchControl(ack, roomState, { message });
      return;
    }
    if (roomState.rematch.requestedBy === playerNum) {
      acknowledgeMatchControl(ack, roomState, { message: "Rematch already requested." });
      return;
    }
    acknowledgeMatchControl(ack, roomState, { message: "Rematch accepted." });
    resetRoomForRematch(roomState);
  });

  onClientEvent("declineRematch", (ack) => {
    const roomState = getRoomForSocket(socket);
    const playerNum = roomState ? getPlayerNumberBySocket(roomState, socket.id) : null;
    if (!roomState || !playerNum || !roomState.rematch || roomState.rematch.requestedBy === playerNum) {
      acknowledgeMatchControl(ack, roomState, {
        accepted: false,
        code: "REMATCH_RESPONSE_UNAVAILABLE",
        message: "There is no opponent rematch request to decline."
      });
      return;
    }
    const playerName = roomState.lobby.players[playerNum].accountName || `Player ${playerNum}`;
    roomState.rematch = null;
    const message = `${playerName} declined the rematch.`;
    emitRematchStatus(roomState, message);
    acknowledgeMatchControl(ack, roomState, { message });
  });

  onClientEvent("selectFaction", async ({ factionId, generalId }) => {
    console.log(`[Socket] selectFaction: ${factionId}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState || roomState.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    if (getLobbyGameMode(roomState) === "basic") {
      socket.emit("errorMessage", "Basic Mode does not use factions.");
      return;
    }
    if (!getFactionById(factionId, generalId) || getFactionById(factionId)?.campaignOnly || (getFactionById(factionId)?.draftRules && isFreeForAllRoom(roomState))) {
      socket.emit("errorMessage", "Choose a valid faction.");
      return;
    }
    roomState.lobby.players[playerNum].factionId = factionId;
    roomState.lobby.players[playerNum].generalId = generalId || getFactionById(factionId).general?.id || null;
    await attachSavedConstructedDeckForLobbyPlayer(roomState, playerNum);
    resetStartConfirmations(roomState);
    emitLobbyState(roomState);
  });

  onClientEvent("setGameMode", ({ mode } = {}) => {
    console.log(`[Socket] setGameMode: ${mode}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState || roomState.game) return;
    if (roomState.ranked && mode !== getLobbyGameMode(roomState)) {
      socket.emit("errorMessage", "Ranked format is locked when you enter the queue.");
      return;
    }
    if (isFreeForAllRoom(roomState)) {
      socket.emit("errorMessage", "Free-for-all rooms use faction mode.");
      return;
    }
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (playerNum !== 1) {
      socket.emit("errorMessage", "Only Player 1 can set the room mode.");
      return;
    }
    const nextMode = mode === "basic" ? "basic" : "factions";
    roomState.lobby.gameMode = nextMode;
    resetStartConfirmations(roomState);
    if (nextMode === "basic") {
      roomState.lobby.players[1].factionId = null;
      roomState.lobby.players[2].factionId = null;
    }
    emitLobbyState(roomState);
  });

  // Draft mutations acknowledge success and every rejected request so clients
  // can release loading controls without guessing from unrelated broadcasts.
  function onDraftAction(event, handler) {
    onClientEvent(event, async (payload = {}, ack) => {
      if (typeof payload === "function") { ack = payload; payload = {}; }
      let rejected = false;
      const reject = (error) => {
        rejected = true;
        socket.emit("errorMessage", error);
        if (typeof ack === "function") ack({ ok: false, error });
      };
      await handler(payload, reject);
      if (!rejected && typeof ack === "function") ack({ ok: true });
    });
  }

  onDraftAction("startDraft", (_payload, reject) => {
    console.log("[Socket] startDraft");
    const roomState = getRoomForSocket(socket);
    if (!roomState?.draft || roomState.draft.status !== "lobby") return reject("This draft action is no longer available. Reload your draft and try again.");
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (playerNum !== 1) {
      reject("Only Player 1 can start the draft.");
      return;
    }
    const seated = getConnectedDraftPlayers(roomState);
    if (seated.length < 2) {
      reject("Draft needs at least 2 connected players. It supports up to 8.");
      return;
    }
    startDraft(roomState);
    emitLobbyState(roomState);
    emitDraftState(roomState);
  });

  onClientEvent("cancelDraft", () => {
    const roomState = getRoomForSocket(socket);
    const playerNum = roomState && getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum || roomState.draft?.status !== "drafting" || roomState.draft.botDraft) return;
    if (!roomState.draft.activePlayers.includes(playerNum) || !roomState.draft.activePlayers.some((p) => !roomState.lobby.players[p].connected)) return;
    roomState.draft.status = "cancelled";
    emitDraftState(roomState);
  });

  onDraftAction("draftPick", ({ cardCopyId } = {}, reject) => {
    console.log("[Socket] draftPick");
    const roomState = getRoomForSocket(socket);
    if (!roomState?.draft || roomState.draft.status !== "drafting") return reject("This draft action is no longer available. Reload your draft and try again.");
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum || !roomState.draft.activePlayers.includes(playerNum)) return reject("Only seated players can pick cards.");
    const key = String(playerNum);
    const currentPack = roomState.draft.currentPacks[key];
    if (!currentPack || currentPack.pickedThisPass) {
      reject("You have already picked from this pack.");
      return;
    }
    const cardIndex = currentPack.cards.findIndex((card) => card.draftCopyId === cardCopyId);
    if (cardIndex < 0) {
      reject("Choose a card from your current pack.");
      return;
    }
    const [card] = currentPack.cards.splice(cardIndex, 1);
    roomState.draft.draftedPools[key].push(card);
    currentPack.pickedThisPass = true;
    if (roomState.draft.botDraft) runBotDraftPicks(roomState);
    advanceDraftAfterPick(roomState);
    emitDraftState(roomState);
  });

  onDraftAction("setDraftDeckAdditions", ({ cardCopyIds, selections } = {}, reject) => {
    console.log("[Socket] setDraftDeckAdditions");
    const roomState = getRoomForSocket(socket);
    if (!roomState?.draft || roomState.draft.status !== "building") return reject("This draft action is no longer available. Reload your draft and try again.");
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return reject("Only seated players can build a deck.");
    const key = String(playerNum);
    const normalizedSelections = Array.isArray(selections)
      ? selections.map((selection) => ({
        cardCopyId: String(selection?.cardCopyId || "")
      })).filter((selection) => selection.cardCopyId)
      : [];
    const selectedIds = new Set(normalizedSelections.length > 0 ? normalizedSelections.map((selection) => selection.cardCopyId) : (Array.isArray(cardCopyIds) ? cardCopyIds.map(String) : []));
    const pool = roomState.draft.draftedPools[key] || [];
    const selectedCards = pool
      .filter((card) => selectedIds.has(card.draftCopyId))
      .map((card) => {
        const suit = normalizeReplacementSuit(card);
        return { ...card, suit, replacementSuit: suit };
      });
    try {
      validateReplacementCardSet(selectedCards);
    } catch (error) {
      reject(error.message || "Draft decks must use one faction and one card per fixed rank-and-suit slot.");
      return;
    }
    roomState.draft.deckAdditions[key] = selectedCards;
    emitDraftState(roomState);
  });

  onDraftAction("saveDraftDeck", async (_payload, reject) => {
    console.log("[Socket] saveDraftDeck");
    const roomState = getRoomForSocket(socket);
    if (!roomState?.draft || roomState.draft.status !== "building") return reject("This draft action is no longer available. Reload your draft and try again.");
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return reject("Only seated players can build a deck.");
    const lobbyPlayer = roomState.lobby.players[playerNum];
    if (!lobbyPlayer.accountId || lobbyPlayer.isGuest) {
      reject("Sign in with an account to save a draft deck.");
      return;
    }
    const key = String(playerNum);
    const selectedCards = roomState.draft.deckAdditions[key] || [];
    if (selectedCards.length === 0) {
      reject("Choose at least one drafted card before saving.");
      return;
    }
    let validation;
    try {
      validation = validateReplacementCardSet(selectedCards);
    } catch (error) {
      reject(error.message || "Save a one-faction deck with one card per fixed rank-and-suit slot.");
      return;
    }
    const factionIds = validation.factionIds;
    if (factionIds.length !== 1) {
      reject("Save a deck with cards from exactly one faction.");
      return;
    }
    const faction = getFactionById(factionIds[0]);
    const savedAccount = await saveAccountDraftDeck(lobbyPlayer.accountId, {
      name: `${faction?.name || factionIds[0]} ${roomState.draft.sealed ? "Sealed" : "Draft"} Deck`,
      factionId: factionIds[0],
      factionName: faction?.name || factionIds[0],
      setId: roomState.draft.setId,
      setName: roomState.draft.setName,
      draftType: roomState.draft.sealed ? "sealed" : roomState.draft.botDraft ? "bot" : "player",
      cards: selectedCards
    });
    if (!savedAccount) {
      reject("Could not save draft deck.");
      return;
    }
    socket.emit("accountUpdated", savedAccount);
    socket.emit("draftDeckSaved", {
      message: `Saved ${selectedCards.length} ${faction?.name || "limited"} swap${selectedCards.length === 1 ? "" : "s"} for ${roomState.draft.sealed ? "Sealed" : roomState.draft.botDraft ? "Bot Draft" : "Player Draft"} League.`
    });
  });

  onClientEvent("startGame", async () => {
    console.log(`[Socket] startGame`);
    const roomState = getRoomForSocket(socket);
    if (!roomState || roomState.game) return;
    if (roomState.draft) {
      socket.emit("errorMessage", "Draft rooms use the draft controls instead of Start Game.");
      return;
    }
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    if (!roomPlayersReady(roomState)) {
      const mode = getLobbyGameMode(roomState);
      socket.emit("errorMessage", mode === "basic" ? "Both player seats must be filled first." : mode === "freeForAll" ? "At least two connected players must select a faction first." : "Both players must select a faction first.");
      return;
    }
    roomState.lobby.players[playerNum].readyToStart = true;
    if (!playersConfirmedStart(roomState)) {
      emitLobbyState(roomState);
      socket.emit("errorMessage", isFreeForAllRoom(roomState) ? "Waiting for the other seated players to confirm start." : `Player ${getOtherPlayer(playerNum)} must also confirm start.`);
      return;
    }
    await attachSavedConstructedDecksForLobby(roomState);
    createGameFromLobby(roomState);
    if (roomState.bestOf3Series) {
      roomState.game.bestOf3Series = clonePlain(roomState.bestOf3Series);
      roomState.game.message = `Best-of-3 match started. Player ${roomState.game.priority} has priority.`;
    }
    emitState(roomState);
    scheduleTrainingAi(roomState);
  });

  onClientEvent("duelCommand", async (envelope = {}, ack) => {
    // A cached retry is read-only. Accepted moves touch the room in emitState.
    const roomState = getRoomForSocket(socket, { updateActivity: false });
    const playerNum = roomState ? getPlayerNumberBySocket(roomState, socket.id) : null;
    const result = await executeSemanticDuelCommand(roomState, playerNum, envelope);
    if (typeof ack === "function") ack(result);
  });

  onClientEvent("requestMatchState", ({ commandId = null } = {}, ack) => {
    const roomState = getRoomForSocket(socket, { updateActivity: false });
    const playerNum = roomState ? getPlayerNumberBySocket(roomState, socket.id) : null;
    const spectator = roomState?.lobby?.spectators?.includes(socket.id);
    if (!roomState?.game || (!playerNum && !spectator)) {
      if (typeof ack === "function") {
        ack({ accepted: false, rejection: { code: "MATCH_UNAVAILABLE", message: "The match is not available." } });
      }
      return;
    }
    const snapshot = sanitizeGameForViewer(
      roomState.game,
      playerNum || null,
      roomState.lobby.spectators.length,
      roomState.pendingFinalization?.deferredRanked === true
    );
    socket.emit("state", snapshot);
    const cached = getCachedDuelCommand(roomState, commandId);
    if (typeof ack === "function") {
      ack({
        accepted: true,
        snapshot,
        commandResult: cached?.result || null,
        revision: Number(snapshot.revision || 0),
        snapshotSequence: Number(snapshot.snapshotSequence || 0)
      });
    }
  });

  onClientEvent("passPriority", async () => {
    console.log(`[Socket] passPriority`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;

    if (["basic", "factions"].includes(game.gameMode)) {
      const result = await executeSemanticDuelCommand(roomState, playerNum, {
        commandId: `${game.matchId}-legacy-pass-${crypto.randomUUID()}`,
        baseRevision: Number(game.revision || 0),
        commandSchemaVersion: DUEL_COMMAND_SCHEMA_VERSION,
        rulesVersion: game.rulesVersion || DUEL_RULES_VERSION,
        command: { type: "passPriority" }
      });
      if (!result.accepted) socket.emit("errorMessage", result.rejection?.message || "Unable to pass priority.");
      return;
    }
    
    if (game.phase !== "priority") {
      socket.emit("errorMessage", "Not in priority phase");
      return;
    }
    if (game.priority !== playerNum) {
      socket.emit("errorMessage", "Not your priority to pass");
      return;
    }

    if (game.gameMode === "freeForAll") {
      saveUndoSnapshot(roomState, playerNum, "passed priority");
      const ended = await handleFreeForAllPriorityPass(roomState, playerNum);
      emitState(roomState);
      if (!ended) scheduleTrainingAi(roomState);
      return;
    }
    
    saveUndoSnapshot(roomState, playerNum, "passed priority");
    game.priorityPassed[playerNum] = true;
    const passingAsBasicDefender =
      game.gameMode === "basic" &&
      getPendingAttackList(game).some((attack) => attack.player === getOtherPlayer(playerNum) && (!attack.block || attack.block.length === 0));
    if (passingAsBasicDefender) {
      await resolveCombatAndResumePriority(roomState);
      emitState(roomState);
      scheduleTrainingAi(roomState);
      return;
    }

    game.message = `Player ${playerNum} passed priority (P1: ${game.priorityPassed[1] ? "✓" : "○"}, P2: ${game.priorityPassed[2] ? "✓" : "○"})`;
    
    if (game.priorityPassed[1] && game.priorityPassed[2]) {
      if (hasPendingAttacks(game)) {
        await resolveCombatAndResumePriority(roomState);
      } else if (await finishGameIfLifeCheckFails(roomState)) {
        emitState(roomState);
        scheduleTrainingAi(roomState);
        return;
      } else {
        startEndPhase(game);
      }
      resetPriorityPassed(game);
    } else {
      game.priority = getOtherPlayer(playerNum);
    }
    
    emitState(roomState);
    scheduleTrainingAi(roomState);
  });

  onClientEvent("resolveDamage", async () => {
    console.log(`[Socket] resolveDamage`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;
    
    if (game.phase !== "damage") {
      socket.emit("errorMessage", "Not in damage phase");
      return;
    }
    
    saveUndoSnapshot(roomState, playerNum, "confirmed damage");
    roomState.damageConfirmed[playerNum] = true;
    const waitingPlayers = getWaitingDamagePlayers(roomState);
    game.message = waitingPlayers.length === 0
      ? `Player ${playerNum} confirmed damage. Resolving damage now.`
      : `Player ${playerNum} confirmed damage. Waiting on ${waitingPlayers.map((p) => `Player ${p}`).join(", ")} to confirm resolve damage.`;
    emitState(roomState);
    scheduleTrainingAi(roomState);
    
    if (allDamagePlayersConfirmed(roomState)) {
      console.log("[resolveDamage] All confirmed - resolving");
      resolveDamage(game, roomState);
      if (game.gameMode === "freeForAll" && await finishGameIfLifeCheckFails(roomState)) {
        emitState(roomState);
        scheduleTrainingAi(roomState);
        return;
      }
      game.phase = "priority";
      game.priority = game.gameMode === "freeForAll"
        ? (game.mostRecentAttackDefender && !game.players[game.mostRecentAttackDefender]?.eliminated ? game.mostRecentAttackDefender : getActivePlayerNumbers(game)[0])
        : game.mostRecentAttackDefender || getOtherPlayer(game.priority);
      game.lastActivePlayer = game.priority;
      game.mostRecentAttackDefender = null;
      resetPriorityPassed(game);
      game.message = `${game.lastDamageSummary ? `${game.lastDamageSummary} ` : ""}Damage resolved. Player ${game.priority} has priority. Life totals will be checked at end of turn.`;
      
      emitState(roomState);
      scheduleTrainingAi(roomState);
    }
  });

  onClientEvent("concedeGame", async (ack) => {
    console.log("[Socket] concedeGame");
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_UNAVAILABLE", message: "The match is not available." });
      return;
    }
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "PLAYER_REQUIRED", message: "Spectators cannot concede a match." });
      return;
    }
    const game = roomState.game;

    if (game.phase === "gameOver") {
      const message = "Game is already over";
      socket.emit("errorMessage", message);
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_COMPLETE", message });
      return;
    }

    if (["basic", "factions"].includes(game.gameMode)) {
      const result = await executeLegacySemanticDuelCommand(
        roomState,
        socket,
        playerNum,
        { type: "concede" },
        "concede"
      );
      if (typeof ack === "function") ack(result);
      return;
    }

    if (game.gameMode === "freeForAll") {
      if (game.players[playerNum].eliminated) return;
      game.players[playerNum].eliminated = true;
      game.players[playerNum].life = Math.min(game.players[playerNum].life, 0);
      const activePlayers = getActivePlayerNumbers(game);
      game.drawOfferBy = null;
      if (activePlayers.length <= 1) {
        const winner = activePlayers[0] || null;
        game.phase = "gameOver";
        game.winner = winner;
        game.message = winner == null ? `Player ${playerNum} conceded. Free-for-all ends in a draw.` : `Player ${playerNum} conceded. Player ${winner} wins the free-for-all!`;
        await recordFinalGameStats(roomState, { completionReason: "concession" });
        io.to(roomState.roomCode).emit("gameEnded", { winner, tie: winner == null, concededBy: playerNum });
      } else {
        const removeAttack = (attack) => {
          if (!attack || (attack.player !== playerNum && attack.targetPlayer !== playerNum)) return false;
          game.players[attack.player].discard.push(attack.card, ...(attack.attachedCards || []));
          for (const block of attack.block || []) game.players[block.player].discard.push(block.card);
          return true;
        };
        game.handAttacks = game.handAttacks.filter((attack) => !removeAttack(attack));
        for (const lane of game.lanes) {
          if (removeAttack(lane.attack)) { lane.attack = null; lane.block = []; }
        }
        resetPriorityPassed(game);
        if (game.mostRecentAttackDefender === playerNum) game.mostRecentAttackDefender = null;
        if (game.priority === playerNum) game.priority = activePlayers[0];
        if (game.phase === "end" && getCurrentEndPlacementPlayer(game) == null) await advanceEndPlacement(roomState);
        game.message = `Player ${playerNum} conceded and is eliminated. ${activePlayers.length} players remain.`;
      }
      emitState(roomState);
      scheduleTrainingAi(roomState);
      acknowledgeMatchControl(ack, roomState, { message: "Concession accepted." });
      return;
    }

    const winner = getOtherPlayer(playerNum);
    game.phase = "gameOver";
    game.winner = winner;
    game.drawOfferBy = null;
    game.message = `Player ${playerNum} conceded. Player ${winner} wins!`;
    await recordFinalGameStats(roomState, { completionReason: "concession" });
    if (continueBestOf3Series(roomState)) {
      emitState(roomState);
      scheduleTrainingAi(roomState);
      acknowledgeMatchControl(ack, roomState, { message: "Concession accepted. The next series game is ready." });
      return;
    }
    io.to(roomState.roomCode).emit("gameEnded", { winner, tie: false, concededBy: playerNum });
    emitState(roomState);
    scheduleTrainingAi(roomState);
    acknowledgeMatchControl(ack, roomState, { message: "Concession accepted." });
  });

  onClientEvent("offerDraw", async (ack) => {
    console.log("[Socket] offerDraw");
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_UNAVAILABLE", message: "The match is not available." });
      return;
    }
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "PLAYER_REQUIRED", message: "Spectators cannot offer a draw." });
      return;
    }
    const game = roomState.game;

    if (game.phase === "gameOver") {
      const message = "Game is already over";
      socket.emit("errorMessage", message);
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_COMPLETE", message });
      return;
    }

    if (game.gameMode === "freeForAll") {
      const message = "Intentional draws are only available in two-player games.";
      socket.emit("errorMessage", message);
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "DRAW_UNAVAILABLE", message });
      return;
    }

    if (game.drawOfferBy && game.drawOfferBy !== playerNum) {
      game.phase = "gameOver";
      game.winner = null;
      game.drawOfferBy = null;
      game.message = "Players agreed to an intentional draw.";
      await recordFinalGameStats(roomState, { completionReason: "intentional_draw" });
      if (continueBestOf3Series(roomState)) {
        emitState(roomState);
        acknowledgeMatchControl(ack, roomState, { message: "Draw accepted. The next series game is ready." });
        return;
      }
      io.to(roomState.roomCode).emit("gameEnded", { winner: null, tie: true, intentionalDraw: true });
      emitState(roomState);
      acknowledgeMatchControl(ack, roomState, { message: "Draw accepted." });
      return;
    }

    if (game.drawOfferBy === playerNum) {
      const message = "You already offered an intentional draw";
      socket.emit("errorMessage", message);
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "DRAW_ALREADY_OFFERED", message });
      return;
    }

    game.drawOfferBy = playerNum;
    game.message = `Player ${playerNum} offered an intentional draw. Player ${getOtherPlayer(playerNum)} may accept.`;
    emitState(roomState);
    scheduleTrainingAi(roomState);
    acknowledgeMatchControl(ack, roomState, { message: "Draw offer sent." });
  });

  onClientEvent("respondDraw", async ({ accept } = {}, ack) => {
    console.log("[Socket] respondDraw");
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_UNAVAILABLE", message: "The match is not available." });
      return;
    }
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "PLAYER_REQUIRED", message: "Spectators cannot answer a draw offer." });
      return;
    }
    const game = roomState.game;
    if (roomState.pendingFinalization?.deferredRanked) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_COMPLETE", message: "The ranked match has ended." });
      return;
    }
    if (!game.drawOfferBy || game.drawOfferBy === playerNum) {
      const message = "There is no opponent draw offer to answer.";
      socket.emit("errorMessage", message);
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "DRAW_RESPONSE_UNAVAILABLE", message });
      return;
    }
    if (!accept) {
      const offerPlayer = game.drawOfferBy;
      game.drawOfferBy = null;
      game.message = `Player ${playerNum} declined Player ${offerPlayer}'s draw offer.`;
      emitState(roomState);
      acknowledgeMatchControl(ack, roomState, { message: "Draw offer declined." });
      return;
    }
    game.phase = "gameOver";
    game.winner = null;
    game.drawOfferBy = null;
    game.message = "Players agreed to an intentional draw.";
    await recordFinalGameStats(roomState, { completionReason: "intentional_draw" });
    io.to(roomState.roomCode).emit("gameEnded", {
      winner: null,
      tie: true,
      intentionalDraw: true
    });
    emitState(roomState);
    acknowledgeMatchControl(ack, roomState, { message: "Draw accepted." });
  });

  onClientEvent("requestUndo", (ack) => {
    console.log("[Socket] requestUndo");
    const roomState = getRoomForSocket(socket);
    if (roomState?.pendingFinalization?.deferredRanked) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_COMPLETE", message: "The ranked match has ended." });
      return;
    }
    if (roomState?.para) { acknowledgeMatchControl(ack, roomState, { accepted: false, code: "OFFICIAL_UNDO_UNAVAILABLE", message: "Official Para matches do not allow takebacks." }); return; }
    if (!roomState?.game) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_UNAVAILABLE", message: "The match is not available." });
      return;
    }
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "PLAYER_REQUIRED", message: "Spectators cannot request an undo." });
      return;
    }
    const snapshot = getUndoSnapshots(roomState)[playerNum];
    if (!snapshot || snapshot.requester !== playerNum) {
      const message = "No recent move available to undo.";
      socket.emit("errorMessage", message);
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "UNDO_UNAVAILABLE", message });
      return;
    }

    const approvalPlayers = getUndoApprovalPlayers(roomState, playerNum);
    if (approvalPlayers.length === 0) {
      if (restoreUndoSnapshot(roomState, playerNum)) emitState(roomState);
      scheduleTrainingAi(roomState);
      acknowledgeMatchControl(ack, roomState, { message: "Undo completed." });
      return;
    }

    roomState.game.undoRequest = {
      requester: playerNum,
      label: snapshot.label,
      approvalsNeeded: approvalPlayers,
      approvals: {},
      createdAt: new Date().toISOString()
    };
    roomState.game.message = `Player ${playerNum} requested undo: ${snapshot.label}. Waiting for ${approvalPlayers.map((p) => `Player ${p}`).join(", ")} to approve.`;
    emitState(roomState);
    acknowledgeMatchControl(ack, roomState, { message: "Undo request sent." });
  });

  onClientEvent("respondUndo", ({ approve } = {}, ack) => {
    console.log("[Socket] respondUndo");
    const roomState = getRoomForSocket(socket);
    if (roomState?.pendingFinalization?.deferredRanked) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "MATCH_COMPLETE", message: "The ranked match has ended." });
      return;
    }
    if (!roomState?.game?.undoRequest) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "UNDO_RESPONSE_UNAVAILABLE", message: "There is no undo request to answer." });
      return;
    }
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) {
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "PLAYER_REQUIRED", message: "Spectators cannot answer an undo request." });
      return;
    }
    const request = roomState.game.undoRequest;
    if (!request.approvalsNeeded?.includes(playerNum)) {
      const message = "You are not the player who can approve this undo.";
      socket.emit("errorMessage", message);
      acknowledgeMatchControl(ack, roomState, { accepted: false, code: "UNDO_RESPONSE_FORBIDDEN", message });
      return;
    }

    if (!approve) {
      roomState.game.message = `Player ${playerNum} declined Player ${request.requester}'s undo request.`;
      roomState.game.undoRequest = null;
      emitState(roomState);
      acknowledgeMatchControl(ack, roomState, { message: "Undo request declined." });
      return;
    }

    request.approvals[playerNum] = true;
    const allApproved = request.approvalsNeeded.every((approver) => request.approvals[approver]);
    if (allApproved) {
      restoreUndoSnapshot(roomState, request.requester);
    } else {
      roomState.game.message = `Player ${playerNum} approved undo. Waiting for the remaining approvals.`;
    }
    emitState(roomState);
    scheduleTrainingAi(roomState);
    acknowledgeMatchControl(ack, roomState, { message: allApproved ? "Undo completed." : "Undo approved." });
  });

  onClientEvent("confirmAttack", async (payload = {}) => {
    const { from, lane, attackCardIndex, paymentIndexes, useHeraBonus, targetPlayer } = payload;
    console.log(`[Socket] confirmAttack: from=${from}, lane=${lane}, idx=${attackCardIndex}, payments=${paymentIndexes}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;
    const player = game.players[playerNum];

    if (["basic", "factions"].includes(game.gameMode)) {
      const laneIndex = Number(lane);
      const selectedAttackIndex = Number(attackCardIndex);
      const targetPlayerId = Number(targetPlayer) || getOtherPlayer(playerNum);
      const command = from === "lane"
        ? {
            type: "declareLaneAttack",
            laneIndex,
            paymentCardIds: legacyHandCardIds(player, paymentIndexes),
            targetPlayerId,
            useHeraBonus: !!useHeraBonus,
            ...copyLegacySemanticChoices(payload)
          }
        : {
            type: "declareHandAttack",
            cardId: player.hand[selectedAttackIndex]?.id || `invalid-attacker-index-${attackCardIndex}`,
            paymentCardIds: legacyHandCardIds(player, paymentIndexes),
            targetPlayerId,
            useHeraBonus: !!useHeraBonus,
            ...copyLegacySemanticChoices(payload)
          };
      await executeLegacySemanticDuelCommand(roomState, socket, playerNum, command, "attack");
      return;
    }
    
    if (game.phase !== "priority") {
      socket.emit("errorMessage", "Not in priority phase");
      return;
    }
    if (game.priority !== playerNum) {
      socket.emit("errorMessage", "Not your priority to attack");
      return;
    }
    if (hasPendingAttacks(game)) {
      socket.emit("errorMessage", "Resolve current attacks and damage before declaring another attack");
      return;
    }
    if (from !== "hand" && from !== "lane") {
      socket.emit("errorMessage", "Invalid attack source");
      return;
    }

    const defender = game.gameMode === "freeForAll" ? Number(targetPlayer) : getOtherPlayer(playerNum);
    if (!Number.isInteger(defender) || !game.players[defender] || defender === playerNum || game.players[defender].eliminated) {
      socket.emit("errorMessage", "Choose an active opponent to attack");
      return;
    }

    const selectedAttackIndex = Number(attackCardIndex);
    const laneIndex = Number(lane);
    let attackCard;
    let paymentValidation;

    if (from === "hand") {
      if (!Number.isInteger(selectedAttackIndex) || !player.hand[selectedAttackIndex]) {
        socket.emit("errorMessage", "Invalid attack card");
        return;
      }
      attackCard = player.hand[selectedAttackIndex];
      paymentValidation = validateHandIndexes(player, paymentIndexes, [selectedAttackIndex]);
    } else {
      if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex >= game.lanes.length) {
        socket.emit("errorMessage", "Invalid lane");
        return;
      }
      if (game.lanes[laneIndex].attack) {
        socket.emit("errorMessage", "Lane already has an attack");
        return;
      }
      attackCard = game.lanes[laneIndex].facedown[playerNum];
      if (!attackCard) {
        socket.emit("errorMessage", "No face-down card in that lane");
        return;
      }
      paymentValidation = validateHandIndexes(player, paymentIndexes, []);
    }

    if (paymentValidation.error) {
      socket.emit("errorMessage", paymentValidation.error);
      return;
    }
    
    const attackPayment = getAttackPaymentRequirement(player, attackCard);
    const payment = getPaymentTotal(player, paymentValidation.indexes, useHeraBonus, { game, playerNum, action: "attack", card: attackCard });
    const required = attackPayment.required;
    const paymentCards = getHandCardsByIndexes(player, paymentValidation.indexes);
    
    if (payment.total < required) {
      socket.emit("errorMessage", `Need ${required} payment, have ${payment.total}`);
      return;
    }
    consumePaymentBonuses(player, payment);

    saveUndoSnapshot(roomState, playerNum, from === "lane" ? `attacked from lane ${laneIndex + 1}` : "attacked from hand");

    if (from === "hand") {
      removeSelectedCardAndPayments(player, selectedAttackIndex, paymentValidation.indexes);
    } else {
      removeIndexesFromHandToDiscard(player, paymentValidation.indexes);
      game.lanes[laneIndex].facedown[playerNum] = null;
    }
    if (payment.heraUsedNow) player.turnData.heraUsed = true;
    addPaymentSuits(player, paymentCards);
    const attackBonus = calculateAttackBonuses(game, playerNum, attackCard, from);
    attackBonus.notes.push(...(payment.notes || []));
    addAccelerationIfOverpaid(game, playerNum, payment.total, required, attackCard, attackBonus.notes);
    applyOverpayCardRewards(game, playerNum, payment.total, required, attackCard, attackBonus.notes);
    const attackInfo = finalizeAttackDeclaration(player, attackCard, attackBonus, attackPayment.freeAttackUsed);
    
    const attackId = `attack-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const attack = {
      id: attackId,
      player: playerNum,
      card: attackCard,
      source: from,
      effectiveValue: attackInfo.effectiveValue,
      block: [],
      targetPlayer: defender,
      notes: attackInfo.notes,
      attachedCards: attackBonus.armedCards || []
    };
    attack.payment = {
      player: playerNum,
      cards: paymentCards,
      total: payment.total,
      required,
      heraUsed: payment.heraUsedNow
    };
    applyAfterAttackDeclared(game, playerNum, attack, attack.payment);
    recordPaymentLog(game, {
      type: "attack",
      player: playerNum,
      cards: paymentCards,
      total: payment.total,
      required,
      label: `Player ${playerNum} paid ${payment.total}/${required} with ${describeCardList(paymentCards)} to attack with ${attackCard.name || "a card"}${from === "lane" ? ` from lane ${laneIndex + 1}` : " from hand"}.`
    });

    if (from === "hand") game.handAttacks.push(attack);
    else game.lanes[laneIndex].attack = attack;
    
    // Reset passed flags and give priority to defender
    resetPriorityPassed(game);
    game.priority = defender;
    game.mostRecentAttackDefender = game.priority;
    game.message = `Player ${playerNum} attacked with ${describeCardValue(attackCard, attackInfo.effectiveValue, attackInfo.notes)}${from === "lane" ? ` from lane ${laneIndex + 1}` : " from hand"}. Player ${game.priority} can block or pass.`;
    
    emitState(roomState);
    scheduleTrainingAi(roomState);
  });

  onClientEvent("confirmBlock", async (payload = {}) => {
    const { lane, handAttackId, blockCardIndex, blockCardIndexes, paymentIndexes, useHeraBonus } = payload;
    console.log(`[Socket] confirmBlock: lane=${lane}, attackId=${handAttackId}, blockIdx=${blockCardIndex}, payments=${paymentIndexes}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;
    const player = game.players[playerNum];

    if (["basic", "factions"].includes(game.gameMode)) {
      const laneIndex = lane === undefined || lane === null ? null : Number(lane);
      const laneAttack = Number.isInteger(laneIndex) ? game.lanes?.[laneIndex]?.attack : null;
      const pendingAttackId = laneAttack?.id || handAttackId || null;
      const selectedBlockIndexes = Array.isArray(blockCardIndexes)
        ? blockCardIndexes
        : blockCardIndex === undefined || blockCardIndex === null
          ? []
          : [blockCardIndex];
      const explicitlyDeclined = Number(blockCardIndex) === -1
        && selectedBlockIndexes.filter((index) => Number(index) >= 0).length === 0;
      let command;
      if (explicitlyDeclined) {
        command = { type: "declineBlock", attackId: pendingAttackId };
      } else if (Number.isInteger(laneIndex)) {
        command = {
          type: "declareLaneBlock",
          laneIndex,
          paymentCardIds: legacyHandCardIds(player, paymentIndexes),
          useHeraBonus: !!useHeraBonus,
          ...copyLegacySemanticChoices(payload)
        };
      } else {
        command = {
          type: "declareHandBlock",
          attackId: pendingAttackId,
          blockerCardIds: legacyHandCardIds(player, selectedBlockIndexes, "blocker"),
          paymentCardIds: legacyHandCardIds(player, paymentIndexes),
          useHeraBonus: !!useHeraBonus,
          ...copyLegacySemanticChoices(payload)
        };
      }
      await executeLegacySemanticDuelCommand(roomState, socket, playerNum, command, "block");
      return;
    }
    
    if (game.phase !== "priority") {
      socket.emit("errorMessage", "Not in priority phase");
      return;
    }
    
    const laneIndex = lane === undefined || lane === null ? null : Number(lane);
    const isLaneBlock = laneIndex !== null;
    const laneState = isLaneBlock && Number.isInteger(laneIndex) && laneIndex >= 0 && laneIndex < game.lanes.length
      ? game.lanes[laneIndex]
      : null;
    const attack = isLaneBlock ? laneState?.attack : game.handAttacks.find(a => a.id === handAttackId);
    if (!attack) {
      socket.emit("errorMessage", "Attack not found");
      return;
    }
    if (isLaneBlock && !Array.isArray(laneState.block)) laneState.block = [];
    const existingBlocks = isLaneBlock ? laneState.block : attack.block;
    if (existingBlocks && existingBlocks.length > 0) {
      socket.emit("errorMessage", "Attack is already blocked");
      return;
    }
    
    const defender = getAttackDefender(game, attack);
    if (playerNum !== defender) {
      socket.emit("errorMessage", "Not the defender");
      return;
    }
    if (game.priority !== defender) {
      socket.emit("errorMessage", "Defender does not have priority to block");
      return;
    }
    if (game.priorityPassed?.[defender]) {
      socket.emit("errorMessage", "You already passed on this attack and cannot block it now");
      return;
    }
    
    const noHandBlockSelected =
      !isLaneBlock &&
      (blockCardIndex === undefined || blockCardIndex === null || blockCardIndex === -1) &&
      (!Array.isArray(blockCardIndexes) || blockCardIndexes.length === 0);

    // If take damage (no block card)
    if (noHandBlockSelected) {
      console.log(`[Socket] No block card - passing priority to take damage`);
      saveUndoSnapshot(roomState, playerNum, "declined to block");
      game.priorityPassed[playerNum] = true;
      game.message = `Player ${playerNum} chose not to block.`;

      if (game.gameMode === "basic") {
        await resolveCombatAndResumePriority(roomState);
        emitState(roomState);
        scheduleTrainingAi(roomState);
        return;
      }
      if (game.gameMode === "freeForAll") {
        game.priority = attack.player;
        game.message = `Player ${playerNum} chose not to block. Player ${attack.player} can pass to damage.`;
        emitState(roomState);
        scheduleTrainingAi(roomState);
        return;
      }
      
      if (game.priorityPassed[1] && game.priorityPassed[2]) {
        if (hasPendingAttacks(game)) {
          await resolveCombatAndResumePriority(roomState);
        } else if (await finishGameIfLifeCheckFails(roomState)) {
          emitState(roomState);
          scheduleTrainingAi(roomState);
          return;
        } else {
          startEndPhase(game);
        }
        resetPriorityPassed(game);
      } else {
        game.priority = getOtherPlayer(playerNum);
      }
      emitState(roomState);
      scheduleTrainingAi(roomState);
      return;
    }
    if (isLaneBlock && !laneState.facedown[playerNum]) {
      console.log(`[Socket] No lane blocker - passing priority to take damage`);
      saveUndoSnapshot(roomState, playerNum, "declined to block");
      game.priorityPassed[playerNum] = true;
      game.message = `Player ${playerNum} chose not to block.`;

      if (game.gameMode === "basic") {
        await resolveCombatAndResumePriority(roomState);
        emitState(roomState);
        scheduleTrainingAi(roomState);
        return;
      }
      if (game.gameMode === "freeForAll") {
        game.priority = attack.player;
        game.message = `Player ${playerNum} chose not to block. Player ${attack.player} can pass to damage.`;
        emitState(roomState);
        scheduleTrainingAi(roomState);
        return;
      }

      if (game.priorityPassed[1] && game.priorityPassed[2]) {
        if (hasPendingAttacks(game)) {
          await resolveCombatAndResumePriority(roomState);
        } else if (await finishGameIfLifeCheckFails(roomState)) {
          emitState(roomState);
          scheduleTrainingAi(roomState);
          return;
        } else {
          startEndPhase(game);
        }
        resetPriorityPassed(game);
      } else {
        game.priority = getOtherPlayer(playerNum);
      }
      emitState(roomState);
      scheduleTrainingAi(roomState);
      return;
    }
    
    const selectedBlockIndexes = isLaneBlock
      ? []
      : (Array.isArray(blockCardIndexes) ? blockCardIndexes : [blockCardIndex])
          .map((index) => Number(index))
          .filter((index) => Number.isInteger(index));

    if (!isLaneBlock) {
      if (selectedBlockIndexes.length === 0) {
        socket.emit("errorMessage", "Select at least one block card");
        return;
      }
      const uniqueBlockIndexes = new Set(selectedBlockIndexes);
      if (uniqueBlockIndexes.size !== selectedBlockIndexes.length) {
        socket.emit("errorMessage", "Duplicate block card");
        return;
      }
      if (selectedBlockIndexes.some((index) => index < 0 || index >= player.hand.length || !player.hand[index])) {
        socket.emit("errorMessage", "Invalid block card");
        return;
      }
    }

    const blockCards = isLaneBlock
      ? [laneState.facedown[playerNum]]
      : selectedBlockIndexes.map((index) => player.hand[index]);
    const blockCardValue = blockCards.reduce((sum, card) => sum + getBaseCardValue(card), 0);
    const paymentValidation = validateHandIndexes(player, paymentIndexes, selectedBlockIndexes);
    if (paymentValidation.error) {
      socket.emit("errorMessage", paymentValidation.error);
      return;
    }
    const payment = getPaymentTotal(player, paymentValidation.indexes, useHeraBonus, { game, playerNum, action: "block", card: blockCards[0], blockCards });
    const paymentCards = getHandCardsByIndexes(player, paymentValidation.indexes);
    
    console.log(`[Socket] Block payment check: need ${blockCardValue}, have ${payment.total}`);
    
    if (payment.total < blockCardValue) {
      socket.emit("errorMessage", `Need ${blockCardValue} payment to block, have ${payment.total}`);
      return;
    }
    consumePaymentBonuses(player, payment);
    
    saveUndoSnapshot(roomState, playerNum, isLaneBlock ? `blocked lane ${laneIndex + 1}` : "blocked from hand");

    const blockEntries = blockCards.map((blockCard) => {
      const blockInfo = applyBlockBonuses(game, playerNum, blockCard, { attack, isLaneBlock });
      let preventDamage = 0;
      if (hasCardEffect(blockCard, "vault-shield-bearer") && payment.total - blockCardValue >= cardParameter(blockCard, "minimumOverpay")) {
        preventDamage += cardParameter(blockCard, "preventDamage");
        blockInfo.notes.push(`Insurance Policy Plate prevents ${cardParameter(blockCard, "minimumOverpay")}`);
      }
      if (hasCardEffect(blockCard, "beli-canopy-shield") && !player.turnData.beliCanopyShieldUsed) {
        const amount = cardParameter(blockCard, "preventDamage");
        preventDamage += amount;
        player.turnData.beliCanopyShieldUsed = true;
        blockInfo.notes.push(`Verdant Canopy prevents ${amount}`);
      }
      return {
        player: playerNum,
        card: blockCard,
        source: isLaneBlock ? "lane" : "hand",
        effectiveValue: blockInfo.effectiveValue,
        preventDamage,
        notes: blockInfo.notes,
        payment: {
          player: playerNum,
          cards: paymentCards,
          total: payment.total,
          required: blockCardValue,
          heraUsed: payment.heraUsedNow
        }
      };
    });
    applyBlockPaymentCardEffects(game, playerNum, blockEntries, paymentCards);

    // Process block only after the blocker values have been captured.
    if (isLaneBlock) {
      removeIndexesFromHandToDiscard(player, paymentValidation.indexes);
      laneState.facedown[playerNum] = null;
    } else {
      removeSelectedCardsAndPayments(player, selectedBlockIndexes, paymentValidation.indexes);
    }
    if (payment.heraUsedNow) player.turnData.heraUsed = true;
    addPaymentSuits(player, paymentCards);
    blockEntries.forEach((entry) => entry.notes.push(...(payment.notes || [])));
    addAccelerationIfOverpaid(game, playerNum, payment.total, blockCardValue, blockCards[0], blockEntries[0]?.notes || []);
    applyOverpayCardRewards(game, playerNum, payment.total, blockCardValue, blockCards[0], blockEntries[0]?.notes || []);
    finalizeBlockDeclaration(game, playerNum, blockEntries);
    for (const block of blockEntries) freeForAllMechanics.trigger(game, playerNum, block.card, "block", { attack, block, payment: block.payment });
    
    if (isLaneBlock) laneState.block.push(...blockEntries);
    else attack.block.push(...blockEntries);
    recordPaymentLog(game, {
      type: "block",
      player: playerNum,
      cards: paymentCards,
      total: payment.total,
      required: blockCardValue,
      label: `Player ${playerNum} paid ${payment.total}/${blockCardValue} with ${describeCardList(paymentCards)} to block with ${blockEntries.map((entry) => entry.card?.name || "card").join(", ")}.`
    });
    
    if (game.gameMode === "basic") {
      await resolveCombatAndResumePriority(roomState);
    } else {
      // The attack remains pending until damage resolution. Priority returns to
      // the attacker, who can pass to move combat toward damage.
      resetPriorityPassed(game);
      game.priorityPassed[playerNum] = true;
      game.priority = attack.player;
      game.message = `Player ${playerNum} blocked with ${blockEntries.map((entry) => describeCardValue(entry.card, entry.effectiveValue, entry.notes)).join(", ")} (paid ${payment.total}, blocker cost ${blockCardValue}). Player ${attack.player} has priority.`;
    }
    
    emitState(roomState);
    scheduleTrainingAi(roomState);
  });

  onClientEvent("usePolea", async (payload = {}) => {
    const { mode, handIndex, lane, laneA, laneB, targetPlayer, targetType, handAttackId } = payload;
    console.log(`[Socket] usePolea: mode=${mode}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;
    const player = game.players[playerNum];

    if (game.gameMode === "factions") {
      const selectedMode = Number(mode);
      const laneIndex = Number(lane);
      const abilityId = {
        1: "polea-place",
        2: "polea-swap",
        3: "polea-peek",
        4: "polea-buff"
      }[selectedMode] || "polea-invalid";
      const cardId = player.hand?.[Number(handIndex)]?.id || null;
      const command = {
        type: "useFactionAbility",
        abilityId,
        cardId,
        laneIndex,
        laneA: Number(laneA),
        laneB: Number(laneB),
        targetPlayerId: Number(targetPlayer),
        targetType: targetType || "laneCard",
        attackId: handAttackId || null,
        targets: {
          cardId,
          laneIndex,
          laneA: Number(laneA),
          laneB: Number(laneB),
          targetPlayerId: Number(targetPlayer),
          targetType: targetType || "laneCard",
          attackId: handAttackId || null
        },
        ...copyLegacySemanticChoices(payload)
      };
      await executeLegacySemanticDuelCommand(roomState, socket, playerNum, command, "polea");
      return;
    }

    if (!canUsePriorityAbility(socket, game, playerNum, "frumo")) return;
    if (player.turnData.poleaUsed) {
      const canUseSunkenOrder = playerControlsEffect(game, playerNum, "poleas-sunken-order") && !player.turnData.poleaSunkenOrderUsed;
      if (canUseSunkenOrder) {
        player.turnData.poleaSunkenOrderUsed = true;
      } else {
      socket.emit("errorMessage", "Polea already used this turn");
      return;
      }
    }

    const selectedMode = Number(mode);
    if (selectedMode === 1) {
      const selectedHandIndex = Number(handIndex);
      const laneIndex = Number(lane);
      if (!Number.isInteger(selectedHandIndex) || !player.hand[selectedHandIndex]) {
        socket.emit("errorMessage", "Invalid hand card");
        return;
      }
      if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex >= game.lanes.length || game.lanes[laneIndex].facedown[playerNum]) {
        socket.emit("errorMessage", "Invalid empty lane");
        return;
      }
      saveUndoSnapshot(roomState, playerNum, `used Polea to place a card in lane ${laneIndex + 1}`);
      const [card] = player.hand.splice(selectedHandIndex, 1);
      game.lanes[laneIndex].facedown[playerNum] = card;
      applyLaneEntryTriggers(game, playerNum, card, laneIndex, socket);
      player.turnData.poleaUsed = true;
      resetPriorityPassed(game);
      recordPaymentLog(game, {
        type: "ability",
        player: playerNum,
        cards: [card],
        total: 0,
        required: 0,
        label: `Player ${playerNum} used Polea to put ${card.name || "a hand card"} into lane ${laneIndex + 1}.`
      });
      game.message = `Player ${playerNum} used Polea to put a card into lane ${laneIndex + 1}.`;
      emitState(roomState);
      return;
    }

    if (selectedMode === 2) {
      const firstLane = Number(laneA);
      const secondLane = Number(laneB);
      if (
        !Number.isInteger(firstLane) ||
        !Number.isInteger(secondLane) ||
        firstLane < 0 ||
        secondLane < 0 ||
        firstLane >= game.lanes.length ||
        secondLane >= game.lanes.length ||
        firstLane === secondLane ||
        !game.lanes[firstLane].facedown[playerNum] ||
        !game.lanes[secondLane].facedown[playerNum]
      ) {
        socket.emit("errorMessage", "Choose two occupied lanes you control");
        return;
      }
      saveUndoSnapshot(roomState, playerNum, `used Polea to switch lanes ${firstLane + 1} and ${secondLane + 1}`);
      [game.lanes[firstLane].facedown[playerNum], game.lanes[secondLane].facedown[playerNum]] = [game.lanes[secondLane].facedown[playerNum], game.lanes[firstLane].facedown[playerNum]];
      player.turnData.frumoLaneSwappedThisTurn = true;
      if (playerControlsEffect(game, playerNum, "tide-debt-ledger")) {
        player.turnData.frumoNextPaymentBonus = (player.turnData.frumoNextPaymentBonus || 0) + controlledParameter(game, playerNum, "tide-debt-ledger", "nextPaymentBonus");
      }
      player.turnData.poleaUsed = true;
      resetPriorityPassed(game);
      recordPaymentLog(game, {
        type: "ability",
        player: playerNum,
        cards: [game.lanes[firstLane].facedown[playerNum], game.lanes[secondLane].facedown[playerNum]].filter(Boolean),
        total: 0,
        required: 0,
        label: `Player ${playerNum} used Polea to switch lanes ${firstLane + 1} and ${secondLane + 1}.`
      });
      game.message = `Player ${playerNum} used Polea to switch lanes ${firstLane + 1} and ${secondLane + 1}.`;
      emitState(roomState);
      return;
    }

    if (selectedMode === 3) {
      const peekPlayer = Number(targetPlayer);
      const laneIndex = Number(lane);
      if (![1, 2].includes(peekPlayer) || !Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex >= game.lanes.length || !game.lanes[laneIndex].facedown[peekPlayer]) {
        socket.emit("errorMessage", "Invalid face-down target");
        return;
      }
      const card = game.lanes[laneIndex].facedown[peekPlayer];
      saveUndoSnapshot(roomState, playerNum, "used Polea to peek");
      player.turnData.poleaUsed = true;
      resetPriorityPassed(game);
      socket.emit("peekResult", `Player ${peekPlayer} lane ${laneIndex + 1}: ${card.name}`);
      if (playerControlsEffect(game, playerNum, "the-last-gamble")) {
        player.turnData.frumoNextActionBonus = (player.turnData.frumoNextActionBonus || 0) + 4;
      }
      for (const visibleCard of getPlayerSupportCards(game, playerNum)) {
        if (hasCardEffect(visibleCard, "riptide-smuggler") && !player.turnData.frumoRiptideSmugglerUsed) {
          visibleCard.tempBuff = (visibleCard.tempBuff || 0) + cardParameter(visibleCard, "nextAttackBonus");
          player.turnData.frumoRiptideSmugglerUsed = true;
        }
      }
      recordPaymentLog(game, {
        type: "ability",
        player: playerNum,
        cards: [],
        total: 0,
        required: 0,
        label: `Player ${playerNum} used Polea to look at Player ${peekPlayer}'s lane ${laneIndex + 1}.`
      });
      game.message = `Player ${playerNum} used Polea to look at a face-down card.`;
      emitState(roomState);
      return;
    }

    if (selectedMode === 4) {
      const target = getControlledTargetCard(game, playerNum, targetType, lane, handAttackId);
      if (!target) {
        socket.emit("errorMessage", "Invalid target");
        return;
      }
      saveUndoSnapshot(roomState, playerNum, "used Polea to buff a card");
      target.tempBuff = (target.tempBuff || 0) + 1;
      player.turnData.poleaUsed = true;
      resetPriorityPassed(game);
      recordPaymentLog(game, {
        type: "ability",
        player: playerNum,
        cards: [target],
        total: 0,
        required: 0,
        label: `Player ${playerNum} used Polea to give ${target.name || "a card"} +1.`
      });
      game.message = `Player ${playerNum} used Polea to give ${describeCardValue(target, getCardCurrentValue(target), ["Polea +1"])} this turn.`;
      emitState(roomState);
      return;
    }

    socket.emit("errorMessage", "Invalid Polea mode");
  });

  onClientEvent("useLafayette", async (payload = {}) => {
    const { lane, handIndex } = payload;
    console.log(`[Socket] useLafayette: lane=${lane}, handIndex=${handIndex}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;
    const player = game.players[playerNum];

    if (game.gameMode === "factions") {
      const laneIndex = Number(lane);
      const cardId = player.hand?.[Number(handIndex)]?.id || null;
      await executeLegacySemanticDuelCommand(roomState, socket, playerNum, {
        type: "useFactionAbility",
        abilityId: "lafayette-swap",
        cardId,
        laneIndex,
        targets: { cardId, laneIndex },
        ...copyLegacySemanticChoices(payload)
      }, "lafayette");
      return;
    }

    if (!canUsePriorityAbility(socket, game, playerNum, "frumo")) return;
    if (player.turnData.lafayetteUsed) {
      socket.emit("errorMessage", "Lafayette already used this turn");
      return;
    }

    const laneIndex = Number(lane);
    const selectedHandIndex = Number(handIndex);
    if (!Number.isInteger(laneIndex) || laneIndex < 0 || laneIndex >= game.lanes.length || !game.lanes[laneIndex].facedown[playerNum]) {
      socket.emit("errorMessage", "Invalid lane card");
      return;
    }
    if (!Number.isInteger(selectedHandIndex) || !player.hand[selectedHandIndex]) {
      socket.emit("errorMessage", "Invalid hand card");
      return;
    }

    const handCard = player.hand[selectedHandIndex];
    saveUndoSnapshot(roomState, playerNum, `used Lafayette on lane ${laneIndex + 1}`);
    player.hand[selectedHandIndex] = game.lanes[laneIndex].facedown[playerNum];
    game.lanes[laneIndex].facedown[playerNum] = handCard;
    player.turnData.frumoLaneSwappedThisTurn = true;
    if (playerControlsEffect(game, playerNum, "lafayettes-chart")) {
      player.turnData.frumoNextPaymentBonus = (player.turnData.frumoNextPaymentBonus || 0) + controlledParameter(game, playerNum, "lafayettes-chart", "nextPaymentBonus");
    }
    if (playerControlsEffect(game, playerNum, "tide-debt-ledger")) {
      player.turnData.frumoNextPaymentBonus = (player.turnData.frumoNextPaymentBonus || 0) + controlledParameter(game, playerNum, "tide-debt-ledger", "nextPaymentBonus");
    }
    applyLaneEntryTriggers(game, playerNum, handCard, laneIndex, socket);
    player.turnData.lafayetteUsed = true;
    resetPriorityPassed(game);
    recordPaymentLog(game, {
      type: "ability",
      player: playerNum,
      cards: [handCard],
      total: 0,
      required: 0,
      label: `Player ${playerNum} used Lafayette to swap ${handCard.name || "a hand card"} into lane ${laneIndex + 1}.`
    });
    game.message = `Player ${playerNum} used Lafayette to swap a lane card with a hand card.`;
    emitState(roomState);
  });

  onClientEvent("useFocusBuff", async (payload = {}) => {
    const { targetType, lane, handAttackId } = payload;
    console.log(`[Socket] useFocusBuff: targetType=${targetType}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;
    const player = game.players[playerNum];

    if (game.gameMode === "factions") {
      const laneIndex = Number(lane);
      await executeLegacySemanticDuelCommand(roomState, socket, playerNum, {
        type: "useFactionAbility",
        abilityId: "focus-buff",
        laneIndex,
        targetType: targetType || "laneCard",
        attackId: handAttackId || null,
        targets: {
          laneIndex,
          targetType: targetType || "laneCard",
          attackId: handAttackId || null
        },
        ...copyLegacySemanticChoices(payload)
      }, "focus");
      return;
    }

    if (!canUsePriorityAbility(socket, game, playerNum, "bizi")) return;
    if (player.turnData.focusBuffUsed) {
      socket.emit("errorMessage", "Focus already used this turn");
      return;
    }
    if ((player.accelerationCounters || 0) <= 0) {
      socket.emit("errorMessage", "No acceleration counters");
      return;
    }

    const target = getControlledTargetCard(game, playerNum, targetType, lane, handAttackId);
    if (!target) {
      socket.emit("errorMessage", "Invalid target");
      return;
    }

    saveUndoSnapshot(roomState, playerNum, "used Focus Buff");
    player.accelerationCounters -= 1;
    player.turnData.focusBuffUsed = true;
    const focusBonus = playerControlsEffect(game, playerNum, "focus-overclock") ? controlledParameter(game, playerNum, "focus-overclock", "focusBonus") : 1;
    target.tempBuff = (target.tempBuff || 0) + focusBonus;
    resetPriorityPassed(game);
    recordPaymentLog(game, {
      type: "ability",
      player: playerNum,
      cards: [target],
      total: 1,
      required: 1,
      label: `Player ${playerNum} spent 1 acceleration counter with Focus to give ${target.name || "a card"} +${focusBonus}.`
    });
    game.message = `Player ${playerNum} removed an acceleration counter to give ${describeCardValue(target, getCardCurrentValue(target), [`Focus +${focusBonus}`])} this turn.`;
    emitState(roomState);
  });

  onClientEvent("placeFacedown", async (payload = {}) => {
    const { lane, handIndex } = payload;
    console.log(`[Socket] placeFacedown: lane ${lane}, handIndex ${handIndex}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;
    const player = game.players[playerNum];

    if (["basic", "factions"].includes(game.gameMode)) {
      const laneIndex = Number(lane);
      await executeLegacySemanticDuelCommand(roomState, socket, playerNum, {
        type: "placeFacedown",
        laneIndex,
        cardId: player.hand?.[Number(handIndex)]?.id || `invalid-placement-index-${handIndex}`,
        ...copyLegacySemanticChoices(payload)
      }, "placement");
      return;
    }
    
    if (game.phase !== "end") {
      socket.emit("errorMessage", "Not in end phase");
      return;
    }
    
    if (lane !== game.endPlacementLaneIndex) {
      socket.emit("errorMessage", "Wrong lane");
      return;
    }
    
    const currentPlayer = getCurrentEndPlacementPlayer(game);
    if (playerNum !== currentPlayer) {
      socket.emit("errorMessage", "Not your turn to place");
      return;
    }
    
    if (game.endPlaced[playerNum][lane]) {
      socket.emit("errorMessage", "Already placed in this lane");
      return;
    }
    
    if (!player.hand[handIndex]) {
      socket.emit("errorMessage", "Invalid card");
      return;
    }
    
    saveUndoSnapshot(roomState, playerNum, `placed a face-down card in lane ${lane + 1}`);
    const card = player.hand.splice(handIndex, 1)[0];
    game.lanes[lane].facedown[playerNum] = card;
    game.endPlaced[playerNum][lane] = true;
    game.message = `Player ${playerNum} placed a card in lane ${lane + 1}`;
    applyLaneEntryTriggers(game, playerNum, card, lane, socket);
    
    await advanceEndPlacement(roomState);
    emitState(roomState);
    scheduleTrainingAi(roomState);
  });

  onClientEvent("skipEndPlacement", async ({ lane }) => {
    console.log(`[Socket] skipEndPlacement: lane ${lane}`);
    const roomState = getRoomForSocket(socket);
    if (!roomState?.game) return;
    const playerNum = getPlayerNumberBySocket(roomState, socket.id);
    if (!playerNum) return;
    const game = roomState.game;

    if (["basic", "factions"].includes(game.gameMode)) {
      await executeLegacySemanticDuelCommand(roomState, socket, playerNum, {
        type: "skipPlacement",
        laneIndex: Number(lane)
      }, "skip-placement");
      return;
    }
    
    if (game.phase !== "end") {
      socket.emit("errorMessage", "Not in end phase");
      return;
    }
    
    if (lane !== game.endPlacementLaneIndex) {
      socket.emit("errorMessage", "Wrong lane");
      return;
    }
    
    const currentPlayer = getCurrentEndPlacementPlayer(game);
    if (playerNum !== currentPlayer) {
      socket.emit("errorMessage", "Not your turn to skip");
      return;
    }
    
    if (game.endPlaced[playerNum][lane]) {
      socket.emit("errorMessage", "Already processed");
      return;
    }
    
    game.endPlaced[playerNum][lane] = true;
    game.message = `Player ${playerNum} skipped lane ${lane + 1}`;
    
    await advanceEndPlacement(roomState);
    emitState(roomState);
    scheduleTrainingAi(roomState);
  });

  onClientEvent("leaveRoom", () => {
    console.log("[Socket] leaveRoom");
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    removeFromParaQueue(socket.id);
    const roomState = getRoomForSocket(socket);
    if (!roomState) return;
    detachSocketFromRoom(roomState, socket, { intentional: true });
  });

  onClientEvent("disconnect", () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
    removeFromMatchmaking(socket.id);
    removeFromDraftLeague(socket.id);
    removeFromParaQueue(socket.id);
    const roomState = getRoomForSocket(socket);
    if (roomState) {
      detachSocketFromRoom(roomState, socket, { leaveSocket: false });
    }
  });
});

let shutdownStarted = false;

if (process.env.GAUNTLET_RUNTIME_BACKUPS && process.env.GAUNTLET_RUNTIME_BACKUPS !== "supabase") throw new Error("Unsupported runtime backup provider.");
if (process.env.GAUNTLET_RUNTIME_BACKUPS && !runtimeStorageStatus.persistentMountVerified && !remoteRoomsEnabled) throw new Error("Runtime backups require remote room authority or a verified persistent volume.");
const { createRuntimeBackupService, createBackupStorage } = require("./runtimeBackups");
const backupStorage = process.env.GAUNTLET_RUNTIME_BACKUPS === "supabase" ? createBackupStorage({ url: SUPABASE_URL, key: SUPABASE_SERVICE_ROLE_KEY }) : null;
const runtimeBackupService = remoteRoomsEnabled ? require("./remoteRuntimeBackups").createRemoteRuntimeBackupService({ request:supabaseRequest,storage:backupStorage,
  beforeSnapshot:()=>persistRoomsNow(),run:runRoomOperation,maxBytes:Number(process.env.GAUNTLET_BACKUP_MAX_BYTES||128*1024*1024) }) : createRuntimeBackupService({ config: runtimeStorage, beforeSnapshot: () => persistRoomsNow(),storage:backupStorage });

async function shutdownServer(signal = "shutdown") {
  if (shutdownStarted) return;
  shutdownStarted = true;
  runtimeBackupService.stop();
  console.log(`[Server] ${signal} received; preserving active rooms.`);
  stopRoomLifecycleSweep();
  server.close();
  try {
    const result = await runRoomOperation(() => persistActiveRoomsForShutdown());
    console.log(`[Server] Preserved ${result.saved} active room${result.saved === 1 ? "" : "s"}.`);
  } catch (error) {
    console.error("[Server] Failed to preserve active rooms", error);
  }
  io.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

async function initializeRuntimeRecovery() {
  await contentPublication.verifyMedia();
  if (remoteOperations) { await remoteOperations.load(); await remoteOperations.save(); }
  return initializeRoomRecovery();
}

if (require.main === module) {
  initializeRuntimeRecovery().then(async recovery => {
    await runtimeBackupService.initialize?.();
    server.listen(PORT, () => {
      runtimeBackupService.start();
      startRoomLifecycleSweep();
      for (const room of rooms.values()) if (room.aiMoveDueAt) scheduleTrainingAi(room);
      if (recovery.enabled) console.log(`[Rooms] Restored ${recovery.restored} active room${recovery.restored === 1 ? "" : "s"}.`);
      console.log(`Server running on port ${PORT}`);
    });
  }).catch(error => { console.error("[Storage] Startup integrity or recovery check failed; refusing player traffic.", error.message); process.exitCode = 1; });
  process.once("SIGTERM", () => shutdownServer("SIGTERM"));
  process.once("SIGINT", () => shutdownServer("SIGINT"));
}

module.exports = {
  app,
  server,
  __test: {
    applyBlockBonuses,
    applyGameOverState,
    applyDeckResult,
    addFriendChallenge,
    applyProgressionForResult,
    buildPublicPlayerProfile,
    buildAccountResultContext,
    listSpectatableSeasonMatches,
    calculateAttackBonuses,
    canOfferRematch,
    abandonActiveRoom,
    createFreeForAllGameFromLobby,
    createGameFromLobby,
    contentPublication,
    purchaseDeckProduct,
    deckPurchaseCapability,
    paraRuntime,
    goldEconomy,
    recoverParaMatches,
    createMatchedRoom,
    createDraftLeagueRoom,
    continueBestOf3Series,
    createRoom,
    createTurnData,
    adminPlaytests,
    prepareCampaignRoom,
    isCampaignChapterUnlocked,
    getNextCampaignMission,
    chooseSemanticTrainingAiCommand,
    applySemanticAutomatedCommand,
    executeSemanticDuelCommand,
    getCampaignDeckAdditions,
    getCampaignBossAbility,
    getCampaignDifficulty,
    getBaseCardValue,
    getPaymentTotal,
    buildCompletionEnvelope,
    buildCompetitiveCapabilitySnapshot,
    buildCollectorVariantProvenance,
    createDraftPack,
    collectionSummary,
    openCollectionBooster,
    createDraftRoom,
    matchArchive,
    matchPersistence,
    finalizeCompletedMatch,
    issueAccountSession,
    initializeRoomRecovery,
    initializeRuntimeRecovery,
    getSavedConstructedDeck,
    getSavedDraftDeck,
    normalizeDeckLibrary,
    normalizeCollection,
    normalizeFriendChallenges,
    persistActiveRoomsForShutdown,
    persistRoomsNow,
    signAuthPayload,
    saveConstructedDeckToLibrary,
    saveDraftDeckToLibrary,
    setFriendChallengeStatus,
    updateDeckLibraryRecord,
    recordAccountGameResult,
    recordFinalGameStats,
    resolveDamage,
    sanitizeDraftForViewer,
    sanitizeGameForViewer,
    sweepRoomLifecycle,
    deleteRoom,
    rooms,
    startEndPhase,
    startDraft,
    openSealedPool,
    advanceEndPlacement,
    validateAuthConfiguration,
    accountAvatarUploadHeaders,
    inlineAccountAvatarRecord,
    readInlineAccountAvatar,
    publicAccountStats,
    supabaseAdminAuthHeaders,
    supabaseStorageAuthHeaders,
    validateConstructedDeckPayload,
    grantPurchasedCollectorPack,
    normalizeCollectorRedemptionReceipts,
    persistCollectorEntitlementRedemption,
    redeemCollectorEntitlementStats,
    resetCollectorEntitlementRuntimeState: () => collectorRedemptionQueues.clear(),
    openCollectionBooster,
    resolveCollectorVariantSelections,
    verifyAuthToken,
    validateHandIndexes
  }
};
