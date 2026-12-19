import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/hooks/use-app";
import { integrations } from "@/lib/config";
import { pageHead } from "@/lib/head";
import { LOCALES, LOCALE_NAMES, isLocale, type MessageKey } from "@/lib/i18n";
import { FOCUS_OPTIONS, SKIN_OPTIONS, TONE_OPTIONS, type Focus, type SkinType, type Tone } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => pageHead("Perfil", "Edite suas preferências, a voz, o idioma e saia da sua conta Mylumire."),
  component: Perfil,
});

function Perfil() {
  const { t, data, session, locale, setLocale, updatePrefs, clearAll, signOut } = useApp();
  const navigate = useNavigate();
  const { prefs } = data;

  const connections: { key: MessageKey; on: boolean }[] = [
    { key: "profile.connAccounts", on: integrations.supabase },
    { key: "profile.connGoogle", on: integrations.supabase && integrations.google },
    { key: "profile.connAnalysis", on: integrations.analysis },
    { key: "profile.connEmail", on: integrations.email },
  ];

  const leave = async () => {
    await signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <Screen>
      <h1 className="text-2xl font-semibold">{t("profile.title")}</h1>
      {session?.email ? <p className="mt-1 text-sm text-muted-foreground">{session.email}</p> : null}

      <SoftCard className="mt-5 space-y-4">
        <h2 className="text-lg font-semibold">{t("profile.preferences")}</h2>
        <div className="space-y-2">
          <Label htmlFor="p-name">{t("auth.name")}</Label>
          <Input id="p-name" maxLength={80} className="h-12" value={prefs.displayName} onChange={(e) => updatePrefs({ displayName: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-intent">{t("profile.intent")}</Label>
          <Textarea id="p-intent" rows={2} maxLength={200} value={prefs.intent} onChange={(e) => updatePrefs({ intent: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-focus">{t("profile.focus")}</Label>
          <Select value={prefs.focus ?? ""} onValueChange={(v) => updatePrefs({ focus: v as Focus })}>
            <SelectTrigger id="p-focus" className="h-12"><SelectValue /></SelectTrigger>
            <SelectContent>
              {FOCUS_OPTIONS.map((o) => <SelectItem key={o} value={o} className="min-h-11">{t(`focus.${o}`)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-skin">{t("profile.skin")}</Label>
          <Select value={prefs.skinType ?? ""} onValueChange={(v) => updatePrefs({ skinType: v as SkinType })}>
            <SelectTrigger id="p-skin" className="h-12"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SKIN_OPTIONS.map((o) => <SelectItem key={o} value={o} className="min-h-11">{t(`skin.${o}`)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-tone">{t("profile.tone")}</Label>
          <Select value={prefs.tone ?? ""} onValueChange={(v) => updatePrefs({ tone: v as Tone })}>
            <SelectTrigger id="p-tone" className="h-12"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TONE_OPTIONS.map((o) => <SelectItem key={o} value={o} className="min-h-11">{t(`tone.${o}`)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-lang">{t("profile.language")}</Label>
          <Select value={locale} onValueChange={(v) => { if (isLocale(v)) setLocale(v); }}>
            <SelectTrigger id="p-lang" className="h-12"><SelectValue /></SelectTrigger>
            <SelectContent>
              {LOCALES.map((l) => <SelectItem key={l} value={l} className="min-h-11">{LOCALE_NAMES[l]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <Label htmlFor="p-voice">{t("profile.voice")}</Label>
          <Switch id="p-voice" checked={prefs.voice} onCheckedChange={(v) => updatePrefs({ voice: v })} />
        </div>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <div>
            <Label htmlFor="p-camera">{t("profile.camera")}</Label>
            <p className="text-xs text-muted-foreground">{prefs.cameraConsentAt ? t("profile.cameraOn") : t("profile.cameraOff")}</p>
          </div>
          <Switch id="p-camera" checked={prefs.cameraConsentAt !== null} onCheckedChange={(v) => updatePrefs({ cameraConsentAt: v ? new Date().toISOString() : null })} />
        </div>
      </SoftCard>

      <SoftCard className="mt-4">
        <h2 className="text-lg font-semibold">{t("profile.connections")}</h2>
        <ul className="mt-2 divide-y divide-border">
          {connections.map((c) => (
            <li key={c.key} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span>{t(c.key)}</span>
              <span className={c.on ? "rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground" : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"}>
                {c.on ? t("profile.connected") : t("common.pending")}
              </span>
            </li>
          ))}
        </ul>
      </SoftCard>

      <div className="mt-6 space-y-2">
        <Button size="touch" variant="outline" className="w-full" onClick={leave}>
          {session?.mode === "demo" ? t("profile.exitDemo") : t("profile.signout")}
        </Button>
        <Button size="touch" variant="ghost" className="w-full text-destructive" onClick={() => { clearAll(); toast.success(t("profile.cleared")); }}>
          {t("profile.clear")}
        </Button>
        <Button asChild variant="link" className="h-11 w-full">
          <Link to="/legal">{t("legal.title")}</Link>
        </Button>
      </div>
    </Screen>
  );
}
