import { useEffect, useState } from "react";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/lib/config";

export function useGoogleProvider() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let request: AbortController | undefined;
    async function refresh() {
      request?.abort();
      const current = new AbortController();
      request = current;
      try {
        const response = await fetch(SUPABASE_URL + "/auth/v1/settings", {
          headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
          cache: "no-store",
          signal: current.signal,
        });
        if (!response.ok) throw new Error("Auth settings unavailable");
        const settings = await response.json();
        if (!current.signal.aborted) setEnabled(settings.external?.google === true);
      } catch {
        if (!current.signal.aborted) setEnabled(false);
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      request?.abort();
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return enabled;
}
