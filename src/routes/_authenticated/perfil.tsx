import { IdentityFields } from "@/components/app/IdentityFields";
import { useMirrorDetails } from "@/components/app/MirrorDetails";
import { EXAMPLE_CHECKIN } from "@/lib/demo-data";
import { clearPhotos } from "@/lib/mirror/photos";
import { useGoogleProvider } from "@/hooks/use-google-provider";
import { BackButton } from "@/components/app/BackButton";
import { Preferences } from "@/components/app/Preferences";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/hooks/use-app";
import { integrations } from "@/lib/config";
import { pageHead } from "@/lib/head";
import { LOCALES, LOCALE_NAMES, isLocale, type MessageKey } from "@/lib/i18n";
import { TONE_OPTIONS, type Tone } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () =>
    pageHead("Perfil", "Edite suas preferências, a voz, o idioma e saia da sua conta Mylumire."),
  component: Perfil,
});

function Perfil() {
  const preview = useMirrorDetails(EXAMPLE_CHECKIN.hotspots, "", true);
  const { t, data, session, syncStatus, locale, setLocale, updatePrefs, clearAll, signOut } =
    useApp();
  const navigate = useNavigate();
  const { prefs } = data;

  const googleEnabled = useGoogleProvider();
  const connections: { key: MessageKey; on: boolean }[] = [
    { key: "profile.connAccounts", on: integrations.supabase },
    { key: "profile.connGoogle", on: googleEnabled === true },
    { key: "profile.connAnalysis", on: integrations.analysis },
    { key: "profile.connEmail", on: integrations.email },
  ];

  const leave = async () => {
    await signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <Screen>
      <div className="flex items-center gap-3">
        <BackButton />
        <h1 className="text-2xl font-semibold">{t("profile.title")}</h1>
      </div>
      {session?.email ? (
        <p className="mt-1 text-sm text-muted-foreground">{session.email}</p>
      ) : null}

      <p role="status" className="mt-3 rounded-2xl bg-secondary px-4 py-3 text-sm">
        {t(`sync.${syncStatus}`)}
      </p>
      <SoftCard className="mt-5 space-y-4">
        <h2 className="text-lg font-semibold">{t("profile.preferences")}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Estas informações personalizam as explicações do scanner, os check-ins e a forma como o
          Mylumire conversa com você. Você pode mudar tudo depois.
        </p>
        <div className="space-y-2">
          <Label htmlFor="p-name">{t("auth.name")}</Label>
          <Input
            id="p-name"
            maxLength={80}
            className="h-12"
            value={prefs.displayName}
            onChange={(e) => updatePrefs({ displayName: e.target.value })}
          />
        </div>
        <IdentityFields value={prefs.identity} onChange={(identity) => updatePrefs({ identity })} />
        <div className="space-y-2">
          <Label htmlFor="p-intent">{t("profile.intent")}</Label>
          <Textarea
            id="p-intent"
            rows={2}
            maxLength={200}
            value={prefs.intent}
            onChange={(e) => updatePrefs({ intent: e.target.value })}
          />
        </div>
        <Preferences
          focus={prefs.focus}
          skin={prefs.skinType}
          setFocus={(focus) => updatePrefs({ focus })}
          setSkin={(skinType) => updatePrefs({ skinType })}
        />
        <p className="-mt-2 text-xs leading-relaxed text-muted-foreground">
          As áreas selecionadas ajudam o app a priorizar o que observar. Escolha todas as que
          fizerem sentido.
        </p>
        <div className="space-y-2">
          <Label htmlFor="p-allergies">Alergias ou sensibilidades conhecidas</Label>
          <Textarea
            id="p-allergies"
            rows={3}
            maxLength={500}
            value={prefs.allergies ?? ""}
            onChange={(event) => updatePrefs({ allergies: event.target.value })}
            placeholder="Ex.: fragrância, ácido salicílico. Separe por vírgulas."
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            O scanner usa este campo para criar alertas. Ele não substitui avaliação médica.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-tone">{t("profile.tone")}</Label>
          <Select
            value={prefs.tone ?? ""}
            onValueChange={(v) => {
              if (v !== "sem_filtro" || window.confirm(t("tone.warning")))
                updatePrefs({ tone: v as Tone });
            }}
          >
            <SelectTrigger id="p-tone" className="h-12">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TONE_OPTIONS.map((o) => (
                <SelectItem key={o} value={o} className="min-h-11">
                  {t(`tone.${o}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {preview.voicePicker(EXAMPLE_CHECKIN.hotspots[0])}
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-lang">{t("profile.language")}</Label>
          <Select
            value={locale}
            onValueChange={(v) => {
              if (isLocale(v)) setLocale(v);
            }}
          >
            <SelectTrigger id="p-lang" className="h-12">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCALES.map((l) => (
                <SelectItem key={l} value={l} className="min-h-11">
                  {LOCALE_NAMES[l]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <Label htmlFor="p-voice">{t("profile.voice")}</Label>
          <Switch
            id="p-voice"
            checked={prefs.voice}
            onCheckedChange={(v) => updatePrefs({ voice: v })}
          />
        </div>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <div>
            <Label htmlFor="p-camera">{t("profile.camera")}</Label>
            <p className="text-xs text-muted-foreground">
              {prefs.cameraConsentAt ? t("profile.cameraOn") : t("profile.cameraOff")}
            </p>
          </div>
          <Switch
            id="p-camera"
            checked={prefs.cameraConsentAt !== null}
            onCheckedChange={(v) =>
              updatePrefs({ cameraConsentAt: v ? new Date().toISOString() : null })
            }
          />
        </div>
      </SoftCard>

      <SoftCard className="mt-4">
        <h2 className="text-lg font-semibold">{t("profile.connections")}</h2>
        <ul className="mt-2 divide-y divide-border">
          {connections.map((c) => (
            <li key={c.key} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span>{t(c.key)}</span>
              <span
                className={
                  c.on
                    ? "rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                    : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                }
              >
                {c.on ? t("profile.connected") : t("common.pending")}
              </span>
            </li>
          ))}
        </ul>
      </SoftCard>

      <div className="mt-6 space-y-2">
        <Button size="touch" variant="outline" className="w-full" onClick={leave}>
          {t("profile.signout")}
        </Button>
        <Button
          size="touch"
          variant="ghost"
          className="w-full text-destructive"
          disabled={syncStatus === "saving"}
          onClick={async () => {
            if (!window.confirm(t("sync.clearConfirm"))) return;
            try {
              if (session) await clearPhotos(session.userId);
            } catch {
              toast.error(t("mirror.photoError"));
              return;
            }
            await clearAll();
            toast.success(t("profile.cleared"));
          }}
        >
          {t("profile.clear")}
        </Button>
        <Button asChild variant="link" className="h-11 w-full">
          <Link to="/legal">{t("legal.title")}</Link>
        </Button>
      </div>
    </Screen>
  );
}
