#!/usr/bin/env python3
"""Gera, para cada treino da 2ª fase OAB, a lista dos artigos que a aba "Vade Mecum" sugere grifar:
- `anexoPed`: artigos citados no tópico DOS PEDIDOS deste caso;
- `pedUsa`: índices dos itens do catálogo de pedidos da peça (oab2_pedidos_catalogo.py, que vai para
  public/dados/oab2-pedidos.json e é a lista verde) que este caso usou;
- `pedExtra`: artigos dos pedidos deste caso que não estão no catálogo;
- `anexoFund`: artigos citados no tópico dos fundamentos (DOS FUNDAMENTOS JURÍDICOS, DOS PRECEITOS
  FUNDAMENTAIS, DAS RAZÕES PARA A REFORMA; grifar de amarelo).
Lê só o texto correto de cada tópico (steps[].ok) de public/dados/oab2fase-treinos.json.
Rode de novo sempre que mudar o texto de um desses tópicos:
    python3 ferramentas/oab2_artigos_grifos.py [--ver]
"""
import json, re, sys
from pathlib import Path

ARQ = Path(__file__).resolve().parent.parent / 'public/dados/oab2fase-treinos.json'
NUM = r'\d+º?(?:-[A-Z])?'
ROM = r'[IVXLC]+'
DET = (r'(?:, (?:caput|parágrafo único|§§ ?\d+º? e \d+º?|§ ?\d+º?|incisos? ' + ROM + r'(?:(?:, | e | ou )' + ROM + r')*|alíneas? [a-z](?: e [a-z](?![a-zà-ú]))?)'
       r'|,? e (?:parágrafo único|§ ?\d+º?))')
NORMA = r'(?:Lei (?:nº )?[\d.]+/\d{4}|CRFB/88|Constituição Federal|CPC|CPP|CDC)'
ART = re.compile(r'Arts?\. (?P<nums>' + NUM + r'(?: e ' + NUM + r')?)(?P<det>(?:' + DET + r')*)(?:,? d[ao] (?P<norma>' + NORMA + r'))?')
LIGA = re.compile(r'^,? ?(?:e|c/c)(?: d[ao])? $')


def limpa_det(d):
    d = d.strip(', ')
    d = re.sub(r'incisos? ', '', d)
    d = re.sub(r'alíneas? ', '', d)
    d = re.sub(r'^([a-z]) e (parágrafo|§)', r'\1, e \2', d)
    return d


def norma_nome(n):
    if n in ('Constituição Federal',):
        return 'CRFB/88'
    return re.sub(r'^Lei (?:nº )?', 'Lei nº ', n)


def chave_art(a):
    m = re.match(r'(\d+)(?:º)?(?:-([A-Z]))?', a)
    return (int(m.group(1)), m.group(2) or '')


AMBOS = re.compile(r'(?:todos|ambos|todas|ambas) d[ao] (' + NORMA + ')')


def extrair(paras):
    txt = ' '.join(paras)
    # "a) Art. 1º — ..." e "do Art. 2º — ...": título que aponta o artigo da lei impugnada no caso, não do Vade Mecum
    ms = [m for m in ART.finditer(txt) if not m.group('norma') and not re.match(r'\s*—', txt[m.end():]) or m.group('norma')]
    normas = [m.group('norma') for m in ms]
    # "(Art. 3º, inciso IV) e a igualdade (Art. 5º, caput), ambos da CRFB/88"
    for i, m in enumerate(ms):
        if normas[i]:
            continue
        fim = txt.find('. ', m.end())
        a = AMBOS.search(txt, m.end(), fim if fim > 0 else len(txt))
        if a:
            normas[i] = a.group(1)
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
    for d in dets:
        if not d:
            continue
        if re.fullmatch(ROM + r'(?:(?:, | e | ou )' + ROM + r')*', d):
            inc.update(re.findall(ROM, d))
        elif re.fullmatch(r'§§? ?\d+º?(?: e \d+º?)?', d):
            par.update(re.findall(r'\d+º?', d))
        elif d not in resto:
            resto.append(d)
    cab = [d for d in resto if d == 'caput']
    resto = [d for d in resto if d != 'caput']
    partes = cab[:]
    if inc:
        partes.append(e(sorted(inc, key=romano)))
    if par:
        ps = sorted(par, key=lambda x: int(x.rstrip('º')))
        partes.append(('§ ' if len(ps) == 1 else '§§ ') + e(ps))
    if len(partes) > 1 and partes[-1].startswith('§'):
        partes = [', '.join(partes[:-1]) + ' e ' + partes[-1]]
    out = [', '.join(partes)] if partes else []
    out += sorted(resto)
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


FUND = re.compile(r'FUNDAMENTOS JURÍDICOS|PRECEITOS FUNDAMENTAIS|RAZÕES PARA A REFORMA')
FUND_RESERVA = re.compile(r'USURPAÇÃO|VIOLAÇÃO|DESCUMPRIMENTO')  # reclamação sem tópico próprio de fundamentos


def topico(T, qual):
    if qual == 'ped':
        return [p for p in T['steps'] if 'PEDIDO' in p['t'].upper() and 'LIMINAR' not in p['t'].upper()][-1]
    ps = [p for p in T['steps'] if FUND.search(p['t'])] or [p for p in T['steps'] if FUND_RESERVA.search(p['t'])]
    return ps[0] if ps else None


def sem_ficticios(T, grupos):
    # artigo da Constituição inventado pelo caso (a norma que falta regulamentar, p. ex. "Art. 7º-B"):
    # não existe no Vade Mecum, então só fica o que também está na lista de artigos da peça
    cf = ' '.join(l for l in T['anexo'] if l.startswith('CRFB/88:'))
    for a in list(grupos.get('CRFB/88', {})):
        if '-' in a and not re.search(r'Art\. ' + re.escape(a) + r'(?![\dº-])', cf):
            del grupos['CRFB/88'][a]
    if 'CRFB/88' in grupos and not grupos['CRFB/88']:
        del grupos['CRFB/88']
    return grupos


def lista(T, P):
    grupos, juris = extrair(P['ok'])
    return linhas(sem_ficticios(T, grupos), juris)


def fichas(det):
    """Pedaços de um detalhe ("§ 3º", "I e II", "parágrafo único", "I, a") para comparar."""
    t = set(re.findall(r'§§? ?\d+º?|parágrafo único|\b' + ROM + r'\b|\b[a-z]\b', det))
    return {re.sub(r'§§? ?', '§ ', x) for x in t if x not in ('e', 'c')}


def usados(T, cat):
    grupos = sem_ficticios(T, extrair(topico(T, 'ped')['ok'])[0])
    usa = []
    for k, item in enumerate(cat):
        for norma, art, det in item['r'][:1]:
            dets = grupos.get(norma, {}).get(art)
            if dets is None:
                continue
            tem = set().union(*(fichas(d) for d in dets)) if dets else set()
            if fichas(det) <= tem:
                usa.append(k)
    no_cat = {(n, a) for it in cat for n, a, _ in it['r']}
    extra = {n: {a: d for a, d in arts.items() if (n, a) not in no_cat} for n, arts in grupos.items()}
    return usa, linhas({n: a for n, a in extra.items() if a}, [])


def main():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from oab2_pedidos_catalogo import CATALOGO
    (ARQ.parent / 'oab2-pedidos.json').write_text(json.dumps(CATALOGO, ensure_ascii=False, indent=1), encoding='utf-8')
    D = json.loads(ARQ.read_text(encoding='utf-8'))
    for T in D:
        T['pedUsa'], T['pedExtra'] = usados(T, CATALOGO[T['peca']])
        for qual, campo in (('ped', 'anexoPed'), ('fund', 'anexoFund')):
            P = topico(T, qual)
            T[campo] = lista(T, P) if P else []
            if '--ver' in sys.argv:
                print(f"\n#{T['n']:02d} {T['peca']} — {P['t'] if P else '(sem tópico)'}")
                for l in T[campo]:
                    print('   ', l)
    ARQ.write_text(json.dumps(D, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main()
