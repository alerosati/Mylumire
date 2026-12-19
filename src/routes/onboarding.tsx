import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/app/Logo";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Splash } from "@/components/app/Splash";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/hooks/use-app";
import { pageHead } from "@/lib/head";
import type { MessageKey } from "@/lib/i18n";
import { FOCUS_OPTIONS, SKIN_OPTIONS, TONE_OPTIONS, type Focus, type SkinType, type Tone } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/onboarding")({
  head: () => pageHead("Primeiros passos", "Configure o seu espelho de autocuidado Mylumire em menos de um minuto."),
  component: Onboarding,
});

function Choice({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "min-h-12 rounded-2xl border px-4 py-2 text-left text-sm font-medium transition-colors",
        selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Onboarding() {
  const { ready, session, data, t, updatePrefs } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [consent, setConsent] = useState(false);
  const [intent, setIntent] = useState("");
  const [focus, setFocus] = useState<Focus | null>(null);
  const [skin, setSkin] = useState<SkinType | null>(null);
  const [tone, setTone] = useState<Tone | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!session) void navigate({ to: "/auth", replace: true });
    else if (data.prefs.onboarded) void navigate({ to: "/espelho", replace: true });
  }, [ready, session, data.prefs.onboarded, navigate]);

  if (!ready || !session || data.prefs.onboarded) return <Splash />;

  const suggestions: MessageKey[] = ["onb.intentFresh", "onb.intentEvent", "onb.intentWork"];
  const canContinue = step === 1 || step === 2 || (step === 3 && focus !== null && skin !== null) || (step === 4 && tone !== null);

  const finish = () => {
    updatePrefs({
      onboarded: true,
      cameraConsentAt: consent ? new Date().toISOString() : null,
      intent: intent.trim().slice(0, 200),
      focus,
      skinType: skin,
      tone,
    });
    void navigate({ to: "/espelho", replace: true });
  };

  return (
    <Screen nav={false} className="flex min-h-dvh flex-col">
      <div className="pt-2">
        <p className="text-xs font-medium text-muted-foreground">{t("onb.step", { n: step })}</p>
        <Progress value={step * 25} className="mt-2 h-1.5" aria-label={t("onb.step", { n: step })} />
      </div>

      <div className="flex-1 py-6">
        {step === 1 ? (
          <div className="space-y-5">
            <Logo className="mx-auto w-36" priority />
            <div className="text-center">
              <h1 className="text-2xl font-semibold">{t("onb.welcomeTitle")}</h1>
              <p className="mt-2 text-muted-foreground">{t("onb.welcomeText")}</p>
            </div>
            <SoftCard>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <ShieldCheck className="size-5 text-brand" aria-hidden />
                {t("onb.selfieTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("onb.selfieText")}</p>
              <div className="mt-4 flex min-h-11 items-start gap-3">
                <Checkbox id="consent" className="mt-0.5 size-6" checked={consent} onCheckedChange={(v) => setConsent(v === true)} />
                <Label htmlFor="consent" className="text-sm font-medium leading-relaxed">{t("onb.consent")}</Label>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t("onb.consentLater")}</p>
            </SoftCard>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold">{t("onb.intentTitle")}</h1>
            <p className="text-muted-foreground">{t("onb.intentText")}</p>
            <Label htmlFor="intent" className="sr-only">{t("onb.intentTitle")}</Label>
            <Textarea id="intent" rows={3} maxLength={200} value={intent} onChange={(e) => setIntent(e.target.value)} placeholder={t("onb.intentPlaceholder")} className="rounded-2xl bg-card text-base" />
            <div className="flex flex-wrap gap-2">
              {suggestions.map((key) => (
                <Choice key={key} selected={intent === t(key)} onSelect={() => setIntent(t(key))}>{t(key)}</Choice>
              ))}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-6">
            <fieldset>
              <legend className="font-display text-xl font-semibold">{t("onb.focusTitle")}</legend>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {FOCUS_OPTIONS.map((f) => (
                  <Choice key={f} selected={focus === f} onSelect={() => setFocus(f)}>{t(`focus.${f}`)}</Choice>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="font-display text-xl font-semibold">{t("onb.skinTitle")}</legend>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {SKIN_OPTIONS.map((s) => (
                  <Choice key={s} selected={skin === s} onSelect={() => setSkin(s)}>{t(`skin.${s}`)}</Choice>
                ))}
              </div>
            </fieldset>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-6">
            <fieldset>
              <legend className="font-display text-2xl font-semibold">{t("onb.toneTitle")}</legend>
              <div className="mt-4 grid gap-2">
                {TONE_OPTIONS.map((o) => (
                  <Choice key={o} selected={tone === o} onSelect={() => setTone(o)}>{t(`tone.${o}`)}</Choice>
                ))}
              </div>
            </fieldset>
            <SoftCard className="flex items-start gap-3">
              <Sparkles className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
              <p className="text-sm font-medium">{t("onb.tutorial")}</p>
            </SoftCard>
          </div>
        ) : null}
      </div>

      <div className="flex gap-3 pb-2">
        {step > 1 ? (
          <Button variant="outline" size="touch" onClick={() => setStep(step - 1)}>{t("common.back")}</Button>
        ) : null}
        <Button size="touch" className="flex-1" disabled={!canContinue} onClick={() => (step < 4 ? setStep(step + 1) : finish())}>
          {step < 4 ? t("common.continue") : t("onb.finish")}
        </Button>
      </div>
    </Screen>
  );
}
