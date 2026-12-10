import { FEATURED_FACTION_IDS, featuredFactionEntries, orderFactionEntries } from "./factionDiscovery";

test("the Initiative cast is the focused starting roster", () => {
  expect(FEATURED_FACTION_IDS).toEqual(["rumin", "sheen", "frumo", "bizi"]);
  const entries = [["later", {}], ["bizi", {}], ["rumin", {}], ["other", {}], ["sheen", {}], ["frumo", {}]];
  expect(featuredFactionEntries(orderFactionEntries(entries)).map(([id]) => id))
    .toEqual(["rumin", "sheen", "frumo", "bizi"]);
});

test("small or preview rosters remain discoverable when Initiative ids are absent", () => {
  const entries = [["ember", {}], ["tide", {}]];
  expect(featuredFactionEntries(entries)).toEqual(entries);
});
