import { useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useApp } from "@/hooks/use-app";

export function BackButton({
  onBack,
  fallback = "/espelho",
}: {
  onBack?: (() => void) | undefined;
  fallback?: "/espelho" | "/perfil";
}) {
  const { t } = useApp();
  const router = useRouter();
  function back() {
    if (onBack) return onBack();
    if (router.history.canGoBack()) return router.history.back();
    void router.navigate({ to: fallback, replace: true });
  }
  return (
    <button
      type="button"
      onClick={back}
      aria-label={t("common.back")}
      title={t("common.back")}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary shadow-sm hover:bg-accent active:translate-y-px"
    >
      <ArrowLeft aria-hidden className="size-5" />
    </button>
  );
}
