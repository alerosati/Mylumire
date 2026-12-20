import { useEffect, useState } from "react";
import { Volume2, VolumeX, ChevronRight } from "lucide-react";
import { useApp } from "@/hooks/use-app";

import { Dialog, DialogTitle, DialogDescription, DialogContent } from "@/components/ui/dialog";
import type { SavedHotspot } from "@/lib/store";
import { rankedVoices, styleGuide } from "@/lib/mirror/style";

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
  const storage = "mylumire.voice." + lang;
  const pt = locale.startsWith("pt");
  const labels = pt
    ? [
        "O que observar",
        "Referência de estilo",
        "Experimente",
        "Ver detalhes",
        "Voz do aparelho",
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
    if (!synth || !window.SpeechSynthesisUtterance) return;
    setSupported(true);
    const refresh = () => setVoices(rankedVoices(synth.getVoices(), lang));
    refresh();
    try {
      choose(localStorage.getItem(storage) ?? "");
    } catch {
      choose("");
    }
    synth.addEventListener?.("voiceschanged", refresh);
    return () => {
      synth.removeEventListener?.("voiceschanged", refresh);
      synth.cancel();
    };
  }, [lang, storage]);
  const parts = (p: SavedHotspot) =>
    example && pt ? [...styleGuide(p.zone, "routine"), ...p.steps] : p.steps;
  const read = (p?: SavedHotspot, uri = chosen) => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const msg = new SpeechSynthesisUtterance(
      p
        ? [t(`zone.${p.zone}`), ...new Set([...parts(p), p.tip])].join(". ").replace(/\.{2,}/g, ".")
        : summary,
    );
    msg.lang = lang;
    msg.voice = voices.find((v) => v.voiceURI === uri) ?? voices[0] ?? null;
    msg.rate = data.prefs.tone === "acolhedor" ? 0.93 : 0.98;
    synth.speak(msg);
  };
  const open = (i: number) => {
    setIndex(i);
    onSelect?.(i);
    if (enabled) read(points[i]);
  };
  const current = index === null ? undefined : points[index];
  const sound = (p?: SavedHotspot) => (
    <button
      type="button"
      disabled={!supported}
      aria-pressed={enabled}
      aria-label={!supported ? labels[6] : t(enabled ? "checkin.mute" : "checkin.unmute")}
      className="grid size-11 shrink-0 place-items-center rounded-full border border-white/40 bg-black/55 text-white shadow-sm backdrop-blur-md disabled:opacity-50"
      onClick={() => {
        if (enabled) window.speechSynthesis?.cancel();
        else read(p);
        updatePrefs({ voice: !enabled });
      }}
    >
      {enabled && supported ? <Volume2 size={20} /> : <VolumeX size={20} />}
    </button>
  );
  const popup = (
    <Dialog
      open={!!current}
      onOpenChange={(o) => {
        if (!o) {
          window.speechSynthesis?.cancel();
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
              {labels[4]}
              <select
                className="min-h-11 w-full min-w-0 max-w-full rounded-xl border bg-card px-2 text-sm"
                value={voices.some((v) => v.voiceURI === chosen) ? chosen : ""}
                onChange={(e) => {
                  const uri = e.target.value;
                  choose(uri);
                  try {
                    localStorage.setItem(storage, uri);
                  } catch {
                    /* temporary choice */
                  }
                  if (enabled) read(current, uri);
                }}
              >
                <option value="">{labels[5]}</option>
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
  const preview = (p: SavedHotspot, i: number) => (
    <>
      <svg aria-hidden="true" className="absolute inset-0 size-full pointer-events-none">
        <line
          x1={p.x * 100 + "%"}
          y1={p.y * 100 + "%"}
          x2={p.x > 0.5 ? "24%" : "76%"}
          y2={p.y > 0.65 ? "23%" : "91%"}
          stroke="white"
          strokeOpacity=".8"
          strokeWidth="1.3"
        />
      </svg>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => open(i)}
        style={p.y > 0.65 ? { top: "3.6rem" } : { bottom: ".6rem" }}
        className={
          "absolute z-20 max-w-[48%] flex items-center gap-2 rounded-2xl border border-white/65 bg-white/65 p-3 text-left text-sm text-slate-900 shadow-lg backdrop-blur-lg " +
          (p.x > 0.5 ? "left-2" : "right-2")
        }
      >
        <span className="flex-1">
          <strong className="line-clamp-1">{p.title}</strong>
          <span className="block text-xs">{labels[3]}</span>
        </span>
        <ChevronRight size={18} />
      </button>
    </>
  );
  return { open, sound, popup, preview, read };
}
