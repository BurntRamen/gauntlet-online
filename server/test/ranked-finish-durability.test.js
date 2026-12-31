const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");
const { io } = require("socket.io-client");

const migration = (name) => fs.readFileSync(path.join(__dirname, "../../supabase/migrations", name), "utf8");

function waitFor(socket, name, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(name, receive);
      reject(new Error(`Timed out waiting for ${name}`));
    }, 15000);
    timer.unref();
    function receive(value) {
      if (!predicate(value)) return;
      clearTimeout(timer);
      socket.off(name, receive);
      resolve(value);
    }
    socket.on(name, receive);
  });
}

function readBody(request) {
  return Array.fromAsync(request).then((chunks) => Buffer.concat(chunks));
}

test("ranked finish delivers committed season points while the rank read is still running", { timeout: 60000 }, async (t) => {
  const db = new PGlite();
  const terminalCommit = Promise.withResolvers();
  const releaseTerminalCommit = Promise.withResolvers();
  const archiveStarted = Promise.withResolvers();
  const releaseArchive = Promise.withResolvers();
  const settlementCommit = Promise.withResolvers();
  const releaseSettlementCommit = Promise.withResolvers();
  const liveRankRead = Promise.withResolvers();
  const releaseLiveRankRead = Promise.withResolvers();
  const standingsRead = Promise.withResolvers();
  const releaseStandingsRead = Promise.withResolvers();
  const archiveObjects = new Map();
  const sockets = [];
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "gauntlet-ranked-finish-"));
  let server;
  let persistedFinalizations = 0;
  let provisionalMatchWrites = 0;
  let provisionalEventWrites = 0;
  let liveRankReadStarted = false;
  let measureCompletionReads = false;
  let omitFinalizedRecord = false;
  let matchRecordReads = 0;
  let archiveIndexReads = 0;
  let archiveObjectReads = 0;
  const accountReads = [];
  let fixtureError;
  const fixtureFailed = Promise.withResolvers();

  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create table gauntlet_accounts (id uuid primary key, name text not null, name_key text not null,
      stats jsonb not null default '{}', created_at timestamptz default now(), last_seen_at timestamptz);
  `);
  await db.exec(migration("20261015032055_durable_match_and_private_authoring.sql"));
  await db.exec(migration("20261029211614_authoritative_runtime_state.sql"));
  await db.exec(migration("20261228002500_runtime_revision_conflict_status.sql"));

  const participants = [
    { id: randomUUID(), name: "Closing Rumin", factionId: "rumin" },
    { id: randomUUID(), name: "Closing Sheen", factionId: "sheen" }
  ];
  const outsider = { id: randomUUID(), name: "Unplayed Observer" };
  for (const account of [...participants, outsider]) {
    await db.query("insert into gauntlet_accounts (id, name, name_key) values ($1, $2, lower($2))", [account.id, account.name]);
  }

  async function tableRows(table, columns, id = null) {
    const query = id == null ? `select ${columns} from ${table}` : `select ${columns} from ${table} where id=$1`;
    return (await db.query(query, id == null ? [] : [id])).rows;
  }

  async function insertRows(table, rows, conflict = "") {
    // Only fixed test-table routes reach here. Column names come from their JSON projection.
    const columns = Object.keys(rows[0]);
    assert.ok(columns.every((name) => /^[a-z_][a-z_0-9]*$/.test(name)));
    const fields = columns.join(", ");
    await db.query(`insert into ${table} (${fields}) select ${fields} from jsonb_populate_recordset(null::${table}, $1) ${conflict}`, [JSON.stringify(rows)]);
  }

  const supabase = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      const { pathname, searchParams } = url;
      const method = request.method;
      const id = searchParams.get("id")?.slice(3);
      const select = searchParams.get("select");
      let data;

      if (pathname === "/rest/v1/gauntlet_runtime_states") {
        data = await tableRows("gauntlet_runtime_states", "revision::int, contract, state, updated_at", id);
      } else if (pathname === "/rest/v1/rpc/commit_gauntlet_runtime") {
        const input = JSON.parse(await readBody(request));
        if (input.p_state.rooms?.some((room) => room.pendingFinalization && room.game?.phase === "gameOver")) {
          terminalCommit.resolve();
          await releaseTerminalCommit.promise;
        }
        if (input.p_id === "active-rooms" && persistedFinalizations && input.p_state.rooms?.length === 0) {
          settlementCommit.resolve();
          await releaseSettlementCommit.promise;
        }
        const result = await db.query("select public.commit_gauntlet_runtime($1,$2,$3,$4,$5) as receipt", [
          input.p_id, input.p_expected_revision, input.p_request_id, input.p_contract, input.p_state
        ]);
        data = result.rows[0].receipt;
      } else if (pathname === "/rest/v1/gauntlet_accounts") {
        if (persistedFinalizations && !liveRankReadStarted && !id && select === "id,name,stats") {
          liveRankReadStarted = true;
          liveRankRead.resolve();
          await releaseLiveRankRead.promise;
        }
        if (measureCompletionReads) {
          accountReads.push({ id: id || null, select });
          if (!id && select === "id,name,stats") {
            standingsRead.resolve();
            await releaseStandingsRead.promise;
          }
        }
        data = await tableRows("gauntlet_accounts", "*", id);
      } else if (pathname === "/rest/v1/gauntlet_match_records") {
        if (method === "POST") {
          provisionalMatchWrites++;
          await insertRows("gauntlet_match_records", JSON.parse(await readBody(request)), "on conflict (id) do update set record=excluded.record");
        } else if (select === "id") {
          data = [];
        } else if (searchParams.has("participant_account_ids")) {
          const participant = searchParams.get("participant_account_ids").slice(4, -1);
          data = (await db.query("select record from gauntlet_match_records where $1=any(participant_account_ids)", [participant])).rows;
        } else {
          if (measureCompletionReads) matchRecordReads++;
          data = omitFinalizedRecord ? [] : await tableRows("gauntlet_match_records", "record", id);
        }
      } else if (pathname === "/rest/v1/gauntlet_match_events" && method === "POST") {
        provisionalEventWrites++;
        await insertRows("gauntlet_match_events", JSON.parse(await readBody(request)), "on conflict (match_id, sequence) do nothing");
      } else if (pathname === "/rest/v1/gauntlet_match_archive_index") {
        if (method === "POST") {
          await insertRows("gauntlet_match_archive_index", JSON.parse(await readBody(request)));
        } else if (searchParams.has("participant_account_ids")) {
          const participant = searchParams.get("participant_account_ids").slice(4, -1);
          data = (await db.query("select * from gauntlet_match_archive_index where $1=any(participant_account_ids)", [participant])).rows;
        } else if (searchParams.has("match_id")) {
          if (measureCompletionReads) archiveIndexReads++;
          data = (await db.query("select * from gauntlet_match_archive_index where match_id=$1", [searchParams.get("match_id").slice(3)])).rows;
        } else {
          data = [];
        }
      } else if (pathname === "/rest/v1/rpc/finalize_gauntlet_match") {
        const input = JSON.parse(await readBody(request));
        const result = await db.query("select public.finalize_gauntlet_match($1,$2,$3,$4) as receipt", [
          input.p_record, input.p_events, input.p_consequences, input.p_account_applications
        ]);
        persistedFinalizations += 1;
        data = result.rows[0].receipt;
      } else if (pathname === "/rest/v1/gauntlet_faction_stats") {
        if (method === "POST") {
          await insertRows("gauntlet_faction_stats", JSON.parse(await readBody(request)), "on conflict (id) do update set data=excluded.data");
        } else {
          data = await tableRows("gauntlet_faction_stats", "data", id);
        }
      } else if (pathname === "/storage/v1/bucket/ranked-finish-fixture") {
        data = { public: false };
      } else if (pathname.startsWith("/storage/v1/object/ranked-finish-fixture/") && method === "POST") {
        const bytes = await readBody(request);
        archiveStarted.resolve();
        await releaseArchive.promise;
        archiveObjects.set(pathname.slice("/storage/v1/object/".length), bytes);
      } else if (pathname.startsWith("/storage/v1/object/authenticated/ranked-finish-fixture/")) {
        if (measureCompletionReads) archiveObjectReads++;
        const bytes = archiveObjects.get(pathname.slice("/storage/v1/object/authenticated/".length));
        if (bytes) return response.end(bytes);
        response.statusCode = 404;
      } else {
        throw new Error(`Unexpected fixture request ${method} ${request.url}`);
      }
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(data ?? null));
    } catch (error) {
      fixtureError = error;
      fixtureFailed.resolve(error);
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ message: error.message, code: error.code }));
    }
  });
  t.after(async () => {
    releaseTerminalCommit.resolve();
    releaseArchive.resolve();
    releaseSettlementCommit.resolve();
    releaseLiveRankRead.resolve();
    releaseStandingsRead.resolve();
    for (const socket of sockets) socket.disconnect();
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    await new Promise((resolve) => supabase.close(resolve));
    await db.close();
    fs.rmSync(tempRoot, { recursive: true, force: true });
    assert.ifError(fixtureError);
  });
  supabase.listen(0, "127.0.0.1");
  await once(supabase, "listening");

  Object.assign(process.env, {
    NODE_ENV: "test",
    GAUNTLET_ROOM_STATE_PROVIDER: "supabase",
    GAUNTLET_OPERATIONAL_PROVIDER: "supabase",
    GAUNTLET_CONTENT_PROVIDER: "file",
    GAUNTLET_PRIVATE_AUTHORING_PROVIDER: "",
    GAUNTLET_RUNTIME_BACKUPS: "",
    GAUNTLET_RUNTIME_DATA_DIR: "",
    GAUNTLET_REQUIRE_DURABLE_STORAGE: "false",
    GAUNTLET_ECONOMY_DATA_DIR: path.join(tempRoot, "economy"),
    GAUNTLET_PARA_DATA_DIR: "",
    SUPABASE_URL: `http://127.0.0.1:${supabase.address().port}`,
    SUPABASE_SERVICE_ROLE_KEY: "local-ranked-finish-fixture",
    SUPABASE_SECRET_KEY: "",
    MATCH_ARCHIVE_REQUIRED: "true",
    MATCH_ARCHIVE_BUCKET: "ranked-finish-fixture",
    ACCOUNT_AUTH_SECRET: "isolated-ranked-finish-test-secret",
    GAUNTLET_CONTENT_DATA_DIR: path.join(tempRoot, "content"),
    ACCOUNT_DATA_FILE: path.join(tempRoot, "accounts.json"),
    MATCH_DATA_FILE: path.join(tempRoot, "matches.json"),
    ROOM_STATE_DATA_FILE: path.join(tempRoot, "rooms.json"),
    FACTION_STATS_DATA_FILE: path.join(tempRoot, "faction-stats.json")
  });
  const gauntlet = require("../index");
  server = gauntlet.server;
  await gauntlet.__test.initializeRuntimeRecovery();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const sessionToken = (account, av = 1) => {
    const now = Date.now();
    return gauntlet.__test.signAuthPayload({ id: account.id, name: account.name, av, iat: now, exp: now + 60000 });
  };

  const seats = await Promise.all(participants.map(async (account) => {
    const socket = io(origin, { autoConnect: false, reconnection: false, transports: ["websocket"] });
    sockets.push(socket);
    const connected = waitFor(socket, "connect");
    socket.connect();
    await connected;
    return { ...account, socket, token: sessionToken(account) };
  }));

  const assigned = seats.map((seat) => waitFor(seat.socket, "assign"));
  for (const seat of seats) {
    seat.socket.emit("joinMatchmaking", { authToken: seat.token, gameMode: "factions", factionId: seat.factionId });
  }
  const [assignment, opponentAssignment] = await Promise.all(assigned);
  assert.equal(assignment.roomCode, opponentAssignment.roomCode);
  const initialStates = seats.map((seat) => waitFor(seat.socket, "state"));
  for (const seat of seats) seat.socket.emit("startGame");
  const [initial] = await Promise.all(initialStates);
  const spectator = io(origin, { autoConnect: false, reconnection: false, transports: ["websocket"] });
  sockets.push(spectator);
  const spectatorConnected = waitFor(spectator, "connect");
  spectator.connect();
  await spectatorConnected;
  const spectatorState = waitFor(spectator, "state", (state) => state.matchId === initial.matchId);
  spectator.emit("joinRoom", { roomCode: assignment.roomCode, asSpectator: true });
  await spectatorState;

  const seasonPackets = new Map([...seats.map((seat) => seat.socket), spectator].map((socket) => [socket, []]));
  for (const [socket, packets] of seasonPackets) socket.on("rankedSeasonSettled", (packet) => packets.push(packet));
  const savedPoints = Promise.all(seats.map((seat) => waitFor(seat.socket, "rankedSeasonSettled", (packet) => packet.season?.rank == null)));
  const savedRanks = Promise.all(seats.map((seat) => waitFor(seat.socket, "rankedSeasonSettled", (packet) => Number.isInteger(packet.season?.rank))));
  savedPoints.catch(() => {});
  savedRanks.catch(() => {});
  const completionPath = `/api/matches/${initial.matchId}/completion`;
  const fetchCompletion = (token) => fetch(origin + completionPath, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal: AbortSignal.timeout(10000)
  });

  const pendingStates = seats.map((seat) => waitFor(seat.socket, "state", (game) => game.completionPending === true));
  const finalStates = seats.map((seat) => waitFor(seat.socket, "state", (game) => game.phase === "gameOver" && game.completionPending !== true));
  const gameEnded = seats.map((seat) => waitFor(seat.socket, "gameEnded"));
  const envelope = { commandId: "ranked-finish-test", baseRevision: initial.revision, command: { type: "concede" } };
  let acknowledged = false;
  let ended = false;
  const confirmation = seats[0].socket.timeout(15000).emitWithAck("duelCommand", envelope).then((receipt) => {
    acknowledged = true;
    return receipt;
  });
  const endings = Promise.all(gameEnded).then((events) => {
    ended = true;
    return events;
  });
  const pendingSnapshots = Promise.all(pendingStates);
  const finalSnapshots = Promise.all(finalStates);
  for (const pending of [confirmation, endings, pendingSnapshots, finalSnapshots]) pending.catch(() => {});

  await terminalCommit.promise;
  assert.equal(acknowledged, false, "The terminal command is not acknowledged until the room commit succeeds");
  releaseTerminalCommit.resolve();
  const [receipt, pending] = await Promise.all([confirmation, pendingSnapshots]);
  await archiveStarted.promise;
  assert.equal(receipt.accepted, true);
  for (const snapshot of pending) {
    assert.equal(snapshot.phase, "gameOver");
    assert.equal(snapshot.revision, receipt.revision);
    assert.equal(snapshot.snapshotSequence, receipt.snapshotSequence);
  }
  assert.equal(ended, false, "The settled result is not published while the archive is held");
  assert.ok([...seasonPackets.values()].every((packets) => packets.length === 0), "Season points cannot be emitted before the archive and account transaction");
  assert.equal(persistedFinalizations, 0);
  const [{ state }] = await tableRows("gauntlet_runtime_states", "state", "active-rooms");
  const stored = state.rooms.find((room) => room.roomCode === assignment.roomCode);
  assert.equal(stored.game.phase, "gameOver");
  assert.equal(stored.game.matchId, initial.matchId);
  assert.ok(stored.pendingFinalization.completedAt, "The pending result remains recoverable from durable state");
  assert.deepEqual(stored.duelCommandResults[envelope.commandId].result, receipt);
  async function verifyPendingRead() {
    const result = await fetchCompletion(seats[0].token);
    assert.equal(result.status, 202);
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await result.json(), { pending: true });
    assert.equal(ended, false, "The read responds even while the operational writer is held");
  }
  await verifyPendingRead();

  const duplicate = seats[0].socket.timeout(15000).emitWithAck("duelCommand", envelope);
  duplicate.catch(() => {});
  releaseArchive.resolve();
  await Promise.race([
    Promise.all([settlementCommit.promise, liveRankRead.promise]),
    fixtureFailed.promise.then((error) => { throw error; })
  ]);
  await verifyPendingRead();
  assert.ok([...seasonPackets.values()].every((packets) => packets.length === 0), "Private facts must follow the durable checkpoint");
  releaseSettlementCommit.resolve();
  const [results, finalized, duplicateReceipt, publishedPoints] = await Promise.race([
    Promise.all([endings, finalSnapshots, duplicate, savedPoints]),
    fixtureFailed.promise.then((error) => { throw error; })
  ]);
  assert.equal(results[0].winner, opponentAssignment.playerNum);
  assert.equal(results[1].winner, opponentAssignment.playerNum);
  assert.ok(finalized.every((snapshot) => snapshot.revision === receipt.revision));
  assert.deepEqual(duplicateReceipt, receipt);
  assert.equal(persistedFinalizations, 1);
  assert.equal(provisionalMatchWrites, 1);
  assert.equal(provisionalEventWrites, 0, "The final transaction persists the audit events once");
  assert.deepEqual(publishedPoints.map((packet) => [
    packet.matchId, packet.playerNum, packet.season.pointsDelta, packet.season.record.points
  ]), [
    [initial.matchId, assignment.playerNum, 0, 0],
    [initial.matchId, opponentAssignment.playerNum, 3, 3]
  ]);
  releaseLiveRankRead.resolve();
  assert.deepEqual((await savedRanks).map((packet) => packet.season.rank), [2, 1]);
  const spectatorAfterSettlement = await spectator.timeout(5000).emitWithAck("requestMatchState", {});
  assert.equal(spectatorAfterSettlement.accepted, true);
  assert.deepEqual(seasonPackets.get(spectator), [], "A spectator must receive neither seat's private season result");
  assert.ok(seasonPackets.get(seats[0].socket).every((packet) => packet.playerNum === assignment.playerNum));
  assert.ok(seasonPackets.get(seats[1].socket).every((packet) => packet.playerNum === opponentAssignment.playerNum));

  const [{ state: settled }] = await tableRows("gauntlet_runtime_states", "state", "active-rooms");
  assert.equal(settled.rooms.some((room) => room.roomCode === assignment.roomCode), false);
  const [{ record }] = await tableRows("gauntlet_match_records", "record", initial.matchId);
  assert.equal(record.completion.status, "finalized");
  assert.equal(record.season.format, "ranked-bo1");
  assert.ok(record.auditEvents.length > 0);
  const archivedEvents = await db.query("select sequence from gauntlet_match_events where match_id=$1 order by sequence", [initial.matchId]);
  assert.deepEqual(archivedEvents.rows.map((event) => event.sequence), record.auditEvents.map((event) => event.sequence));
  assert.equal(archiveObjects.size, 1);

  const twoCompletionRequests = Promise.withResolvers();
  let arrivals = 0;
  function countCompletionRequest(request) {
    if (request.method === "GET" && request.url === completionPath && ++arrivals === 2) twoCompletionRequests.resolve();
  }
  server.prependListener("request", countCompletionRequest);
  measureCompletionReads = true;
  const resultResponses = Promise.all(seats.map((seat) => fetchCompletion(seat.token)));
  resultResponses.catch(() => {});
  try {
    await Promise.race([
      Promise.all([twoCompletionRequests.promise, standingsRead.promise]),
      resultResponses.then(() => { throw new Error("Completion responses did not use the expected standings read"); })
    ]);
    const whileReading = await seats[0].socket.timeout(5000).emitWithAck("requestMatchState", {});
    assert.equal(whileReading.accepted, true, "A slow standings read must not hold the room writer");
  } finally {
    server.off("request", countCompletionRequest);
    releaseStandingsRead.resolve();
  }
  const completionResults = await resultResponses;
  measureCompletionReads = false;
  assert.deepEqual(accountReads, [{ id: null, select: "id,name,stats" }], "Both ranked seats share the same narrow account read");
  assert.equal(matchRecordReads, 1, "Both seats share the finalized SQL record read");
  assert.equal(archiveIndexReads, 0, "A finalized SQL record needs no archive index read");
  assert.equal(archiveObjectReads, 0, "A finalized SQL record needs no archive object read");
  for (const [index, seat] of seats.entries()) {
    const options = { headers: { Authorization: `Bearer ${seat.token}` } };
    const response = await fetch(`${origin}/api/account/matches`, options);
    assert.equal(response.status, 200);
    const { matches } = await response.json();
    assert.deepEqual(matches.map((match) => match.matchId), [initial.matchId]);
    const result = completionResults[index];
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    const { completion } = await result.json();
    assert.equal(completion.matchId, initial.matchId);
    assert.equal(completion.result.outcome, index === 0 ? "loss" : "win");
    assert.equal(completion.season.pointsDelta, index === 0 ? 0 : 3);
    assert.equal(completion.season.rank, index === 0 ? 2 : 1);
    assert.equal(completion.progression.accountTotals.gamesPlayed, 1);
    const [{ stats }] = await tableRows("gauntlet_accounts", "stats", seat.id);
    assert.equal(stats.rankedGamesPlayed, 1);
    assert.equal(stats.seasons[record.season.seasonId].points, index === 0 ? 0 : 3);
  }

  omitFinalizedRecord = true;
  measureCompletionReads = true;
  const legacyResult = await fetchCompletion(seats[1].token);
  assert.equal(legacyResult.status, 200);
  const { completion: legacyCompletion } = await legacyResult.json();
  assert.equal(legacyCompletion.result.outcome, "win");
  assert.equal(legacyCompletion.season.pointsDelta, 3);
  assert.equal(archiveIndexReads, 1, "An archive-only result is still available");
  assert.equal(archiveObjectReads, 1);
  omitFinalizedRecord = false;
  measureCompletionReads = false;

  const [operationsBefore] = await tableRows("gauntlet_runtime_states", "revision, state", "operational-systems");
  for (const token of [undefined, sessionToken(seats[0], 2), sessionToken(outsider)]) {
    const result = await fetchCompletion(token);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    const { completion } = await result.json();
    assert.equal(completion.result.winnerPlayerNum, opponentAssignment.playerNum);
    assert.equal(completion.match.completion, undefined);
    assert.equal(completion.season.rank, null);
    assert.equal(completion.season.record, null);
    assert.equal(completion.progression.accountTotals, null);
    assert.equal(completion.rewards.boosterCreditBreakdown, null);
  }
  const [operationsAfter] = await tableRows("gauntlet_runtime_states", "revision, state", "operational-systems");
  assert.deepEqual(operationsAfter, operationsBefore, "Completion visibility checks must not bind a wallet or write ledger state");
});
