import { it, expect } from "vitest";
import { identity } from "@/lib/identity";
import { narration, voicesByLocale } from "@/lib/mirror/lines";
import { TONE_OPTIONS, type SavedHotspot } from "@/lib/store";
it("keeps forms of address independent from gender", () => {
  expect(identity("woman").address).toBe("f");
  expect(identity("man").address).toBe("m");
  expect(identity("woman", "neutral").address).toBe("neutral");
  for (const g of [null, "nonbinary", "other", "undisclosed", "invalid"])
    expect(identity(g).address).toBe("neutral");
});
it("matches text and audio for both voices while preserving the actual finding", () => {
  const p = { zone: "cabelo_raiz", id: "sample" } as SavedHotspot;
  for (const locale of ["pt-BR", "es-419"] as const)
    for (const [voice] of voicesByLocale[locale])
      for (const tone of TONE_OPTIONS) {
        for (const finding of ["aligned", "adjust"] as const) {
          const point = { ...p, finding };
          const a = narration(point, locale, tone, voice, "f"),
            b = narration(point, locale, tone, voice, "m");
          expect(a.line).not.toBe(b.line);
          expect(a.url).toContain(tone + "-f.mp3");
          expect(b.url).toContain(tone + "-m.mp3");
        }
        expect(narration({ ...p, finding: "unclear" }, locale, tone, voice, "m").url).toContain(
          "unclear-" + tone + ".mp3",
        );
      }
  expect(narration(p, "en", "direto", "af_heart", "m")).toEqual(
    narration(p, "en", "direto", "af_heart", "f"),
  );
});
