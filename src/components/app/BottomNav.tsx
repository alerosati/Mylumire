import { Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  ScanLine,
  LayoutGrid,
  ChartNoAxesColumnIncreasing,
  UserRound,
} from "lucide-react";
import { useApp } from "@/hooks/use-app";

const ITEMS = [
  { to: "/scanner", key: "nav.scanner", icon: ScanLine },
  { to: "/bancada", key: "nav.bancada", icon: LayoutGrid },
  { to: "/evolucao", key: "nav.evolution", icon: ChartNoAxesColumnIncreasing },
  { to: "/perfil", key: "nav.perfil", icon: UserRound },
] as const;

export function BottomNav() {
  const { t, session } = useApp();
  const admin = session?.role === "admin";
  const items = admin
    ? [...ITEMS, { to: "/admin", key: "nav.admin", icon: ShieldCheck } as const]
    : ITEMS;
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul
        className={
          admin ? "mx-auto grid max-w-md grid-cols-5" : "mx-auto grid max-w-md grid-cols-4"
        }
      >
        {items.map(({ to, key, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors"
              activeProps={{ className: "text-foreground", "aria-current": "page" }}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={
                      isActive
                        ? "flex h-8 w-14 items-center justify-center rounded-full bg-accent"
                        : "flex h-8 w-14 items-center justify-center rounded-full"
                    }
                  >
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {t(key)}
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
