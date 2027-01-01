"""Gera public/dados/questoes-camara-1.json. Rode: python3 ferramentas/camara/gerar.py"""
import collections, hashlib, json, sys, unicodedata
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from lote1 import ITENS

RAIZ = Path(__file__).resolve().parents[2]


def uid_de(t):  # igual ao do site
    t = unicodedata.normalize("NFKD", t.lower())
    return hashlib.sha1("".join(c for c in t if c.isalpha() or c.isnumeric()).encode()).hexdigest()[:16]


saida, cont = [], collections.Counter()
for (materia, bloco, cargos), itens in ITENS.items():
    for assunto, dif, gab, enun, com, fonte in itens:
        assert dif in ("fácil", "média", "difícil") and gab in "CE"
        cont[gab] += 1
        saida.append(dict(uid=uid_de(enun), materia=materia, assunto=assunto, bloco=bloco, cargos=cargos, dificuldade=dif, enunciado=enun,
                          alternativas=None, gabarito=gab, comentario=f"{'Certo' if gab == 'C' else 'Errado'}. {com} Fundamentação: {fonte}",
                          fonte="Inédita EstudaAí – Câmara dos Deputados, lote 1, 01/2027"))
assert len({q["uid"] for q in saida}) == len(saida)
assert abs(cont["C"] - cont["E"]) <= 4, cont
json.dump(dict(versao_esquema="2.0", concursoRef="CD", banca="Cebraspe", origem="inédita", formato="CE", lote=1, questoes=saida),
          open(RAIZ / "public/dados/questoes-camara-1.json", "w"), ensure_ascii=False, indent=1)
print(len(saida), dict(cont), dict(collections.Counter(q["materia"][:30] for q in saida)))
