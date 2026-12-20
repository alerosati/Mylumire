import type { SupabaseClient } from "@supabase/supabase-js";
import {
  asOptions,
  FOCUS_OPTIONS,
  SKIN_OPTIONS,
  sanitizeEntry,
  type UserData,
  type Reminder,
} from "./store";

type Snapshot = { data: UserData; locale: string };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function profileFields({ data: { prefs }, locale }: Snapshot) {
  return {
    display_name: prefs.displayName,
    style_intent: prefs.intent,
    focus: prefs.focus,
    skin_type: prefs.skinType,
    tone: prefs.tone,
    voice_enabled: prefs.voice,
    locale,
  };
}

export function profileChanges(before: Snapshot, after: Snapshot) {
  const old = profileFields(before);
  const next = profileFields(after);
  const changes: Record<string, unknown> = {};
  for (const key of Object.keys(next) as Array<keyof typeof next>) {
    if (!same(old[key], next[key])) changes[key] = next[key];
  }
  if (!before.data.prefs.onboarded && after.data.prefs.onboarded)
    changes["onboarded_at"] = new Date().toISOString();
  return changes;
}

export async function download(
  db: SupabaseClient,
  owner: string,
  local: Snapshot,
): Promise<Snapshot> {
  const { data: profile } = await db
    .from("profiles")
    .select("*")
    .eq("id", owner)
    .single()
    .throwOnError();
  const entries: UserData["entries"] = [];
  for (let offset = 0; ; offset += 100) {
    const { data: rows } = await db
      .from("mirror_sessions")
      .select(
        "id,source,created_at,overall_summary,hotspots,checklist_items(id,label,face_zone,done,position)",
      )
      .eq("user_id", owner)
      .order("created_at", { ascending: false })
      .order("id")
      .order("position", { referencedTable: "checklist_items" })
      .range(offset, offset + 99)
      .throwOnError();
    for (const row of rows) {
      entries.push(
        sanitizeEntry({
          id: row.id,
          source: row.source,
          date: row.created_at,
          summary: row.overall_summary,
          hotspots: row.hotspots,
          checklist: row.checklist_items.map((c: { face_zone: string | null }) => ({
            ...c,
            zone: c.face_zone,
          })),
        }),
      );
    }
    if (rows.length < 100) break;
  }
  const { data: reminders } = await db
    .from("reminders")
    .select("id,label,time_of_day,enabled")
    .eq("user_id", owner)
    .order("created_at")
    .throwOnError();
  return {
    locale: profile.locale,
    data: {
      prefs: {
        identity:local.data.prefs.identity,displayName: profile.display_name,
        intent: profile.style_intent,
        focus: asOptions(profile.focus, FOCUS_OPTIONS),
        skinType: asOptions(profile.skin_type, SKIN_OPTIONS),
        tone: profile.tone,
        voice: profile.voice_enabled,
        onboarded: !!profile.onboarded_at,
        cameraConsentAt: local.data.prefs.cameraConsentAt,
      },
      entries,
      reminders: reminders.map((r) => ({
        id: r.id,
        label: r.label,
        time: r.time_of_day.slice(0, 5),
        enabled: r.enabled,
      })),
    },
  };
}

export function mergeInitial(remote: Snapshot, local: Snapshot): Snapshot {
  if (remote.data.prefs.onboarded || !local.data.prefs.onboarded) return remote;
  const missing = <T extends { id: string }>(saved: T[], cached: T[]) =>
    cached.filter((c) => !saved.some((s) => s.id === c.id));
  return {
    locale: local.locale,
    data: {
      prefs: {
        ...local.data.prefs,
        displayName: local.data.prefs.displayName || remote.data.prefs.displayName,
      },
      entries: [...missing(remote.data.entries, local.data.entries), ...remote.data.entries],
      reminders: [
        ...remote.data.reminders,
        ...missing(remote.data.reminders, local.data.reminders),
      ],
    },
  };
}

function reminderRow(r: Reminder, owner: string) {
  return {
    id: r.id,
    user_id: owner,
    label: r.label,
    time_of_day: r.time,
    enabled: r.enabled,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  };
}

export async function upload(db: SupabaseClient, owner: string, before: Snapshot, after: Snapshot) {
  const oldEntries = new Map(before.data.entries.map((e) => [e.id, e]));
  for (const raw of after.data.entries) {
    const old = oldEntries.get(raw.id);
    if (old === raw) continue;
    const entry = sanitizeEntry(raw);
    if (!old) {
      await db.rpc("save_mirror_entry", { entry, expected_owner: owner }).throwOnError();
    }
    for (const [position, item] of entry.checklist.entries()) {
      if (old && old.checklist[position]?.done === item.done) continue;
      await db
        .from("checklist_items")
        .update({ done: item.done })
        .eq("user_id", owner)
        .eq("session_id", entry.id)
        .eq("position", position)
        .select("id")
        .single()
        .throwOnError();
    }
  }
  const oldReminders = new Map(before.data.reminders.map((r) => [r.id, r]));
  for (const r of after.data.reminders) {
    if (!same(oldReminders.get(r.id), r))
      await db.from("reminders").upsert(reminderRow(r, owner)).throwOnError();
    oldReminders.delete(r.id);
  }
  for (const id of oldReminders.keys()) {
    await db.from("reminders").delete().eq("user_id", owner).eq("id", id).throwOnError();
  }
  const changes = profileChanges(before, after);
  if (Object.keys(changes).length)
    await db.from("profiles").update(changes).eq("id", owner).select("id").single().throwOnError();
}

export type SyncStatus = "local" | "saving" | "saved" | "offline";

// Serialize writes for one account. A pending baseline lets us replay only edits,
// never the entire stale cache, after losing connectivity or closing the tab.
export function accountSync(
  db: SupabaseClient,
  owner: string,
  report: (value: SyncStatus) => void,
) {
  const key = "mylumire.pending." + owner;
  let baseline: Snapshot;
  let current: Snapshot;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | undefined;
  let stopped = false;
  let available = false;
  function remember(value?: Snapshot) {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    } catch {
      /* In-memory retry is still available. */
    }
  }
  async function drain() {
    while (!stopped && baseline !== current) {
      const target = current;
      await upload(db, owner, baseline, target);
      if (stopped) return;
      baseline = target;
      remember(baseline === current ? undefined : baseline);
    }
    if (!stopped) report("saved");
  }
  function flush() {
    clearTimeout(timer);
    if (stopped || !available || current === baseline) return;
    if (!running)
      running = drain()
        .catch(() => {
          if (!stopped) report("offline");
        })
        .finally(() => {
          running = undefined;
        });
    return running;
  }
  function change(snapshot: Snapshot) {
    if (stopped || !available) return;
    current = snapshot;
    remember(baseline);
    report("saving");
    clearTimeout(timer);
    timer = setTimeout(flush, 350);
  }
  async function init(local: Snapshot) {
    let pending: Snapshot | undefined;
    try {
      pending = JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      /* no cache */
    }
    current = local;
    baseline = pending || local;
    try {
      if (pending) {
        await upload(db, owner, pending, local);
        if (stopped) return local;
        baseline = local;
        remember();
      }
      const remote = await download(db, owner, local);
      if (stopped) return local;
      available = true;
      baseline = remote;
      current = mergeInitial(remote, local);
      if (current !== remote) change(current);
      else report("saved");
      return current;
    } catch (err) {
      if (!stopped) {
        const code = (err as { code?: string })?.code;
        available = code !== "PGRST205" && code !== "42P01";
        report(available ? "offline" : "local");
      }
      return local;
    }
  }
  return {
    init,
    change,
    flush,
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
