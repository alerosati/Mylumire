import { createFileRoute, Link } from "@tanstack/react-router";
import { GitCompareArrows } from "lucide-react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({ head: () => ({ meta: [{ title: "Histórico | Mylumire" }] }), component: Historico });

function Historico() {
  return <Screen className="space-y-5"><header className="pt-4"><p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">HISTÓRICO</p><h1 className="mt-2 font-display text-3xl font-semibold">Seus check-ins</h1><p className="mt-2 text-sm text-muted-foreground">Acesse seus registros e compare dois momentos pela data e horário.</p></header><SoftCard><h2 className="font-semibold">Acompanhe sua evolução</h2><p className="mt-2 text-sm text-muted-foreground">Escolha dois check-ins na tela de evolução para visualizar a comparação.</p><Button asChild size="touch" className="mt-4 w-full"><Link to="/evolucao"><GitCompareArrows size={18} /> Comparar check-ins</Link></Button></SoftCard></Screen>;
}
