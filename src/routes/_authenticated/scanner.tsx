import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  CircleAlert,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { useApp } from "@/hooks/use-app";
import {
  findIngredientPairs,
  findRoutineIngredientPairs,
  identifyKnownActives,
  loadScans,
  loadVanity,
  saveScans,
  saveVanity,
  syncLabelScan,
  fetchSyncedScans,
  syncVanity,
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
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const pairs = findIngredientPairs(inci);
  const inventory = loadVanity(owner);
  const routinePairs = inci.trim()
    ? findRoutineIngredientPairs(inci, inventory.map((item) => item.ingredients).join(" "))
    : [];
  const actives = identifyKnownActives(inci);
  const allergyTerms = (data.prefs.allergies ?? "")
    .split(/[,;\n]/)
    .map((term) => term.trim())
    .filter((term) => term.length >= 3);
  const allergyMatches = allergyTerms.filter((term) =>
    inci.toLocaleLowerCase().includes(term.toLocaleLowerCase()),
  );
  const submit = () => {
    if (!name.trim() || !inci.trim()) return;
    const item = {
      id: crypto.randomUUID(),
      name: name.trim(),
      brand: brand.trim(),
      ingredients: inci.trim(),
      scannedAt: new Date().toISOString(),
      detectedConflicts: [...pairs, ...routinePairs],
      identifiedActives: actives,
    };
    const next = [item, ...saved].slice(0, 30);
    setSaved(next);
    setLastScan(item);
    setAdded(false);
    saveScans(owner, next);
    void syncLabelScan(owner, item).then((ok) => {
      if (!ok && owner !== "local")
        setNotice(
          "Salvo neste aparelho. A sincronização da conta depende de ativar as tabelas do Mylumire no Supabase.",
        );
    });
    setName("");
    setBrand("");
    setInci("");
  };
  useEffect(() => {
    let active = true;
    void fetchSyncedScans(owner).then((remote) => {
      if (!active || !remote?.length) return;
      const merged = [
        ...remote,
        ...loadScans(owner).filter((local) => !remote.some((r) => r.id === local.id)),
      ].slice(0, 30);
      setSaved(merged);
      saveScans(owner, merged);
    });
    return () => {
      active = false;
    };
  }, [owner]);

  const readLabel = async (image: File) => {
    setPhotoName(image.name);
    setReading(true);
    setProgress(0);
    setNotice("A preparar a leitura neste aparelho…");
    let worker: import("tesseract.js").Worker | undefined;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker("eng", 1, {
        logger: (message) => {
          if (message.status === "recognizing text")
            setProgress(Math.round(message.progress * 100));
        },
      });
      const result = await worker.recognize(image);
      const extracted = result.data.text.trim();
      if (!extracted) throw new Error("Não foi possível reconhecer o texto.");
      setInci(extracted);
      setNotice("Leitura concluída. Revise a lista de ingredientes antes de registrar.");
      if (!name.trim()) setName(image.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `${error.message} Você pode digitar os ingredientes abaixo.`
          : "A leitura falhou. Você pode digitar os ingredientes abaixo.",
      );
    } finally {
      await worker?.terminate();
      setReading(false);
    }
  };
  return (
    <Screen className="space-y-5">
      <header className="rounded-[2rem] border border-primary/10 bg-gradient-to-br from-[#e5f0eb] via-[#fcfbf8] to-[#f8e8d9] p-6 shadow-soft">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.15em] text-primary">
          <Sparkles size={15} /> Seu copiloto de skincare
        </p>
        <h1 className="mt-2 max-w-md font-display text-3xl font-bold tracking-tight text-foreground">
          Escolha melhor para a sua pele
        </h1>
        <p className="mt-2 text-sm font-medium leading-relaxed text-foreground/75">
          Fotografe o verso da embalagem. Nós traduzimos a lista de ingredientes para uma decisão
          mais clara sobre sua rotina.
        </p>
        <p className="mt-4 rounded-2xl bg-white/70 p-3 text-xs font-medium leading-relaxed text-foreground/75">
          Você pode fazer o primeiro escaneamento gratuitamente. Qualquer recurso pago será
          apresentado antes da cobrança, sem surpresa.
        </p>
      </header>
      <div className="grid grid-cols-2 rounded-2xl bg-secondary p-1" aria-label="Tipo de análise">
        <span className="rounded-xl bg-card px-3 py-2.5 text-center text-sm font-semibold text-primary shadow-sm">
          <ScanLine className="mr-1.5 inline" size={16} /> Rótulo
        </span>
        <Link
          to="/espelho"
          className="rounded-xl px-3 py-2.5 text-center text-sm text-muted-foreground transition hover:bg-card/70"
        >
          <Camera className="mr-1.5 inline" size={16} /> Check-in facial
        </Link>
      </div>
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
          <strong>Fotografe a lista de ingredientes</strong>
          <span className="text-xs text-muted-foreground">
            {reading
              ? `Lendo rótulo… ${progress}%`
              : photoName || "Toque para fotografar ou escolher o rótulo"}
          </span>
          <span className="max-w-[18rem] text-[11px] leading-relaxed text-muted-foreground">
            É a relação de substâncias escrita no verso da embalagem. “INCI” é apenas o nome técnico
            dessa lista.
          </span>
          <span className="mt-1 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground">
            <Camera size={16} /> {reading ? "Processando no aparelho" : "Fotografar rótulo"}
          </span>
        </span>
        <input
          ref={file}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          aria-label="Fotografar rótulo"
          disabled={reading}
          onChange={(e) => {
            const image = e.target.files?.[0];
            if (image) void readLabel(image);
            e.currentTarget.value = "";
          }}
        />
      </button>
      <SoftCard className="space-y-4">
        <div>
          <p className="font-semibold">Ou digite os ingredientes</p>
          <p className="mt-1 text-xs text-muted-foreground">
            A foto é processada neste aparelho e descartada após a leitura. Confira a transcrição
            antes de registrar: nomes técnicos e texto pequeno podem ser reconhecidos
            incorretamente.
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
        {notice && (
          <p
            role="status"
            className="rounded-xl bg-secondary p-3 text-xs leading-relaxed text-foreground"
          >
            {notice}
          </p>
        )}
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
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="inci">Lista de ingredientes</Label>
            <span className="text-[11px] text-muted-foreground">Também chamada de INCI</span>
          </div>
          <Textarea
            id="inci"
            rows={4}
            value={inci}
            onChange={(e) => setInci(e.target.value)}
            placeholder="Cole ou digite os ingredientes separados por vírgula"
          />
        </div>
        {actives.length > 0 && (
          <div className="rounded-2xl bg-secondary p-3 text-sm">
            <strong className="text-foreground">Ativos reconhecidos</strong>
            <p className="mt-1 text-muted-foreground">{actives.join(" · ")}</p>
          </div>
        )}
        {routinePairs.length > 0 && (
          <div className="rounded-2xl border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-950">
            <CircleAlert size={17} className="mr-2 inline" />
            Atenção à combinação na rotina: {routinePairs.map((p) => p.join(" + ")).join("; ")}. Ela
            pode aumentar a irritação quando usada no mesmo período. Revise as instruções dos
            produtos; isto não confirma incompatibilidade ou reação individual.
          </div>
        )}
        {allergyMatches.length > 0 && (
          <div className="rounded-2xl border border-red-300/70 bg-red-50 p-3 text-sm text-red-950">
            <CircleAlert size={17} className="mr-2 inline" />
            <strong>Alerta de sensibilidade informada:</strong> {allergyMatches.join(", ")}. Confira
            a embalagem e evite usar o produto até conversar com um profissional de saúde.
          </div>
        )}
        {inci.trim() && pairs.length === 0 && routinePairs.length === 0 && actives.length === 0 && (
          <p className="rounded-xl bg-secondary p-3 text-xs text-muted-foreground">
            Ainda não reconhecemos ativos conhecidos nesta lista. Isso não significa que o produto
            seja compatível: confira a transcrição e as instruções da embalagem.
          </p>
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
            const newItem = loadVanity(owner)[0];
            if (newItem) void syncVanity(owner, [newItem]);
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
