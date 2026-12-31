const MATCH_COMPLETION_ENVELOPE_VERSION = "gauntlet.match-completion.v1";
const { projectMatchPerspective } = require("./matchRecords");

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function receiptKey(matchId, accountId) {
  return `${matchId}:${accountId}`;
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
      const pending = {
        ...clone(record),
        completion: {
          status: "pending",
          envelopeVersion: MATCH_COMPLETION_ENVELOPE_VERSION,
          startedAt: now()
        }
      };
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

      const appliedConsequences = [];
      const appliedAccounts = new Map();
      const accountApplications = [];
      for (const [index, consequence] of accountConsequences.entries()) {
        const applied = prepareAccountConsequence
          ? prepared[index]
          : await applyAccountConsequence(consequence);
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
          ...(record.campaign?.setup ? { setup: clone(record.campaign.setup) } : {})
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
          receiptKey: receiptKey(record.matchId, consequence.accountId)
        });
      }

      const finalized = {
        ...pending,
        completion: {
          ...pending.completion,
          status: "finalized",
          finalizedAt: now(),
          consequences: appliedConsequences
        }
      };
      await persistMatchRecord(finalized, {
        accountApplications,
        ...(durableTerminalIntent ? { durableTerminalIntent } : {})
      });
      await onFinalized(finalized);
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

  return { finalizeCompletedMatch, receiptKey, envelopeVersion: MATCH_COMPLETION_ENVELOPE_VERSION };
}

module.exports = {
  MATCH_COMPLETION_ENVELOPE_VERSION,
  buildCompletionEnvelope,
  buildPlayerRecap,
  createFinalizeCompletedMatch,
  receiptKey
};
