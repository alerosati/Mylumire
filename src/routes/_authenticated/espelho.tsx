import { BackButton } from "@/components/app/BackButton";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Check, CircleDashed, RotateCcw, ShieldCheck, WifiOff } from "lucide-react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useApp } from "@/hooks/use-app";
import { pageHead } from "@/lib/head";
import type { MessageKey } from "@/lib/i18n";
import { loadFaceLandmarker } from "@/lib/mirror/face";
import { coverCrop, fitWithin } from "@/lib/mirror/hotspots";
import { evaluateQuality, measurePixels, type FaceBox } from "@/lib/mirror/quality";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/espelho")({
  head: () => pageHead("Espelho", "Enquadre o rosto, confira a luz e faça o seu check-in de autocuidado."),
  component: EspelhoPage,
});

const FRAME_ASPECT = 3 / 4;
const MAX_SIDE = 768;

type Phase = "starting" | "model" | "live" | "preview" | "error";
type CameraError = "denied" | "unavailable" | "model";
type Light = "off" | "5200" | "4500";
type Quality = ReturnType<typeof evaluateQuality>;

function EspelhoPage() {
  const { data, t, updatePrefs } = useApp();
  if (!data.prefs.cameraConsentAt) {
    return (
      <Screen>
        <div className="flex items-center gap-3"><BackButton fallback="/perfil" /><h1 className="text-2xl font-semibold">{t("mirror.title")}</h1></div>
        <SoftCard className="mt-6">
          <ShieldCheck className="size-8 text-brand" aria-hidden />
          <h2 className="mt-3 text-lg font-semibold">{t("mirror.consentTitle")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("onb.selfieText")}</p>
          <Button size="touch" className="mt-5 w-full" onClick={() => updatePrefs({ cameraConsentAt: new Date().toISOString() })}>
            <Camera aria-hidden />
            {t("mirror.consentCta")}
          </Button>
          <Button asChild variant="ghost" size="touch" className="mt-2 w-full">
            <Link to="/check-in">{t("mirror.example")}</Link>
          </Button>
        </SoftCard>
      </Screen>
    );
  }
  return <MirrorCamera />;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function MirrorCamera() {
  const { t } = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const shotRef = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>("starting");
  const [error, setError] = useState<CameraError | null>(null);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [light, setLight] = useState<Light>("off");
  const [shotUrl, setShotUrl] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  // A foto existe só em memória: a URL temporária é revogada ao refazer e ao sair.
  const discardShot = useCallback(() => {
    if (shotRef.current) URL.revokeObjectURL(shotRef.current);
    shotRef.current = null;
    setShotUrl(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    setPhase("starting");
    setError(null);
    setQuality(null);

    const fail = (kind: CameraError) => {
      if (cancelled) return;
      stopCamera();
      setError(kind);
      setPhase("error");
    };

    void (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return fail("unavailable");
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } },
          audio: false,
        });
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        return fail(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable");
      }
      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return fail("unavailable");
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      if (cancelled) return;
      setPhase("model");

      let landmarker: Awaited<ReturnType<typeof loadFaceLandmarker>>;
      try {
        landmarker = await loadFaceLandmarker();
      } catch {
        return fail("model");
      }
      if (cancelled) return;
      setPhase("live");

      const probe = document.createElement("canvas");
      probe.width = 180;
      probe.height = 240;
      const ctx = probe.getContext("2d", { willReadFrequently: true });

      timer = window.setInterval(() => {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh || !ctx || !streamRef.current) return;
        const crop = coverCrop(vw, vh, FRAME_ASPECT);
        let landmarks: { x: number; y: number }[][];
        try {
          landmarks = landmarker.detectForVideo(video, performance.now()).faceLandmarks;
        } catch {
          return;
        }
        // Caixa de cada rosto em coordenadas do quadro 3:4 visível.
        const boxes: FaceBox[] = landmarks
          .map((points) => {
            let minX = 1, minY = 1, maxX = 0, maxY = 0;
            for (const p of points) {
              const x = (p.x * vw - crop.sx) / crop.sw;
              const y = (p.y * vh - crop.sy) / crop.sh;
              minX = Math.min(minX, x);
              maxX = Math.max(maxX, x);
              minY = Math.min(minY, y);
              maxY = Math.max(maxY, y);
            }
            return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY };
          })
          .filter((b) => b.cx > 0 && b.cx < 1 && b.cy > 0 && b.cy < 1);
        const box = boxes[0] ?? null;

        ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, probe.width, probe.height);
        const region = box ?? { cx: 0.5, cy: 0.47, w: 0.5, h: 0.5 };
        const rx = Math.max(0, Math.floor((region.cx - region.w / 2) * probe.width));
        const ry = Math.max(0, Math.floor((region.cy - region.h / 2) * probe.height));
        const rw = Math.max(8, Math.min(probe.width - rx, Math.floor(region.w * probe.width)));
        const rh = Math.max(8, Math.min(probe.height - ry, Math.floor(region.h * probe.height)));
        const pixels = ctx.getImageData(rx, ry, rw, rh);
        const { luminance, sharpness } = measurePixels(pixels.data, rw, rh);
        setQuality(evaluateQuality({ faces: boxes.length, box, luminance, sharpness }));
      }, 220);
    })();

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearInterval(timer);
      stopCamera();
    };
  }, [attempt, stopCamera]);

  useEffect(() => discardShot, [discardShot]);

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !quality?.ok || !video.videoWidth) return;
    const crop = coverCrop(video.videoWidth, video.videoHeight, FRAME_ASPECT);
    const size = fitWithin(crop.sw, crop.sh, MAX_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Espelhada, como a pessoa se viu na tela.
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, canvas.width, canvas.height);
    let blob = await toBlob(canvas, "image/webp", 0.82);
    if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", 0.85);
    canvas.width = 0;
    canvas.height = 0;
    stopCamera();
    if (!blob) return;
    discardShot();
    const url = URL.createObjectURL(blob);
    shotRef.current = url;
    setShotUrl(url);
    setPhase("preview");
  };

  const retake = () => {
    discardShot();
    setAttempt((n) => n + 1);
  };

  const firstIssue = quality?.issues[0];
  const status: string =
    phase === "starting"
      ? t("mirror.starting")
      : phase === "model"
        ? t("mirror.loadingModel")
        : phase === "live"
          ? quality
            ? firstIssue
              ? t(`mirror.${firstIssue}` as MessageKey)
              : t("mirror.ready")
            : t("mirror.loadingModel")
          : "";

  const checks: { key: MessageKey; ok: boolean }[] = [
    { key: "mirror.checkFace", ok: quality?.checks.face ?? false },
    { key: "mirror.checkFraming", ok: quality?.checks.framing ?? false },
    { key: "mirror.checkLight", ok: quality?.checks.light ?? false },
    { key: "mirror.checkSharpness", ok: quality?.checks.sharpness ?? false },
  ];
  const errorCopy: Record<CameraError, { title: MessageKey; text: MessageKey }> = {
    denied: { title: "mirror.deniedTitle", text: "mirror.deniedText" },
    unavailable: { title: "mirror.unavailableTitle", text: "mirror.unavailableText" },
    model: { title: "mirror.modelTitle", text: "mirror.modelText" },
  };
  const cameraOn = phase !== "error" && phase !== "preview";

  return (
    <Screen>
      {cameraOn && light !== "off" ? (
        <div aria-hidden className={cn("fixed inset-0 -z-10", light === "5200" ? "bg-light-5200" : "bg-light-4500")} />
      ) : null}

      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3"><BackButton fallback="/perfil" onBack={phase === "preview" ? retake : undefined} /><h1 className="text-2xl font-semibold">{phase === "preview" ? t("mirror.previewTitle") : t("mirror.title")}</h1></div>
        <Button asChild variant="ghost" size="touch" className="-mr-3 px-4">
          <Link to="/dashboard">{t("common.exit")}</Link>
        </Button>
      </header>

      <div
        className={cn(
          "relative mx-auto mt-3 aspect-[3/4] w-full max-w-[min(100%,48dvh)] overflow-hidden rounded-[2rem] mirror-frame",
          cameraOn && light === "5200" && "ring-[10px] ring-light-5200",
          cameraOn && light === "4500" && "ring-[10px] ring-light-4500",
        )}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label={t("mirror.title")}
          className={cn("size-full -scale-x-100 object-cover", !cameraOn && "hidden")}
        />
        {cameraOn ? (
          <>
            <svg viewBox="0 0 300 400" className="mirror-guide pointer-events-none absolute inset-0 size-full" aria-hidden>
              <ellipse
                cx="150"
                cy="188"
                rx="92"
                ry="126"
                className={cn("fill-none", quality?.ok ? "stroke-on-photo" : "stroke-on-photo/60")}
                strokeWidth={quality?.ok ? 3 : 2}
                strokeDasharray={quality?.ok ? undefined : "8 8"}
              />
            </svg>
            <p
              role="status"
              aria-live="polite"
              className="absolute inset-x-4 bottom-11 rounded-full bg-scrim px-4 py-2.5 text-center text-sm font-medium text-on-photo backdrop-blur-sm"
            >
              {status}
            </p>
          </>
        ) : null}

        {phase === "preview" && shotUrl ? (
          <img src={shotUrl} alt={t("mirror.previewAlt")} className="size-full object-cover" />
        ) : null}

        {phase === "error" && error ? (
          <div className="flex size-full flex-col items-center justify-center gap-3 bg-card p-6 text-center" role="alert">
            {error === "model" ? <WifiOff className="size-10 text-brand" aria-hidden /> : <CameraOff className="size-10 text-brand" aria-hidden />}
            <h2 className="text-lg font-semibold">{t(errorCopy[error].title)}</h2>
            <p className="text-sm text-muted-foreground">{t(errorCopy[error].text)}</p>
            <Button size="touch" className="mt-2 w-full" onClick={() => setAttempt((n) => n + 1)}>
              <RotateCcw aria-hidden />
              {t("common.retry")}
            </Button>
            <Button asChild variant="outline" size="touch" className="w-full">
              <Link to="/check-in">{t("mirror.example")}</Link>
            </Button>
          </div>
        ) : null}
      </div>

      {cameraOn ? (
        <>
          <Button size="icon-touch" className="raised-action relative z-10 mx-auto -mt-8 flex size-[4.5rem] border-4 border-card [&_svg]:size-8"
            aria-label={t("mirror.capture")} title={t("mirror.capture")}
            disabled={phase !== "live" || !quality?.ok} onClick={capture}>
            <Camera aria-hidden />
          </Button>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {checks.map((c) => (
              <li key={c.key} className={cn("flex items-center gap-2 rounded-full px-3 py-2 text-sm", c.ok ? "bg-secondary font-medium" : "bg-muted text-muted-foreground")}>
                {c.ok ? <Check className="size-4 text-success" aria-hidden /> : <CircleDashed className="size-4" aria-hidden />}
                {t(c.key)}
                <span className="sr-only">{c.ok ? ": ok" : ": pendente"}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span id="light-label" className="text-sm font-medium">{t("mirror.light")}</span>
            <ToggleGroup type="single" value={light} onValueChange={(v) => v && setLight(v as Light)} aria-labelledby="light-label" className="light-track rounded-full bg-muted p-1">
              <ToggleGroupItem value="off" className="h-11 rounded-full px-3 text-sm data-[state=on]:bg-card">{t("mirror.lightOff")}</ToggleGroupItem>
              <ToggleGroupItem value="5200" className="h-11 rounded-full px-3 text-sm data-[state=on]:bg-card">5200 K</ToggleGroupItem>
              <ToggleGroupItem value="4500" className="h-11 rounded-full px-3 text-sm data-[state=on]:bg-card">4500 K</ToggleGroupItem>
            </ToggleGroup>
          </div>


          <Button asChild variant="ghost" size="touch" className="mt-1 w-full">
            <Link to="/check-in">{t("mirror.example")}</Link>
          </Button>
        </>
      ) : null}

      {phase === "preview" ? (
        <>
          <p className="mt-4 rounded-2xl bg-secondary p-4 text-sm leading-relaxed text-secondary-foreground">{t("mirror.previewText")}</p>
          <Button size="touch" className="mt-4 w-full" onClick={retake}>
            <RotateCcw aria-hidden />
            {t("mirror.retake")}
          </Button>
          <Button asChild variant="ghost" size="touch" className="mt-1 w-full">
            <Link to="/check-in">{t("mirror.example")}</Link>
          </Button>
        </>
      ) : null}
    </Screen>
  );
}
