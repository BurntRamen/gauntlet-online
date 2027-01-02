const MATCH_COMPLETION_ENVELOPE_VERSION = "gauntlet.match-completion.v1";
const { isDeepStrictEqual } = require("node:util");
const { projectMatchPerspective } = require("./matchRecords");

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function receiptKey(matchId, accountId) {
  return `${matchId}:${accountId}`;
}

function isAccountRevisionConflict(error) {
  return error?.code === "PT409" || error?.code === "40001";
}

function hasTwoDistinctAccounts(consequences) {
  return consequences.length === 2 && consequences[0].accountId !== consequences[1].accountId;
}

function buildPlayerRecap(record, playerNum) {
  const perspective = projectMatchPerspective(record, { playerNum });
  const result = perspective?.outcome || "unknown";
  const headline = result === "win" ? "Victory" : result === "loss" ? "Defeat" : result === "draw" ? "Draw" : "Match complete";
  return {
    headline,
    result,
    playerName: perspective?.player?.displayName || `Player ${playerNum}`,
    opponentName: perspective?.opponent?.displayName || "Opponent",
    factionName: perspective?.player?.faction?.name || null,
    finalLife: perspective?.player?.finalLife ?? null,
    opponentLife: perspective?.opponent?.finalLife ?? null,
    turnCount: perspective?.turnCount ?? null,
    finalMessage: perspective?.finalMessage || null,
    largestAttack: clone(perspective?.notableMoments?.largestAttack || null)
  };
}

function buildCompletionEnvelope({ record, playerNum, consequence = null, account = null, nextMission = null }) {
  const publicMatch = clone(record);
  if (publicMatch) delete publicMatch.completion;
  const perspective = projectMatchPerspective(record, { playerNum });
  const perspectives = (record?.participants || [])
    .map((participant) => projectMatchPerspective(record, { playerNum: participant.playerNum }))
    .filter(Boolean);
  const progression = consequence?.progression || {};
  const boosterCreditDelta = Number(consequence?.boosterCreditDelta || 0);
  const campaignFactionId = record?.campaign?.factionId || null;
  const campaignPackCredits = Number(consequence?.boosterCreditBreakdown?.campaignFirstClear || 0);
  const campaignPack = record?.campaign
    && consequence?.campaign?.firstClear === true
    && campaignPackCredits > 0
    ? {
        count: campaignPackCredits,
        packId: `${campaignFactionId}-foundation`,
        name: `${perspective?.player?.faction?.name || "Faction"} Foundation Pack`
      }
    : null;
  return {
    envelopeVersion: MATCH_COMPLETION_ENVELOPE_VERSION,
    matchId: record?.matchId || null,
    match: publicMatch,
    perspective,
    perspectives,
    result: {
      playerNum: playerNum == null ? null : Number(playerNum),
      outcome: perspective?.outcome || "unknown",
      winnerPlayerNum: perspective?.winnerPlayerNum ?? null
    },
    campaign: record?.campaign ? {
      factionId: record.campaign.factionId,
      chapterId: record.campaign.chapterId,
      title: record.campaign.title,
      image: record.campaign.image || null,
      outcome: consequence?.campaign?.outcome || "not-cleared",
      clearType: consequence?.campaign?.clearType || null,
      firstClear: consequence?.campaign?.firstClear === true,
      repeatClear: consequence?.campaign?.firstClear === false,
      nextMission
    } : null,
    season: record?.season ? {
      ...clone(record.season),
      result: consequence?.season?.result || perspective?.outcome || "unknown",
      seriesResult: consequence?.season?.seriesResult || null,
      pointsDelta: Number(consequence?.season?.pointsDelta || 0),
      record: clone(consequence?.season?.record || null),
      rank: consequence?.season?.rank || null
    } : null,
    event: consequence?.event ? clone(consequence.event) : null,
    rewards: {
      boosterCreditDelta,
      campaignPack,
      boosterCreditBreakdown: clone(consequence?.boosterCreditBreakdown || null),
      weeklyActivity: clone(consequence?.weeklyActivity || null),
      goldDelta: Number(consequence?.goldDelta || 0),
      dailyQuestsCompleted: clone(consequence?.dailyQuestsCompleted || []),
      reason: consequence?.boosterCreditReason || null,
      cardStylesUnlocked: clone(consequence?.cardStylesUnlocked || []),
      achievementsUnlocked: clone(consequence?.achievementsUnlocked || []),
      cosmeticsUnlocked: clone(consequence?.cosmeticsUnlocked || [])
    },
    progression: {
      campaign: clone(progression.campaign || null),
      accountTotals: account ? {
        gamesPlayed: Number(account.stats?.gamesPlayed || 0),
        gamesWon: Number(account.stats?.gamesWon || 0),
        gamesLost: Number(account.stats?.gamesLost || 0),
        gamesDrawn: Number(account.stats?.gamesDrawn || 0),
        packCredits: Number(account.stats?.collection?.packCredits || 0)
      } : null
    },
    recap: buildPlayerRecap(record, playerNum),
    createdAt: record?.completedAt || new Date().toISOString()
  };
}

function createFinalizeCompletedMatch({
  findMatchRecord,
  findDeferredMatchRecord = findMatchRecord,
  findDeferredSettlement = null,
  readPreferredSettlement = null,
  persistDeferredSettlement = null,
  persistMatchRecord,
  applyAccountConsequence,
  prepareAccountConsequence = null,
  recoverFinalizedConsequences = async () => {},
  onFinalized = async () => {},
  buildEnvelope = buildCompletionEnvelope,
  buildNextMission = () => null,
  now = () => new Date().toISOString()
}) {
  const inFlight = new Map();
  const unconfirmedSettlements = new Map();
  const supportsDeferredRankedMatch = Boolean(findDeferredSettlement && readPreferredSettlement && persistDeferredSettlement && prepareAccountConsequence);

  function makePendingRecord(record) {
    return {
      ...clone(record),
      completion: { status: "pending", envelopeVersion: MATCH_COMPLETION_ENVELOPE_VERSION, startedAt: now() }
    };
  }

  async function prepareFinalRecord(pending, accountConsequences, prepared) {
    const appliedConsequences = [];
    const appliedAccounts = new Map();
    const accountApplications = [];
    for (const [index, consequence] of accountConsequences.entries()) {
      const applied = prepareAccountConsequence ? prepared[index] : await applyAccountConsequence(consequence);
      if (applied?.account) appliedAccounts.set(consequence.accountId, applied.account);
      const { account: _accountProjection, nextStats: _nextStats, ...consequenceFacts } = applied || {};
      accountApplications.push({
        accountId: consequence.accountId,
        result: consequence.result,
        context: clone(consequence.context || {}),
        consequence: clone(consequenceFacts),
        nextStats: clone(applied?.nextStats || null)
      });
      const campaign = consequence.campaign || consequence.context?.campaign || null;
      const nextMission = campaign ? await buildNextMission({
        account: applied?.account || consequence.account,
        factionId: campaign.factionId,
        chapterId: campaign.chapterId,
        result: consequence.result,
        ...(pending.campaign?.setup ? { setup: clone(pending.campaign.setup) } : {})
      }) : null;
      appliedConsequences.push({
        accountId: consequence.accountId,
        playerNum: consequence.playerNum,
        result: consequence.result,
        boosterCreditDelta: Number(applied?.boosterCreditDelta || consequence.boosterCreditDelta || 0),
        boosterCreditReason: applied?.boosterCreditReason || consequence.boosterCreditReason || null,
        boosterCreditBreakdown: clone(applied?.boosterCreditBreakdown || consequence.boosterCreditBreakdown || null),
        weeklyActivity: clone(applied?.weeklyActivity || consequence.weeklyActivity || null),
        goldDelta: Number(applied?.goldDelta || consequence.goldDelta || 0),
        dailyQuestsCompleted: clone(applied?.dailyQuestsCompleted || consequence.dailyQuestsCompleted || []),
        campaign: applied?.campaign || campaign,
        season: clone(applied?.season || null),
        event: clone(applied?.event || null),
        cardStylesUnlocked: clone(applied?.cardStylesUnlocked || []),
        achievementsUnlocked: clone(applied?.achievementsUnlocked || []),
        cosmeticsUnlocked: clone(applied?.cosmeticsUnlocked || []),
        progression: clone(applied?.progression || null),
        nextMission,
        receiptKey: receiptKey(pending.matchId, consequence.accountId)
      });
    }
    const finalized = {
      ...pending,
      completion: { ...pending.completion, status: "finalized", finalizedAt: now(), consequences: appliedConsequences }
    };
    return { finalized, accountApplications, appliedAccounts };
  }

  async function commitDeferredSettlement({ finalized, accountApplications }, previousError = null) {
    const { matchId } = finalized;
    let committed;
    try {
      committed = await persistDeferredSettlement(finalized, { accountApplications });
    } catch (error) {
      // The account revision trigger aborts the entire SQL transaction. After
      // any less certain result, keep the proposal for an exact retry.
      if (!previousError && isAccountRevisionConflict(error)) throw error;
      unconfirmedSettlements.set(matchId, { finalized, accountApplications, error });
      const observed = await readPreferredSettlement(matchId);
      if (!observed?.available || observed.record?.completion?.status !== "finalized") {
        // The same account revisions guard both attempts. A definitive stale
        // revision with no committed match also rules out the original payload.
        if (previousError && error?.code === "PT409" && observed?.available && !observed.record) {
          unconfirmedSettlements.delete(matchId);
        }
        throw error;
      }
      unconfirmedSettlements.delete(matchId);
      return observed.record;
    }
    if (!committed && previousError) throw previousError;
    unconfirmedSettlements.delete(matchId);
    return committed;
  }

  function readDeferredRankedMatch(matchId, accountConsequences) {
    return Promise.allSettled([
      (async () => findDeferredSettlement(matchId))(),
      ...accountConsequences.map(async (consequence) => prepareAccountConsequence(consequence, { includeAccountProjection: false }))
    ]);
  }

  async function prepareDeferredRankedMatch({ record, consequences = [] }) {
    const matchId = record?.matchId;
    if (!supportsDeferredRankedMatch || !matchId || unconfirmedSettlements.has(matchId)) return null;

    try {
      const accountConsequences = structuredClone(consequences.filter((consequence) => consequence?.accountId));
      if (!hasTwoDistinctAccounts(accountConsequences)) return null;
      const reads = await readDeferredRankedMatch(matchId, accountConsequences);
      const [lookup, ...preparations] = reads;
      if (lookup.status === "rejected") return null;
      const { preferred, archived } = lookup.value;
      if (!preferred?.available || preferred.record || archived) return null;
      if (preparations.some(({ status, value }) => status !== "fulfilled" || !value?.nextStats || value.alreadyApplied)) return null;
      const revisionProtected = preparations.every(({ value: { nextStats } }) => Number.isSafeInteger(nextStats._accountRevision)
        && nextStats._accountRevision >= 0);
      return { matchId, accountConsequences, reads, revisionProtected };
    } catch {
      // This is opportunistic. A failed checkpoint can discard the preparation
      // and a successful checkpoint can fall back to the ordinary reads.
      return null;
    }
  }

  async function settleDeferredRankedMatch({ record, consequences = [], prepared = null, uninterruptedPreparation = false }) {
    if (!record?.matchId) throw new Error("A match ID is required for ranked settlement.");
    if (!supportsDeferredRankedMatch) return null;

    const unresolved = unconfirmedSettlements.get(record.matchId);
    if (unresolved) {
      const observed = await readPreferredSettlement(record.matchId);
      if (!observed?.available) throw unresolved.error;
      if (observed.record?.completion?.status === "finalized") {
        unconfirmedSettlements.delete(record.matchId);
        return observed.record;
      }
      if (observed.record) throw unresolved.error;
      return commitDeferredSettlement(unresolved, unresolved.error);
    }

    const accountConsequences = consequences.filter((consequence) => consequence?.accountId);
    const speculative = prepared ? await Promise.resolve(prepared).catch(() => null) : null;
    // Accounts without a revision require the writer's uninterrupted handoff
    // from the terminal checkpoint. Otherwise the account reads must be fresh.
    if (speculative?.matchId === record.matchId && (speculative.revisionProtected || uninterruptedPreparation === true)
      && isDeepStrictEqual(speculative.accountConsequences, accountConsequences)) {
      try {
        return await settleDeferredRankedReads(record, accountConsequences, speculative.reads);
      } catch (error) {
        // The speculative snapshot may be stale. A known aborted transaction
        // can be rebuilt from fresh reads. An uncertain write must be recovered
        // using the original proposal and must never be recomputed here.
        if (!isAccountRevisionConflict(error) || unconfirmedSettlements.has(record.matchId)) throw error;
      }
    }
    const reads = await readDeferredRankedMatch(record.matchId, accountConsequences);
    return settleDeferredRankedReads(record, accountConsequences, reads);
  }

  async function settleDeferredRankedReads(record, accountConsequences, [lookup, ...preparations]) {
    if (lookup.status === "rejected") throw lookup.reason;
    const { preferred, archived } = lookup.value;
    if (!preferred?.available) return null;
    const stored = preferred.record;
    const archivedRecord = archived?.record || archived;
    if (stored?.completion?.status === "finalized") {
      if (archivedRecord && !isDeepStrictEqual(stored, archivedRecord)) {
        throw new Error("The ranked settlement conflicts with the verified match archive.");
      }
      return stored;
    }
    // Existing archive-only or provisional results belong to the older
    // settlement order. Use its recovery path instead of recomputing them.
    if (stored || archivedRecord) return null;

    const failure = preparations.find((result) => result.status === "rejected");
    if (failure) throw failure.reason;
    const prepared = preparations.map((result) => result.value);
    if (!hasTwoDistinctAccounts(accountConsequences)
      || prepared.some((consequence) => !consequence?.nextStats || consequence.alreadyApplied)) return null;
    const proposal = await prepareFinalRecord(makePendingRecord(record), accountConsequences, prepared);
    return commitDeferredSettlement(proposal);
  }

  async function finalizeCompletedMatch({ record, consequences = [], playerNum = 1, durableTerminalIntent = false }) {
    if (!record?.matchId) throw new Error("A match ID is required to finalize a completed match.");
    const findExisting = durableTerminalIntent ? findDeferredMatchRecord : findMatchRecord;
    const existing = await findExisting(record.matchId);
    if (existing?.completion?.status === "finalized") {
      // The immutable object/index can succeed before a database/account
      // application. Re-run the receipt-guarded applications so a retry after
      // process replacement reconciles that partial state without duplicating
      // rewards or season points.
      await recoverFinalizedConsequences({ record: existing, consequences });
      if (durableTerminalIntent) {
        // The archive may have committed just before the final SQL transaction
        // failed. Restore its event rows from the exact finalized record after
        // recovering accounts through their existing receipt checks.
        await persistMatchRecord(existing, { durableTerminalIntent });
      }
      await onFinalized(existing);
      const existingConsequence = existing.completion.consequences?.find((entry) => Number(entry.playerNum) === Number(playerNum)) || existing.completion.consequences?.[0] || null;
      return {
        alreadyFinalized: true,
        record: existing,
        envelope: buildEnvelope({
          record: existing,
          playerNum,
          consequence: existingConsequence,
          account: null,
          nextMission: existingConsequence?.nextMission || null
        })
      };
    }

    if (inFlight.has(record.matchId)) return inFlight.get(record.matchId);
    const operation = (async () => {
      const pending = makePendingRecord(record);
      const accountConsequences = consequences.filter((consequence) => consequence?.accountId);
      const persistPending = () => durableTerminalIntent
        ? persistMatchRecord(pending, { durableTerminalIntent })
        : persistMatchRecord(pending);
      let prepared = [];
      if (prepareAccountConsequence && accountConsequences.length) {
        // Preparation reads account state only. The pending write and both
        // reads can overlap, but finalization must wait for all of them.
        const settled = await Promise.allSettled([
          persistPending(),
          ...accountConsequences.map(async consequence => prepareAccountConsequence(consequence))
        ]);
        const failure = settled.find((result) => result.status === "rejected");
        if (failure) throw failure.reason;
        prepared = settled.slice(1).map((result) => result.value);
      } else {
        await persistPending();
      }

      const { finalized, accountApplications, appliedAccounts } = await prepareFinalRecord(pending, accountConsequences, prepared);
      await persistMatchRecord(finalized, {
        accountApplications,
        ...(durableTerminalIntent ? { durableTerminalIntent } : {})
      });
      await onFinalized(finalized);
      const appliedConsequences = finalized.completion.consequences;
      const playerConsequence = appliedConsequences.find((entry) => Number(entry.playerNum) === Number(playerNum)) || appliedConsequences[0] || null;
      return {
        alreadyFinalized: false,
        record: finalized,
        envelope: buildEnvelope({
          record: finalized,
          playerNum,
          consequence: playerConsequence,
          account: playerConsequence ? appliedAccounts.get(playerConsequence.accountId) || null : null,
          nextMission: playerConsequence?.nextMission || null
        })
      };
    })();
    inFlight.set(record.matchId, operation);
    try {
      return await operation;
    } finally {
      inFlight.delete(record.matchId);
    }
  }

  return { finalizeCompletedMatch, prepareDeferredRankedMatch, settleDeferredRankedMatch, receiptKey, envelopeVersion: MATCH_COMPLETION_ENVELOPE_VERSION };
}

module.exports = {
  MATCH_COMPLETION_ENVELOPE_VERSION,
  buildCompletionEnvelope,
  buildPlayerRecap,
  createFinalizeCompletedMatch,
  receiptKey
};
