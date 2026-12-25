import { clearPhotos } from "@/lib/mirror/photos";
import { BackButton } from "@/components/app/BackButton";
import { Preferences } from "@/components/app/Preferences";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/hooks/use-app";
import { pageHead } from "@/lib/head";
import { LOCALES, LOCALE_NAMES, isLocale } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => pageHead("Perfil", "Atualize seus dados de skincare, sensibilidades e privacidade."),
  component: Perfil,
});

function Perfil() {
  const { t, data, session, syncStatus, locale, setLocale, updatePrefs, clearAll, signOut } =
    useApp();
  const navigate = useNavigate();
  const { prefs } = data;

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
        <Button
          type="button"
          size="touch"
          className="mt-2 w-full"
          disabled={syncStatus === "saving"}
          onClick={() => {
            // Preferences are persisted by updatePrefs; this button makes the action explicit.
            updatePrefs({});
            toast.success("Informações salvas");
          }}
        >
          {syncStatus === "saving" ? "Salvando…" : "Salvar informações"}
        </Button>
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
