import { it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Route } from "@/routes/_authenticated/admin";

const { unenroll, verify, rpc } = vi.hoisted(() => ({
  unenroll: vi.fn().mockResolvedValue({ error: null }),
  verify: vi.fn().mockResolvedValue({ error: null }),
  rpc: vi.fn().mockResolvedValue({ data: { users: [], plans: [] } }),
}));
vi.mock("@/components/app/BackButton", () => ({ BackButton: () => null }));
vi.mock("@/hooks/use-app", () => ({
  useApp: () => ({ session: { role: "admin", userId: "test" } }),
}));
vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({
    rpc,
    auth: {
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: "aal1" } }),
        listFactors: async () => ({
          data: {
            totp: [],
            all: [
              {
                id: "pending",
                factor_type: "totp",
                status: "unverified",
                friendly_name: "Admin pending",
              },
              { id: "other", status: "verified", factor_type: "phone" },
            ],
          },
        }),
        unenroll,
        challengeAndVerify: verify,
        enroll: async () => ({
          data: {
            id: "test",
            totp: {
              qr_code: "data:image/svg+xml,test",
              uri: "otpauth://totp/test",
              secret: "EXAMPLE",
            },
          },
        }),
      },
    },
  }),
}));
it("offers same-device setup and opens the admin directory only after verification", async () => {
  const Admin = Route.options.component!;
  render(<Admin />);
  fireEvent.click(await screen.findByText("Configurar neste aparelho"));
  expect(await screen.findByRole("link", { name: "Abrir autenticador" })).toHaveAttribute(
    "href",
    "otpauth://totp/test",
  );
  expect(unenroll).toHaveBeenCalledTimes(1);
  expect(unenroll).toHaveBeenCalledWith({ factorId: "pending" });
  expect(screen.getByText(/Ler QR code/).closest("details")?.open).toBe(false);
  fireEvent.click(screen.getByText("Inserir chave manualmente"));
  expect(screen.getByText("EXAMPLE")).toBeTruthy();
  expect(rpc).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Código de seis dígitos"), {
    target: { value: "123456" },
  });
  fireEvent.click(screen.getByText("Verificar e entrar"));
  expect(await screen.findByText("Usuários")).toBeTruthy();
  expect(screen.getByText("Planos")).toBeTruthy();
  expect(verify).toHaveBeenCalledOnce();
  expect(screen.queryByText("EXAMPLE")).toBeNull();
});
