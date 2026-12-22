"""Monta as duas fontes de sigilos a partir das tabelas de letras (imagens brancas com fundo transparente).

Uso: python3 tools/alfabetos.py <Sigilos_de_Conhecimento.webp> <Sinais_do_Estrangeiro.webp> [pasta de saída]
Precisa de: pip install pillow numpy scipy potracer fonttools brotli

Cada desenho da tabela vira o caractere que está escrito embaixo dele. Minúsculas e letras com acento usam o mesmo
desenho da maiúscula sem acento. O que a tabela não tem (ex.: números em Conhecimento) fica fora da fonte, e o
navegador mostra o caractere comum.
"""
import sys
import unicodedata
from pathlib import Path

import numpy as np
import potrace
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from PIL import Image
from scipy import ndimage

UPM = 1000
ZOOM = 8  # ampliação antes de contornar, para a curva sair lisa
# cada linha da tabela: (topo, base, letras, centro x de cada desenho)
CONHECIMENTO = ('RPGzitos Conhecimento', 'conhecimento', [
    (12, 76, 'ABCDEFGHIJK', [48, 140, 234, 330, 425, 517, 611, 698, 783, 866, 956]),
    (188, 247, 'LMNOPQRSTUV', [48, 140, 234, 328, 425, 515, 611, 699, 782, 866, 956]),
    (370, 428, 'WXYZ.,?!:;', [48, 140, 234, 329, 426, 517, 611, 699, 783, 870]),
])
ESTRANGEIRO = ('RPGzitos Estrangeiro', 'estrangeiro', [
    (14, 114, 'ABCDEFGH', [77, 178, 290, 409, 527, 640, 766, 896]),
    (222, 314, 'IJKLMNOP', [80, 202, 315, 425, 546, 675, 793, 909]),
    (424, 512, 'QRSTUVWX', [74, 190, 311, 430, 546, 674, 795, 915]),
    (620, 712, 'YZ123456', [88, 208, 310, 434, 542, 677, 798, 918]),
    (830, 914, '7890', [343, 443, 542, 645]),
])
EXTRA = {',': "'\u2019\u2018", '.': '\u00b7'}  # a vírgula da tabela também serve de apóstrofo


def desenhos(img, linhas):
    a = np.asarray(img.convert('RGBA')).astype(np.float32) / 255
    tinta = a[..., :3].mean(axis=2) * a[..., 3]  # a sombra escura em volta não conta
    for topo, base, letras, centros in linhas:
        faixa = tinta[topo:base]
        rot, n = ndimage.label(faixa > 0.35, structure=np.ones((3, 3)))
        partes = {c: np.zeros(faixa.shape, bool) for c in letras}
        for k, corte in enumerate(ndimage.find_objects(rot), 1):
            m = rot[corte] == k
            if m.sum() < 2:
                continue
            x = (corte[1].start + corte[1].stop) / 2
            i = int(np.argmin([abs(x - c) for c in centros]))
            partes[letras[i]][corte] |= m
        for c, m in partes.items():
            m = ndimage.binary_dilation(m, iterations=2)
            ys, xs = np.where(m)
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            yield c, np.where(m, faixa, 0)[y0:y1, x0:x1]


def contorno(tinta, escala):
    """desenho -> glifo TrueType; devolve (glifo, largura)"""
    h, w = tinta.shape
    im = Image.fromarray((np.pad(tinta, 2) * 255).astype(np.uint8))
    im = im.resize((im.width * ZOOM, im.height * ZOOM), Image.LANCZOS)
    caminho = potrace.Bitmap(np.asarray(im) <= 120).trace(turdsize=30, alphamax=1.1, opttolerance=0.6)
    lado = 45
    e = escala / ZOOM
    alto = UPM * 0.78
    folga = (alto + 80 - h * escala) / 2 - 80  # centrado na altura da linha
    pt = lambda p: (p.x * e - 2 * escala + lado, (im.height - p.y) * e - 2 * escala + folga)
    tt = TTGlyphPen(None)
    pen = Cu2QuPen(tt, max_err=1.0, reverse_direction=True)
    for curva in caminho:
        pen.moveTo(pt(curva.start_point))
        for s in curva.segments:
            if s.is_corner:
                pen.lineTo(pt(s.c))
                pen.lineTo(pt(s.end_point))
            else:
                pen.curveTo(pt(s.c1), pt(s.c2), pt(s.end_point))
        pen.closePath()
    return tt.glyph(), round(w * escala + 2 * lado)


def fonte(imagem, spec, saida):
    nome, arquivo, linhas = spec
    ds = dict(desenhos(Image.open(imagem), linhas))
    esperado = ''.join(l[2] for l in linhas)
    assert ''.join(ds) == esperado, f'faltou desenho: {set(esperado) - set(ds)}'
    escala = 800 / max(t.shape[0] for t in ds.values())
    vazio = TTGlyphPen(None).glyph()
    glifos, larguras, mapa = {'.notdef': vazio, 'space': vazio}, {'.notdef': (400, 0), 'space': (420, 0)}, {32: 'space', 160: 'space'}
    for c, t in ds.items():
        g = f'uni{ord(c):04X}'
        glifos[g], larg = contorno(t, escala)
        larguras[g] = (larg, 45)
        for x in {c, c.lower(), *EXTRA.get(c, '')}:
            mapa[ord(x)] = g
    # letras com acento: mesmo desenho da letra sem acento
    for cp in range(0xC0, 0x180):
        b = unicodedata.normalize('NFD', chr(cp))
        if len(b) > 1 and ord(b[0]) in mapa:
            mapa[cp] = mapa[ord(b[0])]
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(list(glifos))
    fb.setupCharacterMap(mapa)
    fb.setupGlyf(glifos)
    glyf = fb.font['glyf']
    fb.setupHorizontalMetrics({g: (w, getattr(glyf[g], 'xMin', 0) or 0) for g, (w, _) in larguras.items()})
    fb.setupHorizontalHeader(ascent=860, descent=-160)
    fb.setupNameTable({'familyName': nome, 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=860, sTypoDescender=-160, usWinAscent=900, usWinDescent=200)
    fb.setupPost()
    fb.font.flavor = 'woff2'
    saida.mkdir(parents=True, exist_ok=True)
    fb.save(saida / f'{arquivo}.woff2')
    print(f'{arquivo}.woff2: {esperado} ({(saida / f"{arquivo}.woff2").stat().st_size} bytes)')


if __name__ == '__main__':
    out = Path(sys.argv[3] if len(sys.argv) > 3 else 'renderer/rpg-op/alfabetos')
    fonte(sys.argv[1], CONHECIMENTO, out)
    fonte(sys.argv[2], ESTRANGEIRO, out)
