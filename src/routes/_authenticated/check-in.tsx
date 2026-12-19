import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronDown, Volume2, VolumeX, Square } from "lucide-react";
import { toast } from "sonner";
import portrait from "@/assets/exemplo-retrato.webp.asset.json";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useApp } from "@/hooks/use-app";
import { EXAMPLE_CHECKIN, EXAMPLE_IMAGE_ASPECT, ZONE_LABELS, type ExampleHotspot } from "@/lib/demo-data";
import { pageHead } from "@/lib/head";
import type { Locale } from "@/lib/i18n";
import { projectPoint } from "@/lib/mirror/hotspots";

export const Route = createFileRoute("/_authenticated/check-in")({
  head: () => pageHead("Check-in de hoje", "Toque nos pontos do rosto e escolha pequenos cuidados de até dois minutos."),
  component: CheckIn,
});

const SPEECH_LANG: Record<Locale, string> = { "pt-BR": "pt-BR", "pt-PT": "pt-PT", en: "en-US", "es-ES": "es-ES", "es-419": "es-MX" };

function CheckIn() {
  const { t, data, locale, updatePrefs, saveEntry } = useApp();
  const navigate = useNavigate();
  const [active, setActive] = useState<ExampleHotspot | null>(null);
  const [showSteps, setShowSteps] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [speaking, setSpeaking] = useState(false);
  const voiceOn = data.prefs.voice;

  const stopSpeech = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  };
  useEffect(() => () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const listen = () => {
    if (!("speechSynthesis" in window) || !voiceOn) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(EXAMPLE_CHECKIN.summary);
    u.lang = SPEECH_LANG[locale];
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const toggleVoice = () => {
    if (voiceOn) stopSpeech();
    updatePrefs({ voice: !voiceOn });
  };

  const save = () => {
    stopSpeech();
    saveEntry({
      source: "example",
      summary: EXAMPLE_CHECKIN.summary,
      hotspots: EXAMPLE_CHECKIN.hotspots.map(({ observation: _observation, ...h }) => h),
      checklist: EXAMPLE_CHECKIN.checklist.map((c) => ({ ...c, done: done[c.id] === true })),
    });
    toast.success(t("checkin.saved"));
    void navigate({ to: "/dashboard" });
  };

  return (
    <Screen>
      <header className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon-touch" className="-ml-2" aria-label={t("common.back")}>
          <Link to="/espelho"><ArrowLeft aria-hidden /></Link>
        </Button>
        <h1 className="text-xl font-semibold">{t("checkin.title")}</h1>
      </header>

      <figure className="relative mt-3 [container-type:inline-size] aspect-[3/4] w-full overflow-hidden rounded-[2rem] bg-secondary shadow-soft">
        <img src={portrait.url} alt={t("checkin.portraitAlt")} width={900} height={1200} fetchPriority="high" className="size-full object-cover" />
        <figcaption className="absolute left-3 top-3 rounded-full bg-scrim px-3 py-1.5 text-xs font-semibold text-on-photo backdrop-blur-sm">
          {t("checkin.exampleLabel")}
        </figcaption>
        <svg viewBox="0 0 300 400" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" fill="none" stroke="white" strokeLinecap="round">
          <path opacity=".85" strokeWidth="1.2" d="M59 100V78Q59 67 70 67H92 M208 67H230Q241 67 241 78V100 M59 242V264Q59 275 70 275H92 M208 275H230Q241 275 241 264V242" />
          <path opacity=".49" d="M150 79C106 79 81 112 83 162C85 215 121 263 150 263S215 215 217 162C219 112 194 79 150 79Z M150 144V204 M130 199Q150 192 170 199" />
        </svg>
        {EXAMPLE_CHECKIN.hotspots.map((h) => {
          const pos = projectPoint(h, { imageAspect: EXAMPLE_IMAGE_ASPECT, boxAspect: 3 / 4 });
          if (!pos.visible) return null;
          const left = pos.left < 50;
          const label = t(h.zone === "olhos" ? "pin.eyes" : h.zone === "bochechas" ? "pin.cheek" : "pin.forehead");
          return (
            <button
              key={h.id}
              type="button"
              aria-label={label + " – " + h.title}
              aria-haspopup="dialog"
              onClick={() => { setActive(h); setShowSteps(false); }}
              className="glass-pin"
              data-side={left ? "left" : "right"}
              style={{ top: pos.top + "%", [left ? "right" : "left"]: "calc(" + (left ? 100 - pos.left : pos.left) + "% - 11px)" }}
            >
              <span className="pulse-dot grid size-[22px] shrink-0 place-items-center rounded-full border border-white/60 bg-white/35 shadow-md">
                <span className="size-2.5 rounded-full bg-white" />
              </span>
              <span className="pin-line" />
              <span className="pin-label">{label}</span>
            </button>
          );
        })}
      </figure>
      <p className="mt-2 text-center text-xs text-muted-foreground">{t("checkin.exampleNote")} {t("checkin.tapHint")}</p>

      <SoftCard className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t("checkin.summary")}</h2>
          <div className="flex items-center gap-1">
            {voiceOn ? (
              <Button variant="secondary" size="touch" className="h-11 px-4 text-sm" onClick={speaking ? stopSpeech : listen}>
                {speaking ? <Square aria-hidden /> : <Volume2 aria-hidden />}
                {speaking ? t("checkin.stop") : t("checkin.listen")}
              </Button>
            ) : null}
            <Button variant="ghost" size="icon-touch" aria-pressed={!voiceOn} aria-label={voiceOn ? t("checkin.mute") : t("checkin.unmute")} onClick={toggleVoice}>
              {voiceOn ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
            </Button>
          </div>
        </div>
        <p className="mt-2 leading-relaxed">{EXAMPLE_CHECKIN.summary}</p>
      </SoftCard>

      <SoftCard className="mt-4">
        <h2 className="text-lg font-semibold">{t("checkin.checklist")}</h2>
        <ul className="mt-2">
          {EXAMPLE_CHECKIN.checklist.map((c) => (
            <li key={c.id}>
              <label htmlFor={c.id} className="flex min-h-12 cursor-pointer items-center gap-3 py-1">
                <Checkbox id={c.id} className="size-6" checked={done[c.id] === true} onCheckedChange={(v) => setDone((d) => ({ ...d, [c.id]: v === true }))} />
                <span className={done[c.id] ? "text-muted-foreground line-through" : ""}>{c.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </SoftCard>

      <div className="sticky z-20 mt-5 flex gap-3 rounded-full bg-background/90 p-1.5 backdrop-blur-md" style={{ bottom: "calc(4.75rem + env(safe-area-inset-bottom))" }}>
        <Button asChild variant="outline" size="touch">
          <Link to="/espelho">{t("checkin.redo")}</Link>
        </Button>
        <Button size="touch" className="flex-1" onClick={save}>{t("checkin.save")}</Button>
      </div>

      <Drawer open={active !== null} onOpenChange={(o) => { if (!o) setActive(null); }}>
        <DrawerContent className="mx-auto max-h-[82dvh] max-w-md overflow-y-auto rounded-t-3xl border-white/70 bg-card/90 backdrop-blur-xl">
          {active ? (
            <div className="px-5 pb-8" style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom))" }}>
              <DrawerHeader className="px-0 text-left">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{ZONE_LABELS[active.zone]}</p>
                <DrawerTitle className="font-display text-xl">{active.title}</DrawerTitle>
                <DrawerDescription className="text-base text-muted-foreground">{active.observation}</DrawerDescription>
              </DrawerHeader>
              <div className="rounded-2xl bg-secondary p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-secondary-foreground/80">{t("checkin.tip")}</p>
                <p className="mt-1 font-medium text-secondary-foreground">{active.tip}</p>
              </div>
              {showSteps ? (
                <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed">
                  {active.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
              ) : (
                <Button size="touch" className="mt-4 w-full" onClick={() => setShowSteps(true)}>
                  {t("checkin.steps")}
                  <ChevronDown aria-hidden />
                </Button>
              )}
            </div>
          ) : null}
        </DrawerContent>
      </Drawer>
    </Screen>
  );
}
