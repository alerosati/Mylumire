import { useEffect, useState, useId } from "react";
import {
  ScanFace,
  SlidersHorizontal,
  Undo2,
  SplitSquareHorizontal,
  Check,
  LoaderCircle,
} from "lucide-react";
import type { Shot, Point } from "@/lib/mirror/capture";
import { hairMask } from "@/lib/mirror/hair";
import { useApp } from "@/hooks/use-app";
const names = [
  "studio.hair",
  "studio.brows",
  "studio.lashes",
  "studio.makeup",
  "studio.analysis",
  "studio.edit",
  "studio.intensity",
  "studio.original",
  "studio.clear",
  "studio.hint",
  "studio.preparing",
  "studio.failed",
  "studio.note",
  "studio.compare",
  "studio.retry",
] as const;
const palettes = [
  ["#45261c", "#b25331", "#dbad65", "#8c435e"],
  ["#714c38", "#543527", "#312121", "#231f24"],
  ["#38272b", "#201c26", "#17131a", "#361e44"],
  ["#bf6760", "#c83c62", "#af2736", "#843957"],
];
const shades = [
  "studio.Cocoa",
  "studio.Copper",
  "studio.Honey",
  "studio.Plum",
  "studio.Soft",
  "studio.Brown",
  "studio.Defined",
  "studio.Graphite",
  "studio.Natural",
  "studio.Length",
  "studio.Volume",
  "studio.Violet",
  "studio.Peach",
  "studio.Rose",
  "studio.Cherry",
  "studio.Wine",
] as const;
const art = [
  "M7 33Q2 8 21 5Q40 3 36 33Q33 26 28 22Q23 17 23 11Q20 21 13 23Q10 25 7 33 M18 9Q8 13 9 23 M27 10Q29 18 34 21",
  "M4 20 Q13 10 23 13 L38 20 Q25 17 19 18 Q10 21 4 20Z M8 27 Q19 20 32 26 M18 24 Q21 31 24 24",
  "M4 19Q21 33 38 16 M8 21L5 16 M12 23L10 17 M17 25L16 18 M22 25L23 17 M27 23L30 15 M32 21L36 13 M36 18L40 11",
  "M4 22Q12 18 17 15Q20 14 22 17Q25 14 28 15L39 22Q21 42 4 22Z M4 22Q15 20 22 22Q31 20 39 22 M30 5V12 M26.5 8.5H33.5",
];
export function Tools({
  active,
  choose,
  used = [],
}: {
  active: number | null;
  choose: (i: number) => void;
  used?: number[];
}) {
  const { t } = useApp();
  const l = names.map((k) => t(k));
  return (
    <div className="grid grid-cols-4 gap-1">
      {art.map((d, i) => (
        <button
          key={i}
          className="studio-tool"
          aria-pressed={active === i}
          onClick={() => choose(i)}
        >
          <span>
            <svg
              aria-hidden
              viewBox="0 0 44 44"
              width="38"
              height="38"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={d} />
            </svg>
            {(used[i] ?? -1) >= 0 && (
              <Check
                size={15}
                className="absolute -right-1 bottom-0 rounded-full bg-primary text-white"
              />
            )}
          </span>
          {l[i]}
        </button>
      ))}
    </div>
  );
}
export function LiveTools({
  active,
  choose,
}: {
  active: number | null;
  choose: (i: number | null) => void;
}) {
  const { t } = useApp();
  return (
    <div className="mt-2">
      <Tools active={active} choose={(i) => choose(i === active ? null : i)} />
      <p className="text-center text-xs text-muted-foreground mt-1">{t(names[9])}</p>
    </div>
  );
}
export function useStudio(
  shot: Shot,
  initial: number | null,
  stop: () => void,
  preferred?: number,
) {
  const { t } = useApp(),
    l = names.map((k) => t(k));
  const [lastTool, remember] = useState(initial);
  const [tool, setTool] = useState(initial),
    [looks, setLooks] = useState([-1, -1, -1, -1]),
    [amount, setAmount] = useState([55, 50, 55, 50]),
    [before, setBefore] = useState(false);
  const [mask, setMask] = useState(""),
    [failed, fail] = useState(false);
  const wantsHair = looks[0]! >= 0;
  useEffect(() => {
    if (!wantsHair || mask || failed) return;
    let live = true;
    hairMask(shot.blob)
      .then((m) => {
        if (live) setMask(m);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [shot, wantsHair, mask, failed]);
  function switchTo(i: number | null) {
    stop();
    setBefore(false);
    if (i !== null) remember(i);
    setTool(i);
  }
  const enabled = tool !== null;
  const change = (n: number) => {
    setBefore(false);
    setLooks(looks.map((v, j) => (tool === j ? n : v)));
  };
  const changed = looks.some((v) => v >= 0);
  const tabs = (
    <div className="studio-tabs">
      {[ScanFace, SlidersHorizontal].map((Icon, i) => (
        <button
          key={i}
          aria-pressed={enabled === !!i}
          onClick={() => switchTo(i ? (tool ?? preferred ?? lastTool ?? 0) : null)}
        >
          <Icon size={17} />
          {l[4 + i]}
        </button>
      ))}
    </div>
  );
  const editor = tool !== null && (
    <section className="mt-2 space-y-2">
      <Tools active={tool} choose={switchTo} used={looks} />
      <div className="rounded-3xl bg-card shadow-soft p-3 space-y-2">
        <div className="grid grid-cols-5 gap-1">
          {[-1, 0, 1, 2, 3].map((i) => (
            <button
              key={i}
              className="studio-swatch"
              aria-pressed={looks[tool] === i}
              onClick={() => change(i)}
            >
              <span style={{ backgroundColor: palettes[tool]![i] }}>
                {i === -1 ? (
                  <Undo2 size={16} />
                ) : looks[tool] === i ? (
                  <Check size={16} color="white" />
                ) : null}
              </span>
              {i < 0 ? l[7] : t(shades[tool * 4 + i]!)}
            </button>
          ))}
        </div>
        {wantsHair && !mask && (
          <p role="status" className="text-xs text-center">
            {failed ? (
              <>
                {l[11]}{" "}
                <button className="underline" onClick={() => fail(false)}>
                  {l[14]}
                </button>
              </>
            ) : (
              <>
                <LoaderCircle size={14} className="inline animate-spin" /> {l[10]}
              </>
            )}
          </p>
        )}
        {looks[tool]! >= 0 && (
          <label className="flex gap-2 items-center text-xs">
            {l[6]}
            <input
              className="h-8 min-w-0 flex-1 accent-primary"
              type="range"
              min={0}
              max={100}
              value={amount[tool]}
              onChange={(e) => {
                setBefore(false);
                setAmount(amount.map((v, j) => (tool === j ? Number(e.target.value) : v)));
              }}
            />
            {amount[tool]}%
          </label>
        )}
        <div className="flex justify-between text-sm">
          <button
            className="flex gap-2 items-center px-2 min-h-11 disabled:opacity-40"
            disabled={!changed}
            onClick={() => {
              fail(false);
              setLooks([-1, -1, -1, -1]);
              setBefore(false);
              setAmount([55, 50, 55, 50]);
            }}
          >
            <Undo2 size={15} />
            {l[8]}
          </button>
          <button
            className="flex gap-2 items-center px-4 min-h-11 bg-secondary rounded-full aria-pressed:bg-primary aria-pressed:text-white disabled:opacity-40"
            aria-pressed={before}
            disabled={!changed}
            onClick={() => setBefore(!before)}
          >
            <SplitSquareHorizontal size={16} />
            {before ? l[5] : l[13]}
          </button>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">{l[12]}</p>
    </section>
  );
  const overlay =
    enabled && before ? (
      <span className="absolute top-[10%] left-1/2 -translate-x-1/2 bg-scrim text-white text-xs rounded-full px-3 py-1">
        {l[7]}
      </span>
    ) : (
      enabled &&
      changed &&
      shot.mesh && <Paint mesh={shot.mesh} mask={mask} looks={looks} amount={amount} />
    );
  return { enabled, tabs, editor, overlay };
}

function Paint({
  mesh,
  mask,
  looks,
  amount,
}: {
  mesh: Point[];
  mask: string;
  looks: number[];
  amount: number[];
}) {
  const uid = useId().replace(/:/g, "");
  const at = (id: number) => ({ x: mesh[id]!.x * 300, y: mesh[id]!.y * 400 });
  const path = (ids: number[]) =>
    "M" +
    ids
      .map((id) => {
        const { x, y } = at(id);
        return x + " " + y;
      })
      .join("L");
  const colors = looks.map((v, i) => palettes[i]![v]);
  const opacity = (i: number) => amount[i]! / 100;
  const a = at(33),
    b = at(263),
    span = Math.hypot(a.x - b.x, a.y - b.y),
    dx = (b.x - a.x) / span,
    dy = (b.y - a.y) / span;
  return (
    <div className="absolute inset-0 pointer-events-none">
      {mask && colors[0] && (
        <div
          className="absolute inset-0"
          style={{
            background: colors[0],
            maskImage: "url(" + mask + ")",
            maskSize: "100% 100%",
            WebkitMaskImage: "url(" + mask + ")",
            WebkitMaskSize: "100% 100%",
            opacity: opacity(0) * 0.87,
            mixBlendMode: "soft-light",
          }}
        />
      )}
      {mask && colors[0] && (
        <div
          className="absolute inset-0"
          style={{
            background: colors[0],
            maskImage: "url(" + mask + ")",
            maskSize: "100% 100%",
            WebkitMaskImage: "url(" + mask + ")",
            WebkitMaskSize: "100% 100%",
            opacity: opacity(0) * 0.6,
          }}
        />
      )}
      <svg className="absolute inset-0 size-full" viewBox="0 0 300 400">
        <defs>
          <filter id={uid + "blur"}>
            <feGaussianBlur stdDeviation=".85" />
          </filter>
          <radialGradient id={uid + "rose"}>
            <stop stopColor={colors[3]} />
            <stop offset="1" stopColor={colors[3]} stopOpacity="0" />
          </radialGradient>
        </defs>
        {colors[1] && (
          <g fill={colors[1]} opacity={opacity(1) * 0.77} filter={"url(#" + uid + "blur)"}>
            {[
              [70, 63, 105, 66, 107, 55, 65, 52, 53, 46],
              [300, 293, 334, 296, 336, 285, 295, 282, 283, 276],
            ].map((ids) => (
              <path key={ids[0]} d={path(ids) + "Z"} />
            ))}
          </g>
        )}
        {colors[2] && (
          <g fill={colors[2]} opacity={opacity(2)}>
            {[
              [133, 173, 157, 158, 159, 160, 161, 246, 33],
              [362, 398, 384, 385, 386, 387, 388, 466, 263],
            ].map((ids, i) => (
              <g key={i}>
                <path
                  d={path(ids)}
                  fill="none"
                  stroke={colors[2]}
                  strokeWidth={span * (looks[2] === 2 ? 0.018 : 0.009)}
                  strokeLinecap="round"
                />
                {ids.slice(1).map((id, j) => {
                  const p = at(id),
                    side = (i ? 1 : -1) * (j / 8),
                    len = span * (0.024 + j * 0.004) * (looks[2] === 1 ? 1.55 : 1);
                  return (
                    <path
                      key={id}
                      d={`M${p.x} ${p.y} q${dy * len * 0.7} ${-dx * len * 0.7} ${(dy + dx * side) * len} ${(-dx + dy * side) * len} Q${p.x + dx * side * len} ${p.y - dx * len * 0.35} ${p.x + 0.013 * span} ${p.y}Z`}
                    />
                  );
                })}
              </g>
            ))}
          </g>
        )}
        {colors[3] && (
          <g opacity={opacity(3)}>
            <path
              fillRule="evenodd"
              fill={colors[3]}
              d={
                path([
                  61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181,
                  91, 146,
                ]) +
                "Z" +
                path([
                  78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178,
                  88, 95,
                ]) +
                "Z"
              }
            />
            {[50, 280].map((id) => (
              <ellipse
                key={id}
                cx={at(id).x}
                cy={at(id).y}
                rx={span * 0.24}
                ry={span * 0.15}
                opacity=".65"
                fill={"url(#" + uid + "rose)"}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}
