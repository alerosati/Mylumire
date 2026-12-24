import { identity, type Identity } from "./identity";
// Dados locais do aparelho. Guarda apenas texto, ações, datas e coordenadas.
// Fotos nunca passam por aqui.
import { FACE_ZONES, type FaceZone } from "./analysis-contract";

export type Focus = "pele" | "sobrancelhas_cilios" | "cabelo" | "rotina_completa";
export type SkinType = "seca" | "oleosa" | "mista" | "normal" | "sensivel" | "nao_sei";
export type Tone =
  "bem_humorado" | "direto" | "acolhedor" | "sem_filtro" | "motivador" | "sofisticado";

export const FOCUS_OPTIONS: Focus[] = ["pele", "sobrancelhas_cilios", "cabelo", "rotina_completa"];
export const SKIN_OPTIONS: SkinType[] = [
  "seca",
  "oleosa",
  "mista",
  "normal",
  "sensivel",
  "nao_sei",
];
export const TONE_OPTIONS: Tone[] = [
  "acolhedor",
  "sofisticado",
  "motivador",
  "bem_humorado",
  "direto",
  "sem_filtro",
];

export type Prefs = {
  identity: Identity;
  displayName: string;
  onboarded: boolean;
  cameraConsentAt: string | null;
  intent: string;
  focus: Focus[];
  skinType: SkinType[];
  allergies: string;
  tone: Tone | null;
  voice: boolean;
};

export type SavedHotspot = {
  finding?: "aligned" | "adjust" | "unclear" | "custom";
  id: string;
  zone: FaceZone;
  x: number;
  y: number;
  title: string;
  tip: string;
  steps: string[];
};

export type ChecklistItem = { id: string; label: string; zone: FaceZone | null; done: boolean };

export type DiaryEntry = {
  id: string;
  date: string;
  source: "example" | "analysis" | "guided";
  summary: string;
  hotspots: SavedHotspot[];
  checklist: ChecklistItem[];
};

export type Reminder = { id: string; label: string; time: string; enabled: boolean };

export type UserData = { prefs: Prefs; entries: DiaryEntry[]; reminders: Reminder[] };

export const defaultPrefs: Prefs = {
  identity: identity(null),
  displayName: "",
  onboarded: false,
  cameraConsentAt: null,
  intent: "",
  focus: [],
  skinType: [],
  allergies: "",
  tone: null,
  voice: true,
};

export function emptyData(): UserData {
  return { prefs: { ...defaultPrefs }, entries: [], reminders: [] };
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const unit = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
const isZone = (v: unknown): v is FaceZone => (FACE_ZONES as readonly unknown[]).includes(v);

/** Reconstrói a entrada campo a campo: só texto, datas e coordenadas sobrevivem. */
export function sanitizeEntry(input: unknown): DiaryEntry {
  const e = (input ?? {}) as Record<string, unknown>;
  const hotspots = Array.isArray(e["hotspots"]) ? (e["hotspots"] as Record<string, unknown>[]) : [];
  const checklist = Array.isArray(e["checklist"])
    ? (e["checklist"] as Record<string, unknown>[])
    : [];
  return {
    id: text(e["id"], 64),
    date: text(e["date"], 40),
    source:
      e["source"] === "guided" ? "guided" : e["source"] === "analysis" ? "analysis" : "example",
    summary: text(e["summary"], 600),
    hotspots: hotspots.slice(0, 10).map((h) => ({
      id: text(h["id"], 64),
      ...((["aligned", "adjust", "unclear", "custom"] as const).find((k) => k === h["finding"])
        ? { finding: h["finding"] as NonNullable<SavedHotspot["finding"]> }
        : {}),
      zone: isZone(h["zone"]) ? h["zone"] : "bochechas",
      x: unit(h["x"]),
      y: unit(h["y"]),
      title: text(h["title"], 80),
      tip: text(h["tip"], 240),
      steps: Array.isArray(h["steps"]) ? h["steps"].slice(0, 6).map((s) => text(s, 200)) : [],
    })),
    checklist: checklist.slice(0, 12).map((c) => ({
      id: text(c["id"], 64),
      label: text(c["label"], 120),
      zone: isZone(c["zone"]) ? c["zone"] : null,
      done: c["done"] === true,
    })),
  };
}

const dataKey = (owner: string) => `mylumire.data.${owner}`;
export const DEMO_OWNER = "demo";
export const DEMO_FLAG_KEY = "mylumire.demo";
export const LOCALE_KEY = "mylumire.locale";

export function loadData(owner: string): UserData {
  try {
    const raw = window.localStorage.getItem(dataKey(owner));
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as Partial<UserData>;
    return {
      prefs: {
        ...defaultPrefs,
        ...parsed.prefs,
        identity: identity(parsed.prefs?.identity?.gender, parsed.prefs?.identity?.address),
        tone: TONE_OPTIONS.find((v) => v === parsed.prefs?.tone) ?? null,
        focus: asOptions(parsed.prefs?.focus, FOCUS_OPTIONS),
        skinType: asOptions(parsed.prefs?.skinType, SKIN_OPTIONS),
      },
      entries: Array.isArray(parsed.entries) ? parsed.entries.map(sanitizeEntry) : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
    };
  } catch {
    return emptyData();
  }
}

export function saveData(owner: string, data: UserData) {
  try {
    window.localStorage.setItem(
      dataKey(owner),
      JSON.stringify({ ...data, entries: data.entries.map(sanitizeEntry) }),
    );
  } catch {
    // armazenamento indisponível: segue apenas em memória
  }
}

export function clearData(owner: string) {
  try {
    window.localStorage.removeItem(dataKey(owner));
  } catch {
    // sem ação
  }
}

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
}

export function asOptions<T extends string>(value: unknown, options: T[]): T[] {
  const list = Array.isArray(value) ? value : [value];
  return options.filter((item) => list.includes(item));
}

export function toggleOption<T extends string>(list: T[], item: T, exclusive?: T): T[] {
  if (list.includes(item)) return list.filter((value) => value !== item);
  if (item === exclusive) return [item];
  return [...list.filter((value) => value !== exclusive), item];
}
