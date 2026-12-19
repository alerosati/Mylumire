import { BackButton } from "@/components/app/BackButton";
import { createFileRoute } from "@tanstack/react-router";
import { Droplets, Leaf, Sun, Stethoscope } from "lucide-react";
import { Screen } from "@/components/app/Screen";
import { useApp } from "@/hooks/use-app";
import { GUIDE_PROCEDURES, GUIDE_ROUTINE } from "@/lib/demo-data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/guia")({
  head: () => pageHead("Guia de cuidados", "Rotina diária suave de limpeza, hidratação e proteção solar, e informações sobre procedimentos estéticos."),
  component: Guia,
});

const ICONS = { limpeza: Leaf, hidratacao: Droplets, protecao: Sun } as const;

function Guia() {
  const { t } = useApp();
  return (
    <Screen>
      <header className="text-center">
        <div className="flex items-center gap-3"><BackButton /><h1 className="text-2xl font-semibold">{t("guide.title")}</h1></div>
        <p className="mt-1 text-muted-foreground">{t("guide.subtitle")}</p>
      </header>

      <section className="mt-6 overflow-hidden rounded-3xl bg-card shadow-soft" aria-labelledby="rotina">
        <h2 id="rotina" className="bg-accent px-5 py-3 text-center text-sm font-semibold uppercase tracking-wide text-accent-foreground">{t("guide.routine")}</h2>
        <ul className="divide-y divide-border px-5">
          {GUIDE_ROUTINE.map((r) => {
            const Icon = ICONS[r.id];
            return (
              <li key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4">
                <Icon className="size-7 text-brand" aria-hidden />
                <div className="min-w-0">
                  <h3 className="font-semibold">{r.title}</h3>
                  <p className="text-sm text-muted-foreground">{r.detail}</p>
                </div>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">{t("guide.minutes", { n: r.minutes })}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-5 overflow-hidden rounded-3xl bg-card shadow-soft" aria-labelledby="procedimentos">
        <h2 id="procedimentos" className="bg-accent px-5 py-3 text-center text-sm font-semibold uppercase tracking-wide text-accent-foreground">{t("guide.procedures")}</h2>
        <ul className="divide-y divide-border px-5">
          {GUIDE_PROCEDURES.map((p) => (
            <li key={p.id} className="py-4">
              <h3 className="font-semibold">{p.title}</h3>
              <p className="mt-1 text-sm"><span className="font-medium">{t("guide.about")}: </span><span className="text-muted-foreground">{p.about}</span></p>
              <p className="mt-1 text-sm"><span className="font-medium">{t("guide.ask")}: </span><span className="text-muted-foreground">{p.ask}</span></p>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-5 flex items-start gap-3 rounded-2xl bg-primary p-4 text-sm font-medium text-primary-foreground" role="note">
        <Stethoscope className="mt-0.5 size-5 shrink-0" aria-hidden />
        {t("guide.disclaimer")}
      </p>
    </Screen>
  );
}
