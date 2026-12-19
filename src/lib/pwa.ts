// Único ponto de registro do service worker (cache apenas de recursos estáticos públicos).
// Nunca registra em desenvolvimento, em iframe ou nas prévias do Lovable.
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PREVIEW_DOMAINS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const PROJECT_ID = "6c1a79b6-0259-46ea-9e48-6b673735edd1";

function refusesServiceWorker(): boolean {
  if (!import.meta.env.PROD) return true;
  try {
    if (window.self !== window.top) return true;
  } catch {
    return true;
  }
  const host = window.location.hostname.toLowerCase();
  const label = host.split(".")[0] ?? "";
  if (PREVIEW_DOMAINS.some((d) => host.endsWith(d)) && PREVIEW_LABEL.test(label)) return true;
  if (label === `project--${PROJECT_ID}-dev` && PREVIEW_DOMAINS.some((d) => host.endsWith(d))) return true;
  if (host === "lovableproject.com" || host.endsWith(".lovableproject.com")) return true;
  if (host === "lovableproject-dev.com" || host.endsWith(".lovableproject-dev.com")) return true;
  if (host === "beta.lovable.dev" || host.endsWith(".beta.lovable.dev")) return true;
  if (new URLSearchParams(window.location.search).get("sw") === "off") return true;
  return false;
}

export async function setupServiceWorker(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  if (refusesServiceWorker()) {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      regs
        .filter((r) => {
          const url = r.active?.scriptURL ?? r.waiting?.scriptURL ?? r.installing?.scriptURL ?? "";
          return url.endsWith("/sw.js");
        })
        .map((r) => r.unregister()),
    );
    return;
  }
  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  try {
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    const path = window.location.pathname;
    if (!path.startsWith("/auth") && !path.startsWith("/~oauth") && !(await cache.match(path))) {
      await cache.add(path);
    }
  } catch {
    // sem cache da página atual: o app segue funcionando online
  }
}
