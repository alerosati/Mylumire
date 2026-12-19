import { Check } from "lucide-react";
import { useApp } from "@/hooks/use-app";
import { FOCUS_OPTIONS, SKIN_OPTIONS, toggleOption, type Focus, type SkinType } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Choice({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "care-choice flex items-center justify-between gap-1 min-h-12 rounded-2xl border px-4 py-2 text-left text-sm font-medium transition-colors",
        selected ? "border-success bg-success text-white" : "border-border bg-card text-foreground",
      )}
    >
      {children}
      {selected && <Check className="size-4 shrink-0" aria-hidden />}
    </button>
  );
}

export function Preferences({
  focus,
  skin,
  setFocus,
  setSkin,
}: {
  focus: Focus[];
  skin: SkinType[];
  setFocus: (v: Focus[]) => void;
  setSkin: (v: SkinType[]) => void;
}) {
  const { t } = useApp();
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t("onb.multiple")}</p>{" "}
      <fieldset>
        <legend className="font-display text-xl font-semibold">{t("onb.focusTitle")}</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {FOCUS_OPTIONS.map((f) => (
            <Choice
              key={f}
              selected={focus.includes(f)}
              onSelect={() => setFocus(toggleOption(focus, f, "rotina_completa"))}
            >
              {t(`focus.${f}`)}
            </Choice>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-display text-xl font-semibold">{t("onb.skinTitle")}</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {SKIN_OPTIONS.map((s) => (
            <Choice
              key={s}
              selected={skin.includes(s)}
              onSelect={() => setSkin(toggleOption(skin, s, "nao_sei"))}
            >
              {t(`skin.${s}`)}
            </Choice>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
