const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  ASTRAL_VANGUARD_COLLECTION_CARDS,
  BIZI_COLLECTION_CARDS,
  COLLECTION_CARDS,
  COLLECTOR_VARIANTS,
  CONTENT_VERSION,
  DECK_RULES,
  DRAFT_SETS,
  FRUMO_COLLECTION_CARDS,
  FULL_FACTION_COLLECTIONS,
  INDELA_COLLECTION_CARDS,
  NEUTRAL_COLLECTION_CARDS,
  RUMIN_COLLECTION_CARDS,
  RULES_VERSION,
  SHEEN_COLLECTION_CARDS,
  ZYNARTH_COLLECTION_CARDS,
  getPublicGameContent,
  validateGameContent
} = require("../gameContent");
const { FACTIONS } = require("../game/factions");
const { createMatch } = require("../../shared/duel-rules");
const { server, __test } = require("../index");

test.after(() => server.close());

test("validates the authoritative versioned game content registry", () => {
  assert.equal(validateGameContent(), true);
  const content = getPublicGameContent();
  for (const faction of content.factions) {
    assert.ok(content.campaigns[faction.id]?.origin, `${faction.id}: public lore origin`);
    assert.ok(content.campaigns[faction.id]?.homeworld, `${faction.id}: public lore homeworld`);
    assert.ok(content.campaigns[faction.id]?.arrivalOnReath, `${faction.id}: public lore Reath arrival`);
    const characters = Object.values(content.campaigns[faction.id]?.characters || {});
    assert.ok(characters.length >= 4, `${faction.id}: major-character archive`);
    for (const character of characters) {
      const description = typeof character === "string" ? character : character.description;
      assert.ok(description?.length >= 70, `${faction.id}: expanded major-character description`);
    }
  }

  assert.equal(content.schemaVersion, 2);
  assert.equal(content.contentVersion, CONTENT_VERSION);
  assert.equal(content.rulesVersion, RULES_VERSION);
  assert.equal(content.factions.length, 23);
  assert.equal(Object.values(content.campaigns).flatMap((campaign) => campaign.chapters).length, 272);
  for (const factionId of ["mekan", "jali", "gracus", "indela", "voltari", "zynarth", "morphlings"]) {
    assert.equal(content.campaigns[factionId].chapters.length, 12, `${factionId}: campaign length`);
    assert.equal(content.campaigns[factionId].chapters.every((chapter) => chapter.dialogue.length >= 5 && chapter.endDialogue.length >= 5), true, `${factionId}: dialogue depth`);
  }
  const zynarth = content.factions.find((faction) => faction.id === "zynarth");
  assert.equal(zynarth.campaignPending, undefined);
  assert.equal(zynarth.campaignOnly, undefined);
  const morphlings = content.campaigns.morphlings;
  assert.match(morphlings.origin, /Human Astral Vanguard test subjects were grotesquely transformed/);
  assert.match(morphlings.arrivalOnReath, /Denied entry to Astral Vanguard planets/);
  assert.match(morphlings.arrivalOnReath, /Reath is their convergence, not their birthplace/);
  assert.match(morphlings.chapters[0].story, /Astral Vanguard research city/);
  assert.match(morphlings.chapters[1].endDialogue.join(" "), /We were Astral Vanguard.*We are the Continuants/);
  assert.match(morphlings.chapters[2].story, /grotesque, unstable bodies/);
  for (const [factionId, homeworld, finalTitle] of [
    ["ingles", "Albion Reach", "The Open Door"],
    ["mercaw", "Cairn", "The Many-Star Accord"],
    ["mtano", "M'Kora", "I Remember You"],
    ["russo", "Ruskovia", "The Winter Oath"],
    ["khevar", "Neshara", "The Scale Between Worlds"],
    ["vardun", "Skeldheim", "The Oath Between Worlds"],
    ["qhantari", "Ayara", "The Road Beyond Mountains"],
    ["sahravi", "Taziri", "The Fourth Signature"],
    ["intari", "Intara", "The Sunrise Between Worlds"],
    ["thalassari", "Thalassar", "Everything Between Worlds"]
  ]) {
    const faction = content.factions.find((entry) => entry.id === factionId);
    const campaign = content.campaigns[factionId];
    assert.equal(faction.homeworld, homeworld);
    assert.equal(campaign.chapters.length, 12, `${factionId}: campaign length`);
    assert.equal(campaign.chapters.every((chapter) => chapter.sceneStarter?.where && chapter.sceneStarter?.when && chapter.sceneStarter?.perspective), true, `${factionId}: scene starters`);
    assert.equal(campaign.chapters.at(-1).title, finalTitle);
    assert.match(campaign.chapters.at(-1).story, new RegExp(`homeworld ${homeworld.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}.*Reath`));
    assert.match(campaign.chapters.at(-1).endDialogue.join(" "), /origin.*convergence point/);
  }
  const mtanoCampaign = content.campaigns.mtano;
  assert.equal(mtanoCampaign.commanderName, "The Kingdom of a Thousand Ancestors");
  assert.equal(mtanoCampaign.chapters[0].title, "The First Fire");
  assert.equal(mtanoCampaign.chapters[3].title, "The Night of Broken Tablets");
  assert.equal(mtanoCampaign.chapters[4].title, "The Kingdom of Stone");
  assert.equal(mtanoCampaign.chapters[5].title, "The Black Spear");
  assert.match(mtanoCampaign.chapters[0].story, /leadership is a debt.*sacrifice is honorable only when freely given/);
  assert.match(mtanoCampaign.chapters[4].story, /speaking each fallen warrior's name.*first Living Ancestor/);
  assert.match(mtanoCampaign.chapters[7].story, /Nameless One.*restore ordinary lives/);
  assert.match(mtanoCampaign.chapters[8].story, /no spirit may be compelled.*voluntarily given/);
  assert.match(mtanoCampaign.chapters.at(-1).story, /M'Kora remains their home.*Reath becomes the place/);
  assert.match(mtanoCampaign.characters.nameless.description, /forgotten lives.*seeks recognition/);
  const russoCampaign = content.campaigns.russo;
  assert.equal(russoCampaign.commanderName, "The Winter Crown");
  assert.equal(russoCampaign.chapters[0].title, "The First Crown");
  assert.equal(russoCampaign.chapters[2].title, "The City of Iron");
  assert.equal(russoCampaign.chapters[5].title, "The Broken Crown");
  assert.equal(russoCampaign.chapters[7].title, "The Steel State");
  assert.match(russoCampaign.chapters[2].story, /miners uncover a sealed circular structure/);
  assert.match(russoCampaign.chapters[3].story, /Frumo army crosses worlds.*burns supplies/);
  assert.match(russoCampaign.chapters[9].story, /Timetwister connects Ruskovia to Reath/);
  assert.match(russoCampaign.chapters[10].story, /Russo and Mercaw missions compete for influence/);
  assert.match(russoCampaign.chapters.at(-1).story, /dissolves her emergency command/);
  assert.match(russoCampaign.characters.irina.description, /relinquishes emergency authority/);
  assert.equal(content.campaigns["astral-vanguard"].chapters.length, 12);
  assert.equal(content.campaigns["astral-vanguard"].coverImage, "/assets/gauntlet/factions/astral-vanguard/vanguard-outpost.webp");
  assert.equal(content.campaigns["astral-vanguard"].commanderName, "The World Between");
  assert.equal(content.campaigns["astral-vanguard"].chapters[0].title, "New Horizon");
  assert.equal(content.campaigns["astral-vanguard"].chapters.at(-1).title, "When the Stars Remember");
  assert.match(content.factions.find((faction) => faction.id === "astral-vanguard").origin, /post-biological commonwealth.*retained personal choice/);
  assert.match(content.factions.find((faction) => faction.id === "astral-vanguard").reathArrival, /Resolute reached Reath by conventional starflight/);
  assert.match(content.campaigns["astral-vanguard"].pitch, /coordinate without surrendering choice/);
  assert.equal(content.campaigns["astral-vanguard"].chapters[7].title, "Blackreach: Veilfract");
  assert.match(content.campaigns["astral-vanguard"].chapters[7].dialogue.join(" "), /They are not shifting. We are/);
  assert.match(content.campaigns["astral-vanguard"].chapters[10].story, /Unified Command Protocol Nine/);
  assert.match(content.campaigns["astral-vanguard"].chapters.at(-1).story, /Astral Nexus.*compulsory command/);
  assert.match(content.campaigns["astral-vanguard"].chapters.at(-1).endDialogue.join(" "), /certainty without responsibility/);
  assert.match(content.campaigns["astral-vanguard"].characters["Commander Jonah Hale"], /accountable field judgment/);
  assert.match(content.campaigns["astral-vanguard"].characters["Marek Solis"], /Protocol Nine and the Astral Nexus/);
  assert.equal(content.worldLore.reath.transitModel.name, "The Timetwister Transit Model");
  assert.match(content.worldLore.reath.transitModel.principles[0], /Entanglement verifies and corrects/);
  assert.equal(content.factions.find((faction) => faction.id === "astral-vanguard").homeworld, "The Meridian Reach");
  assert.equal(content.factions.find((faction) => faction.id === "zynarth").homeworld, "K'lar");
  const indelaFaction = content.factions.find((faction) => faction.id === "indela");
  const indelaCampaign = content.campaigns.indela;
  assert.equal(indelaFaction.homeworld, "Varuna");
  assert.match(indelaFaction.origin, /beetle-wizard city of Kashi/);
  assert.match(indelaFaction.reathArrival, /only later sent a scholarly delegation from Varuna/);
  assert.equal(indelaCampaign.chapters[0].title, "The Founding Flame");
  assert.equal(indelaCampaign.chapters.at(-1).title, "The Knowledge That Endures");
  assert.match(indelaCampaign.chapters[0].story, /homeworld Varuna/);
  assert.match(indelaCampaign.chapters.at(-1).story, /Centuries later on Varuna/);
  assert.match(indelaCampaign.chapters.at(-1).endDialogue.join(" "), /campaign ends at home beneath Varuna/);
  const jaliFaction = content.factions.find((faction) => faction.id === "jali");
  const jaliCampaign = content.campaigns.jali;
  assert.equal(jaliFaction.homeworld, "Aozora");
  assert.match(jaliFaction.origin, /Celestial Archipelago/);
  assert.match(jaliFaction.reathArrival, /quantum-correlated with a Reath receiver/);
  assert.equal(jaliCampaign.commanderName, "The Shattered Heavens");
  assert.equal(jaliCampaign.chapters[0].title, "The Age of a Thousand Clouds");
  assert.equal(jaliCampaign.chapters.at(-1).title, "The Last Reflection");
  assert.match(jaliCampaign.chapters[0].story, /homeworld Aozora/);
  assert.match(jaliCampaign.chapters.at(-1).story, /Timetwister receiver on Reath/);
  assert.match(jaliCampaign.chapters.at(-1).endDialogue.join(" "), /Aozora remains our home. Reath is the convergence point/);
  assert.match(jaliCampaign.chapters[4].story, /young scholar Seimei-no-Mikoto/);
  assert.match(jaliCampaign.chapters[9].dialogue.join(" "), /We offer the freedom I forbid/);
  assert.match(jaliCampaign.chapters[10].endDialogue.join(" "), /Yamabuki relinquishes the empire/);
  const mekanFaction = content.factions.find((faction) => faction.id === "mekan");
  const mekanCampaign = content.campaigns.mekan;
  assert.equal(mekanFaction.homeworld, "Teyotl");
  assert.match(mekanFaction.origin, /San Mikal/);
  assert.match(mekanFaction.reathArrival, /consenting travelers/);
  assert.equal(mekanCampaign.chapters[0].title, "The Flower-Ringed Lake");
  assert.equal(mekanCampaign.chapters.at(-1).title, "The Procession to Reath");
  assert.match(mekanCampaign.chapters[0].story, /homeworld Teyotl/);
  assert.match(mekanCampaign.chapters.at(-1).story, /other homeworlds/);
  assert.match(mekanCampaign.chapters.at(-1).endDialogue.join(" "), /Teyotl is our origin. Reath is the convergence point/);
  const gracusFaction = content.factions.find((faction) => faction.id === "gracus");
  const gracusCampaign = content.campaigns.gracus;
  assert.equal(gracusFaction.homeworld, "Thalassa");
  assert.match(gracusFaction.origin, /marble island world Thalassa/);
  assert.match(gracusFaction.reathArrival, /voluntary Gracus delegation to Reath/);
  assert.equal(gracusCampaign.chapters[0].title, "The City of Questions");
  assert.equal(gracusCampaign.chapters.at(-1).title, "The World of Meeting");
  assert.match(gracusCampaign.chapters[0].story, /homeworld Thalassa/);
  assert.match(gracusCampaign.chapters.at(-1).story, /other homeworlds/);
  assert.match(gracusCampaign.chapters.at(-1).endDialogue.join(" "), /Reath is the convergence point/);
  const frumoFaction = content.factions.find((faction) => faction.id === "frumo");
  const frumoCampaign = content.campaigns.frumo;
  assert.equal(frumoFaction.homeworld, "Pelagos");
  assert.match(frumoFaction.origin, /underwater capital Ristus/);
  assert.match(frumoFaction.reathArrival, /restoring the Council of Captains.*voluntary expedition/);
  assert.match(frumoCampaign.pitch, /ocean homeworld Pelagos/);
  assert.match(frumoCampaign.chapters[0].story, /homeworld Pelagos/);
  assert.equal(frumoCampaign.chapters.every((chapter) => chapter.sceneStarter?.where && chapter.sceneStarter?.when && chapter.sceneStarter?.perspective), true);
  assert.match(frumoCampaign.chapters[5].story, /Robespier/);
  assert.match(frumoCampaign.chapters[9].story, /Pelagos's oceans/);
  assert.match(frumoCampaign.chapters.at(-1).endDialogue.join(" "), /Pelagos is our home.*Reath is where our tide meets/);
  assert.match(frumoCampaign.characters.polea.description, /saves the republic.*depend on him/);
  assert.match(frumoCampaign.characters.robespier.description, /vigilance into purity/);
  const sheenCampaign = content.campaigns.sheen;
  assert.equal(content.factions.find((faction) => faction.id === "sheen").homeworld, "Gao");
  assert.match(sheenCampaign.pitch, /forest moon Gao/);
  assert.match(sheenCampaign.chapters[0].story, /living homeworld Gao/);
  assert.equal(sheenCampaign.chapters.every((chapter) => chapter.sceneStarter?.where && chapter.sceneStarter?.when && chapter.sceneStarter?.perspective), true);
  assert.match(sheenCampaign.chapters.at(-1).story, /botanical science|living shelters|healing greenhouses/);
  assert.match(sheenCampaign.chapters.at(-1).endDialogue.join(" "), /Gao is our origin.*Reath is where our roots meet/);
  const voltariCampaign = content.campaigns.voltari;
  assert.equal(voltariCampaign.homeworld, "Voltara");
  assert.match(voltariCampaign.pitch, /human descendants/);
  assert.match(voltariCampaign.arrivalOnReath, /Voltara retained protected continuity records/);
  assert.equal(voltariCampaign.commanderName, "The Golden Conduit");
  assert.equal(voltariCampaign.chapters[0].title, "Children of the Tempest");
  assert.equal(voltariCampaign.chapters.at(-1).title, "The Storm Beyond Voltara");
  assert.match(voltariCampaign.chapters[1].story, /healing rather than war/);
  assert.match(voltariCampaign.chapters[5].story, /AION/);
  assert.match(voltariCampaign.chapters[7].endDialogue.join(" "), /Survival without freedom is not civilization/);
  assert.equal(voltariCampaign.chapters.every((chapter) => chapter.sceneStarter?.where && chapter.sceneStarter?.when && chapter.sceneStarter?.perspective), true);
  assert.match(voltariCampaign.chapters[9].story, /transferring surplus energy, repair capacity, and verified knowledge/);
  assert.match(voltariCampaign.chapters[9].dialogue.join(" "), /when does help become incorporation/);
  assert.match(voltariCampaign.chapters.at(-1).story, /compulsory optimization/);
  assert.match(voltariCampaign.chapters.at(-1).endDialogue.join(" "), /Voltara is our origin. Reath is the convergence point/);
  const zynarthCampaign = content.campaigns.zynarth;
  assert.equal(content.factions.find((faction) => faction.id === "zynarth").homeworld, "K'lar");
  assert.equal(zynarthCampaign.commanderName, "The Infinite Hive");
  assert.match(zynarthCampaign.chapters[0].story, /living homeworld K'lar/);
  assert.equal(zynarthCampaign.chapters.every((chapter) => chapter.sceneStarter?.where && chapter.sceneStarter?.when && chapter.sceneStarter?.perspective), true);
  assert.match(zynarthCampaign.chapters[8].story, /Timetwister stone.*Reath/);
  assert.match(zynarthCampaign.chapters[10].story, /distributed people/);
  assert.match(zynarthCampaign.chapters[10].endDialogue.join(" "), /tragic.*hopeful/);
  assert.match(zynarthCampaign.chapters.at(-1).endDialogue.join(" "), /K'lar is our origin. Reath is our convergence/);
  const ruminFaction = content.factions.find((faction) => faction.id === "rumin");
  const ruminCampaign = content.campaigns.rumin;
  assert.equal(ruminFaction.homeworld, "Orthea");
  assert.match(ruminFaction.reathArrival, /Timetwister beneath Rumie/);
  assert.match(ruminCampaign.pitch, /homeworld Orthea.*optimized empire.*Reath.*convergence point/);
  assert.equal(ruminCampaign.chapters.every((chapter) => chapter.sceneStarter?.where && chapter.sceneStarter?.when && chapter.sceneStarter?.perspective), true);
  assert.match(ruminCampaign.chapters[3].story, /land becomes production.*prisoners become coerced labor.*revenue/);
  assert.match(ruminCampaign.chapters[5].story, /transferring surplus grain, labor, and military wealth/);
  assert.match(ruminCampaign.chapters[8].story, /absolute compliance, continuous expansion.*unable to function without Kaiser/);
  assert.match(ruminCampaign.chapters.at(-1).story, /distributes succession.*Reath, the convergence point rather than the Rumin origin/);
  assert.match(ruminCampaign.characters.brutis.description, /single point of failure/);
  assert.match(ruminCampaign.characters.augustus.description, /resilience over ideological purity/);
  const ruminVisibleText = JSON.stringify(ruminCampaign).replaceAll("/brutus.mp3", "");
  assert.doesNotMatch(ruminVisibleText, /\bBrutus\b/);
  assert.match(ruminVisibleText, /\bBrutis\b/);
  for (const chapter of content.campaigns["astral-vanguard"].chapters) {
    assert.ok(chapter.dialogue.length >= 5, `${chapter.id}: opening dialogue depth`);
    assert.ok(chapter.endDialogue.length >= 5, `${chapter.id}: closing dialogue depth`);
    assert.equal(typeof chapter.beforeBattle, "string", `${chapter.id}: briefing`);
    assert.equal(typeof chapter.afterBattle, "string", `${chapter.id}: debriefing`);
    assert.equal(typeof chapter.sceneStarter?.where, "string", `${chapter.id}: scene location`);
    assert.equal(typeof chapter.sceneStarter?.when, "string", `${chapter.id}: scene time`);
    assert.equal(typeof chapter.sceneStarter?.perspective, "string", `${chapter.id}: scene perspective`);
  }
  const cinematicChapters = Object.values(content.campaigns).flatMap((campaign) => campaign.chapters).filter((chapter) => chapter.cinematic);
  assert.equal(cinematicChapters.length, 23);
  for (const chapter of cinematicChapters) {
    assert.equal(typeof chapter.cinematic.title, "string", `${chapter.id}: cinematic title`);
    assert.match(chapter.cinematic.image, /^\/assets\/gauntlet\/.+\.(?:webp|png|svg)$/);
    assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", chapter.cinematic.image)), true, `${chapter.id}: cinematic image`);
  }
  assert.equal(content.campaigns.rumin.chapters.find((chapter) => chapter.id === "ides-of-rumie").cinematic.title, "The Ides of Rumie");
  assert.equal(content.campaigns.xendra.chapters.length, 8);
  for (const chapter of content.campaigns.xendra.chapters) {
    assert.equal(chapter.dialogueAudio.length, chapter.dialogue.length, `${chapter.id}: dialogue audio`);
    chapter.dialogueAudio.forEach((audioPath) => {
      assert.match(audioPath, /^\/assets\/gauntlet\/voices\/xendra-.+\.mp3$/);
      assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", audioPath)), true, audioPath);
    });
  }
  assert.equal(content.cards.length, COLLECTION_CARDS.length);
  assert.equal(content.collectorVariants.length, COLLECTOR_VARIANTS.length);
  assert.equal(content.deckRules.basePlayingDeckSize, 52);
  assert.equal(content.deckRules.basePlayingDeckSize, DECK_RULES.replacementSuits.length * DECK_RULES.playingDeckValues.length);
  assert.equal(content.deckRules.fixedReplacementSlots, true);
  for (const faction of content.factions) {
    assert.deepEqual(Object.keys(faction.commander.announcements).sort(), ["clicked", "critical", "denied", "selected", "wounded"]);
    assert.equal(Object.values(faction.commander.announcements).every((line) => typeof line === "string" && line.length > 10), true, faction.id);
    assert.equal(Array.isArray(faction.commander.voiceHints) && faction.commander.voiceHints.length >= 4, true, faction.id);
  }

  const rumin = content.factions.find((faction) => faction.id === "rumin");
  const sheen = content.factions.find((faction) => faction.id === "sheen");
  assert.equal(rumin.commander.announcements.selected, "Roads do not end. They arrive.");
  assert.equal(sheen.commander.announcements.selected, "We won a forest. Now we must make it a home.");
  const voiceAssetPath = (audioPath) => audioPath.split("?")[0];
  for (const faction of content.factions) {
    if (faction.commander.announcementAudio) {
      for (const event of ["selected", "clicked", "wounded", "critical", "denied"]) {
        assert.match(faction.commander.announcementAudio[event], /\/assets\/gauntlet\/voices\/.+\.mp3\?v=[a-f0-9]{12}$/);
        assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", voiceAssetPath(faction.commander.announcementAudio[event]))), true, `${faction.id}:${event}`);
      }
    }
    if (faction.general.clickedAudio) {
      const generalAudio = Array.isArray(faction.general.clickedAudio) ? faction.general.clickedAudio : [faction.general.clickedAudio];
      for (const source of generalAudio) {
        assert.match(source, /\/assets\/gauntlet\/voices\/.+\.mp3(?:\?v=[a-f0-9]{12})?$/);
        assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", voiceAssetPath(source))), true, `${faction.id}:general`);
      }
      if (Array.isArray(faction.general.clickedAudio)) {
        assert.equal(faction.general.clickedAudio.length, faction.general.interactionQuotes.length, `${faction.id}:general quotes must stay paired with their audio`);
      }
    }
  }
  for (const faction of content.factions) {
    assert.equal(typeof faction.general.clickedAnnouncement, "string", faction.id);
    assert.equal(faction.city.clickedSound, "/assets/gauntlet/match/kits/gauntlet-core-v1/audio/ability_activate.wav", faction.id);
  }
});

test("every campaign deploys faction cards and expands its arsenal across chapters", () => {
  const content = getPublicGameContent();
  for (const [factionId, campaign] of Object.entries(content.campaigns)) {
    const first = __test.getCampaignDeckAdditions(factionId, 0, "player", campaign.chapters[0].setup, content);
    const finalIndex = campaign.chapters.length - 1;
    const final = __test.getCampaignDeckAdditions(factionId, finalIndex, "player", campaign.chapters[finalIndex].setup, content);
    const boss = __test.getCampaignDeckAdditions(factionId, 0, "boss", campaign.chapters[0].setup, content);
    assert.equal(first.length, 4, `${factionId}: opening player faction cards`);
    assert.equal(boss.length, 4, `${factionId}: opening boss faction cards`);
    assert.equal(final.length, 12, `${factionId}: final player faction cards`);
    assert.equal(first.every((card) => card.factionId === factionId), true, `${factionId}: player card identity`);
    assert.equal(boss.every((card) => card.factionId === factionId), true, `${factionId}: boss card identity`);
    assert.equal(new Set(final.map((card) => `${card.suit}:${card.value}`)).size, final.length, `${factionId}: unique replacement slots`);
  }
});

test("gives every playable faction a complete standard 52-card deck", () => {
  const factions = getPublicGameContent().factions;
  for (const faction of factions) {
    const match = createMatch({ gameMode: "factions", seed: `deck-${faction.id}`, factions: { 1: faction, 2: faction } }).state;
    assert.equal(match.players[1].hand.length + match.players[1].deck.length, 52, faction.id);
    assert.equal(new Set([...match.players[1].hand, ...match.players[1].deck].map((card) => `${card.rank}:${card.suit}`)).size, 52, faction.id);
  }
});

test("keeps the legacy faction adapter on the canonical registry", () => {
  const publicFactions = getPublicGameContent().factions;
  assert.deepEqual(Object.values(FACTIONS), publicFactions);
});

test("publishes canonical Rumin card and campaign illustrations", () => {
  const content = getPublicGameContent();
  const ruminCardIds = new Set(RUMIN_COLLECTION_CARDS.map((card) => card.id));
  const variants = content.collectorVariants.filter((variant) => ruminCardIds.has(variant.gameplayCardId));
  assert.equal(variants.length, RUMIN_COLLECTION_CARDS.length * 2);

  for (const card of RUMIN_COLLECTION_CARDS) {
    const cardVariants = variants.filter((variant) => variant.gameplayCardId === card.id);
    assert.equal(cardVariants.length, 2);
    assert.equal(new Set(cardVariants.map((variant) => variant.art)).size, 1);
    assert.match(cardVariants[0].art, /^\/assets\/gauntlet\/constructed\/rumin\/.+\.webp$/);
    assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", cardVariants[0].art)), true);
  }

  assert.match(content.campaigns.rumin.coverImage, /^\/assets\/gauntlet\/campaigns\/rumin\/.+\.webp$/);
  assert.equal(content.campaigns.rumin.chapters.length, 12);
  for (const chapter of content.campaigns.rumin.chapters) {
    assert.match(chapter.image, /^\/assets\/gauntlet\/campaigns\/rumin\/.+\.webp$/);
    assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", chapter.image)), true);
  }
});

test("publishes the integrated Bizi identity, constructed-card, and campaign art", () => {
  const content = getPublicGameContent();
  const biziCardIds = new Set(BIZI_COLLECTION_CARDS.map((card) => card.id));
  const variants = content.collectorVariants.filter((variant) => biziCardIds.has(variant.gameplayCardId));
  assert.equal(variants.length, BIZI_COLLECTION_CARDS.length * 2);

  for (const card of BIZI_COLLECTION_CARDS) {
    const cardVariants = variants.filter((variant) => variant.gameplayCardId === card.id);
    assert.equal(cardVariants.length, 2);
    assert.equal(new Set(cardVariants.map((variant) => variant.art)).size, 1);
    assert.match(cardVariants[0].art, /^\/assets\/gauntlet\/constructed\/bizi\/.+\.webp$/);
    assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", cardVariants[0].art)), true);
  }

  const bizi = content.factions.find((faction) => faction.id === "bizi");
  for (const image of [bizi.cardImage, bizi.commander.image, bizi.general.image, bizi.city.image]) {
    assert.match(image, /^\/assets\/gauntlet\/factions\/bizi\/.+\.webp$/);
    assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", image)), true);
  }

  assert.match(content.campaigns.bizi.coverImage, /^\/assets\/gauntlet\/campaigns\/bizi\/.+\.webp$/);
  assert.match(bizi.origin, /human Mekanists built self-repairing automatons.*awakened.*personhood/);
  assert.match(bizi.reathArrival, /Constanti fell.*protected minds, blueprints, tools, and Titan records.*Reath/);
  assert.match(content.campaigns.bizi.pitch, /human empire's self-aware creations.*fall of Constanti.*Reath/);
  assert.match(content.campaigns.bizi.chapters[0].story, /human inventor Kharon.*Mekanist tradition/);
  assert.match(content.campaigns.bizi.chapters[1].story, /first Bizi awaken.*made them people/);
  assert.match(content.campaigns.bizi.characters.focus.description, /optimizing a civilization/);
  assert.match(content.campaigns.bizi.characters.theo.description, /survival does not excuse/);
  assert.match(content.campaigns.bizi.chapters.at(-1).afterBattle, /Timetwister receiver.*Reath.*convergence world.*origin/);
  assert.equal(content.campaigns.bizi.chapters.length, 12);
  for (const chapter of content.campaigns.bizi.chapters) {
    assert.match(chapter.image, /^\/assets\/gauntlet\/campaigns\/bizi\/.+\.webp$/);
    assert.ok(chapter.sceneStarter?.where && chapter.sceneStarter?.when && chapter.sceneStarter?.perspective, `${chapter.id}: scene starter`);
    assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", chapter.image)), true);
    assert.ok(chapter.dialogue.length >= 7, `${chapter.id}: opening dialogue depth`);
    assert.ok(chapter.endDialogue.length >= 7, `${chapter.id}: closing dialogue depth`);
    assert.equal(chapter.dialogueAudio.length, chapter.dialogue.length, `${chapter.id}: opening voice coverage`);
    assert.equal(chapter.endDialogueAudio.length, chapter.endDialogue.length, `${chapter.id}: closing voice coverage`);
    for (const audioPath of [...chapter.dialogueAudio, ...chapter.endDialogueAudio]) {
      assert.match(audioPath, /^\/assets\/gauntlet\/voices\/bizi-.+\.mp3$/);
      assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "client", "public", audioPath)), true, audioPath);
    }
  }
});

test("maps every catalog constructed card into the shared deterministic rules", () => {
  const sharedRulesSource = ["index.js", "zynarth.js", "astralVanguard.js"]
    .map((file) => fs.readFileSync(path.join(__dirname, "..", "..", "shared", "duel-rules", file), "utf8"))
    .join("\n");
  const effectRegistry = require("../../shared/duel-rules/effectRegistry");
  const definitions = new Map(effectRegistry.cardEffectDefinitions().map((entry) => [entry.id, entry]));
  const missing = COLLECTION_CARDS
    .map((card) => effectRegistry.defaultCardEffect(card.id)?.id)
    .filter((effectId) => {
      const handler = definitions.get(effectId)?.handler;
      return !effectId || (handler !== "printed-value-only" && !sharedRulesSource.includes(`"${handler}"`));
    });

  assert.equal(COLLECTION_CARDS.length, 1218);
  assert.deepEqual(missing, []);
});

test("completes every early faction catalog while retaining its authored signature cards", () => {
  for (const [cards, expectedType] of [
    [RUMIN_COLLECTION_CARDS, "armament"],
    [SHEEN_COLLECTION_CARDS, "shelter"],
    [FRUMO_COLLECTION_CARDS, "ambush"],
    [BIZI_COLLECTION_CARDS, "contraption"],
    [ZYNARTH_COLLECTION_CARDS, "biomorph"],
    [ASTRAL_VANGUARD_COLLECTION_CARDS, "operation"],
    [INDELA_COLLECTION_CARDS, "arcana"]
  ]) {
    assert.equal(cards.length, 52);
    assert.ok(cards.filter((card) => card.type === "servitor").length >= 43);
    assert.ok(cards.filter((card) => card.type === expectedType).length >= 8);
    assert.deepEqual([...new Set(cards.map((card) => card.type))].sort(), [expectedType, "servitor"].sort());
    for (const suit of ["spades", "hearts", "diamonds", "clubs"]) {
      assert.deepEqual(cards.filter((card) => card.suit === suit && card.value >= 11).map((card) => card.value).sort((a, b) => a - b), [11, 12, 13, 14]);
    }
  }
});

test("gives every playable faction one card for every rank-and-suit slot", () => {
  const content = getPublicGameContent();
  for (const faction of content.factions) {
    const cards = content.cards.filter((card) => card.factionId === faction.id);
    assert.equal(cards.length, 52, `${faction.id}: catalog size`);
    assert.equal(new Set(cards.map((card) => `${card.suit}:${card.value}`)).size, 52, `${faction.id}: unique slots`);
  }
});

test("assigns every constructed card one unique, balanced rank-and-suit slot", () => {
  for (const cards of [RUMIN_COLLECTION_CARDS, SHEEN_COLLECTION_CARDS, FRUMO_COLLECTION_CARDS, BIZI_COLLECTION_CARDS, ZYNARTH_COLLECTION_CARDS, ASTRAL_VANGUARD_COLLECTION_CARDS, INDELA_COLLECTION_CARDS, NEUTRAL_COLLECTION_CARDS]) {
    const slots = cards.map((card) => `${card.value}:${card.suit}`);
    assert.equal(new Set(slots).size, cards.length);
    assert.equal(cards.every((card) => ["spades", "hearts", "diamonds", "clubs"].includes(card.suit)), true);
    assert.equal(cards.every((card) => card.replacementSuit === card.suit), true);
    const suitCounts = Object.fromEntries(["spades", "hearts", "diamonds", "clubs"].map((suit) => [
      suit,
      cards.filter((card) => card.suit === suit).length
    ]));
    assert.equal(Math.max(...Object.values(suitCounts)) - Math.min(...Object.values(suitCounts)) <= 1, true);
    assert.equal(new Set(cards.filter((card) => card.type === "servitor").map((card) => card.suit)).size, 4);
    assert.equal(new Set(cards.filter((card) => card.type !== "servitor").map((card) => card.suit)).size, 4);
  }
});

test("gives every newly cataloged faction a complete 52-card rank-and-suit deck", () => {
  const expectedValues = Array.from({ length: 13 }, (_, index) => index + 2);
  for (const [factionId, cards] of Object.entries(FULL_FACTION_COLLECTIONS)) {
    assert.equal(cards.length, 52, `${factionId}: catalog size`);
    assert.equal(new Set(cards.map((card) => `${card.value}:${card.suit}`)).size, 52, `${factionId}: unique slots`);
    assert.deepEqual([...new Set(cards.map((card) => card.value))].sort((a, b) => a - b), expectedValues, `${factionId}: ranks`);
    for (const suit of ["spades", "hearts", "diamonds", "clubs"]) assert.equal(cards.filter((card) => card.suit === suit).length, 13, `${factionId}: ${suit}`);
    assert.equal(cards.every((card) => !/no additional ability/i.test(card.text)), true, `${factionId}: rules text`);
    assert.ok(new Set(cards.map((card) => card.text.split(" — ")[0])).size >= 4, `${factionId}: named suit identities`);
    assert.deepEqual(cards.filter((card) => card.value >= 11).map((card) => card.rarity), ["uncommon", "rare", "rare", "mythic", "uncommon", "rare", "rare", "mythic", "uncommon", "rare", "rare", "mythic", "uncommon", "rare", "rare", "mythic"]);
  }
});

test("requires card-specific constructed behavior coverage for the full catalog", () => {
  const behaviorSources = [
    path.join(__dirname, "..", "..", "shared", "duel-rules", "index.js"),
    path.join(__dirname, "..", "gameContent.js")
  ].map((sourcePath) => fs.readFileSync(sourcePath, "utf8")).join("\n");
  const effectRegistry = require("../../shared/duel-rules/effectRegistry");
  const definitions = new Map(effectRegistry.cardEffectDefinitions().map((entry) => [entry.id, entry]));
  const missing = COLLECTION_CARDS
    .filter((card) => {
      const effectId = effectRegistry.defaultCardEffect(card.id)?.id;
      const handler = definitions.get(effectId)?.handler;
      return handler !== "printed-value-only" && !behaviorSources.includes(`"${handler}"`);
    })
    .map((card) => card.id);

  assert.equal(COLLECTION_CARDS.length, 1218);
  assert.deepEqual(missing, []);
});

test("keeps an explicit deterministic rules test for every constructed card", () => {
  const behaviorTests = [
    path.join(__dirname, "..", "..", "client", "src", "babylon", "basicGauntletRules.test.js"),
    path.join(__dirname, "..", "..", "client", "src", "babylon", "matchAdapters.test.js"),
    path.join(__dirname, "monetization.test.js"),
    path.join(__dirname, "rumin-armaments.test.js"),
    path.join(__dirname, "sheen-shelters.test.js"),
    path.join(__dirname, "frumo-card-rework.test.js"),
    path.join(__dirname, "bizi-card-rework.test.js"),
    path.join(__dirname, "catalog-faction-identities.test.js"),
    path.join(__dirname, "remaining-faction-identities.test.js")
  ].map((sourcePath) => fs.readFileSync(sourcePath, "utf8")).join("\n");
  const effectDefinitions = new Map(require("../../shared/duel-rules/effectRegistry").cardEffectDefinitions().map((entry) => [entry.id, entry]));
  const missing = COLLECTION_CARDS
    .filter((card) => {
      const effectId = require("../../shared/duel-rules/effectRegistry").defaultCardEffect(card.id)?.id;
      const handler = effectDefinitions.get(effectId)?.handler;
      const behaviorNeedle = ["catalog-faction-identity", "catalog-faction-aura", "catalog-alien-resource", "frumo-tide-doctrine", "frumo-face-card", "bizi-optimization-doctrine", "bizi-face-card", "printed-value-only"].includes(handler) ? handler : card.id;
      return !behaviorTests.includes(`"${behaviorNeedle}"`);
    })
    .map((card) => card.id);

  assert.deepEqual(missing, []);
});

test("does not publish constructed effects that require illegal multi-card blocks", () => {
  for (const card of COLLECTION_CARDS) {
    assert.doesNotMatch(card.text, /block with two or more cards/i, card.id);
  }
});

test("serves the validated public content manifest", async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/game-content`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.match(body.content.contentVersion, /^gauntlet-content-[a-f0-9]{64}$/);
  assert.equal(body.content.rulesVersion, RULES_VERSION);
  assert.equal(body.content.campaigns.rumin.chapters.length, 12);
});

test("draft projection keeps a player's pack private and never publishes bot picks", () => {
  const card = getPublicGameContent().cards.find((entry) => entry.factionId === "zynarth");
  const roomState = {
    roomCode: "PRIVATE",
    lobby: { players: { 1: { accountName: "Drafter", connected: true } }, spectators: [] },
    draft: {
      status: "drafting", league: false, botDraft: true, maxPlayers: 8, packsPerPlayer: 3, packSize: 13,
      activePlayers: [1], round: 1, pickNumber: 1, direction: "left", baseDeck: { cardCount: 52 },
      currentPacks: { 1: { cards: [{ ...card, draftCopyId: "private-card" }] } },
      draftedPools: { 1: [] }, deckAdditions: { 1: [] }, botPickLog: ["Bot picked a mythic card."]
    }
  };
  const viewer = __test.sanitizeDraftForViewer(roomState, 1);
  const spectator = __test.sanitizeDraftForViewer(roomState, null);
  assert.equal(Object.hasOwn(viewer, "botPickLog"), false);
  assert.equal(Object.hasOwn(spectator, "botPickLog"), false);
  assert.equal(viewer.myCurrentPack.cards[0].id, card.id);
  assert.equal(spectator.myCurrentPack, null);
});

test("draft sets publish their factions and packs stay inside the selected set", () => {
  const content = getPublicGameContent();
  assert.deepEqual(content.draftSets, DRAFT_SETS);

  const initiative = DRAFT_SETS.find((set) => set.id === "initiative");
  const beyond = DRAFT_SETS.find((set) => set.id === "reath-beyond");
  for (let run = 0; run < 20; run += 1) {
    const initiativePack = __test.createDraftPack(1, initiative.factionIds);
    assert.equal(initiativePack.cards.length, 13);
    assert.deepEqual([...new Set(initiativePack.cards.map((card) => card.suit))].sort(), ["clubs", "diamonds", "hearts", "spades"]);
    assert.equal(initiativePack.cards.every((card) => card.factionId === "neutral" || initiative.factionIds.includes(card.factionId)), true);
    const beyondPack = __test.createDraftPack(1, beyond.factionIds);
    assert.equal(beyondPack.cards.length, 13);
    assert.deepEqual([...new Set(beyondPack.cards.map((card) => card.suit))].sort(), ["clubs", "diamonds", "hearts", "spades"]);
    assert.equal(beyondPack.cards.every((card) => card.factionId === "neutral" || beyond.factionIds.includes(card.factionId)), true);
  }

  const room = __test.createDraftRoom({ setId: "reath-beyond" });
  room.lobby.players[1].connected = true;
  room.lobby.players[2].connected = true;
  __test.startDraft(room);
  const allCards = Object.values(room.draft.currentPacks).flatMap((pack) => pack.cards);
  assert.equal(allCards.every((card) => card.factionId === "neutral" || beyond.factionIds.includes(card.factionId)), true);
  assert.equal(__test.sanitizeDraftForViewer(room, 1).setId, "reath-beyond");
  const sealedRoom = __test.createDraftRoom({ setId: "reath-beyond", sealed: true });
  sealedRoom.lobby.players[1].connected = true;
  __test.openSealedPool(sealedRoom, 1);
  const sealedView = __test.sanitizeDraftForViewer(sealedRoom, 1);
  const sealedSpectator = __test.sanitizeDraftForViewer(sealedRoom, null);
  assert.equal(sealedView.sealed, true);
  assert.equal(sealedView.status, "building");
  assert.equal(sealedView.myPool.length, 78);
  assert.equal(sealedView.myPool.every((card) => card.factionId === "neutral" || beyond.factionIds.includes(card.factionId)), true);
  assert.equal(sealedSpectator.myPool.length, 0);
  for (const set of DRAFT_SETS) {
    const draftRoom = __test.createDraftRoom({ setId: set.id });
    const setSealedRoom = __test.createDraftRoom({ setId: set.id, sealed: true });
    assert.equal(draftRoom.draft.setId, set.id);
    assert.equal(setSealedRoom.draft.setId, set.id);
    __test.rooms.delete(draftRoom.roomCode);
    __test.rooms.delete(setSealedRoom.roomCode);
  }
  __test.rooms.delete(room.roomCode);
  __test.rooms.delete(sealedRoom.roomCode);
});
