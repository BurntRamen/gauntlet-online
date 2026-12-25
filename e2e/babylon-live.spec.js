const { test, expect: baseExpect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { io } = require("socket.io-client");

const SERVER_URL = process.env.GAUNTLET_E2E_SERVER_URL || "http://127.0.0.1:4100";
// Match the live-entry suite's allowance for the GPU-less CI renderer.
// Spectator startup loads a second WebGL scene before its HUD can appear.
const softwareGraphics = process.env.GAUNTLET_E2E_SOFTWARE_GL === "true"
  || (process.env.CI === "true" && process.platform === "linux");
const expect = baseExpect.configure({ timeout: softwareGraphics ? 30000 : 10000 });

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

async function seedDuel({ mode = "basic", factionId = "frumo" } = {}) {
  const host = await connectSeedClient();
  const hostAssignmentPromise = waitForEvent(host, "assign");
  const hostLobbyPromise = waitForEvent(host, "lobbyState");
  host.emit("createRoom", { guestName: "Browser One" });
  const hostAssignment = await hostAssignmentPromise;
  await hostLobbyPromise;

  if (mode === "basic") {
    const basicLobbyPromise = waitForEvent(host, "lobbyState", (state) => state.gameMode === "basic");
    host.emit("setGameMode", { mode: "basic" });
    await basicLobbyPromise;
  }

  const guest = await connectSeedClient();
  const guestAssignmentPromise = waitForEvent(guest, "assign");
  const joinedLobbyPromise = waitForEvent(
    host,
    "lobbyState",
    (state) => state.players[2]?.accountName === "Browser Two"
  );
  guest.emit("joinRoom", {
    roomCode: hostAssignment.roomCode,
    guestName: "Browser Two"
  });
  const guestAssignment = await guestAssignmentPromise;
  await joinedLobbyPromise;

  if (mode === "factions") {
    const factionLobbyPromise = waitForEvent(
      host,
      "lobbyState",
      (state) => (
        state.players[1]?.factionId === factionId
        && state.players[2]?.factionId === factionId
      )
    );
    host.emit("selectFaction", { factionId });
    guest.emit("selectFaction", { factionId });
    await factionLobbyPromise;
  }

  const hostReadyPromise = waitForEvent(host, "lobbyState", (state) => state.players[1].readyToStart);
  host.emit("startGame");
  await hostReadyPromise;
  const hostStatePromise = waitForEvent(host, "state", (state) => state.phase === "priority");
  const guestStatePromise = waitForEvent(guest, "state", (state) => state.phase === "priority");
  guest.emit("startGame");
  const hostState = await hostStatePromise;
  const guestState = await guestStatePromise;
  host.disconnect();
  guest.disconnect();

  return {
    roomCode: hostAssignment.roomCode,
    players: {
      1: {
        assignment: hostAssignment,
        state: hostState
      },
      2: {
        assignment: guestAssignment,
        state: guestState
      }
    }
  };
}

async function openPlayer(context, baseURL, duel, playerNumber, location = "", expectProduction = true) {
  const player = duel.players[playerNumber];
  await context.addInitScript(({ roomCode, reconnectToken }) => {
    localStorage.setItem("gauntlet_room_code", roomCode);
    localStorage.setItem("gauntlet_reconnect_token", reconnectToken);
    localStorage.setItem("gauntlet_role", "player");
    localStorage.setItem("gauntlet_guest_name", `Browser ${reconnectToken.slice(0, 4)}`);
  }, {
    roomCode: duel.roomCode,
    reconnectToken: player.assignment.reconnectToken
  });
  const page = await context.newPage();
  await page.goto(`${baseURL}${location}`);
  // CI traces show the second SwiftShader scene initializing just after 30s
  // while the first keeps rendering. Limit the extra allowance to startup.
  if (expectProduction) await expect(page.getByTestId("production-babylon-match"))
    .toBeVisible({ timeout: softwareGraphics ? 60000 : 10000 });
  return page;
}

test("two real browser clients share the live Babylon engine and reconnect safely", async ({ browser, baseURL }) => {
  // Two software-rendered WebGL contexts and trace/video teardown can exceed
  // the default minute on CI even after reconnect assertions have passed.
  test.setTimeout(120000);
  const duel = await seedDuel({ mode: "basic" });
  const contexts = {
    1: await browser.newContext({ viewport: { width: 1366, height: 768 } }),
    2: await browser.newContext({ viewport: { width: 1366, height: 768 } })
  };
  // Start both reconnect handshakes before waiting for either renderer.
  const [first, second] = await Promise.all([
    openPlayer(contexts[1], baseURL, duel, 1),
    openPlayer(contexts[2], baseURL, duel, 2)
  ]);
  const pages = { 1: first, 2: second };

  for (const playerNumber of [1, 2]) {
    await expect(pages[playerNumber].locator("canvas.babylon-match-canvas")).toBeVisible();
    const dimensions = await pages[playerNumber].locator("canvas.babylon-match-canvas").evaluate((canvas) => ({
      width: canvas.clientWidth,
      height: canvas.clientHeight
    }));
    expect(dimensions.width).toBeGreaterThan(600);
    expect(dimensions.height).toBeGreaterThan(400);
    await expect(pages[playerNumber].locator(".production-player-plate")).toHaveCount(2);
  }

  const priority = duel.players[1].state.priority;
  const waiting = priority === 1 ? 2 : 1;
  await expect(pages[priority].locator(".production-player-plate-bottom.has-priority")).toBeVisible();
  await pages[priority]
    .getByRole("region", { name: "Current match action" })
    .getByRole("button", { name: "Pass Priority" })
    .click();
  await expect(pages[waiting].locator(".production-player-plate-bottom.has-priority")).toBeVisible();

  // Priority can arrive before its presentation finishes. Readable hand cards
  // remain enabled for inspection during that interval, but cannot be selected.
  await expect(pages[waiting].locator(".babylon-accessible-controls")).toHaveAttribute("aria-busy", "false");
  await pages[waiting].evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "h" })));
  const stagedCard = pages[waiting].locator('[data-match-zone="hand"]:not(:disabled):not([data-inspect-only="true"])').first();
  await stagedCard.focus();
  await stagedCard.press("Enter");
  await expect(pages[waiting].locator('[data-match-zone="hand"][aria-pressed="true"]')).toHaveCount(1);

  await contexts[waiting].setOffline(true);
  await expect(pages[waiting].locator(".production-connection-banner")).toBeVisible();
  const contextualPass = pages[waiting]
    .getByLabel("Current match action")
    .getByRole("button", { name: /Pass Priority|Take Damage/ });
  await expect(contextualPass).toBeDisabled();
  await expect(pages[waiting].locator('[data-match-zone="hand"][aria-pressed="true"]')).toHaveCount(0);
  await contexts[waiting].setOffline(false);
  await expect(pages[waiting].locator(".production-connection-banner")).toHaveCount(0);
  await expect(pages[waiting].getByTestId("production-babylon-match")).toBeVisible();
  await expect(pages[waiting].locator("canvas.babylon-match-canvas")).toBeVisible();
  await expect(contextualPass).toBeEnabled();
  await contextualPass.click();
  await expect(pages[priority].locator(".production-player-plate-bottom.has-priority")).toBeVisible();

  await contexts[1].close();
  await contexts[2].close();
});

test("faction abilities, spectator privacy, responsive layout, and accessibility use the same renderer", async ({ browser, baseURL }) => {
  // Two software-rendered WebGL contexts plus axe and trace/video teardown can
  // exceed the default minute on CI even after every assertion has passed.
  test.setTimeout(120000);
  const duel = await seedDuel({ mode: "factions", factionId: "frumo" });
  const priority = duel.players[1].state.priority;
  const playerContext = await browser.newContext({ viewport: { width: 1536, height: 864 } });
  const playerPage = await openPlayer(playerContext, baseURL, duel, priority);

  await playerPage.locator(".production-player-plate-bottom").getByRole("button", { name: "Faction abilities" }).click();
  await expect(playerPage.locator(".production-faction-reference-actions")
    .getByRole("button", { name: /Polea.*place a hand card/i })).toBeVisible();
  await expect(playerPage.locator("canvas.babylon-match-canvas")).toBeVisible();

  const accessibility = await new AxeBuilder({ page: playerPage })
    .exclude("canvas")
    .analyze();
  expect(accessibility.violations).toEqual([]);

  await playerPage.setViewportSize({ width: 844, height: 390 });
  await expect(playerPage.locator("canvas.babylon-match-canvas")).toBeVisible();
  await expect(playerPage.locator(".production-context-panel")).toBeVisible();
  // These independent perspective checks do not need simultaneous WebGL scenes.
  // Release the player scene before loading the spectator on software-rendered CI;
  // the preceding test separately exercises concurrent live clients and reconnects.
  await playerContext.close();

  const spectatorContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await spectatorContext.addInitScript(({ roomCode }) => {
    localStorage.setItem("gauntlet_room_code", roomCode);
    localStorage.setItem("gauntlet_role", "spectator");
  }, { roomCode: duel.roomCode });
  const spectatorPage = await spectatorContext.newPage();
  await spectatorPage.goto(baseURL);
  // Allow the second software-rendered scene to initialize before inspecting its HUD.
  await expect(spectatorPage.getByTestId("production-babylon-match")).toBeVisible({ timeout: softwareGraphics ? 60000 : 10000 });
  await expect(spectatorPage.getByText("Spectator view")).toBeVisible();
  await expect(spectatorPage.getByRole("button", { name: "Pass Priority" })).toHaveCount(0);
  await expect(spectatorPage.locator("[data-match-zone='hand']")).toHaveCount(0);

  await spectatorContext.close();
});

test("WebGL context loss preserves the live HUD and commands, then retries the same match", async ({ browser, baseURL }) => {
  const duel = await seedDuel({ mode: "basic" });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const activePlayer = duel.players[1].state.priority;
  const page = await openPlayer(context, baseURL, duel, activePlayer);
  const matchId = duel.players[1].state.matchId;
  const match = page.getByTestId("production-babylon-match");
  const revision = Number(await match.getAttribute("data-revision"));

  await page.locator("canvas.babylon-match-canvas").evaluate((canvas) => {
    canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
  });
  await expect(match).toBeVisible();
  await expect(match).toHaveAttribute("data-match-id", matchId);
  await expect(page.locator("canvas.babylon-match-canvas")).toHaveCount(0);
  await expect(page.locator(".production-table-recovery")).toBeVisible();
  await page.getByRole("region", { name: "Current match action" })
    .getByRole("button", { name: "Pass Priority" }).click();
  await expect(match).toHaveAttribute("data-revision", String(revision + 1));
  await page.getByRole("button", { name: "Retry animated table" }).click();
  await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
  await expect(page.locator(".production-table-recovery")).toHaveCount(0);
  await expect(match).toHaveAttribute("data-match-id", matchId);
  await expect(match).toHaveAttribute("data-revision", String(revision + 1));

  await page.reload();
  await expect(match).toBeVisible();
  await expect(match).toHaveAttribute("data-match-id", matchId);
  await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
  await context.close();
});

test("the explicit React emergency flag bypasses Babylon without changing the live session", async ({ browser, baseURL }) => {
  const duel = await seedDuel({ mode: "basic" });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const activePlayer = duel.players[1].state.priority;
  const page = await openPlayer(context, baseURL, duel, activePlayer, "/?renderer=react", false);

  // v12 keeps the authoritative adapter and HUD, replacing only the animated
  // table with React controls so support actions remain available without WebGL.
  const match = page.getByTestId("production-babylon-match");
  await expect(match).toBeVisible();
  await expect(match).toHaveAttribute("data-match-id", duel.players[activePlayer].state.matchId);
  await expect(page.locator("canvas.babylon-match-canvas")).toHaveCount(0);
  await expect(page.getByText("Accessible match table", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Keyboard match controls" })).toBeVisible();
  await expect(match).toContainText(`Browser ${activePlayer === 1 ? "One" : "Two"}`);
  const revision = Number(await match.getAttribute("data-revision"));
  await page.getByRole("region", { name: "Current match action" })
    .getByRole("button", { name: "Pass Priority" }).click();
  await expect(match).toHaveAttribute("data-revision", String(revision + 1));
  await expect(page.locator("canvas.babylon-match-canvas")).toHaveCount(0);

  await context.close();
});

test("reduced motion and portrait accessibility preserve one native live scene", async ({ browser, baseURL }) => {
  const duel = await seedDuel({ mode: "basic" });
  const activePlayer = duel.players[1].state.priority;
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1366, height: 768 }
  });
  const page = await openPlayer(context, baseURL, duel, activePlayer);
  const match = page.getByTestId("production-babylon-match");

  await expect(match).toHaveClass(/reduced-motion/);
  await expect(match).toHaveAttribute("data-scene-contract", "gauntlet.board-stage.native.v1");
  await expect(match).toHaveAttribute("data-board-module-count", "10");
  await expect(match).toHaveAttribute("data-duplicate-visible-identity-count", "0");
  await expect(match).toHaveAttribute("data-missing-face-art-count", "0");
  await expect(match).toHaveAttribute("data-basic-face-art-actor-count", /^[1-9]\d*$/);
  await expect(match).toHaveAttribute("data-structural-composite-raster-count", "0");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
  await expect(page.locator(".production-context-panel")).toBeVisible();
  await expect(page.getByRole("region", { name: "Keyboard match controls" })).toBeAttached();
  await expect(match).toHaveAttribute("data-layout-profile", "portrait");
  await context.close();
});

test("responsive, keyboard, focus, CSS-scale smoke checks, target-size, and high-contrast contracts remain usable", async ({ browser, baseURL }) => {
  test.setTimeout(120000);
  const duel = await seedDuel({ mode: "basic" });
  const activePlayer = duel.players[1].state.priority;
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await openPlayer(context, baseURL, duel, activePlayer);

  const viewports = [
    { width: 2560, height: 1080 },
    { width: 1180, height: 820 },
    { width: 820, height: 1180 },
    { width: 844, height: 390 },
    { width: 390, height: 844 }
  ];
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await expect(page.locator("canvas.babylon-match-canvas")).toBeVisible();
    await expect(page.locator(".production-context-panel")).toBeVisible();
    await expect(page.locator(".production-player-plate")).toHaveCount(2);
    await expect(page.getByRole("region", { name: "Keyboard match controls" })).toBeAttached();
  }

  await page.setViewportSize({ width: 1366, height: 768 });
  // ResizeObserver replaces the phone hand with desktop keyboard controls.
  // Wait for that consumer to settle before focusing it; otherwise a focused
  // phone card can disappear between the keyboard and pointer assertions.
  await expect(page.getByTestId("production-babylon-match")).toHaveAttribute("data-hand-presentation", "canvas");
  await expect(page.locator(".phone-hand-card")).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "h" })));
  const handButtons = page.getByRole("region", { name: "Keyboard match controls" }).locator('[data-match-zone="hand"]:not(:disabled)');
  await expect(handButtons.first()).toBeVisible();
  await handButtons.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(handButtons.nth(1)).toBeFocused();
  await page.keyboard.press("End");
  await expect(handButtons.last()).toBeFocused();
  await page.keyboard.press("Home");
  await expect(handButtons.first()).toBeFocused();

  await handButtons.first().click({ button: "right" });
  await expect(page.getByRole("dialog", { name: /Inspect/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: /Inspect/ })).toHaveCount(0);
  await expect(handButtons.first()).toBeFocused();

  await page.evaluate(() => document.activeElement?.blur());
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "h" })));
  await expect(handButtons.first()).toBeFocused();
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" })));
  await expect(page.locator('[data-match-zone="actions"]:not(:disabled)').first()).toBeFocused();

  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "d" })));
  await expect(page.getByRole("dialog", { name: "Discard piles" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Discard piles" })).toHaveCount(0);

  const undersizedTargets = await page.locator(
    ".babylon-accessible-control-row button:visible, "
    + ".production-action-buttons button:visible, "
    + ".production-match-utilities > summary:visible, "
    + ".production-match-utilities-panel button:visible"
  ).evaluateAll((targets) => targets
    .map((target) => {
      const rect = target.getBoundingClientRect();
      return {
        label: target.textContent?.trim() || target.getAttribute("aria-label") || target.tagName,
        width: rect.width,
        height: rect.height
      };
    })
    .filter(({ width, height }) => width < 44 || height < 44));
  expect(undersizedTargets).toEqual([]);

  // CSS scaling is only an automated smoke check. It cannot satisfy the manual
  // browser-chrome zoom qualification at these same percentages.
  for (const zoom of [0.8, 1, 1.25, 1.5, 1.75, 2]) {
    await page.evaluate((value) => {
      document.documentElement.style.zoom = String(value);
    }, zoom);
    await expect(page.getByTestId("production-babylon-match")).toBeVisible();
    await expect(page.locator(".production-context-panel")).toBeVisible();
    await expect(page.getByRole("region", { name: "Keyboard match controls" })).toBeAttached();
  }
  await page.evaluate(() => {
    document.documentElement.style.zoom = "";
  });

  await page.emulateMedia({ forcedColors: "active" });
  await expect(page.locator(".production-context-panel")).toBeVisible();
  const accessibility = await new AxeBuilder({ page })
    .exclude("canvas")
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await context.close();
});
