const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), http = require("node:http");
const { fork } = require("node:child_process"), { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");
const { io } = require("socket.io-client"), { PGlite } = require("@electric-sql/pglite");

function event(socket, name, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.off(name, receive); reject(new Error(`Timeout: ${name}`)); }, 20000);
    function receive(value) { if (!predicate(value)) return; clearTimeout(timer); socket.off(name, receive); resolve(value); }
    socket.on(name, receive);
  });
}

test("acknowledged game, draft and purchased entitlements survive an ungraceful process replacement with a fresh filesystem", { timeout: 90000 }, async t => {
  const db = new PGlite(), dirs = [], children = [], sockets = [];
  let failWrites = false, holdCommit = null, roomCommitAttempts = 0;
  let holdLeaderboard = null, onLeaderboardQuery;
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  await db.exec(fs.readFileSync(path.join(__dirname, "../../supabase/migrations/20261029211614_authoritative_runtime_state.sql"), "utf8"));
  // Seed an actual isolated claim and purchase, not a hand-written balance.
  const para = require("../paraLeague"), { hash } = require("../authoredContent"), { createHmac, randomUUID } = require("node:crypto");
  const accountAuthSecret = "isolated-remote-room-test-secret";
  const rankedAccount = { id: randomUUID(), name: "Ranked Fixture", stats: {
    privateIdentity: { authVersion: 2 },
    rankedGamesWon: 2,
    seasons: { "season-zero": { gamesPlayed: 2, wins: 2, points: 6 } }
  } };
  const leaderboardToken = (av) => {
    const iat = Date.now();
    const payload = Buffer.from(JSON.stringify({ id: rankedAccount.id, name: rankedAccount.name, av, iat, exp: iat + 60000 })).toString("base64url");
    return payload + "." + createHmac("sha256", accountAuthSecret).update(payload).digest("base64url");
  };
  const configuration = para.seedSeasonZero(), window = { startsAt: "2026-01-01T00:00:00.000Z", endsAt: "2027-01-01T00:00:00.000Z" };
  Object.assign(configuration.seasons[0], window, { status: "active", goldBudget: 1000 });
  configuration.events.forEach(e => Object.assign(e, window, { status: "scheduled", registrationOpensAt: window.startsAt, registrationClosesAt: window.endsAt }));
  configuration.awards = [{ ...para.newDefinition("awards"), id: "welcome", name: "Fixture", seasonId: configuration.seasons[0].id, status: "active", condition: "welcome", amount: 500, minimumOccurrences: 1, claimLimit: 1, ...window }];
  configuration.entitlements = [{ ...para.newDefinition("entitlements"), id: "analysis-access", name: "Analysis", category: "analytics", provenance: "commercial", fulfillment: "available", asset: require("../digitalDelivery").ANALYSIS, rightsReference: "First-party calculation" }];
  configuration.products = [{ ...para.newDefinition("products"), id: "analysis", name: "Analysis", category: "analytics", status: "active", entitlements: ["analysis-access"], pricing: "gold", goldPrice: 300, ...window }];
  const ledger = require("../goldEconomy").createGoldEconomy({ filename: ":memory:", publication: { published: () => ({ id: hash(configuration), snapshot: { paraLeague: configuration } }) }, now: () => "2026-10-12T12:00:00.000Z" });
  const account = { id: "recovery-fixture", createdAt: window.startsAt };
  ledger.claim(account, { key: randomUUID(), awardId: "welcome" });
  const quote = ledger.quote(account, { key: randomUUID(), productId: "analysis" });
  ledger.purchase(account, { key: randomUUID(), quoteId: quote.id });
  assert.equal(ledger.wallet(account).gold, 200);
  assert.equal(ledger.accountGrants(account.id).length, 1);
  const gold = ledger.persistence.snapshot(), expectedOperationalHash = hash(gold);
  ledger.close();
  const contract = require("../remoteOperationalStore").CONTRACT;
  await db.query("select public.commit_gauntlet_runtime($1,$2,$3,$4,$5)", ["operational-systems", 0, randomUUID(), contract, { schemaVersion: contract, stores: { gold } }]);
  const api = http.createServer(async (req, res) => {
    try {
      const requestUrl = new URL(req.url, "http://fixture");
      const selected = requestUrl.searchParams.get("select")?.split(",") || [];
      let result;
      if (req.url.startsWith("/rest/v1/gauntlet_runtime_states?")) result = (await db.query("select revision::int,contract,state,updated_at from public.gauntlet_runtime_states where id=$1", [new URL(req.url, "http://fixture").searchParams.get("id").slice(3)])).rows;
      else if (requestUrl.pathname === "/rest/v1/gauntlet_accounts" && selected.includes("stats->seasons")) {
        onLeaderboardQuery?.();
        if (holdLeaderboard) await holdLeaderboard;
        result = [Object.fromEntries(selected.map((selection) => {
          const keys = selection.split("->");
          return [keys.at(-1), keys.reduce((value, key) => value?.[key], rankedAccount) ?? null];
        }))];
      } else if (req.url === "/rest/v1/rpc/commit_gauntlet_runtime") {
        let text = ""; for await (const chunk of req) text += chunk;
        const p = JSON.parse(text);
        if (p.p_id === "active-rooms") roomCommitAttempts++;
        if (failWrites) throw new Error("isolated database outage");
        if (holdCommit) await holdCommit;
        result = (await db.query("select public.commit_gauntlet_runtime($1,$2,$3,$4,$5) result", [p.p_id,p.p_expected_revision,p.p_request_id,p.p_contract,p.p_state])).rows[0].result;
      } else { res.writeHead(404); res.end(JSON.stringify({ message: "Unused test API" })); return; }
      res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(result));
    } catch (error) { res.writeHead(503); res.end(JSON.stringify({ message: error.message, code: error.code })); }
  });
  await new Promise(resolve => api.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    sockets.forEach(socket => socket.disconnect());
    for (const child of children) if (child.exitCode == null && child.signalCode == null) { const closed = once(child, "exit"); child.kill("SIGKILL"); await closed; }
    await new Promise(resolve => api.close(resolve)); await db.close();
    for (const dir of dirs) { assert.equal(path.dirname(dir), os.tmpdir()); assert.ok(path.basename(dir).startsWith("gauntlet-remote-")); fs.rmSync(dir, { recursive: true, force: true }); }
  });
  async function start() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gauntlet-remote-")); dirs.push(dir);
    const env = { ...process.env, NODE_ENV: "test", GAUNTLET_ROOM_STATE_PROVIDER: "supabase", SUPABASE_URL: `http://127.0.0.1:${api.address().port}`, SUPABASE_SERVICE_ROLE_KEY: "isolated-fixture", SUPABASE_SECRET_KEY: "", GAUNTLET_CONTENT_PROVIDER: "file", GAUNTLET_PRIVATE_AUTHORING_PROVIDER: "", GAUNTLET_RUNTIME_BACKUPS: "", GAUNTLET_RUNTIME_DATA_DIR: "", GAUNTLET_REQUIRE_DURABLE_STORAGE: "false", GAUNTLET_ECONOMY_DATA_DIR: "", GAUNTLET_PARA_DATA_DIR: "", ACCOUNT_AUTH_SECRET: accountAuthSecret };
    env.GAUNTLET_OPERATIONAL_PROVIDER = "supabase";
    env.GAUNTLET_ECONOMY_DATA_DIR = path.join(dir, "disposable-economy");
    for (const [key, file] of Object.entries({ ACCOUNT_DATA_FILE: "accounts.json", MATCH_DATA_FILE: "matches.json", ROOM_STATE_DATA_FILE: "rooms.json", FACTION_STATS_DATA_FILE: "factions.json", GAUNTLET_CONTENT_DATA_DIR: "content" })) env[key] = path.join(dir, file);
    const child = fork(path.join(__dirname, "fixtures/remote-room-process.cjs"), [], { env, stdio: ["ignore", "pipe", "pipe", "ipc"] }); children.push(child);
    let logs = ""; child.stderr.on("data", data => { logs += data; }); child.stdout.resume();
    const [message] = await Promise.race([once(child, "message"), once(child, "exit").then(() => { throw new Error(logs); })]);
    if (message.error) throw new Error(message.error);
    assert.equal(message.operationalHash, expectedOperationalHash, "Production startup restores the complete ledger before listening");
    return { child, url: `http://127.0.0.1:${message.port}` };
  }
  async function connect(url) {
    const socket = io(url, { autoConnect: false, reconnection: false, transports: ["websocket"] }); sockets.push(socket);
    const connected = event(socket, "connect"); socket.connect(); await connected; return socket;
  }
  const first = await start(), player = await connect(first.url), drafter = await connect(first.url);
  let release; holdCommit = new Promise(resolve => { release = resolve; });
  let sawAssignment = false; player.once("assign", () => { sawAssignment = true; });
  const assigned = event(player, "assign"), stateEvent = event(player, "state");
  player.emit("createAiTutorialRoom", { guestName: "Recovery Player", mode: "basic" });
  await new Promise(resolve => setTimeout(resolve, 250)); assert.equal(sawAssignment, false, "No room identity or state escapes before commit");
  release(); holdCommit = null;
  const seat = await assigned; await stateEvent;
  const draftSeatPromise = event(drafter, "assign"), draftPromise = event(drafter, "draftState");
  assert.equal((await drafter.timeout(20000).emitWithAck("createBotDraftRoom", { guestName: "Recovery Drafter" })).ok, true);
  const draftSeat = await draftSeatPromise; let draft = await draftPromise;
  const picked = event(drafter, "draftState", value => value.myPool.length === 1);
  assert.equal((await drafter.timeout(20000).emitWithAck("draftPick", { cardCopyId: draft.myCurrentPack.cards[0].draftCopyId })).ok, true);
  draft = await picked;
  const committed = (await db.query("select state from public.gauntlet_runtime_states where id='active-rooms'")).rows[0].state;
  const gameBefore = committed.rooms.find(room => room.roomCode === seat.roomCode).game;
  assert.ok(gameBefore.serverLeagueEvidence.length > 0, "Room checkpoints retain match evidence");
  assert.ok(gameBefore.serverPublicReplayFrames.length > 0, "Room checkpoints retain replay frames");
  const exited = once(first.child, "exit"); first.child.kill("SIGKILL"); await exited;
  const second = await start(), returned = await connect(second.url), draftReturned = await connect(second.url);
  const recoveredGame = event(returned, "state"); returned.emit("reconnectToRoom", seat);
  const game = await recoveredGame;
  assert.equal(Object.hasOwn(game, "serverLeagueEvidence"), false);
  assert.equal(Object.hasOwn(game, "serverPublicReplayFrames"), false);
  assert.equal(game.matchId, gameBefore.matchId); assert.equal(game.turn, gameBefore.turn);
  assert.deepEqual(game.players[1].hand, gameBefore.players[1].hand);
  assert.deepEqual(game.players[2].hand, [], "Recovery projection never exposes the opponent hand");
  const recoveredDraft = event(draftReturned, "draftState"); draftReturned.emit("reconnectToRoom", draftSeat);
  const restored = await recoveredDraft;
  assert.deepEqual(restored.myPool, draft.myPool); assert.deepEqual(restored.myCurrentPack, draft.myCurrentPack);
  async function readCheckpoint() {
    return (await db.query("select revision::int, state from public.gauntlet_runtime_states where id='active-rooms'")).rows[0];
  }
  const seatedRoom = checkpoint => checkpoint.state.rooms.find(room => room.roomCode === seat.roomCode);
  let checkpoint = await readCheckpoint();
  const idleDeadline = Date.now() + 15000;
  while (seatedRoom(checkpoint).aiMoveDueAt && Date.now() < idleDeadline) {
    await delay(50);
    checkpoint = await readCheckpoint();
  }
  assert.equal(seatedRoom(checkpoint).aiMoveDueAt, undefined, "The tutorial AI is idle before measuring resync writes");

  // Store a rejected command receipt without making a move or starting the AI.
  const commandId = "remote-resync-stale-command";
  const envelope = {
    commandId,
    baseRevision: seatedRoom(checkpoint).game.revision - 1,
    command: { type: "passPriority" }
  };
  const leaderboardStarted = new Promise(resolve => { onLeaderboardQuery = resolve; });
  let releaseLeaderboard;
  holdLeaderboard = new Promise(resolve => { releaseLeaderboard = resolve; });
  const leaderboardUrl = second.url + "/api/leaderboard";
  const leaderboardResponse = fetch(leaderboardUrl, {
    headers: { Authorization: "Bearer " + leaderboardToken(2) },
    signal: AbortSignal.timeout(25000)
  });
  let receipt;
  try {
    await Promise.race([leaderboardStarted, leaderboardResponse.then(response => {
      assert.fail("The slow leaderboard query returned early with status " + response.status);
    })]);
    // This fresh rejection must checkpoint its receipt while the HTTP read waits.
    receipt = await returned.timeout(20000).emitWithAck("duelCommand", envelope);
  } finally {
    releaseLeaderboard();
    holdLeaderboard = null;
  }
  assert.equal(receipt.rejection?.code, "STALE_REVISION");
  const standingsResponse = await leaderboardResponse;
  assert.equal(standingsResponse.status, 200);
  const standings = await standingsResponse.json();
  assert.equal(standings.playerStanding.accountId, rankedAccount.id);
  assert.equal(standings.playerStanding.points, 6);
  assert.equal(standings.lifetimeLeaderboard[0].wins, 2);
  const staleSession = await fetch(leaderboardUrl, { headers: { Authorization: "Bearer " + leaderboardToken(1) } });
  assert.equal((await staleSession.json()).playerStanding, null);
  const beforeResync = await readCheckpoint();
  const persistedRoom = seatedRoom(beforeResync);
  assert.deepEqual(persistedRoom.duelCommandResults[commandId].result, receipt);
  const commitsBeforeResync = roomCommitAttempts;
  for (let index = 0; index < 2; index++) {
    await delay(10);
    assert.deepEqual(await returned.timeout(20000).emitWithAck("duelCommand", envelope), receipt);
  }
  assert.equal(roomCommitAttempts, commitsBeforeResync, "Exact command replay must not submit a durable commit");
  assert.deepEqual(await readCheckpoint(), beforeResync, "Exact command replay must leave persisted room activity and revision unchanged");

  for (let index = 0; index < 2; index++) {
    await delay(10);
    const pushedState = event(returned, "state");
    const resync = await returned.timeout(20000).emitWithAck("requestMatchState", { commandId });
    assert.equal(resync.accepted, true);
    assert.equal(resync.revision, persistedRoom.game.revision);
    assert.equal(resync.snapshotSequence, persistedRoom.game.snapshotSequence);
    assert.equal(resync.snapshot.matchId, persistedRoom.game.matchId);
    assert.deepEqual(resync.snapshot.players[1].hand, persistedRoom.game.players[1].hand);
    assert.deepEqual(resync.snapshot.players[2].hand, []);
    assert.deepEqual(resync.snapshot, await pushedState);
    assert.deepEqual(resync.commandResult, receipt);
  }
  assert.equal(roomCommitAttempts, commitsBeforeResync, "Resync must not submit a durable commit");
  assert.deepEqual(await readCheckpoint(), beforeResync, "Resync must leave the persisted revision and snapshot unchanged");

  failWrites = true;
  const denied = await draftReturned.timeout(20000).emitWithAck("draftPick", { cardCopyId: restored.myCurrentPack.cards[0].draftCopyId });
  assert.equal(denied.ok, false); assert.equal(denied.rejection.code, "RUNTIME_UNAVAILABLE");
  const persisted = (await db.query("select state from public.gauntlet_runtime_states where id='active-rooms'")).rows[0].state;
  assert.equal(persisted.rooms.find(room => room.roomCode === draftSeat.roomCode).draft.draftedPools[1].length, 1);
  const operations = (await db.query("select state from public.gauntlet_runtime_states where id='operational-systems'")).rows[0].state;
  assert.equal(hash(operations.stores.gold), expectedOperationalHash, "Room recovery and failed commands preserve balances, grants and purchase receipts");
});
