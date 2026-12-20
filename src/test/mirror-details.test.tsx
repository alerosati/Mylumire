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
      <button onClick={() => details.select(0)}>pin</button>
      {details.selected !== null &&
        details.preview(EXAMPLE_CHECKIN.hotspots[details.selected]!, details.selected)}
      {details.popup}
    </>
  );
}
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
it("opens full details, reads on touch, allows switching and respects mute", () => {
  localStorage.setItem("mylumire.narration.v1.pt-BR", "device");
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
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText(/Solte uma mecha/)).toBeTruthy();
  expect(speak.mock.calls[0]?.[0].text).not.toContain("camadas longas");
  fireEvent.click(screen.getByRole("button", { name: "Ver detalhes" }));
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(speak).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText("voice.full"));
  expect(speak.mock.calls[1]?.[0].text).toContain("camadas longas");
  fireEvent.click(screen.getByRole("button", { name: "zone.olhos" }));
  expect(speak).toHaveBeenCalledTimes(3);
  fireEvent.click(screen.getByRole("button", { name: "checkin.mute" }));
  fireEvent.click(screen.getByRole("button", { name: "zone.bochechas" }));
  expect(speak).toHaveBeenCalledTimes(3);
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

it("plays the local short recording and stops it before opening the full narration", () => {
  const play = vi.fn().mockResolvedValue(undefined),
    pause = vi.fn();
  const urls: string[] = [];
  vi.stubGlobal(
    "Audio",
    class {
      play = play;
      pause = pause;
      constructor(src: string) {
        urls.push(src);
      }
    },
  );
  render(<Sample />);
  fireEvent.click(screen.getByText("pin"));
  expect(urls[0]).toBe("/voices/v2/pf_dora/cabelo_raiz-acolhedor.mp3");
  fireEvent.click(screen.getByRole("button", { name: "Ver detalhes" }));
  expect(urls).toHaveLength(1);
  fireEvent.click(screen.getByText("voice.full"));
  expect(pause).toHaveBeenCalledTimes(1);
  expect(urls[1]).toBe("/voices/v1/pf_dora/ex-cabelo.mp3");
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "pm_alex" } });
  expect(urls[2]).toBe("/voices/v2/pm_alex/cabelo_raiz-acolhedor.mp3");
});
