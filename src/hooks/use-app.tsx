import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isRole, type Role } from "@/lib/access";
import { isLocale, translate, type Locale, type MessageKey } from "@/lib/i18n";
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
  saveEntry: (e: Omit<DiaryEntry, "id" | "date">) => DiaryEntry;
  toggleChecklist: (entryId: string, itemId: string) => void;
  addReminder: (label: string, time: string) => void;
  updateReminder: (id: string, patch: Partial<Omit<Reminder, "id">>) => void;
  removeReminder: (id: string) => void;
  clearAll: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const ownerOf = (s: Session) => s.userId;

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [data, setData] = useState<UserData>(emptyData);
  const [locale, setLocaleState] = useState<Locale>("pt-BR");
  const sessionRef = useRef<Session | null>(null);

  const adopt = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
    setData(next ? loadData(ownerOf(next)) : emptyData());
  }, []);

  useEffect(() => {
    let cancelled = false;
    try {
      const stored = window.localStorage.getItem(LOCALE_KEY);
      if (isLocale(stored)) setLocaleState(stored);
    } catch {
      // idioma padrão
    }

    const supabase = getSupabase();
    const fromAccount = async (userId: string, email: string | null) => {
      // O papel vem do servidor. Sem a tabela (migrations ainda não aplicadas), vale "user".
      let role: Role = "user";
      try {
        const res = await supabase?.from("user_roles").select("role").eq("user_id", userId);
        const roles = (res?.data ?? []).map((r) => (r as { role: unknown }).role).filter(isRole);
        role = roles.includes("admin")
          ? "admin"
          : roles.includes("partner")
            ? "partner"
            : roles.includes("brand")
              ? "brand"
              : "user";
      } catch {
        role = "user";
      }
      if (cancelled) return;
      const next: Session = { mode: "account", userId, email, role };
      adopt(next);
    };

    if (!supabase) {
      adopt(null);
      setReady(true);
      return;
    }

    void supabase.auth.getSession().then(async ({ data: s }) => {
      const user = s.session?.user;
      if (user) await fromAccount(user.id, user.email ?? null);
      else adopt(null);
      if (!cancelled) setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      const user = s?.user;
      if (user && sessionRef.current?.userId !== user.id) {
        try {
          window.localStorage.removeItem(DEMO_FLAG_KEY);
        } catch {
          // sem ação
        }
        // adiado para não chamar o Supabase dentro do próprio callback
        setTimeout(() => void fromAccount(user.id, user.email ?? null), 0);
      } else if (event === "SIGNED_OUT" && sessionRef.current?.mode === "account") {
        adopt(null);
      }
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [adopt]);

  const mutate = useCallback((fn: (d: UserData) => UserData) => {
    setData((prev) => {
      const next = fn(prev);
      const s = sessionRef.current;
      if (s) saveData(ownerOf(s), next);
      return next;
    });
  }, []);

  const value = useMemo<AppContextValue>(() => {
    return {
      ready,
      session,
      data,
      locale,
      t: (key, vars) => translate(locale, key, vars),
      setLocale: (l) => {
        setLocaleState(l);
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
        if (s?.mode === "account") await getSupabase()?.auth.signOut({ scope: "local" });
        adopt(null);
      },
      updatePrefs: (p) => mutate((d) => ({ ...d, prefs: { ...d.prefs, ...p } })),
      saveEntry: (e) => {
        const entry = sanitizeEntry({ ...e, id: newId(), date: new Date().toISOString() });
        mutate((d) => ({ ...d, entries: [entry, ...d.entries] }));
        return entry;
      },
      toggleChecklist: (entryId, itemId) =>
        mutate((d) => ({
          ...d,
          entries: d.entries.map((en) =>
            en.id === entryId
              ? { ...en, checklist: en.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)) }
              : en,
          ),
        })),
      addReminder: (label, time) =>
        mutate((d) => ({
          ...d,
          reminders: [...d.reminders, { id: newId(), label: label.slice(0, 60), time, enabled: true }],
        })),
      updateReminder: (id, patch) =>
        mutate((d) => ({ ...d, reminders: d.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      removeReminder: (id) => mutate((d) => ({ ...d, reminders: d.reminders.filter((r) => r.id !== id) })),
      clearAll: () => {
        const s = sessionRef.current;
        if (s) clearData(ownerOf(s));
        setData(emptyData());
      },
    };
  }, [ready, session, data, locale, adopt, mutate]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp precisa estar dentro de AppProvider");
  return ctx;
}
