import { act, fireEvent, render, screen } from "@testing-library/react";
import { GAME_IDS } from "@/arcade/catalog.constants";
import { useFilterStore } from "@/stores/filter.store";
import { StartScreen } from "./start-screen.component";

const COLUMN = 100;
const PERIOD = Math.ceil(GAME_IDS.length / 2) * COLUMN;
const VIEW = 4 * COLUMN;
const LONGER_THAN_SETTLING_MS = 1000;
const onPlay = vi.fn();
const nothing = () => {};

/** jsdom has no layout, so the cards get their place from their index. */
function mockLayout() {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const index = this.parentElement ? [...this.parentElement.children].indexOf(this) : 0;

    return new DOMRect(Math.floor(index / 2) * COLUMN);
  });
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(3 * PERIOD);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(VIEW);
}

function renderRow(): HTMLElement {
  const { container } = render(
    <StartScreen
      savedIds={[]}
      onPlay={onPlay}
      onRules={nothing}
      onOptions={nothing}
      onIdeas={nothing}
      onSettings={nothing}
      onHistory={nothing}
    />,
  );

  return container.querySelector(".modes") as HTMLElement;
}

function scrollTo(row: HTMLElement, left: number) {
  row.scrollLeft = left;
  fireEvent.scroll(row);
}

describe("endless row of games", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockLayout();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("starts at the middle set, and names every game once", () => {
    const row = renderRow();

    expect(row.scrollLeft).toBe(PERIOD);
    expect(row.children).toHaveLength(3 * GAME_IDS.length);
    expect(screen.getAllByRole("region")).toHaveLength(GAME_IDS.length);
  });

  it.each([
    ["left", PERIOD - COLUMN, 2 * PERIOD - COLUMN],
    ["right", 2 * PERIOD + COLUMN, PERIOD + COLUMN],
  ])("goes on to the %s once it stands still", (_, from, to) => {
    const row = renderRow();

    scrollTo(row, from);
    expect(row.scrollLeft).toBe(from);
    act(() => vi.advanceTimersByTime(LONGER_THAN_SETTLING_MS));
    expect(row.scrollLeft).toBe(to);
  });

  it("goes on at once at both ends", () => {
    const row = renderRow();

    scrollTo(row, 0);
    expect(row.scrollLeft).toBe(PERIOD);
    scrollTo(row, 3 * PERIOD - VIEW);
    expect(row.scrollLeft).toBe(2 * PERIOD - VIEW);
  });

  it("plays a game from a copy", () => {
    const row = renderRow();

    fireEvent.click(row.children[0]?.querySelector("button.pri") as HTMLElement);
    expect(onPlay).toHaveBeenCalledWith(GAME_IDS[0]);
  });

  it("repeats nothing when a filter leaves few games, and starts over after it", () => {
    const row = renderRow();

    scrollTo(row, PERIOD + 3 * COLUMN);
    act(() => useFilterStore.getState().change({ search: "mill" }));
    expect(row.children).toHaveLength(1);
    expect(row.scrollLeft).toBe(0);
    act(() => useFilterStore.getState().reset());
    expect(row.scrollLeft).toBe(PERIOD);
  });
});
