import { expect, it, vi } from "vitest";
import { colorForScore } from "../src/lib/badge";
import { THEMES } from "../src/lib/tokens";

vi.mock("webextension-polyfill", () => ({ default: {} }));

it("keeps the toolbar badge red for an unsafe score", () => {
  expect(colorForScore(10)).toBe(THEMES.light.danger);
  expect(colorForScore(7)).toBe(THEMES.dark.severity.medium);
});
