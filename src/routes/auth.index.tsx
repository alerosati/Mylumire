import { IdentityFields } from "@/components/app/IdentityFields";
import { identity } from "@/lib/identity";
import { PasswordInput } from "@/components/app/PasswordInput";
import { useGoogleProvider } from "@/hooks/use-google-provider";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { Logo } from "@/components/app/Logo";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApp } from "@/hooks/use-app";
import { integrations } from "@/lib/config";
import { pageHead } from "@/lib/head";
import type { MessageKey } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/auth/")({
  head: () => pageHead("Entrar", "Entre ou crie sua conta para começar sua rotina de autocuidado."),
  component: AuthPage,
});

const emailSchema = z.string().trim().email().max(255);
const signUpSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: emailSchema,
  password: z.string().min(8).max(72),
  terms: z.literal(true),
});

type View = "main" | "recover" | "confirm";

function AuthPage() {
  const { ready, session, t } = useApp();
  const navigate = useNavigate();
  const googleEnabled = useGoogleProvider();
  const connected = integrations.supabase;
  const [view, setView] = useState<View>("main");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [person, setPerson] = useState(() => identity(null));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);

  useEffect(() => {
    if (ready && session) void navigate({ to: "/", replace: true });
  }, [ready, session, navigate]);

  const fail = (key: MessageKey) => setError(t(key));
  const callbackUrl = () => `${window.location.origin}/auth/callback`;

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!emailSchema.safeParse(email).success) return fail("auth.errEmail");
    if (password.length < 8) return fail("auth.errPassword");
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (err) fail("auth.errGeneric");
  };

  const signUp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = signUpSchema.safeParse({ name, email, password, terms });
    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      return fail(
        field === "name"
          ? "auth.errName"
          : field === "email"
            ? "auth.errEmail"
            : field === "password"
              ? "auth.errPassword"
              : "auth.errTerms",
      );
    }
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: callbackUrl(),
        data: {
          mylumire_identity: person,
          display_name: parsed.data.name,
          accepted_terms_at: new Date().toISOString(),
        },
      },
    });
    setBusy(false);
    if (err) return fail("auth.errGeneric");
    if (!data.session) setView("confirm");
  };

  const google = async () => {
    const supabase = getSupabase();
    if (!supabase || !googleEnabled || busy) return;
    setBusy(true);
    setError(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    setBusy(false);
    if (oauthError) fail("auth.errGeneric");
  };

  const recover = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!emailSchema.safeParse(email).success) return fail("auth.errEmail");
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (resetError) return fail("auth.errGeneric");
    setNotice(t("auth.recoverSent"));
  };

  const emailField = (id: string) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{t("auth.email")}</Label>
      <Input
        id={id}
        type="email"
        inputMode="email"
        autoComplete="email"
        className="h-12"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </div>
  );

  return (
    <Screen
      nav={false}
      className="auth-page isolate grid min-h-dvh max-w-none place-items-center px-4 py-6"
    >
      <div className="auth-shell grid w-full max-w-md items-center gap-8 md:max-w-4xl md:grid-cols-2 md:gap-0">
        <header className="auth-art relative md:isolate flex flex-col items-center justify-center overflow-hidden px-5 text-center md:self-stretch">
          <Logo className="w-40 md:w-56" priority />
          <h1 className="mt-7 max-w-xs text-2xl font-semibold leading-tight text-balance md:mt-10 md:text-4xl">
            {t("auth.welcome")}
          </h1>
          <p className="mt-3 max-w-64 text-base leading-relaxed text-balance text-muted-foreground md:text-base">
            {t("auth.tagline")}
          </p>
        </header>
        <SoftCard className="w-full border border-white p-5 sm:p-8 md:rounded-none md:border-none md:py-12 md:shadow-none">
          {view === "confirm" ? (
            <div className="space-y-4">
              <p className="text-sm" role="status">
                {t("auth.confirmSent")}
              </p>
              <Button
                variant="outline"
                size="touch"
                className="w-full"
                onClick={() => setView("main")}
              >
                {t("common.back")}
              </Button>
            </div>
          ) : view === "recover" ? (
            <form onSubmit={recover} className="space-y-4" noValidate>
              <h1 className="text-xl font-semibold">{t("auth.recoverTitle")}</h1>
              <p className="text-sm text-muted-foreground">{t("auth.recoverText")}</p>
              {emailField("recover-email")}
              {error ? (
                <p className="text-sm text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
              {notice ? (
                <p className="text-sm" role="status">
                  {notice}
                </p>
              ) : null}
              <Button type="submit" size="touch" className="w-full" disabled={!connected || busy}>
                {t("auth.recoverSend")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="touch"
                className="w-full"
                onClick={() => {
                  setView("main");
                  setNotice(null);
                  setError(null);
                }}
              >
                {t("common.back")}
              </Button>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={google}
                disabled={!connected || !googleEnabled || busy}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-google-border bg-google-surface px-4 text-sm font-medium text-google-text disabled:opacity-60"
              >
                <GoogleG />
                {t("auth.google")}
              </button>
              {googleEnabled === false && (
                <p
                  className="mt-3 text-center text-sm leading-relaxed text-muted-foreground"
                  role="status"
                >
                  {t("auth.googlePending")}
                </p>
              )}
              <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                {t("auth.or")}
                <span className="h-px flex-1 bg-border" />
              </div>
              <Tabs
                defaultValue="signin"
                onValueChange={() => {
                  setError(null);
                  setPassword("");
                }}
              >
                <TabsList className="grid h-11 w-full grid-cols-2 rounded-full">
                  <TabsTrigger value="signin" className="h-9 rounded-full">
                    {t("auth.signin")}
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="h-9 rounded-full">
                    {t("auth.signup")}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="signin">
                  <form onSubmit={signIn} className="mt-6 space-y-5" noValidate>
                    {emailField("signin-email")}
                    <div className="space-y-2">
                      <Label htmlFor="signin-password">{t("auth.password")}</Label>
                      <PasswordInput
                        id="signin-password"
                        autoComplete="current-password"
                        className="h-12"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                    {error ? (
                      <p className="text-sm text-destructive" role="alert">
                        {error}
                      </p>
                    ) : null}
                    <Button
                      type="submit"
                      size="touch"
                      className="raised-action w-full"
                      disabled={!connected || busy}
                    >
                      {t("auth.signin")}
                    </Button>
                    <Button
                      type="button"
                      variant="link"
                      className="h-11 w-full"
                      onClick={() => {
                        setView("recover");
                        setError(null);
                      }}
                    >
                      {t("auth.forgot")}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup">
                  <form onSubmit={signUp} className="mt-6 space-y-5" noValidate>
                    <div className="space-y-2">
                      <Label htmlFor="signup-name">{t("auth.name")}</Label>
                      <Input
                        id="signup-name"
                        autoComplete="name"
                        className="h-12"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                    <IdentityFields value={person} onChange={setPerson} />
                    {emailField("signup-email")}
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">{t("auth.password")}</Label>
                      <PasswordInput
                        id="signup-password"
                        autoComplete="new-password"
                        className="h-12"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">{t("auth.passwordHint")}</p>
                    </div>
                    <div className="flex min-h-11 items-start gap-3">
                      <Checkbox
                        id="signup-terms"
                        className="mt-1 size-5"
                        checked={terms}
                        onCheckedChange={(v) => setTerms(v === true)}
                      />
                      <Label htmlFor="signup-terms" className="text-sm font-normal leading-relaxed">
                        <span>
                          {t("auth.accept")}{" "}
                          <Link to="/legal" hash="termos" className="font-medium underline">
                            {t("auth.terms")}
                          </Link>{" "}
                          {t("auth.and")}{" "}
                          <Link to="/legal" hash="privacidade" className="font-medium underline">
                            {t("auth.privacy")}
                          </Link>
                          .
                        </span>
                      </Label>
                    </div>
                    {error ? (
                      <p className="text-sm text-destructive" role="alert">
                        {error}
                      </p>
                    ) : null}
                    <Button
                      type="submit"
                      size="touch"
                      className="raised-action w-full"
                      disabled={!connected || busy}
                    >
                      {t("auth.signup")}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </>
          )}
        </SoftCard>
      </div>
    </Screen>
  );
}

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
