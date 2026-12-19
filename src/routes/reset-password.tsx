import { PasswordInput } from "@/components/app/PasswordInput";
import { BackButton } from "@/components/app/BackButton";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/app/Logo";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useApp } from "@/hooks/use-app";
import { pageHead } from "@/lib/head";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Definir nova senha", "Crie uma nova senha para a sua conta Mylumire."),
  component: ResetPassword,
});

function ResetPassword() {
  const { t, signOut } = useApp();
  const navigate = useNavigate();
  const [valid, setValid] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setValid(false);
      return;
    }
    const inUrl = window.location.hash.includes("type=recovery") || window.location.search.includes("code=");
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setValid(true);
    });
    void supabase.auth.getSession().then(({ data }) => setValid((v) => v ?? (inUrl && !!data.session ? true : inUrl ? null : false)));
    const timer = window.setTimeout(() => setValid((v) => v ?? false), 5000);
    return () => {
      sub.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError(t("auth.errPassword"));
      return;
    }
    setBusy(true);
    const res = await getSupabase()?.auth.updateUser({ password });
    setBusy(false);
    if (!res || res.error) {
      setError(t("auth.errGeneric"));
      return;
    }
    toast.success(t("auth.resetDone"));
    void navigate({ to: "/", replace: true });
  };

  return (
    <Screen nav={false} className="flex min-h-dvh flex-col justify-center">
      <BackButton onBack={async () => { await signOut(); void navigate({ to: "/auth", replace: true }); }} />
      <Logo className="mx-auto w-40" priority />
      <SoftCard className="mt-4">
        <h1 className="text-xl font-semibold">{t("auth.resetTitle")}</h1>
        {valid === false ? (
          <>
            <p className="mt-3 text-sm text-muted-foreground" role="alert">{t("auth.resetInvalid")}</p>
            <Button asChild size="touch" className="mt-5 w-full">
              <Link to="/auth">{t("common.back")}</Link>
            </Button>
          </>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="new-password">{t("auth.newPassword")}</Label>
              <PasswordInput id="new-password" autoComplete="new-password" className="h-12" value={password} onChange={(e) => setPassword(e.target.value)} />
              <p className="text-xs text-muted-foreground">{t("auth.passwordHint")}</p>
            </div>
            {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
            <Button type="submit" size="touch" className="w-full" disabled={busy || valid !== true}>
              {valid === null ? t("common.loading") : t("common.save")}
            </Button>
          </form>
        )}
      </SoftCard>
    </Screen>
  );
}
