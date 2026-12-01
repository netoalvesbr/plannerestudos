-- 014_sumarios.sql — guarda as páginas de sumário dos livros (📑 Sumário do livro, na
-- leitura em voz alta), com as cores e a diagramação originais.
-- Rode uma vez no SQL Editor do Supabase. Não apaga nada: só cria o espaço novo.

-- balde privado; cada página vira uma imagem JPG (perto de 200 KB). 5 MB por arquivo dá folga.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sumarios', 'sumarios', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- cada pessoa só vê, envia e apaga as páginas da própria pasta (o nome da pasta é o id dela)
drop policy if exists "sumarios leitura" on storage.objects;
create policy "sumarios leitura" on storage.objects for select to authenticated
  using (bucket_id = 'sumarios' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "sumarios envio" on storage.objects;
create policy "sumarios envio" on storage.objects for insert to authenticated
  with check (bucket_id = 'sumarios' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "sumarios exclusao" on storage.objects;
create policy "sumarios exclusao" on storage.objects for delete to authenticated
  using (bucket_id = 'sumarios' and (storage.foldername(name))[1] = auth.uid()::text);
