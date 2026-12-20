import { LocalPhotos } from "@/components/app/LocalPhotos";
import { BackButton } from "@/components/app/BackButton";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { enUS, es, pt, ptBR } from "date-fns/locale";
import { Plus, Trash2 } from "lucide-react";
import { FaceIllustration } from "@/components/app/FaceIllustration";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { useApp } from "@/hooks/use-app";
import type { FaceZone } from "@/lib/analysis-contract";

import { pageHead } from "@/lib/head";
import type { Locale } from "@/lib/i18n";
import type { DiaryEntry } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () =>
    pageHead(
      "Diário",
      "Acompanhe seus cuidados, o calendário de check-ins, o histórico por zona e os lembretes.",
    ),
  component: Diario,
});

const DATE_LOCALES = { "pt-BR": ptBR, "pt-PT": pt, en: enUS, "es-ES": es, "es-419": es } as const;
const INTL: Record<Locale, string> = {
  "pt-BR": "pt-BR",
  "pt-PT": "pt-PT",
  en: "en-US",
  "es-ES": "es-ES",
  "es-419": "es-419",
};
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

function Diario() {
  const { t, data, locale, toggleChecklist, addReminder, updateReminder, removeReminder } =
    useApp();
  const { entries, reminders, prefs } = data;
  const latest = entries[0];
  const [day, setDay] = useState<Date | undefined>(undefined);
  const [zone, setZone] = useState<FaceZone | null>(null);
  const [selected, setOpen] = useState<DiaryEntry | null>(null);
  const open = entries.find((e) => e.id === selected?.id) ?? null;
  const [newLabel, setNewLabel] = useState("");
  const [newTime, setNewTime] = useState("08:00");

  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? "diary.morning" : hour < 18 ? "diary.afternoon" : "diary.evening");
  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat(INTL[locale], {
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
      }),
    [locale],
  );

  const entryDays = useMemo(() => entries.map((e) => new Date(e.date)), [entries]);
  const zones = useMemo(
    () => [...new Set(entries.flatMap((e) => e.hotspots.map((h) => h.zone)))],
    [entries],
  );
  const filtered = entries.filter(
    (e) =>
      (!zone || e.hotspots.some((h) => h.zone === zone)) &&
      (!day || sameDay(new Date(e.date), day)),
  );

  const doneCount = latest?.checklist.filter((c) => c.done).length ?? 0;
  const total = latest?.checklist.length ?? 0;

  return (
    <Screen>
      <header>
        <p className="text-sm text-muted-foreground">
          {new Intl.DateTimeFormat(INTL[locale], {
            weekday: "long",
            day: "numeric",
            month: "long",
          }).format(new Date())}
        </p>
        <div className="flex items-center gap-3">
          <BackButton />
          <h1 className="text-2xl font-semibold">
            {greeting}
            {prefs.displayName ? `, ${prefs.displayName}` : ""}
          </h1>
        </div>
      </header>

      {!latest ? (
        <SoftCard className="mt-6 text-center">
          <h2 className="text-lg font-semibold">{t("diary.emptyTitle")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("diary.emptyText")}</p>
          <Button asChild size="touch" className="mt-5 w-full">
            <Link to="/espelho">{t("diary.emptyCta")}</Link>
          </Button>
        </SoftCard>
      ) : (
        <SoftCard className="mt-6">
          <h2 className="text-lg font-semibold">{t("diary.progress")}</h2>
          <p className="mt-1 text-sm text-muted-foreground" data-testid="progress-count">
            {t("diary.progressCount", { done: doneCount, total })}
          </p>
          <Progress
            value={total ? (doneCount / total) * 100 : 0}
            className="mt-3 h-2"
            aria-label={t("diary.progress")}
          />
          <ul className="mt-3">
            {latest.checklist.map((c) => (
              <li key={c.id}>
                <label
                  htmlFor={`d-${c.id}`}
                  className="flex min-h-12 cursor-pointer items-center gap-3 py-1"
                >
                  <Checkbox
                    id={`d-${c.id}`}
                    className="size-6"
                    checked={c.done}
                    onCheckedChange={() => toggleChecklist(latest.id, c.id)}
                  />
                  <span className={c.done ? "text-muted-foreground line-through" : ""}>
                    {c.label}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </SoftCard>
      )}

      <SoftCard className="mt-4 px-3">
        <h2 className="px-2 text-lg font-semibold">{t("diary.calendar")}</h2>
        <Calendar
          mode="single"
          selected={day}
          onSelect={setDay}
          locale={DATE_LOCALES[locale]}
          modifiers={{ hasEntry: entryDays }}
          modifiersClassNames={{
            hasEntry:
              "relative after:pointer-events-none after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-brand",
          }}
          className="mx-auto mt-2 bg-transparent p-0 [--cell-size:2.5rem]"
        />
      </SoftCard>

      <section className="mt-6" aria-labelledby="historico">
        <h2 id="historico" className="text-lg font-semibold">
          {t("diary.history")}
        </h2>
        {zones.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <ZoneChip selected={zone === null} onClick={() => setZone(null)}>
              {t("diary.allZones")}
            </ZoneChip>
            {zones.map((z) => (
              <ZoneChip key={z} selected={zone === z} onClick={() => setZone(z)}>
                {t(`zone.${z}`)}
              </ZoneChip>
            ))}
          </div>
        ) : null}
        {filtered.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {entries.length === 0 ? t("diary.emptyText") : t("diary.noEntriesDay")}
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {filtered.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => setOpen(e)}
                  className="w-full rounded-3xl bg-card p-4 text-left shadow-soft"
                >
                  <p className="text-sm font-semibold">{fmt.format(new Date(e.date))}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.summary}</p>
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    {e.source === "example" ? (
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                        {t("checkin.exampleLabel")}
                      </span>
                    ) : null}
                    {e.hotspots.map((h) => (
                      <span
                        key={h.id}
                        className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                      >
                        {t(`zone.${h.zone}`)}
                      </span>
                    ))}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <SoftCard className="mt-6">
        <h2 className="text-lg font-semibold">{t("diary.reminders")}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("diary.remindersNote")}</p>
        <ul className="mt-3 divide-y divide-border">
          {reminders.map((r) => (
            <li
              key={r.id}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-2 py-2"
            >
              <span className="truncate text-sm font-medium">{r.label}</span>
              <Input
                type="time"
                aria-label={`${t("diary.reminderTime")}: ${r.label}`}
                value={r.time}
                onChange={(e) => updateReminder(r.id, { time: e.target.value })}
                className="h-11 w-[6.5rem]"
              />
              <Switch
                aria-label={r.label}
                checked={r.enabled}
                onCheckedChange={(v) => updateReminder(r.id, { enabled: v })}
              />
              <Button
                variant="ghost"
                size="icon-touch"
                aria-label={`${t("diary.reminderRemove")}: ${r.label}`}
                onClick={() => removeReminder(r.id)}
              >
                <Trash2 aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addReminder(newLabel.trim() || t("diary.reminderDefault"), newTime);
            setNewLabel("");
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="rem-label">{t("diary.reminderLabel")}</Label>
            <Input
              id="rem-label"
              maxLength={60}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={t("diary.reminderDefault")}
              className="h-11"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rem-time">{t("diary.reminderTime")}</Label>
            <Input
              id="rem-time"
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="h-11 w-[6.5rem]"
            />
          </div>
          <Button type="submit" variant="secondary" size="touch" className="col-span-2">
            <Plus aria-hidden />
            {t("diary.reminderAdd")}
          </Button>
        </form>
      </SoftCard>

      <Drawer
        open={open !== null}
        onOpenChange={(o) => {
          if (!o) setOpen(null);
        }}
      >
        <DrawerContent className="mx-auto max-h-[90dvh] max-w-md rounded-t-3xl bg-card">
          {open ? (
            <div
              className="overflow-y-auto px-5"
              style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom))" }}
            >
              <DrawerHeader className="px-0 text-left">
                <DrawerTitle className="font-display text-xl">{t("diary.entryPoints")}</DrawerTitle>
                <DrawerDescription>{fmt.format(new Date(open.date))}</DrawerDescription>
              </DrawerHeader>
              {open.source !== "example" && <LocalPhotos key={open.id} entry={open} />}
              <div className="mx-auto w-48">
                <FaceIllustration points={open.hotspots} label={t("diary.faceAlt")} />
              </div>
              {open.checklist.map((c) => (
                <label key={c.id} className="flex min-h-11 items-center gap-3 text-sm">
                  <Checkbox
                    checked={c.done}
                    onCheckedChange={() => toggleChecklist(open.id, c.id)}
                  />
                  {c.label}
                </label>
              ))}
              <ul className="mt-4 space-y-3">
                {open.hotspots.map((h) => (
                  <li key={h.id} className="rounded-2xl bg-secondary p-3 text-secondary-foreground">
                    <p className="text-xs font-semibold uppercase tracking-wide">
                      {t(`zone.${h.zone}`)}
                    </p>
                    <p className="font-medium">{h.title}</p>
                    <p className="text-sm">{h.tip}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </DrawerContent>
      </Drawer>
    </Screen>
  );
}

function ZoneChip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-full px-4 text-sm font-medium",
        selected ? "bg-primary text-primary-foreground" : "bg-card text-foreground shadow-soft",
      )}
    >
      {children}
    </button>
  );
}
