# Supabase externo Mylumire (ref nlsdadhvoztiivsqzyqz)

Arquivos preparados para o projeto Supabase próprio do Mylumire. **Nada aqui é executado
automaticamente**: aplique as migrations e publique a função manualmente, depois de revisar.

## Migrations (aplicar na ordem)

1. `migrations/0001_profiles_and_roles.sql` — perfis (campos editáveis) e papéis protegidos.
2. `migrations/0002_mirror_sessions.sql` — check-ins (texto, data e coordenadas) e checklist.
3. `migrations/0003_reminders.sql` — lembretes.
4. `migrations/0004_analysis_usage.sql` — contagem de uso da análise (limites).

5. `migrations/0005_multiple_preferences.sql` — múltiplas seleções.
6. `migrations/0006_account_sync.sql` — perfis existentes, permissões e gravação transacional do diário.

Nenhuma tabela tem coluna para imagem. Selfies não são gravadas em tabelas nem em Storage.

## Edge Function `analyze-mirror`

Contrato em `functions/analyze-mirror/index.ts`, espelhado em `src/lib/analysis-contract.ts`.
Fica desligada até existirem os segredos abaixo e a validação do tratamento de imagens:

- `ANALYZE_MIRROR_ENABLED=true`
- `OPENAI_API_KEY` (somente no servidor)
- `RESEND_API_KEY` (somente no servidor, para e-mails transacionais; etapa posterior)

## Para ligar as contas no app

- Chave publicável (anon) do projeto em `VITE_SUPABASE_PUBLISHABLE_KEY` ou em `src/lib/config.ts`.
- Em Auth → URL Configuration: adicionar `<domínio do app>/auth/callback` e `<domínio do app>/reset-password`.
- Para o Google: ativar o provedor no Supabase e definir `VITE_GOOGLE_AUTH_ENABLED=true`.
