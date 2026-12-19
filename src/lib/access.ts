export type Role = "user" | "brand" | "partner" | "admin";

export type ProtectedArea = "app" | "marcas" | "parceiro" | "admin";

const AREA_ROLES: Record<ProtectedArea, readonly Role[]> = {
  app: ["user", "brand", "partner", "admin"],
  marcas: ["brand", "admin"],
  parceiro: ["partner", "admin"],
  admin: ["admin"],
};

export function isRole(value: unknown): value is Role {
  return value === "user" || value === "brand" || value === "partner" || value === "admin";
}

/** Papéis vêm sempre do servidor (tabela user_roles); a demonstração é sempre "user". */
export function canAccess(area: ProtectedArea, role: Role | null): boolean {
  if (!role) return false;
  return AREA_ROLES[area].includes(role);
}
