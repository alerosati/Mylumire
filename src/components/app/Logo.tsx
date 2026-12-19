import { cn } from "@/lib/utils";

export function Logo({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <img
      src="/logo.svg"
      alt="Mylumire"
      width={348}
      height={306}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className={cn("h-auto object-contain mix-blend-multiply contrast-[1.44]", className)}
    />
  );
}
