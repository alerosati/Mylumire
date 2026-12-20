import { it, expect } from "vitest";
import { EXAMPLE_CHECKIN } from "@/lib/demo-data";
import { latestGuide, guidePoints } from "@/lib/mirror/latest";
import type { DiaryEntry } from "@/lib/store";
const base: DiaryEntry = {
  ...EXAMPLE_CHECKIN,
  source: "guided",
  date: "2026-01-01",
  id: "one",
  checklist: [
    { id: "a", zone: "olhos", label: "A", done: false },
    { id: "b", zone: "cabelo_raiz", label: "B", done: true },
  ],
};
it("ignores examples and chooses the latest personal result including the session", () => {
  const example = { ...base, source: "example" as const, date: "2026-04-01" };
  const next = { ...base, date: "2026-02-01", id: "two" };
  const draft = { ...base, date: "2026-03-01", id: "draft" };
  expect(latestGuide([example], null)).toBeUndefined();
  expect(latestGuide([base, example, next], null)).toBe(next);
  expect(latestGuide([next, example], draft)).toBe(draft);
});
it("orders pending care first and completed care last without reordering the diary", () => {
  const points = guidePoints(base);
  expect(points[0]?.zone).toBe("olhos");
  expect(points.at(-1)?.zone).toBe("cabelo_raiz");
  expect(base.hotspots[0]?.zone).toBe("cabelo_raiz");
});
