#!/usr/bin/env python3
"""Gera, para cada treino da 2ª fase OAB, a lista dos artigos citados no tópico DOS PEDIDOS
(campo `anexoPed` de public/dados/oab2fase-treinos.json), para a aba "Vade Mecum" mostrar
o que grifar de verde. Lê só o texto correto do tópico (steps[].ok). Rode de novo sempre que
mudar o texto de algum pedido:  python3 ferramentas/oab2_artigos_pedidos.py [--ver]
"""
import json, re, sys
from pathlib import Path

ARQ = Path(__file__).resolve().parent.parent / 'public/dados/oab2fase-treinos.json'
NUM = r'\d+º?(?:-[A-Z])?'
ROM = r'[IVXLC]+'
DET = (r'(?:, (?:caput|parágrafo único|§§ ?\d+º? e \d+º?|§ ?\d+º?|incisos? ' + ROM + r'(?:(?:, | e | ou )' + ROM + r')*|alíneas? [a-z](?: e [a-z])?)'
       r'| e (?:parágrafo único|§ ?\d+º?))')
NORMA = r'(?:Lei (?:nº )?[\d.]+/\d{4}|CRFB/88|Constituição Federal|CPC|CPP|CDC)'
ART = re.compile(r'Arts?\. (?P<nums>' + NUM + r'(?: e ' + NUM + r')?)(?P<det>(?:' + DET + r')*)(?:,? d[ao] (?P<norma>' + NORMA + r'))?')
LIGA = re.compile(r'^,? ?(?:e|c/c)(?: d[ao])? $')


def limpa_det(d):
    d = d.strip(', ')
    d = re.sub(r'incisos? ', '', d)
    d = re.sub(r'alíneas? ', '', d)
    return d


def norma_nome(n):
    if n in ('Constituição Federal',):
        return 'CRFB/88'
    return re.sub(r'^Lei (?:nº )?', 'Lei nº ', n)


def chave_art(a):
    m = re.match(r'(\d+)(?:º)?(?:-([A-Z]))?', a)
    return (int(m.group(1)), m.group(2) or '')


def extrair(paras):
    txt = ' '.join(paras)
    ms = list(ART.finditer(txt))
    normas = [m.group('norma') for m in ms]
    # citação sem a lei: herda da próxima se estiver ligada por "e"/"c/c"; senão da anterior; senão da próxima
    for i, m in enumerate(ms):
        if normas[i]:
            continue
        if i + 1 < len(ms) and LIGA.match(txt[m.end():ms[i + 1].start()]):
            j = i + 1
            while j < len(ms) and not ms[j].group('norma'):
                j += 1
            if j < len(ms):
                normas[i] = ms[j].group('norma')
                continue
        ant = next((normas[k] for k in range(i - 1, -1, -1) if normas[k]), None)
        normas[i] = ant or next((ms[k].group('norma') for k in range(i + 1, len(ms)) if ms[k].group('norma')), None)
    grupos = {}
    for m, n in zip(ms, normas):
        if not n:
            continue
        dets = limpa_det(m.group('det'))
        nums = m.group('nums').split(' e ')
        for a in nums:
            g = grupos.setdefault(norma_nome(n), {})
            g.setdefault(a, [])
            d = dets if len(nums) == 1 or a == nums[-1] else ''
            if d not in g[a]:
                g[a].append(d)
    juris = []
    for m in re.finditer(r'Súmula Vinculante (?:nº )?\d+|Súmulas? (?:nº )?\d+(?: e (?:nº )?\d+)? do ST[FJ]|Tema (?:nº )?[\d.]+(?: do STF)?', txt):
        if m.group(0) not in juris:
            juris.append(m.group(0))
    return grupos, juris


def romano(r):
    v = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100}
    t = 0
    for i, c in enumerate(r):
        t += -v[c] if i + 1 < len(r) and v[r[i + 1]] > v[c] else v[c]
    return t


def e(lista):
    return lista[0] if len(lista) == 1 else ', '.join(lista[:-1]) + ' e ' + lista[-1]


def junta(dets):
    """Devolve as entradas de um artigo: junta incisos (I e II) e parágrafos (§§ 1º e 3º) soltos."""
    inc, par, resto = set(), set(), []
    puro = '' in dets
    for d in dets:
        if not d:
            continue
        if re.fullmatch(ROM + r'(?:(?:, | e | ou )' + ROM + r')*', d):
            inc.update(re.findall(ROM, d))
        elif re.fullmatch(r'§§? ?\d+º?(?: e \d+º?)?', d):
            par.update(re.findall(r'\d+º?', d))
        elif d not in resto:
            resto.append(d)
    out = []
    if inc:
        out.append(e(sorted(inc, key=romano)))
    if par:
        ps = sorted(par, key=lambda x: int(x.rstrip('º')))
        out.append(('§ ' if len(ps) == 1 else '§§ ') + e(ps))
    out += sorted(resto)
    if puro and (par or resto) and not inc:
        out.insert(0, '')
    return out or ['']


def linhas(grupos, juris):
    ordem = sorted(grupos, key=lambda n: (n != 'CRFB/88', not n.startswith('Lei'), n))
    out = []
    for n in ordem:
        itens = []
        for a in sorted(grupos[n], key=chave_art):
            itens += [f'{a}, {d}' if d else a for d in junta(grupos[n][a])]
        if n == 'CRFB/88':
            out.append('CRFB/88: ' + '; '.join('Art. ' + i for i in itens) + '.')
        else:
            out.append(f"{n}: {'Arts.' if len(itens) > 1 else 'Art.'} " + '; '.join(itens) + '.')
    if juris:
        out.append('Jurisprudência: ' + '; '.join(juris) + '.')
    return out


def main():
    D = json.loads(ARQ.read_text(encoding='utf-8'))
    for T in D:
        P = [p for p in T['steps'] if 'PEDIDO' in p['t'].upper()][-1]
        grupos, juris = extrair(P['ok'])
        # artigo da Constituição inventado pelo caso (a norma que falta regulamentar, p. ex. "Art. 7º-B"):
        # não existe no Vade Mecum, então só fica o que também está na lista de artigos da peça
        cf = ' '.join(l for l in T['anexo'] if l.startswith('CRFB/88:'))
        for a in list(grupos.get('CRFB/88', {})):
            if '-' in a and not re.search(r'Art\. ' + re.escape(a) + r'(?![\dº-])', cf):
                del grupos['CRFB/88'][a]
        if 'CRFB/88' in grupos and not grupos['CRFB/88']:
            del grupos['CRFB/88']
        T['anexoPed'] = linhas(grupos, juris)
        if '--ver' in sys.argv:
            print(f"\n#{T['n']:02d} {T['peca']} — {P['t']}")
            for l in T['anexoPed']:
                print('   ', l)
    ARQ.write_text(json.dumps(D, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main()
