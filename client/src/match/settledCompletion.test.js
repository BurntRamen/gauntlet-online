import { createCompletionDelivery, currentRankedSeason, receiveRankedSeason } from "./settledCompletion";

describe("match completion delivery", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("uses an existing canonical read when the settled snapshot arrives", async () => {
    let resolve;
    const load = jest.fn(() => new Promise((done) => { resolve = done; }));
    const publish = jest.fn();
    const delivery = createCompletionDelivery({ load, publish, canLoad: () => true });
    jest.advanceTimersByTime(2000);
    delivery.settled();
    expect(load).toHaveBeenCalledTimes(1);
    const completion = { matchId: "match-one" };
    resolve({ completion });
    await Promise.resolve();
    jest.advanceTimersByTime(5000);
    expect(load).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenCalledWith(completion);
  });

  test("retries an outstanding pending read immediately after settlement", async () => {
    let resolve;
    const completion = { matchId: "match-one" };
    const load = jest.fn()
      .mockImplementationOnce(() => new Promise((done) => { resolve = done; }))
      .mockResolvedValueOnce({ completion });
    const publish = jest.fn();
    const delivery = createCompletionDelivery({ load, publish, canLoad: () => true });
    jest.advanceTimersByTime(2000);
    delivery.settled();
    resolve({ pending: true });
    await Promise.resolve();
    jest.advanceTimersByTime(1);
    await Promise.resolve();
    expect(load).toHaveBeenCalledTimes(2);
    expect(publish).toHaveBeenCalledWith(completion);
  });

  test.each([true, false])("keeps a successful in-flight read after leaving, but never restarts it (%s)", async (pending) => {
    let resolve;
    const completion = { matchId: "match-one" };
    const load = jest.fn(() => new Promise((done) => { resolve = done; }));
    const publish = jest.fn();
    const delivery = createCompletionDelivery({ load, publish, canLoad: () => true });
    delivery.settled();
    delivery.close();
    resolve(pending ? { pending } : { completion });
    await Promise.resolve();
    jest.advanceTimersByTime(5000);
    expect(load).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenCalledTimes(pending ? 0 : 1);
  });
});

test("only shows committed points for the current signed-in seat and preserves exact rank", () => {
  const scope = { authToken: "signed-in-session", matchId: "match-one", playerNum: 2 };
  const season = { pointsDelta: 0, record: { points: 7 }, rank: null };
  const packet = { matchId: scope.matchId, playerNum: scope.playerNum, season };
  const summary = receiveRankedSeason(null, packet, scope);
  expect(currentRankedSeason(summary, null, scope)).toEqual(season);
  expect(currentRankedSeason(summary, null, { ...scope, authToken: "different-session" })).toBeNull();
  expect(receiveRankedSeason(summary, { ...packet, playerNum: 1 }, scope)).toBe(summary);
  expect(receiveRankedSeason(summary, { ...packet, matchId: "other-match" }, scope)).toBe(summary);
  const ranked = receiveRankedSeason(summary, { ...packet, season: { ...season, rank: 4 } }, scope);
  const later = receiveRankedSeason(ranked, packet, scope);
  expect(currentRankedSeason(later, season, scope).rank).toBe(4);
  expect(currentRankedSeason(summary, { ...season, rank: 6 }, scope).rank).toBe(6);
});
