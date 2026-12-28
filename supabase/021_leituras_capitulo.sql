-- 021_leituras_capitulo.sql — título e capítulo do livro em cada leitura em voz alta.
-- Não apaga nem altera nada do que existe: só cria duas colunas novas, vazias.

alter table public.leituras add column if not exists titulo text;
alter table public.leituras add column if not exists capitulo text;
