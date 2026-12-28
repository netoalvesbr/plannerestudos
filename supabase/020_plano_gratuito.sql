-- 020_plano_gratuito.sql — o plano gratuito não grava o que ocupa espaço no servidor.
--
-- O teste de 14 dias continua igual (013_plano_teste.sql). O que muda é o depois: a pessoa não
-- fica mais trancada para fora, passa para o plano gratuito. A tela já esconde as ferramentas do
-- plano completo; este arquivo faz o próprio banco recusar, para ninguém contornar a tela.
--
-- Só bloqueia INCLUIR coisa nova. Ler, editar, baixar e apagar o que a pessoa já tinha continua
-- valendo, e nada é apagado. Pode rodar mais de uma vez.
--
-- A lista do que é de cada plano está em src/data/planos.js. O limite de concursos, os simulados
-- e os treinos da OAB são controlados só na tela, porque quase não ocupam espaço.
--
-- Para desfazer: apague as quatro políticas "plano completo ..." e a função plano_completo().

create or replace function public.plano_completo() returns boolean
language sql stable security definer set search_path = public as $$
  select public.eh_admin() or coalesce((select ativo from public.meu_plano()), false)
$$;
revoke all on function public.plano_completo() from public, anon;
grant execute on function public.plano_completo() to authenticated;

-- "as restrictive": soma-se às políticas que já existem (precisa passar nas duas).
drop policy if exists "plano completo leituras" on public.leituras;
create policy "plano completo leituras" on public.leituras as restrictive
  for insert to authenticated with check ((select public.plano_completo()));

drop policy if exists "plano completo biblioteca" on public.biblioteca;
create policy "plano completo biblioteca" on public.biblioteca as restrictive
  for insert to authenticated with check ((select public.plano_completo()));

drop policy if exists "plano completo questoes" on public.questoes;
create policy "plano completo questoes" on public.questoes as restrictive
  for insert to authenticated with check ((select public.plano_completo()));

-- arquivos: áudio de leitura, páginas de sumário e biblioteca. O PDF do edital segue liberado.
drop policy if exists "plano completo arquivos" on storage.objects;
create policy "plano completo arquivos" on storage.objects as restrictive
  for insert to authenticated
  with check (bucket_id not in ('leituras', 'sumarios', 'biblioteca') or (select public.plano_completo()));
