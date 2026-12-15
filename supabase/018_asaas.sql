-- 018 – Cobrança pelo Asaas (substitui o Mercado Pago).
--
-- Duas tabelas: uma liga a pessoa à assinatura dela no Asaas, outra guarda todo aviso
-- recebido. O registro dos avisos serve para conferência, para suporte e para não
-- processar o mesmo aviso duas vezes (a chave primária é o id do evento).

create table if not exists public.assinaturas (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  checkout_id    text,
  assinatura_id  text,
  situacao       text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists assinaturas_checkout_idx on public.assinaturas (checkout_id);
create index if not exists assinaturas_assinatura_idx on public.assinaturas (assinatura_id);

alter table public.assinaturas enable row level security;
-- Quem escreve aqui é o servidor, com a chave de serviço, que passa por cima do RLS.
-- Por isso só existe política de leitura: a pessoa vê a própria assinatura.
drop policy if exists "assinaturas leitura" on public.assinaturas;
create policy "assinaturas leitura" on public.assinaturas for select to authenticated
  using (user_id = auth.uid() or public.eh_admin());

create table if not exists public.pagamentos (
  evento_id      text primary key,
  evento         text not null,
  user_id        uuid references auth.users(id) on delete set null,
  checkout_id    text,
  assinatura_id  text,
  cobranca_id    text,
  valor          numeric(10,2),
  situacao       text,
  recebido_em    timestamptz not null default now(),
  dados          jsonb
);
create index if not exists pagamentos_user_idx on public.pagamentos (user_id, recebido_em desc);

alter table public.pagamentos enable row level security;
drop policy if exists "pagamentos leitura admin" on public.pagamentos;
create policy "pagamentos leitura admin" on public.pagamentos for select to authenticated
  using (public.eh_admin());
