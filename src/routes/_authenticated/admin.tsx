import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { useApp } from "@/hooks/use-app";
import { getSupabase } from "@/lib/supabase";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Screen, SoftCard } from "@/components/app/Screen";
import { RolePanel } from "@/components/app/RolePanel";
import { BackButton } from "@/components/app/BackButton";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("Administração", "Área reservada do Mylumire"),
  component: Admin,
});
type Plan = { id: string; name: string; quota: number; active: boolean };
type Directory = {
  users: { id: string; email: string; owner: boolean; verified: boolean; plan_id: string | null }[];
  plans: Plan[];
};
function Admin() {
  const { session } = useApp();
  return session?.role === "admin" ? (
    <Console key={session.userId} />
  ) : (
    <RolePanel area="admin" title="Administração" />
  );
}
function Console() {
  const db = getSupabase()!;
  const [factor, setFactor] = useState<{
    id: string;
    qr?: string;
    uri?: string;
    secret?: string;
  } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [directory, setDirectory] = useState<Directory | null>(null);
  const [plans, setPlans] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await fn();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  async function rpc(op: string, params: object) {
    const r = await db.rpc("mylumire_console", { op, params });
    if (r.error || !r.data) {
      if (r.error?.code === "42501" || r.data === false) {
        setDirectory(null);
        setReady(false);
      }
      throw Error();
    }
    return r.data;
  }
  async function load(n: number) {
    const result = await rpc("list", { query: query.trim(), page: n });
    setPage(n);
    setDirectory(result);
    setFactor(null);
  }
  async function start() {
    const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) throw error;
    if (data.currentLevel === "aal2") return load(0);
    const factors = await db.auth.mfa.listFactors();
    if (factors.error) throw factors.error;
    const existing = factors.data.totp.find((f) => f.status === "verified");
    setFactor(existing ? { id: existing.id } : null);
    setReady(true);
  }
  useEffect(() => {
    void run(start);
  }, []);
  async function enroll() {
    const list = await db.auth.mfa.listFactors();
    if (list.error) throw list.error;
    if (list.data.totp.some((f) => f.status === "verified")) return start();
    for (const f of list.data.all.filter(
      (f) =>
        f.factor_type === "totp" &&
        f.status === "unverified" &&
        f.friendly_name?.startsWith("Admin "),
    )) {
      const removed = await db.auth.mfa.unenroll({ factorId: f.id });
      if (removed.error) throw removed.error;
    }
    setFactor(null);
    setCode("");
    const r = await db.auth.mfa.enroll({
      factorType: "totp",
      issuer: "Mylumire",
      friendlyName: "Admin " + Date.now(),
    });
    if (r.error) throw r.error;
    setFactor({
      id: r.data.id,
      qr: r.data.totp.qr_code,
      secret: r.data.totp.secret,
      uri: r.data.totp.uri,
    });
  }
  async function verify() {
    if (!factor) return;
    const r = await db.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    setCode("");
    if (r.error) throw r.error;
    setFactor(null);
    await load(0);
  }
  async function mutate(op: string, params: object) {
    await run(async () => {
      await rpc(op, params);
      toast.success("Alteração salva");
      await load(page);
    });
  }
  return (
    <Screen>
      <header className="flex items-center gap-3">
        <BackButton fallback="/perfil" />
        <h1 className="text-2xl font-semibold">Administração</h1>
      </header>
      {error && (
        <p role="alert" className="my-4 rounded-xl bg-secondary p-3">
          Não foi possível concluir. Confira os dados, a sessão e a conexão.
        </p>
      )}
      {!directory ? (
        <SoftCard className="mt-6 space-y-4">
          <ShieldCheck className="text-primary" />
          <h2 className="text-lg font-semibold">Verificação em duas etapas</h2>
          <p className="text-sm text-muted-foreground">
            Confirme seu acesso para pesquisar usuários, criar planos e definir cotas.
          </p>
          {!ready ? (
            <Button disabled={busy} onClick={() => void run(start)}>
              {busy ? "Conferindo acesso…" : "Tentar novamente"}
            </Button>
          ) : !factor ? (
            <>
              <p>
                Vincule um aplicativo autenticador para liberar o painel. Guarde o acesso a ele para
                os próximos logins.
              </p>
              <Button disabled={busy} onClick={() => void run(enroll)}>
                Configurar neste aparelho
              </Button>
            </>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void run(verify);
              }}
            >
              {factor.qr && (
                <div className="space-y-3 text-sm">
                  <p>
                    Abra o autenticador neste celular e adicione a conta Mylumire. Volte aqui com o
                    código gerado.
                  </p>
                  {factor.uri?.startsWith("otpauth://totp/") && (
                    <Button asChild className="w-full" size="touch">
                      <a href={factor.uri} rel="noreferrer">
                        Abrir autenticador
                      </a>
                    </Button>
                  )}
                  <details className="rounded-2xl bg-secondary p-3">
                    <summary className="cursor-pointer font-medium">
                      Inserir chave manualmente
                    </summary>
                    <p className="my-2">
                      No autenticador, toque em + e escolha inserir uma chave. Use Mylumire como
                      nome e selecione o tipo baseado em tempo.
                    </p>
                    <code className="block break-all select-all rounded-lg bg-card p-2">
                      {factor.secret}
                    </code>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-2"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(factor.secret!);
                          toast.success("Chave copiada. Cole no autenticador.");
                        } catch {
                          toast.error("Selecione e copie a chave acima.");
                        }
                      }}
                    >
                      Copiar chave
                    </Button>
                  </details>
                  <details className="rounded-2xl border p-3">
                    <summary className="cursor-pointer font-medium">
                      Ler QR code com outro aparelho
                    </summary>
                    <img
                      className="mx-auto mt-3 w-52 bg-white"
                      src={factor.qr}
                      alt="QR code para o autenticador"
                    />
                  </details>
                  <p className="text-xs text-muted-foreground">
                    Não compartilhe a chave nem o QR code. Gerar outra chave invalida a configuração
                    pendente.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void run(enroll)}
                  >
                    Gerar outra chave
                  </Button>
                </div>
              )}
              <label className="grid gap-2">
                Código de seis dígitos
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </label>
              <Button disabled={busy || code.length !== 6}>Verificar e entrar</Button>
            </form>
          )}
        </SoftCard>
      ) : (
        <>
          <div className="my-5 grid grid-cols-2 gap-2">
            {["Usuários", "Planos"].map((label, i) => (
              <Button
                key={label}
                aria-pressed={plans === !!i}
                variant={plans === !!i ? "default" : "secondary"}
                onClick={() => setPlans(!!i)}
              >
                {label}
              </Button>
            ))}
          </div>
          {plans ? (
            <div className="space-y-4">
              <p className="text-sm">
                Cadastro interno. Alterar a cota não gera cobrança nem limita análises nesta versão.
              </p>
              {[null, ...directory.plans].map((p) => (
                <SoftCard key={p ? JSON.stringify(p) : "new"}>
                  <form
                    className="space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const f = new FormData(form);
                      void mutate("plan", {
                        plan: p?.id ?? null,
                        name: String(f.get("name")).trim(),
                        quota: Number(f.get("quota")),
                        active: f.has("active"),
                      });
                    }}
                  >
                    <h2 className="font-semibold">{p?.name ?? "Novo plano"}</h2>
                    <label className="block text-sm">
                      Nome
                      <Input name="name" required maxLength={48} defaultValue={p?.name} />
                    </label>
                    <label className="block text-sm">
                      Análises mensais
                      <Input
                        type="number"
                        required
                        min={0}
                        max={100000}
                        name="quota"
                        defaultValue={p?.quota}
                      />
                    </label>
                    {p && (
                      <label className="flex gap-2">
                        <input type="checkbox" name="active" defaultChecked={p.active} />
                        Disponível para novas atribuições
                      </label>
                    )}
                    <Button disabled={busy}>{p ? "Salvar alterações" : "Criar plano"}</Button>
                  </form>
                </SoftCard>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(() => load(0));
                }}
              >
                <Input
                  aria-label="Pesquisar por e-mail"
                  placeholder="Pesquisar por e-mail"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Button disabled={busy}>Buscar</Button>
              </form>
              {!directory.users.length && <p>Nenhum usuário encontrado.</p>}
              {directory.users.map((u) => (
                <SoftCard key={u.id}>
                  <p className="break-all font-medium">{u.email}</p>
                  <p className="mb-3 text-sm text-muted-foreground">
                    {u.owner
                      ? "Superadmin"
                      : u.verified
                        ? "E-mail confirmado"
                        : "Confirmação pendente"}
                  </p>
                  <form
                    key={u.plan_id ?? "none"}
                    className="flex items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void mutate("assign", {
                        user: u.id,
                        plan: new FormData(e.currentTarget).get("plan") || null,
                      });
                    }}
                  >
                    <select
                      className="min-h-11 min-w-0 flex-1 rounded-xl border bg-card px-2"
                      name="plan"
                      aria-label={"Plano de " + u.email}
                      defaultValue={u.plan_id ?? ""}
                    >
                      <option value="">Sem plano</option>
                      {directory.plans
                        .filter((p) => p.active || p.id === u.plan_id)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                            {p.active ? "" : " (inativo)"}
                          </option>
                        ))}
                    </select>
                    <Button variant="secondary" disabled={busy}>
                      Salvar
                    </Button>
                  </form>
                </SoftCard>
              ))}
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  disabled={busy || !page}
                  onClick={() => void run(() => load(page - 1))}
                >
                  Anterior
                </Button>
                {page + 1}
                <Button
                  variant="ghost"
                  disabled={busy || directory.users.length < 20}
                  onClick={() => void run(() => load(page + 1))}
                >
                  Próxima
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </Screen>
  );
}
