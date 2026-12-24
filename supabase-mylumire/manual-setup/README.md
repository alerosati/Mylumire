# Bootstrap manual do Supabase Mylumire

O projeto Mylumire está ativo, mas o schema `public` ainda não contém as tabelas que o app usa. A migração `0008_superadmin.sql` existente está no schema `mylumire_admin`; por isso o bootstrap abaixo não inclui nem altera essa parte.

1. No Supabase do projeto Mylumire, abra **SQL Editor**.
2. Confira que está no projeto `nlsdadhvoztiivsqzyqz` e que o schema público ainda está vazio.
3. Cole e execute uma vez `20261224_public_pivot_bootstrap.sql`.
4. Confira se as tabelas `profiles`, `user_roles`, `mirror_sessions`, `user_vanity_items` e `product_scans` aparecem em `public`.
5. Depois, publique no Lovable o commit que contém a integração.

O script reúne as migrações públicas 0001–0007, 0009 e 0010. Ele cria políticas RLS por usuário e não cria buckets de fotos. Não execute o bootstrap se já existirem essas tabelas: nesse caso, aplique apenas a migração pendente após revisar o schema atual.

As imagens de rótulos são processadas no navegador e não entram no banco. Os textos INCI e dados de inventário são sincronizados à conta depois que o schema estiver disponível. O motor de compatibilidade com score, pagamentos e análise facial paramétrica continuam dependendo de validação e das integrações ainda não configuradas.
