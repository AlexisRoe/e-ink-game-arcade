import { wrapOffset } from "./endless-row.utils";

const PERIOD = 900;

describe("wrapOffset", () => {
  it.each([
    ["keeps the start of the middle set", 900, 900],
    ["keeps a place in the middle set", 1700, 1700],
    ["keeps a start that was rounded down", 899.5, 899.5],
    ["moves the first set on by one", 0, 900],
    ["moves the end of the first set on by one", 800, 1700],
    ["moves the last set back by one", 1800, 900],
    ["moves a rounded start of the last set back by one", 1799.5, 899.5],
  ])("%s", (_, offset, expected) => {
    expect(wrapOffset(offset, PERIOD)).toBe(expected);
  });
});
