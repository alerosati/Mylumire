import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PasswordInput } from "@/components/app/PasswordInput";
import { useGoogleProvider } from "@/hooks/use-google-provider";

vi.mock("@/hooks/use-app", () => ({ useApp: () => ({ t: (key: string) => key }) }));
afterEach(() => vi.unstubAllGlobals());

it("toggles a password without submitting or clearing it", () => {
  const submit = vi.fn();
  render(<form onSubmit={submit}><PasswordInput id="pwd" defaultValue="sample" /></form>);
  const field = document.getElementById("pwd");
  expect(field).toHaveAttribute("type", "password");
  fireEvent.click(screen.getByLabelText("auth.showPassword"));
  expect(field).toHaveAttribute("type", "text");
  fireEvent.click(screen.getByLabelText("auth.hidePassword"));
  expect(field).toHaveAttribute("type", "password");
  expect(field).toHaveValue("sample");
  expect(submit).not.toHaveBeenCalled();
});

it("refreshes Google availability when returning to the app", async () => {
  const response = (google: boolean) => ({ ok: true, json: async () => ({ external: { google } }) });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response(false)).mockResolvedValueOnce(response(true)));
  const { result } = renderHook(useGoogleProvider);
  await waitFor(() => expect(result.current).toBe(false));
  fireEvent.focus(window);
  await waitFor(() => expect(result.current).toBe(true));
});
