import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Camera, ChartNoAxesColumnIncreasing, CircleHelp } from "lucide-react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/evolucao")({
  head: () => ({ meta: [{ title: "Evolução facial | Mylumire" }] }),
  component: Evolucao,
});
function Evolucao() {
  const { data, locale } = useApp();
  const items = data.entries
    .filter((e) => e.source !== "example")
    .toSorted((a, b) => b.date.localeCompare(a.date));
  const dateLabel = (value: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
      new Date(value),
    );
  return (
    <Screen className="space-y-5">
      <header className="pt-4">
        <p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">
          Acompanhamento
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold">Sua evolução</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Reveja suas observações de skincare ao longo do tempo.
        </p>
      </header>
      <SoftCard className="relative overflow-hidden bg-gradient-to-br from-secondary to-card">
        <span className="absolute -right-8 -top-8 size-36 rounded-full border border-white" />
        <ChartNoAxesColumnIncreasing className="text-primary" size={24} />
        <h2 className="mt-4 font-semibold">Um histórico que começa com você</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Faça check-ins em condições parecidas de luz e enquadramento para comparar suas
          observações.
        </p>
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-card/80 p-3 text-xs leading-relaxed text-muted-foreground">
          <CircleHelp className="mt-0.5 shrink-0" size={15} />
          Os registros atuais não incluem métricas validadas de viço, textura ou oleosidade. Não
          exibimos notas automáticas como se fossem uma avaliação clínica.
        </p>
        <Button asChild size="touch" className="mt-4 w-full">
          <Link to="/espelho">
            <Camera size={17} /> Fazer check-in
          </Link>
        </Button>
      </SoftCard>
      <h2 className="font-semibold">Registros anteriores</h2>
      {items.length ? (
        items.map((e) => (
          <SoftCard key={e.id} className="space-y-2">
            <time className="text-xs text-muted-foreground">{dateLabel(e.date)}</time>
            <strong className="block">{e.summary || "Check-in de skincare"}</strong>
            <p className="text-sm text-muted-foreground">{e.hotspots.length} regiões observadas</p>
            <Link
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary"
              to="/dashboard"
            >
              Ver detalhes <ArrowRight size={15} />
            </Link>
          </SoftCard>
        ))
      ) : (
        <SoftCard className="py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Seus check-ins aparecerão aqui depois que você salvar a primeira observação.
          </p>
        </SoftCard>
      )}
    </Screen>
  );
}
