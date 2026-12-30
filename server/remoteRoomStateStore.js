"use strict";
const { createHash } = require("node:crypto");
const { createRemoteRuntimeStore } = require("./remoteRuntimeStore");
const { hash } = require("./authoredContent");
const { serializeRoomSnapshot, normalizeStoredRoom, isRecoverableRoom, prepareRecoveredRoom } = require("./roomStateStore");
const rules = require("../shared/duel-rules");
const CONTRACT = `rooms.v2:${rules.SCHEMA_VERSION}:${rules.COMMAND_SCHEMA_VERSION}:${rules.EVENT_SCHEMA_VERSION}:${rules.RULES_VERSION}`;
const MAX_CACHED_ROOM_BYTES = 8 * 1024 * 1024;

// Each entry is already serialized by JSON.stringify after removing live-only
// fields. Keeping that representation avoids serializing unchanged rooms again.
function serializeState({ savedAt, rooms }) {
  return `{"schemaVersion":2,"savedAt":${JSON.stringify(savedAt)},"rooms":[${rooms.map(room => room.serialized).join(",")}]}`;
}

function createRemoteRoomStateStore({ request, id = "active-rooms" }) {
  const store = createRemoteRuntimeStore({ request, id, contract: CONTRACT, serializeState });
  let saved = 0, committed = null;
  let cachedRooms = new Map();
  return {
    enabled: true, remote: true,
    async loadRooms(now = Date.now()) {
      const value = await store.load();
      cachedRooms.clear();
      if (!value) { committed = null; saved = 0; return []; }
      if (value.schemaVersion !== 2 || !Array.isArray(value.rooms) || value.rooms.some(room => !isRecoverableRoom(room))) throw new Error("Unsupported durable rooms. Preserve the store and restore with a compatible server.");
      const codes = new Set(value.rooms.map(room => room.roomCode));
      if (codes.size !== value.rooms.length) throw new Error("Duplicate durable room identity.");
      saved = value.rooms.length;
      committed = value.rooms.map(hash);
      return value.rooms.map(room => prepareRecoveredRoom(room, now));
    },
    async saveRooms(rooms, now = Date.now()) {
      const activeRooms = [...rooms].filter(isRecoverableRoom);
      const cacheLimit = activeRooms.length > 1 ? MAX_CACHED_ROOM_BYTES : 0;
      const nextCache = new Map();
      let cachedBytes = 0;
      const snapshot = [];
      for (const room of activeRooms) {
        const input = serializeRoomSnapshot(room);
        const available = cacheLimit - cachedBytes;
        const inputDigest = input.length * 2 <= available ? createHash("sha256").update(input).digest("hex") : null;
        let normalized = inputDigest && cachedRooms.get(room.roomCode);
        if (!normalized || normalized.inputDigest !== inputDigest) {
          const storedRoom = normalizeStoredRoom(input);
          const serialized = JSON.stringify(storedRoom);
          normalized = { inputDigest, serialized, fingerprint: hash(storedRoom) };
        }
        // Count UTF-16 bytes conservatively, and retain at most one copy per room.
        const bytes = normalized.serialized.length * 2;
        if (inputDigest && bytes <= available) {
          nextCache.set(room.roomCode, normalized);
          cachedBytes += bytes;
        }
        snapshot.push(normalized);
      }
      const fingerprints = snapshot.map(room => room.fingerprint);
      const status = store.status();
      // Shutdown/backup timestamps alone must not advance the CAS revision
      // underneath a replacement process that has already loaded these rooms.
      if (status.health === "healthy" && committed?.length === fingerprints.length
        && fingerprints.every((fingerprint, index) => fingerprint === committed[index])) {
        cachedRooms = nextCache;
        return { unchanged: true, revision: status.revision, committedAt: status.lastCommittedAt,
          enabled: true, saved, savedAt: status.lastCommittedAt };
      }
      const receipt = await store.save({ savedAt: new Date(now).toISOString(), rooms: snapshot });
      committed = fingerprints;
      cachedRooms = nextCache;
      saved = snapshot.length;
      return { ...receipt, enabled: true, saved, savedAt: receipt.committedAt };
    },
    status: () => ({ ...store.status(), enabled: true, saved, recovery: "committed-actions", checkpointDelayMs: 0,
      lastSavedAt: store.status().lastCommittedAt, lastSaveFailed: store.status().health === "unavailable" })
  };
}
module.exports = { createRemoteRoomStateStore, CONTRACT };
