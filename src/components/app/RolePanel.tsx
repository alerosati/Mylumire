import { Lock } from "lucide-react";
import { Screen, SoftCard } from "./Screen";
import { useApp } from "@/hooks/use-app";
import { canAccess, type ProtectedArea } from "@/lib/access";

/** Estrutura reservada para os painéis por papel (marcas, parceiro, admin). */
export function RolePanel({ area, title }: { area: ProtectedArea; title: string }) {
  const { session, t } = useApp();
  const allowed = canAccess(area, session?.role ?? null);
  return (
    <Screen>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <SoftCard className="mt-6 flex flex-col items-center gap-3 text-center">
        <Lock className="size-8 text-brand" aria-hidden />
        <h2 className="text-lg font-semibold">{allowed ? title : t("gate.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("gate.text")}</p>
      </SoftCard>
    </Screen>
  );
}
