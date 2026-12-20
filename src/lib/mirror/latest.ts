import type { DiaryEntry } from "../store";
export function latestGuide(entries: DiaryEntry[], draft: DiaryEntry | null) {
  return [...(draft ? [draft] : []), ...entries]
    .filter((e) => e.source !== "example" && e.hotspots.length)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
}
export function guidePoints(entry?: DiaryEntry) {
  const rank = (zone: string) => {
    const item = entry?.checklist.find((c) => c.zone === zone);
    return !item ? 1 : item.done ? 2 : 0;
  };
  return [...(entry?.hotspots ?? [])].sort((a, b) => rank(a.zone) - rank(b.zone));
}
