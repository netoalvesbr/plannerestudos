-- 022_leituras_dias.sql — quanto de cada leitura em voz alta foi lido em cada dia.
-- Formato: {"2026-12-28": 3600, "2026-12-29": 900} (dia no relógio da pessoa: segundos).
-- Não apaga nem altera nada do que existe: só cria uma coluna nova, vazia. Leitura sem ela
-- conta inteira no dia em que começou.

alter table public.leituras add column if not exists dias jsonb;
