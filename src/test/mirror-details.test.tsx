import { it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, screen, cleanup } from "@testing-library/react";
import { useMirrorDetails } from "@/components/app/MirrorDetails";
import { EXAMPLE_CHECKIN } from "@/lib/demo-data";
import { styleGuide, rankedVoices } from "@/lib/mirror/style";
import { FACE_ZONES } from "@/lib/analysis-contract";
import { useState } from "react";
vi.mock("@/hooks/use-app", () => ({
  useApp: () => {
    const [voice, set] = useState(true);
    return {
      data: { prefs: { voice } },
      locale: "pt-BR",
      t: (k: string) => k,
      updatePrefs: (v: { voice: boolean }) => set(v.voice),
    };
  },
}));
function Sample() {
  const details = useMirrorDetails(EXAMPLE_CHECKIN.hotspots, "Resumo", true);
  return (
    <>
      {details.sound()}
      <button onClick={() => details.open(0)}>pin</button>
      {details.popup}
    </>
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("opens full details, reads on touch, allows switching and respects mute", () => {
  const speak = vi.fn(),
    cancel = vi.fn();
  vi.stubGlobal("speechSynthesis", { speak, cancel, getVoices: () => [] });
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      constructor(public text: string) {}
    },
  );
  render(<Sample />);
  fireEvent.click(screen.getByText("pin"));
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(speak.mock.calls[0]?.[0].text).toContain("camadas longas");
  fireEvent.click(screen.getByRole("button", { name: "zone.olhos" }));
  expect(speak).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "checkin.mute" }));
  fireEvent.click(screen.getByRole("button", { name: "zone.bochechas" }));
  expect(speak).toHaveBeenCalledTimes(2);
  expect(cancel).toHaveBeenCalled();
});
it("prefers natural Brazilian voices", () => {
  const voices = [
    { lang: "pt-BR", name: "Default" },
    { lang: "en-US", name: "Premium" },
    { lang: "pt_BR", name: "Natural" },
  ] as SpeechSynthesisVoice[];
  expect(rankedVoices(voices, "pt-BR").map((v) => v.name)).toEqual(["Natural", "Default"]);
});
it("has three distinct sections for every region", () => {
  for (const zone of FACE_ZONES) expect(new Set(styleGuide(zone, "work")).size).toBe(3);
});
