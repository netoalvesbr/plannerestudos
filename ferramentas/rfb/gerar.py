"""Junta os lotes, sorteia a letra das corretas (equilibrada) e grava o JSON do site.
Uso: python3 gerar.py 1   ->  public/dados/questoes-rfb-1.json"""
import json, random, sys
from collections import Counter
from importlib import import_module
import base

n = sys.argv[1]
for parte in ("basicos", "especificos"):
    import_module(f"lote{n}_{parte}")
rnd = random.Random(20270321 + int(n))
Q, L = base.Q, "ABCDE"
letras = []
while len(letras) < len(Q):
    b = list(L * 4)
    rnd.shuffle(b)
    letras += b
out = []
for q, alvo in zip(Q, letras):
    d = list(q["distratores"])
    rnd.shuffle(d)
    it = iter(d)
    out.append(dict(uid=base.uid_de(q["enunciado"]), materia=q["materia"], assunto=q["assunto"], bloco=q["bloco"], dificuldade=q["dificuldade"],
                    enunciado=q["enunciado"], alternativas={x: q["correta"] if x == alvo else next(it) for x in L}, gabarito=alvo,
                    comentario=f"Correta a {alvo}. " + q["comentario"], fonte=q["fonte"]))
assert len({q["uid"] for q in out}) == len(out), "enunciado repetido"
raiz = __file__.rsplit("/ferramentas/", 1)[0]
json.dump(dict(versao_esquema="2.0", concursoRef="RFB", concurso_id="98a69302-740d-490a-afbd-9c3bcb48ea77", banca="FGV", origem="inédita", formato="A-E", lote=int(n), questoes=out),
          open(f"{raiz}/public/dados/questoes-rfb-{n}.json", "w"), ensure_ascii=False, indent=0)
print(len(out), Counter(q["materia"] for q in out), Counter(q["gabarito"] for q in out), Counter(q["dificuldade"] for q in out))
maior = sum(len(q["correta"]) == max(len(a) for a in [q["correta"], *q["distratores"]]) for q in Q)
print("correta é a mais longa em", maior)
