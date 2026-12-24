import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowRight, Camera, Check, CircleAlert, ScanLine, ShieldCheck } from "lucide-react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { useApp } from "@/hooks/use-app";
import {
  findIngredientPairs,
  loadScans,
  loadVanity,
  saveScans,
  saveVanity,
  type LabelScan,
} from "@/lib/skincare";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/scanner")({
  head: () => ({ meta: [{ title: "Scanner de rótulos | Mylumire" }] }),
  component: Scanner,
});

function Scanner() {
  const { session, data } = useApp();
  const owner = session?.userId ?? "local";
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [inci, setInci] = useState("");
  const [saved, setSaved] = useState<LabelScan[]>(() => loadScans(owner));
  const [photoName, setPhotoName] = useState("");
  const [lastScan, setLastScan] = useState<LabelScan | null>(null);
  const [added, setAdded] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const pairs = findIngredientPairs(inci);
  const submit = () => {
    if (!name.trim() || !inci.trim()) return;
    const item = {
      id: crypto.randomUUID(),
      name: name.trim(),
      brand: brand.trim(),
      ingredients: inci.trim(),
      scannedAt: new Date().toISOString(),
    };
    const next = [item, ...saved].slice(0, 30);
    setSaved(next);
    setLastScan(item);
    setAdded(false);
    saveScans(owner, next);
    setName("");
    setBrand("");
    setInci("");
  };
  return (
    <Screen className="space-y-5">
      <header className="pt-4">
        <p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">
          Mylumire · Auditoria cosmética
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold">
          Confira o rótulo antes de comprar
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Registre os ingredientes e revise sua rotina de skincare com mais contexto.
        </p>
      </header>
      <button
        type="button"
        onClick={() => file.current?.click()}
        className="group relative grid min-h-48 w-full place-items-center overflow-hidden rounded-[2rem] border border-primary/15 bg-gradient-to-br from-secondary via-card to-[#f5e6d5] p-6 text-center shadow-soft"
      >
        <span className="absolute -right-8 -top-10 size-40 rounded-full border border-white/75" />
        <span className="absolute -bottom-16 -left-7 size-48 rounded-full border border-primary/10" />
        <span className="relative grid justify-items-center gap-3">
          <span className="grid size-16 place-items-center rounded-3xl bg-card text-primary shadow-lg">
            <ScanLine size={30} />
          </span>
          <strong>Fotografe a lista INCI</strong>
          <span className="text-xs text-muted-foreground">
            {photoName || "Toque para escolher a imagem do rótulo"}
          </span>
          <span className="mt-1 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground">
            <Camera size={16} /> Escolher foto
          </span>
        </span>
        <input
          ref={file}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          aria-label="Fotografar rótulo"
          onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? "")}
        />
      </button>
      <SoftCard className="space-y-4">
        <div>
          <p className="font-semibold">Ou digite os ingredientes</p>
          <p className="mt-1 text-xs text-muted-foreground">
            A leitura automática por OCR será conectada numa próxima etapa. Confira a transcrição
            manualmente.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="product">Produto</Label>
          <Input
            id="product"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: sérum facial"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="brand">Marca, se souber</Label>
          <Input
            id="brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Nome da marca"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="inci">Ingredientes INCI</Label>
          <Textarea
            id="inci"
            rows={4}
            value={inci}
            onChange={(e) => setInci(e.target.value)}
            placeholder="Cole ou digite os ingredientes separados por vírgula"
          />
        </div>
        {pairs.length > 0 && (
          <div className="rounded-2xl border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-950">
            <CircleAlert size={17} className="mr-2 inline" />
            Possível combinação que merece revisão: {pairs.map((p) => p.join(" + ")).join("; ")}.
            Consulte a embalagem e um profissional qualificado.
          </div>
        )}
        <Button
          size="touch"
          className="w-full"
          disabled={!name.trim() || !inci.trim()}
          onClick={submit}
        >
          <Check size={17} /> Registrar rótulo
        </Button>
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" />
          Informação cosmética preliminar, sem diagnóstico ou garantia de compatibilidade
          dermatológica.
        </p>
      </SoftCard>
      {lastScan && !added && (
        <Button
          variant="secondary"
          size="touch"
          className="w-full"
          onClick={() => {
            const items = loadVanity(owner);
            saveVanity(owner, [
              {
                id: crypto.randomUUID(),
                name: lastScan.name,
                brand: lastScan.brand,
                phase: "both",
                category: "treatment",
                ingredients: lastScan.ingredients,
                addedAt: new Date().toISOString(),
              },
              ...items,
            ]);
            setAdded(true);
          }}
        >
          Adicionar à minha bancada
        </Button>
      )}
      {lastScan && added && (
        <p className="text-center text-sm text-primary">Adicionado à bancada.</p>
      )}
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Recentes</h2>
        <span className="text-xs text-muted-foreground">{saved.length}</span>
      </div>
      {saved.slice(0, 3).map((s) => (
        <SoftCard key={s.id} className="flex items-center justify-between py-4">
          <span>
            <strong>{s.name}</strong>
            <small className="block text-muted-foreground">
              {s.brand || "Marca não informada"}
            </small>
          </span>
          <ArrowRight size={18} className="text-primary" />
        </SoftCard>
      ))}
      <Link
        className="block pb-5 text-center text-sm text-primary underline-offset-4 hover:underline"
        to="/bancada"
      >
        Ver rotina de {data.prefs.displayName || "skincare"}
      </Link>
    </Screen>
  );
}
