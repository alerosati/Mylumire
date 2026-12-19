// Posiciona pontos em coordenadas normalizadas sobre uma imagem exibida com recorte
// "cover" e, quando for o caso, espelhada (prévia da câmera frontal).
export type ProjectOptions = {
  /** largura / altura da imagem original */
  imageAspect: number;
  /** largura / altura da área onde ela é exibida */
  boxAspect: number;
  mirrored?: boolean;
};

export type Projected = { left: number; top: number; visible: boolean };

export function projectPoint(pt: { x: number; y: number }, o: ProjectOptions): Projected {
  let x = pt.x;
  let y = pt.y;
  if (o.imageAspect > o.boxAspect) {
    // imagem mais larga que a área: corta as laterais
    const visibleW = o.boxAspect / o.imageAspect;
    x = (x - (1 - visibleW) / 2) / visibleW;
  } else if (o.imageAspect < o.boxAspect) {
    // imagem mais alta que a área: corta em cima e embaixo
    const visibleH = o.imageAspect / o.boxAspect;
    y = (y - (1 - visibleH) / 2) / visibleH;
  }
  if (o.mirrored) x = 1 - x;
  const visible = x >= 0 && x <= 1 && y >= 0 && y <= 1;
  return { left: x * 100, top: y * 100, visible };
}

/** Recorte central (em pixels da fonte) que preenche uma área com a proporção pedida. */
export function coverCrop(srcW: number, srcH: number, targetAspect: number) {
  const srcAspect = srcW / srcH;
  if (srcAspect > targetAspect) {
    const w = srcH * targetAspect;
    return { sx: (srcW - w) / 2, sy: 0, sw: w, sh: srcH };
  }
  const h = srcW / targetAspect;
  return { sx: 0, sy: (srcH - h) / 2, sw: srcW, sh: h };
}

/** Dimensões finais com o lado maior limitado. */
export function fitWithin(w: number, h: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(w, h));
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}
