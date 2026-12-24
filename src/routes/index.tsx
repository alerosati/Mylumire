import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Splash } from "@/components/app/Splash";
import { useApp } from "@/hooks/use-app";
import { pageHead } from "@/lib/head";

// Sem landing page: a raiz leva direto para a experiência do produto.
export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Auditoria de skincare", "Revise ingredientes e organize sua rotina de skincare."),
  component: Index,
});

function Index() {
  const { ready, session, data } = useApp();
  const navigate = useNavigate();
  useEffect(() => {
    if (!ready) return;
    if (!session) void navigate({ to: "/auth", replace: true });
    else if (!data.prefs.onboarded) void navigate({ to: "/onboarding", replace: true });
    else void navigate({ to: "/scanner", replace: true });
  }, [ready, session, data.prefs.onboarded, navigate]);
  return <Splash />;
}
