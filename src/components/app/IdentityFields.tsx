import { useId } from "react";
import { useApp } from "@/hooks/use-app";
import { genders, identity, type Identity } from "@/lib/identity";
export function IdentityFields({
  value,
  onChange,
}: {
  value: Identity;
  onChange: (v: Identity) => void;
}) {
  const { locale } = useApp(),
    id = useId();
  const [title, ...words] =
    locale === "en"
      ? [
          "Gender (optional)",
          "Woman",
          "Man",
          "Nonbinary",
          "Another gender",
          "Prefer not to say",
          "How should we address you?",
          "Feminine",
          "Masculine",
          "Neutral",
          "Applies to phrases with gendered wording. You can choose any voice.",
        ]
      : locale === "es-419"
        ? [
            "Género (opcional)",
            "Mujer",
            "Hombre",
            "Persona no binaria",
            "Otro género",
            "Prefiero no decirlo",
            "¿Cómo te hablamos?",
            "Femenino",
            "Masculino",
            "Neutral",
            "Se aplica a las frases con género. Puedes elegir cualquier voz.",
          ]
        : [
            "Gênero (opcional)",
            "Mulher",
            "Homem",
            "Pessoa não binária",
            "Outro gênero",
            "Prefiro não informar",
            "Como falar com você?",
            "Feminino",
            "Masculino",
            "Neutro",
            "A escolha vale para frases com flexão de gênero. Você pode escolher qualquer voz.",
          ];
  return (
    <div className="space-y-3 text-sm">
      <label className="block font-medium" htmlFor={id}>
        {title}
      </label>
      <select
        id={id}
        className="h-12 w-full rounded-2xl border border-input bg-card px-3 text-base"
        value={value.gender}
        onChange={(e) => onChange(identity(e.target.value))}
      >
        {genders.map((g, i) => (
          <option key={g} value={g}>
            {words[i]}
          </option>
        ))}
      </select>
      <fieldset>
        <legend className="font-medium">{words[5]}</legend>
        <div className="mt-2 flex flex-wrap gap-1 rounded-2xl bg-secondary p-1">
          {(["f", "m", "neutral"] as const).map((a, i) => (
            <button
              type="button"
              key={a}
              className="min-h-11 flex-1 rounded-xl px-1 text-xs font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              aria-pressed={value.address === a}
              onClick={() => onChange({ ...value, address: a })}
            >
              {words[6 + i]}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="text-xs leading-relaxed text-muted-foreground">{words[9]}</p>
    </div>
  );
}
