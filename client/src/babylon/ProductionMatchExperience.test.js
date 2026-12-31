import { act, fireEvent, render, screen, within } from "@testing-library/react";
import ProductionMatchExperience, { activeEventFeedback, eventCalloutContent } from "./ProductionMatchExperience";
import {
  BATTLEFIELD_EVENT_PACING,
  createBattlefieldPlaybackFrames
} from "./battlefieldPlayback";
import { PRESENTATION_BEAT_RECIPES } from "./presentationCadence";

test("active event feedback preserves event meaning and cadence grammar", () => {
  expect(activeEventFeedback({
    events: [{ id: "damage-1", type: "damage.calculated", damage: 9 }],
    presentationPlayback: { activeEventId: "damage-1", activeEventType: "damage.calculated" },
    presentationCues: [{ cueId: "damage.major", cadence: { tier: "major", grammar: "major-impact" } }]
  })).toEqual({
    key: "damage-1:damage.major",
    icon: "damage",
    title: "Major damage · 9",
    detail: "",
    tier: "major",
    grammar: "major-impact"
  });
  expect(activeEventFeedback({ presentationPlayback: {} })).toBeNull();
});

jest.mock("./GauntletMatchCanvas", () => function MockCanvas({
  viewModel,
  commands,
  interactionLocked,
  interactionStatus,
  graphicsQuality,
  colorTheme,
  onSceneMetrics
}) {
  return (
    <div data-testid="mock-gauntlet-canvas" data-graphics-quality={graphicsQuality} data-match-theme={colorTheme}>
      {viewModel.instruction}
      <span data-testid="mock-canvas-cadence-tier">
        {viewModel.presentationCues?.[0]?.cadence?.tier || "rest"}
      </span>
      <span data-testid="mock-interaction-status">{interactionStatus}</span>
      <button
        type="button"
        data-testid="mock-report-combat-focus"
        onClick={() => onSceneMetrics?.({
          sceneContract: "gauntlet.test-scene.v1",
          boardPresentation: { focus: { region: "combat", tier: 3 } }
        })}
      >
        Report combat focus
      </button>
      <button
        type="button"
        data-testid="mock-preview-card"
        onClick={() => commands.selectPreview?.({ label: "Seven of Hearts", value: 7 })}
        onMouseEnter={() => commands.previewCard?.(viewModel.hand?.[0] || {
          label: "Seven of Hearts",
          value: 7,
          stateLabel: "Attacking in Lane 1",
          stateIcon: "attack"
        })}
        onMouseLeave={() => commands.previewCard?.(null)}
      >
        Preview card
      </button>
      <button
        type="button"
        data-testid="mock-activate-hand-card"
        disabled={interactionLocked}
        onClick={() => commands.activateHandCard?.(0)}
      >
        Activate mock card
      </button>
      <button type="button" data-match-zone="hand">Mock card one</button>
      <button type="button" data-match-zone="hand">Mock card two</button>
      <button type="button" data-match-zone="lanes">Mock lane one</button>
    </div>
  );
});

function createViewModel() {
  return {
    revision: 4,
    rulesVersion: "test-rules",
    phase: "priority",
    phaseLabel: "Priority",
    currentTurnLabel: "Turn 3",
    instruction: "Choose an action.",
    top: { id: 2, name: "Opponent", life: 27, factionId: "rumin", factionName: "Basic Gauntlet", handCount: 5, deckCount: 37, discardCount: 10 },
    bottom: { id: 1, name: "Local", life: 34, factionId: "rumin", factionName: "Basic Gauntlet", handCount: 8, deckCount: 44, discardCount: 3 },
    priority: 1,
    perspective: { player: 1, spectator: false },
    interactions: {
      passLabel: "Pass Priority",
      confirmLabel: "Confirm",
      confirmDisabled: true,
      confirmReason: "",
      abilities: [],
      legalLanes: [],
      handInteractionEnabled: true
    },
    selection: {
      attackMode: null,
      blockMode: null,
      placementMode: null,
      abilityMode: null
    },
    hand: [],
    events: []
  };
}

function adapterFor(overrides = {}) {
  const update = {
    source: "local",
    connected: true,
    viewModel: createViewModel(),
    commands: {},
    privacy: { required: false, player: 1 },
    ...overrides
  };
  return {
    connect: jest.fn(() => Promise.resolve()),
    subscribe: jest.fn((listener) => {
      listener(update);
      return () => {};
    })
  };
}

test("phone board reference shows visible cards, hides opponent identity, and lists recent combat", async () => {
  const dimensions = [window.innerWidth, window.innerHeight];
  window.innerWidth = 390;
  window.innerHeight = 844;
  try {
    const card = { id: "pilum", visible: true, value: 7, raw: { id: "pilum", name: "Pilum Volley", value: 7 } };
    const blockCard = {
      id: "khevar",
      visible: true,
      value: 6,
      raw: { id: "khevar", name: "Merciful Stay", value: 6 },
      valueBreakdown: {
        printed: 6, total: 9, equation: "Printed 6 + Merciful Stay 3 = 9",
        modifiers: [{ id: "combat-0", source: { name: "Merciful Stay" }, amount: 3 }]
      }
    };
    const viewModel = {
      ...createViewModel(),
      lanes: [
        { id: "lane-0", index: 0, hasLocalCard: true, localCard: card, hasOpponentCard: true,
          opponentCard: { ...card, visible: false, raw: { name: "Secret defender" } } },
        { id: "lane-1", index: 1, localCard: { visible: false }, opponentCard: { visible: false } }
      ],
      attacks: [{ id: "attack", owner: 1, laneIndex: 0, card, value: 9,
        blocks: [{ id: "block", card: blockCard, value: 9 }] }]
    };
    const events = [
      { id: "play", type: "attack.declared", player: 1, laneIndex: 0, card: card.raw, effectiveValue: 9 },
      { id: "block", type: "block.declared", player: 2, laneIndex: 0, cards: [blockCard.raw], blockValue: 9,
        calculation: { blocks: [{ card: blockCard.raw, baseValue: 6, effectiveValue: 9, notes: ["Merciful Stay +3"] }] } }
    ];
    render(<ProductionMatchExperience adapter={adapterFor({ viewModel, events, snapshot: { eventLog: events } })}
      options={{ audioEnabled: false, reducedMotion: true }} />);
    const ticker = within(await screen.findByRole("region", { name: "Match ticker" }));
    expect(await ticker.findByText("Block 9 (+3) · Merciful Stay")).toBeVisible();
    fireEvent.click(ticker.getByRole("button", { name: "Board & plays" }));
    const board = within(screen.getByRole("dialog", { name: "Board & plays" }));
    const combat = within(board.getByRole("region", { name: "Active combat" }));
    expect(combat.getByText("Pilum Volley · 9")).toBeVisible();
    expect(combat.getByText("Merciful Stay · 9")).toBeVisible();
    expect(combat.getByText("Printed 6 + Merciful Stay 3 = 9")).toBeVisible();
    const lanes = within(board.getByRole("region", { name: "Battlefield lanes" }));
    expect(lanes.getByText("Face-down card")).toBeVisible();
    expect(lanes.queryByText("Secret defender")).not.toBeInTheDocument();
    expect(lanes.getAllByText("Empty")).toHaveLength(2);
    const plays = board.getByRole("region", { name: "Recently played" });
    expect(plays).toHaveTextContent("Attack");
    expect(within(plays).getByText("Pilum Volley", { exact: true })).toBeVisible();
    expect(within(plays).getByText("Merciful Stay", { selector: "small" })).toBeVisible();
  } finally {
    [window.innerWidth, window.innerHeight] = dimensions;
  }
});

test("multiplayer offers an optional step-by-step guide that can be reopened or disabled", async () => {
  localStorage.removeItem("gauntlet.stepByStepGuide");
  render(<ProductionMatchExperience adapter={adapterFor({
    source: "live",
    viewModel: { ...createViewModel(), localHasPriority: true },
    descriptor: { opponentKind: "human", ruleset: "factions" },
    controls: {}
  })} options={{ audioEnabled: false, reducedMotion: true }} />);

  expect(screen.queryByRole("dialog", { name: "Tutorial guidance" })).not.toBeInTheDocument();
  const toggle = await screen.findByRole("button", { name: "Turn on step-by-step guide" });
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(toggle);

  const guide = await screen.findByRole("dialog", { name: "Tutorial guidance" });
  expect(guide).toHaveTextContent("Step 1 of 6");
  expect(guide).toHaveTextContent("Choose an action while you have priority");
  fireEvent.click(within(guide).getByRole("button", { name: "Got it" }));
  expect(screen.queryByRole("dialog", { name: "Tutorial guidance" })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Show current guide step" }));
  const reopened = screen.getByRole("dialog", { name: "Tutorial guidance" });
  fireEvent.click(within(reopened).getByRole("button", { name: "Turn guide off" }));
  expect(screen.getByRole("button", { name: "Turn on step-by-step guide" })).toHaveAttribute("aria-pressed", "false");
  expect(localStorage.getItem("gauntlet.stepByStepGuide")).toBe("false");
});

test("Jali Revenants stay visible beside the normal ability control", async () => {
  const viewModel = {
    ...createViewModel(),
    mode: "factions",
    bottom: { ...createViewModel().bottom, factionId: "jali", factionName: "Jali", revenants: 2 }
  };
  render(<ProductionMatchExperience adapter={adapterFor({ viewModel, controls: {} })} options={{ audioEnabled: false, reducedMotion: true }} />);
  expect(await screen.findByRole("status", { name: "2 Revenants available" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Faction abilities · 2" })).toBeVisible();
});

test("phone player plates expose both Voltari Charge totals without opening faction abilities", async () => {
  const dimensions = [window.innerWidth, window.innerHeight];
  window.innerWidth = 390;
  window.innerHeight = 844;
  try {
    const viewModel = createViewModel();
    viewModel.mode = "factions";
    viewModel.top = { ...viewModel.top, factionId: "voltari", factionName: "Voltari", chargeCounters: 0 };
    viewModel.bottom = { ...viewModel.bottom, factionId: "voltari", factionName: "Voltari", chargeCounters: 4 };
    render(<ProductionMatchExperience adapter={adapterFor({ viewModel, controls: {} })}
      options={{ audioEnabled: false, reducedMotion: true }} />);
    expect(await screen.findByRole("status", { name: "Opponent has 0 of 6 Voltari Charge" })).toHaveTextContent("Charge 0/6");
    expect(await screen.findByRole("status", { name: "Local has 4 of 6 Voltari Charge" })).toHaveTextContent("Charge 4/6");
    expect(screen.getByRole("button", { name: "Faction abilities" })).toHaveAttribute("aria-expanded", "false");
  } finally {
    [window.innerWidth, window.innerHeight] = dimensions;
  }
});

describe("automatic forced actions", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  function renderForcedAction(action = { type: "passPriority" }, passLabel = "Pass Priority") {
    let publish;
    const passPriority = jest.fn();
    const viewModel = createViewModel();
    const initial = {
      source: "live",
      connected: true,
      viewModel: {
        ...viewModel,
        matchId: "forced-action-match",
        interactions: { ...viewModel.interactions, passLabel }
      },
      legalActions: [action],
      commands: { passPriority }
    };
    const adapter = {
      connect: jest.fn(() => Promise.resolve()),
      subscribe(listener) {
        publish = listener;
        listener(initial);
        return () => {};
      }
    };
    const mounted = render(<ProductionMatchExperience adapter={adapter}
      options={{ audioEnabled: false, reducedMotion: true }} />);
    return {
      ...mounted,
      passPriority,
      initial,
      publish: changes => act(() => publish({ ...initial, ...changes }))
    };
  }

  test("keeps a forced-pass timer across equivalent snapshots and calls the latest command once", () => {
    const { passPriority, publish } = renderForcedAction();
    const latestPassPriority = jest.fn();
    expect(screen.getByLabelText("Match ticker")).toHaveTextContent("You can pass");
    act(() => jest.advanceTimersByTime(200));
    publish({ legalActions: [{ type: "passPriority" }], commands: { passPriority: latestPassPriority } });
    act(() => jest.advanceTimersByTime(250));
    expect(passPriority).not.toHaveBeenCalled();
    expect(latestPassPriority).toHaveBeenCalledTimes(1);
    publish({ legalActions: [{ type: "passPriority" }], commands: { passPriority: latestPassPriority } });
    act(() => jest.advanceTimersByTime(1000));
    expect(latestPassPriority).toHaveBeenCalledTimes(1);
  });

  test.each([
    [{ type: "declineBlock" }, "Take Damage"],
    [{ type: "skipPlacement", laneIndex: 0 }, "Skip Lane"]
  ])("automatically advances %s when it has no alternatives", (action, label) => {
    const { passPriority } = renderForcedAction(action, label);
    act(() => jest.advanceTimersByTime(450));
    expect(passPriority).toHaveBeenCalledTimes(1);
  });

  test("a manual pass cancels the timer for that revision", () => {
    const { passPriority, initial, publish } = renderForcedAction();
    act(() => jest.advanceTimersByTime(200));
    fireEvent.click(within(screen.getByRole("region", { name: "Current match action" }))
      .getByRole("button", { name: "Pass Priority" }));
    act(() => jest.advanceTimersByTime(500));
    expect(passPriority).toHaveBeenCalledTimes(1);
    publish({ viewModel: { ...initial.viewModel, revision: 5 } });
    act(() => jest.advanceTimersByTime(450));
    expect(passPriority).toHaveBeenCalledTimes(2);
  });

  test.each([
    ["disconnect", { connected: false }],
    ["pending command", { diagnostics: { pendingCommandId: "previous-command" } }]
  ])("cancels for a %s and reschedules at the same revision after recovery", (_label, lock) => {
    const { passPriority, publish } = renderForcedAction();
    act(() => jest.advanceTimersByTime(200));
    publish(lock);
    act(() => jest.advanceTimersByTime(500));
    expect(passPriority).not.toHaveBeenCalled();
    publish({ legalActions: [{ type: "passPriority" }] });
    act(() => jest.advanceTimersByTime(450));
    expect(passPriority).toHaveBeenCalledTimes(1);
  });

  test("cancels an unmounted timer and arms a new one for the same match revision", () => {
    const before = renderForcedAction();
    act(() => jest.advanceTimersByTime(200));
    before.unmount();
    const after = renderForcedAction();
    act(() => jest.advanceTimersByTime(250));
    expect(before.passPriority).not.toHaveBeenCalled();
    expect(after.passPriority).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(200));
    expect(after.passPriority).toHaveBeenCalledTimes(1);
  });

  test("leaves explicit combat resolution to the attacker", () => {
    const { passPriority } = renderForcedAction({ type: "passPriority", resolvesCombat: true }, "Resolve Combat");
    act(() => jest.advanceTimersByTime(1000));
    expect(passPriority).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("region", { name: "Current match action" }))
      .getByRole("button", { name: "Resolve Combat" }));
    expect(passPriority).toHaveBeenCalledTimes(1);
  });
});

test.each(["unknown", "interrupted", "acknowledged"])(
  "offers a read-only status check for an %s live command",
  state => {
    const checkMatchStatus = jest.fn();
    const passPriority = jest.fn();
    render(<ProductionMatchExperience adapter={adapterFor({
      source: "live",
      diagnostics: { commandStatus: { state } },
      commands: { checkMatchStatus, passPriority }
    })} options={{ audioEnabled: false, reducedMotion: true }} />);
    const action = within(screen.getByRole("region", { name: "Current match action" }));
    expect(screen.getByTestId("production-babylon-match")).toHaveAttribute("data-gameplay-input-locked", "true");
    expect(action.queryByRole("button", { name: "Pass Priority" })).not.toBeInTheDocument();
    fireEvent.click(action.getByRole("button", { name: "Check match status" }));
    expect(checkMatchStatus).toHaveBeenCalledTimes(1);
    expect(passPriority).not.toHaveBeenCalled();
  }
);

test("prevents a second status request during resync and hides it offline", () => {
  const checkMatchStatus = jest.fn();
  const options = { audioEnabled: false, reducedMotion: true };
  const stalled = {
    source: "live",
    diagnostics: { commandStatus: { state: "unknown" }, resyncing: true },
    commands: { checkMatchStatus }
  };
  const { rerender } = render(<ProductionMatchExperience adapter={adapterFor(stalled)} options={options} />);
  const action = within(screen.getByRole("region", { name: "Current match action" }));
  const check = action.getByRole("button", { name: "Check match status" });
  expect(check).toBeDisabled();
  fireEvent.click(check);
  expect(checkMatchStatus).not.toHaveBeenCalled();

  rerender(<ProductionMatchExperience adapter={adapterFor({ ...stalled, connected: false })} options={options} />);
  expect(action.queryByRole("button", { name: "Check match status" })).not.toBeInTheDocument();
});

test("keyboard navigation never submits via global C/P or steals keys from controls and dialogs", async () => {
  const commands = { passPriority: jest.fn(), confirmCurrentAction: jest.fn(), activateHandCard: jest.fn(), cancelCurrentAction: jest.fn() };
  const viewModel = { ...createViewModel(), hand: [{ id: "seven", label: "Seven", value: 7 }],
    interactions: { ...createViewModel().interactions, confirmDisabled: false, passDisabled: false } };
  render(<ProductionMatchExperience adapter={adapterFor({ viewModel, commands, controls: {} })} options={{ audioEnabled: false }} />);
  await screen.findByTestId("production-babylon-match");
  fireEvent.keyDown(window, { key: "c" });
  fireEvent.keyDown(window, { key: "p" });
  const pass = screen.getByRole("button", { name: "Pass Priority" });
  fireEvent.keyDown(pass, { key: "1" });
  fireEvent.click(screen.getByRole("button", { name: "Keyboard help" }));
  fireEvent.keyDown(window, { key: "1" });
  fireEvent.keyDown(window, { key: "c" });
  expect(commands.activateHandCard).not.toHaveBeenCalled();
  expect(commands.passPriority).not.toHaveBeenCalled();
  expect(commands.confirmCurrentAction).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Keyboard help" })).not.toBeInTheDocument();
});

test("pending submission locks gameplay while the hand reference remains readable", async () => {
  const raw = { id: "readable", name: "Readable seven", value: 7 };
  const inspectCard = jest.fn(), confirmCurrentAction = jest.fn();
  render(<ProductionMatchExperience adapter={adapterFor({
    viewModel: { ...createViewModel(), hand: [{ id: raw.id, raw, value: 7, visible: true }],
      selection: { attackMode: { card: 0 } } },
    diagnostics: { pendingCommandId: "sent-once" }, controls: {}, commands: { inspectCard, confirmCurrentAction }
  })} options={{ audioEnabled: false }} />);
  const action = await screen.findByRole("region", { name: "Current match action" });
  expect(action).toHaveAttribute("aria-busy", "true");
  expect(action).toHaveTextContent("Waiting for the server to confirm");
  fireEvent.click(screen.getByRole("button", { name: "Inspect hand", exact: true }));
  const hand = screen.getByRole("dialog", { name: "Inspect your hand" });
  fireEvent.click(within(hand).getByRole("button", { name: /Readable seven/ }));
  expect(inspectCard).toHaveBeenCalledWith(raw);
  expect(confirmCurrentAction).not.toHaveBeenCalled();
});

test("pinned inspection refreshes from the current projection and clears when its identity disappears", async () => {
  const savedWidth = window.innerWidth;
  window.innerWidth = 1920;
  let publish;
  const card = { id: "pinned-seven", label: "Seven", value: 7, visible: true, raw: { id: "pinned-seven", value: 7 } };
  const initial = { source: "live", connected: true, viewModel: { ...createViewModel(), matchId: "pin-match", hand: [card] }, inspection: card, commands: {} };
  const adapter = { connect: jest.fn(), subscribe: listener => { publish = listener; listener(initial); return () => {}; } };
  const { unmount } = render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false, reducedMotion: true }} />);
  fireEvent.click(await screen.findByRole("button", { name: "Pin open" }));
  act(() => publish({ ...initial, inspection: null, viewModel: { ...initial.viewModel, revision: 5,
    hand: [{ ...card, valueBreakdown: { printed: 7, total: 9, equation: "7 + 2 = 9", modifiers: [] } }] } }));
  expect(screen.getByRole("dialog", { name: "Inspect Seven" })).toHaveTextContent("7 + 2 = 9");
  expect(screen.getByRole("button", { name: "Unpin" })).toHaveAttribute("aria-pressed", "true");
  act(() => publish({ ...initial, inspection: null, viewModel: { ...initial.viewModel, revision: 6, hand: [] } }));
  expect(screen.queryByRole("dialog", { name: "Inspect Seven" })).not.toBeInTheDocument();
  unmount();
  window.innerWidth = savedWidth;
});

test("play order stays retracted through new actions and keeps full history accessible", async () => {
  let publish;
  const update = { source: "local", connected: true, viewModel: createViewModel(), commands: {},
    snapshot: { actionHistory: [{ id: "pass-1", type: "priority.passed", player: 1 }] } };
  render(<ProductionMatchExperience adapter={{ connect: jest.fn(), subscribe: listener => {
    publish = listener;
    listener(update);
    return () => {};
  } }} options={{ audioEnabled: false, reducedMotion: true }} />);
  const ledger = await screen.findByRole("complementary", { name: "Recent play order" });
  const toggle = within(ledger).getByRole("button", { name: "Play order", exact: true });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(ledger.querySelector("ol")).not.toBeVisible();
  act(() => publish({ ...update, snapshot: { actionHistory: [...update.snapshot.actionHistory,
    { id: "pass-2", type: "priority.passed", player: 2 }] } }));
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(ledger.querySelector("ol")).not.toBeVisible();
  fireEvent.click(toggle);
  expect(ledger.querySelector("ol")).toBeVisible();
  fireEvent.click(within(ledger).getByRole("button", { name: /Full log · 2/ }));
  expect(screen.getByRole("dialog", { name: "Match log" })).toBeVisible();
});

test("last ability survives routine actions and opens searchable ability history with calculations retained", async () => {
  const effect = { id: 'watane', sequence: 1, revision: 2, turn: 2, type: 'effect.applied', player: 1,
    source: { name: 'Watane' }, target: { name: '5♥' }, amount: 2, before: 5, after: 7,
    contexts: ['attack', 'block'], duration: { kind: 'turn' } };
  render(<ProductionMatchExperience adapter={adapterFor({ snapshot: {
    players: { 1: { name: 'You' } }, effectHistory: [effect,
      { id: 'ready', sequence: 2, revision: 2, type: 'effect.readied', source: 'Katana', label: 'Printed value ≤8 cards may receive +2' }],
    publicCombatLog: [{ id: 'payment', sequence: 2, type: 'payment.discarded', total: 5, required: 5 }],
    actionHistory: [{ id: 'pass', sequence: 3, type: 'priority.passed', player: 2 }]
  } })} options={{ audioEnabled: false, reducedMotion: true }} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Play order', exact: true }));
  const recall = await screen.findByRole('button', { name: 'Recall last ability' });
  expect(recall).toHaveTextContent('Watane applied · 5♥');
  expect(recall).toHaveTextContent('5 → 7');
  fireEvent.click(recall);
  const log = screen.getByRole('dialog', { name: 'Match log' });
  expect(within(log).getByRole('region', { name: 'Ability match log' })).toHaveTextContent('Watane');
  const search = within(log).getByRole('searchbox', { name: 'Find an ability or card' });
  fireEvent.change(search, { target: { value: 'focus' } });
  expect(log).toHaveTextContent('No matching ability events.');
  fireEvent.change(search, { target: { value: 'watane' } });
  expect(log).toHaveTextContent('Until turn end');
  fireEvent.click(within(log).getByRole('button', { name: 'All actions' }));
  expect(log).toHaveTextContent('Latest calculation details');
  expect(log).toHaveTextContent('5/5');
});

test("grouped ability animations cannot mix one source with another source's description", async () => {
  const expired = { id: 'expire-watane', sequence: 4, revision: 3, turn: 2, player: 1,
    type: 'effect.expired', source: { name: 'Watane' }, target: { name: '5♥' },
    amount: -2, before: 7, after: 5, reason: 'Turn ended', contexts: ['attack', 'block'] };
  const readiness = { id: 'katana-ready-ended', sequence: 5, revision: 3, turn: 2, player: 1,
    type: 'effect.expired', source: { name: 'Katana' }, label: 'Printed value ≤8 cards may receive +2' };
  render(<ProductionMatchExperience adapter={adapterFor({
    viewModel: { ...createViewModel(), events: [expired, readiness] }
  })} options={{ audioEnabled: false, reducedMotion: true }} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Play order', exact: true }));
  fireEvent.click(await screen.findByRole('button', { name: 'Recall last ability' }));
  const log = screen.getByRole('dialog', { name: 'Match log' });
  fireEvent.change(within(log).getByRole('searchbox'), { target: { value: 'Watane' } });
  expect(log).toHaveTextContent('Watane expired · 5♥');
  expect(log).toHaveTextContent('7 → 5');
  expect(log).not.toHaveTextContent('Printed value ≤8');
  fireEvent.change(within(log).getByRole('searchbox'), { target: { value: 'Katana' } });
  expect(log).toHaveTextContent('Katana no longer available');
  expect(log).toHaveTextContent('Printed value ≤8');
  expect(log).not.toHaveTextContent('7 → 5');
});

test("phone rail retains selected identities through rotation and does not expose privacy, spectator or replay hands", async () => {
  const originalWidth = window.innerWidth;
  const originalHeight = window.innerHeight;
  const viewModel = {
    ...createViewModel(), matchId: "phone-continuity",
    hand: [{ id: "card-eight", label: "8♥", rank: "8", suit: "♥", value: 8, visible: true,
      selected: { attacker: true }, artPath: "/existing-eight.webp" }]
  };
  const size = (width, height) => act(() => {
    window.innerWidth = width; window.innerHeight = height;
    window.dispatchEvent(new Event("resize"));
  });
  size(390, 844);
  const mounted = render(<ProductionMatchExperience adapter={adapterFor({ viewModel })} options={{ audioEnabled: false }} />);
  try {
    expect(await screen.findByRole("button", { name: /8♥.*selected attacker/ })).toHaveAttribute("aria-pressed", "true");
    size(844, 390);
    expect(screen.getByTestId("production-babylon-match")).toHaveAttribute("data-hand-presentation", "rail");
    expect(screen.getByRole("button", { name: /8♥.*selected attacker/ })).toHaveAttribute("aria-pressed", "true");
    size(1200, 800);
    expect(screen.queryByTestId("phone-hand-rail")).not.toBeInTheDocument();
    size(390, 844);
    expect(screen.getByRole("button", { name: /8♥.*selected attacker/ })).toHaveAttribute("aria-pressed", "true");
    for (const overrides of [
      { privacy: { required: true, player: 1 } },
      { viewModel: { ...viewModel, perspective: { player: 1, spectator: true } } },
      { source: "replay" }
    ]) {
      mounted.rerender(<ProductionMatchExperience adapter={adapterFor({ viewModel, ...overrides })} options={{ audioEnabled: false }} />);
      expect(screen.queryByTestId("phone-hand-rail")).not.toBeInTheDocument();
      expect(document.querySelector('img[src="/existing-eight.webp"]')).toBeNull();
    }
  } finally {
    mounted.unmount(); size(originalWidth, originalHeight);
  }
});

test("renders the player-facing HUD from an adapter without developer chrome", async () => {
  render(<ProductionMatchExperience adapter={adapterFor()} options={{ audioEnabled: false }} />);

  expect(await screen.findByTestId("production-babylon-match")).toHaveAttribute("data-revision", "4");
  expect(screen.getByTestId("production-babylon-match")).toHaveAttribute("data-presentation-kit", "gauntlet-core-v1");
  expect(screen.getByTestId("production-babylon-match")).toHaveAttribute("data-presentation-status", "provisional");
  expect(screen.getByTestId("battlefield-safe-frame")).toContainElement(
    screen.getByTestId("mock-gauntlet-canvas")
  );
  expect(screen.getByLabelText(/Local, 34 life, has priority/)).toBeInTheDocument();
  expect(screen.getByLabelText(/Opponent, 27 life/)).toBeInTheDocument();
  expect(screen.getByText("Deck 44")).toBeVisible();
  expect(screen.getByText("Discard 3")).toBeVisible();
  expect(screen.getAllByText("Choose an action.")).toHaveLength(3);
  expect(screen.getAllByText("G", { exact: true })).toHaveLength(2);
  expect(screen.queryByText("Developer tools")).not.toBeInTheDocument();
});

test("presents faction atmosphere, phase focus, and readable life danger states", async () => {
  const viewModel = {
    ...createViewModel(),
    phase: "combat",
    phaseLabel: "Combat Response",
    top: {
      ...createViewModel().top,
      life: 10,
      factionId: "indela",
      factionName: "Indela"
    },
    bottom: {
      ...createViewModel().bottom,
      life: 21,
      factionId: "indela",
      factionName: "Indela"
    }
  };
  render(<ProductionMatchExperience adapter={adapterFor({ viewModel })} options={{ audioEnabled: false, reducedMotion: true }} />);

  const match = await screen.findByTestId("production-babylon-match");
  expect(match).toHaveAttribute("data-battlefield-faction", "indela");
  expect(match.querySelector('.production-battlefield-atmosphere[data-faction="indela"]')).toBeInTheDocument();
  expect(screen.getByLabelText("Turn 3, Combat Response")).toHaveAttribute("data-phase", "combat");
  expect(screen.getByLabelText(/Opponent, 10 life/)).toHaveClass("is-critical");
  expect(screen.getByLabelText(/Local, 21 life/)).toHaveClass("is-wounded");
  expect(screen.getByLabelText("10 life")).toHaveAttribute("data-life-state", "critical");
});

test("player discard controls show the selected public pile and switch without revealing hands", async () => {
  const inspectCard = jest.fn();
  render(<ProductionMatchExperience options={{ audioEnabled: false }} adapter={adapterFor({
    snapshot: { players: {
      1: { accountName: "Local", discard: [{ id: "used-three", rank: "3", suit: "♣", value: 3 },
        { id: "used-constructed", name: "Named constructed card", type: "spell", value: 2 }],
        hand: [{ id: "private-hand", name: "Never shown here" }] },
      2: { accountName: "Opponent", discard: [] }
    } }, commands: { inspectCard }
  })} />);
  fireEvent.click(await screen.findByRole("button", { name: "Show Local's discard pile, 3 cards" }));
  const dock = screen.getByRole("dialog", { name: "Discard piles" });
  expect(dock).not.toHaveAttribute("aria-modal", "true");
  expect(screen.getByTestId("production-babylon-match")).toHaveClass("has-reference-dock");
  expect(dock).not.toHaveTextContent("Never shown here");
  expect(dock.querySelector(".production-discard-grid img")).toHaveAttribute("loading", "lazy");
  expect(dock.querySelectorAll(".production-discard-grid img")).toHaveLength(1);
  expect(within(dock).getByRole("button", { name: "Named constructed card Value 2" }).querySelector("img")).toBeNull();
  fireEvent.click(within(dock).getByRole("button", { name: /3.*Value 3/ }));
  expect(inspectCard).toHaveBeenCalledWith(expect.objectContaining({ id: "used-three" }));
  fireEvent.click(within(dock).getByRole("button", { name: "Opponent · 0" }));
  expect(dock).toHaveTextContent("No discarded cards.");
  expect(within(dock).queryByRole("button", { name: /Value 3/ })).not.toBeInTheDocument();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Discard piles" })).not.toBeInTheDocument();
  expect(screen.getByTestId("production-babylon-match")).not.toHaveClass("has-reference-dock");
});

test("bottom player menu shows only their faction and safe actions, including unavailable reasons", async () => {
  const activateAbility = jest.fn();
  const viewModel = { ...createViewModel(), mode: "factions" };
  viewModel.interactions.abilities = [{ id: "polea-place", label: "Polea place", available: true },
    { id: "focus-boost", label: "Focus boost", available: false, reason: "No acceleration" }];
  render(<ProductionMatchExperience options={{ audioEnabled: false }} adapter={adapterFor({ viewModel,
    snapshot: { players: {
      1: { faction: { name: "Frumo", commander: { name: "Polea", text: "Place a hand card." }, general: "Lafayette", city: "Ristus" } },
      2: { faction: { name: "Sheen", commander: "Opponent commander" } }
    } }, commands: { activateAbility }
  })} />);
  const menu = await screen.findByRole("button", { name: "Faction abilities" });
  expect(menu.closest(".production-player-plate-bottom")).not.toBeNull();
  expect(menu).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(menu);
  const dock = screen.getByRole("dialog", { name: "Faction abilities" });
  expect(dock).not.toHaveAttribute("aria-modal", "true");
  expect(menu).toHaveAttribute("aria-expanded", "true");
  expect(dock).toHaveTextContent("Polea");
  expect(dock).toHaveTextContent("Lafayette");
  expect(dock).not.toHaveTextContent("Opponent commander");
  expect(within(dock).getByRole("button", { name: /Focus boost/ })).toBeDisabled();
  expect(within(dock).getByText("No acceleration")).toBeVisible();
  fireEvent.click(within(dock).getByRole("button", { name: /Polea place/ }));
  expect(activateAbility).toHaveBeenCalledWith("polea-place");
  expect(screen.queryByRole("dialog", { name: "Faction abilities" })).not.toBeInTheDocument();
  fireEvent.keyDown(window, { key: "f" });
  expect(screen.getByRole("dialog", { name: "Faction abilities" })).toBeVisible();
});

test("phone board reference keeps resolved blocks after reconnecting", async () => {
  const dimensions = [window.innerWidth, window.innerHeight];
  window.innerWidth = 390;
  window.innerHeight = 844;
  try {
    const card = { id: "guarded-scale", name: "Guarded Scale Initiate", rank: "2", suit: "♠", value: 2 };
    const block = {
      id: "first-block", sequence: 5, type: "block.declared", player: 1, mode: "hand",
      cards: [card], blockValue: 5,
      calculation: { blocks: [{ card, baseValue: 2, effectiveValue: 5, notes: ["Guarded Scale Initiate +3"] }] }
    };
    render(<ProductionMatchExperience adapter={adapterFor({ snapshot: { publicCombatLog: [block] } })}
      options={{ audioEnabled: false, reducedMotion: true }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Board & plays" }));
    const board = within(screen.getByRole("dialog", { name: "Board & plays" }));
    const recent = board.getByRole("region", { name: "Recently played" });
    expect(recent).toHaveTextContent("Guarded Scale Initiate");
    expect(recent).toHaveTextContent("2 base + 3 bonus = 5 block");
  } finally {
    [window.innerWidth, window.innerHeight] = dimensions;
  }
});

test("reconnected match log keeps recorded public card identities and modifier explanations", async () => {
  const cards = [{ id: "pitch-four", rank: "4", suit: "♦", value: 4 }];
  render(<ProductionMatchExperience options={{ audioEnabled: false }} adapter={adapterFor({
    controls: {},
    snapshot: { publicCombatLog: [
      { id: "payment-old", sequence: 4, type: "payment.discarded", player: 2, cardIds: ["pitch-four"],
        total: 4, required: 3, calculation: { cards, total: 4, required: 3, notes: [] } },
      { id: "damage-old", sequence: 9, type: "damage.calculated", attackValue: 14, blockValue: 5, damage: 9,
        calculation: { attack: { card: { id: "attack-ace", rank: "A", suit: "♥" },
          baseValue: 14, effectiveValue: 14, notes: [] },
          blocks: [{ card: { id: "block-three", rank: "3", suit: "♣" },
            baseValue: 3, effectiveValue: 5, notes: ["Emperor Nu +2"] }] } }
    ] }
  })} />);
  fireEvent.click(await screen.findByText("Match", { selector: "summary" }));
  fireEvent.click(screen.getByRole("button", { name: "Match log", exact: true }));
  const log = screen.getByRole("dialog", { name: "Match log" });
  expect(log).toHaveTextContent("Pitch/payment: 4♦ (4)");
  expect(log).toHaveTextContent("Attack: A♥");
  expect(log).toHaveTextContent("Block: 3♣ — 3 base + 2 bonus = 5 block");
  expect(log).not.toHaveTextContent("pitch-four");
  expect(log).not.toHaveTextContent("attack-ace");
  expect(log).not.toHaveTextContent("block-three");
  expect(log).toHaveTextContent("Applied: Emperor Nu +2");
});

test.each([[1, "blue", "Local"], [2, "red", "Opponent"]])("colors priority for player %s independently of seat", async (priority, color, name) => {
  const viewModel = createViewModel();
  render(<ProductionMatchExperience adapter={adapterFor({ viewModel: {
    ...viewModel, priority, top: viewModel.bottom, bottom: viewModel.top
  } })} options={{ audioEnabled: false }} />);
  const marker = await screen.findByLabelText("Turn 3, Priority");
  expect(marker).toHaveAttribute("data-player-color", color);
  expect(marker).toHaveTextContent(name);
  expect(screen.getByLabelText(/Local, 34 life/)).toHaveAttribute("data-player-color", "blue");
  expect(screen.getByLabelText(/Opponent, 27 life/)).toHaveAttribute("data-player-color", "red");
});

test("preserves the scene but disables commands while disconnected", async () => {
  render(
    <ProductionMatchExperience
      adapter={adapterFor({ connected: false })}
      options={{ audioEnabled: false }}
    />
  );

  expect((await screen.findAllByText(/Connection lost/)).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "Pass Priority" })).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Confirm" })).not.toBeInTheDocument();
});

test("uses a privacy curtain for local perspective handoff", async () => {
  const reveal = jest.fn();
  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        privacy: { required: true, player: 2, reveal }
      })}
      options={{ audioEnabled: false }}
    />
  );

  const revealButton = await screen.findByRole("button", { name: "Reveal my hand" });
  fireEvent.click(revealButton);
  expect(reveal).toHaveBeenCalledTimes(1);
});

test("shows the reason a staged action cannot yet be confirmed", async () => {
  const confirmCurrentAction = jest.fn();
  const onRejectedAction = jest.fn();
  const viewModel = createViewModel();
  viewModel.selection.attackMode = { from: "hand" };
  viewModel.payment = { active: true, total: 5, required: 7 };
  viewModel.interactions.confirmReason = "Select 2 more payment value.";

  render(
    <ProductionMatchExperience
      adapter={adapterFor({ viewModel, commands: { confirmCurrentAction } })}
      options={{ audioEnabled: false, onRejectedAction }}
    />
  );

  expect(await screen.findByText("Select 2 more payment value.")).toBeVisible();
  const payment = within(screen.getByLabelText("Current match action")).getByRole("status");
  expect(payment).toHaveTextContent("Payment cost");
  expect(payment).toHaveTextContent("5 / 7");
  expect(payment).toHaveTextContent("Select 2 more payment value.");
  expect(screen.queryByRole("button", { name: "Pass Priority" })).not.toBeInTheDocument();
  const confirm = screen.getByRole("button", { name: "Confirm" });
  expect(confirm).toBeEnabled();
  fireEvent.click(confirm);
  expect(onRejectedAction).toHaveBeenCalledWith("Select 2 more payment value.");
  expect(confirmCurrentAction).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
});

test("keeps the post-match flow inside the production experience", async () => {
  const newMatch = jest.fn();
  const onContinueJourney = jest.fn();
  const viewModel = createViewModel();
  viewModel.phase = "gameOver";
  viewModel.winner = 1;
  viewModel.message = "Local wins.";

  render(
    <ProductionMatchExperience
      adapter={adapterFor({ viewModel, commands: { newMatch } })}
      options={{ audioEnabled: false }}
      onContinueJourney={onContinueJourney}
    />
  );

  fireEvent.click(await screen.findByRole("button", { name: "Start New Match" }));
  expect(newMatch).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Continue Journey" }));
  expect(onContinueJourney).toHaveBeenCalledTimes(1);
});

test("presents transport notices in a ticker without replacing action guidance", async () => {
  const viewModel = {
    ...createViewModel(),
    statusNotice: "Match restored from the latest authoritative snapshot."
  };
  render(
    <ProductionMatchExperience
      adapter={adapterFor({ viewModel })}
      options={{ audioEnabled: false }}
    />
  );

  expect(await screen.findByText(/You’re back at the table/)).toBeInTheDocument();
  expect(screen.getAllByText("Choose an action.")).toHaveLength(2);
});

test("coalesces payment with attack and only presents the current combat beat", async () => {
  jest.useFakeTimers();
  let publish;
  const initialUpdate = {
    source: "local",
    connected: true,
    viewModel: createViewModel(),
    commands: {},
    privacy: { required: false, player: 1 }
  };
  const adapter = {
    connect: jest.fn(() => Promise.resolve()),
    subscribe: jest.fn((listener) => {
      publish = listener;
      listener(initialUpdate);
      return () => {};
    })
  };
  render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);
  const match = await screen.findByTestId("production-babylon-match");
  expect(match).toHaveAttribute("data-playback-catching-up", "false");
  expect(match).toHaveAttribute("data-playback-queued-frames", "0");

  const events = [
    { id: "payment-queued", type: "payment.discarded" },
    { id: "attack-queued", type: "attack.declared", laneIndex: 0 },
    { id: "block-queued", type: "block.declared", laneIndex: 0 }
  ];
  const queuedUpdate = {
    ...initialUpdate,
    revision: 5,
    events,
    viewModel: { ...createViewModel(), revision: 5, events }
  };
  const [attackFrame] = createBattlefieldPlaybackFrames(queuedUpdate, new Set(), {
    baseUpdate: initialUpdate
  });
  act(() => publish(queuedUpdate));

  expect(match).toHaveAttribute("data-playback-catching-up", "true");
  expect(match).toHaveAttribute("data-active-event-id", attackFrame.event.id);
  expect(screen.getByText("Lane 1 attack committed")).toBeVisible();
  act(() => jest.advanceTimersByTime(attackFrame.durationMs));
  expect(screen.getByText("Lane 1 block committed")).toBeVisible();

  expect(screen.queryByLabelText(/recent match events/i)).not.toBeInTheDocument();
  expect(within(screen.getByRole("list", {name:"Recent match steps"})).getByText("A player attacked in lane 1")).toBeVisible();
  act(() => jest.runOnlyPendingTimers());
  expect(match).toHaveAttribute("data-active-event-id", "");
  expect(match).toHaveAttribute("data-playback-catching-up", "false");
  expect(match).toHaveAttribute("data-playback-queued-frames", "0");
  jest.useRealTimers();
});

test("keeps spectator guidance neutral while presentation playback resolves", async () => {
  jest.useFakeTimers();
  let publish;
  const spectatorViewModel = {
    ...createViewModel(),
    instruction: "Player 1 has priority.",
    perspective: { player: null, spectator: true }
  };
  const initialUpdate = {
    source: "live",
    connected: true,
    viewModel: spectatorViewModel,
    commands: {},
    privacy: { required: false, player: null }
  };
  const adapter = {
    connect: jest.fn(() => Promise.resolve()),
    subscribe: jest.fn((listener) => {
      publish = listener;
      listener(initialUpdate);
      return () => {};
    })
  };

  render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);
  await screen.findByTestId("production-babylon-match");
  const spectatorPanel = screen.getByText("Spectator view").closest("section");
  expect(within(spectatorPanel).getByText("Player 1 has priority.")).toBeVisible();

  const damageEvent = {
    id: "spectator-damage-5",
    type: "damage.calculated",
    attackId: "attack-5",
    damage: 8
  };
  act(() => publish({
    ...initialUpdate,
    revision: 5,
    events: [damageEvent],
    viewModel: {
      ...spectatorViewModel,
      revision: 5,
      instruction: "Player 2 has priority.",
      events: [damageEvent]
    }
  }));

  expect(within(spectatorPanel).getByText("Watching the current action resolve.")).toBeVisible();
  expect(within(spectatorPanel).queryByText(/Player null/)).not.toBeInTheDocument();
  act(() => jest.runAllTimers());
  expect(within(spectatorPanel).getByText("Player 2 has priority.")).toBeVisible();
  jest.useRealTimers();
});

test("keeps player guidance on the current beat while presentation playback resolves", async () => {
  jest.useFakeTimers();
  let publish;
  const activateHandCard = jest.fn();
  const passPriority = jest.fn();
  const confirmCurrentAction = jest.fn();
  const cancelCurrentAction = jest.fn();
  const playerViewModel = {
    ...createViewModel(),
    instruction: "Player 1 has priority.",
    hand: [{
      id: "cadence-card-1",
      label: "Seven of Hearts",
      value: 7,
      raw: { id: "cadence-card-1", value: 7 },
      unavailable: false
    }],
    interactions: {
      ...createViewModel().interactions,
      confirmDisabled: false
    }
  };
  const initialUpdate = {
    source: "live",
    connected: true,
    viewModel: playerViewModel,
    commands: {
      activateHandCard,
      passPriority,
      confirmCurrentAction,
      cancelCurrentAction
    },
    privacy: { required: false, player: 1 }
  };
  const adapter = {
    connect: jest.fn(() => Promise.resolve()),
    subscribe: jest.fn((listener) => {
      publish = listener;
      listener(initialUpdate);
      return () => {};
    })
  };

  render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);
  await screen.findByTestId("production-babylon-match");
  expect(within(screen.getByLabelText("Current match action")).getByText("Player 1 has priority.")).toBeVisible();

  const damageEvent = {
    id: "player-damage-5",
    type: "damage.calculated",
    attackId: "attack-5",
    damage: 8
  };
  act(() => publish({
    ...initialUpdate,
    revision: 5,
    events: [damageEvent],
    viewModel: {
      ...playerViewModel,
      revision: 5,
      instruction: "Player 2 has priority.",
      events: [damageEvent]
    }
  }));

  const resolvingPanel = screen.getByLabelText("Current match action");
  expect(within(resolvingPanel).getByText("Resolving the committed action…")).toBeVisible();
  expect(within(resolvingPanel).queryByText("Player 2 has priority.")).not.toBeInTheDocument();
  expect(within(resolvingPanel).queryByRole("button")).not.toBeInTheDocument();
  expect(screen.getByTestId("mock-interaction-status")).toHaveTextContent("Current action is resolving.");
  expect(screen.getByTestId("mock-activate-hand-card")).toBeDisabled();
  fireEvent.click(screen.getByTestId("mock-activate-hand-card"));
  fireEvent.keyDown(window, { key: "1" });
  fireEvent.keyDown(window, { key: "p" });
  fireEvent.keyDown(window, { key: "c" });
  fireEvent.keyDown(window, { key: "Escape" });
  expect(activateHandCard).not.toHaveBeenCalled();
  expect(passPriority).not.toHaveBeenCalled();
  expect(confirmCurrentAction).not.toHaveBeenCalled();
  expect(cancelCurrentAction).not.toHaveBeenCalled();
  act(() => jest.runAllTimers());
  expect(within(screen.getByLabelText("Current match action")).getByText("Player 2 has priority.")).toBeVisible();
  expect(screen.getByTestId("mock-interaction-status")).toBeEmptyDOMElement();
  expect(screen.getByTestId("mock-activate-hand-card")).toBeEnabled();
  fireEvent.click(screen.getByTestId("mock-activate-hand-card"));
  expect(activateHandCard).toHaveBeenCalledWith(0);
  jest.useRealTimers();
});

test("holds the result modal until the terminal cadence reaches final reconcile", async () => {
  jest.useFakeTimers();
  let publish;
  const initialUpdate = {
    source: "local",
    connected: true,
    viewModel: createViewModel(),
    commands: {},
    privacy: { required: false, player: 1 }
  };
  const adapter = {
    connect: jest.fn(() => Promise.resolve()),
    subscribe: jest.fn((listener) => {
      publish = listener;
      listener(initialUpdate);
      return () => {};
    })
  };

  render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);
  const match = await screen.findByTestId("production-babylon-match");
  const terminalEvent = { id: "match-ended-5", type: "match.ended", winner: 1 };
  const terminalViewModel = {
    ...createViewModel(),
    revision: 5,
    phase: "gameOver",
    phaseLabel: "Match Complete",
    winner: 1,
    message: "Local wins.",
    events: [terminalEvent]
  };

  act(() => publish({
    ...initialUpdate,
    revision: 5,
    events: [terminalEvent],
    viewModel: terminalViewModel
  }));

  expect(match).toHaveClass("is-resolving");
  expect(screen.queryByRole("heading", { name: "Victory" })).not.toBeInTheDocument();
  act(() => jest.runOnlyPendingTimers());
  expect(screen.getByRole("heading", { name: "Victory" })).toBeVisible();
  expect(match).not.toHaveClass("is-resolving");

  jest.useRealTimers();
});

test("keeps HUD projection and authoritative commands aligned with presentation release", async () => {
  jest.useFakeTimers();
  let publish;
  const oldPassPriority = jest.fn();
  const newPassPriority = jest.fn();
  const initialViewModel = {
    ...createViewModel(),
    turn: 3,
    players: {
      1: { ...createViewModel().bottom },
      2: { ...createViewModel().top }
    }
  };
  const initialUpdate = {
    source: "local",
    connected: true,
    viewModel: initialViewModel,
    broadcast: {
      label: "Arena cast",
      season: "Qualifier",
      spectatorCount: 12,
      matchId: "match-1"
    },
    commands: { passPriority: oldPassPriority },
    privacy: { required: false, player: 1 }
  };
  const adapter = {
    connect: jest.fn(() => Promise.resolve()),
    subscribe: jest.fn((listener) => {
      publish = listener;
      listener(initialUpdate);
      return () => {};
    })
  };

  render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);
  await screen.findByTestId("production-babylon-match");
  const resolutionEvents = [
    { id: "block-payment-5", type: "payment.discarded", player: 1, cardIds: ["payment-1"] },
    { id: "block-5", type: "block.declared", player: 1, laneIndex: 0, cardIds: ["blocker-1"] },
    { id: "damage-5", type: "damage.calculated", attacker: 2, laneIndex: 0, damage: 4 },
    { id: "priority-5", type: "priority.granted", player: 2 }
  ];
  const resolvedViewModel = {
    ...createViewModel(),
    revision: 5,
    currentTurnLabel: "Turn 4",
    phaseLabel: "Response Complete",
    turn: 4,
    priority: 2,
    top: { ...createViewModel().top, life: 23 },
    players: {
      1: { ...createViewModel().bottom },
      2: { ...createViewModel().top, life: 23 }
    },
    interactions: { ...createViewModel().interactions, passLabel: "Yield New Priority" },
    events: resolutionEvents
  };

  const resolvedUpdate = {
    ...initialUpdate,
    revision: 5,
    events: resolutionEvents,
    viewModel: resolvedViewModel,
    broadcast: {
      label: "Arena cast",
      season: "Final",
      spectatorCount: 31,
      matchId: "match-1"
    },
    commands: { passPriority: newPassPriority }
  };
  const [blockFrame, damageAnticipationFrame] = createBattlefieldPlaybackFrames(resolvedUpdate, new Set(), {
    baseUpdate: initialUpdate
  });
  act(() => publish(resolvedUpdate));

  expect(screen.getByLabelText("Turn 3, Priority")).toBeVisible();
  expect(screen.getByLabelText(/Opponent, 27 life/)).toBeInTheDocument();
  const broadcast = screen.getByLabelText("Arena cast match information");
  expect(within(broadcast).getByText("Qualifier")).toBeVisible();
  expect(within(broadcast).getByText("Turn 3")).toBeVisible();
  expect(within(broadcast).getByText("12 watching")).toBeVisible();
  expect(within(screen.getByLabelText("Current match action")).getByText("Resolving the committed action…")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Yield New Priority" })).not.toBeInTheDocument();
  expect(newPassPriority).not.toHaveBeenCalled();
  expect(oldPassPriority).not.toHaveBeenCalled();

  act(() => jest.advanceTimersByTime(blockFrame.durationMs + damageAnticipationFrame.durationMs));
  expect(screen.getByLabelText("Turn 4, Response Complete")).toBeVisible();
  expect(screen.getByLabelText(/Opponent, 23 life, has priority/)).toBeInTheDocument();
  expect(within(broadcast).getByText("Final")).toBeVisible();
  expect(within(broadcast).getByText("Turn 4")).toBeVisible();
  expect(within(broadcast).getByText("31 watching")).toBeVisible();

  act(() => jest.runOnlyPendingTimers());
  fireEvent.click(screen.getByRole("button", { name: "Yield New Priority" }));
  expect(newPassPriority).toHaveBeenCalledTimes(1);
  expect(oldPassPriority).not.toHaveBeenCalled();
  jest.useRealTimers();
});

test("keeps status chrome absent at rest and exposes it during active playback", async () => {
  jest.useFakeTimers();
  let publish;
  const initialViewModel = {
    ...createViewModel(),
    presentationCues: [{ cadence: { tier: "attention" } }]
  };
  const initialUpdate = {
    source: "local",
    connected: true,
    viewModel: initialViewModel,
    presentation: { cues: initialViewModel.presentationCues },
    commands: {},
    privacy: { required: false, player: 1 }
  };
  const adapter = {
    connect: jest.fn(() => Promise.resolve()),
    subscribe: jest.fn((listener) => {
      publish = listener;
      listener(initialUpdate);
      return () => {};
    })
  };

  render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);
  const match = await screen.findByTestId("production-babylon-match");
  expect(screen.getByLabelText("Match ticker")).toHaveClass("is-quiescent");
  expect(match).toHaveAttribute("data-cadence-tier", "attention");
  expect(match).toHaveAttribute("data-focus-region", "board");
  fireEvent.click(screen.getByTestId("mock-report-combat-focus"));
  expect(match).toHaveAttribute("data-focus-region", "combat");

  const attackEvent = { id: "attack-active-5", type: "attack.declared", player: 1, laneIndex: 0 };
  act(() => publish({
    ...initialUpdate,
    revision: 5,
    events: [attackEvent],
    viewModel: { ...createViewModel(), revision: 5, events: [attackEvent] }
  }));
  expect(screen.getByLabelText("Match ticker")).toHaveClass("is-active");
  expect(screen.getByTestId("mock-canvas-cadence-tier")).toHaveTextContent("commitment");

  act(() => jest.runOnlyPendingTimers());
  expect(screen.getByLabelText("Match ticker")).toHaveClass("is-quiescent");
  jest.useRealTimers();
});

test("shows a confirmed ranked outcome before the saved standings arrive", async () => {
  const viewModel = { ...createViewModel(), phase: "gameOver", winner: 1 };
  const adapter = adapterFor({ viewModel, snapshot: { completionPending: true } });
  const options = { audioEnabled: false };
  const rendered = render(<ProductionMatchExperience adapter={adapter} options={options} />);

  expect(await screen.findByRole("heading", { name: "Victory" })).toBeVisible();
  expect(screen.getByText("Saving match history and standings…")).toBeVisible();
  expect(screen.queryByText("Season Zero")).not.toBeInTheDocument();

  const completion = {
    matchId: "match-1",
    result: { playerNum: 1, outcome: "win", winnerPlayerNum: 1 },
    season: { displayName: "Season Zero", result: "win", pointsDelta: 3, record: { points: 3, wins: 1 }, rank: 4 }
  };
  rendered.rerender(<ProductionMatchExperience adapter={adapter} options={options}
    seasonResult={{ ...completion.season, rank: null }} />);
  expect(screen.getByText("+3 · 3 total")).toBeVisible();
  expect(screen.getByText("1W 0L 0D")).toBeVisible();

  rendered.rerender(<ProductionMatchExperience adapter={adapter} options={options} completion={completion} />);

  expect(screen.queryByText("Saving match history and standings…")).not.toBeInTheDocument();
  expect(screen.getByText("1W 0L 0D · #4")).toBeVisible();
});

test("uses the App-owned completion and waits for account refresh before continuing campaign", async () => {
  const onContinueCampaign = jest.fn();
  const onOpenEarnedPack = jest.fn();
  const viewModel = createViewModel();
  viewModel.phase = "gameOver";
  viewModel.winner = 1;
  viewModel.message = "Local wins.";
  const adapter = adapterFor({
    viewModel,
    snapshot: { campaign: { factionId: "rumin", chapterId: "brothers-of-destiny" } }
  });
  const completion = {
    matchId: "match-1",
    result: { playerNum: 1, outcome: "win", winnerPlayerNum: 1 },
    campaign: {
      factionId: "rumin",
      chapterId: "brothers-of-destiny",
      firstClear: true,
      nextMission: { status: "available", factionId: "rumin", chapterId: "the-republic", title: "The Republic" }
    },
    rewards: {
      boosterCreditDelta: 3,
      boosterCreditBreakdown: { completedGame: 1, weeklyActivity: 1, campaignFirstClear: 1, eventMilestone: 0 },
      weeklyActivity: { weekId: "2026-11-16", gamesPlayed: 3, bonusPackCredits: 1, bonusAwarded: 1 },
      campaignPack: { count: 1, packId: "rumin-foundation", name: "Rumin Foundation Pack" }
    }
  };
  const rendered = render(
    <ProductionMatchExperience
      adapter={adapter}
      completion={completion}
      campaignContinuationReady={false}
      onContinueCampaign={onContinueCampaign}
      onOpenEarnedPack={onOpenEarnedPack}
      options={{ audioEnabled: false }}
    />
  );

  const continueButton = await screen.findByRole("button", { name: "Next Mission: The Republic" });
  expect(continueButton).toBeDisabled();
  expect(screen.getByText("Rumin Foundation Pack × 1")).toBeVisible();
  expect(screen.getByText("+3")).toBeVisible();
  expect(screen.getByRole("button", { name: "Open earned pack" })).toBeDisabled();
  rendered.rerender(
    <ProductionMatchExperience
      adapter={adapter}
      completion={completion}
      campaignContinuationReady
      onContinueCampaign={onContinueCampaign}
      onOpenEarnedPack={onOpenEarnedPack}
      options={{ audioEnabled: false }}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Next Mission: The Republic" }));
  expect(onContinueCampaign).toHaveBeenCalledWith("rumin", "the-republic");
  fireEvent.click(screen.getByRole("button", { name: "Open earned pack" }));
  expect(onOpenEarnedPack).toHaveBeenCalledWith("rumin-foundation");
});

test("does not fetch completion independently or offer continuation after defeat", async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn();
  const viewModel = createViewModel();
  viewModel.phase = "gameOver";
  viewModel.winner = 2;
  viewModel.message = "Opponent wins.";
  try {
    render(
      <ProductionMatchExperience
        adapter={adapterFor({
          viewModel,
          snapshot: { campaign: { factionId: "rumin", chapterId: "brothers-of-destiny" } }
        })}
        completion={{
          result: { playerNum: 1, outcome: "loss", winnerPlayerNum: 2 },
          campaign: {
            factionId: "rumin",
            nextMission: { status: "available", chapterId: "the-republic", title: "The Republic" }
          },
          rewards: { boosterCreditDelta: 0 }
        }}
        onContinueCampaign={jest.fn()}
        options={{ audioEnabled: false }}
      />
    );

    expect(await screen.findByRole("heading", { name: "Defeat" })).toBeVisible();
    expect(screen.queryByRole("button", { name: /Next Mission:/ })).not.toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  } finally {
    global.fetch = originalFetch;
  }
});

test("presents campaign identity and canonical boss ability inside the production shell", async () => {
  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        descriptor: {
          ruleset: "factions",
          deckFormat: "campaign",
          opponentKind: "campaignBoss",
          series: { kind: "single", gameNumber: 1, playerWins: { 1: 0, 2: 0 } }
        },
        snapshot: {
          campaign: {
            chapterId: "chapter-one",
            title: "The First Gate",
            opponentName: "Remex",
            beforeBattle: "The bronze gate closes behind you.",
            dialogue: ["Remex: Hold the line."],
            bossAbility: {
              name: "Remex: Fortified Claim",
              text: "The boss's first scripted attack each turn gets +1 value."
            }
          }
        }
      })}
      options={{ audioEnabled: false }}
    />
  );

  const encounter = await screen.findByText("Remex: Fortified Claim");
  encounter.closest("details").open = true;
  expect(screen.getByRole("heading", { name: "The First Gate" })).toBeVisible();
  expect(screen.getByText(/first scripted attack each turn gets \+1 value/i)).toBeVisible();
  expect(screen.getAllByText("Remex").length).toBeGreaterThan(0);
  expect(screen.getByText("Hold the line.")).toBeVisible();
});

test("plays and stops campaign opening dialogue from the production shell", async () => {
  const originalAudio = window.Audio;
  const clip = {
    play: jest.fn(() => Promise.resolve()),
    pause: jest.fn(),
    currentTime: 0,
    onended: null,
    onerror: null,
    volume: 0
  };
  window.Audio = jest.fn(() => clip);

  try {
    render(
      <ProductionMatchExperience
        adapter={adapterFor({
          descriptor: {
            ruleset: "factions",
            deckFormat: "campaign",
            opponentKind: "campaignBoss",
            series: { kind: "single", gameNumber: 1, playerWins: { 1: 0, 2: 0 } }
          },
          snapshot: {
            campaign: {
              chapterId: "chapter-one",
              title: "The First Gate",
              opponentName: "Remex",
              startDialogue: ["Narrator: The gate closes.", "Remex: Hold the line."],
              startDialogueAudio: ["/voices/narrator.mp3", "/voices/remex.mp3"]
            }
          }
        })}
        options={{ audioEnabled: true }}
      />
    );

    await screen.findByTestId("production-babylon-match");
    document.querySelector(".production-campaign-encounter").open = true;
    fireEvent.click(screen.getByRole("button", { name: "Play exchange" }));
    expect(window.Audio).toHaveBeenCalledWith("/voices/narrator.mp3");
    expect(clip.play).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Playing Narrator.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(clip.pause).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Playback stopped.")).toBeVisible();
  } finally {
    window.Audio = originalAudio;
  }
});

test("keeps campaign aftermath and ending voice playback in the match result", async () => {
  const originalAudio = window.Audio;
  const clip = {
    play: jest.fn(() => Promise.resolve()),
    pause: jest.fn(),
    currentTime: 0,
    onended: null,
    onerror: null,
    volume: 0
  };
  window.Audio = jest.fn(() => clip);
  const viewModel = createViewModel();
  viewModel.phase = "gameOver";
  viewModel.winner = 1;
  viewModel.message = "Local wins.";

  try {
    render(
      <ProductionMatchExperience
        adapter={adapterFor({
          viewModel,
          snapshot: {
            campaign: {
              afterBattle: "The gate opens again.",
              endDialogue: ["Remex: You have earned passage."],
              endDialogueAudio: ["/voices/remex-ending.mp3"]
            }
          }
        })}
        options={{ audioEnabled: true }}
      />
    );

    expect(await screen.findByText("The gate opens again.")).toBeVisible();
    expect(screen.getByLabelText("Ending dialogue")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Play Remex voice" }));
    expect(window.Audio).toHaveBeenCalledWith("/voices/remex-ending.mp3");
    expect(clip.play).toHaveBeenCalledTimes(1);
  } finally {
    window.Audio = originalAudio;
  }
});

test("surfaces draft format and best-of-three continuity without developer chrome", async () => {
  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        descriptor: {
          ruleset: "factions",
          deckFormat: "draft",
          opponentKind: "human",
          series: { kind: "bestOf3", gameNumber: 2, playerWins: { 1: 1, 2: 0 } }
        }
      })}
      options={{ audioEnabled: false }}
    />
  );

  const match = await screen.findByTestId("production-babylon-match");
  expect(match).toHaveAttribute("data-deck-format", "draft");
  expect(screen.getByText("Draft-deck match")).toBeVisible();
  expect(screen.getByText("Game 2 · 1–0")).toBeVisible();
  expect(screen.queryByText("Developer tools")).not.toBeInTheDocument();
});

test("supports arrow, Home, and End navigation within an accessible match zone", async () => {
  render(<ProductionMatchExperience adapter={adapterFor()} options={{ audioEnabled: false }} />);
  const first = await screen.findByRole("button", { name: "Mock card one" });
  const second = screen.getByRole("button", { name: "Mock card two" });

  first.focus();
  fireEvent.keyDown(first, { key: "ArrowRight" });
  expect(second).toHaveFocus();
  fireEvent.keyDown(second, { key: "Home" });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: "End" });
  expect(second).toHaveFocus();
});

test("exposes confirmed concession for the complete local simulator lifecycle", async () => {
  const concede = jest.fn();
  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        controls: { canConcede: true },
        commands: { concede }
      })}
      options={{ audioEnabled: false }}
    />
  );

  fireEvent.click(await screen.findByText("Match"));
  fireEvent.click(screen.getByRole("button", { name: "Concede" }));
  expect(screen.getByRole("group", { name: "Confirm concession" })).toBeVisible();
  fireEvent.click(screen.getByRole("group", { name: "Confirm concession" }).querySelector(".danger"));

  expect(concede).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button", { name: "Main menu" })).not.toBeInTheDocument();
});

test("keeps live undo, draw, concession, and navigation controls around the Babylon engine", async () => {
  const respondUndo = jest.fn();
  const respondDraw = jest.fn();
  const concede = jest.fn();
  const leaveMatch = jest.fn();
  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        source: "live",
        controls: {
          roomCode: "ABC123",
          undoRequest: { approvalsNeeded: [1], label: "declared an attack" },
          drawOfferBy: 2,
          canRequestUndo: true,
          canOfferDraw: true,
          canConcede: true
        },
        commands: { respondUndo, respondDraw, concede, leaveMatch }
      })}
      options={{ audioEnabled: false }}
    />
  );

  fireEvent.click(await screen.findByText("Match"));
  expect(screen.getByText("Room ABC123")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Approve" }));
  fireEvent.click(screen.getAllByRole("button", { name: "Decline" })[1]);
  fireEvent.click(screen.getByRole("button", { name: "Concede" }));
  fireEvent.click(screen.getAllByRole("button", { name: "Confirm" }).find((button) => !button.disabled));
  fireEvent.click(screen.getByRole("button", { name: "Main menu" }));

  expect(respondUndo).toHaveBeenCalledWith(true);
  expect(respondDraw).toHaveBeenCalledWith(false);
  expect(concede).toHaveBeenCalledTimes(1);
  expect(leaveMatch).toHaveBeenCalledTimes(1);
});

test("switches the board and controls together, preserves the renderer, and remembers the theme", async () => {
  window.localStorage.removeItem("gauntlet.matchTheme");
  const adapter = adapterFor({ source: "live", controls: {} });
  const first = render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);
  const shell = await screen.findByTestId("production-babylon-match");
  const canvas = screen.getByTestId("mock-gauntlet-canvas");
  expect(shell).toHaveAttribute("data-match-theme", "dark");
  fireEvent.click(screen.getByText("Match"));
  fireEvent.click(screen.getByRole("button", { name: "Light", exact: true }));
  expect(shell).toHaveAttribute("data-match-theme", "light");
  expect(canvas).toHaveAttribute("data-match-theme", "light");
  expect(screen.getByTestId("mock-gauntlet-canvas")).toBe(canvas);
  expect(window.localStorage.getItem("gauntlet.matchTheme")).toBe("light");
  first.unmount();
  render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);
  expect(await screen.findByTestId("production-babylon-match")).toHaveAttribute("data-match-theme", "light");
  fireEvent.click(screen.getByText("Match"));
  fireEvent.click(screen.getByRole("button", { name: "Dark", exact: true }));
  expect(screen.getByTestId("mock-gauntlet-canvas")).toHaveAttribute("data-match-theme", "dark");
  window.localStorage.removeItem("gauntlet.matchTheme");
});

test("keeps discard, match log, keyboard help, faction abilities, and sound in the production shell", async () => {
  window.localStorage.removeItem("gauntlet.graphicsQuality");
  const inspectCard = jest.fn();
  const activateAbility = jest.fn();
  const onAudioEnabledChange = jest.fn();
  const onGraphicsQualityChange = jest.fn();
  const viewModel = createViewModel();
  viewModel.interactions.abilities = [
    {
      id: "polea-place",
      label: "Polea: place a hand card",
      available: true,
      active: false,
      intent: "Choose a hand card, then an empty lane."
    },
    {
      id: "focus-boost",
      label: "Focus: spend acceleration",
      available: false,
      active: false,
      reason: "No acceleration counter is available."
    }
  ];
  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        viewModel,
        descriptor: {
          ruleset: "factions",
          deckFormat: "constructed",
          opponentKind: "human",
          series: { kind: "single", gameNumber: 1, playerWins: { 1: 0, 2: 0 } }
        },
        snapshot: {
          players: {
            1: {
              accountName: "Local",
              faction: {
                name: "Rumin",
                commander: { name: "Kaiser", text: "Your fourth attack gets +3 value." },
                general: "Meerus",
                city: "Rumie"
              },
              discard: [{ id: "discard-one", name: "Seven of Hearts", value: 7, rank: "7", suit: "Hearts" }]
            },
            2: {
              accountName: "Opponent",
              faction: { name: "Sheen", commander: "Emperor Nu", general: "Tang", city: "Beli" },
              discard: []
            }
          },
          actionHistory: [{ id: "history-one", turn: 2, label: "Player 1 declared a lane attack." }]
        },
        controls: { canConcede: true },
        commands: { inspectCard, activateAbility }
      })}
      options={{ audioEnabled: true, onAudioEnabledChange, onGraphicsQualityChange }}
    />
  );

  fireEvent.click(await screen.findByText("Match"));
  const graphicsSection = screen.getByText("Graphics & display").closest("details");
  expect(graphicsSection.open).toBe(false);
  fireEvent.click(screen.getByText("Graphics & display"));
  fireEvent.change(screen.getByLabelText("Your hand"), { target: { value: "drag" } });
  expect(JSON.parse(window.localStorage.getItem("gauntlet.matchDisplay")).hand).toBe("drag");
  const graphicsQuality = screen.getByRole("combobox", { name: "Graphics quality" });
  expect(graphicsQuality).toHaveValue("balanced");
  expect(screen.getByTestId("mock-gauntlet-canvas")).toHaveAttribute("data-graphics-quality", "balanced");
  fireEvent.change(graphicsQuality, { target: { value: "high" } });
  expect(onGraphicsQualityChange).toHaveBeenCalledWith("high");
  expect(window.localStorage.getItem("gauntlet.graphicsQuality")).toBe("high");
  expect(screen.getByTestId("mock-gauntlet-canvas")).toHaveAttribute("data-graphics-quality", "high");
  expect(screen.getByRole("complementary", { name: "Recent play order" })).toHaveTextContent(
    "Player 1 declared a lane attack."
  );
  fireEvent.click(screen.getByRole("button", { name: "Discard piles" }));
  expect(screen.getByRole("dialog", { name: "Discard piles" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Seven of Hearts/ }));
  expect(inspectCard).toHaveBeenCalledWith(expect.objectContaining({ id: "discard-one" }));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));

  fireEvent.click(screen.getByRole("button", { name: "Match log" }));
  fireEvent.click(within(screen.getByRole("dialog", { name: "Match log" })).getByLabelText(/Action .*Player 1 declared a lane attack/));
  expect(screen.getByText("Player 1 declared a lane attack.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent.click(screen.getByRole("button", { name: "Faction abilities" }));
  expect(screen.getByRole("dialog", { name: "Faction abilities" })).toBeVisible();
  expect(screen.getByText("Kaiser")).toBeVisible();
  expect(screen.getByText("Your fourth attack gets +3 value.")).toBeVisible();
  const factionDialog = screen.getByRole("dialog", { name: "Faction abilities" });
  expect(within(factionDialog).getByRole("button", { name: /Focus: spend acceleration/ })).toBeDisabled();
  expect(within(factionDialog).getByText("No acceleration counter is available.")).toBeVisible();
  fireEvent.click(within(factionDialog).getByRole("button", { name: /Polea: place a hand card/ }));
  expect(activateAbility).toHaveBeenCalledWith("polea-place");
  expect(screen.queryByRole("dialog", { name: "Faction abilities" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByText("Match"));
  fireEvent.click(screen.getByRole("button", { name: "Keyboard help" }));
  expect(screen.getByText(/Move focus to hand/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent.click(screen.getByRole("button", { name: "Mute sound" }));
  expect(onAudioEnabledChange).toHaveBeenCalledWith(false);
  window.localStorage.removeItem("gauntlet.graphicsQuality");
});

test("opens keyboard zones without permanent duplicate chrome and exposes the discard shortcut", async () => {
  render(<ProductionMatchExperience adapter={adapterFor()} options={{ audioEnabled: false }} />);

  expect(await screen.findByTestId("production-babylon-match")).toBeVisible();
  fireEvent.keyDown(window, { key: "h" });
  expect(document.activeElement).toHaveAttribute("data-match-zone", "hand");
  fireEvent.keyDown(window, { key: "ArrowRight" });
  expect(document.activeElement).toHaveAttribute("data-match-zone", "hand");

  fireEvent.keyDown(window, { key: "d" });
  expect(screen.getByRole("dialog", { name: "Discard piles" })).toBeVisible();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Discard piles" })).not.toBeInTheDocument();
});

test.each([
  [0, null, "Unavailable: requires 1 acceleration counter. You have 0."],
  [1, { available: true, active: false }, "Optional bonus available:"],
  [1, { available: true, active: true }, "Bonus selected:"]
])("keeps campaign replacement rules and block requirements visible with %s acceleration (%j)", async (counters, choice, status) => {
  const raw = {
    id: "heat-sink-instance",
    definitionId: "bizi-heat-sink-matrix",
    name: "Heat-Sink Matrix",
    type: "relic",
    value: 4,
    suit: "diamonds",
    rulesText: "When blocking, you may remove 1 acceleration counter to give this +2 value."
  };
  const viewModel = {
    ...createViewModel(),
    hand: [{ id: raw.id, label: "4diamonds", value: 4, raw, selected: { blocker: true } }]
  };
  viewModel.interactions.abilities = choice
    ? [{ id: `constructed:block-acceleration:${raw.id}`, label: "Spend acceleration", ...choice }]
    : [];
  render(<ProductionMatchExperience adapter={adapterFor({
    viewModel,
    snapshot: { campaign: { title: "The First Titan" }, players: { 1: { accelerationCounters: counters } } }
  })} options={{ audioEnabled: false }} />);

  fireEvent.mouseEnter(await screen.findByTestId("mock-preview-card"));
  const preview = await screen.findByRole("complementary", { name: "Heat-Sink Matrix preview" });
  expect(preview).toHaveTextContent("Selected for blocker");
  expect(preview).toHaveTextContent("Relic");
  expect(preview).toHaveTextContent("Can attack and block");
  expect(preview).toHaveTextContent("4 ♦ · Printed 4 · Attack/block 4");
  expect(preview).toHaveTextContent(raw.rulesText);
  expect(preview).toHaveTextContent("Ability applies in campaign");
  expect(within(preview).getByRole("status")).toHaveTextContent(status);
  fireEvent.mouseEnter(screen.getByTestId("mock-preview-card"));
  expect(preview).toHaveTextContent(raw.rulesText);
  fireEvent.mouseLeave(screen.getByTestId("mock-preview-card"));
  expect(preview).toBeVisible();
  expect(preview).toHaveTextContent("Selected for blocker");
});

test("support preview and inspection retain printed value without implying combat eligibility", async () => {
  const raw = { id: "hospital", name: "Hospital", type: "shelter", value: 6, suit: "spades" };
  const card = { id: raw.id, label: raw.name, value: 6, raw, valueBreakdown: { printed: 6, total: 6, equation: "Printed 6 = 6", modifiers: [] } };
  render(<ProductionMatchExperience adapter={adapterFor({ viewModel: { ...createViewModel(), hand: [card] }, inspection: card })} options={{ audioEnabled: false }} />);
  fireEvent.mouseEnter(await screen.findByTestId("mock-preview-card"));
  const preview = await screen.findByRole("complementary", { name: "Hospital preview" });
  const inspection = screen.getByRole("dialog", { name: "Inspect Hospital" });
  for (const element of [preview, inspection]) {
    expect(element).toHaveTextContent("cannot attack or block");
    expect(element).toHaveTextContent(/Printed (value )?6/);
    expect(element).not.toHaveTextContent("Attack/block");
    expect(element).not.toHaveTextContent("Printed 6 = 6");
  }
});

test("equipped foil survives the selected-card preview and inspection dialog", async () => {
  const raw = { id: "foil-guard", name: "Foil Guard", value: 3, suit: "spades", collector: { finish: "foil", animationStyle: "gilded-march" } };
  const card = { id: raw.id, label: raw.name, value: 3, raw, artPath: "/cards/guard.webp", selected: { attacker: true } };
  const viewModel = { ...createViewModel(), hand: [card] };
  render(<ProductionMatchExperience adapter={adapterFor({ viewModel, inspection: card })} options={{ audioEnabled: false }} />);
  fireEvent.mouseEnter(await screen.findByTestId("mock-preview-card"));
  const preview = await screen.findByRole("complementary", { name: "Foil Guard preview" });
  const inspection = screen.getByRole("dialog", { name: "Inspect Foil Guard" });
  [preview, inspection].forEach((element) => {
    expect(element.querySelector("[data-collector-style]")).toHaveAttribute("data-collector-style", "gilded-march");
    expect(element.querySelector(".collector-card-sheen")).toHaveAttribute("aria-hidden", "true");
  });
});

test("shows a nonmodal card-role preview and a persistent combat recap", async () => {
  jest.useFakeTimers();
  let publish;
  const adapter = adapterFor();
  adapter.subscribe = jest.fn((listener) => {
    publish = listener;
    listener({
      source: "local",
      connected: true,
      viewModel: createViewModel(),
      commands: {},
      privacy: { required: false, player: 1 }
    });
    return () => {};
  });
  render(<ProductionMatchExperience adapter={adapter} options={{ audioEnabled: false }} />);

  fireEvent.mouseEnter(await screen.findByTestId("mock-preview-card"));
  expect(screen.getByLabelText("Seven of Hearts preview")).toHaveTextContent("Attacking in Lane 1");
  fireEvent.mouseLeave(screen.getByTestId("mock-preview-card"));
  act(() => jest.advanceTimersByTime(180));
  expect(screen.queryByLabelText("Seven of Hearts preview")).not.toBeInTheDocument();
  fireEvent.click(screen.getByTestId("mock-preview-card"));
  fireEvent.mouseLeave(screen.getByTestId("mock-preview-card"));
  act(() => jest.advanceTimersByTime(181));
  expect(screen.getByLabelText("Seven of Hearts preview")).toBeVisible();

  act(() => publish({
    source: "local",
    connected: true,
    viewModel: {
      ...createViewModel(),
      events: [
        { id: "attack-1", type: "attack.declared", laneIndex: 0, effectiveValue: 9 },
        { id: "block-1", type: "block.declared", laneIndex: 0, cardIds: ["blocker-1"] },
        { id: "damage-1", type: "damage.calculated", attackValue: 9, blockValue: 3, damage: 6 }
      ]
    },
    commands: {},
    privacy: { required: false, player: 1 }
  }));
  act(() => jest.advanceTimersByTime(
    BATTLEFIELD_EVENT_PACING["attack.declared"]
    + BATTLEFIELD_EVENT_PACING["block.declared"]
    + PRESENTATION_BEAT_RECIPES["damage.impact"].phases.impact
  ));
  const recap = screen.getByRole("status", { name: "Latest combat summary" });
  expect(recap).toHaveTextContent("Lane 1 attack");
  expect(recap).toHaveTextContent("Attack 9");
  expect(recap).toHaveTextContent("Block 3");
  expect(recap).toHaveTextContent("Damage 6");
  expect(recap).toHaveTextContent("6 damage dealt");
  const ledger = screen.getByRole("complementary", { name: "Recent play order" });
  expect(ledger).toHaveTextContent("9 attack − 3 block − 0 prevention = 6 damage");
  fireEvent.click(within(ledger).getByRole("button", { name: /Full log/ }));
  const log = screen.getByRole("dialog", { name: "Match log" });
  expect(log).toHaveTextContent("Latest calculation details");
  expect(log).toHaveTextContent("Values shown in resolution order");
  expect(log).toHaveTextContent("9 attack − 3 block − 0 prevention = 6 damage");
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
});

test("presents rematch acceptance and decline as explicit post-match actions", async () => {
  const requestRematch = jest.fn();
  const declineRematch = jest.fn();
  const viewModel = createViewModel();
  viewModel.phase = "gameOver";
  viewModel.winner = 2;
  viewModel.message = "Opponent wins.";
  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        viewModel,
        controls: {
          canRematch: true,
          rematchStatus: { requestedBy: 2, message: "Opponent requested a rematch." }
        },
        commands: { requestRematch, declineRematch }
      })}
      options={{ audioEnabled: false }}
    />
  );

  fireEvent.click(await screen.findByRole("button", { name: "Accept Rematch" }));
  fireEvent.click(screen.getByRole("button", { name: "Decline Rematch" }));
  expect(requestRematch).toHaveBeenCalledTimes(1);
  expect(declineRematch).toHaveBeenCalledTimes(1);
});

test("keeps a terminal replay frame visible without the live-player result modal", async () => {
  const viewModel = createViewModel();
  viewModel.phase = "gameOver";
  viewModel.phaseLabel = "Match Complete";
  viewModel.winner = 2;
  viewModel.message = "Player 2 wins!";

  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        source: "replay",
        viewModel,
        controls: null
      })}
      options={{ audioEnabled: false }}
    />
  );

  expect(await screen.findByText("Match Complete")).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Defeat" })).not.toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("ignores a completion outcome for a different player perspective", async () => {
  const viewModel = createViewModel();
  viewModel.phase = "gameOver";
  viewModel.winner = 2;
  viewModel.message = "Player 2 wins.";
  render(
    <ProductionMatchExperience
      adapter={adapterFor({
        viewModel,
        completion: {
          result: { playerNum: 2, outcome: "win", winnerPlayerNum: 2 }
        }
      })}
      options={{ audioEnabled: false }}
    />
  );

  expect(await screen.findByRole("heading", { name: "Defeat" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Victory" })).not.toBeInTheDocument();
});

test("plays accepted event IDs once and disposes its audio context", async () => {
  jest.useFakeTimers();
  const oscillator = {
    connect: jest.fn(),
    frequency: { setValueAtTime: jest.fn() },
    start: jest.fn(),
    stop: jest.fn(),
    type: "sine"
  };
  const gain = {
    connect: jest.fn(),
    gain: {
      setValueAtTime: jest.fn(),
      exponentialRampToValueAtTime: jest.fn()
    }
  };
  const audioContext = {
    currentTime: 0,
    destination: {},
    close: jest.fn(),
    createGain: jest.fn(() => gain),
    createOscillator: jest.fn(() => oscillator),
    resume: jest.fn()
  };
  const originalAudioContext = window.AudioContext;
  window.AudioContext = jest.fn(() => audioContext);
  let publish;
  const initialUpdate = {
    source: "local",
    connected: true,
    viewModel: createViewModel(),
    commands: {},
    privacy: { required: false, player: 1 }
  };
  const adapter = {
    connect: jest.fn(() => Promise.resolve()),
    subscribe: jest.fn((listener) => {
      publish = listener;
      listener(initialUpdate);
      return () => {};
    })
  };

  const rendered = render(
    <ProductionMatchExperience adapter={adapter} options={{ audioEnabled: true }} />
  );
  fireEvent.pointerDown(window);

  const publishEvents = (events) => act(() => publish({
    ...initialUpdate,
    viewModel: { ...initialUpdate.viewModel, events }
  }));
  publishEvents([{ id: "accepted-1", type: "attack.declared" }]);
  expect(audioContext.createOscillator).toHaveBeenCalledTimes(0);
  act(() => jest.advanceTimersByTime(820));
  expect(audioContext.createOscillator).toHaveBeenCalledTimes(1);
  publishEvents([{ id: "accepted-1", type: "attack.declared" }]);
  expect(audioContext.createOscillator).toHaveBeenCalledTimes(1);
  publishEvents([
    { id: "accepted-1", type: "attack.declared" },
    { id: "accepted-2", type: "damage.calculated" }
  ]);
  act(() => jest.advanceTimersByTime(BATTLEFIELD_EVENT_PACING["attack.declared"]));
  act(() => jest.advanceTimersByTime(260));
  expect(audioContext.createOscillator).toHaveBeenCalledTimes(2);

  rendered.unmount();
  expect(audioContext.close).toHaveBeenCalledTimes(1);
  window.AudioContext = originalAudioContext;
  jest.useRealTimers();
});

test("does not initialize event audio while sound is muted", () => {
  const originalAudioContext = window.AudioContext;
  window.AudioContext = jest.fn();
  render(<ProductionMatchExperience adapter={adapterFor()} options={{ audioEnabled: false }} />);
  fireEvent.pointerDown(window);
  expect(window.AudioContext).not.toHaveBeenCalled();
  window.AudioContext = originalAudioContext;
});

test("names hand and lane combat events without implying a fourth lane", () => {
  expect(eventCalloutContent({
    type: "attack.declared",
    laneIndex: null
  })).toEqual(["attack", "Hand attack committed"]);
  expect(eventCalloutContent({
    type: "attack.declared",
    laneIndex: 1
  })).toEqual(["attack", "Lane 2 attack committed"]);
  expect(eventCalloutContent({
    type: "block.declared",
    laneIndex: null
  })).toEqual(["block", "Hand block committed"]);
  expect(eventCalloutContent({
    type: "block.declared",
    laneIndex: 2
  })).toEqual(["block", "Lane 3 block committed"]);
  expect(eventCalloutContent({
    type: "damage.calculated",
    damage: 0
  })).toEqual(["block", "Attack stopped"]);
  expect(eventCalloutContent({
    type: "damage.calculated",
    damage: 8
  })).toEqual(["damage", "Major damage · 8"]);
});

test("keeps a concession pending until the authoritative result and marks it as earlier afterward", async () => {
  let publish;
  const update = { source:"live", connected:true, viewModel:createViewModel(), commands:{}, controls:{} };
  const adapter = {connect:jest.fn(), subscribe(listener) { publish=listener; listener(update); return ()=>{}; }};
  render(<ProductionMatchExperience adapter={adapter} options={{audioEnabled:false,reducedMotion:true}}/>);
  const ticker=await screen.findByLabelText("Match ticker");
  act(()=>publish({...update,diagnostics:{pendingCommandId:"c1",pendingCommandType:"concede",commandStatus:{state:"pending",commandId:"c1"}}}));
  expect(within(ticker).getByRole("status")).toHaveTextContent("You chose to concede");
  expect(within(ticker).getByRole("timer")).toBeVisible();
  act(()=>publish({...update,viewModel:{...update.viewModel,revision:5,phase:"gameOver",winner:2,message:"You conceded."}}));
  expect(within(ticker).getByRole("status")).toHaveTextContent("You conceded.");
  expect(within(ticker).getByRole("list", {name:"Recent match steps"})).toHaveTextContent("You chose to concede");
});

