"use strict";
const { performance } = require("node:perf_hooks");

const monotonicNow = () => performance.now();

function createRuntimeTimingReporter(logger, clock = monotonicNow) {
  let nextReportAt = -Infinity;
  return (event, elapsedMs, fields) => {
    if (elapsedMs < 4000) return;
    const now = clock();
    if (now < nextReportAt) return;
    nextReportAt = now + 10000;
    // Diagnostics must never change a storage result or its acknowledgement.
    try { logger.warn("[RuntimeTiming]", JSON.stringify({ event, ...fields })); } catch {}
  };
}

module.exports = { createRuntimeTimingReporter, monotonicNow };
