<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Fluxo do Mylumire

- Trabalhe pelo Git na main, sincronizada com o Lovable. Não use créditos do editor.
- Desenvolvimento e produção compartilham o mesmo ambiente. Use dados fictícios em testes locais e preserve os dados reais.
- Confira a main remota, valide cada implementação com testes e build, faça commit das mudanças pertinentes e envie para origin/main. Confira o SHA remoto e informe o resultado.
- Alessandro publica o frontend pelo botão Publicar do Lovable. Alterações no Supabase externo podem ter efeito imediato.
- Use o Supabase próprio do Mylumire, OpenAI e Resend conforme orientação do proprietário. Nunca versione credenciais.

## Mylumire

- Backend: only the external Supabase project "Mylumire" via `src/lib/supabase.ts`; never enable Lovable Cloud or the AI gateway. Why: owner's infrastructure decision.
- `supabase-mylumire/` holds SQL migrations and Edge Functions prepared for that external project; they are applied manually, never run from here. Why: dev and production share one environment.
- The session lives in the browser (`src/hooks/use-app.tsx`); routes under `src/routes/_authenticated/` are gated client-side and data access is enforced by RLS. Why: no app-owned server session exists.
- Selfie pixels stay in memory inside the mirror route only; anything persisted goes through `sanitizeEntry` in `src/lib/store.ts`. Why: photos must never be stored.
- UI strings go through `t()` with keys in `src/lib/i18n/pt-BR.ts` (source of truth); other locales fall back to it.
- Service worker registration happens only in `src/lib/pwa.ts`. Why: it must never register in previews.
