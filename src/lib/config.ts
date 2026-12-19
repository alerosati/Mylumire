// Conexões externas do Mylumire. Somente valores públicos entram aqui.
// O backend é exclusivamente o projeto Supabase externo "Mylumire".
export const SUPABASE_PROJECT_REF = "nlsdadhvoztiivsqzyqz";
export const SUPABASE_URL = `https://${SUPABASE_PROJECT_REF}.supabase.co`;

// Identificador público do cliente web do projeto externo.
const INLINE_PUBLISHABLE_KEY = "sb_publishable_-0HVMOyaAIoF2orUcXfUyQ_99i5rhIK";

export const SUPABASE_PUBLISHABLE_KEY: string =
  (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ?? INLINE_PUBLISHABLE_KEY;

export const integrations = {
  supabase: SUPABASE_PUBLISHABLE_KEY.length > 0,
  // analyze-mirror (OpenAI) permanece desligada até haver credenciais no servidor
  // e validação do tratamento de imagens.
  analysis: false,
  // Resend (e-mails transacionais) e Stripe ficam para etapas posteriores.
  email: false,
  billing: false,
} as const;
