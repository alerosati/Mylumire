// Estrutura reservada para a etapa de planos e créditos.
// Preços, cotas comerciais e períodos de teste NÃO são definidos aqui: virão do servidor.
export const PLAN_IDS = ["essencial", "plus", "studio"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export const CREDIT_PACKS = [5, 15, 30, 60] as const;
export type CreditPack = (typeof CREDIT_PACKS)[number];

export const CURRENCIES = ["BRL", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const PLAN_LABELS: Record<PlanId, string> = {
  essencial: "Essencial",
  plus: "Plus",
  studio: "Studio",
};
