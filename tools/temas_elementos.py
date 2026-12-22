"""Desenha os fundos e os símbolos dos temas de elemento (Ordem Paranormal) em renderer/rpg-op/temas/, o símbolo
de tinta dos nove elementos em renderer/rpg-op/elementos/ e o banner das uniões em renderer/rpg-op/ameacas/banner/.

Uso: python3 tools/temas_elementos.py [pasta com os símbolos brancos: morte.webp, medo.webp, ...]
Os fundos são feitos só com ruído e formas geradas aqui (nenhuma arte de terceiros). O fundo de Sangue é o que o app
já tinha. Sem a pasta de símbolos, só os fundos são refeitos. Precisa de: pip install pillow numpy scipy cairosvg
"""
import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

OUT = Path('renderer/rpg-op/temas')
W, H = 1280, 900
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
U, V = X / W, Y / H


def ruido(rng, fx, fy, oitavas=5, ganho=0.55):
    """nuvem de ruído de 0 a 1; fx e fy dizem quantas manchas cabem na largura e na altura"""
    s, amp = np.zeros((H, W), np.float32), 1.0
    for _ in range(oitavas):
        g = rng.random((int(fy) + 3, int(fx) + 3)).astype(np.float32)
        s += amp * ndimage.map_coordinates(g, [V * fy, U * fx], order=3, mode='nearest')
        fx, fy, amp = fx * 2, fy * 2, amp * ganho
    a, b = np.percentile(s, (1, 99))
    return np.clip((s - a) / (b - a), 0, 1)


def cor(t, *paradas):
    """mapa de cor: t de 0 a 1 entre as cores dadas"""
    p = np.linspace(0, 1, len(paradas))
    return np.stack([np.interp(t, p, [c[i] for c in paradas]) for i in range(3)], -1)


def pontos(rng, n, raio, forca=(0.3, 1)):
    m = np.zeros((H, W), np.float32)
    m[rng.integers(0, H, n), rng.integers(0, W, n)] = rng.uniform(*forca, n)
    m = ndimage.gaussian_filter(m, raio)
    return np.clip(m / max(m.max(), 1e-6) * 1.6, 0, 1)


def veias(n, largura=0.03):
    """linhas finas onde o ruído passa pelo meio (raios, rachaduras)"""
    return np.clip(1 - np.abs(n - 0.5) / largura, 0, 1)


def desenho(fn, borra=0):
    im = Image.new('L', (W, H))
    fn(ImageDraw.Draw(im))
    if borra:
        im = im.filter(ImageFilter.GaussianBlur(borra))
    return np.asarray(im).astype(np.float32) / 255


def soma(base, m, c):
    return base + m[..., None] * np.array(c, np.float32)


def morte(r):
    cx, cy = W * 0.5, H * 0.46
    d, a = np.hypot(X - cx, Y - cy), np.arctan2(Y - cy, X - cx)
    n = ruido(r, 5, 4)
    esp = 0.5 + 0.5 * np.sin(a * 2 + 9 * np.log(d + 30) + n * 5)  # espiral arrastada
    b = cor(n * 0.55 + esp * 0.45, (6, 6, 7), (28, 28, 29), (74, 73, 70))
    b *= (0.35 + 0.9 * np.clip(d / (W * 0.6), 0, 1))[..., None]
    return soma(b, pontos(r, 900, 0.9), (90, 88, 82))


def conhecimento(r):
    n = ruido(r, 4, 3, 7, 0.62)
    b = cor(n, (24, 12, 3), (92, 53, 12), (168, 108, 26))
    b = soma(b, pontos(r, 5200, 0.7), (150, 105, 30))
    b = soma(b, pontos(r, 260, 3), (90, 64, 18))
    return b * (1 - 0.6 * veias(ruido(r, 3, 2, 5), 0.012))[..., None]


def energia(r):
    n = ruido(r, 4, 3, 5)
    b = cor(np.clip(n * 1.5 - 0.45, 0, 1), (5, 3, 10), (58, 10, 108), (150, 30, 235))
    for _ in range(70):  # falhas: faixas que escorregam para o lado
        y, h = r.integers(0, H - 40), r.integers(2, 26)
        b[y:y + h] = np.roll(b[y:y + h], r.integers(-260, 260), 1)
    cores = [(255, 40, 150), (30, 220, 235), (90, 255, 140), (170, 60, 255)]
    for _ in range(240):
        y, x, w = r.integers(0, H), r.integers(0, W), int(r.exponential(60)) + 4
        b[y:y + r.integers(1, 4), x:x + w] += np.array(cores[r.integers(0, 4)]) * r.uniform(0.25, 0.8)
    return b * (0.82 + 0.18 * (Y % 4 < 2))[..., None]


def medo(r):
    n = ruido(r, 4, 3, 6)
    a = np.arctan2(Y + 120, X - W * 0.7)
    raios = np.clip(ndimage.gaussian_filter(np.interp(a, np.linspace(0, np.pi, 260), r.random(260)), 3) * 1.8 - 0.75, 0, 1) * (1 - V)
    b = cor(n, (6, 5, 12), (30, 26, 44), (62, 56, 84))
    b = soma(b, raios * n, (120, 116, 140))
    nevoa = np.clip(V * 1.7 - 0.85 + (ruido(r, 5, 5, 6) - 0.5) * 0.9, 0, 1)
    return soma(b, nevoa, (138, 140, 152))


def transmissao(r):
    n = ruido(r, 3, 10, 6)
    faixa = np.clip(ruido(r, 1.5, 16, 5) * 2.2 - 1.25, 0, 1)
    b = cor(np.clip(n * 1.2 - 0.35, 0, 1), (1, 5, 4), (4, 44, 24), (14, 104, 50))
    b = soma(b, faixa * (0.3 + 0.7 * V), (24, 150, 66))
    b = soma(b, pontos(r, 700, 0.9), (150, 235, 180))
    return b * (0.78 + 0.22 * (Y % 3 < 2))[..., None]  # linhas de TV


def intencao(r):
    n = ruido(r, 3, 4, 6)
    b = cor(np.clip(V * 0.95 + (n - 0.5) * 0.55, 0, 1), (28, 20, 46), (96, 18, 34), (196, 34, 28))

    def rabiscos(d):  # rasgos vermelhos na Realidade
        for _ in range(26):
            x, y, t = r.uniform(0, W), r.uniform(0, H), r.uniform(0, 6.3)
            pts = []
            for _ in range(60):
                t += r.normal(0, 0.55)
                x, y = x + 15 * np.cos(t), y + 15 * np.sin(t)
                pts.append((x, y))
            d.line(pts, fill=int(r.uniform(70, 170)), width=int(r.integers(1, 4)))

    def espinho(d, x, y, t, larg, comp):
        for _ in range(int(comp)):
            t += r.normal(0, 0.2)
            x2, y2 = x + 15 * np.cos(t), y + 15 * np.sin(t)
            d.line([(x, y), (x2, y2)], fill=255, width=max(1, int(larg)))
            if r.random() < 0.3:
                k = t + r.choice([-1, 1]) * r.uniform(0.7, 1.3)
                d.polygon([(x - 3, y - 3), (x + 3, y + 3), (x + 30 * np.cos(k), y + 30 * np.sin(k))], fill=255)
            if larg > 5 and r.random() < 0.14:
                espinho(d, x2, y2, t + r.choice([-1, 1]) * r.uniform(0.4, 0.9), larg * 0.6, comp * 0.5)
            x, y, larg = x2, y2, larg * 0.955

    b = soma(b, desenho(rabiscos, 0.8), (120, 26, 14))
    galhos = desenho(lambda d: [espinho(d, x, H + 10, -np.pi / 2 + (0.35 if x < W / 2 else -0.35), 24, 34) for x in (20, 190, W - 200, W - 30)], 0.6)
    return b * (1 - 0.93 * galhos)[..., None]


def assombracao(r):
    n = ruido(r, 4, 3, 6)
    b = cor(n, (3, 9, 18), (12, 42, 72), (38, 98, 142))
    raio = veias(ndimage.gaussian_filter(ruido(r, 2.5, 2, 6, 0.6), 0.8), 0.012) * np.clip(ruido(r, 3, 3) * 1.8 - 0.7, 0, 1)
    b = soma(b, ndimage.gaussian_filter(raio, 12) * 3, (24, 110, 165))
    return soma(b, raio, (130, 215, 245))


def contemplacao(r):
    n = ruido(r, 42, 2.5, 5)  # tinta escorrida: manchas compridas na vertical
    b = cor(n * 0.7 + ruido(r, 4, 3) * 0.3, (16, 9, 8), (58, 34, 29), (126, 98, 90))

    def gotas(d):
        for _ in range(46):
            x, y, w = r.uniform(0, W), r.uniform(80, H * 0.95), r.uniform(3, 11)
            d.rectangle([x - w * 0.4, -5, x + w * 0.4, y], fill=255)
            d.ellipse([x - w, y - w * 1.4, x + w, y + w * 1.2], fill=255)

    g = desenho(gotas, 1.2)
    b = b * (1 - 0.72 * g)[..., None]
    return soma(b, g, (30, 9, 6))


def simbolos(pasta):
    """só a forma do símbolo (o alfa), para o CSS pintar da cor do tema"""
    for f in sorted(Path(pasta).glob('*.webp')):
        a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255
        t = a[..., 3] * (a[..., :3].mean(-1) if a[a[..., 3] > 0.9][:, :3].mean() > 0.5 else 1)
        rot, k = ndimage.label(t > 0.4, structure=np.ones((3, 3)))
        t[np.isin(rot, [i for i, s in enumerate(ndimage.sum(t > 0.4, rot, range(k + 1))) if s < 9])] = 0  # sujeira
        ys, xs = np.where(t > 0.4)
        t = t[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        im = Image.new('RGBA', (t.shape[1], t.shape[0]), 'white')
        im.putalpha(Image.fromarray((t * 255).astype(np.uint8)))
        im.thumbnail((360, 360), Image.LANCZOS)
        im.save(OUT / f'{f.stem}.webp', quality=80, alpha_quality=90)



TINTA = {'sangue': (176, 18, 26), 'morte': (44, 44, 46), 'conhecimento': (158, 112, 6), 'energia': (134, 32, 178), 'medo': (12, 12, 20)}
UNIOES = {'transmissao': (24, 122, 14), 'intencao': (190, 58, 12), 'assombracao': (10, 112, 156), 'contemplacao': (128, 52, 38)}


def forma(nome):
    svg = OUT / f'{nome}.svg'
    if not svg.exists():
        return Image.open(OUT / f'{nome}.webp').convert('RGBA').getchannel('A')
    import cairosvg
    return Image.open(io.BytesIO(cairosvg.svg2png(url=str(svg), output_height=360))).convert('RGBA').getchannel('A')


def simbolo_de_tinta(nome, c, r):
    """símbolo branco sobre uma mancha de tinta da cor do elemento: aparece igual no papel e no fundo escuro"""
    g = forma(nome)
    g.thumbnail((280, 280), Image.LANCZOS)
    lado = 380
    t = Image.new('L', (lado, lado))
    t.paste(g, ((lado - g.width) // 2, (lado - g.height) // 2))
    a = np.asarray(t).astype(np.float32) / 255
    halo = ndimage.gaussian_filter(ndimage.grey_dilation(a, size=(21, 21)), 13)
    n = ruido(r, 26, 18, 6, 0.7)[:lado, :lado]
    mancha = np.clip((halo * 1.5 + n * 0.55 - 0.62) * 5, 0, 1) * np.clip(halo * 6, 0, 1)
    tinta = np.array(c, np.float32) * (0.62 + 0.55 * n)[..., None]
    rgb = tinta * (1 - a[..., None]) + 250 * a[..., None]
    img = np.dstack([rgb, np.maximum(mancha, a) * 255])
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
    im.save(OUT.parent / 'elementos' / f'{nome}.webp', quality=84)


def banner(nome):
    """banner das ameaças de uma união: o fundo do tema, claro à direita"""
    f = Image.open(OUT / f'{nome}-fundo.jpg').resize((800, 562), Image.LANCZOS).crop((0, 110, 800, 434))
    b = np.asarray(f).astype(np.float32) * np.linspace(0.12, 1.15, 800, dtype=np.float32)[None, :, None] ** 1.3
    Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).save(OUT.parent / 'ameacas' / 'banner' / f'{nome}.webp', quality=78)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for i, fn in enumerate((morte, conhecimento, energia, medo, transmissao, intencao, assombracao, contemplacao)):
        img = np.clip(fn(np.random.default_rng(70 + i)), 0, 255).astype(np.uint8)
        Image.fromarray(img).save(OUT / f'{fn.__name__}-fundo.jpg', quality=74, progressive=True)
    if len(sys.argv) > 1:
        simbolos(sys.argv[1])
    for i, (nome, c) in enumerate({**UNIOES, **TINTA}.items()):
        simbolo_de_tinta(nome, c, np.random.default_rng(90 + i))
    for nome in UNIOES:
        banner(nome)
