import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarClock, CirclePlus, Droplets, Moon, Sun, Trash2 } from "lucide-react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { useApp } from "@/hooks/use-app";
import {
  fetchSyncedVanity,
  loadVanity,
  removeSyncedVanity,
  saveVanity,
  syncVanity,
  type VanityItem,
} from "@/lib/skincare";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/bancada")({
  head: () => ({ meta: [{ title: "Minha bancada | Mylumire" }] }),
  component: Bancada,
});

const categoryName = {
  cleansing: "Limpeza",
  treatment: "Tratamento e sérum",
  moisturizer: "Hidratação",
  sunscreen: "Proteção solar",
} as const;

function Bancada() {
  const { session } = useApp();
  const owner = session?.userId ?? "local";
  const [items, setItems] = useState<VanityItem[]>(() => loadVanity(owner));
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [phase, setPhase] = useState<VanityItem["phase"]>("both");
  const [category, setCategory] = useState<VanityItem["category"]>("treatment");
  const [syncMessage, setSyncMessage] = useState("");

  useEffect(() => {
    let active = true;
    void fetchSyncedVanity(owner).then((remote) => {
      if (!active || !remote) return;
      const merged = [
        ...remote,
        ...loadVanity(owner).filter((local) => !remote.some((item) => item.id === local.id)),
      ];
      setItems(merged);
      saveVanity(owner, merged);
    });
    return () => {
      active = false;
    };
  }, [owner]);

  const add = () => {
    if (!name.trim()) return;
    const next = [
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        brand: brand.trim(),
        phase,
        category,
        ingredients: "",
        addedAt: new Date().toISOString(),
      },
      ...items,
    ];
    setItems(next);
    saveVanity(owner, next);
    void syncVanity(owner, [next[0]]).then((ok) => {
      if (!ok && owner !== "local")
        setSyncMessage(
          "Produto guardado neste aparelho. Para sincronizar entre dispositivos, ative as tabelas do Mylumire no Supabase.",
        );
      else if (ok) setSyncMessage("Produto sincronizado com sua conta.");
    });
    setName("");
    setBrand("");
  };
  const remove = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    saveVanity(owner, next);
    void removeSyncedVanity(owner, id);
  };
  const groups = [
    { label: "Manhã", icon: Sun, items: items.filter((item) => item.phase !== "night") },
    { label: "Noite", icon: Moon, items: items.filter((item) => item.phase !== "morning") },
  ];

  return (
    <Screen className="space-y-5">
      <header className="pt-4">
        <p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">Sua rotina</p>
        <h1 className="mt-2 font-display text-3xl font-semibold">Minha bancada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Organize os produtos que você já usa e encontre sobreposições na rotina.
        </p>
      </header>
      <SoftCard className="space-y-4">
        <h2 className="font-semibold">Adicionar produto</h2>
        <div className="space-y-2">
          <Label htmlFor="vanity-name">Nome</Label>
          <Input
            id="vanity-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: hidratante facial"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vanity-brand">Marca</Label>
          <Input
            id="vanity-brand"
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
            placeholder="Opcional"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Etapa</Label>
            <Select
              value={category}
              onValueChange={(value) => setCategory(value as VanityItem["category"])}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(categoryName).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Turno</Label>
            <Select value={phase} onValueChange={(value) => setPhase(value as VanityItem["phase"])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="morning">Manhã</SelectItem>
                <SelectItem value="night">Noite</SelectItem>
                <SelectItem value="both">Dia e noite</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button size="touch" className="w-full" disabled={!name.trim()} onClick={add}>
          <CirclePlus /> Adicionar à bancada
        </Button>
      </SoftCard>
      {syncMessage && (
        <p role="status" className="text-center text-xs text-muted-foreground">
          {syncMessage}
        </p>
      )}
      {groups.map((group) => {
        const Icon = group.icon;
        return (
          <section key={group.label} className="space-y-3">
            <h2 className="flex items-center gap-2 font-semibold">
              <Icon size={18} className="text-primary" /> {group.label}
              <span className="text-xs text-muted-foreground">· {group.items.length}</span>
            </h2>
            {group.items.length ? (
              group.items.map((item) => (
                <SoftCard key={item.id} className="flex items-center gap-3 p-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary">
                    <Droplets size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong>{item.name}</strong>
                    <p className="text-xs text-muted-foreground">
                      {item.brand || "Marca não informada"} · {categoryName[item.category]}
                    </p>
                  </div>
                  <button
                    className="grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
                    onClick={() => remove(item.id)}
                    aria-label={"Remover " + item.name}
                  >
                    <Trash2 size={17} />
                  </button>
                </SoftCard>
              ))
            ) : (
              <SoftCard className="py-4 text-sm text-muted-foreground">
                Ainda não há produtos para este turno.
              </SoftCard>
            )}
          </section>
        );
      })}
      <Link
        to="/guia"
        className="flex items-center justify-center gap-2 rounded-2xl bg-secondary p-4 text-sm font-semibold"
      >
        <CalendarClock size={18} /> Protocolos express de 5 minutos
      </Link>
    </Screen>
  );
}
