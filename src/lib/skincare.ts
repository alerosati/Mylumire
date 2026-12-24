import { getSupabase } from "@/lib/supabase";

export type VanityItem = {
  id: string;
  name: string;
  brand: string;
  phase: "morning" | "night" | "both";
  category: "cleansing" | "treatment" | "moisturizer" | "sunscreen";
  ingredients: string;
  addedAt: string;
  openedAt?: string | null;
  expirationMonths?: number | null;
};

export type LabelScan = {
  id: string;
  name: string;
  brand: string;
  ingredients: string;
  scannedAt: string;
  detectedConflicts?: string[][];
  identifiedActives?: string[];
};

const safeRead = <T>(key: string): T[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? (value as T[]) : [];
  } catch {
    return [];
  }
};
const key = (owner: string, kind: string) => `mylumire.skincare.${owner}.${kind}`;
export function loadVanity(owner: string) {
  return safeRead<VanityItem>(key(owner, "vanity"));
}
export function saveVanity(owner: string, items: VanityItem[]) {
  localStorage.setItem(key(owner, "vanity"), JSON.stringify(items));
}
export function loadScans(owner: string) {
  return safeRead<LabelScan>(key(owner, "scans"));
}
export function saveScans(owner: string, scans: LabelScan[]) {
  localStorage.setItem(key(owner, "scans"), JSON.stringify(scans));
}

/** Sincroniza os dados textuais da bancada. Imagens nunca são enviadas ao Supabase. */
export async function syncVanity(owner: string, items: VanityItem[]) {
  if (owner === "local") return false;
  const db = getSupabase();
  if (!db) return false;
  const { error } = await db.from("user_vanity_items").upsert(
    items.map((item) => ({
      id: item.id,
      product_name: item.name,
      brand: item.brand,
      routine_phase: item.phase,
      category: item.category,
      raw_inci_text: item.ingredients,
      created_at: item.addedAt,
      opened_at: item.openedAt || null,
      expiration_months: item.expirationMonths || null,
    })),
    { onConflict: "id" },
  );
  return !error;
}

export async function removeSyncedVanity(owner: string, id: string) {
  if (owner === "local") return false;
  const db = getSupabase();
  if (!db) return false;
  const { error } = await db.from("user_vanity_items").delete().eq("id", id);
  return !error;
}

export async function fetchSyncedVanity(owner: string) {
  if (owner === "local") return null;
  const db = getSupabase();
  if (!db) return null;
  const { data, error } = await db
    .from("user_vanity_items")
    .select("*")
    .order("created_at", { ascending: false });
  if (error || !data) return null;
  return data.map((row) => ({
    id: row.id as string,
    name: row.product_name as string,
    brand: row.brand as string,
    phase: row.routine_phase as VanityItem["phase"],
    category: row.category as VanityItem["category"],
    ingredients: row.raw_inci_text as string,
    addedAt: row.created_at as string,
    openedAt: row.opened_at as string | null,
    expirationMonths: row.expiration_months as number | null,
  }));
}

export async function syncLabelScan(owner: string, scan: LabelScan) {
  if (owner === "local") return false;
  const db = getSupabase();
  if (!db) return false;
  const { error } = await db.from("product_scans").upsert({
    id: scan.id,
    product_name: scan.name,
    brand: scan.brand,
    raw_inci_text: scan.ingredients,
    detected_conflicts: scan.detectedConflicts ?? [],
    created_at: scan.scannedAt,
  });
  return !error;
}

export async function fetchSyncedScans(owner: string) {
  if (owner === "local") return null;
  const db = getSupabase();
  if (!db) return null;
  const { data, error } = await db
    .from("product_scans")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error || !data) return null;
  return data.map((row) => ({
    id: row.id as string,
    name: row.product_name as string,
    brand: row.brand as string,
    ingredients: row.raw_inci_text as string,
    scannedAt: row.created_at as string,
    detectedConflicts: row.detected_conflicts as string[][],
  }));
}

export function findIngredientPairs(text: string) {
  const normalized = text.toLocaleLowerCase();
  const pairs: [string, string][] = [
    ["retinol", "glycolic acid"],
    ["retinol", "lactic acid"],
    ["retinol", "salicylic acid"],
    ["benzoyl peroxide", "retinol"],
  ];
  return pairs.filter(([a, b]) => normalized.includes(a) && normalized.includes(b));
}

export function findRoutineIngredientPairs(candidate: string, routine: string) {
  const candidateText = candidate.toLocaleLowerCase();
  const routineText = routine.toLocaleLowerCase();
  const pairs: [string, string][] = [
    ["retinol", "glycolic acid"],
    ["retinol", "lactic acid"],
    ["retinol", "salicylic acid"],
    ["benzoyl peroxide", "retinol"],
  ];
  return pairs.filter(
    ([a, b]) =>
      (candidateText.includes(a) && routineText.includes(b)) ||
      (candidateText.includes(b) && routineText.includes(a)),
  );
}

const activeNames = [
  ["retinol", "Retinol"],
  ["retinal", "Retinal"],
  ["glycolic acid", "Ácido glicólico"],
  ["lactic acid", "Ácido lático"],
  ["salicylic acid", "Ácido salicílico"],
  ["benzoyl peroxide", "Peróxido de benzoíla"],
  ["niacinamide", "Niacinamida"],
  ["ascorbic acid", "Vitamina C (ácido ascórbico)"],
  ["sodium ascorbyl phosphate", "Derivado de vitamina C"],
] as const;

export function identifyKnownActives(text: string) {
  const normalized = text.toLocaleLowerCase();
  return activeNames.filter(([inci]) => normalized.includes(inci)).map(([, label]) => label);
}
