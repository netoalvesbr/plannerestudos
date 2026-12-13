-- 📚 Catálogo de livros e materiais para a leitura em voz alta. APLICADO NO BANCO EM 12/12/2026.
-- Quem cadastra é o administrador (painel 👑 Admin → 📚 Livros e materiais);
-- todos os usuários leem a lista.
create table if not exists public.obras (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null,
  autor      text,
  tipo       text not null default 'livro',
  criado_em  timestamptz not null default now()
);
create index if not exists obras_titulo_idx on public.obras (titulo);

alter table public.obras enable row level security;
drop policy if exists "obras leitura" on public.obras;
create policy "obras leitura" on public.obras for select using (true);
drop policy if exists "obras inclusao admin" on public.obras;
create policy "obras inclusao admin" on public.obras for insert to authenticated with check (public.eh_admin());
drop policy if exists "obras alteracao admin" on public.obras;
create policy "obras alteracao admin" on public.obras for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists "obras exclusao admin" on public.obras;
create policy "obras exclusao admin" on public.obras for delete to authenticated using (public.eh_admin());
