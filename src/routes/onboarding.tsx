import { IdentityFields } from "@/components/app/IdentityFields";
import { BackButton } from "@/components/app/BackButton";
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
import { toggleOption, TONE_OPTIONS, type Focus, type SkinType, type Tone } from "@/lib/store";
import { Choice, Preferences } from "@/components/app/Preferences";

export const Route = createFileRoute("/onboarding")({
  head: () =>
    pageHead(
      "Primeiros passos",
      "Configure o seu espelho de autocuidado Mylumire em menos de um minuto.",
    ),
  component: Onboarding,
});

function Onboarding() {
  const { ready, session, data, t, updatePrefs, signOut } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [consent, setConsent] = useState(false);
  const [goals, setGoals] = useState<MessageKey[]>([]);
  const [intent, setIntent] = useState("");
  const [focus, setFocus] = useState<Focus[]>([]);
  const [skin, setSkin] = useState<SkinType[]>([]);
  const [allergies, setAllergies] = useState("");
  const [tone, setTone] = useState<Tone | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!session) void navigate({ to: "/auth", replace: true });
    else if (data.prefs.onboarded) void navigate({ to: "/scanner", replace: true });
  }, [ready, session, data.prefs.onboarded, navigate]);

  if (!ready || !session || data.prefs.onboarded) return <Splash />;

  const suggestions: MessageKey[] = ["onb.intentFresh", "onb.intentEvent", "onb.intentWork"];
  const fullIntent = [intent.trim(), ...goals.map((k) => t(k))].filter(Boolean).join(" · ");
  const canContinue =
    step === 1 ||
    (step === 2 && fullIntent.length <= 200) ||
    (step === 3 && focus.length > 0 && skin.length > 0) ||
    (step === 4 && tone !== null);

  const finish = () => {
    updatePrefs({
      onboarded: true,
      cameraConsentAt: consent ? new Date().toISOString() : null,
      intent: fullIntent,
      focus,
      skinType: skin,
      allergies: allergies.trim(),
      tone,
    });
    void navigate({ to: "/scanner", replace: true });
  };

  return (
    <Screen nav={false} className="flex min-h-dvh flex-col">
      <div className="flex items-center gap-3 pt-2">
        <BackButton onBack={() => (step > 1 ? setStep(step - 1) : void signOut())} />
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">{t("onb.step", { n: step })}</p>
          <Progress
            value={step * 25}
            className="mt-2 h-1.5"
            aria-label={t("onb.step", { n: step })}
          />
        </div>
      </div>

      <div className="flex-1 py-6">
        {step === 1 ? (
          <div className="space-y-5">
            <Logo className="mx-auto w-36" priority />
            <div className="text-center">
              <h1 className="text-2xl font-semibold">Como o Mylumire ajuda você?</h1>
              <p className="mt-2 text-muted-foreground">
                Você fotografa os ingredientes de um cosmético e recebe uma explicação simples para
                decidir se ele faz sentido na sua rotina.
              </p>
            </div>
            <SoftCard className="space-y-4">
              <div>
                <p className="font-semibold">1. Confira antes de comprar</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Aponte a câmera para o verso da embalagem. O Mylumire lê a lista de ingredientes e
                  mostra pontos que merecem sua atenção.
                </p>
              </div>
              <div>
                <p className="font-semibold">2. Organize o que você já usa</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Na sua bancada, você registra produtos, horários e validade depois de abrir.
                </p>
              </div>
              <div>
                <p className="font-semibold">3. Acompanhe sua evolução</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Faça check-ins ao longo do tempo e compare suas próprias observações.
                </p>
              </div>
              <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                O primeiro escaneamento é gratuito. Recursos avançados, como histórico completo e
                análises adicionais, poderão fazer parte de planos pagos. Você verá o preço antes de
                qualquer cobrança.
              </p>
            </SoftCard>
            <SoftCard>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <ShieldCheck className="size-5 text-brand" aria-hidden />
                {t("onb.selfieTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("onb.selfieText")}
              </p>
              <div className="mt-4 flex min-h-11 items-start gap-3">
                <Checkbox
                  id="consent"
                  className="mt-0.5 size-6"
                  checked={consent}
                  onCheckedChange={(v) => setConsent(v === true)}
                />
                <Label htmlFor="consent" className="text-sm font-medium leading-relaxed">
                  {t("onb.consent")}
                </Label>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t("onb.consentLater")}</p>
            </SoftCard>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold">{t("onb.intentTitle")}</h1>
            <IdentityFields
              value={data.prefs.identity}
              onChange={(identity) => updatePrefs({ identity })}
            />
            <p className="text-muted-foreground">{t("onb.intentText")}</p>
            <Label htmlFor="intent" className="sr-only">
              {t("onb.intentTitle")}
            </Label>
            <Textarea
              id="intent"
              rows={3}
              maxLength={200}
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
              placeholder={t("onb.intentPlaceholder")}
              className="rounded-2xl bg-card text-base"
            />
            <p
              aria-live="polite"
              className={fullIntent.length > 200 ? "text-destructive" : "text-muted-foreground"}
            >
              {fullIntent.length} / 200
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((key) => (
                <Choice
                  key={key}
                  selected={goals.includes(key)}
                  onSelect={() => setGoals(toggleOption(goals, key))}
                >
                  {t(key)}
                </Choice>
              ))}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-6">
            <Preferences focus={focus} skin={skin} setFocus={setFocus} setSkin={setSkin} />
            <div className="space-y-2">
              <Label htmlFor="allergies">Alergias ou sensibilidades conhecidas (opcional)</Label>
              <Textarea
                id="allergies"
                rows={3}
                maxLength={500}
                value={allergies}
                onChange={(event) => setAllergies(event.target.value)}
                placeholder="Ex.: fragrância, ácido salicílico, amendoim. Separe por vírgulas."
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Usaremos isso como alerta quando esses termos aparecerem em um rótulo. Não é um
                diagnóstico médico.
              </p>
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-6">
            <fieldset>
              <legend className="font-display text-2xl font-semibold">{t("onb.toneTitle")}</legend>
              <div className="mt-4 grid gap-2">
                {TONE_OPTIONS.map((o) => (
                  <Choice
                    key={o}
                    selected={tone === o}
                    onSelect={() => {
                      if (o !== "sem_filtro" || window.confirm(t("tone.warning"))) setTone(o);
                    }}
                  >
                    {t(`tone.${o}`)}
                  </Choice>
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
          <Button variant="outline" size="touch" onClick={() => setStep(step - 1)}>
            {t("common.back")}
          </Button>
        ) : null}
        <Button
          size="touch"
          className="flex-1"
          disabled={!canContinue}
          onClick={() => (step < 4 ? setStep(step + 1) : finish())}
        >
          {step < 4 ? t("common.continue") : t("onb.finish")}
        </Button>
      </div>
    </Screen>
  );
}
