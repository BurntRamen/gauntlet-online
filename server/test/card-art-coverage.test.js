const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { getPublicGameContent } = require("../gameContent");

const publicRoot = path.join(__dirname, "..", "..", "client", "public");

test("every published standard faction card resolves to an existing illustration", () => {
  const content = getPublicGameContent();
  const cards = new Map(content.cards.map((card) => [card.id, card]));
  const variants = content.collectorVariants.filter((variant) => variant.variantId.endsWith(":standard"));
  for (const variant of variants) {
    const card = cards.get(variant.gameplayCardId);
    if (!card || card.factionId === "neutral") continue;
    assert.match(variant.art, /^\/assets\/gauntlet\//, `${variant.variantId} uses a public Gauntlet asset`);
    assert.equal(fs.existsSync(path.join(publicRoot, variant.art.slice(1))), true, `${variant.variantId} art exists`);
  }
});

test("new faction catalog showcase paintings are available to the collection UI", () => {
  for (const factionId of ["rumin", "sheen", "frumo", "bizi", "indela", "zynarth", "astral-vanguard"]) {
    const asset = path.join(publicRoot, "assets", "gauntlet", "factions", factionId, "catalog-showcase.webp");
    assert.equal(fs.existsSync(asset), true, `${factionId} showcase exists`);
    assert.ok(fs.statSync(asset).size > 50_000, `${factionId} showcase is a real illustration`);
  }
});
