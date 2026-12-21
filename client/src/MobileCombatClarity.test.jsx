import { fireEvent, render, screen, within } from "@testing-library/react";
import { CombatStrip, LaneCardLabel, getCombatSummaries } from "./App";

const attacker = { id: "attack-9h", rank: "9", suit: "hearts", value: 9, name: "Vanguard Assault" };
const blocker = { id: "block-4s", rank: "4", suit: "spades", value: 4, name: "Rumin Bulwark" };

function combatGame() {
  return {
    players: {
      1: { name: "Attacker", faction: { id: "rumin" } },
      2: { name: "Defender", faction: { id: "sheen" } }
    },
    handAttacks: [{
      id: "combat-1",
      player: 1,
      targetPlayer: 2,
      card: attacker,
      effectiveValue: 9,
      block: [{ player: 2, card: blocker, effectiveValue: 4 }]
    }],
    lanes: []
  };
}

test("combat summaries retain the attacker, blocker, and projected result", () => {
  expect(getCombatSummaries(combatGame())).toEqual([
    expect.objectContaining({ card: attacker, attackValue: 9, blockValue: 4, projectedDamage: 5 })
  ]);
});

test("combat strip exposes readable combat math and lets players inspect both cards", () => {
  const onInspect = jest.fn();
  render(<CombatStrip game={combatGame()} perspectivePlayer={2} onInspect={onInspect} />);

  expect(screen.getByText("Player 1 is attacking you")).toBeVisible();
  expect(screen.getByText("Incoming")).toBeVisible();
  expect(screen.getByLabelText("9 attack minus 4 block equals 5 projected damage")).toBeVisible();
  expect(screen.getByText("5 life at risk for you")).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: /Inspect attacking card 9/i }));
  expect(onInspect).toHaveBeenLastCalledWith(attacker);
  const blockingCards = screen.getByLabelText("Blocking cards");
  fireEvent.click(within(blockingCards).getByRole("button"));
  expect(onInspect).toHaveBeenLastCalledWith(blocker);
});

test("a visible lane card is tap-to-inspect while a hidden opponent card stays concealed", () => {
  const onInspect = jest.fn();
  const { rerender } = render(<LaneCardLabel label="Your lane card" card={attacker} onInspect={onInspect} />);
  fireEvent.click(screen.getByRole("button", { name: /9/i }));
  expect(onInspect).toHaveBeenCalledWith(attacker);

  rerender(<LaneCardLabel label="Opponent lane card" card={blocker} hidden onInspect={onInspect} />);
  expect(screen.getByText("Face-down")).toBeVisible();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(screen.queryByText(/Rumin Bulwark/i)).not.toBeInTheDocument();
});
