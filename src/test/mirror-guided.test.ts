import { expect, it } from "vitest";
import { stableFrame, type Pins } from "@/lib/mirror/capture";
import { routine, goals } from "@/lib/mirror/routine";
import { FACE_ZONES } from "@/lib/analysis-contract";

it("requires continuous stability after motion, loss or a stalled camera", () => {
  const ready = stableFrame();
  const box = { cx: 0.5, cy: 0.5, h: 0.55, w: 0.4 };
  expect([0, 200, 400, 599, 600].map((n) => ready(box, n))).toEqual([
    false,
    false,
    false,
    false,
    true,
  ]);
  expect(ready({ ...box, cx: 0.56 }, 800)).toBe(false);
  expect(ready(null, 900)).toBe(false);
  expect(ready(box, 1000)).toBe(false);
  expect(ready(box, 1700)).toBe(false);
});
it.each(goals)("uses only the chosen regions and landmark positions for %s", (goal) => {
  const pins = Object.fromEntries(FACE_ZONES.map((z, i) => [z, { x: i / 10, y: 0.4 }])) as Pins;
  const make = (beard: boolean) => routine(goal, beard, pins, (k) => k, ["pele", "cabelo"]);
  expect(make(false).some((p) => p.zone === "barba")).toBe(false);
  expect(new Set(make(true).map((p) => p.zone)).size).toBe(10);
  for (const p of make(true)) expect(p).toMatchObject(pins[p.zone]);
});
