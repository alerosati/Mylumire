import { FaceLabels } from "./FaceLabels";
import { useMirrorDetails } from "./MirrorDetails";
import { styleGuide } from "@/lib/mirror/style";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BellPlus, Check, RotateCcw, ChevronRight } from "lucide-react";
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
  initialTool,
  shot,
  url,
  retake,
}: {
  initialTool?: number | null;
  shot: Shot;
  url: string;
  retake: () => void;
}) {
  const { t, session, data, locale, setDraftGuide, saveEntry, addReminder } = useApp();
  const navigate = useNavigate();
  const [goal, setGoal] = useState<Goal>("routine");
  const [beard, setBeard] = useState(false);
  const [copy, setCopy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<{ points: SavedHotspot[]; summary: string; ai: boolean } | null>(
    null,
  );
  const [active, setActive] = useState(0);

  const [done, setDone] = useState<string[]>([]);
  const [time, setTime] = useState("08:00");
  const details = useMirrorDetails(plan?.points ?? [], plan?.summary ?? "", false, setActive);
  // O editor visual antigo não faz parte do fluxo de auditoria facial atual.
  const studio = { enabled: false, overlay: null };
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
    details.select(i);
  };
  const guide = () => {
    const points = routine(goal, beard, shot.pins, t, prefs.focus).map((p) => {
      if (!locale.startsWith("pt")) return p;
      const steps = styleGuide(p.zone, goal);
      return { ...p, steps, tip: steps[2]! };
    });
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
  useEffect(() => {
    if (plan)
      setDraftGuide({
        id: "draft",
        date: new Date().toISOString(),
        source: plan.ai ? "analysis" : "guided",
        summary: plan.summary,
        hotspots: plan.points,
        checklist: plan.points
          .slice(0, 3)
          .map((p) => ({ id: p.id, label: p.tip, zone: p.zone, done: done.includes(p.id) })),
      });
  }, [plan, done, setDraftGuide]);
  const save = async () => {
    if (!session || busy) return;
    setBusy(true);
    const entry = saveEntry({
      source: plan?.ai ? "analysis" : "guided",
      summary: plan?.summary || "Check-in facial registrado",
      hotspots: plan?.points ?? [],
      checklist: (plan?.points ?? []).slice(0, 3).map((p) => ({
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
    void navigate({ to: "/evolucao", replace: true });
  };
  return (
    <>
      <figure
        className={
          "mirror-frame relative isolate mx-auto mt-2 aspect-[3/4] w-full max-w-[min(100%,43dvh)] [container-type:inline-size] overflow-hidden " +
          (studio.enabled || !plan ? "vanity-frame" : "vanity-result")
        }
      >
        <img src={url} alt={t("mirror.previewAlt")} className="size-full object-cover" />
        {studio.overlay}
        {!studio.enabled && plan && point && (
          <>
            <figcaption className="absolute left-4 top-4 rounded-full bg-scrim px-3 py-1 text-xs text-white">
              {plan.ai ? "IA" : t("mirror.guided")}{" "}
              {details.selected !== null && (
                <>
                  {" "}
                  · {active + 1}/{plan.points.length}
                </>
              )}
            </figcaption>
            <div className="absolute top-4 right-4 z-30">{details.sound(point)}</div>
            <FaceLabels
              direct
              points={plan.points}
              selected={details.selected}
              select={select}
              guide={shot.guide}
            />
            {details.selected !== null &&
              details.preview(point, active, plan.ai ? point.tip : undefined)}
          </>
        )}{" "}
      </figure>
      {!studio.enabled && (
        <>
          {true && (
            <>
            <label className="mb-2 flex items-start gap-2 px-2 text-xs text-muted-foreground">
              <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={copy} onChange={(e) => setCopy(e.target.checked)} />
              <span>Manter uma cópia desta foto neste aparelho para comparar depois.</span>
            </label>
            <div className="relative z-30 -mt-2 flex gap-2 rounded-full bg-card/95 p-1.5 shadow-soft">
              <Button variant="outline" size="touch" disabled={busy} onClick={retake}>
                {t("mirror.retake")}
              </Button>
              <Button size="touch" className="flex-1" disabled={busy} onClick={save}>
                    Salvar check-in
              </Button>
            </div>
            </>
          )}
          <div className="hidden">
            {details.popup}
            {!plan || !point ? (
              <div className="mt-5 space-y-4">
                <SoftCard className="bg-secondary/60 text-sm leading-relaxed text-muted-foreground">
                  Preparando uma orientação simples para esta foto… A imagem é usada somente nesta
                  tela; ao salvar, guardamos a data e os pontos observados.
                </SoftCard>
              </div>
            ) : (
              <>
                <SoftCard className="mt-4 space-y-3">
                  <p className="font-semibold">{point.title}</p>
                  <p aria-live="polite">{point.tip}</p>
                  <Button variant="secondary" onClick={() => details.open(active)}>
                    {t("checkin.steps")}
                    <ChevronRight />
                  </Button>{" "}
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
                          setDone(
                            e.target.checked ? [...done, p.id] : done.filter((id) => id !== p.id),
                          )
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
                    <small className="mt-1 block text-muted-foreground">
                      {t("mirror.copyNote")}
                    </small>
                  </span>
                </label>
                <Button
                  size="touch"
                  disabled={busy}
                  className="raised-action w-full"
                  onClick={save}
                >
                  <Check />
                  Salvar check-in
                </Button>
              </>
            )}
          </div>
        </>
      )}{" "}
    </>
  );
}
