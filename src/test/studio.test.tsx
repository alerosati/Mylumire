import { ptBR } from "@/lib/i18n/pt-BR";
import { afterEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { useStudio } from "@/components/app/TryOn";
import type { Shot } from "@/lib/mirror/capture";
vi.mock("@/hooks/use-app", () => ({
  useApp: () => ({ locale: "pt-BR", t: (key: keyof typeof ptBR) => ptBR[key] }),
}));
vi.mock("@/lib/mirror/hair", () => ({ hairMask: async () => "data:image/png;base64,AA==" }));
const shot = {
  blob: new Blob(),
  mesh: Array.from({ length: 478 }, (_, i) => ({ x: i / 500, y: i / 550 })),
} as Shot;
const stop = vi.fn();
function Sample() {
  const studio = useStudio(shot, null, stop, 3);
  return (
    <>
      {studio.tabs}
      <div data-testid="image">{studio.enabled ? studio.overlay : "Pontos"}</div>
      {studio.editor}
    </>
  );
}
afterEach(cleanup);
it("hides and restores analysis, combines adjustments and resets without replacing the photo", async () => {
  render(<Sample />);
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  const preview = () => screen.getByTestId("image");
  click("Ajustes");
  expect(stop).toHaveBeenCalled();
  expect(screen.queryByText("Pontos")).toBeNull();
  click("Cereja");
  expect(preview().querySelectorAll("ellipse")).toHaveLength(2);
  click("Cílios");
  click("Volume");
  click("Sobrancelhas");
  click("Castanho");
  expect(preview().querySelectorAll("path").length).toBeGreaterThan(12);
  click("Cabelo");
  click("Mel");
  await screen.findByRole("slider");
  click("Comparar");
  expect(preview().querySelector("svg")).toBeNull();
  click("Análise");
  expect(preview().textContent).toBe("Pontos");
  click("Ajustes");
  expect(preview().querySelectorAll("ellipse")).toHaveLength(2);
  click("Limpar");
  expect(preview().querySelector("svg")).toBeNull();
});
