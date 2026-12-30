-- 023_avisos.sql — lembretes no celular (Web Push).
-- Não apaga nada: cria uma tabela e quatro funções.
--
-- Cada linha é um aparelho que a pessoa autorizou. A agenda vem pronta do navegador
-- ({ "AAAA-MM-DD": { t, c, ir } }), então o servidor não lê as respostas de ninguém.
-- O site não acessa a tabela direto: só pelas funções abaixo, sempre para a própria conta.
-- Quem envia é o servidor da Vercel (api/enviar-avisos.js), com a chave de serviço.
--
-- Para desfazer: drop table public.avisos_aparelhos cascade; e apague as quatro funções.

create table if not exists public.avisos_aparelhos (
  id         bigserial primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  -- só os serviços de aviso dos navegadores: o servidor nunca chama outro endereço
  endpoint   text not null unique check (
    length(endpoint) < 1000 and
    endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
  ),
  p256dh     text not null check (length(p256dh) between 80 and 100),
  auth       text not null check (length(auth) between 16 and 40),
  aparelho   text check (length(aparelho) <= 20),
  agenda     jsonb not null default '{}'::jsonb check (jsonb_typeof(agenda) = 'object' and length(agenda::text) < 60000),
  enviado_em date,          -- último dia em que recebeu o aviso (evita aviso repetido)
  teste_em   timestamptz,   -- último aviso de teste
  criado_em  timestamptz not null default now()
);
create index if not exists avisos_aparelhos_user on public.avisos_aparelhos (user_id);
alter table public.avisos_aparelhos enable row level security;
-- sem políticas de propósito: só as funções e a chave de serviço acessam
revoke all on public.avisos_aparelhos from anon, authenticated;

-- Liga os lembretes neste aparelho. Se o aparelho era de outra conta, passa para a atual.
create or replace function public.salvar_aviso(p_endpoint text, p_p256dh text, p_auth text, p_aparelho text, p_agenda jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid());
begin
  if eu is null then raise exception 'Entre na sua conta.'; end if;
  insert into public.avisos_aparelhos (user_id, endpoint, p256dh, auth, aparelho, agenda)
  values (eu, p_endpoint, p_p256dh, p_auth, left(p_aparelho, 20), coalesce(p_agenda, '{}'::jsonb))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
        aparelho = excluded.aparelho, agenda = excluded.agenda;
  -- no máximo 10 aparelhos por pessoa: os mais antigos saem
  delete from public.avisos_aparelhos where user_id = eu and id not in (
    select a.id from public.avisos_aparelhos a where a.user_id = eu order by (a.endpoint = p_endpoint) desc, a.id desc limit 10);
end $$;

create or replace function public.apagar_aviso(p_endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.avisos_aparelhos where endpoint = p_endpoint and user_id = (select auth.uid());
$$;

create or replace function public.atualizar_agenda_avisos(p_agenda jsonb)
returns void language sql security definer set search_path = '' as $$
  update public.avisos_aparelhos set agenda = coalesce(p_agenda, '{}'::jsonb) where user_id = (select auth.uid());
$$;

-- Separa os avisos do dia e já marca como enviados, para uma segunda chamada não repetir.
create or replace function public.avisos_do_dia(p_dia date, p_limite int default 200)
returns table (id bigint, endpoint text, p256dh text, auth text, aviso jsonb)
language sql security definer set search_path = '' as $$
  update public.avisos_aparelhos a set enviado_em = p_dia
  where a.id in (
    select b.id from public.avisos_aparelhos b
    where b.agenda ? p_dia::text and b.enviado_em is distinct from p_dia
    order by b.id limit p_limite for update skip locked)
  returning a.id, a.endpoint, a.p256dh, a.auth, a.agenda -> p_dia::text;
$$;

revoke all on function public.salvar_aviso(text, text, text, text, jsonb) from public, anon;
revoke all on function public.apagar_aviso(text) from public, anon;
revoke all on function public.atualizar_agenda_avisos(jsonb) from public, anon;
revoke all on function public.avisos_do_dia(date, int) from public, anon, authenticated;
grant execute on function public.salvar_aviso(text, text, text, text, jsonb) to authenticated;
grant execute on function public.apagar_aviso(text) to authenticated;
grant execute on function public.atualizar_agenda_avisos(jsonb) to authenticated;
grant execute on function public.avisos_do_dia(date, int) to service_role;
grant select, update, delete on public.avisos_aparelhos to service_role;
