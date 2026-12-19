import { expect, it, vi } from "vitest";
import { emptyData, sanitizeEntry } from "./store";
import { accountSync, mergeInitial, profileChanges, upload } from "./account-sync";
import type { SupabaseClient } from "@supabase/supabase-js";

const fresh = () => ({ data: emptyData(), locale: "pt-BR" });

it("only sends edited fields, never device camera consent", () => {
  const next = fresh();
  next.data.prefs.cameraConsentAt = new Date().toISOString();
  next.data.prefs.focus = ["pele", "cabelo"];
  expect(profileChanges(fresh(), next)).toEqual({ focus: ["pele", "cabelo"] });
});

it("imports an existing local profile without duplicating journal entries", () => {
  const local = fresh(),
    remote = fresh();
  local.data.prefs.onboarded = true;
  remote.data.prefs.displayName = "Ana";
  local.data.entries = ["a", "b"].map((id) => sanitizeEntry({ id }));
  remote.data.entries = [sanitizeEntry({ id: "a" })];
  const merged = mergeInitial(remote, local);
  expect(merged.data.entries.map((e) => e.id)).toEqual(["b", "a"]);
  expect(merged.data.prefs.displayName).toBe("Ana");
  remote.data.prefs.onboarded = true;
  expect(mergeInitial(remote, local)).toBe(remote);
});

it("strips unknown fields from entries before sending them to Supabase", async () => {
  const rpc = vi.fn().mockReturnValue({ throwOnError: async () => ({}) });
  const after = fresh();
  after.data.entries.push(Object.assign(sanitizeEntry({ id: "a" }), { photo: "secret" }));
  await upload({ rpc } as unknown as SupabaseClient, "owner", fresh(), after);
  expect(rpc).toHaveBeenCalledOnce();
  expect(JSON.stringify(rpc.mock.calls)).not.toContain("secret");
});

it("keeps pending edits on a network error and retries for the same owner", async () => {
  const report = vi.fn();
  const rpc = vi
    .fn()
    .mockReturnValueOnce({
      throwOnError: async () => {
        throw new Error("offline");
      },
    })
    .mockReturnValue({ throwOnError: async () => ({}) });
  const db = {
    from: () => {
      throw new Error("offline");
    },
    rpc,
  } as unknown as SupabaseClient;
  const client = accountSync(db, "test-owner", report);
  await client.init(fresh());
  const next = fresh();
  next.data.entries.push(sanitizeEntry({ id: "a" }));
  client.change(next);
  await client.flush();
  expect(report).toHaveBeenLastCalledWith("offline");
  expect(localStorage.getItem("mylumire.pending.test-owner")).not.toBeNull();
  await client.flush();
  expect(rpc).toHaveBeenLastCalledWith("save_mirror_entry", {
    expected_owner: "test-owner",
    entry: next.data.entries[0],
  });
  expect(localStorage.getItem("mylumire.pending.test-owner")).toBeNull();
  client.stop();
});
