import logo from "@/assets/mylumire-logo.jpeg.asset.json";
import { cn } from "@/lib/utils";

/** Logo original do Mylumire, sempre em proporção 1:1 e sem recortes. */
export function Logo({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <img
      src={logo.url}
      alt="Mylumire"
      width={1024}
      height={1024}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className={cn("aspect-square object-contain", className)}
    />
  );
}
