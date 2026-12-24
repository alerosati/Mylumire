export type VanityItem = {
  id: string;
  name: string;
  brand: string;
  phase: "morning" | "night" | "both";
  category: "cleansing" | "treatment" | "moisturizer" | "sunscreen";
  ingredients: string;
  addedAt: string;
};

export type LabelScan = {
  id: string;
  name: string;
  brand: string;
  ingredients: string;
  scannedAt: string;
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
