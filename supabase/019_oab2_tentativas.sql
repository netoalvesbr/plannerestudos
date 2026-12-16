-- 019 – 2ª fase OAB: cada tentativa (acerto ou erro) dos treinos interativos.
-- Serve para o aluno ver onde erra e para a análise do raciocínio dele.
-- Cada pessoa grava e lê só as próprias linhas; o administrador lê todas.

create table if not exists public.oab2_tentativas (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  treino     smallint not null,            -- nº do treino (1 a 70)
  peca       text,                         -- peça correta do treino
  etapa      text not null,                -- 'peca', 'topico:<título>', 'q1A:simnao', 'q1A:fund'
  escolha    text,                         -- o que a pessoa marcou
  acertou    boolean not null,
  tentativa  smallint not null default 1,  -- 1 = primeira tentativa naquela etapa
  em         timestamptz not null default now()
);
create index if not exists oab2_tentativas_user on public.oab2_tentativas (user_id, treino);

alter table public.oab2_tentativas enable row level security;

drop policy if exists "oab2 grava as proprias" on public.oab2_tentativas;
create policy "oab2 grava as proprias" on public.oab2_tentativas for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "oab2 le as proprias" on public.oab2_tentativas;
create policy "oab2 le as proprias" on public.oab2_tentativas for select to authenticated
  using (user_id = auth.uid() or public.eh_admin());
