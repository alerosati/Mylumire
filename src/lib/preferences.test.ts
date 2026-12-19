import { it, expect } from "vitest";
import { asOptions, FOCUS_OPTIONS, toggleOption } from "./store";

it("keeps old preferences and supports adding and removing selections", () => {
  const focus = asOptions("pele", FOCUS_OPTIONS);
  expect(focus).toEqual(["pele"]);
  const both = toggleOption(focus, "cabelo");
  expect(asOptions(both, FOCUS_OPTIONS)).toEqual(["pele", "cabelo"]);
  expect(toggleOption(both, "pele")).toEqual(["cabelo"]);
  expect(toggleOption(both, "rotina_completa", "rotina_completa")).toEqual(["rotina_completa"]);
});
it("keeps unknown skin exclusive", () => {
  expect(toggleOption(["nao_sei"], "seca", "nao_sei")).toEqual(["seca"]);
  expect(toggleOption(["seca", "sensivel"], "nao_sei", "nao_sei")).toEqual(["nao_sei"]);
});
