import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Splash } from "@/components/app/Splash";
import { useApp } from "@/hooks/use-app";
import { pageHead } from "@/lib/head";
import { getSupabase } from "@/lib/supabase";

// Retorno do Google e da confirmação de e-mail (Supabase Auth).
export const Route = createFileRoute("/auth/callback")({
  head: () => ({ ...pageHead("Concluindo o acesso", "Retorno do login do Mylumire."), }),
  component: AuthCallback,
});

function AuthCallback() {
  const { ready, session, t } = useApp();
  const navigate = useNavigate();
  useEffect(() => {
    if (!ready) return;
    if (session) {
      void navigate({ to: "/", replace: true });
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      void navigate({ to: "/auth", replace: true });
      return;
    }
    // O cliente troca o código da URL pela sessão; se não houver sessão em instantes, volta ao login.
    const timer = window.setTimeout(() => void navigate({ to: "/auth", replace: true }), 6000);
    return () => window.clearTimeout(timer);
  }, [ready, session, navigate]);
  return <Splash label={t("auth.callback")} />;
}
