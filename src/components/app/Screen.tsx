import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Coluna central do app: largura de celular também no desktop, com áreas seguras. */
export function Screen({ children, className, nav = true }: { children: ReactNode; className?: string; nav?: boolean }) {
  return (
    <main className={cn("mx-auto w-full max-w-md px-5 pt-safe", nav ? "pb-safe-nav" : "pb-8", className)}>
      {children}
    </main>
  );
}

export function SoftCard({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-3xl bg-card p-5 shadow-soft", className)}>{children}</section>;
}
