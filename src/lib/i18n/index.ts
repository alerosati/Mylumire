import { ptBR, type MessageKey } from "./pt-BR";
import { en } from "./en";
import { es419 } from "./es";

export type { MessageKey };

export const LOCALES = ["pt-BR", "en", "es-419"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = {
  "pt-BR": "Português (Brasil)",
  en: "English",
  "es-419": "Español (Latinoamérica)",
};

const TABLES: Record<Locale, Partial<Record<MessageKey, string>>> = {
  "pt-BR": ptBR,
  en,
  "es-419": es419,
};

export function isLocale(v: unknown): v is Locale {
  return (LOCALES as readonly unknown[]).includes(v);
}

export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  let msg: string = TABLES[locale][key] ?? ptBR[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) msg = msg.replace(`{${k}}`, String(v));
  }
  return msg;
}

export function normalizeLocale(v: unknown, fallback: Locale = "pt-BR"): Locale {
  if (v === "pt-PT") return "pt-BR";
  if (v === "es-ES") return "es-419";
  return isLocale(v) ? v : fallback;
}
