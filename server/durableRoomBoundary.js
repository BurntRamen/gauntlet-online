"use strict";
const { AsyncLocalStorage } = require("node:async_hooks");
const { isDeepStrictEqual } = require("node:util");
const { createRuntimeTimingReporter, monotonicNow } = require("./runtimeTiming");
const clone = value => JSON.parse(JSON.stringify(value, (key, item) => key === "aiMoveTimer" || key.endsWith("Promise") || typeof item === "function" ? undefined : item));
const failure = () => Object.assign(new Error("Runtime recovery is required before accepting another action."), { status: 503, code: "RUNTIME_UNAVAILABLE" });

// Serialize all room writers, including AI and timers. Keep transport output in
// an outbox until PostgreSQL confirms the authoritative state and receipts.
function createDurableRoomBoundary({ rooms, store, additionalState = () => null, beforeCommit = async () => {}, logger = console, clock = monotonicNow }) {
  const context = new AsyncLocalStorage();
  const reportTiming = createRuntimeTimingReporter(logger, clock);
  let tail = Promise.resolve(), blocked = false, sequence = 0;
  const snapshot = () => clone({rooms:[...rooms.entries()],additional:additionalState()});
  function output(deliver) {
    const current = context.getStore();
    if (current && !current.closed) { current.outbox.push(deliver); return true; }
    if (blocked) return true;
    deliver(); return false;
  }
  async function persist(current) {
    const startedAt = clock();
    current.checkpoints++;
    try {
      await beforeCommit();
      return await store.saveRooms(rooms.values());
    } catch (error) {
      blocked = true;
      throw error;
    } finally {
      current.persistMs += clock() - startedAt;
    }
  }

  async function checkpoint() {
    const current = context.getStore();
    if (!current || current.closed) throw new Error("Durable checkpoint requires an active room transaction.");
    const receipt = await persist(current);
    // The handler can still change state after an explicit checkpoint.
    try { current.base = snapshot(); }
    catch (error) { blocked = true; throw error; }
    return receipt;
  }
  function run(work) {
    const parent = context.getStore();
    if (parent && !parent.closed) return work();
    const queuedAt = clock();
    const pending = tail.then(async () => {
      if (blocked) throw failure();
      const startedAt = clock();
      const current = { outbox: [], base: null, closed: false, persistMs: 0, checkpoints: 0, sequence: ++sequence };
      let completed = false;
      try {
        current.base = snapshot();
        const result = await context.run(current, async () => {
          let value;
          try {
            value = await work();
            if (!isDeepStrictEqual(current.base, snapshot())) await persist(current);
          } catch (error) {
            current.closed = true;
            // An incomplete handler can have account/ledger side effects. Stop
            // instead of inventing an unsafe rollback of those external writes.
            if (!blocked && !isDeepStrictEqual(current.base, snapshot())) blocked = true;
            throw error;
          }
          current.closed = true;
          for (const send of current.outbox) send();
          return value;
        });
        completed = true;
        return result;
      } finally {
        const finishedAt = clock();
        reportTiming("durable-room-operation", finishedAt - queuedAt, {
          queueMs: Math.round(startedAt - queuedAt),
          runMs: Math.round(finishedAt - startedAt),
          persistMs: Math.round(current.persistMs),
          checkpoints: current.checkpoints,
          rooms: rooms.size,
          outcome: completed ? "completed" : "failed"
        });
      }
    });
    tail = pending.catch(() => {});
    return pending;
  }
  function wrapSocket(socket) {
    const emit = socket.emit.bind(socket);
    socket.emit = (...args) => {
      const frozen = clone(args);
      if (args[0] === "errorMessage" && (!context.getStore() || context.getStore().closed)) emit(...frozen);
      else output(() => emit(...frozen));
      return socket;
    };
  }
  function wrapBroadcast(adapter) {
    const broadcast = adapter.broadcast.bind(adapter);
    adapter.broadcast = (packet, options) => {
      const frozen = clone(packet), captured = { ...options, rooms: new Set(options.rooms), except: new Set(options.except) };
      output(() => broadcast(frozen, captured));
    };
  }
  return {
    run, checkpoint, output, wrapSocket, wrapBroadcast,
    operationSequence: () => context.getStore()?.sequence ?? null,
    status: () => ({ blocked, commitBeforeAcknowledgement: true })
  };
}
module.exports = { createDurableRoomBoundary };
