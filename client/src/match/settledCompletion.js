export function createCompletionDelivery({ load, publish, canLoad }) {
  let timer;
  let closed = false;
  let inFlight = false;
  let delivered = false;
  let settled = false;
  let pendingAttempts = 0;
  let failedAttempts = 0;

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(request, delay);
  }

  async function request() {
    if (closed || delivered || inFlight || !canLoad()) return;
    inFlight = true;
    const startedAfterSettlement = settled;
    let result;
    try {
      result = await load();
    } catch {
      if (!closed && canLoad() && failedAttempts++ < 3) schedule(400 * failedAttempts);
      return;
    } finally {
      inFlight = false;
    }
    if (!canLoad()) return;
    if (result.pending) {
      if (!closed && pendingAttempts++ < 30) schedule(settled && !startedAfterSettlement ? 0 : 2000);
      return;
    }
    delivered = true;
    publish(result.completion);
  }

  schedule(2000);
  return {
    settled() {
      if (closed || settled) return;
      settled = true;
      clearTimeout(timer);
      void request();
    },
    close() {
      closed = true;
      clearTimeout(timer);
    }
  };
}

function sameSeat(summary, scope) {
  return scope.authToken && summary?.authToken === scope.authToken
    && summary.matchId === scope.matchId && summary.playerNum === scope.playerNum;
}

export function receiveRankedSeason(previous, packet, scope) {
  const season = packet?.season;
  if (!scope.authToken || !scope.matchId || ![1, 2].includes(scope.playerNum)
    || packet?.matchId !== scope.matchId || packet.playerNum !== scope.playerNum
    || !Number.isFinite(season?.pointsDelta) || !Number.isFinite(season.record?.points)) return previous;
  const rank = Number.isSafeInteger(season.rank) && season.rank > 0
    ? season.rank
    : sameSeat(previous, scope) ? previous.season.rank : null;
  return { ...scope, season: { ...season, rank } };
}

export function currentRankedSeason(summary, canonicalSeason, scope) {
  if (!sameSeat(summary, scope)) return canonicalSeason;
  if (!canonicalSeason) return summary.season;
  return { ...canonicalSeason, rank: summary.season.rank ?? canonicalSeason.rank };
}
