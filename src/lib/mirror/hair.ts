import { WASM_URL } from "./face";
export async function hairMask(blob: Blob) {
  const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
  const segmenter = await ImageSegmenter.createFromOptions(
    await FilesetResolver.forVisionTasks(WASM_URL),
    {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite",
      },
      runningMode: "IMAGE",
      outputCategoryMask: false,
      outputConfidenceMasks: true,
    },
  );
  try {
    const image = await createImageBitmap(blob);
    try {
      const result = segmenter.segment(image);
      try {
        const hair = result.confidenceMasks?.[1];
        if (!hair) throw Error("mask");
        const c = document.createElement("canvas");
        c.width = hair.width;
        c.height = hair.height;
        const ctx = c.getContext("2d")!,
          pixels = ctx.createImageData(c.width, c.height);
        const values = hair.getAsFloat32Array();
        let area = 0;
        for (let i = 0; i < values.length; i++) {
          const v = Math.min(1, Math.max(0, (values[i]! - 0.26) / 0.63));
          pixels.data[4 * i + 3] = Math.round(255 * v);
          area += v;
        }
        if (area < values.length * 0.003) throw Error("no hair");
        ctx.putImageData(pixels, 0, 0);
        return c.toDataURL();
      } finally {
        result.close();
      }
    } finally {
      image.close();
    }
  } finally {
    segmenter.close();
  }
}
