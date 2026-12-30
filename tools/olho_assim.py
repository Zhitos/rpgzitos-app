# O olho do tema "Olho assimilado" (renderer/rpg-assim/olho.webp): desenho nosso, feito todo por código, sem recorte do livro.
# uso: python3 tools/olho_assim.py renderer/rpg-assim/olho.webp   (precisa de numpy e Pillow)
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1800, 760
rng = np.random.default_rng(11); random.seed(23)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
def noise(cell, seed):  # ruído suave: grade aleatória ampliada
    r = np.random.default_rng(seed); g = r.random((int(H / cell) + 4, int(W / cell) + 4)).astype(np.float32)
    im = Image.fromarray(g, 'F').resize((int(g.shape[1] * cell), int(g.shape[0] * cell)), Image.BICUBIC); return np.asarray(im)[:H, :W]
def fbm(cell, seed, o=5): return sum(noise(max(cell / 2 ** i, 2), seed + i) * .5 ** i for i in range(o)) / sum(.5 ** i for i in range(o))
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
C = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def mix(img, col, a): a = np.clip(a, 0, 1)[..., None]; return img * (1 - a) + (C(col) if isinstance(col, str) else col) * a
def add(img, col, a): return img + C(col) * np.clip(a, 0, 4)[..., None]
def blur(a, r): return np.asarray(Image.fromarray(np.clip(a, 0, 1).astype(np.float32) * 255).convert('L').filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
def stroke(pts, w0, w1, bl=0):  # traço que afina, como máscara
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); n = len(pts)
    for i, (x, y) in enumerate(pts):
        r = w0 + (w1 - w0) * i / max(n - 1, 1); d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(bl)) if bl else im, np.float32) / 255
wx, wy = fbm(150, 1) - .5, fbm(150, 9) - .5; fx, fy = fbm(26, 20, 3) - .5, fbm(26, 30, 3) - .5
cx, cy, a = 1170, 372, 400                          # centro e meia largura do olho
rot = math.radians(4); dx, dy = X - cx + fx * 9, Y - cy + fy * 9
u = (dx * math.cos(rot) + dy * math.sin(rot)) / a; v = (-dx * math.sin(rot) + dy * math.cos(rot)) / a
k = np.clip(1 - u * u, 0, 1)
up = -(.40 * k ** .80 + .07 * k * np.exp(-((u + .22) / .5) ** 2)); lo = .27 * k ** .92 + .05 * k * np.exp(-((u - .25) / .5) ** 2)
ins = np.minimum(v - up, lo - v); eye = ss(-.004, .012, ins) * (np.abs(u) < 1)
# pele escura, com fibras e luz de brasa vinda da esquerda e de baixo
f = fbm(210, 40, 6); fib = np.abs(np.sin((v * 13 + wx * 9 + u * 2.2 + fbm(60, 60) * 3) * 2.2))
img = np.zeros((H, W, 3), np.float32) + C('#0b0a0d')
img = add(img, '#2a1812', f ** 2 * .75); img = add(img, '#1c1512', (1 - fib) ** 4 * .55 * f)
R = np.sqrt(u * u + (v * 1.5) ** 2)
img = add(img, '#7a2a0c', np.exp(-(((u + .75) / .75) ** 2 + ((v - .32) / .42) ** 2)) * (.1 + f * .55)); img = add(img, '#5b200c', np.exp(-(((u - .75) / .45) ** 2 + ((v - .3) / .22) ** 2)) * f)
# dobras da pálpebra de cima, frias
for i, (off, w, s) in enumerate([(.075, .020, .8), (.125, .028, 1.0), (.185, .030, .62), (.25, .035, .36), (.33, .05, .2)]):
    kk = np.clip(1 - (u / (1.05 + i * .06)) ** 2, 0, 1); line = -(.40 * kk ** .78 + off * (.45 + .55 * kk) + .05 * kk) + wy * .03
    d = v - line; br = .35 + .65 * fbm(46, 70 + i, 3) * (1 + np.sin(u * 40 + v * 30 + i) * .12)
    img = mix(img, '#060609', np.exp(-((d - .022) / (w * .8)) ** 2) * .75 * kk ** .3)
    img = add(img, '#2f6fae', np.exp(-(d / (w * .55)) ** 2) * s * br * kk ** 1.1 * np.exp(-((u + .05) / .62) ** 2) * .9)
# globo: ferrugem nos cantos, azul no meio
g = fbm(70, 90); ball = np.zeros_like(img) + C('#160c0c'); ball = add(ball, '#8c3410', ss(.28, .85, np.abs(u)) * (.06 + g * .55)); ball = add(ball, '#12233f', np.exp(-(u / .55) ** 2) * g)
vein = np.abs(fbm(95, 100) - .5); ball = add(ball, '#c4521a', np.exp(-(vein / .012) ** 2) * ss(.3, .7, np.abs(u)) * .55)
# íris
ix, iy, ir = .0, -.075, .375
px, py = u - ix + wx * .03, v - iy + wy * .03; r = np.sqrt(px * px + py * py) / ir; th = np.arctan2(py, px)
ang = ((th / (2 * np.pi)) % 1); rr = np.random.default_rng(5)
def ring(n, s):  # fibras radiais
    t = np.random.default_rng(s).random(n).astype(np.float32); t = np.append(t, t[0]); return np.interp((ang + (r - .5) * .02 + wx * .03) * n % n, np.arange(n + 1), t).astype(np.float32)
fibr = ring(170, 1) * .5 + ring(80, 2) * .3 + ring(360, 3) * .2; cel = fbm(58, 120, 4)
iris = np.zeros_like(img) + C('#071329'); iris = add(iris, '#1c56c4', fibr ** 1.6 * ss(.2, .5, r) * (1 - ss(.66, .98, r)) * .8)
iris = add(iris, '#3f86ff', ss(.52, .7, cel) * (1 - ss(.45, .95, r)) * (.25 + fibr) * .6)
gr = np.exp(-((px + .12) / .10) ** 2 - ((py - .10) / .085) ** 2) + .55 * np.exp(-((px - .10) / .07) ** 2 - ((py + .12) / .06) ** 2)
iris = add(iris, '#4fae2e', gr * (.2 + fibr) * (.25 + cel) * .8)
iris = mix(iris, '#02040a', ss(.80, 1.0, r) * .9)
def pup(qx, qy, q, cor, br):  # pupila irregular com borda acesa
    global iris
    d = np.sqrt((px - qx) ** 2 + (py - qy) ** 2) / q * (1 + (fbm(34, 140, 3) - .5) * .5)
    iris = add(iris, cor, np.exp(-((d - 1.12) / .16) ** 2) * br * (.45 + fibr)); iris = add(iris, '#5aa2ff', np.exp(-((d - 1.55) / .32) ** 2) * .16 * br * (.3 + fibr)); iris = mix(iris, '#010103', 1 - ss(.88, 1.08, d))
pup(0, 0, .098, '#d2571a', .6); pup(.205, .04, .036, '#8fb6ff', .5); pup(-.215, -.035, .030, '#d2571a', .6); pup(.09, .185, .024, '#7bd04a', .55)
ball = ball * (1 - (1 - ss(.94, 1.03, r))[..., None]) + iris * (1 - ss(.94, 1.03, r))[..., None]
def to(uu, vv): return cx + a * (uu * math.cos(rot) - vv * math.sin(rot)), cy + a * (uu * math.sin(rot) + vv * math.cos(rot))
def curva(p, n=160, j=0, s=1):  # catmull-rom com tremor
    q = [p[0]] + p + [p[-1]]; o = []; rn = random.Random(s); fa = [rn.uniform(0, 6) for _ in range(3)]
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n // (len(p) - 1), endpoint=False):
            z = [.5 * (2 * q[i][c] + (q[i + 1][c] - q[i - 1][c]) * t + (2 * q[i - 1][c] - 5 * q[i][c] + 4 * q[i + 1][c] - q[i + 2][c]) * t * t + (3 * q[i][c] - q[i - 1][c] - 3 * q[i + 1][c] + q[i + 2][c]) * t ** 3) for c in (0, 1)]
            m = len(o) / n * 6.3; o.append((z[0] + j * (math.sin(m * 3 + fa[0]) + .5 * math.sin(m * 7 + fa[1])), z[1] + j * (math.cos(m * 4 + fa[2]) + .5 * math.sin(m * 9))))
    return o
def raiz(im, p, w0, w1, esc, cor, luz, j=3, s=1, forca=1):  # raiz com volume: sombra, corpo e fio de luz
    c = curva(p, 420, j, s); im = mix(im, '#040304', stroke([(x + 4, y + 7) for x, y in c], w0 * 1.5, w1 * 1.5, 7) * .8 * forca); b = stroke(c, w0, w1, 1.6)
    t = .55 + .9 * fbm(22, 200 + s, 3); im = mix(im, C(esc) * t[..., None], b * .95 * forca); im = mix(im, C(cor) * t[..., None], stroke([(x - w0 * .18, y - w0 * .2) for x, y in c], w0 * .62, w1 * .6, w0 * .28 + .6) * .9 * forca)
    return add(im, luz, stroke([(x - w0 * .34, y - w0 * .36) for x, y in c], w0 * .17, max(w1 * .16, .5), 1.1) * (t - .3) * .4 * forca)
def campo(alt, p, w0, w1, s, c):  # soma uma raiz de largura irregular ao campo de altura
    q = curva(p, 420, 5, s); im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); rn = random.Random(s); fa, fb = rn.uniform(0, 6), rn.uniform(0, 6)
    for i, (x, y) in enumerate(q):
        t = i / len(q); r = (w0 + (w1 - w0) * t) * (.92 + .28 * math.sin(t * 23 + fa) * math.sin(t * 9 + fb)); d.ellipse([x - r, y - r, x + r, y + r], fill=int(255 * c))
    return np.maximum(alt, np.asarray(im, np.float32) / 255)
def carne(im, alt, esc, cor, luz, forca):
    teia = ss(.20, .52, blur(alt, 17)) * .55; m = np.maximum(ss(.25, .7, blur(alt, 2.2)), teia); h = blur(alt, 2) * .3 + blur(alt, 5) * .5 + blur(alt, 11) * .7 + teia * .35 + (fbm(16, 210, 4) - .5) * .16 * m
    gy, gx = np.gradient(h); l = np.clip(-(gx * .55 + gy * .83) * 13, -1, 1); t = .35 + 1.0 * fbm(120, 220, 5)
    im = im * (1 - .72 * blur(np.roll(alt, (9, 5), (0, 1)), 11) * forca)[..., None]
    corpo = C(esc) * (1 - ss(.1, .9, l + h * .55))[..., None] + C(cor) * ss(.1, .9, l + h * .55)[..., None]
    im = im * (1 - m * .93)[..., None] + (corpo * t[..., None]) * (m * .93)[..., None]
    return add(im, luz, m * ss(.42, 1, l) * t * .62)
P = lambda *l: [to(*q) for q in l]
ball = raiz(ball, P((-.02, .06), (.06, .13), (.045, .22), (.12, .32)), 4, 2, '#3a1408', '#9c3d12', '#ff9a4a', 2, 3); ball = raiz(ball, P((-.22, -.01), (-.27, .08), (-.36, .13), (-.52, .12)), 3.4, 2, '#3a1408', '#a8431a', '#ff9a4a', 2, 4)
ball = raiz(ball, P((.24, .03), (.36, .0), (.50, .05), (.72, .03)), 3, 1.5, '#3a1408', '#a8431a', '#ff9a4a', 2, 5)
ball *= (.05 + .95 * ss(.0, .27, v - up))[..., None]; ball *= (.45 + .55 * ss(0, .07, lo - v))[..., None]
for hx, hy, q, s in [(-.075, -.115, .030, .85), (-.03, -.135, .014, .55), (.12, .16, .012, .4)]: ball = add(ball, '#cfe6ff', np.exp(-(((px - hx) / q) ** 2 + ((py - hy) / (q * .6)) ** 2)) * s)
img = img * (1 - eye[..., None]) + ball * eye[..., None]
# borda de baixo, carnuda e com nós; linha escura em cima
edge = lambda d, w: np.exp(-(d / w) ** 2) * (np.abs(u) < 1.02)
nos = .55 + .45 * np.sin(u * 58 + wx * 10) * fbm(30, 160, 3) + fbm(18, 165, 3) * .5
img = mix(img, C('#7d4a36') * nos[..., None], edge(v - lo - .022, .024) * .9 * k ** .25); img = add(img, '#e8a47c', edge(v - lo - .010, .007) * .42 * nos * k ** .4); img = mix(img, '#050405', edge(v - lo - .064, .018) * .6 * k ** .3)
img = mix(img, '#030305', edge(v - up + .016, .034) * .97)
# raízes de ferrugem que tomam o canto esquerdo e sobem
A, B = 1, .72; alt = np.zeros((H, W), np.float32)
for p, w0, w1, c, s in [
 (((-1.02, .06), (-1.12, -.22), (-1.0, -.52), (-1.16, -.80), (-1.08, -1.1)), 17, 7, A, 1), (((-.94, .0), (-.80, -.28), (-.86, -.55), (-.70, -.80), (-.74, -1.1)), 12, 5, A, 2),
 (((-1.05, -.32), (-1.32, -.48), (-1.52, -.42), (-1.80, -.66), (-2.1, -.70)), 11, 3, A, 3), (((-1.04, -.60), (-.92, -.70), (-.84, -.62)), 7, 4, B, 4),
 (((-1.0, .10), (-1.26, .22), (-1.50, .16), (-1.82, .38), (-2.3, .36)), 13, 3, B, 5), (((-.96, .12), (-.98, .40), (-1.16, .62), (-1.10, 1.1)), 13, 6, B, 6), (((-1.04, .44), (-.82, .56), (-.72, .80), (-.78, 1.1)), 8, 4, B, 7),
 (((-1.28, .22), (-1.36, .46), (-1.60, .62), (-1.66, 1.1)), 7, 3, B, 8), (((-1.5, -.42), (-1.62, -.22), (-1.86, -.12), (-2.2, -.16)), 6, 2, B, 9), (((-.70, .24), (-.60, .42), (-.66, .62), (-.52, .84)), 6, 2, B, 10),
 (((.98, .02), (1.12, .14), (1.30, .12), (1.62, .32)), 9, 2, B, 11), (((.80, .22), (.86, .38), (1.02, .46), (1.08, .74)), 6, 2, B, 12), (((-1.12, -.20), (-.98, -.27), (-.86, -.20)), 5, 5, A, 13), (((-.86, -.50), (-1.0, -.40), (-1.05, -.36)), 4, 5, A, 14), (((-1.36, .20), (-1.24, .36), (-1.02, .34)), 4, 5, B, 15), (((-.84, -.44), (-.62, -.60), (-.36, -.68), (-.1, -.90)), 7, 2, B, 16), (((-1.46, .40), (-1.7, .36), (-2.0, .56)), 4, 2, B, 17)]:
    alt = campo(alt, P(*p), w0, w1, s, c)
img = carne(img, alt, '#2a0f08', '#8a3110', '#f08a45', 1)
# membrana fina entre as raízes
img = add(img, '#6b230a', np.exp(-(((u + 1.02) / .20) ** 2 + ((v + .5) / .42) ** 2)) * f * .5)
# raiz azul embaixo à direita e musgo no alto
azul = np.zeros((H, W), np.float32)
for p, w0, w1, s in [(((.10, .60), (.38, .52), (.62, .66), (.95, .60), (1.25, .80), (1.7, .84)), 9, 3, 21), (((.62, .66), (.70, .82), (.90, .98)), 6, 3, 22), (((.38, .52), (.28, .72), (.36, 1.0)), 5, 2, 23)]: azul = campo(azul, P(*p), w0, w1, s, .9)
img = carne(img, azul, '#081426', '#1b4a86', '#79b4ff', 1)
mz = ss(.18, .95, (X / W - .74) * 2.6 + (.42 - Y / H) * 1.5 + (fbm(120, 180) - .5) * 1.3); mt = fbm(30, 190, 5)
img = mix(img, '#0b1a0a', mz * .8); img = add(img, '#2f6d18', mz * np.exp(-(np.abs(fbm(80, 195) - .5) / .035) ** 2) * mt * .9); img = add(img, '#2c5a18', mz * mt ** 2 * .75)
# acabamento: brilho, grão, vinheta e luz
lum = blur(np.clip(img.max(2) - .35, 0, 1), 16); img = img + img * (lum * 1.1)[..., None]
img *= (1.02 - .5 * ss(.75, 2.6, np.sqrt((u + .15) ** 2 + (v * 1.7) ** 2)))[..., None]; img += (rng.random((H, W, 1), np.float32) - .5) * .022
img = np.clip(img, 0, 1) ** .86
Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(2, 60, 2)).save(sys.argv[1], quality=82, method=6)
