export const genders = ["woman", "man", "nonbinary", "other", "undisclosed"] as const;
export type Gender = (typeof genders)[number];
export type Address = "f" | "m" | "neutral";
export type Identity = { gender: Gender; address: Address };
export function identity(g: unknown, a?: unknown): Identity {
  const gender = genders.find((v) => v === g) ?? "undisclosed";
  const address =
    a === "f" || a === "m" || a === "neutral"
      ? a
      : gender === "woman"
        ? "f"
        : gender === "man"
          ? "m"
          : "neutral";
  return { gender, address };
}
