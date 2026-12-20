import { BackButton } from "@/components/app/BackButton";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, ScanFace, Check } from "lucide-react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { pageHead } from "@/lib/head";
import { latestGuide, guidePoints } from "@/lib/mirror/latest";
import { useMirrorDetails } from "@/components/app/MirrorDetails";
export const Route = createFileRoute("/_authenticated/guia")({
  head: () => pageHead("Guia de cuidados", "Seu check-in mais recente e os próximos cuidados."),
  component: Guia,
});
function Guia() {
  const { t, data, locale, draftGuide, toggleChecklist, setDraftGuide } = useApp();
  const entry = latestGuide(data.entries, draftGuide);
  const points = guidePoints(entry);
  const details = useMirrorDetails(points, entry?.summary ?? "");
  const completed = entry?.checklist.filter((c) => c.done).length ?? 0;
  return (
    <Screen>
      <header className="flex items-center gap-3">
        <BackButton />
        <h1 className="flex-1 text-2xl font-semibold">{t("guide.title")}</h1>
        {entry && details.sound()}
      </header>
      {!entry ? (
        <SoftCard className="mt-6 space-y-4">
          <h2 className="text-xl font-semibold">{t("guide.begin")}</h2>
          <p>{t("guide.empty")}</p>
        </SoftCard>
      ) : (
        <>
          <SoftCard className="mt-5 space-y-3 bg-secondary">
            <p className="text-sm">
              {new Date(entry.date).toLocaleString(locale, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
            <h2 className="text-lg font-semibold">{entry.summary}</h2>
            {entry.id === "draft" && <p className="text-xs">{t("guide.draft")}</p>}
            {!!entry.checklist.length && (
              <>
                <p className="text-sm">
                  {t("checkin.checklist")} · {completed}/{entry.checklist.length}
                </p>
                <progress
                  className="block h-2 w-full accent-primary"
                  value={completed}
                  max={entry.checklist.length}
                />
              </>
            )}
          </SoftCard>
          <ul className="mt-4 divide-y rounded-3xl bg-card px-4 shadow-soft">
            {points.map((p, i) => {
              const item = entry.checklist.find((c) => c.zone === p.zone);
              return (
                <li key={p.id} className="flex items-start gap-2 py-3">
                  {item && (
                    <button
                      className="grid size-11 shrink-0 place-items-center"
                      aria-pressed={item.done}
                      aria-label={item.label}
                      onClick={() => {
                        if (entry.id === "draft")
                          setDraftGuide({
                            ...entry,
                            checklist: entry.checklist.map((c) =>
                              c.id === item.id ? { ...c, done: !c.done } : c,
                            ),
                          });
                        else toggleChecklist(entry.id, item.id);
                      }}
                    >
                      <span
                        className={
                          "grid size-6 place-items-center rounded-full border border-primary " +
                          (item.done ? "bg-primary text-primary-foreground" : "")
                        }
                      >
                        {item.done && <Check size={16} />}
                      </span>
                    </button>
                  )}
                  <button
                    className="flex flex-1 items-center gap-3 py-2 text-left"
                    aria-haspopup="dialog"
                    onClick={() => details.open(i)}
                  >
                    <span className="flex-1">
                      <strong>{t(`zone.${p.zone}`)}</strong>
                      <span className="mt-1 block text-sm text-muted-foreground">{p.tip}</span>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
          {details.popup}
        </>
      )}
      <Button asChild size="touch" className="my-6 w-full">
        <Link to="/espelho">
          <ScanFace />
          {t("mirror.title")}
        </Link>
      </Button>
    </Screen>
  );
}
