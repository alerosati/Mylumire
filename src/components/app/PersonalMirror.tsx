import { useState, useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BellPlus, Check, RotateCcw, Volume2, VolumeX, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/hooks/use-app";
import { getSupabase } from "@/lib/supabase";
import { integrations } from "@/lib/config";
import { analysisRequestSchema, analysisResponseSchema } from "@/lib/analysis-contract";
import type { Shot } from "@/lib/mirror/capture";
import { goals, routine, mapAnalysis, type Goal } from "@/lib/mirror/routine";
import { devicePhoto } from "@/lib/mirror/photos";
import type { SavedHotspot } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { SoftCard } from "./Screen";

export function PersonalMirror({
  shot,
  url,
  retake,
}: {
  shot: Shot;
  url: string;
  retake: () => void;
}) {
  const { t, session, data, locale, saveEntry, addReminder, updatePrefs } = useApp();
  const navigate = useNavigate();
  const [goal, setGoal] = useState<Goal>("routine");
  const [beard, setBeard] = useState(false);
  const [copy, setCopy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<{ points: SavedHotspot[]; summary: string; ai: boolean } | null>(
    null,
  );
  const [active, setActive] = useState(0);
  const [steps, setSteps] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const [time, setTime] = useState("08:00");
  const [speaking, setSpeaking] = useState(false);
  const live = useRef(true);
  const { prefs } = data;
  const point = plan?.points[active];
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      window.speechSynthesis?.cancel();
    };
  }, []);
  const select = (i: number) => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    setActive(i);
    setSteps(false);
  };
  const listen = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!point || !window.speechSynthesis) return;
    const msg = new SpeechSynthesisUtterance(point.steps.join(". "));
    msg.lang = locale === "en" ? "en-US" : locale;
    msg.rate = prefs.tone === "acolhedor" ? 0.88 : prefs.tone === "bem_humorado" ? 1.06 : 1;
    msg.onend = msg.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(msg);
  };
  const guide = () => {
    const points = routine(goal, beard, shot.pins, t, prefs.focus);
    setPlan({
      points,
      summary:
        t("mirror.guided") +
        " · " +
        t(`mirror.${goal}`) +
        " — " +
        points
          .slice(0, 3)
          .map((p) => p.title)
          .join(", "),
      ai: false,
    });
  };
  const analyze = async () => {
    if (busy || !integrations.analysis) return;
    setBusy(true);
    try {
      const db = getSupabase();
      if (!db) throw Error();
      const bytes = new Uint8Array(await shot.blob.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 16384)
        binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
      const body = analysisRequestSchema.parse({
        image_base64: btoa(binary),
        mime_type: shot.blob.type,
        locale,
        focus: prefs.focus,
        skin_type: prefs.skinType,
        tone: prefs.tone,
        style_intent: [t(`mirror.${goal}`), beard ? t("mirror.barba") : "", prefs.intent]
          .join(" ")
          .slice(0, 200),
      });
      if (!live.current) return;
      const { data: result, error } = await db.functions.invoke("analyze-mirror", { body });
      if (!live.current) return;
      if (error) throw Error(error.context?.status === 402 ? "quota" : "failure");
      const parsed = analysisResponseSchema.parse(result);
      setPlan({
        points: mapAnalysis(parsed, shot.pins),
        summary: parsed.overall_summary,
        ai: true,
      });
    } catch (e) {
      if (live.current)
        toast.error(
          t(e instanceof Error && e.message === "quota" ? "mirror.empty" : "mirror.failed"),
        );
    } finally {
      if (live.current) setBusy(false);
    }
  };
  const save = async () => {
    if (!session || !plan || busy) return;
    setBusy(true);
    const entry = saveEntry({
      source: plan.ai ? "analysis" : "guided",
      summary: plan.summary,
      hotspots: plan.points,
      checklist: plan.points.slice(0, 3).map((p) => ({
        id: p.id,
        zone: p.zone,
        label: p.tip.slice(0, 120),
        done: done.includes(p.id),
      })),
    });
    let copied = true;
    if (copy)
      try {
        await devicePhoto(session.userId, entry.id, shot.blob);
      } catch {
        copied = false;
      }
    if (!live.current) return;
    if (copied) toast.success(t("checkin.saved"));
    else toast.warning(t("mirror.noCopy"));
    void navigate({ to: "/dashboard", replace: true });
  };
  return (
    <>
      <figure className="mirror-frame relative mx-auto mt-3 aspect-[3/4] w-full max-w-[46dvh] overflow-hidden rounded-[2rem]">
        <img src={url} alt={t("mirror.previewAlt")} className="size-full object-cover" />
        {plan && point && (
          <>
            <figcaption className="absolute left-4 top-4 rounded-full bg-scrim px-3 py-1 text-xs text-white">
              {plan.ai ? "IA" : t("mirror.guided")} · {active + 1}/{plan.points.length}
            </figcaption>
            {plan.points.map((p, i) => (
              <button
                key={p.id}
                onClick={() => select(i)}
                aria-pressed={i === active}
                aria-label={t(`zone.${p.zone}`)}
                className={
                  "absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full " +
                  (i === active ? "z-10" : "")
                }
                style={{ left: p.x * 100 + "%", top: p.y * 100 + "%" }}
              >
                <span
                  className={
                    i === active
                      ? "pulse-dot size-5 rounded-full border-[3px] border-white bg-primary shadow-md"
                      : "size-3 rounded-full bg-white shadow-[0_0_0_5px_#ffffff55,0_1px_6px_#0008]"
                  }
                />
              </button>
            ))}
            <div
              className={
                "absolute inset-x-3 rounded-2xl border border-white/65 bg-white/80 p-3 text-sm leading-snug text-foreground shadow-lg backdrop-blur-md " +
                (point.y > 0.65 ? "top-14" : "bottom-3")
              }
            >
              <strong className="block">{point.title}</strong>
              <span className="line-clamp-3">{point.tip}</span>
            </div>
          </>
        )}
      </figure>
      {!plan || !point ? (
        <div className="mt-5 space-y-4">
          <fieldset>
            <legend className="font-display text-lg font-semibold">{t("mirror.intent")}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {goals.map((g) => (
                <Button
                  key={g}
                  className="care-choice min-h-11 rounded-full"
                  aria-pressed={g === goal}
                  variant={g === goal ? "default" : "outline"}
                  onClick={() => setGoal(g)}
                >
                  {t(`mirror.${g}`)}
                </Button>
              ))}
            </div>
          </fieldset>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={beard}
              onChange={(e) => setBeard(e.target.checked)}
            />
            {t("mirror.barba")}
          </label>
          <Button size="touch" className="raised-action w-full" disabled={busy} onClick={guide}>
            {t("mirror.guide")}
          </Button>
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            {t("mirror.private")}
          </p>
          {integrations.analysis && (
            <>
              <p className="text-sm">{t("mirror.aiNotice")}</p>
              <Button size="touch" disabled={busy} className="w-full" onClick={analyze}>
                {busy ? t("mirror.checking") : t("mirror.ai")}
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between">
            <h2 className="font-semibold">{t("mirror.regions")}</h2>
            <Button
              size="icon-touch"
              variant="ghost"
              aria-label={t(prefs.voice ? "checkin.mute" : "checkin.unmute")}
              onClick={() => {
                window.speechSynthesis?.cancel();
                setSpeaking(false);
                updatePrefs({ voice: !prefs.voice });
              }}
            >
              {prefs.voice ? <Volume2 /> : <VolumeX />}
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {plan.points.map((p, i) => (
              <Button
                className="min-h-11 rounded-full px-3"
                key={p.id}
                aria-pressed={i === active}
                variant={i === active ? "default" : "secondary"}
                onClick={() => select(i)}
              >
                {t(`zone.${p.zone}`)}
              </Button>
            ))}
          </div>
          <SoftCard className="mt-4 space-y-3">
            <p className="font-semibold">{point.title}</p>
            <p aria-live="polite">{point.tip}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" aria-expanded={steps} onClick={() => setSteps(!steps)}>
                {t("checkin.steps")} <ChevronDown />
              </Button>
              {prefs.voice && typeof speechSynthesis !== "undefined" && (
                <Button variant="ghost" onClick={listen}>
                  {speaking ? t("checkin.stop") : t("checkin.listen")}
                </Button>
              )}
            </div>
            {steps && (
              <ol className="list-decimal space-y-2 pl-5">
                {point.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t pt-3">
              <input
                className="min-h-11 rounded-xl bg-muted px-2"
                aria-label={t("diary.reminderTime")}
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
              <Button
                variant="outline"
                disabled={!time}
                onClick={() => {
                  addReminder(point.tip, time);
                  toast.success(t("mirror.reminded"));
                }}
              >
                <BellPlus />
                {t("mirror.remind")}
              </Button>
            </div>
          </SoftCard>
          <SoftCard className="mt-4">
            <h2 className="font-semibold">{t("checkin.checklist")}</h2>
            {plan.points.slice(0, 3).map((p) => (
              <label key={p.id} className="flex min-h-12 items-center gap-3 py-2 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-primary"
                  checked={done.includes(p.id)}
                  onChange={(e) =>
                    setDone(e.target.checked ? [...done, p.id] : done.filter((id) => id !== p.id))
                  }
                />
                {p.tip}
              </label>
            ))}
          </SoftCard>
          <label className="my-4 flex gap-3 text-sm">
            <input
              className="size-5 shrink-0 accent-primary"
              type="checkbox"
              checked={copy}
              onChange={(e) => setCopy(e.target.checked)}
            />
            <span>
              {t("mirror.copy")}
              <small className="mt-1 block text-muted-foreground">{t("mirror.copyNote")}</small>
            </span>
          </label>
          <Button size="touch" disabled={busy} className="raised-action w-full" onClick={save}>
            <Check />
            {t("checkin.save")}
          </Button>
        </>
      )}
      <Button variant="ghost" size="touch" disabled={busy} className="mt-3 w-full" onClick={retake}>
        <RotateCcw />
        {t("mirror.retake")}
      </Button>
    </>
  );
}
