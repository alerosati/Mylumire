import type { SavedHotspot } from "@/lib/store";
import { useApp } from "@/hooks/use-app";

export function FaceLabels({
  points,
  selected,
  guide,
  select,
  direct = false,
}: {
  points: SavedHotspot[];
  direct?: boolean;
  selected: number | null;
  guide: string | undefined;
  select: (i: number) => void;
}) {
  const { t } = useApp();
  const focus = selected === null ? undefined : points[selected];
  const picks = [
    ...new Set(
      [
        focus,
        ...["cabelo_raiz", "testa_zona_t", "olhos", "bochechas"].map((z) =>
          points.find((p) => p.zone === z),
        ),
        ...points,
      ].filter((p): p is SavedHotspot => !!p),
    ),
  ].slice(0, 4);
  const columns: [SavedHotspot[], SavedHotspot[]] = [[], []];
  for (const p of picks) {
    const left =
      p.zone === "cabelo_raiz" ||
      p.zone === "olhos" ||
      (!["testa_zona_t", "bochechas"].includes(p.zone) && p.x < 0.5);
    const side = left ? 0 : 1;
    (columns[side].length < 2 ? columns[side] : columns[left ? 1 : 0]).push(p);
  }
  return (
    <>
      <svg
        viewBox="0 0 300 400"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
        fill="none"
        stroke="white"
        strokeLinecap="round"
      >
        <path
          opacity=".85"
          strokeWidth="1.2"
          d="M59 100V78Q59 67 70 67H92 M208 67H230Q241 67 241 78V100 M59 242V264Q59 275 70 275H92 M208 275H230Q241 275 241 264V242"
        />
        <path opacity=".46" d={guide} />
      </svg>
      {columns.map((items, col) => {
        let last = 0;
        return items
          .sort((a, b) => a.y - b.y)
          .map((p, row) => {
            const left = col === 0,
              i = points.indexOf(p);
            const y = (last = Math.min(row ? 0.74 : 0.595, Math.max(0.19, p.y, last + 0.145)));
            const label = direct
              ? t(`zone.${p.zone}`)
              : p.zone === "olhos"
                ? t("pin.eyes")
                : p.zone === "bochechas"
                  ? t("pin.cheek")
                  : p.zone === "testa_zona_t"
                    ? t("pin.forehead")
                    : t(`zone.${p.zone}`);
            const edge = left
              ? Math.max(0.315, Math.min(0.43, p.x - 0.065))
              : Math.min(0.685, Math.max(0.57, p.x + 0.065));
            return (
              <div key={p.id} className="mirror-label">
                <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
                  <line
                    x1={p.x * 100 + "%"}
                    y1={p.y * 100 + "%"}
                    x2={edge * 100 + "%"}
                    y2={y * 100 + "%"}
                    stroke="white"
                    strokeWidth="1.2"
                  />
                </svg>
                <button
                  type="button"
                  aria-label={t(`zone.${p.zone}`)}
                  aria-pressed={i === selected}
                  onClick={() => select(i)}
                  className="absolute z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
                  style={{ left: p.x * 100 + "%", top: p.y * 100 + "%" }}
                >
                  <span className="pulse-dot grid size-[22px] place-items-center rounded-full border border-white/60 bg-white/35 shadow-md">
                    <span
                      className={
                        i === selected
                          ? "size-3.5 rounded-full border-2 border-white bg-primary"
                          : "size-2.5 rounded-full bg-white"
                      }
                    />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => select(i)}
                  aria-pressed={i === selected}
                  className="pin-label absolute -translate-y-1/2"
                  style={{
                    top: y * 100 + "%",
                    [left ? "right" : "left"]: (left ? 1 - edge : edge) * 100 + "%",
                  }}
                >
                  {label}
                </button>
              </div>
            );
          });
      })}
    </>
  );
}
