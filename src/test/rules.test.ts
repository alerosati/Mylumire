import { describe, expect, it } from "vitest";
import { canAccess } from "@/lib/access";
import { analysisResponseSchema } from "@/lib/analysis-contract";
import { coverCrop, fitWithin, projectPoint } from "@/lib/mirror/hotspots";
import { evaluateQuality, type FrameMetrics } from "@/lib/mirror/quality";
import { sanitizeEntry } from "@/lib/store";

const good: FrameMetrics = { faces: 1, box: { cx: 0.5, cy: 0.47, w: 0.45, h: 0.55 }, luminance: 140, sharpness: 60 };

describe("captura do espelho", () => {
  it("só libera com um rosto, enquadramento, luz e nitidez adequados", () => {
    expect(evaluateQuality(good).ok).toBe(true);
  });
  it("bloqueia sem rosto e com mais de um rosto", () => {
    expect(evaluateQuality({ ...good, faces: 0, box: null }).issues).toContain("no_face");
    expect(evaluateQuality({ ...good, faces: 2 }).ok).toBe(false);
  });
  it("bloqueia rosto distante, fora do centro, com pouca luz ou sem nitidez", () => {
    expect(evaluateQuality({ ...good, box: { ...good.box!, h: 0.2 } }).issues).toContain("too_far");
    expect(evaluateQuality({ ...good, box: { ...good.box!, cx: 0.8 } }).issues).toContain("off_center");
    expect(evaluateQuality({ ...good, luminance: 30 }).issues).toContain("too_dark");
    expect(evaluateQuality({ ...good, sharpness: 2 }).issues).toContain("blurry");
  });
  it("limita o lado maior da imagem a 768 px", () => {
    expect(fitWithin(1080, 1440, 768)).toEqual({ width: 576, height: 768 });
    expect(fitWithin(300, 400, 768)).toEqual({ width: 300, height: 400 });
  });
});

describe("posição dos pontos", () => {
  it("mantém a posição quando não há recorte", () => {
    expect(projectPoint({ x: 0.3, y: 0.6 }, { imageAspect: 0.75, boxAspect: 0.75 })).toMatchObject({ left: 30, top: 60 });
  });
  it("considera o recorte lateral e o espelhamento", () => {
    // imagem 4:3 exibida em área 3:4: sobra o centro, 56,25% da largura
    const p = projectPoint({ x: 0.5, y: 0.5 }, { imageAspect: 4 / 3, boxAspect: 3 / 4 });
    expect(p.left).toBeCloseTo(50);
    const edge = projectPoint({ x: 0.21875, y: 0.5 }, { imageAspect: 4 / 3, boxAspect: 3 / 4, mirrored: true });
    expect(edge.left).toBeCloseTo(100);
    expect(projectPoint({ x: 0.1, y: 0.5 }, { imageAspect: 4 / 3, boxAspect: 3 / 4 }).visible).toBe(false);
  });
  it("recorta a fonte da câmera para 3:4", () => {
    expect(coverCrop(1280, 720, 3 / 4)).toEqual({ sx: 370, sy: 0, sw: 540, sh: 720 });
  });
});

describe("papéis e acesso", () => {
  it("conta comum e demonstração não entram nos painéis restritos", () => {
    expect(canAccess("app", "user")).toBe(true);
    expect(canAccess("admin", "user")).toBe(false);
    expect(canAccess("marcas", "user")).toBe(false);
    expect(canAccess("parceiro", "user")).toBe(false);
    expect(canAccess("app", null)).toBe(false);
  });
  it("apenas admin entra em /admin", () => {
    expect(canAccess("admin", "admin")).toBe(true);
    expect(canAccess("admin", "brand")).toBe(false);
    expect(canAccess("marcas", "brand")).toBe(true);
    expect(canAccess("parceiro", "partner")).toBe(true);
  });
});

describe("dados salvos no Diário", () => {
  it("guarda só texto, ações, data e coordenadas, descartando imagens", () => {
    const entry = sanitizeEntry({
      id: "1",
      date: "2026-12-19T10:00:00.000Z",
      source: "example",
      summary: "Resumo",
      image: "data:image/webp;base64,AAAA",
      blobUrl: "blob:https://app/123",
      hotspots: [{ id: "h", zone: "olhos", x: 0.4, y: 2, title: "T", tip: "D", steps: ["a"], photo: "data:image/jpeg;base64,BBBB" }],
      checklist: [{ id: "c", label: "Beber água", zone: null, done: true, selfie: "blob:x" }],
    });
    const json = JSON.stringify(entry);
    expect(json).not.toContain("data:image");
    expect(json).not.toContain("blob:");
    expect(entry.hotspots[0]).toMatchObject({ zone: "olhos", x: 0.4, y: 1 });
    expect(entry.checklist[0]?.done).toBe(true);
  });
});

describe("contrato da análise", () => {
  it("aceita apenas zonas previstas e coordenadas normalizadas", () => {
    const base = { id: "a", finding:"adjust", x: 0.5, y: 0.5, title: "t", quick_tip: "d", steps: ["s"] };
    expect(analysisResponseSchema.safeParse({ overall_summary: "ok", hotspots: [{ ...base, face_zone: "labios" }] }).success).toBe(true);
    expect(analysisResponseSchema.safeParse({ overall_summary: "ok", hotspots: [{ ...base, face_zone: "invalida" }] }).success).toBe(false);
    expect(analysisResponseSchema.safeParse({ overall_summary: "ok", hotspots: [{ ...base, face_zone: "olhos", x: 1.4 }] }).success).toBe(false);
  });
});
it("requires a centered live face and leaves gallery tolerance intact",()=>{
 const low={...good,box:{...good.box!,cy:.61}};
 expect(evaluateQuality(low).ok).toBe(true);
 expect(evaluateQuality({...low,live:true}).checks.framing).toBe(false);
 expect(evaluateQuality({...good,live:true}).ok).toBe(true);
});
