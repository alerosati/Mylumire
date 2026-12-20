import { FACE_ZONES, type FaceZone, type AnalysisResponse } from "../analysis-contract";
import type { MessageKey } from "../i18n";
import type { Pins } from "./capture";
import type { SavedHotspot, Focus } from "../store";

export const goals = ["routine", "work", "event", "natural", "rest"] as const;
export type Goal = (typeof goals)[number];
const priorities: Record<Goal, FaceZone[]> = {
  routine: ["testa_zona_t", "bochechas", "labios"],
  work: ["sobrancelhas", "cabelo_raiz", "olhos"],
  event: ["cabelo_raiz", "labios", "sobrancelhas"],
  natural: ["bochechas", "sobrancelhas", "labios"],
  rest: ["olhos", "mandibula", "cilios"],
};
export function routine(
  goal: Goal,
  beard: boolean,
  pins: Pins,
  t: (key: MessageKey) => string,
  focus: Focus[],
): SavedHotspot[] {
  const preferred: FaceZone[] = [];
  if (focus.includes("cabelo")) preferred.push("cabelo_raiz");
  if (focus.includes("sobrancelhas_cilios")) preferred.push("sobrancelhas", "cilios");
  if (focus.includes("pele")) preferred.push("bochechas", "testa_zona_t");
  return [...new Set([priorities[goal][0]!, ...preferred, ...priorities[goal], ...FACE_ZONES])]
    .filter((z) => beard || z !== "barba")
    .map((zone) => ({
      id: zone,
      zone,
      ...pins[zone],
      title: t(`zone.${zone}`),
      tip: t(`tip.${zone}`),
      steps: [t(`tip.${zone}`), t(`step.${zone}`)],
    }));
}
export function mapAnalysis(result: AnalysisResponse, pins: Pins): SavedHotspot[] {
  return result.hotspots.map((h, index) => ({
    id: String(index),
    zone: h.face_zone,
    finding: h.finding,
    ...pins[h.face_zone],
    title: h.title,
    tip: h.quick_tip,
    steps: h.steps,
  }));
}
