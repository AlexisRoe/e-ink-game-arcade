import { fireEvent, render, screen, within } from "@testing-library/react";
import { CLASSIC } from "@/test/dungeon.utils";
import { range, withItem } from "@/utils/grid.utils";
import { type Building, MAP, TILES } from "./dungeon.constants";
import type { Built, DungeonPuzzle, DungeonState, Ground, Hero } from "./dungeon.types";
import { start } from "./dungeon.utils";
import { DungeonBoard } from "./dungeon-board.component";
import { canClose } from "./dungeon-economy.utils";
import { canRansom, canTrade, sacrificeOf } from "./dungeon-support.utils";

vi.mock("./dungeon-support.utils", { spy: true });
vi.mock("./dungeon-economy.utils", { spy: true });

/** One straight corridor along the first row. */
const PUZZLE: DungeonPuzzle = {
  ...CLASSIC,
  level: "hard",
  grounds: range(TILES).map((cell): Ground => (cell < MAP.cols ? "floor" : "rock")),
  entrance: 0,
  treasure: MAP.cols - 2,
  throne: MAP.cols - 1,
  finds: [{ cell: 60, kind: "scroll" }],
  seed: 1,
};

const HERO: Hero = {
  id: 1,
  kind: "king",
  health: 9,
  fullHealth: 9,
  gold: 1,
  at: 3,
  stuck: 0,
  isFrozen: false,
  thawedAt: 0,
  burning: 0,
  burnDamage: 0,
  hasChest: false,
  hasFallen: false,
};

/** Shows the dungeon with a few changes and returns the spy for its actions. */
const show = (change: Partial<DungeonState> = {}) => {
  const onAction = vi.fn();
  render(
    <DungeonBoard
      state={{ ...start(PUZZLE), ...change }}
      options={{}}
      over={false}
      onAction={onAction}
    />,
  );

  return onAction;
};

/** A dungeon with one building. */
const withBuilt = (cell: number, kind: Building, more: Partial<Built> = {}) => ({
  built: withItem<Built | null>(start(PUZZLE).built, cell, {
    kind,
    level: 1,
    health: 0,
    readyAt: 0,
    held: 0,
    ...more,
  }),
});

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const tap = (name: string | RegExp) => fireEvent.click(button(name));

afterEach(() => vi.resetAllMocks());

describe("the palette", () => {
  it("has a tab per family, and digging is always there", () => {
    const onAction = show();

    expect(screen.getAllByRole("tab").map(({ textContent }) => textContent)).toEqual([
      "Traps",
      "Minions",
      "Rooms",
    ]);

    fireEvent.click(screen.getByRole("tab", { name: "Rooms" }));

    expect(button(/^Dig or fill/)).toBeVisible();

    tap(/^Kitchen/);
    tap("Row 2, column 3: rock");

    expect(screen.getByRole("status")).toHaveTextContent("Kitchen. In the rock.");
    expect(onAction).toHaveBeenCalledWith({ type: "build", cell: 16, kind: "kitchen" });
  });

  it("says that a voucher pays", () => {
    show({ hasVoucher: true });

    expect(button(/^Spikes ?free$/)).toBeVisible();
    expect(screen.getByText("Voucher: next building is free")).toBeVisible();
  });
});

describe("the powers of the master", () => {
  it("show how much lightning is left, and explain it", () => {
    show({ isWave: true, bolts: 1 });

    tap(/^Lightning ?1 left$/);

    expect(screen.getByRole("status")).toHaveTextContent("tap heroes in the dungeon to strike");
    expect(screen.getByText(/^You hit for/)).toBeVisible();
  });

  it("say that a necromancer needs an altar for lightning", () => {
    show({ master: "necromancer", bolts: 0 });

    tap(/^Lightning ?from an altar$/);

    expect(screen.getByRole("status")).toHaveTextContent("an altar turns minions into lightning");
    expect(screen.getByText("Necro and Crypt are cheaper")).toBeVisible();
  });
});

describe("a find", () => {
  it("has a name on its tile, and tells what it brings while it is out of reach", () => {
    const onAction = show();

    tap(/^Row 5, column 5: rock, Scroll to dig out/);

    expect(screen.getByRole("status")).toHaveTextContent("Scroll: dig it out for 1 more lightning");
    expect(onAction).not.toHaveBeenCalled();
  });
});

describe("the details", () => {
  it("sell or trade prisoners, whose number is on the prison", () => {
    vi.mocked(canRansom).mockReturnValue(true);
    vi.mocked(canTrade).mockReturnValue(false);
    const onAction = show(withBuilt(16, "prison", { held: 1 }));

    tap(/^Row 2, column 3: rock, Prison, level 1, 1 prisoner/);

    expect(screen.getByText("Prison, 1 of 2 prisoners")).toBeVisible();
    expect(button(/^Trade 2/)).toBeDisabled();

    tap(/^Ransom\+1 gold/);

    expect(onAction).toHaveBeenCalledWith({ type: "ransom", cell: 16 });
  });

  it("offer a sacrifice only where an altar can take it, and keep improving on the right", () => {
    vi.mocked(sacrificeOf).mockReturnValue(1);
    const onAction = show(withBuilt(2, "goblin", { health: 17 }));

    tap(/^Row 1, column 3: floor, Goblin/);
    const names = within(screen.getByText(/^Goblin, level 1/).parentElement as HTMLElement)
      .getAllByRole("button")
      .map(({ textContent }) => textContent);

    expect(names).toEqual(["Remove+2 gold", "Sacrifice+1 bolt", "Improve4 gold"]);

    tap(/^Sacrifice/);

    expect(onAction).toHaveBeenCalledWith({ type: "sacrifice", cell: 2 });
  });
});

describe("the signs", () => {
  it("show what has to rest, but not for a ballista", () => {
    const { built } = withBuilt(2, "trapdoor", { readyAt: 5 });
    const ballista = withBuilt(16, "ballista", { readyAt: 5 }).built[16] ?? null;
    show({ built: withItem(built, 16, ballista) });

    expect(button(/Trapdoor, level 1, resting/)).toBeVisible();
    expect(button(/rock, Ballista/)).not.toHaveAccessibleName(/resting/);
  });
});

describe("a wave", () => {
  it("cannot be shut out while the gate is locked, and says why", () => {
    vi.mocked(canClose).mockReturnValue(false);
    show({ isGateOpen: true, isWave: true, heroes: [HERO] });

    expect(button(/^Close gate ?locked on Hard$/)).toBeDisabled();
    expect(button(/King, health 9/)).toBeVisible();
  });
});
