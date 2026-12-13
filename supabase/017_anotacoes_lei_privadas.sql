-- 017 – Anotações de lei voltam a ser privadas (auditoria de 12/12/2026). Aplicado em 12/12/2026.
--
-- Antes: "anotacoes leitura" usava using(true), ou seja, qualquer usuário logado lia a anotação
-- de qualquer outro. A anotação que a pessoa faz num artigo de lei é dela.
-- Se um dia houver anotação publicada para todos, o caminho é uma coluna "privado",
-- como já existe na biblioteca, e não abrir a leitura inteira.

drop policy if exists "anotacoes leitura" on public.anotacoes_lei;
create policy "anotacoes leitura" on public.anotacoes_lei for select to authenticated
  using (criado_por = auth.uid() or public.eh_admin());
