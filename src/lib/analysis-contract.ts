import { z } from "zod";

// Contrato compartilhado com a Edge Function analyze-mirror (Supabase externo Mylumire).
// A função fica desligada até haver credenciais e validação do tratamento de imagens.
export const FACE_ZONES = [
  "testa_zona_t",
  "olhos",
  "bochechas",
  "labios",
  "sobrancelhas",
  "cilios",
  "cabelo_raiz",
  "barba",
  "nariz",
  "mandibula",
] as const;
export type FaceZone = (typeof FACE_ZONES)[number];

export const hotspotSchema = z.object({
  id: z.string().min(1).max(64),
  face_zone: z.enum(FACE_ZONES),
  finding: z.enum(["aligned", "adjust", "unclear", "custom"]),
  // Coordenadas normalizadas (0 a 1) sobre a imagem enviada, sem espelhamento.
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  title: z.string().min(1).max(80),
  quick_tip: z.string().min(1).max(240),
  steps: z.array(z.string().min(1).max(200)).min(1).max(6),
});
export type Hotspot = z.infer<typeof hotspotSchema>;

export const analysisResponseSchema = z.object({
  overall_summary: z.string().min(1).max(600),
  hotspots: z.array(hotspotSchema).min(1).max(10),
});
export type AnalysisResponse = z.infer<typeof analysisResponseSchema>;

export const ANALYSIS_LIMITS = {
  maxImageBytes: 400_000,
  maxImageSide: 768,
  mimeTypes: ["image/webp", "image/jpeg"],
} as const;

export const analysisRequestSchema = z.object({
  image_base64: z
    .string()
    .min(100)
    .max(Math.ceil((ANALYSIS_LIMITS.maxImageBytes * 4) / 3) + 4),
  mime_type: z.enum(["image/webp", "image/jpeg"]),
  locale: z.enum(["pt-BR", "en", "es-419"]),
  focus: z
    .enum(["pele", "sobrancelhas_cilios", "cabelo", "rotina_completa"])
    .or(z.enum(["pele", "sobrancelhas_cilios", "cabelo", "rotina_completa"]).array().max(6))
    .nullable(),
  skin_type: z
    .enum(["seca", "oleosa", "mista", "normal", "sensivel", "nao_sei"])
    .or(z.enum(["seca", "oleosa", "mista", "normal", "sensivel", "nao_sei"]).array().max(6))
    .nullable(),
  tone: z
    .enum(["bem_humorado", "direto", "acolhedor", "sofisticado", "motivador", "sem_filtro"])
    .nullable(),
  style_intent: z.string().max(200),
});
export type AnalysisRequest = z.infer<typeof analysisRequestSchema>;
