const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildCompletionEnvelope,
  createFinalizeCompletedMatch,
  receiptKey
} = require("../matchCompletion");

function makeRecord(matchId, chapterId = "first-march") {
  return {
    recordVersion: 2,
    matchId,
    mode: "campaign",
    completedAt: "2026-08-05T12:00:00.000Z",
    winnerPlayerNum: 1,
    turnCount: 8,
    participants: [
      { playerNum: 1, accountId: "account-1", displayName: "Commander", result: "win", finalLife: 12, faction: { id: "rumin", name: "Rumin" } },
      { playerNum: 2, accountId: null, displayName: "The Brass Regent", result: "loss", finalLife: -1, faction: { id: "rumin", name: "Rumin" } }
    ],
    campaign: { factionId: "rumin", chapterId, title: "The First March", image: "/assets/gauntlet/campaigns/rumin/01-brothers-of-destiny.webp" },
    auditEvents: [{ publicPayload: { message: "Player 1 wins the game." } }],
    notableMoments: { largestAttack: null }
  };
}

function makeHarness({ failPersist = false, failConsequence = false } = {}) {
  const records = new Map();
  const receipts = new Map();
  const accounts = new Map([["account-1", { id: "account-1", stats: { gamesPlayed: 0, collection: { packCredits: 0 }, progression: { campaign: {} } } }]]);
  let persistCalls = 0;
  let consequenceCalls = 0;
  const service = createFinalizeCompletedMatch({
    findMatchRecord: async (matchId) => records.get(matchId) || null,
    persistMatchRecord: async (record) => {
      persistCalls += 1;
      if (failPersist) throw new Error("record write failed");
      records.set(record.matchId, structuredClone(record));
    },
    applyAccountConsequence: async (consequence) => {
      consequenceCalls += 1;
      if (failConsequence) throw new Error("account write failed");
      const key = receiptKey(consequence.matchId || "match", consequence.accountId);
      const account = accounts.get(consequence.accountId);
      if (!account) throw new Error("account missing");
      if (receipts.has(key)) return receipts.get(key);
      const facts = {
        result: consequence.result,
        boosterCreditDelta: consequence.result === "win" ? 1 : 0,
        boosterCreditReason: "campaign_first_clear",
        boosterCreditBreakdown: consequence.result === "win"
          ? { completedGame: 0, weeklyActivity: 0, campaignFirstClear: 1, eventMilestone: 0 }
          : { completedGame: 0, weeklyActivity: 0, campaignFirstClear: 0, eventMilestone: 0 },
        weeklyActivity: { weekId: "2026-08-03", gamesPlayed: 1, bonusPackCredits: 0, bonusAwarded: 0, tiers: [] },
        goldDelta: consequence.result === "win" ? 500 : 0,
        dailyQuestsCompleted: consequence.result === "win" ? [{ id: "win-one", name: "Claim Victory", gold: 500 }] : [],
        campaign: consequence.result === "win" ? { outcome: "cleared", firstClear: true, clearType: "first-clear" } : { outcome: "not-cleared", firstClear: false },
        progression: { campaign: { rumin: [consequence.context.campaign.chapterId] } },
        achievementsUnlocked: [{ id: "first-campaign-clear" }],
        cosmeticsUnlocked: [{ bucket: "titles", id: "campaigner" }],
        account: { ...account, stats: { ...account.stats, gamesPlayed: 1, gamesWon: 1, collection: { packCredits: 1 }, progression: { campaign: { rumin: [consequence.context.campaign.chapterId] } } } }
      };
      receipts.set(key, facts);
      return facts;
    },
    buildNextMission: async () => ({ status: "available", factionId: "rumin", chapterId: "second-march", title: "The Second March" })
  });
  return { service, records, receipts, accounts, get persistCalls() { return persistCalls; }, get consequenceCalls() { return consequenceCalls; } };
}

test("finalizes a campaign victory once and returns the durable completion envelope", async () => {
  const harness = makeHarness();
  const record = makeRecord("match-1");
  const consequence = { matchId: record.matchId, accountId: "account-1", playerNum: 1, result: "win", context: { campaign: record.campaign } };

  const first = await harness.service.finalizeCompletedMatch({ record, consequences: [consequence] });
  const retry = await harness.service.finalizeCompletedMatch({ record, consequences: [consequence] });

  assert.equal(first.envelope.matchId, "match-1");
  assert.equal(first.envelope.campaign.firstClear, true);
  assert.equal(first.envelope.campaign.image, "/assets/gauntlet/campaigns/rumin/01-brothers-of-destiny.webp");
  assert.equal(first.envelope.rewards.boosterCreditDelta, 1);
  assert.equal(first.envelope.rewards.boosterCreditBreakdown.campaignFirstClear, 1);
  assert.equal(first.envelope.rewards.weeklyActivity.gamesPlayed, 1);
  assert.deepEqual(first.envelope.rewards.campaignPack, {
    count: 1,
    packId: "rumin-foundation",
    name: "Rumin Foundation Pack"
  });
  assert.equal(first.envelope.rewards.goldDelta, 500);
  assert.deepEqual(first.envelope.rewards.dailyQuestsCompleted, [{ id: "win-one", name: "Claim Victory", gold: 500 }]);
  assert.equal(first.envelope.campaign.nextMission.chapterId, "second-march");
  assert.equal(retry.alreadyFinalized, true);
  assert.equal(harness.records.size, 1);
  assert.equal(harness.consequenceCalls, 1);
});

test("concurrent finalization shares one operation and cannot duplicate consequences", async () => {
  const harness = makeHarness();
  const record = makeRecord("match-concurrent");
  const consequence = { matchId: record.matchId, accountId: "account-1", playerNum: 1, result: "win", context: { campaign: record.campaign } };
  const results = await Promise.all([
    harness.service.finalizeCompletedMatch({ record, consequences: [consequence] }),
    harness.service.finalizeCompletedMatch({ record, consequences: [consequence] })
  ]);
  assert.equal(harness.consequenceCalls, 1);
  assert.equal(new Set(results.map((result) => result.envelope.matchId)).size, 1);
});

test("completion envelope projects seasonal consequence without replacing match facts", () => {
  const record = makeRecord("match-season");
  record.ranked = true;
  record.season = { seasonId: "season-zero", seasonCode: "S0", displayName: "Season Zero", format: "ranked-bo1" };
  const envelope = buildCompletionEnvelope({
    record,
    playerNum: 1,
    consequence: {
      season: {
        result: "win",
        seriesResult: "win",
        pointsDelta: 3,
        rank: 2,
        record: { gamesPlayed: 2, wins: 2, losses: 0, draws: 0, points: 6 }
      }
    }
  });
  assert.equal(envelope.match.season.seasonId, "season-zero");
  assert.equal(envelope.perspective.outcome, "win");
  assert.equal(envelope.season.pointsDelta, 3);
  assert.equal(envelope.season.record.points, 6);
  assert.equal(envelope.season.rank, 2);
});

test("a loss has no campaign clear or booster reward", async () => {
  const harness = makeHarness();
  const record = makeRecord("match-loss");
  record.winnerPlayerNum = 2;
  record.participants[0].result = "loss";
  record.participants[1].result = "win";
  const consequence = { matchId: record.matchId, accountId: "account-1", playerNum: 1, result: "loss", context: { campaign: record.campaign } };
  const result = await harness.service.finalizeCompletedMatch({ record, consequences: [consequence] });
  assert.equal(result.envelope.campaign.firstClear, false);
  assert.equal(result.envelope.rewards.boosterCreditDelta, 0);
});

test("durable ranked settlement restores the exact archived match and events after interruption", async () => {
  const record = { ...makeRecord("ranked-durable-recovery"), ranked: true };
  const writes = [];
  const consequences = [{ accountId: "account-1", playerNum: 1, result: "win" }];
  let archived = null, interrupted = true, recovered = false;
  const finalizer = createFinalizeCompletedMatch({
    findMatchRecord: () => assert.fail("Use the deferred settlement lookup"),
    findDeferredMatchRecord: async () => archived,
    applyAccountConsequence: () => assert.fail("Use prepared account consequences"),
    prepareAccountConsequence: async () => ({ nextStats: { gamesPlayed: 1 }, season: { points: 3 } }),
    async persistMatchRecord(candidate, options) {
      assert.equal(options.durableTerminalIntent, true);
      writes.push(candidate.completion.status);
      if (candidate.completion.status === "pending") return;
      if (interrupted) {
        archived = structuredClone(candidate);
        interrupted = false;
        throw new Error("Interrupted after immutable archive creation");
      }
      assert.equal(recovered, true);
      assert.deepEqual(candidate, archived);
      assert.equal(options.accountApplications, undefined, "Recovery already applies existing receipts");
    },
    async recoverFinalizedConsequences({ record: canonical, consequences: retryConsequences }) {
      assert.deepEqual(canonical, archived);
      assert.deepEqual(retryConsequences, consequences);
      recovered = true;
    }
  });
  const request = { record, consequences, durableTerminalIntent: true };
  await assert.rejects(finalizer.finalizeCompletedMatch(request), /Interrupted/);
  const retry = await finalizer.finalizeCompletedMatch(request);
  assert.deepEqual(writes, ["pending", "finalized", "finalized"]);
  assert.equal(retry.alreadyFinalized, true);
  assert.deepEqual(retry.record, archived);
});

test("a record failure prevents account consequences, and a consequence failure leaves no finalized envelope", async () => {
  const record = makeRecord("match-failure");
  const consequence = { matchId: record.matchId, accountId: "account-1", playerNum: 1, result: "win", context: { campaign: record.campaign } };
  const recordFailure = makeHarness({ failPersist: true });
  await assert.rejects(() => recordFailure.service.finalizeCompletedMatch({ record, consequences: [consequence] }));
  assert.equal(recordFailure.consequenceCalls, 0);

  const consequenceFailure = makeHarness({ failConsequence: true });
  await assert.rejects(() => consequenceFailure.service.finalizeCompletedMatch({ record, consequences: [consequence] }));
  assert.equal(consequenceFailure.records.get(record.matchId).completion.status, "pending");
});

test("prepares consequence facts, archives the finalized record, then commits applications", async () => {
  const calls = [];
  const records = new Map();
  const service = createFinalizeCompletedMatch({
    findMatchRecord: async (matchId) => records.get(matchId) || null,
    prepareAccountConsequence: async (consequence) => {
      calls.push("prepare-consequence");
      return {
        result: consequence.result,
        boosterCreditDelta: 1,
        campaign: { outcome: "cleared", firstClear: true, clearType: "first-clear" },
        progression: { campaign: { rumin: [consequence.context.campaign.chapterId] } },
        nextStats: { gamesPlayed: 1 }
      };
    },
    applyAccountConsequence: async () => { throw new Error("direct mutation must not run"); },
    persistMatchRecord: async (record, options = {}) => {
      if (record.completion.status === "pending") {
        calls.push("persist-pending");
      } else {
        calls.push("archive-final-record");
        assert.equal(options.accountApplications.length, 1);
        calls.push("commit-consequence");
      }
      records.set(record.matchId, structuredClone(record));
    }
  });
  const record = makeRecord("match-ordered");
  await service.finalizeCompletedMatch({
    record,
    consequences: [{ matchId: record.matchId, accountId: "account-1", playerNum: 1, result: "win", context: { campaign: record.campaign } }]
  });
  assert.deepEqual(calls, ["persist-pending", "prepare-consequence", "archive-final-record", "commit-consequence"]);
});

test("a retry reconciles receipt-guarded consequences after archive/index succeeded", async () => {
  const record = makeRecord("match-recovery");
  record.completion = {
    status: "finalized",
    finalizedAt: "2026-08-05T12:01:00.000Z",
    consequences: [{ accountId: "account-1", playerNum: 1, result: "win", receiptKey: "match-recovery:account-1" }]
  };
  let recoveryCalls = 0;
  const service = createFinalizeCompletedMatch({
    findMatchRecord: async () => record,
    persistMatchRecord: async () => { throw new Error("a finalized retry must not rewrite the immutable archive"); },
    applyAccountConsequence: async () => {},
    recoverFinalizedConsequences: async ({ consequences }) => {
      recoveryCalls += 1;
      assert.equal(consequences[0].accountId, "account-1");
    }
  });
  const result = await service.finalizeCompletedMatch({
    record,
    consequences: [{ accountId: "account-1", playerNum: 1, result: "win", context: { campaign: record.campaign } }]
  });
  assert.equal(result.alreadyFinalized, true);
  assert.equal(recoveryCalls, 1);
});

test("overlaps both ranked account preparations with the pending journal write", { timeout: 5000 }, async () => {
  const pendingWrite = Promise.withResolvers();
  const preparationsStarted = Promise.withResolvers();
  const preparedAccounts = [];
  const journal = [];
  const service = createFinalizeCompletedMatch({
    findMatchRecord: async () => null,
    persistMatchRecord: async (record, options) => {
      if (record.completion.status === "pending") {
        await pendingWrite.promise;
        journal.push("pending");
        return;
      }
      assert.deepEqual(options.accountApplications.map(entry => entry.accountId), ["first", "second"]);
      journal.push("finalized");
    },
    applyAccountConsequence: () => assert.fail("Preparations must not write account consequences"),
    prepareAccountConsequence: async ({ accountId }) => {
      preparedAccounts.push(accountId);
      if (preparedAccounts.length === 2) preparationsStarted.resolve();
      return { nextStats: { gamesPlayed: 1 } };
    }
  });
  const completion = service.finalizeCompletedMatch({
    record: makeRecord("parallel-ranked-completion", null),
    consequences: [
      { accountId: "first", playerNum: 1, result: "win" },
      { accountId: "second", playerNum: 2, result: "loss" }
    ]
  });

  try {
    await preparationsStarted.promise;
    assert.deepEqual(journal, [], "The journal write can still be running while both account reads begin");
  } finally {
    pendingWrite.resolve();
  }
  const finalized = await completion;
  assert.deepEqual(journal, ["pending", "finalized"]);
  assert.deepEqual(finalized.record.completion.consequences.map(entry => entry.result), ["win", "loss"]);
});
