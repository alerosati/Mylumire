import { useState, useEffect } from "react";
import { toast } from "sonner";
import { devicePhoto } from "@/lib/mirror/photos";
import { useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import type { DiaryEntry } from "@/lib/store";

export function LocalPhotos({ entry }: { entry: DiaryEntry }) {
  const { data, session, t, locale } = useApp();
  const owner = session?.userId;
  const [pair, setPair] = useState<{ url: string; date: string }[]>([]);
  const [compare, setCompare] = useState(false);
  const [removed, setRemoved] = useState(false);
  useEffect(() => {
    if (!owner || removed) return;
    let cancelled = false;
    const urls: { url: string; date: string }[] = [];
    void (async () => {
      for (const item of [
        entry,
        ...data.entries.filter(
          (e) => e.source !== "example" && Date.parse(e.date) < Date.parse(entry.date),
        ),
      ]) {
        const blob = await devicePhoto(owner, item.id);
        if (cancelled) return;
        if (!blob && item.id === entry.id) return;
        if (!blob) continue;
        urls.push({ url: URL.createObjectURL(blob), date: item.date });
        setPair([...urls]);
        if (urls.length === 2) break;
      }
    })().catch(() => {
      if (!cancelled) toast.error(t("mirror.photoError"));
    });
    return () => {
      cancelled = true;
      urls.forEach((x) => URL.revokeObjectURL(x.url));
    };
  }, [entry, owner, removed, data.entries, t]);
  if (!owner || removed || !pair.length) return null;
  return (
    <div className="mb-4">
      <div className="flex gap-2">
        {(compare ? [...pair].reverse() : pair.slice(0, 1)).map((item) => (
          <figure className="min-w-0 flex-1 text-center" key={item.date}>
            <img
              className="mx-auto max-h-72 rounded-2xl"
              src={item.url}
              alt={t("mirror.previewAlt")}
            />
            <figcaption className="mt-1 text-xs">
              {new Date(item.date).toLocaleString(locale)}
            </figcaption>
          </figure>
        ))}
      </div>
      {pair.length === 2 && (
        <Button
          className="mt-2 w-full"
          variant={compare ? "secondary" : "outline"}
          aria-pressed={compare}
          onClick={() => setCompare(!compare)}
        >
          {t("mirror.compare")}
        </Button>
      )}
      {compare && <p className="mt-2 text-sm">{t("mirror.compareNote")}</p>}
      <Button
        variant="ghost"
        className="w-full text-destructive"
        onClick={async () => {
          if (!confirm(t("mirror.confirm"))) return;
          try {
            await devicePhoto(owner, entry.id, null);
            setRemoved(true);
          } catch {
            toast.error(t("mirror.photoError"));
          }
        }}
      >
        {t("mirror.remove")}
      </Button>
    </div>
  );
}
