// Validação local do enquadramento antes da captura. Nada sai do aparelho.
export type FaceBox = { cx: number; cy: number; w: number; h: number };

export type FrameMetrics = {
  faces: number;
  live?: boolean;
  /** Caixa do rosto em coordenadas normalizadas do quadro 3:4 visível. */
  box: FaceBox | null;
  /** Luminância média, 0 a 255. */
  luminance: number;
  /** Variância do laplaciano na região do rosto. */
  sharpness: number;
};

export type QualityIssue =
  | "no_face"
  | "multiple_faces"
  | "too_far"
  | "too_close"
  | "off_center"
  | "too_dark"
  | "too_bright"
  | "blurry";

export const QUALITY_LIMITS = {
  minFaceHeight: 0.36,
  maxFaceHeight: 0.82,
  centerX: 0.5,
  centerY: 0.47,
  maxOffsetX: 0.13,
  maxOffsetY: 0.15,
  minLuminance: 70,
  maxLuminance: 225,
  minSharpness: 12,
} as const;

export type QualityChecks = { face: boolean; framing: boolean; light: boolean; sharpness: boolean };

export function evaluateQuality(m: FrameMetrics): {
  ok: boolean;
  issues: QualityIssue[];
  checks: QualityChecks;
} {
  const L = QUALITY_LIMITS;
  const issues: QualityIssue[] = [];
  if (m.faces === 0 || !m.box) issues.push("no_face");
  else if (m.faces > 1) issues.push("multiple_faces");

  if (m.box && m.faces === 1) {
    if (m.live && (m.box.w > 0.73 || m.box.h > 0.72)) issues.push("too_close");
    else if (m.box.h < L.minFaceHeight) issues.push("too_far");
    else if (m.box.h > L.maxFaceHeight) issues.push("too_close");
    if (
      (m.live &&
        (Math.abs(m.box.cx - 0.5) > 0.075 ||
          Math.abs(m.box.cy - 0.47) > 0.075 ||
          m.box.cy + m.box.h / 2 > 0.83 ||
          m.box.cy - m.box.h / 2 < 0.11 ||
          Math.abs(m.box.cx - 0.5) + m.box.w / 2 > 0.38)) ||
      Math.abs(m.box.cx - L.centerX) > L.maxOffsetX ||
      Math.abs(m.box.cy - L.centerY) > L.maxOffsetY
    )
      issues.push("off_center");
  }
  if (m.luminance < L.minLuminance) issues.push("too_dark");
  else if (m.luminance > L.maxLuminance) issues.push("too_bright");
  if (m.sharpness < L.minSharpness) issues.push("blurry");

  const has = (i: QualityIssue) => issues.includes(i);
  const checks: QualityChecks = {
    face: !has("no_face") && !has("multiple_faces"),
    framing:
      !has("no_face") &&
      !has("multiple_faces") &&
      !has("too_far") &&
      !has("too_close") &&
      !has("off_center"),
    light: !has("too_dark") && !has("too_bright"),
    sharpness: !has("blurry"),
  };
  return { ok: issues.length === 0, issues, checks };
}

/** Luminância média e nitidez (variância do laplaciano) de um quadro RGBA pequeno. */
export function measurePixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): { luminance: number; sharpness: number } {
  const gray = new Float32Array(width * height);
  let sum = 0;
  for (let i = 0; i < width * height; i++) {
    const r = rgba[i * 4] ?? 0;
    const g = rgba[i * 4 + 1] ?? 0;
    const b = rgba[i * 4 + 2] ?? 0;
    const v = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = v;
    sum += v;
  }
  const luminance = sum / Math.max(1, width * height);
  let lapSum = 0;
  let lapSq = 0;
  let n = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap =
        (gray[i - 1] ?? 0) +
        (gray[i + 1] ?? 0) +
        (gray[i - width] ?? 0) +
        (gray[i + width] ?? 0) -
        4 * (gray[i] ?? 0);
      lapSum += lap;
      lapSq += lap * lap;
      n++;
    }
  }
  const mean = n ? lapSum / n : 0;
  const sharpness = n ? lapSq / n - mean * mean : 0;
  return { luminance, sharpness };
}
