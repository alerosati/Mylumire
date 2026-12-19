import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useApp } from "@/hooks/use-app";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function PasswordInput({
  className,
  ...props
}: Omit<ComponentProps<"input">, "type" | "ref">) {
  const [visible, setVisible] = useState(false);
  const { t } = useApp();
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn(className, "pr-12")} />
      <button
        type="button"
        aria-controls={props.id}
        aria-label={t(visible ? "auth.hidePassword" : "auth.showPassword")}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-md text-primary hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setVisible((v) => !v)}
      >
        <Icon className="size-5" aria-hidden />
      </button>
    </div>
  );
}
