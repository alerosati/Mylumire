import { identity } from "@/lib/identity";
import { accountSync, type SyncStatus } from "@/lib/account-sync";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isRole, type Role } from "@/lib/access";
import { normalizeLocale, translate, type Locale, type MessageKey } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";
import {
  DEMO_FLAG_KEY,
  LOCALE_KEY,
  clearData,
  emptyData,
  loadData,
  newId,
  sanitizeEntry,
  saveData,
  type DiaryEntry,
  type Prefs,
  type Reminder,
  type UserData,
} from "@/lib/store";

export type Session = {
  mode: "account";
  userId: string;
  email: string | null;
  role: Role;
};

type AppContextValue = {
  /** false até o estado do aparelho ser lido (evita piscar telas protegidas). */
  ready: boolean;
  session: Session | null;
  data: UserData;
  locale: Locale;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  setLocale: (l: Locale) => void;
  signOut: () => Promise<void>;
  updatePrefs: (p: Partial<Prefs>) => void;
  draftGuide: DiaryEntry | null;
  setDraftGuide: (entry: DiaryEntry | null) => void;
  saveEntry: (e: Omit<DiaryEntry, "id" | "date">) => DiaryEntry;
  toggleChecklist: (entryId: string, itemId: string) => void;
  addReminder: (label: string, time: string) => void;
  updateReminder: (id: string, patch: Partial<Omit<Reminder, "id">>) => void;
  removeReminder: (id: string) => void;
  clearAll: () => Promise<void>;
  syncStatus: SyncStatus;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [draftGuide, setDraftGuide] = useState<DiaryEntry | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [data, setData] = useState<UserData>(emptyData);
  const [locale, setLocaleState] = useState<Locale>("pt-BR");
  const sessionRef = useRef<Session | null>(null);

  const cache = useRef(emptyData());
  const language = useRef<Locale>("pt-BR");
  const sync = useRef<ReturnType<typeof accountSync> | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");

  const reset = useCallback(() => {
    sync.current?.stop();
    sync.current = null;
    sessionRef.current = null;
    setDraftGuide(null);
    setSession(null);
    cache.current = emptyData();
    setData(cache.current);
    setSyncStatus("local");
    setReady(true);
  }, []);

  useEffect(() => {
    const db = getSupabase();
    if (!db) {
      reset();
      return;
    }
    let generation = 0;
    let loading = "";
    const { data: sub } = db.auth.onAuthStateChange((_event, auth) => {
      const user = auth?.user;
      if (!user) {
        generation++;
        loading = "";
        reset();
        return;
      }
      if (loading === user.id || sessionRef.current?.userId === user.id) return;
      reset();
      setReady(false);
      loading = user.id;
      const ticket = ++generation;
      // Leave the Auth callback before querying PostgREST.
      setTimeout(async () => {
        if (ticket !== generation) return;
        let preferred: Locale = "pt-BR";
        try {
          const stored = localStorage.getItem(LOCALE_KEY);
          preferred = normalizeLocale(stored);
        } catch {
          /* use default */
        }
        const client = accountSync(db, user.id, setSyncStatus);
        sync.current = client;
        const initial = loadData(user.id);
        const [snapshot, roleQuery, owner] = await Promise.all([
          client.init({ data: initial, locale: preferred }),
          db.from("user_roles").select("role").eq("user_id", user.id),
          db.rpc("mylumire_console", { op: "access" }),
        ]);
        if (ticket !== generation) return;
        const roles = (roleQuery.data ?? []).map((row) => row.role).filter(isRole);
        const role: Role =
          owner.data === true
            ? "admin"
            : roles.includes("partner")
              ? "partner"
              : roles.includes("brand")
                ? "brand"
                : "user";
        const next: Session = { mode: "account", userId: user.id, email: user.email ?? null, role };
        sessionRef.current = next;
        const person = user.user_metadata?.["mylumire_identity"];
        if (person) snapshot.data.prefs.identity = identity(person.gender, person.address);
        cache.current = snapshot.data;
        language.current = normalizeLocale(snapshot.locale, preferred);
        saveData(user.id, snapshot.data);
        setLocaleState(language.current);
        setData(snapshot.data);
        setSession(next);
        setReady(true);
        loading = "";
      }, 0);
    });
    const retry = () => {
      void sync.current?.flush();
    };
    window.addEventListener("online", retry);
    window.addEventListener("pagehide", retry);
    return () => {
      generation++;
      sub.subscription.unsubscribe();
      sync.current?.stop();
      sessionRef.current = null;
      window.removeEventListener("online", retry);
      window.removeEventListener("pagehide", retry);
    };
  }, [reset]);

  const mutate = useCallback((fn: (d: UserData) => UserData) => {
    const user = sessionRef.current;
    if (!user) return;
    const next = fn(cache.current);
    cache.current = next;
    saveData(user.userId, next);
    setData(next);
    sync.current?.change({ data: next, locale: language.current });
  }, []);

  const value = useMemo<AppContextValue>(() => {
    return {
      ready,
      syncStatus,
      session,
      data,
      locale,
      t: (key, vars) => translate(locale, key, vars),
      setLocale: (l) => {
        setLocaleState(l);
        language.current = l;
        sync.current?.change({ data: cache.current, locale: l });
        try {
          window.localStorage.setItem(LOCALE_KEY, l);
        } catch {
          // sem ação
        }
      },
      signOut: async () => {
        const s = sessionRef.current;
        try {
          window.localStorage.removeItem(DEMO_FLAG_KEY);
        } catch {
          // sem ação
        }
        await sync.current?.flush();
        if (s?.mode === "account") await getSupabase()?.auth.signOut({ scope: "local" });
        reset();
      },
      updatePrefs: (p) => {
        mutate((d) => ({ ...d, prefs: { ...d.prefs, ...p } }));
        if (p.identity && sessionRef.current)
          void getSupabase()
            ?.auth.updateUser({ data: { mylumire_identity: p.identity } })
            .then(({ error }) => {
              if (error) setSyncStatus("local");
            })
            .catch(() => setSyncStatus("local"));
      },
      draftGuide,
      setDraftGuide,
      saveEntry: (e) => {
        if (e.source !== "example") setDraftGuide(null);
        const entry = sanitizeEntry({ ...e, id: newId(), date: new Date().toISOString() });
        mutate((d) => ({ ...d, entries: [entry, ...d.entries] }));
        return entry;
      },
      toggleChecklist: (entryId, itemId) =>
        mutate((d) => ({
          ...d,
          entries: d.entries.map((en) =>
            en.id === entryId
              ? {
                  ...en,
                  checklist: en.checklist.map((c) =>
                    c.id === itemId ? { ...c, done: !c.done } : c,
                  ),
                }
              : en,
          ),
        })),
      addReminder: (label, time) =>
        mutate((d) => ({
          ...d,
          reminders: [
            ...d.reminders,
            { id: newId(), label: label.slice(0, 60), time, enabled: true },
          ],
        })),
      updateReminder: (id, patch) =>
        mutate((d) => ({
          ...d,
          reminders: d.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        })),
      removeReminder: (id) =>
        mutate((d) => ({ ...d, reminders: d.reminders.filter((r) => r.id !== id) })),
      clearAll: async () => {
        const s = sessionRef.current;
        if (s) {
          clearData(s.userId);
          try {
            localStorage.removeItem("mylumire.pending." + s.userId);
          } catch {
            /* storage blocked */
          }
        }
        sync.current?.stop();
        await getSupabase()?.auth.signOut({ scope: "local" });
        reset();
      },
    };
  }, [ready, session, data, locale, reset, mutate, syncStatus, draftGuide]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp precisa estar dentro de AppProvider");
  return ctx;
}
