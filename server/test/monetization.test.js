const test = require("node:test");
const assert = require("node:assert/strict");

const { getLegalActions } = require("../../shared/duel-rules");
const { cardEffectDefinitions, defaultCardEffect } = require("../../shared/duel-rules/effectRegistry");
const {
  COLLECTOR_VARIANT_MECHANICAL_FIELDS,
  COLLECTOR_VARIANTS,
  COLLECTION_CARDS,
  FREE_GAMEPLAY_ACQUISITION,
  FULL_FACTION_COLLECTIONS,
  NEUTRAL_COLLECTION_CARDS,
  PAID_COLLECTOR_ACQUISITION,
  getCollectorVariantById,
  validateCollectorVariant
} = require("../gameContent");
const { server, __test } = require("../index");

const {
  buildCompetitiveCapabilitySnapshot,
  calculateAttackBonuses,
  collectionSummary,
  createTurnData,
  getSavedConstructedDeck,
  grantPurchasedCollectorPack,
  normalizeCollection,
  normalizeDeckLibrary,
  openCollectionBooster,
  redeemCollectorEntitlementStats,
  saveConstructedDeckToLibrary,
  validateConstructedDeckPayload
} = __test;

test.after(() => server.close());

const GAMEPLAY_CARD_ID = "rumin-gilded-scale-legionary";
const PAID_VARIANT_ID = `${GAMEPLAY_CARD_ID}:collector-foil`;
const OTHER_CARD_VARIANT_ID = "sheen-rootwatch-initiate:collector-foil";
const NEUTRAL_ENTITLEMENTS = Object.fromEntries(NEUTRAL_COLLECTION_CARDS.map((card) => [card.id, 1]));

function makeStats() {
  return {
    collection: {
      cards: { [GAMEPLAY_CARD_ID]: 2 }
    }
  };
}

function deckPayload(collectorVariantSelections = {}) {
  return {
    name: "Fair Play Guard",
    factionId: "rumin",
    gameplayCardQuantities: { [GAMEPLAY_CARD_ID]: 1 },
    cardSuitChoices: { [GAMEPLAY_CARD_ID]: ["spades"] },
    collectorVariantSelections
  };
}

function mechanicalCardProjection(card) {
  return {
    gameplayCardId: card.gameplayCardId,
    factionId: card.factionId,
    type: card.type,
    value: card.value,
    text: card.text,
    rulesText: card.rulesText,
    suit: card.suit,
    replacementSuit: card.replacementSuit
  };
}

function makeSemanticGame(card) {
  const makePlayer = (player, factionId) => ({
    player,
    name: `Player ${player}`,
    faction: { id: factionId, name: factionId },
    factionId,
    life: 42,
    hand: player === 1 ? [{ ...card, id: "semantic-card-1" }] : [],
    deck: [],
    discard: [],
    turnData: createTurnData(),
    accelerationCounters: 0
  });
  return {
    gameMode: "factions",
    phase: "priority",
    turn: 1,
    priority: 1,
    startingPriorityThisTurn: 1,
    priorityPassed: { 1: false, 2: false },
    players: { 1: makePlayer(1, "rumin"), 2: makePlayer(2, "sheen") },
    lanes: Array.from({ length: 3 }, () => ({ facedown: { 1: null, 2: null }, attack: null, block: [] })),
    handAttacks: [],
    eventLog: [],
    endPlaced: { 1: [false, false, false], 2: [false, false, false] },
    winner: null,
    message: ""
  };
}

test("every competitive gameplay definition has a free acquisition path and free default presentation", () => {
  assert.equal(COLLECTION_CARDS.length, 1218);
  for (const card of COLLECTION_CARDS) {
    assert.equal(card.gameplayCardId, card.id);
    assert.equal(card.freeAcquisition, FREE_GAMEPLAY_ACQUISITION);
    const defaultVariant = getCollectorVariantById(card.defaultVariantId);
    assert.equal(defaultVariant.gameplayCardId, card.gameplayCardId);
    assert.equal(defaultVariant.paid, false);
    assert.equal(defaultVariant.acquisition, FREE_GAMEPLAY_ACQUISITION);
  }
  assert.equal(COLLECTOR_VARIANTS.filter((variant) => variant.paid).every((variant) => (
    variant.acquisition === PAID_COLLECTOR_ACQUISITION
    && variant.animated === true
    && variant.motionProfile === "living-foil-v1"
    && typeof variant.animationStyle === "string"
  )), true);
});

test("every catalog faction covers 2 through ace with the shared face-card rarity ladder", () => {
  const expectedValues = Array.from({ length: 13 }, (_, index) => index + 2);
  const expectedFaceRarities = { 11: "uncommon", 12: "rare", 13: "rare", 14: "mythic" };
  const expectedSpadeBonuses = { ingles: 2, mtano: 3, khevar: 2, vardun: 2, intari: 2, thalassari: 2 };
  const effectDefinitions = new Map(cardEffectDefinitions().map((entry) => [entry.id, entry]));
  for (const factionId of [...new Set(COLLECTION_CARDS.map((card) => card.factionId))]) {
    const factionCards = COLLECTION_CARDS.filter((card) => card.factionId === factionId);
    assert.deepEqual([...new Set(factionCards.map((card) => card.value))].sort((a, b) => a - b), expectedValues);
    for (const [value, rarity] of Object.entries(expectedFaceRarities)) {
      const faceCard = factionCards.find((card) => card.value === Number(value));
      assert.equal(faceCard.rarity, rarity, `${factionId} ${value} rarity`);
      const effect = defaultCardEffect(faceCard.id);
      const isFullCatalogFaction = Object.hasOwn(FULL_FACTION_COLLECTIONS, factionId);
      const expectedHandler = factionId === "frumo" ? "frumo-face-card"
        : factionId === "bizi" ? "bizi-face-card"
        : !isFullCatalogFaction ? "printed-value-only"
        : ["voltari", "xendra", "morphlings"].includes(factionId) ? "catalog-alien-resource" : "catalog-faction-identity";
      assert.equal(effectDefinitions.get(effect.id).handler, expectedHandler, `${faceCard.id} effect contract`);
      if (["frumo", "bizi"].includes(factionId)) {
        assert.deepEqual(effect.parameters, {}, `${faceCard.id} uses its fixed named face-card ability`);
      } else if (isFullCatalogFaction) {
        assert.equal(Number.isInteger(effect.parameters.trigger), true, `${faceCard.id} has a deterministic faction trigger`);
        if (!["voltari", "xendra", "morphlings"].includes(factionId)) {
          const tunedSpadeBonus = faceCard.id.includes("-spades-") ? expectedSpadeBonuses[factionId] : undefined;
          assert.equal(effect.parameters.bonus, tunedSpadeBonus ?? 1, `${faceCard.id} has its faction's identity bonus`);
        } else {
          assert.equal(Number.isInteger(effect.parameters.spend), true, `${faceCard.id} has a deterministic resource cost`);
        }
      } else {
        assert.deepEqual(effect.parameters, {}, `${faceCard.id} has no unimplemented parameters`);
      }
    }
  }
});

test("collector variants cannot contain mechanical overrides or unknown gameplay references", () => {
  const paidVariant = getCollectorVariantById(PAID_VARIANT_ID);
  assert.equal(validateCollectorVariant(paidVariant), true);
  for (const field of COLLECTOR_VARIANT_MECHANICAL_FIELDS) {
    assert.throws(
      () => validateCollectorVariant({ ...paidVariant, [field]: field === "value" ? 14 : "override" }),
      new RegExp(`cannot override mechanical field ${field}`)
    );
  }
  assert.throws(
    () => validateCollectorVariant({ ...paidVariant, variantId: "unknown:foil", gameplayCardId: "unknown" }),
    /references unknown gameplay content/
  );
});

test("every account receives three idempotent free collector styles without gameplay power", () => {
  const stats = {};
  const first = normalizeCollection(stats);
  stats.collection = first;
  const before = buildCompetitiveCapabilitySnapshot(stats);
  const second = normalizeCollection(stats);
  const welcomeIds = [
    "sheen-rootwatch-initiate:collector-foil",
    "zynarth-spore-runner:collector-foil",
    "indela-student-of-flame:collector-foil"
  ];

  assert.equal(first.schemaVersion, 3);
  assert.deepEqual(first.welcomeCollectorGrant, { version: 1, variantIds: welcomeIds });
  assert.deepEqual(second, first);
  assert.equal(welcomeIds.every((variantId) => first.collectorVariants[variantId] === 1), true);
  assert.equal(welcomeIds.every((variantId) => first.collectorVariantProvenance[variantId][0].acquisition === "free-welcome-grant"), true);
  assert.deepEqual(first.gameplayEntitlements, NEUTRAL_ENTITLEMENTS);
  assert.deepEqual(buildCompetitiveCapabilitySnapshot(stats), before);
});

test("legacy account collections and constructed decks normalize deterministically", () => {
  const stats = makeStats();
  const firstCollection = normalizeCollection(stats);
  stats.collection = firstCollection;
  const secondCollection = normalizeCollection(stats);
  assert.deepEqual(secondCollection, firstCollection);
  assert.deepEqual(firstCollection.gameplayEntitlements, { ...NEUTRAL_ENTITLEMENTS, [GAMEPLAY_CARD_ID]: 2 });
  assert.equal(firstCollection.collectorVariants[`${GAMEPLAY_CARD_ID}:standard`], 2);

  stats.savedConstructedDeck = {
    name: "Legacy Guard",
    factionId: "rumin",
    factionName: "Rumin",
    cardQuantities: { [GAMEPLAY_CARD_ID]: 2 },
    cardSuitChoices: { [GAMEPLAY_CARD_ID]: ["spades", "hearts"] },
    savedAt: "2026-07-15T12:00:00.000Z"
  };
  const firstLibrary = normalizeDeckLibrary(stats, "legacy-account");
  const secondLibrary = normalizeDeckLibrary(stats, "legacy-account");
  assert.equal(firstLibrary.schemaVersion, 2);
  assert.deepEqual(secondLibrary, firstLibrary);
  const playable = getSavedConstructedDeck(stats);
  assert.equal(playable.replacementCount, 1);
  assert.deepEqual(playable.gameplayCardQuantities, { [GAMEPLAY_CARD_ID]: 1 });
  assert.deepEqual(playable.cardSuitChoices, { [GAMEPLAY_CARD_ID]: ["spades"] });
  assert.equal(playable.collectorVariantSelections[GAMEPLAY_CARD_ID], `${GAMEPLAY_CARD_ID}:standard`);
  assert.match(firstLibrary.decks[0].versions[0].gameplayConfigurationHash, /^[0-9a-f]{64}$/);
  assert.match(firstLibrary.decks[0].versions[0].collectorConfigurationHash, /^[0-9a-f]{64}$/);
});

test("paid collector ownership cannot change authoritative competitive capability", () => {
  const unpaidStats = makeStats();
  const paidStats = structuredClone(unpaidStats);
  const beforePurchase = buildCompetitiveCapabilitySnapshot(paidStats);

  const granted = grantPurchasedCollectorPack(paidStats, "rumin-collector", {
    variantIds: Array.from({ length: 8 }, () => PAID_VARIANT_ID),
    openedAt: "2026-08-07T12:00:00.000Z",
    provenance: "monetization-invariant-test"
  });
  const afterPurchase = buildCompetitiveCapabilitySnapshot(paidStats);

  assert.equal(granted.length, 8);
  assert.deepEqual(afterPurchase, beforePurchase);
  assert.deepEqual(afterPurchase, buildCompetitiveCapabilitySnapshot(unpaidStats));
  assert.equal(paidStats.collection.collectorVariants[PAID_VARIANT_ID], 8);
  assert.deepEqual(paidStats.collection.gameplayEntitlements, { ...NEUTRAL_ENTITLEMENTS, [GAMEPLAY_CARD_ID]: 2 });
  assert.equal(paidStats.collection.purchasedCollectorPacks, 1);
  assert.equal(paidStats.collection.openedGameplayPacks, 0);

  const unpaidValidated = validateConstructedDeckPayload(unpaidStats, deckPayload());
  const paidValidated = validateConstructedDeckPayload(paidStats, deckPayload({ [GAMEPLAY_CARD_ID]: PAID_VARIANT_ID }));
  assert.deepEqual(paidValidated.gameplayCardQuantities, unpaidValidated.gameplayCardQuantities);
  assert.deepEqual(paidValidated.cardSuitChoices, unpaidValidated.cardSuitChoices);
  assert.deepEqual(paidValidated.legality, unpaidValidated.legality);

  const unpaidDeck = saveConstructedDeckToLibrary(unpaidStats, deckPayload(), "unpaid-account").playableDeck;
  const paidDeck = saveConstructedDeckToLibrary(
    paidStats,
    deckPayload({ [GAMEPLAY_CARD_ID]: PAID_VARIANT_ID }),
    "paid-account"
  ).playableDeck;
  assert.deepEqual(unpaidDeck.cards.map(mechanicalCardProjection), paidDeck.cards.map(mechanicalCardProjection));
  assert.notEqual(unpaidDeck.cards[0].variantId, paidDeck.cards[0].variantId);
  assert.notDeepEqual(unpaidDeck.cards[0].collector, paidDeck.cards[0].collector);

  const tooMany = deckPayload();
  tooMany.gameplayCardQuantities[GAMEPLAY_CARD_ID] = 2;
  assert.throws(() => validateConstructedDeckPayload(unpaidStats, tooMany), /occupies only the 3 of spades/);
  assert.throws(() => validateConstructedDeckPayload(paidStats, tooMany), /occupies only the 3 of spades/);

  const unpaidGame = makeSemanticGame(unpaidDeck.cards[0]);
  const paidGame = makeSemanticGame(paidDeck.cards[0]);
  assert.deepEqual(getLegalActions(paidGame, 1), getLegalActions(unpaidGame, 1));
  assert.deepEqual(
    calculateAttackBonuses(paidGame, 1, paidGame.players[1].hand[0], "hand"),
    calculateAttackBonuses(unpaidGame, 1, unpaidGame.players[1].hand[0], "hand")
  );
  assert.equal(paidGame.players[1].hand[0].value, unpaidGame.players[1].hand[0].value);
  assert.equal(paidGame.players[1].hand[0].rulesText, unpaidGame.players[1].hand[0].rulesText);
  assert.deepEqual(afterPurchase.factions, beforePurchase.factions);
  assert.deepEqual(afterPurchase.winConditions, beforePurchase.winConditions);
  assert.equal(afterPurchase.startingLife, beforePurchase.startingLife);
});

test("set collector packs grant only released cosmetic variants from that set", () => {
  const initiativeStats = makeStats();
  const initiativeGranted = grantPurchasedCollectorPack(initiativeStats, "initiative-set-collector");
  assert.equal(initiativeGranted.length, 8);
  assert.equal(initiativeGranted.every((variant) => ["rumin", "sheen", "frumo", "bizi"].includes(variant.gameplay?.factionId)), true);

  const legaciesStats = makeStats();
  const legaciesGranted = grantPurchasedCollectorPack(legaciesStats, "legacies-set-collector");
  assert.equal(legaciesGranted.length, 8);
  assert.equal(legaciesGranted.every((variant) => variant.gameplay?.factionId === "indela"), true);

  assert.throws(
    () => grantPurchasedCollectorPack(makeStats(), "fractured-realms-set-collector"),
    /not in the playable catalog yet/
  );
});

test("constructed presentation selection requires an owned variant for the same gameplay definition", () => {
  const stats = makeStats();
  assert.throws(
    () => validateConstructedDeckPayload(stats, deckPayload({ [GAMEPLAY_CARD_ID]: PAID_VARIANT_ID })),
    /do not own/
  );
  const paidStats = makeStats();
  grantPurchasedCollectorPack(paidStats, "rumin-collector", {
    variantIds: Array.from({ length: 8 }, () => PAID_VARIANT_ID)
  });
  assert.throws(
    () => validateConstructedDeckPayload(paidStats, deckPayload({ [GAMEPLAY_CARD_ID]: OTHER_CARD_VARIANT_ID })),
    new RegExp(`made for ${COLLECTION_CARDS.find(card => card.id === GAMEPLAY_CARD_ID).name}`)
  );
});

test("earned gameplay packs change free entitlement while collector grants do not", () => {
  const earnedStats = { collection: { packCredits: 1 } };
  const opened = openCollectionBooster(earnedStats, "rumin-foundation");
  const earnedCollection = normalizeCollection(earnedStats);
  assert.equal(opened.length, 13);
  assert.equal(Object.values(earnedCollection.gameplayEntitlements).reduce((sum, count) => sum + count, 0), 13 + NEUTRAL_COLLECTION_CARDS.length);
  assert.equal(opened.every((card) => card.acquisition === FREE_GAMEPLAY_ACQUISITION), true);
  assert.equal(opened.filter((card) => card.value >= 11).length >= 1, true);
  assert.deepEqual([...new Set(opened.map((card) => card.suit))].sort(), ["clubs", "diamonds", "hearts", "spades"]);
  assert.equal(earnedCollection.packCredits, 0);
  assert.equal(earnedCollection.openedGameplayPacks, 1);

  const collectorStats = { collection: { packCredits: 1 } };
  const before = buildCompetitiveCapabilitySnapshot(collectorStats);
  grantPurchasedCollectorPack(collectorStats, "rumin-collector", {
    variantIds: Array.from({ length: 8 }, () => PAID_VARIANT_ID)
  });
  assert.deepEqual(buildCompetitiveCapabilitySnapshot(collectorStats), before);
  assert.deepEqual(collectorStats.collection.gameplayEntitlements, NEUTRAL_ENTITLEMENTS);
  assert.equal(collectorStats.collection.packCredits, 1);
  assert.equal(collectorStats.collection.openedGameplayPacks, 0);
});

test("all earned gameplay packs contain 13 cards, cover every suit, and keep faction packs seeded", () => {
  const boosters = collectionSummary({ collection: {} }).boosters;
  for (const factionId of ["voltari", "xendra", "morphlings"]) {
    const pack = boosters[`${factionId}-foundation`];
    assert.equal(pack?.factionId, factionId, `${factionId}: listed as a faction pack`);
    assert.match(pack?.artPath || "", /^\/assets\/gauntlet\//, `${factionId}: faction pack art`);
  }

  const initiativeStats = { collection: { packCredits: 1 } };
  const initiativeCards = openCollectionBooster(initiativeStats, "initiative-all-factions");
  assert.equal(initiativeCards.length, 13);
  assert.equal(initiativeCards.filter((card) => card.value >= 11).length >= 1, true);
  assert.deepEqual([...new Set(initiativeCards.map((card) => card.suit))].sort(), ["clubs", "diamonds", "hearts", "spades"]);

  const zynarthStats = { collection: { packCredits: 1 } };
  const zynarthCards = openCollectionBooster(zynarthStats, "zynarth-foundation");
  assert.equal(zynarthCards.length, 13);
  assert.equal(zynarthCards.every((card) => card.factionId === "zynarth"), true);
  assert.equal(zynarthCards.some((card) => card.value >= 11), true);
  assert.deepEqual([...new Set(zynarthCards.map((card) => card.suit))].sort(), ["clubs", "diamonds", "hearts", "spades"]);

  const astralStats = { collection: { packCredits: 1 } };
  const astralCards = openCollectionBooster(astralStats, "astral-vanguard-foundation");
  assert.equal(astralCards.length, 13);
  assert.equal(astralCards.every((card) => card.factionId === "astral-vanguard"), true);

  const indelaStats = { collection: { packCredits: 1 } };
  const indelaCards = openCollectionBooster(indelaStats, "indela-foundation");
  assert.equal(indelaCards.length, 13);
  assert.equal(indelaCards.every((card) => card.factionId === "indela"), true);

  for (const factionId of ["mekan", "jali", "gracus", "voltari", "xendra", "morphlings", "ingles", "mercaw", "mtano", "russo"]) {
    const stats = { collection: { packCredits: 1 } };
    const cards = openCollectionBooster(stats, `${factionId}-foundation`);
    assert.equal(cards.length, 13, factionId);
    assert.equal(cards.every((card) => card.factionId === factionId), true, factionId);
    assert.equal(cards.some((card) => card.value >= 11), true, `${factionId}: guaranteed face`);
    assert.deepEqual([...new Set(cards.map((card) => card.suit))].sort(), ["clubs", "diamonds", "hearts", "spades"], `${factionId}: suit coverage`);
  }
});

test("a physical collector entitlement changes presentation provenance but no competitive capability", () => {
  const unpaidStats = makeStats();
  const physicalStats = structuredClone(unpaidStats);
  const before = buildCompetitiveCapabilitySnapshot(physicalStats);
  const entitlement = {
    entitlementId: "ce_payment_power_physical_test",
    productId: "rumin-foundation-physical-box",
    productType: "physical-collector-entitlement",
    issuanceSource: "owner-manual-fulfillment",
    externalReferenceHash: "a".repeat(64)
  };

  const redemption = redeemCollectorEntitlementStats(physicalStats, entitlement, {
    redeemedAt: "2026-08-07T14:00:00.000Z"
  });
  const retry = redeemCollectorEntitlementStats(physicalStats, entitlement, {
    redeemedAt: "2026-08-07T14:05:00.000Z"
  });

  assert.equal(redemption.alreadyRedeemed, false);
  assert.equal(retry.alreadyRedeemed, true);
  assert.equal(redemption.grantedVariants.length, 8);
  assert.deepEqual(buildCompetitiveCapabilitySnapshot(physicalStats), before);
  assert.deepEqual(physicalStats.collection.gameplayEntitlements, normalizeCollection(unpaidStats).gameplayEntitlements);
  assert.equal(physicalStats.collection.collectorRedemptionReceipts[entitlement.entitlementId].issuanceSource, "owner-manual-fulfillment");
  assert.equal(physicalStats.collection.collectorVariantProvenance[redemption.grantedVariants[0].variantId][0].entitlementId, entitlement.entitlementId);
});
