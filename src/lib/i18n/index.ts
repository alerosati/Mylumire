import { ptBR, type MessageKey } from "./pt-BR";
import { en } from "./en";
import { esES, es419 } from "./es";

export type { MessageKey };

export const LOCALES = ["pt-BR", "pt-PT", "en", "es-ES", "es-419"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = {
  "pt-BR": "Português (Brasil)",
  "pt-PT": "Português (Portugal)",
  en: "English",
  "es-ES": "Español (España)",
  "es-419": "Español (Latinoamérica)",
};

// Português de Portugal: parte do pt-BR e ajusta o que muda.
const ptPT: Partial<Record<MessageKey, string>> = {
  "auth.signup": "Criar conta",
  "auth.forgot": "Esqueci-me da palavra-passe",
  "auth.password": "Palavra-passe",
  "auth.newPassword": "Nova palavra-passe",
  "auth.recoverTitle": "Recuperar palavra-passe",
  "auth.resetTitle": "Definir nova palavra-passe",
  "auth.resetDone": "Palavra-passe atualizada.",
  "auth.errPassword": "A palavra-passe precisa de pelo menos 8 caracteres.",
  "auth.demoHint": "Sem registo. Os dados da demonstração ficam só neste dispositivo, separados de contas reais.",
  "mirror.starting": "A abrir a câmara…",
  "mirror.consentTitle": "Antes de abrir a câmara",
  "mirror.consentCta": "Autorizar e abrir a câmara",
  "mirror.example": "Ver exemplo sem câmara",
  "mirror.deniedTitle": "Câmara sem permissão",
  "mirror.unavailableTitle": "Câmara indisponível",
  "onb.consent": "Autorizo a utilização temporária da câmara durante o check-in.",
  "profile.camera": "Utilização temporária da câmara",
  "skin.mista": "Mista",
  "checkin.save": "Guardar no Diário",
  "checkin.saved": "Check-in guardado no Diário.",
  "common.save": "Guardar",
};

const TABLES: Record<Locale, Partial<Record<MessageKey, string>>> = {
  "pt-BR": ptBR,
  "pt-PT": ptPT,
  en,
  "es-ES": esES,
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
