"""Banco de questões inéditas da Receita Federal (Analista-Tributário), no estilo da FGV.

Regras: gabarito de cálculo sempre calculado aqui; letra da correta sorteada com equilíbrio
(4 de cada letra a cada 20); uid = hash do enunciado, igual ao do site.
Os comentários nunca citam letras, porque a posição das alternativas é definida pelo programa.
"""
import hashlib, unicodedata

Q = []
BAS, ESP = "Conhecimentos Básicos", "Conhecimentos Específicos"


def uid_de(texto):
    t = unicodedata.normalize("NFKD", texto.lower())
    return hashlib.sha1("".join(c for c in t if c.isalpha() or c.isnumeric()).encode()).hexdigest()[:16]


def br(x, casas=0):
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def rs(x, casas=0):
    return ("-" if x < 0 else "") + "R$ " + br(abs(x), casas)


class Materia:
    def __init__(self, nome, bloco):
        self.nome, self.bloco = nome, bloco

    def __call__(self, assunto, dif, enunciado, correta, distratores, comentario, fonte):
        alts = [correta, *distratores]
        assert len(distratores) == 4 and len(set(alts)) == 5, (enunciado[:80], alts)
        assert dif in ("fácil", "média", "difícil")
        Q.append(dict(materia=self.nome, bloco=self.bloco, assunto=assunto, dificuldade=dif, enunciado=enunciado.strip(),
                      correta=correta, distratores=list(distratores), comentario=comentario.strip(), fonte=fonte))


def nums(certo, errados, f=rs):
    """alternativas numéricas: garante que nenhum distrator coincide com a resposta"""
    d = []
    for e in errados:
        t = f(e)
        if t != f(certo) and t not in d:
            d.append(t)
    assert len(d) >= 4, (f(certo), d)
    return f(certo), d[:4]
