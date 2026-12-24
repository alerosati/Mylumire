import { loadFaceLandmarker } from "./face";
import { coverCrop, fitWithin } from "./hotspots";
import { evaluateQuality, measurePixels, type FaceBox } from "./quality";
import type { FaceZone } from "../analysis-contract";

export type Point = { x: number; y: number };
export type Pins = Record<FaceZone, Point>;
export type Shot = { blob: Blob; mesh?: Point[]; pins: Pins; guide?: string };
export function stableFrame() {
  let start = 0,
    last = 0,
    reference: FaceBox | null = null;
  return (box: FaceBox | null, now: number) => {
    if (!box) {
      reference = null;
      return false;
    }
    if (
      !reference ||
      now - last > 500 ||
      Math.hypot(box.cx - reference.cx, box.cy - reference.cy) > 0.035 ||
      Math.abs(box.h - reference.h) > 0.05
    ) {
      reference = box;
      start = now;
    }
    last = now;
    // A short stabilization keeps the camera responsive on mobile devices.
    return now - start >= 300;
  };
}
export function pinsFor(points: Point[]): Pins {
  const at = (index: number, dy = 0) => {
    const p = points[index];
    if (!p) throw Error("no_face");
    return { x: Math.min(0.94, Math.max(0.06, p.x)), y: Math.min(0.94, Math.max(0.06, p.y + dy)) };
  };
  return {
    testa_zona_t: at(151),
    olhos: at(145, 0.018),
    bochechas: at(425),
    labios: at(13),
    sobrancelhas: at(334),
    cilios: at(159),
    cabelo_raiz: at(10, -0.045),
    barba: at(172),
    nariz: at(1),
    mandibula: at(152),
  };
}
export async function prepareShot(source: HTMLVideoElement | ImageBitmap): Promise<Shot> {
  const video = source instanceof HTMLVideoElement;
  const w = video ? source.videoWidth : source.width,
    h = video ? source.videoHeight : source.height;
  if (!w || !h) throw Error("invalid");
  const crop = coverCrop(w, h, 0.75);
  const size = fitWithin(crop.sw, crop.sh, 1200);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d")!;
  if (video) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, canvas.width, canvas.height);
  const detector = await loadFaceLandmarker("IMAGE");
  const faces = detector.detect(canvas).faceLandmarks;
  const points = faces[0];
  if (!points?.length) throw Error("no_face");
  if (faces.length !== 1) throw Error("multiple_faces");
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const x = Math.min(...xs),
    y = Math.min(...ys),
    width = Math.max(...xs) - x,
    height = Math.max(...ys) - y;
  const probe = document.createElement("canvas");
  probe.width = 180;
  probe.height = 240;
  const pc = probe.getContext("2d")!;
  pc.drawImage(canvas, 0, 0, 180, 240);
  const region = pc.getImageData(
    x * 180,
    y * 240,
    Math.max(1, width * 180),
    Math.max(1, height * 240),
  );
  const quality = evaluateQuality({
    faces: 1,
    box: { cx: x + width / 2, cy: y + height / 2, w: width, h: height },
    ...measurePixels(region.data, region.width, region.height),
    live: video,
  });
  // O guia orienta, mas não impede o registro quando há um único rosto reconhecido.
  const blockingIssues = quality.issues.filter((issue) =>
    ["no_face", "multiple_faces"].includes(issue),
  );
  if (blockingIssues.length) throw Error(blockingIssues[0]);
  for (const q of [0.92, 0.86, 0.8, 0.72]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", q),
    );
    if (blob && blob.size <= 1200000) {
      const path = (ids: number[]) =>
        ids
          .map((id, i) => {
            const p = points[id]!;
            return (i ? "L" : "M") + p.x * 300 + " " + p.y * 400;
          })
          .join(" ");
      return {
        blob,
        mesh: points.map(({ x, y }) => ({ x, y })),
        pins: pinsFor(points),
        guide:
          path([
            10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
            152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
          ]) +
          "Z" +
          path([168, 6, 1, 2]) +
          path([98, 2, 327]),
      };
    }
  }
  throw Error("invalid");
}
