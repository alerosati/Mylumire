import { Logo } from "./Logo";

export function Splash({ label }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-6" role="status">
      <Logo className="w-48" priority />
      <p className="text-sm text-muted-foreground">{label ?? "Carregando…"}</p>
    </div>
  );
}
