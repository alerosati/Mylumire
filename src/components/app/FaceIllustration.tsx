import type { SavedHotspot } from "@/lib/store";

/** Ilustração facial neutra para rever pontos antigos. Nenhuma foto é usada. */
export function FaceIllustration({
  points,
  activeId,
  label,
}: {
  points: Pick<SavedHotspot, "id" | "x" | "y">[];
  activeId?: string | null;
  label: string;
}) {
  return (
    <svg viewBox="0 0 300 400" role="img" aria-label={label} className="h-auto w-full rounded-3xl bg-secondary">
      <path d="M62 190C50 96 96 40 150 40s100 56 88 150c-6-52-32-88-88-88s-82 36-88 88Z" className="fill-brand" />
      <path d="M118 262h64v44c30 10 62 22 78 54v40H40v-40c16-32 48-44 78-54Z" className="fill-brand-soft" />
      <ellipse cx="150" cy="162" rx="74" ry="98" className="fill-card" />
      <g className="fill-none stroke-muted-foreground" strokeWidth="3" strokeLinecap="round">
        <path d="M104 134q16-9 32 0M164 134q16-9 32 0" />
        <path d="M108 154q12-7 24 0M168 154q12-7 24 0" />
        <path d="M150 160v34q-8 6-12 2" />
        <path d="M128 218q22 12 44 0" />
      </g>
      {points.map((p) => (
        <g key={p.id}>
          <circle cx={p.x * 300} cy={p.y * 400} r={activeId === p.id ? 15 : 11} className="fill-primary/20" />
          <circle cx={p.x * 300} cy={p.y * 400} r="6" className="fill-primary" />
        </g>
      ))}
    </svg>
  );
}
