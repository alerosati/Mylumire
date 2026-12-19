import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { BottomNav } from "@/components/app/BottomNav";
import { Splash } from "@/components/app/Splash";
import { useApp } from "@/hooks/use-app";
import { canAccess } from "@/lib/access";

// A sessão vive no navegador (demonstração local ou Supabase Auth), então a proteção
// acontece aqui: sem sessão vai para /auth; sem onboarding concluído vai para /onboarding.
export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { ready, session, data } = useApp();
  const navigate = useNavigate();
  const allowed = canAccess("app", session?.role ?? null);

  useEffect(() => {
    if (!ready) return;
    if (!session || !allowed) void navigate({ to: "/auth", replace: true });
    else if (!data.prefs.onboarded) void navigate({ to: "/onboarding", replace: true });
  }, [ready, session, allowed, data.prefs.onboarded, navigate]);

  if (!ready || !session || !allowed || !data.prefs.onboarded) return <Splash />;

  return (
    <div className="min-h-dvh">
      {session.mode === "demo" ? <DemoBadge /> : null}
      <Outlet />
      <BottomNav />
    </div>
  );
}

function DemoBadge() {
  const { t } = useApp();
  return (
    <p className="pointer-events-none fixed right-3 z-30 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground shadow-soft" style={{ top: "max(0.5rem, env(safe-area-inset-top))" }}>
      {t("common.demoBadge")}
    </p>
  );
}
