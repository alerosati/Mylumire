import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, Check, GitCompareArrows } from "lucide-react";
import { useState } from "react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";

export const Route = createFileRoute("/_authenticated/evolucao")({ head: () => ({ meta: [{ title: "Comparar check-ins | Mylumire" }] }), component: Evolucao });

function Evolucao() {
  const { data, locale } = useApp();
  const items = data.entries.filter((e) => e.source !== "example").toSorted((a, b) => b.date.localeCompare(a.date));
  const [selected, setSelected] = useState<string[]>([]);
  const [compared, setCompared] = useState(false);
  const dateLabel = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  const toggle = (id: string) => { setCompared(false); setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 2 ? [...current, id] : [current[1], id]); };
  const pair = selected.map((id) => items.find((e) => e.id === id)).filter(Boolean);
  return <Screen className="space-y-5"><header className="pt-4"><p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">ACOMPANHAMENTO</p><h1 className="mt-2 font-display text-3xl font-semibold">Compare seus check-ins</h1><p className="mt-2 text-sm text-muted-foreground">Escolha dois registros para acompanhar sua evolução ao longo do tempo.</p></header>
    <SoftCard className="bg-gradient-to-br from-secondary to-card"><p className="text-sm leading-relaxed text-muted-foreground">As fotos ficam somente neste aparelho quando você marca essa opção ao salvar. Sem essa opção, guardamos apenas a data e as observações do check-in.</p><Button asChild size="touch" className="mt-4 w-full"><Link to="/espelho"><Camera size={17} /> Novo check-in</Link></Button></SoftCard>
    <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="font-semibold">Seus registros</h2><span className="text-xs text-muted-foreground">{selected.length}/2 selecionados</span></div>{items.length ? items.map((entry) => { const active = selected.includes(entry.id); return <button key={entry.id} type="button" onClick={() => toggle(entry.id)} aria-pressed={active} className={`w-full rounded-3xl p-4 text-left shadow-soft transition ${active ? "bg-primary text-primary-foreground" : "bg-card"}`}><div className="flex items-center justify-between gap-3"><div><time className="text-xs opacity-75">{dateLabel(entry.date)}</time><strong className="mt-1 block">{entry.summary || "Check-in facial"}</strong><p className="mt-1 text-sm opacity-75">{entry.hotspots.length} observações registradas</p></div>{active ? <Check className="shrink-0" /> : null}</div></button>; }) : <SoftCard className="py-8 text-center text-sm text-muted-foreground">Salve seu primeiro check-in para começar a comparar.</SoftCard>}</section>
    {selected.length === 2 && <Button size="touch" className="w-full" onClick={() => setCompared(true)}><GitCompareArrows size={18} /> Comparar fotos</Button>}
    {compared && pair.length === 2 && <section className="space-y-3"><h2 className="font-semibold">Comparação</h2><div className="grid grid-cols-2 gap-3">{pair.map((entry) => <SoftCard key={entry!.id} className="p-3"><div className="flex aspect-[3/4] items-center justify-center rounded-2xl bg-secondary text-center text-xs text-muted-foreground">Foto disponível somente quando você optou por mantê-la neste aparelho</div><time className="mt-3 block text-xs text-muted-foreground">{dateLabel(entry!.date)}</time><p className="mt-1 text-sm font-medium">{entry!.summary || "Check-in facial"}</p></SoftCard>)}</div><p className="text-xs text-muted-foreground">A comparação organiza os dois momentos por data e horário. Ela não é uma avaliação médica.</p></section>}</Screen>;
}
