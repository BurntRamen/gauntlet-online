const { navigatePlayer, setGuestName, openCampaign } = require("./player-navigation");
const { test, expect: baseExpect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const { io } = require("socket.io-client");

const VOICE_ASSET_PATHS = require("../server/contentAssetManifest.json").entries.filter((entry) => entry.source.includes("/voices/")).map((entry) => entry.path);

const SERVER_URL = process.env.GAUNTLET_E2E_SERVER_URL || "http://127.0.0.1:4100";
const softwareGraphics = process.env.GAUNTLET_E2E_SOFTWARE_GL === "true"
  || (process.env.CI === "true" && process.platform === "linux");
// These are multi-client correctness journeys, not frame-rate benchmarks.
// GPU-less runners need time to present queued events on every client.
const expect = baseExpect.configure({ timeout: softwareGraphics ? 30000 : 10000 });

async function openRuminCampaign(page) {
  await openCampaign(page, "Rumin");
}

async function dismissTutorialGuide(page) {
  const guide = page.getByRole("dialog", { name: "Tutorial guidance" });
  if (await guide.isVisible()) await guide.getByRole("button", { name: "Turn guide off" }).click();
}

test.beforeAll(async ({ browser }) => {
  if (process.env.CI !== "true") return;
  const session = await browser.newBrowserCDPSession();
  try {
    const { gpu } = await session.send("SystemInfo.getInfo");
    console.info("CI graphics backend:", gpu?.auxAttributes?.glRenderer
      || gpu?.auxAttributes?.gl_renderer || gpu?.devices?.[0]?.deviceString || "unreported");
  } catch (error) {
    console.info("CI graphics diagnostic unavailable:", error.message);
  } finally {
    await session.detach();
  }
});

function waitForEvent(socket, eventName, predicate = () => true, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off(eventName, onEvent);
      reject(new Error(`Timed out waiting for ${eventName}.`));
    }, timeoutMs);
    function onEvent(payload) {
      if (!predicate(payload)) return;
      clearTimeout(timeout);
      socket.off(eventName, onEvent);
      resolve(payload);
    }
    socket.on(eventName, onEvent);
  });
}

async function connectSeedClient() {
  const socket = io(SERVER_URL, {
    autoConnect: false,
    forceNew: true,
    transports: ["websocket"]
  });
  const connected = waitForEvent(socket, "connect");
  socket.connect();
  await connected;
  return socket;
}

async function prepareGuest(page, baseURL, name, playView = "tables") {
  await page.goto(baseURL);
  await setGuestName(page, name);
  await navigatePlayer(page, "play", playView);
}

async function createBasicRoom(hostPage) {
  await hostPage.getByRole("button", { name: /Duel/ }).click();
  await expect(hostPage.getByText("Table Command")).toBeVisible();
  await hostPage.getByRole("button", { name: "Basic Mode" }).click();
  return hostPage.getByLabel("Room code").inputValue();
}

async function createFactionRoom(hostPage) {
  await hostPage.getByRole("button", { name: /Duel/ }).click();
  await expect(hostPage.getByText("Table Command")).toBeVisible();
  return hostPage.getByLabel("Room code").inputValue();
}

async function chooseLobbyFaction(page, factionName) {
  const faction = page.getByRole("tab", { name: new RegExp(`^${factionName}\\b`) });
  if (!await faction.isVisible()) {
    await page.getByRole("button", { name: /^Explore all \d+ factions$/ }).click();
  }
  await faction.click();
  await page.getByRole("button", { name: `Choose ${factionName}` }).click();
}

async function joinRoom(guestPage, roomCode) {
  await guestPage.getByLabel("Room code").fill(roomCode);
  await guestPage.getByRole("button", { name: "Join as Player" }).click();
  await expect(guestPage.getByText("Table Command")).toBeVisible();
}

function currentAction(page) {
  return page.getByRole("region", { name: "Current match action" });
}

async function waitForPlaybackSettled(page) {
  const match = page.getByTestId("production-babylon-match");
  await expect(match).toHaveAttribute("data-playback-catching-up", "false", { timeout: 15000 });
  await expect(match).toHaveAttribute("data-playback-queued-frames", "0");
  await expect(match).toHaveAttribute("data-active-event-type", "");
  await expect(match).toHaveAttribute("data-active-transition-count", "0");
}

async function expectNativeSceneDiagnostics(page) {
  const match = page.getByTestId("production-babylon-match");
  await expect(match).toHaveAttribute("data-scene-contract", "gauntlet.board-stage.native.v1");
  await expect(match).toHaveAttribute("data-board-module-count", "10");
  await expect(match).toHaveAttribute("data-duplicate-visible-identity-count", "0");
  await expect(match).toHaveAttribute("data-structural-composite-raster-count", "0");
  // HUD reservations can legitimately make a desktop's usable table ultrawide.
  await expect(match).toHaveAttribute("data-layout-profile", /^(desktop|portrait|short-landscape|ultrawide)$/);
}

async function openAccessibleControls(page) {
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "h" })));
  await expect(page.getByRole("region", { name: "Keyboard match controls" })).toBeAttached();
}

async function clickHandCardByValue(page, direction = "lowest") {
  const buttons = page.locator('[data-match-zone="hand"]:not(:disabled)');
  const candidates = [];
  for (let index = 0; index < await buttons.count(); index += 1) {
    const button = buttons.nth(index);
    if (await button.getAttribute("aria-pressed") === "true") continue;
    const label = await button.getAttribute("aria-label") || "";
    const value = Number(label.match(/value\s+(\d+)/i)?.[1] || 0);
    candidates.push({ button, value });
  }
  expect(candidates.length).toBeGreaterThan(0);
  candidates.sort((left, right) => direction === "highest"
    ? right.value - left.value
    : left.value - right.value);
  // Hand controls are the semantic keyboard/screen-reader mirror for Babylon
  // meshes. Focus and activate them as a keyboard user would; pointer clicks
  // belong to the visible card meshes on the canvas.
  await candidates[0].button.focus();
  await expect(candidates[0].button).toBeEnabled();
  await candidates[0].button.press("Enter");
}

async function activateLaneButton(page, name) {
  const button = page.getByRole("button", { name, exact: true });
  // Keyboard press does not perform Playwright's enabled/actionable checks.
  // The authoritative HUD can update before the playback input lock releases.
  await expect(button).toBeEnabled();
  await button.focus();
  await button.press("Enter");
}

async function payUntilEnabled(page, confirmationName) {
  const confirmation = currentAction(page).getByRole("button", { name: confirmationName });
  const paymentTotal = currentAction(page).getByRole("status").locator("strong");
  for (let selection = 0; selection < 8; selection += 1) {
    const [total, required] = String(await paymentTotal.textContent())
      .split("/")
      .map((value) => Number(value.trim()));
    if (total >= required) break;
    await clickHandCardByValue(page, "highest");
  }
  await expect.poll(async () => {
    const [total, required] = String(await paymentTotal.textContent()).split("/").map((value) => Number(value.trim()));
    return total >= required;
  }).toBe(true);
  await expect(confirmation).toBeEnabled();
}

async function localLife(page) {
  return Number(await page.locator(".production-player-plate-bottom .production-life strong").textContent());
}

let registrationSequence = 0;
async function registerTestAccount(request, name) {
  // Each account fixture models its own client address, instead of exhausting
  // the unchanged five-signup quota for every scenario on one loopback IP.
  if (new URL(SERVER_URL).hostname !== "127.0.0.1") throw new Error("Local fixtures only.");
  const response = await request.post(`${SERVER_URL}/api/auth/register`, {
    headers: { "x-forwarded-for": `192.0.2.${++registrationSequence}` },
    data: { name, password: "Babylon-Test-Password-42" }
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function prepareAccount(page, token, baseURL, queuePage = "compete") {
  await page.addInitScript((authToken) => {
    window.localStorage.setItem("gauntlet_auth_token", authToken);
  }, token);
  await page.goto(baseURL);
  await navigatePlayer(page, queuePage, queuePage === "draft" ? "league" : "ranked");
}

function seedDraftDecks(accounts) {
  const accountFile = path.resolve(__dirname, "../.playwright-data/accounts.json");
  const store = JSON.parse(fs.readFileSync(accountFile, "utf8"));
  accounts.forEach(({ account }, index) => {
    const stored = store.accounts.find((candidate) => candidate.id === account.id);
    if (!stored) throw new Error(`Could not seed draft deck for ${account.name}.`);
    stored.stats = stored.stats || {};
    stored.stats.savedDraftDeck = {
      name: `${account.name} Browser Draft`,
      factionId: "rumin",
      factionName: "Rumin",
      draftType: "player",
      cards: [{
        id: `browser-draft-${index}`,
        definitionId: "rumin-browser-draft-scout",
        name: "Browser Draft Scout",
        factionId: "rumin",
        value: 3,
        suit: index === 0 ? "hearts" : "spades",
        replacementSuit: index === 0 ? "hearts" : "spades",
        type: "unit",
        text: "Browser-seeded finalized draft card."
      }]
    };
  });
  fs.writeFileSync(accountFile, JSON.stringify(store, null, 2));
}

async function prepareCampaignNearVictory(page) {
  const session = await page.evaluate(() => ({
    roomCode: window.localStorage.getItem("gauntlet_room_code")
  }));
  const setupSocket = await connectSeedClient();
  try {
    const statePromise = waitForEvent(setupSocket, "state", (state) => state.phase === "priority");
    setupSocket.emit("reconnectToRoom", {
      roomCode: session.roomCode,
      role: "spectator"
    });
    await statePromise;
    const prepared = await new Promise((resolve, reject) => {
      setupSocket.timeout(5000).emit("e2ePrepareCampaignCompletion", (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    expect(prepared.ok).toBeTruthy();
  } finally {
    setupSocket.disconnect();
  }
}

async function finishPreparedCampaign(page) {
  await prepareCampaignNearVictory(page);
  const passPriority = page.getByRole("region", { name: "Current match action" })
    .getByRole("button", { name: "Pass Priority" });
  await expect(passPriority).toBeEnabled();
  await passPriority.click();
  await expect(page.getByRole("heading", { name: "Victory" })).toBeVisible();
}

test("normal browser lobby flow starts and finishes a live Babylon Basic match", async ({ browser, baseURL }) => {
  test.setTimeout(softwareGraphics ? 360000 : 90000);
  const hostContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const guestContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const spectatorContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const hostPage = await hostContext.newPage();
  const guestPage = await guestContext.newPage();
  const spectatorPage = await spectatorContext.newPage();

  await prepareGuest(hostPage, baseURL, "Lobby Host");
  const roomCode = await createBasicRoom(hostPage);
  expect(roomCode).toMatch(/^[A-Z0-9]+$/);

  await prepareGuest(guestPage, baseURL, "Lobby Guest");
  await joinRoom(guestPage, roomCode);
  await expect(hostPage.getByText("Lobby Guest")).toBeVisible();

  // Load the spectator shell before the player scenes use the software GPU.
  await prepareGuest(spectatorPage, baseURL, "Lobby Spectator");
  await hostPage.getByRole("button", { name: "Confirm Start" }).click();
  await expect(hostPage.getByRole("button", { name: "Waiting for Other Player" })).toBeVisible();
  await guestPage.getByRole("button", { name: "Confirm Start" }).click();

  for (const page of [hostPage, guestPage]) {
    await expect(page.getByTestId("production-babylon-match")).toBeVisible();
    await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
    await expect(page.getByTestId("production-babylon-match")).toHaveAttribute("data-ruleset", "basic");
    await expect(page.getByTestId("production-babylon-match")).toHaveAttribute("data-opponent-kind", "human");
    await expect(page.getByTestId("production-babylon-match")).toHaveAttribute("data-presentation-kit", "gauntlet-core-v1");
    await expect(page.getByTestId("production-babylon-match")).toHaveAttribute("data-presentation-status", "approved");
    await expect(page.getByText("Developer tools")).toHaveCount(0);
    await expectNativeSceneDiagnostics(page);
  }

  await spectatorPage.getByLabel("Room code").fill(roomCode);
  await spectatorPage.getByRole("button", { name: "Spectate" }).click();
  await expect(spectatorPage.getByText("Spectator view")).toBeVisible({
    timeout: softwareGraphics ? 90000 : 10000
  });
  await expect(spectatorPage.locator('[data-match-zone="hand"]')).toHaveCount(0);
  await expect(spectatorPage.getByRole("button", { name: "Pass Priority" })).toHaveCount(0);
  // Its privacy checks are complete. Do not keep an unused WebGL client
  // competing with the two players on the runner's shared software GPU.
  await spectatorPage.close();

  const priorityPage = await hostPage.locator(".production-player-plate-bottom.has-priority").isVisible()
    ? hostPage
    : guestPage;
  const waitingPage = priorityPage === hostPage ? guestPage : hostPage;
  await currentAction(priorityPage).getByRole("button", { name: "Pass Priority" }).click();
  await expect(waitingPage.locator(".production-player-plate-bottom.has-priority")).toBeVisible();

  await waitingPage.getByText("Match", { exact: true }).click();
  await waitingPage.getByRole("button", { name: "Match log" }).click();
  await expect(waitingPage.getByRole("dialog", { name: "Match log" })).toBeVisible();
  await waitingPage.getByRole("button", { name: "Close" }).click();
  await waitingPage.getByRole("button", { name: "Mute sound" }).click();
  await expect(waitingPage.getByRole("button", { name: "Enable sound" })).toBeVisible();
  await waitingPage.getByRole("button", { name: "Offer draw" }).click();

  await expect(priorityPage.getByRole("status", { name: "Draw offer" })).toBeVisible();
  await priorityPage.getByRole("button", { name: "Decline" }).click();
  await expect(priorityPage.locator(".production-match-feed")).toContainText("Draw offer declined.");

  await waitingPage.getByRole("button", { name: "Concede" }).click();
  const confirmation = waitingPage.getByRole("group", { name: "Confirm concession" });
  await confirmation.getByRole("button", { name: "Confirm" }).click();

  await expect(waitingPage.getByRole("heading", { name: "Defeat" })).toBeVisible();
  await expect(priorityPage.getByRole("heading", { name: "Victory" })).toBeVisible();

  await priorityPage.getByRole("button", { name: "Request Rematch" }).click();
  await expect(waitingPage.getByRole("button", { name: "Accept Rematch" })).toBeVisible();
  await waitingPage.getByRole("button", { name: "Decline Rematch" }).click();
  await expect(priorityPage.getByRole("dialog").getByText(/declined the rematch/i)).toBeVisible();
  await waitingPage.close();

  await priorityPage.getByRole("button", { name: "Watch Replay" }).click();
  await expect(priorityPage).toHaveURL(/[?&]replay=1(?:&|$)/);
  const replayStartup = softwareGraphics ? 60000 : 15000;
  await expect(priorityPage.locator(".match-replay-page")).toHaveAttribute("data-replay-mode", "public-state-frames", { timeout: replayStartup });
  await expect(priorityPage.locator("canvas.babylon-match-canvas")).toBeVisible({ timeout: replayStartup });
  await expectNativeSceneDiagnostics(priorityPage);
  await expect(priorityPage.getByLabel("Focused public cards")).toHaveCount(0);
  await priorityPage.getByRole("button", { name: "Match History", exact: true }).click();
  const history = priorityPage.getByRole("region", { name: "Match history", exact: true });
  await expect(history).toContainText("identities obscured");
  await expect(history).toContainText("After command");
  await priorityPage.screenshot({ path: test.info().outputPath("match-history.png") });
  const transcriptDownload = priorityPage.waitForEvent("download");
  await history.getByRole("button", { name: "Export TXT" }).click();
  expect((await transcriptDownload).suggestedFilename()).toMatch(/^gauntlet-match-.*\.txt$/);
  await history.getByRole("button", { name: "Close match history" }).click();
  const replayNext = priorityPage.getByRole("button", { name: "Next action" });
  if (await replayNext.isEnabled()) {
    await replayNext.click();
    await expectNativeSceneDiagnostics(priorityPage);
    await priorityPage.getByRole("button", { name: "Previous action" }).click();
    await expectNativeSceneDiagnostics(priorityPage);
  }

  await hostContext.close();
  await guestContext.close();
  await spectatorContext.close();
});

test("live Basic undo, draw, and accepted rematch reconcile through the production experience", async ({ browser, baseURL }) => {
  test.setTimeout(softwareGraphics ? 150000 : 90000);
  const hostContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const guestContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const hostPage = await hostContext.newPage();
  const guestPage = await guestContext.newPage();

  await prepareGuest(hostPage, baseURL, "Utility Host");
  const roomCode = await createBasicRoom(hostPage);
  await prepareGuest(guestPage, baseURL, "Utility Guest");
  await joinRoom(guestPage, roomCode);
  await hostPage.getByRole("button", { name: "Confirm Start" }).click();
  await guestPage.getByRole("button", { name: "Confirm Start" }).click();
  await expect(hostPage.getByTestId("production-babylon-match")).toBeVisible();
  await expect(guestPage.getByTestId("production-babylon-match")).toBeVisible();

  const originalMatchId = await hostPage.getByTestId("production-babylon-match").getAttribute("data-match-id");
  const priorityPage = await hostPage.locator(".production-player-plate-bottom.has-priority").isVisible()
    ? hostPage
    : guestPage;
  const otherPage = priorityPage === hostPage ? guestPage : hostPage;

  await priorityPage.getByText("Match", { exact: true }).click();
  await priorityPage.getByRole("button", { name: "Request undo" }).click();
  await expect(priorityPage.locator(".production-match-feed")).toContainText("No recent move available to undo.");

  await currentAction(priorityPage).getByRole("button", { name: "Pass Priority" }).click();
  await expect(otherPage.locator(".production-player-plate-bottom.has-priority")).toBeVisible();
  const revisionAfterPass = Number(
    await priorityPage.getByTestId("production-babylon-match").getAttribute("data-revision")
  );
  await priorityPage.getByRole("button", { name: "Request undo" }).click();
  const undoRequest = otherPage.getByRole("status", { name: "Undo request" });
  await expect(undoRequest).toBeVisible();
  await undoRequest.getByRole("button", { name: "Approve" }).click();
  await expect(priorityPage.locator(".production-player-plate-bottom.has-priority")).toBeVisible();
  await expect.poll(async () => Number(
    await priorityPage.getByTestId("production-babylon-match").getAttribute("data-revision")
  )).toBeGreaterThan(revisionAfterPass);

  await priorityPage.getByRole("button", { name: "Offer draw" }).click();
  const drawOffer = otherPage.getByRole("status", { name: "Draw offer" });
  await expect(drawOffer).toBeVisible();
  await drawOffer.getByRole("button", { name: "Accept" }).click();
  await expect(priorityPage.getByRole("heading", { name: "Draw" })).toBeVisible();
  await expect(otherPage.getByRole("heading", { name: "Draw" })).toBeVisible();

  await priorityPage.getByRole("button", { name: "Request Rematch" }).click();
  await otherPage.getByRole("button", { name: "Accept Rematch" }).click();
  await expect(hostPage.getByTestId("production-babylon-match")).toHaveCount(0);
  await expect(hostPage.getByRole("button", { name: "Confirm Start" })).toBeVisible();
  await expect(guestPage.getByRole("button", { name: "Confirm Start" })).toBeVisible();
  await hostPage.getByRole("button", { name: "Confirm Start" }).click();
  await guestPage.getByRole("button", { name: "Confirm Start" }).click();
  await expect(hostPage.getByTestId("production-babylon-match")).toBeVisible();
  await expect(hostPage.getByTestId("production-babylon-match")).not.toHaveAttribute("data-match-id", originalMatchId);

  await hostContext.close();
  await guestContext.close();
});

for (const profile of ["desktop", "phone"]) {
test(`two ordinary ${profile} browser clients complete live Basic combat and placement through semantic commands`, async ({ browser, baseURL }) => {
  test.setTimeout(softwareGraphics ? 300000 : 120000);
  const hostContext = await browser.newContext({ viewport: profile === "phone"
    ? { width: 390, height: 844 } : { width: 1366, height: 768 }, hasTouch: profile === "phone" });
  const guestContext = await browser.newContext({ viewport: profile === "phone"
    ? { width: 844, height: 390 } : { width: 1366, height: 768 }, hasTouch: profile === "phone" });
  const hostPage = await hostContext.newPage();
  const guestPage = await guestContext.newPage();

  await prepareGuest(hostPage, baseURL, "Combat Host");
  const roomCode = await createBasicRoom(hostPage);
  await prepareGuest(guestPage, baseURL, "Combat Guest");
  await joinRoom(guestPage, roomCode);
  await expect(hostPage.getByText("Combat Guest")).toBeVisible();

  await hostPage.getByRole("button", { name: "Confirm Start" }).click();
  await guestPage.getByRole("button", { name: "Confirm Start" }).click();
  await expect(hostPage.getByTestId("production-babylon-match")).toBeVisible();
  await expect(guestPage.getByTestId("production-babylon-match")).toBeVisible();
  await openAccessibleControls(hostPage);
  await openAccessibleControls(guestPage);

  if (profile === "phone") {
    for (const page of [hostPage, guestPage]) {
      await expect(page.getByTestId("production-babylon-match")).toHaveAttribute("data-hand-presentation", "rail");
      await expect(page.locator(".phone-hand-card")).toHaveCount(8);
      await page.getByRole("button", { name: "Board & plays" }).click();
      const board = page.getByRole("dialog", { name: "Board & plays" });
      await expect(board.getByRole("region", { name: "Battlefield lanes" })
        .getByRole("heading", { name: "Lane 1" })).toBeVisible();
      await board.getByRole("button", { name: "Close" }).click();
      await expect.poll(() => page.locator(".phone-hand-card").first().evaluate((card) => {
        const { width, height } = card.getBoundingClientRect();
        const fittedHeight = Math.min(151, window.innerHeight * 0.36);
        return Math.abs(height - fittedHeight) < 1 && Math.abs(width / height - 0.714) < 0.02;
      })).toBe(true);
      await expectNativeSceneDiagnostics(page);
    }
  }

  const startingPage = await hostPage.locator(".production-player-plate-bottom.has-priority").isVisible()
    ? hostPage
    : guestPage;
  const otherPage = startingPage === hostPage ? guestPage : hostPage;

  await currentAction(startingPage).getByRole("button", { name: "Pass Priority" }).click();
  await expect(otherPage.locator(".production-player-plate-bottom.has-priority")).toBeVisible();
  await currentAction(otherPage).getByRole("button", { name: "Pass Priority" }).click();

  for (let opportunity = 1; opportunity <= 6; opportunity += 1) {
    const actingPage = opportunity % 2 === 1 ? startingPage : otherPage;
    const lane = Math.ceil(opportunity / 2);
    await expect(currentAction(actingPage)).toContainText(
      new RegExp(`Placement ${opportunity} of 6.*Lane ${lane}`)
    );
    if (opportunity === 6) {
      await currentAction(actingPage).getByRole("button", { name: "Skip Lane" }).click();
    } else {
      await clickHandCardByValue(actingPage, "lowest");
      await currentAction(actingPage).getByRole("button", { name: "Place Facedown" }).click();
    }
  }

  await expect(otherPage.locator(".production-turn-marker")).toContainText("Turn 2");
  await expect(otherPage.locator(".production-player-plate-bottom.has-priority")).toBeVisible();
  await expect(otherPage.getByRole("button", { name: "Lane 3" })).toBeDisabled();
  await expect(otherPage.getByRole("list", { name: "Unavailable lane reasons" }))
    .toContainText("Lane 3 has no face-down card available to attack.");
  await waitForPlaybackSettled(otherPage);
  const actorCountBeforeSelection = Number(
    await otherPage.getByTestId("production-babylon-match").getAttribute("data-card-actor-count")
  );

  // Independent hand combat with a paid hand block.
  await clickHandCardByValue(otherPage, "lowest");
  await expect(currentAction(otherPage)).toContainText("independent hand attack");
  await expect(otherPage.getByTestId("production-babylon-match")).toHaveAttribute(
    "data-card-actor-count",
    String(actorCountBeforeSelection)
  );
  await expect(otherPage.getByTestId("production-babylon-match")).toHaveAttribute("data-active-transition-count", "0");
  await payUntilEnabled(otherPage, "Confirm Attack");
  await expect(otherPage.getByTestId("production-babylon-match")).toHaveAttribute(
    "data-card-actor-count",
    String(actorCountBeforeSelection)
  );
  await expect(otherPage.getByTestId("production-babylon-match")).toHaveAttribute("data-active-transition-count", "0");
  await currentAction(otherPage).getByRole("button", { name: "Confirm Attack" }).click();

  await expect(currentAction(startingPage)).toContainText(/may block or decline/i);
  await expect(currentAction(startingPage).getByRole("button", { name: "Take Damage", exact: true })).toBeEnabled();
  await expect(currentAction(otherPage).getByRole("button", { name: "Resolve Combat", exact: true })).toBeDisabled();
  await clickHandCardByValue(startingPage, "lowest");
  await clickHandCardByValue(startingPage, "lowest");
  const selectedBlocker = startingPage.locator('[data-match-zone="hand"][aria-label*="selected blocker"]');
  await expect(selectedBlocker).toHaveCount(1);
  await selectedBlocker.focus();
  await selectedBlocker.press("Enter");
  await expect(selectedBlocker).toHaveCount(0);
  await clickHandCardByValue(startingPage, "lowest");
  await payUntilEnabled(startingPage, "Confirm Block");
  await currentAction(startingPage).getByRole("button", { name: "Confirm Block" }).click();
  await waitForPlaybackSettled(startingPage);
  await expectNativeSceneDiagnostics(startingPage);
  await expect(startingPage.locator(".production-player-plate-bottom.has-priority")).toBeVisible();

  // Lane 1 resolves unblocked and visibly changes life.
  const lifeBeforeDamage = await localLife(otherPage);
  await activateLaneButton(startingPage, "Lane 1");
  await expect(currentAction(startingPage)).toContainText(/Lane 1 attack/i);
  await payUntilEnabled(startingPage, "Confirm Attack");
  await currentAction(startingPage).getByRole("button", { name: "Confirm Attack" }).click();
  await expect(currentAction(otherPage)).toContainText(/attacked from Lane 1.*may block or decline/i);
  await currentAction(otherPage).getByRole("button", { name: "Take Damage" }).click();
  await expect.poll(() => localLife(otherPage)).toBeLessThan(lifeBeforeDamage);
  await waitForPlaybackSettled(otherPage);
  await expect(otherPage.locator(".production-player-plate-bottom.has-priority")).toBeVisible();

  // Lane 2 proves that a placed lane can attack and only its same-lane card can block.
  await activateLaneButton(otherPage, "Lane 2");
  await expect(currentAction(otherPage)).toContainText(/Lane 2 attack/i);
  await payUntilEnabled(otherPage, "Confirm Attack");
  await currentAction(otherPage).getByRole("button", { name: "Confirm Attack" }).click();
  await expect(currentAction(startingPage)).toContainText(/attacked from Lane 2.*may block or decline/i);
  await expect(startingPage.getByRole("button", { name: "Lane 1" })).toBeDisabled();
  await expect(startingPage.getByRole("button", { name: "Lane 2" })).toBeEnabled();
  await activateLaneButton(startingPage, "Lane 2");
  await expect(currentAction(startingPage)).toContainText(/Same-lane blocker/i);
  await payUntilEnabled(startingPage, "Confirm Block");
  await currentAction(startingPage).getByRole("button", { name: "Confirm Block" }).click();
  await waitForPlaybackSettled(startingPage);
  await expect(startingPage.locator(".production-player-plate-bottom.has-priority")).toBeVisible();

  await hostContext.close();
  await guestContext.close();
});

}

test("normal faction lobby entry executes Polea and Lafayette through live semantic commands", async ({ browser, baseURL }) => {
  test.setTimeout(90000);
  const hostContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const guestContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const hostPage = await hostContext.newPage();
  const guestPage = await guestContext.newPage();

  await prepareGuest(hostPage, baseURL, "Faction Host");
  const roomCode = await createFactionRoom(hostPage);
  await prepareGuest(guestPage, baseURL, "Faction Guest");
  await joinRoom(guestPage, roomCode);
  await chooseLobbyFaction(hostPage, "Frumo");
  await chooseLobbyFaction(guestPage, "Frumo");
  await hostPage.getByRole("button", { name: "Confirm Start" }).click();
  await guestPage.getByRole("button", { name: "Confirm Start" }).click();
  await expect(hostPage.getByTestId("production-babylon-match")).toHaveAttribute("data-ruleset", "factions");
  await expect(guestPage.getByTestId("production-babylon-match")).toHaveAttribute("data-ruleset", "factions");

  const priorityPage = await hostPage.locator(".production-player-plate-bottom.has-priority").isVisible()
    ? hostPage
    : guestPage;
  await openAccessibleControls(priorityPage);
  const revisionBeforePolea = Number(
    await priorityPage.getByTestId("production-babylon-match").getAttribute("data-revision")
  );
  await priorityPage.getByText("Match", { exact: true }).click();
  await priorityPage.locator(".production-match-utilities").getByRole("button", { name: "Faction abilities" }).click();
  const factionAbilities = priorityPage.getByRole("dialog", { name: "Faction abilities" });
  await expect(factionAbilities).toBeVisible();
  await expect(factionAbilities).toContainText(/Lord Commander Polea/i);
  await factionAbilities.getByRole("button", { name: /Polea.*place a hand card/i }).click();
  await expect(factionAbilities).not.toBeVisible();
  await expect(currentAction(priorityPage)).toContainText(/hand card.*empty lane/i);
  await priorityPage.locator('[data-match-zone="hand"]:not(:disabled)').first().focus();
  await priorityPage.locator('[data-match-zone="hand"]:not(:disabled)').first().press("Enter");
  await activateLaneButton(priorityPage, "Lane 1");
  await currentAction(priorityPage).getByRole("button", { name: "Confirm Placement" }).click();
  await expect.poll(async () => Number(
    await priorityPage.getByTestId("production-babylon-match").getAttribute("data-revision")
  )).toBeGreaterThan(revisionBeforePolea);
  await expect(priorityPage.getByRole("button", { name: "Lane 1" })).toBeEnabled();

  const revisionBeforeLafayette = Number(
    await priorityPage.getByTestId("production-babylon-match").getAttribute("data-revision")
  );
  await priorityPage.locator(".production-player-plate-bottom").getByRole("button", { name: "Faction abilities" }).click();
  await priorityPage.locator(".production-faction-reference-actions")
    .getByRole("button", { name: /Lafayette.*switch hand and lane/i })
    .click();
  await priorityPage.locator('[data-match-zone="hand"]:not(:disabled)').first().focus();
  await priorityPage.locator('[data-match-zone="hand"]:not(:disabled)').first().press("Enter");
  await activateLaneButton(priorityPage, "Lane 1");
  await currentAction(priorityPage).getByRole("button", { name: "Confirm Swap" }).click();
  await expect.poll(async () => Number(
    await priorityPage.getByTestId("production-babylon-match").getAttribute("data-revision")
  )).toBeGreaterThan(revisionBeforeLafayette);
  await priorityPage.getByText("Match", { exact: true }).click();
  await priorityPage.getByRole("button", { name: "Match log" }).click();
  const matchLog = priorityPage.getByRole("dialog", { name: "Match log" });
  await expect(matchLog).toContainText(/used Polea/i);
  await expect(matchLog).toContainText(/used Lafayette/i);

  await hostContext.close();
  await guestContext.close();
});

test("normal Training Grounds entry uses the shared Babylon match and semantic AI", async ({ page, baseURL }) => {
  test.setTimeout(60000);
  await prepareGuest(page, baseURL, "AI Trainee", "");
  await page.getByRole("button", { name: "Start Basic vs AI", exact: true }).click();

  const match = page.getByTestId("production-babylon-match");
  await expect(match).toBeVisible();
  await expect(match).toHaveAttribute("data-ruleset", "basic");
  await expect(match).toHaveAttribute("data-opponent-kind", "trainingAi");
  await expect(match).toHaveAttribute("data-presentation-status", "approved");
  await expect(page.locator(".production-player-plate-top")).toContainText("Training AI");

  const initialRevision = Number(await match.getAttribute("data-revision"));
  const pass = page.getByRole("region", { name: "Current match action" })
    .getByRole("button", { name: "Pass Priority" });
  if (await pass.isEnabled()) await pass.click();

  await expect.poll(async () => Number(
    await page.getByTestId("production-babylon-match").getAttribute("data-revision")
  )).toBeGreaterThan(initialRevision);
  await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
});

test("capture current match baseline through normal local practice and campaign routes", async ({ browser, baseURL }) => {
  test.skip(!process.env.MATCH_BASELINE_OUTPUT, "Opt-in baseline capture; never overwrite qualification evidence.");
  test.setTimeout(120000);
  const artifactRoot = path.resolve(__dirname, "../artifacts/match-redesign");
  const output = path.resolve(process.env.MATCH_BASELINE_OUTPUT);
  const relative = path.relative(artifactRoot, output);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative) || fs.existsSync(output)) {
    throw new Error("Baseline output must be a new directory inside artifacts/match-redesign.");
  }
  fs.mkdirSync(output, { recursive: true });
  const profiles = [
    { name: "desktop", width: 1440, height: 900 },
    { name: "tablet", width: 1024, height: 768 },
    { name: "phone-portrait", width: 390, height: 844 },
    { name: "short-landscape", width: 844, height: 390 }
  ];
  for (const route of ["practice", "campaign"]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await prepareGuest(page, baseURL, "Baseline Reviewer", "");
    if (route === "practice") {
      await page.getByRole("button", { name: "Start Basic vs AI", exact: true }).click();
    } else {
      await navigatePlayer(page, "campaign");
      await openRuminCampaign(page);
      await page.getByRole("button", { name: "Begin Battle", exact: true }).first().click();
    }
    const match = page.getByTestId("production-babylon-match");
    await expect(match).toBeVisible();
    await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
    for (const profile of profiles) {
      await page.setViewportSize({ width: profile.width, height: profile.height });
      await expectNativeSceneDiagnostics(page);
      const phone = profile.name === "phone-portrait" || profile.name === "short-landscape";
      await expect(match).toHaveAttribute("data-hand-presentation", phone ? "rail" : "canvas");
      if (phone) {
        await expect(match).toHaveAttribute("data-layout-profile", profile.name === "phone-portrait" ? "portrait" : "short-landscape");
        await expect.poll(() => page.locator(".phone-hand-card img").evaluateAll((images) =>
          images.length > 0 && images.every((image) => image.complete && image.naturalWidth > 0))).toBe(true);
      }
      await page.screenshot({ path: path.join(output, `${route}-${profile.name}.png`), fullPage: true });
    }
    await context.close();
  }
});

test("normal Faction Training Grounds entry uses the same production match and semantic AI", async ({ page, baseURL }) => {
  test.setTimeout(60000);
  await prepareGuest(page, baseURL, "Faction Trainee", "");
  await page.getByRole("button", { name: /^Factions vs AI\b/ }).click();
  await expect(page.getByText("Table Command")).toBeVisible();
  await chooseLobbyFaction(page, "Rumin");
  await page.getByRole("button", { name: "Confirm Start" }).click();

  const match = page.getByTestId("production-babylon-match");
  await expect(match).toBeVisible();
  await expect(match).toHaveAttribute("data-ruleset", "factions");
  await expect(match).toHaveAttribute("data-opponent-kind", "trainingAi");
  await expect(page.locator(".production-player-plate-top")).toContainText("Training AI");
  await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();

  const initialRevision = Number(await match.getAttribute("data-revision"));
  const pass = page.getByRole("region", { name: "Current match action" })
    .getByRole("button", { name: "Pass Priority" });
  if (await pass.isEnabled()) await pass.click();
  await expect.poll(async () => Number(
    await page.getByTestId("production-babylon-match").getAttribute("data-revision")
  )).toBeGreaterThan(initialRevision);
});

test("board faction cards route available orders through hand and lane selection", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1836, height: 878 });
  await prepareGuest(page, baseURL, "Board Ability Reviewer", "");
  await page.getByRole("button", { name: /^Factions vs AI\b/ }).click();
  await chooseLobbyFaction(page, "Frumo");
  await page.getByRole("button", { name: "Confirm Start" }).click();
  const commander = page.locator('[data-faction-role="commander"]');
  await expect(commander).toHaveClass(/is-ready/);
  await expect(page.locator('[data-faction-role="city"]')).toContainText("Passive");
  await commander.click();
  const choices = page.getByRole("dialog", { name: "Lord Commander Polea abilities" });
  await expect(choices.getByRole("button", { name: /inspect a face-down card/ })).toBeDisabled();
  await choices.getByRole("button", { name: /place a hand card/ }).click();
  await expect(choices).toBeHidden();
  await expect(currentAction(page)).toContainText(/hand card/i);
  await clickHandCardByValue(page, "lowest");
  await activateLaneButton(page, "Lane 1");
  await currentAction(page).getByRole("button", { name: "Confirm Placement", exact: true }).click();
  await waitForPlaybackSettled(page);
  await expect(commander).not.toHaveClass(/is-ready/);
  await expect(page.locator('[data-faction-role="general"]')).toHaveClass(/is-ready/);
});

test("resolution changes preserve framing and saved light mode updates the existing match", async ({ page, baseURL }) => {
  // The desktop rail caps the canvas width. Keep its CSS aspect ultrawide
  // while performance scaling crosses the old 420-render-pixel breakpoint.
  await page.setViewportSize({ width: 2560, height: 740 });
  await prepareGuest(page, baseURL, "Theme Reviewer", "");
  await page.getByRole("button", { name: /^Factions vs AI\b/ }).click();
  await chooseLobbyFaction(page, "Frumo");
  await page.getByRole("button", { name: "Confirm Start" }).click();
  const match = page.getByTestId("production-babylon-match");
  const canvas = page.locator("canvas.babylon-match-canvas");
  await expect(match).toHaveAttribute("data-layout-profile", "ultrawide");
  await dismissTutorialGuide(page);
  await page.evaluate(() => { window.__themeOriginalCanvas = document.querySelector("canvas.babylon-match-canvas"); });
  const frame = await page.getByTestId("battlefield-safe-frame").boundingBox();
  await page.locator(".production-match-utilities > summary").click();
  await page.locator(".production-display-options > summary").click();
  await page.getByLabel("Graphics quality", { exact: true }).selectOption("performance");
  // This crosses the old 420-render-pixel breakpoint without resizing the display.
  await expect.poll(() => canvas.evaluate((element) => element.height)).toBeLessThanOrEqual(420);
  await expect(match).toHaveAttribute("data-layout-profile", "ultrawide");
  await expect(page.locator("[data-faction-role]")).toHaveCount(3);
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await expect(match).toHaveAttribute("data-match-theme", "light");
  expect(await page.evaluate(() => localStorage.getItem("gauntlet.matchTheme"))).toBe("light");
  await page.setViewportSize({ width: 2559, height: 740 });
  await page.setViewportSize({ width: 2560, height: 740 });
  await expect.poll(async () => (await page.getByTestId("battlefield-safe-frame").boundingBox()).y).toBe(frame.y);
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(match).toHaveAttribute("data-match-theme", "dark");
  expect(await page.evaluate(() => window.__themeOriginalCanvas === document.querySelector("canvas.babylon-match-canvas"))).toBe(true);
});

test("discard piles and player abilities use a non-overlapping responsive dock without restarting the table", async ({ page, browser, baseURL }, testInfo) => {
  test.setTimeout(120000);
  const opponent = await connectSeedClient();
  try {
    await prepareGuest(page, baseURL, "Dock Reviewer");
    const roomCode = await createFactionRoom(page);
    const assigned = waitForEvent(opponent, "assign");
    opponent.emit("joinRoom", { roomCode, guestName: "Dock Opponent" });
    await assigned;
    // Both Jali plates carry the additional resource row. Use the normal
    // opponent protocol without a second software-rendered canvas competing
    // with the player view whose geometry and canvas identity are under test.
    await chooseLobbyFaction(page, "Jali");
    const selected = waitForEvent(opponent, "lobbyState", lobby =>
      lobby.players[1]?.factionId === "jali" && lobby.players[2]?.factionId === "jali");
    opponent.emit("selectFaction", { factionId: "jali" });
    await selected;
    await page.getByRole("button", { name: "Confirm Start" }).click();
    const started = waitForEvent(opponent, "state", state => state.phase === "priority");
    opponent.emit("startGame");
    await started;
    await expect(page.locator(".production-player-resource")).toHaveCount(2);
    const match = page.getByTestId("production-babylon-match");
    const canvas = page.locator("canvas.babylon-match-canvas");
    await expect(canvas).toBeVisible();
    await page.evaluate(() => { window.__dockOriginalCanvas = document.querySelector("canvas.babylon-match-canvas"); });
    const profiles = [
      { name: "desktop", width: 1440, height: 900 },
      { name: "tablet", width: 1024, height: 768 },
      { name: "phone-portrait", width: 390, height: 844 },
      { name: "short-landscape", width: 844, height: 390 }
    ];
    for (const profile of profiles) {
      await page.setViewportSize({ width: profile.width, height: profile.height });
      await page.locator(".production-player-plate-bottom").getByRole("button", { name: "Faction abilities" }).click();
      const dock = page.getByRole("dialog", { name: "Faction abilities" });
      await expect(dock).toBeVisible();
      await expect(dock).not.toHaveAttribute("aria-modal", "true");
      await expect(page.locator(".production-faction-actions")).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => {
        const dock = document.querySelector(".production-reference-panel.is-docked").getBoundingClientRect();
        return [...document.querySelectorAll("[data-testid='battlefield-safe-frame'], .phone-hand-panel, .production-player-plate, .production-context-panel")]
          .filter((element) => element.getBoundingClientRect().height > 0)
          .every((element) => {
            const rect = element.getBoundingClientRect();
            return rect.right <= dock.left + 1 || rect.left >= dock.right - 1
              || rect.bottom <= dock.top + 1 || rect.top >= dock.bottom - 1;
          });
      })).toBe(true);
      await expect.poll(() => page.evaluate(() =>
        window.__dockOriginalCanvas === document.querySelector("canvas.babylon-match-canvas"))).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`abilities-${profile.name}.png`) });
      await expect.poll(async () => (await page.getByTestId("battlefield-safe-frame").boundingBox())?.height || 0).toBeGreaterThan(120);
      await expect.poll(async () => (await page.getByTestId("battlefield-safe-frame").boundingBox())?.width || 0).toBeGreaterThan(300);

      await dock.getByRole("button", { name: "Close", exact: true }).click();
      await page.locator(".production-player-plate-bottom").getByRole("button", { name: /^Show .*discard pile/ }).click();
      const discard = page.getByRole("dialog", { name: "Discard piles" });
      await expect(discard).toBeVisible();
      await expect(discard).toContainText("No discarded cards.");
      await discard.getByRole("button", { name: /^Dock Opponent ·/ }).click();
      await expect(discard.getByRole("button", { name: /^Dock Opponent ·/ })).toHaveAttribute("aria-pressed", "true");
      await page.screenshot({ path: testInfo.outputPath(`discard-${profile.name}.png`) });
      await page.keyboard.press("Escape");
      await expect(discard).toHaveCount(0);
      await expect(match).not.toHaveClass(/has-reference-dock/);
    }
    // The dev-only capture hook provides projected public pile anchors, not cards
    // or server state. Pointer input still goes through the real Babylon picker.
    await page.setViewportSize({ width: 1440, height: 900 });
    const captureAvailable = await canvas.evaluate((element) => !!element.__gauntletCaptureControl);
    if (captureAvailable) {
      await expect.poll(() => canvas.evaluate((element) =>
        element.__gauntletCaptureControl.snapshot().discardPickTargets?.length)).toBe(2);
      for (const pile of ["localdiscard", "opponentdiscard"]) {
        for (const surface of ["well", "counter"]) {
          await expect.poll(() => canvas.evaluate((element) => {
            const metrics = element.__gauntletCaptureControl.snapshot();
            const rect = element.getBoundingClientRect();
            const [width, height] = metrics.renderSize.split("x").map(Number);
            return Math.abs(width - rect.width / metrics.hardwareScalingLevel) < 3
              && Math.abs(height - rect.height / metrics.hardwareScalingLevel) < 3;
          })).toBe(true);
          await canvas.evaluate(async () => {
            await new Promise(requestAnimationFrame);
            await new Promise(requestAnimationFrame);
          });
          const target = await canvas.evaluate((element, { pile, surface }) => {
            const anchor = element.__gauntletCaptureControl.snapshot().discardPickTargets.find((target) => target.pile === pile)[surface];
            const rect = element.getBoundingClientRect();
            return { x: rect.left + anchor.x * rect.width, y: rect.top + anchor.y * rect.height };
          }, { pile, surface });
          await page.mouse.click(target.x, target.y);
          const discard = page.getByRole("dialog", { name: "Discard piles" });
          await expect(discard, `Pointer click on ${pile} ${surface} at ${JSON.stringify(target)}`).toBeVisible();
          await discard.getByRole("button", { name: "Close", exact: true }).click();
        }
      }
    }
  } finally { opponent.disconnect(); }
});

test("later Bizi missions keep the new interface through boss actions", async ({ page, request, baseURL }) => {
  test.setTimeout(300000);
  const account = await registerTestAccount(request, `Bizi${Date.now().toString(36)}`);
  const accountFile = path.resolve(__dirname, "../.playwright-data/accounts.json");
  const store = JSON.parse(fs.readFileSync(accountFile, "utf8"));
  const stored = store.accounts.find((entry) => entry.id === account.account.id);
  const content = await (await request.get(`${SERVER_URL}/api/game-content`)).json();
  const chapters = content.content.campaigns.bizi.chapters;
  stored.stats = stored.stats || {};
  stored.stats.progression = stored.stats.progression || {};
  stored.stats.progression.campaign = { bizi: chapters.map((chapter) => chapter.id) };
  fs.writeFileSync(accountFile, JSON.stringify(store, null, 2));
  await page.addInitScript((token) => localStorage.setItem("gauntlet_auth_token", token), account.token);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const chapter of chapters.slice(-4)) {
    await page.goto(baseURL);
    await openCampaign(page, "Bizi");
    await page.locator(".campaign-chapter").filter({
      has: page.getByRole("heading", { name: chapter.title, exact: true })
    }).getByRole("button", { name: /Battle/ }).click();
    await expect(page.getByTestId("production-babylon-match")).toBeVisible();
    await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
    for (let action = 0; action < 8; action += 1) {
      await expect(page.getByTestId("production-babylon-match")).not.toHaveClass(/is-resolving/);
      const button = currentAction(page).getByRole("button", { name: /^(Pass Priority|Take Damage|Confirm Damage|Skip Placement|Continue)$/ }).first();
      await expect(button).toBeEnabled();
      await button.click();
      await expect(page.getByTestId("production-babylon-match")).toBeVisible();
    }
    await expect(page.locator(".match-table-frame")).toHaveCount(0);
    await page.locator("canvas.babylon-match-canvas").dispatchEvent("webglcontextlost");
    await expect(page.getByTestId("production-babylon-match")).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry animated table" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Keyboard match controls" })).toBeVisible();
    await page.getByRole("button", { name: "Retry animated table" }).click();
    await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
    await page.evaluate(() => {
      localStorage.removeItem("gauntlet_room_code");
      localStorage.removeItem("gauntlet_reconnect_token");
    });
  }
  expect(errors).toEqual([]);
});

test("encounter dossiers preserve the selected music with independent line previews", async ({ page, baseURL }) => {
  await page.addInitScript((voicePaths) => {
    window.__voiceAssetPaths = voicePaths;
    const BrowserAudio = window.Audio;
    window.__previewMedia = [];
    window.Audio = function Audio(source) {
      const clip = new BrowserAudio(source);
      window.__previewMedia.push(clip);
      return clip;
    };
  }, VOICE_ASSET_PATHS);
  await page.goto(baseURL);
  await navigatePlayer(page, "campaign");
  await openRuminCampaign(page);
  await page.getByRole("button", { name: "View Briefing" }).first().click();
  const dialogue = page.getByRole("region", { name: "Voices before the battle" });
  await expect.poll(() => page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && /\/music\//.test(clip.src)).length)).toBe(1);
  await page.evaluate(() => {
    window.__campaignMusic = window.__previewMedia.find((clip) => !clip.paused && /\/music\//.test(clip.src));
  });
  expect(await page.evaluate(() => window.__campaignMusic.src)).toContain("/music/factions/rumin-");
  await dialogue.getByRole("button", { name: "Play exchange" }).click();
  await expect(dialogue.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && window.__voiceAssetPaths.some((path) => clip.src.endsWith(path))).length)).toBe(1);
  expect(await page.evaluate(() => !window.__campaignMusic.paused && window.__previewMedia.filter((clip) => clip === window.__campaignMusic).length === 1)).toBe(true);
  expect(await page.evaluate(() => window.__previewMedia.filter((clip) => /dossiers/.test(clip.src)).length)).toBe(0);
  await expect.poll(() => page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && /menu_room_ambience/.test(clip.src)).length)).toBe(0);
  await dialogue.getByRole("button", { name: "Pause", exact: true }).click();
  expect(await page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && window.__voiceAssetPaths.some((path) => clip.src.endsWith(path))).length)).toBe(0);
  expect(await page.evaluate(() => window.__campaignMusic.paused)).toBe(false);
  await dialogue.getByRole("button", { name: "Resume", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && window.__voiceAssetPaths.some((path) => clip.src.endsWith(path))).length)).toBe(1);
  expect(await page.evaluate(() => window.__campaignMusic.paused)).toBe(false);
  // Seek near the real clip's end to exercise the browser's actual ended event.
  await page.evaluate(() => {
    const voice = window.__previewMedia.find((clip) => !clip.paused && window.__voiceAssetPaths.some((path) => clip.src.endsWith(path)));
    voice.currentTime = voice.duration - 0.1;
  });
  await expect(dialogue.getByRole("button", { name: "Stop Rolmus voice" }).first()).toBeVisible();
  await dialogue.getByRole("button", { name: "Play Remex voice" }).first().click();
  await expect.poll(() => page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && clip.src.includes("/dossiers/")).length)).toBe(0);
  await expect(dialogue.getByRole("button", { name: "Play exchange" })).toBeEnabled();
  await dialogue.getByRole("button", { name: "Play exchange" }).click();
  await page.getByRole("button", { name: "Next Chapter →" }).click();
  await expect.poll(() => page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && (/dossiers/.test(clip.src) || window.__voiceAssetPaths.some((path) => clip.src.endsWith(path)))).length)).toBe(0);

  const review = path.join(__dirname, "../artifacts/dialogue-review");
  fs.mkdirSync(review, { recursive: true });
  await dialogue.screenshot({ path: path.join(review, "desktop.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(dialogue.getByRole("button", { name: "Play exchange" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await dialogue.screenshot({ path: path.join(review, "mobile.png") });

  // Every shipped arrangement must be decodable, including factions without voices yet.
  // Probe one arrangement at a time and release it before the next request;
  // retaining concurrent WAV streams can exhaust Chromium's network buffers.
  const durations = await page.evaluate(async () => {
    const values = [];
    for (const faction of ["rumin", "sheen", "frumo", "bizi"]) {
      const audio = new Audio();
      audio.preload = "metadata";
      try {
        values.push(await new Promise((resolve, reject) => {
          audio.onloadedmetadata = () => resolve(audio.duration);
          audio.onerror = () => reject(new Error(`Cannot decode ${faction} accompaniment: ${audio.error?.message || audio.error?.code || "unknown media error"}`));
          audio.src = `/assets/gauntlet/music/dossiers/${faction}-reverie.wav`;
          audio.load();
        }));
      } finally {
        audio.onloadedmetadata = null;
        audio.onerror = null;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
    }
    return values;
  });
  expect(durations).toEqual([48, 48, 48, 48]);
  await openCampaign(page, "Sheen");
  await expect.poll(() => page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && /\/music\/factions\/sheen-/.test(clip.src)).length)).toBe(1);
  expect(await page.evaluate(() => window.__campaignMusic.paused)).toBe(true);
  await navigatePlayer(page, "play");
  await expect.poll(() => page.evaluate(() => window.__previewMedia.filter((clip) => !clip.paused && /music\/menu/.test(clip.src)).length)).toBe(1);
});

test("normal campaign entry presents the campaign boss through the shared Babylon match", async ({ page, baseURL }) => {
  // Ten viewport changes and rendered screenshots exceed a minute on CI's
  // software GPU. Keep every assertion's timeout unchanged.
  test.setTimeout(120000);
  await page.addInitScript((voicePaths) => {
    window.__voiceAssetPaths = voicePaths;
    window.__campaignDialogueSources = [];
    const BrowserAudio = window.Audio;
    window.Audio = function Audio(source) {
      if (source && voicePaths.some((path) => source.endsWith(path))) window.__campaignDialogueSources.push(source);
      return new BrowserAudio(source);
    };
  }, VOICE_ASSET_PATHS);
  await page.goto(baseURL);
  await setGuestName(page, "Campaign Trainee");
  await navigatePlayer(page, "campaign");
  await openRuminCampaign(page);
  await expect(page.getByRole("heading", { name: "Rumin Campaign" })).toBeVisible();
  await page.getByRole("button", { name: "Begin Battle" }).first().click();

  const match = page.getByTestId("production-babylon-match");
  await expect(match).toBeVisible();
  await expect(match).toHaveAttribute("data-ruleset", "factions");
  await expect(match).toHaveAttribute("data-deck-format", "campaign");
  await expect(match).toHaveAttribute("data-opponent-kind", "campaignBoss");
  await expect(match).toHaveAttribute("data-presentation-status", "approved");
  await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();

  const encounter = page.locator(".production-campaign-encounter");
  if (!await encounter.evaluate((element) => element.open)) {
    await encounter.locator("summary").click();
  }
  const openingDialogue = encounter.getByRole("region", { name: "Opening dialogue" });
  const ledger = page.getByRole("complementary", { name: "Recent play order" });
  await expect(ledger).toBeVisible();
  await expect(ledger.getByRole("button", { name: "Play order", exact: true })).toHaveAttribute("aria-expanded", "false");
  await page.evaluate(() => document.fonts.ready);
  await openAccessibleControls(page);
  const handCard = page.locator("[data-match-zone=hand]").first();
  for (const { width, height } of [{ width: 1366, height: 768 }, { width: 768, height: 768 }, { width: 1024, height: 600 }]) {
    await page.setViewportSize({ width, height });
    await page.locator(".production-turn-marker").evaluate(async (element) => {
      // Resizing can legitimately cancel the retained entrance animation.
      // Wait for every animation to settle without turning that cancellation
      // into a test failure.
      await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const dialogueBox = await encounter.boundingBox();
    const logBox = await ledger.boundingBox();
    expect(logBox.x).toBeGreaterThanOrEqual(dialogueBox.x + dialogueBox.width);
    const canvas = page.locator("canvas.babylon-match-canvas");
    const tableBox = await canvas.boundingBox();
    await handCard.focus();
    const preview = page.locator(".production-card-preview");
    await expect(preview).toBeVisible();
    // The entrance lasts 280ms; wait for painted geometry instead of a timer
    // that can sample different animation frames on CI's software renderer.
    await preview.evaluate(async (element) => {
      await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
    });
    const previewBox = await preview.boundingBox();
    const artwork = preview.locator(".production-card-preview-art");
    const image = artwork.locator("img, canvas").first();
    await expect(image).toBeVisible();
    const artBox = await artwork.boundingBox();
    const imageBox = await image.boundingBox();
    expect(imageBox.height).toBeLessThanOrEqual(artBox.height);
    expect(imageBox.width).toBeLessThanOrEqual(artBox.width);
    const compactLogBox = await ledger.boundingBox();
    const controlsBox = await page.locator(".production-context-panel").boundingBox();
    expect(compactLogBox.y + compactLogBox.height).toBeLessThanOrEqual(previewBox.y);
    expect(previewBox.x).toBeGreaterThanOrEqual(dialogueBox.x + dialogueBox.width);
    expect(previewBox.y + previewBox.height).toBeLessThanOrEqual(controlsBox.y);
    await expect(ledger.locator("ol")).toBeHidden();
    await expect(ledger.getByRole("button", { name: /Full log/ })).toBeVisible();
    expect(await canvas.boundingBox()).toEqual(tableBox);
    await page.screenshot({ path: test.info().outputPath(`campaign-preview-${width}x${height}.png`) });
    await handCard.blur();
    await expect(preview).toBeHidden();
    await expect(ledger.locator("ol")).toBeHidden();
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.screenshot({ path: test.info().outputPath("campaign-dialogue-and-log.png") });
  await ledger.getByRole("button", { name: /Full log/ }).click();
  const fullLog = page.getByRole("dialog", { name: "Match log", exact: true });
  await expect(fullLog).toBeVisible();
  await fullLog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(openingDialogue.getByRole("button", { name: "Play exchange" })).toBeEnabled();
  await openingDialogue.getByRole("button", { name: /Play .* voice/i }).first().click();
  await expect(openingDialogue).toContainText(/Playing .*\./i);
  await expect.poll(() => page.evaluate(() => window.__campaignDialogueSources?.[0] || ""))
    .toMatch(/\/assets\/gauntlet\/releases\/[a-f0-9]{64}\.mp3$/);

  await expect.poll(async () => Number(
    await page.getByTestId("production-babylon-match").getAttribute("data-revision")
  )).toBeGreaterThan(0);
  const currentAction = page.getByRole("region", { name: "Current match action" });
  const passPriority = currentAction.getByRole("button", { name: "Pass Priority" });
  if (await passPriority.count() && await passPriority.isEnabled()) await passPriority.click();
  await expect(currentAction)
    .toContainText(/launched scripted attack/i);
  await expect(currentAction.getByRole("button", { name: "Take Damage" })).toBeVisible();
  await waitForPlaybackSettled(page);
  for (const viewport of [
    { width: 1900, height: 970 },
    { width: 1366, height: 768 },
    { width: 1100, height: 768 },
    { width: 820, height: 1180 }
  ]) {
    await page.setViewportSize(viewport);
    const banner = page.locator(".production-turn-marker");
    await expect(banner).toContainText("Combat Response");
    // Include the retained entrance animation, which previously shifted the
    // desktop banner halfway over the opponent even after its CSS transform reset.
    await banner.evaluate(async (element) => {
      await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const opponentBox = await page.locator(".production-player-plate-top").boundingBox();
    const bannerBox = await banner.boundingBox();
    const menuBox = await page.locator(".production-match-utilities > summary").boundingBox();
    expect(bannerBox.x).toBeGreaterThan(opponentBox.x + opponentBox.width);
    expect(bannerBox.x + bannerBox.width).toBeLessThan(menuBox.x);
    // Desktop history lives in the side rail below the header and hand
    // inspector. Windowed history follows the phase/menu row.
    await expect.poll(() => ledger.evaluate((element) => {
      if (element.closest(".has-desktop-panels")) {
        const headerBottom = Math.max(...Array.from(document.querySelectorAll(
          ".production-player-plate, .production-turn-marker, .production-inspect-hand-button"
        )).map(control => control.getBoundingClientRect().bottom));
        return Math.max(0, headerBottom - element.getBoundingClientRect().top);
      }
      const marker = document.querySelector(".production-turn-marker").getBoundingClientRect();
      const menu = document.querySelector(".production-match-utilities > summary").getBoundingClientRect();
      const gap = element.getBoundingClientRect().top - Math.max(marker.bottom, menu.bottom);
      return Math.abs(gap - 4);
    }), { message: `Play order settles below the controls at ${viewport.width}px` }).toBeLessThanOrEqual(1);
    const toggle = ledger.getByRole("button", { name: "Play order", exact: true });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(ledger.locator("ol")).toBeHidden();
    await toggle.press("Space");
    await expect(ledger.locator("ol")).toBeVisible();
    await page.screenshot({ path: test.info().outputPath(`campaign-priority-${viewport.width}.png`) });
    await toggle.click();
  }
  for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 450 }]) {
    await page.setViewportSize(viewport);
    const toggle = ledger.getByRole("button", { name: "Play order", exact: true });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(encounter.locator("summary")).toBeVisible();
    await expect(encounter).toHaveJSProperty("open", false);
    await toggle.click();
    await expect(ledger.locator("ol")).toBeVisible();
    await toggle.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test("signed-in campaign victory refreshes account state, continues, persists, and does not duplicate rewards", async ({ page, request, baseURL }) => {
  test.setTimeout(150000);
  const unique = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const accountName = `Cmp${unique}`;
  const password = "Babylon-Test-Password-42";
  const account = await registerTestAccount(request, accountName);

  await page.addInitScript((authToken) => {
    window.localStorage.setItem("gauntlet_auth_token", authToken);
  }, account.token);
  await page.goto(baseURL);
  await navigatePlayer(page, "campaign");
  await openRuminCampaign(page);
  await expect(page.getByRole("heading", { name: "Rumin Campaign" })).toBeVisible();
  await page.getByRole("button", { name: "Begin Battle" }).first().click();

  const match = page.getByTestId("production-babylon-match");
  await expect(match).toBeVisible();
  const completionResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && /\/api\/matches\/[0-9a-f-]+\/completion$/i.test(response.url())
    && response.ok()
  ));
  const accountRefreshPromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/auth/me")
    && response.ok()
  ));
  await finishPreparedCampaign(page);
  const completion = (await (await completionResponsePromise).json()).completion;
  const refreshedAccount = (await (await accountRefreshPromise).json()).account;
  await expect(page.getByText("First clear", { exact: true })).toBeVisible();
  await expect(page.getByRole("dialog").getByText(`${completion.rewards.campaignPack.name} × ${completion.rewards.campaignPack.count}`, { exact: true })).toBeVisible();
  await expect(page.getByText("Next mission", { exact: true })).toBeVisible();

  const matchId = await match.getAttribute("data-match-id");
  expect(matchId).toMatch(/^[0-9a-f-]{36}$/i);
  const authHeaders = { Authorization: `Bearer ${account.token}` };
  expect(completion.matchId).toBe(matchId);
  expect(completion.result.outcome).toBe("win");
  expect(completion.campaign.firstClear).toBe(true);
  // Every completed game grants one credit; the first campaign clear adds one.
  expect(completion.rewards.boosterCreditDelta).toBe(2);
  expect(completion.rewards.campaignPack).toMatchObject({ count: 1 });
  expect(completion.campaign.nextMission?.chapterId).toBeTruthy();
  expect(refreshedAccount.progression.campaign.rumin).toContain(completion.campaign.chapterId);
  expect(refreshedAccount.stats.collection.packCredits).toBe(2);

  const matchesResponse = await request.get(`${SERVER_URL}/api/account/matches`, { headers: authHeaders });
  const matches = (await matchesResponse.json()).matches;
  expect(matches.filter((entry) => entry.matchId === matchId)).toHaveLength(1);

  const nextMissionButton = page.getByRole("button", { name: `Next Mission: ${completion.campaign.nextMission.title}` });
  await expect(nextMissionButton).toBeEnabled();
  await nextMissionButton.click();
  await expect(page.getByTestId("production-babylon-match")).not.toHaveAttribute("data-match-id", matchId);
  await expect(page.getByRole("heading", { name: completion.campaign.nextMission.title })).toBeVisible();

  await page.getByText("Match", { exact: true }).click();
  await page.getByRole("button", { name: "Main menu" }).click();
  await navigatePlayer(page, "campaign");
  await expect(page.getByRole("button", { name: "Rumin", exact: true })).toHaveAttribute("aria-description", "Chapters · 1 of 12 cleared");
  await openRuminCampaign(page);
  const completedChapter = page.locator(".campaign-chapter").filter({
    has: page.getByRole("heading", { name: completion.campaign.title, exact: true })
  });
  const nextChapter = page.locator(".campaign-chapter").filter({
    has: page.getByRole("heading", { name: completion.campaign.nextMission.title, exact: true })
  });
  await expect(completedChapter).toHaveClass(/is-complete/);
  await expect(nextChapter).toHaveClass(/is-unlocked/);
  await expect(nextChapter).toHaveClass(/is-current/);
  await page.getByRole("button", { name: "Back to Campaign Selection", exact: true }).click();
  for (const factionName of ["Bizi", "Sheen", "Frumo"]) {
    await expect(page.getByRole("button", { name: factionName, exact: true })).toHaveAttribute("aria-description", "Chapters · 0 of 12 cleared");
  }

  await page.reload();
  await navigatePlayer(page, "campaign");
  await expect(page.getByRole("button", { name: "Rumin", exact: true })).toHaveAttribute("aria-description", "Chapters · 1 of 12 cleared");
  await navigatePlayer(page, "profile");
  await page.getByRole("button", { name: "Sign Out" }).click();
  await page.getByPlaceholder("Account name").fill(accountName);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByText(`Signed in as ${accountName}`)).toBeVisible();

  const restored = await request.get(`${SERVER_URL}/api/auth/me`, { headers: authHeaders });
  const restoredAccount = (await restored.json()).account;
  expect(restoredAccount.stats.gamesWon).toBe(1);
  expect(restoredAccount.stats.collection.packCredits).toBe(2);
  expect(restoredAccount.progression.campaign.rumin).toContain(completion.campaign.chapterId);

  await navigatePlayer(page, "campaign");
  await openRuminCampaign(page);
  const replayChapter = page.locator(".campaign-chapter").filter({ hasText: completion.campaign.title });
  await replayChapter.getByRole("button", { name: "Begin Battle" }).click();
  await expect(page.getByTestId("production-babylon-match")).toBeVisible();
  const repeatCompletionPromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && /\/api\/matches\/[0-9a-f-]+\/completion$/i.test(response.url())
    && response.ok()
  ));
  const repeatAccountRefreshPromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/auth/me")
    && response.ok()
  ));
  await finishPreparedCampaign(page);
  const repeatCompletion = (await (await repeatCompletionPromise).json()).completion;
  const repeatAccount = (await (await repeatAccountRefreshPromise).json()).account;
  await expect(page.getByText("Repeat clear", { exact: true })).toBeVisible();
  expect(repeatCompletion.campaign.repeatClear).toBe(true);
  // Replaying still earns the game credit, without repeating the clear bonus.
  expect(repeatCompletion.rewards.boosterCreditDelta).toBe(1);
  expect(repeatAccount.stats.collection.packCredits).toBe(3);
});

test("Mekan and a chosen General enter a ranked match from the queue picker", async ({ browser, request, baseURL }) => {
  test.setTimeout(120000);
  const unique = Date.now().toString(36);
  const firstAccount = await registerTestAccount(request, `MekanA${unique}`);
  const secondAccount = await registerTestAccount(request, `MekanB${unique}`);
  const seasonRequestsOnVisibilityChange = page => page.evaluate(() => {
    const requests = [];
    const fetchResource = window.fetch;
    window.fetch = (...args) => {
      const input = args[0];
      const pathname = new URL(input instanceof Request ? input.url : String(input), location.href).pathname;
      if (["/api/leaderboard", "/api/seasons/active/matches"].includes(pathname)) requests.push(pathname);
      return fetchResource.apply(window, args);
    };
    try {
      document.dispatchEvent(new Event("visibilitychange"));
      return requests;
    } finally {
      window.fetch = fetchResource;
    }
  });
  const firstContext = await browser.newContext();
  const secondContext = await browser.newContext();
  try {
    const firstPage = await firstContext.newPage();
    const secondPage = await secondContext.newPage();
    await prepareAccount(firstPage, firstAccount.token, baseURL);
    await prepareAccount(secondPage, secondAccount.token, baseURL);
    await firstPage.getByRole("combobox", { name: "Faction", exact: true }).selectOption("mekan");
    await firstPage.getByRole("combobox", { name: "General", exact: true }).selectOption("hui");
    await firstPage.bringToFront();
    expect(await seasonRequestsOnVisibilityChange(firstPage)).toEqual(["/api/leaderboard", "/api/seasons/active/matches"]);
    await firstPage.getByRole("button", { name: "Find Ranked Match", exact: true }).click();
    await expect(firstPage.getByRole("combobox", { name: "Faction", exact: true })).toBeDisabled();
    await secondPage.getByRole("button", { name: "Find Ranked Match", exact: true }).click();
    await expect(firstPage.getByText("Table Command")).toBeVisible();
    await expect(firstPage.getByLabel("Deck General")).toHaveValue("hui");
    await expect(firstPage.getByRole("button", { name: "Basic Mode" })).toBeDisabled();
    await firstPage.getByRole("button", { name: "Confirm Start" }).click();
    await secondPage.getByRole("button", { name: "Confirm Start" }).click();
    for (const page of [firstPage, secondPage]) {
      await expect(page.getByTestId("production-babylon-match")).toBeVisible();
      await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
      await page.bringToFront();
      expect(await seasonRequestsOnVisibilityChange(page)).toEqual([]);
    }
  } finally {
    await firstContext.close();
    await secondContext.close();
  }
});

test("normal ranked best-of-three entry advances to game two inside the same Babylon experience", async ({
  browser,
  request,
  baseURL
}) => {
  test.setTimeout(120000);
  const unique = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const firstAccount = await registerTestAccount(request, `SeriesA${unique}`);
  const secondAccount = await registerTestAccount(request, `SeriesB${unique}`);
  const firstContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const secondContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const firstPage = await firstContext.newPage();
  const secondPage = await secondContext.newPage();

  await prepareAccount(firstPage, firstAccount.token, baseURL);
  await prepareAccount(secondPage, secondAccount.token, baseURL);
  await firstPage.getByLabel("Match length").selectOption("3");
  await secondPage.getByLabel("Match length").selectOption("3");
  await expect(firstPage.getByRole("button", { name: "Find Ranked Match" })).toBeEnabled();
  await expect(secondPage.getByRole("button", { name: "Find Ranked Match" })).toBeEnabled();
  await firstPage.getByRole("button", { name: "Find Ranked Match" }).click();
  await secondPage.getByRole("button", { name: "Find Ranked Match" }).click();
  await expect(firstPage.getByText("Table Command")).toBeVisible();
  await expect(secondPage.getByText("Table Command")).toBeVisible();

  for (const page of [firstPage, secondPage]) {
    await page.getByRole("tab", { name: /Rumin/ }).click();
    const chooseRumin = page.getByRole("button", { name: "Choose Rumin" });
    if (await chooseRumin.isVisible()) await chooseRumin.click();
  }
  await firstPage.getByRole("button", { name: "Confirm Start" }).click();
  await secondPage.getByRole("button", { name: "Confirm Start" }).click();

  for (const page of [firstPage, secondPage]) {
    const match = page.getByTestId("production-babylon-match");
    await expect(match).toBeVisible();
    await expect(page.getByText("Game 1 · 0–0")).toBeVisible();
  }

  const firstMatchId = await firstPage.getByTestId("production-babylon-match").getAttribute("data-match-id");
  await firstPage.getByText("Match", { exact: true }).click();
  await firstPage.getByRole("button", { name: "Concede" }).click();
  await firstPage.getByRole("group", { name: "Confirm concession" })
    .getByRole("button", { name: "Confirm" }).click();

  for (const page of [firstPage, secondPage]) {
    await expect.poll(async () => (
      page.getByTestId("production-babylon-match").getAttribute("data-match-id")
    )).not.toBe(firstMatchId);
    await expect(page.getByText(/Game 2 · (0–1|1–0)/)).toBeVisible();
    await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
  }

  await firstContext.close();
  await secondContext.close();
});

test("normal draft-league entry uses finalized draft decks and preserves them across game two", async ({
  browser,
  request,
  baseURL
}) => {
  test.setTimeout(120000);
  const unique = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const firstAccount = await registerTestAccount(request, `DraftA${unique}`);
  const secondAccount = await registerTestAccount(request, `DraftB${unique}`);
  seedDraftDecks([firstAccount, secondAccount]);

  const firstContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const secondContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const firstPage = await firstContext.newPage();
  const secondPage = await secondContext.newPage();
  await prepareAccount(firstPage, firstAccount.token, baseURL, "draft");
  await prepareAccount(secondPage, secondAccount.token, baseURL, "draft");
  await firstPage.getByLabel("Deck source").selectOption("player");
  await secondPage.getByLabel("Deck source").selectOption("player");
  await firstPage.getByLabel("Match length").selectOption("3");
  await secondPage.getByLabel("Match length").selectOption("3");
  await expect(firstPage.getByRole("button", { name: "Find Limited Match" })).toBeEnabled();
  await expect(secondPage.getByRole("button", { name: "Find Limited Match" })).toBeEnabled();

  await firstPage.getByRole("button", { name: "Find Limited Match" }).click();
  await secondPage.getByRole("button", { name: "Find Limited Match" }).click();
  for (const page of [firstPage, secondPage]) {
    const match = page.getByTestId("production-babylon-match");
    await expect(match).toBeVisible();
    await expect(match).toHaveAttribute("data-deck-format", "draft");
    await expect(page.getByText("Draft-deck match")).toBeVisible();
    await expect(page.getByText("Game 1 · 0–0")).toBeVisible();
  }

  const firstMatchId = await firstPage.getByTestId("production-babylon-match").getAttribute("data-match-id");
  await firstPage.getByText("Match", { exact: true }).click();
  await firstPage.getByRole("button", { name: "Concede" }).click();
  await firstPage.getByRole("group", { name: "Confirm concession" })
    .getByRole("button", { name: "Confirm" }).click();

  for (const page of [firstPage, secondPage]) {
    await expect.poll(async () => (
      page.getByTestId("production-babylon-match").getAttribute("data-match-id")
    )).not.toBe(firstMatchId);
    await expect(page.getByText(/Game 2 · (0–1|1–0)/)).toBeVisible();
    await expect(page.getByTestId("production-babylon-match")).toHaveAttribute("data-deck-format", "draft");
  }

  await firstContext.close();
  await secondContext.close();
});
