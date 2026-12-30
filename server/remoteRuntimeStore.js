"use strict";
const crypto = require("node:crypto");
const { createRuntimeTimingReporter, monotonicNow } = require("./runtimeTiming");
const unavailable = () => Object.assign(new Error("Durable runtime storage is unavailable. No success was acknowledged; reconnect to check the committed result."), { status: 503, code: "RUNTIME_UNAVAILABLE" });

function checkpointErrorKind(error) {
  if (["57014", "PT409", "40001", "22023"].includes(error.code)) return error.code;
  if (error.name === "TimeoutError") return "timeout";
  if (error.name === "AbortError") return "aborted";
  if (error.code === "RUNTIME_UNAVAILABLE") return "invalid-receipt";
  return "request-error";
}

// An uncertain HTTP response is retried only with the identical request ID and
// payload. PostgreSQL returns the original receipt without applying it twice.
function createRemoteRuntimeStore({ request, id, contract, maxBytes = 64 * 1024 * 1024, serializeState = JSON.stringify, logger = console, clock = monotonicNow }) {
  if (!/^[a-z][a-z0-9-]{0,63}$/.test(id) || !contract) throw new Error("Invalid runtime store identity.");
  let revision = null, lastCommittedAt = null, health = "unconfigured";
  const reportTiming = id === "active-rooms" ? createRuntimeTimingReporter(logger, clock) : null;
  return {
    async load() {
      try {
        const rows = await request(`gauntlet_runtime_states?id=eq.${id}&select=revision,contract,state,updated_at`, { signal: AbortSignal.timeout(15000) });
        if (!Array.isArray(rows) || rows.length > 1) throw unavailable();
        const row = rows[0];
        if (row && (row.contract !== contract || !Number.isSafeInteger(row.revision) || row.revision < 0 || !row.state)) throw unavailable();
        revision = row?.revision || 0; lastCommittedAt = row?.updated_at || null; health = "healthy";
        return row?.state || null;
      } catch (error) { health = "unavailable"; throw unavailable(); }
    },
    async save(state) {
      if (revision == null || health === "unavailable") throw unavailable();
      const startedAt = reportTiming ? clock() : 0;
      const serialized = serializeState(state);
      const payloadBytes = Buffer.byteLength(serialized);
      if (payloadBytes > maxBytes) throw Object.assign(new Error("Runtime capacity limit reached. No state was discarded."), { status: 503, code: "RUNTIME_CAPACITY" });
      const metadata = JSON.stringify({ p_id: id, p_expected_revision: revision, p_request_id: crypto.randomUUID(), p_contract: contract });
      const body = `${metadata.slice(0, -1)},"p_state":${serialized}}`;
      const preparedAt = reportTiming ? clock() : 0;
      const attempts = [];
      try {
        for (let attempt = 0; attempt < 2; attempt++) {
          const sentAt = reportTiming ? clock() : 0;
          try {
            const receipt = await request("rpc/commit_gauntlet_runtime", { method: "POST", body, signal: AbortSignal.timeout(15000) });
            if (!Number.isSafeInteger(receipt?.revision) || receipt.revision !== revision + 1) throw unavailable();
            if (reportTiming) attempts.push({ ms: Math.round(clock() - sentAt), outcome: receipt.duplicate ? "duplicate" : "confirmed" });
            revision = receipt.revision; lastCommittedAt = receipt.committedAt; health = "healthy";
            return receipt;
          } catch (error) {
            if (reportTiming) attempts.push({ ms: Math.round(clock() - sentAt), outcome: checkpointErrorKind(error) });
            // A reported statement cancellation rolls back the write. Retrying
            // the same room checkpoint adds database load after the rollback.
            const checkpointCanceled = id === "active-rooms" && error.code === "57014";
            if (checkpointCanceled || ["PT409", "40001", "22023"].includes(error.code) || attempt === 1) {
              health = "unavailable";
              throw unavailable();
            }
            health = "degraded";
          }
        }
      } finally {
        if (reportTiming) {
          const elapsedMs = clock() - startedAt;
          reportTiming("room-checkpoint-rpc", elapsedMs, {
            elapsedMs: Math.round(elapsedMs),
            prepareMs: Math.round(preparedAt - startedAt),
            payloadBytes,
            attempts
          });
        }
      }
    },
    status: () => ({ provider: "supabase", health, revision, lastCommittedAt, durable: true, recoveryVerified: false, maxBytes })
  };
}
module.exports = { createRemoteRuntimeStore };
