import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, integrations } from "./config";

let client: SupabaseClient | null = null;

/** Cliente do Supabase externo Mylumire, ou null enquanto a conexão estiver pendente. */
export function getSupabase(): SupabaseClient | null {
  if (!integrations.supabase || typeof window === "undefined") return null;
  client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
  });
  return client;
}
