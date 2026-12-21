import { useEffect, useState, useRef } from "react";
import { Volume2, VolumeX, ChevronRight } from "lucide-react";
import { useApp } from "@/hooks/use-app";

import { Dialog, DialogTitle, DialogDescription, DialogContent } from "@/components/ui/dialog";
import type { SavedHotspot } from "@/lib/store";
import { rankedVoices, styleGuide } from "@/lib/mirror/style";

import { narration, voicesByLocale } from "@/lib/mirror/lines";
function clipName(p: SavedHotspot | undefined, brief: boolean, example: boolean) {
  if (!p) return example ? "summary" : null;
  if (brief) return p.zone + "-short";
  if (example && ["ex-cabelo", "ex-olhos", "ex-bochechas", "ex-testa"].includes(p.id)) return p.id;
  for (const goal of ["routine", "event", "work", "natural", "rest"] as const) {
    const lines = styleGuide(p.zone, goal);
    if (p.steps.join(" ") === lines.join(" ") && p.tip === lines[2])
      return p.zone + (goal === "routine" ? "" : "-" + goal);
  }
  return null;
}
export function useMirrorDetails(
  points: SavedHotspot[],
  summary: string,
  example = false,
  onSelect?: (i: number) => void,
) {
  const { data, locale, t, updatePrefs } = useApp();
  const enabled = data.prefs.voice;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [chosen, choose] = useState("");
  const [index, setIndex] = useState<number | null>(null);
  const [supported, setSupported] = useState(false);
  const lang = locale === "en" ? "en-US" : locale === "es-419" ? "es-MX" : locale;
  const storage = "mylumire.narration.v1." + lang;
  const player = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const br = lang === "pt-BR";
  const available = voicesByLocale[locale];
  const defaultVoice = available[0][0];
  const stop = () => {
    const a = player.current;
    player.current = null;
    if (a) {
      a.onended = null;
      a.onplaying = null;
      a.onerror = null;
      a.pause();
    }
    window.speechSynthesis?.cancel();
    setPlaying(false);
  };
  const pt = locale.startsWith("pt");
  const labels = pt
    ? [
        "O que observar",
        "Referência de estilo",
        "Experimente",
        "Ver detalhes",
        "Voz do espelho",
        "Automática",
        "Voz indisponível neste navegador",
      ]
    : locale === "en"
      ? [
          "Look for",
          "Style reference",
          "Try this",
          "Details",
          "Device voice",
          "Automatic",
          "Speech unavailable",
        ]
      : [
          "Observa",
          "Referencia de estilo",
          "Prueba",
          "Detalles",
          "Voz del dispositivo",
          "Automática",
          "Voz no disponible",
        ];
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!window.Audio && !synth) return;
    setSupported(true);
    const refresh = () => setVoices(rankedVoices(synth?.getVoices() ?? [], lang));
    refresh();
    try {
      choose(localStorage.getItem(storage) ?? "");
    } catch {
      choose("");
    }
    synth?.addEventListener?.("voiceschanged", refresh);
    return () => {
      synth?.removeEventListener?.("voiceschanged", refresh);
      stop();
    };
  }, [lang, storage, br]);
  const parts = (p: SavedHotspot) =>
    example && pt ? [...styleGuide(p.zone, "routine"), ...p.steps] : p.steps;
  const [selected, setSelected] = useState<number | null>(null);
  const comment = (p: SavedHotspot) =>
    narration(p, locale, data.prefs.tone, chosen, data.prefs.identity?.address).line;
  const select = (i: number) => {
    setSelected(i);
    onSelect?.(i);
    if (enabled) read(points[i], chosen, true);
  };
  const read = (p?: SavedHotspot, uri = chosen, brief = false) => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    stop();
    const native = () => {
      if (!synth || !window.SpeechSynthesisUtterance) return;
      const msg = new SpeechSynthesisUtterance(
        p
          ? [t(`zone.${p.zone}`), ...(brief ? [comment(p)] : new Set([...parts(p), p.tip]))]
              .join(". ")
              .replace(/\.{2,}/g, ".")
          : summary,
      );
      msg.lang = lang;
      msg.voice = voices.find((v) => v.voiceURI === uri) ?? voices[0] ?? null;
      msg.rate = data.prefs.tone === "acolhedor" ? 0.93 : 0.98;
      synth.speak(msg);
    };
    const voice = uri || defaultVoice;
    const clip =
      br && (voice === "pf_dora" || voice === "pm_alex") ? clipName(p, brief, example) : null;
    const url =
      p && brief
        ? narration(p, locale, data.prefs.tone, voice, data.prefs.identity?.address).url
        : clip
          ? "/voices/v1/" + voice + "/" + clip + ".mp3"
          : null;
    if (!url || !window.Audio) return native();
    const a = new Audio(url);
    player.current = a;
    a.onplaying = () => {
      if (player.current === a) setPlaying(true);
    };
    a.onended = () => {
      if (player.current === a) {
        player.current = null;
        setPlaying(false);
      }
    };
    const fallback = () => {
      if (player.current === a) {
        player.current = null;
        setPlaying(false);
        native();
      }
    };
    a.onerror = fallback;
    void a.play().catch(fallback);
  };
  const open = (i: number) => {
    setIndex(i);
    setSelected(i);
    onSelect?.(i);
    if (enabled && selected !== i) read(points[i], chosen, true);
  };
  const current = index === null ? undefined : points[index];
  const sound = (p?: SavedHotspot) => (
    <button
      type="button"
      disabled={!supported}
      aria-pressed={enabled}
      aria-label={!supported ? labels[6] : t(enabled ? "checkin.mute" : "checkin.unmute")}
      className="mirror-sound grid size-11 shrink-0 place-items-center rounded-full border border-white/40 bg-black/55 text-white shadow-sm backdrop-blur-md disabled:opacity-50"
      onClick={() => {
        if (enabled) stop();
        else if (p || selected !== null) read(p ?? points[selected!], chosen, true);
        updatePrefs({ voice: !enabled });
      }}
    >
      {enabled && supported ? (
        playing ? (
          <span aria-hidden className="voice-wave">
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : (
          <Volume2 size={20} />
        )
      ) : (
        <VolumeX size={20} />
      )}
    </button>
  );
  const pickVoice = (uri: string) => {
    choose(uri);
    try {
      localStorage.setItem(storage, uri);
    } catch {
      /* temporary choice */
    }
  };
  const voicePicker = (p?: SavedHotspot) =>
    p ? (
      <div
        role="group"
        aria-label={t("voice.picker")}
        className="my-4 flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-primary/15 bg-gradient-to-r from-secondary to-card px-4 py-2"
      >
        <span className="text-sm font-semibold">{t("voice.picker")}</span>
        <div className="flex gap-1">
          {available.map(([v, name]) => (
            <button
              type="button"
              key={v}
              aria-pressed={(chosen || defaultVoice) === v}
              onClick={() => {
                pickVoice(v);
                if (enabled) read(p, v, true);
              }}
              className="min-h-11 rounded-full px-4 text-sm font-semibold text-primary transition-colors aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:shadow-sm"
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    ) : null;
  const popup = (
    <Dialog
      open={!!current}
      onOpenChange={(o) => {
        if (!o) {
          stop();
          setIndex(null);
        }
      }}
    >
      {current && (
        <DialogContent className="max-h-[86dvh] w-[94vw] max-w-md gap-3 overflow-y-auto rounded-[1.75rem] border-white/70 bg-card/90 p-5 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3 pr-7">
            {sound(current)}
            <div>
              <DialogTitle>{t(`zone.${current.zone}`)}</DialogTitle>
              <DialogDescription>{example ? t("checkin.exampleLabel") : summary}</DialogDescription>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {points.map((p, i) => (
              <button
                type="button"
                key={p.id}
                aria-pressed={i === index}
                className="min-h-10 rounded-full bg-secondary px-3 text-xs font-medium aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                onClick={() => open(i)}
              >
                {t(`zone.${p.zone}`)}
              </button>
            ))}
          </div>
          <div className="space-y-2 rounded-2xl bg-secondary p-3 text-sm">
            <p>{comment(current)}</p>
            {enabled && supported && (
              <button className="min-h-10 font-semibold text-primary" onClick={() => read(current)}>
                {t("voice.full")}
              </button>
            )}
          </div>
          <div aria-live="polite" className="space-y-3 text-sm leading-relaxed">
            {parts(current).map((line, i) => (
              <div key={i}>
                {i < 3 && parts(current).length >= 3 && (
                  <h3 className="font-semibold text-primary">{labels[i]}</h3>
                )}
                <p>{line}</p>
              </div>
            ))}
            {!parts(current).includes(current.tip) && (
              <p className="rounded-2xl bg-secondary p-3">{current.tip}</p>
            )}
          </div>
          {supported ? (
            <label className="grid gap-1 text-xs">
              {t("voice.picker")}
              <select
                className="min-h-11 w-full min-w-0 max-w-full rounded-xl border bg-card px-2 text-sm"
                value={
                  voices.some((v) => v.voiceURI === chosen) ||
                  chosen === "device" ||
                  available.some(([id]) => id === chosen)
                    ? chosen
                    : defaultVoice
                }
                onChange={(e) => {
                  const uri = e.target.value;
                  pickVoice(uri);
                  if (enabled) read(current, uri, true);
                }}
              >
                {available.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name} · Mylumire
                  </option>
                ))}
                <option value="device">{t("voice.auto")}</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p>{labels[6]}</p>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
  const preview = (p: SavedHotspot, i: number, tip?: string) => (
    <>
      <svg aria-hidden="true" className="absolute inset-0 size-full pointer-events-none">
        <line
          x1={p.x * 100 + "%"}
          y1={p.y * 100 + "%"}
          x2={p.x > 0.5 ? "24%" : "76%"}
          y2={"90%"}
          stroke="white"
          strokeOpacity=".8"
          strokeWidth="1.3"
        />
      </svg>
      <div
        key={p.id}
        style={{ bottom: "1rem" }}
        className={
          "mirror-note absolute z-20 w-[min(85%,17rem)] flex items-center gap-2 rounded-2xl border border-white/65 bg-white/75 py-2 pl-3 pr-1 text-left text-sm text-slate-900 shadow-lg backdrop-blur-lg " +
          (p.x > 0.5 ? "left-2" : "right-2")
        }
      >
        <span aria-live="polite" className="flex-1">
          <strong className="block">{t(`zone.${p.zone}`)}</strong>
          <span className="block text-xs leading-snug">
            {tip ?? (!example && !p.finding ? t(`quick.${p.zone}`) : comment(p))}
          </span>
        </span>
        <button
          type="button"
          aria-label={labels[3]}
          title={labels[3]}
          aria-haspopup="dialog"
          onClick={() => open(i)}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-white/60 text-primary shadow-sm focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ChevronRight size={21} aria-hidden />
        </button>
      </div>
    </>
  );
  return { stop, open, select, selected, sound, popup, preview, voicePicker };
}
