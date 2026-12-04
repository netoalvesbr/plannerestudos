-- 015_visitas.sql — visitas ao site (qualquer pessoa, com ou sem conta), para o painel
-- "🌎 Visitas ao site" do administrador.
-- Rode uma vez no SQL Editor do Supabase. Não apaga nada: só cria a tabela e o resumo.
--
-- Cada visita = uma pessoa abrindo o site (uma vez por aba/sessão do navegador).
-- Quem grava é o servidor da Vercel (api/visita.js), com a chave de serviço. Ninguém mais lê
-- nem grava direto: o administrador só recebe o resumo pela função admin_visitas().
-- Não guardamos IP, nome nem e-mail: só a região aproximada que a Vercel informa.

create table if not exists public.visitas (
  id          bigserial primary key,
  em          timestamptz not null default now(),
  visitante   text not null,                 -- código aleatório do navegador (não identifica a pessoa)
  nova        boolean not null default false, -- primeira vez deste navegador no site
  pagina      text,
  origem      text,                          -- Google, Instagram, Direto…
  pais        text,                          -- BR
  estado      text,                          -- AC, SP…
  cidade      text,
  dispositivo text,                          -- celular / computador / tablet
  logado      boolean not null default false
);
create index if not exists visitas_em on public.visitas (em);
alter table public.visitas enable row level security;
-- sem políticas de propósito: só a chave de serviço (servidor) e a função abaixo acessam

create or replace function public.admin_visitas(p_dias int default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  fuso  text := 'America/Rio_Branco';
  hoje  date := (now() at time zone fuso)::date;
  dias  int := greatest(1, least(coalesce(p_dias, 30), 30));
  ini   date;
  res   jsonb;
begin
  if not public.eh_admin() then
    raise exception 'Só o administrador vê as visitas do site.';
  end if;
  ini := hoje - (dias - 1);

  with v as (
    select *, (em at time zone fuso)::date as dia
    from public.visitas
    where em >= ((hoje - 29)::timestamp at time zone fuso)
  ),
  p as (select * from v where dia >= ini)
  select jsonb_build_object(
    'hoje', hoje,
    'totais', jsonb_build_object(
      'dia',    (select jsonb_build_object('visitas', count(*), 'visitantes', count(distinct visitante), 'novos', count(*) filter (where nova)) from v where dia = hoje),
      'semana', (select jsonb_build_object('visitas', count(*), 'visitantes', count(distinct visitante), 'novos', count(*) filter (where nova)) from v where dia >= hoje - 6),
      'mes',    (select jsonb_build_object('visitas', count(*), 'visitantes', count(distinct visitante), 'novos', count(*) filter (where nova)) from v)
    ),
    'dias', (
      select coalesce(jsonb_agg(jsonb_build_object('dia', d.dia, 'visitas', coalesce(x.visitas, 0), 'visitantes', coalesce(x.visitantes, 0)) order by d.dia), '[]'::jsonb)
      from (select generate_series(hoje - 29, hoje, interval '1 day')::date as dia) d
      left join (select dia, count(*) as visitas, count(distinct visitante) as visitantes from v group by dia) x using (dia)
    ),
    'estados', (
      select coalesce(jsonb_agg(t order by t.visitas desc), '[]'::jsonb) from (
        select coalesce(pais, '?') as pais, coalesce(estado, '?') as estado, count(*) as visitas, count(distinct visitante) as visitantes
        from p group by 1, 2 order by 3 desc limit 60
      ) t
    ),
    'cidades', (
      select coalesce(jsonb_agg(t order by t.visitas desc), '[]'::jsonb) from (
        select coalesce(cidade, '?') as cidade, coalesce(estado, '?') as estado, coalesce(pais, '?') as pais, count(*) as visitas, count(distinct visitante) as visitantes
        from p group by 1, 2, 3 order by 4 desc limit 30
      ) t
    ),
    'origens', (
      select coalesce(jsonb_agg(t order by t.visitas desc), '[]'::jsonb) from (
        select coalesce(origem, 'Direto') as origem, count(*) as visitas from p group by 1 order by 2 desc limit 20
      ) t
    ),
    'dispositivos', (
      select coalesce(jsonb_agg(t order by t.visitas desc), '[]'::jsonb) from (
        select coalesce(dispositivo, '?') as dispositivo, count(*) as visitas from p group by 1 order by 2 desc
      ) t
    ),
    'logados', (select count(*) filter (where logado) from p)
  ) into res;
  return res;
end;
$$;

revoke all on function public.admin_visitas(int) from public, anon;
grant execute on function public.admin_visitas(int) to authenticated;
