import { expect, it } from "vitest";
import { LOCALES, normalizeLocale } from "@/lib/i18n";
import { lines, narration, voicesByLocale } from "@/lib/mirror/lines";
import { TONE_OPTIONS, type SavedHotspot } from "@/lib/store";
it("keeps only the three launch locales and migrates old choices", () => {
  expect([...LOCALES].sort()).toEqual(["en", "es-419", "pt-BR"]);
  expect(normalizeLocale("pt-PT")).toBe("pt-BR");
  expect(normalizeLocale("es-ES")).toBe("es-419");
});
it("covers all voice, result and tone combinations", () => {
  const point = { zone: "cabelo_raiz", tip: "Outra sugestão" } as SavedHotspot;
  for (const locale of LOCALES) {
    expect(Object.keys(lines[locale])).toHaveLength(72);
    expect(voicesByLocale[locale]).toHaveLength(2);
    for (const [voice] of voicesByLocale[locale]) {
      for (const tone of TONE_OPTIONS) {
        for (const finding of ["aligned", "unclear", "adjust"] as const) {
          const result = narration({ ...point, finding }, locale, tone, voice);
          expect(result.url).toBe(
            "/voices/v2/" +
              voice +
              "/" +
              (finding === "adjust" ? point.zone : finding) +
              "-" +
              tone +
              ".mp3",
          );
          expect(result.line.length).toBeGreaterThan(5);
        }
        expect(narration({ ...point, finding: "custom" }, locale, tone, voice)).toEqual({
          line: point.tip,
          url: null,
        });
      }
      expect(narration(point, locale, null, voice).url).toContain("-acolhedor.");
    }
  }
});
