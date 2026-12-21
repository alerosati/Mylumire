// MediaPipe Face Landmarker, carregado só no navegador e só quando o espelho abre.
// Os arquivos do modelo são estáticos e públicos; nenhuma imagem é enviada.
import type { FaceLandmarker } from "@mediapipe/tasks-vision";

export const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const pending: Partial<Record<"VIDEO" | "IMAGE",Promise<FaceLandmarker>>> = {};

export function loadFaceLandmarker(mode: "VIDEO" | "IMAGE" = "VIDEO"): Promise<FaceLandmarker> {
  pending[mode] ??= (async () => {
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
    return vision.FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL },
      runningMode: mode,
      numFaces: 2,
    });
  })().catch((err: unknown) => {
    delete pending[mode]; // permite nova tentativa
    throw err;
  });
  return pending[mode];
}
