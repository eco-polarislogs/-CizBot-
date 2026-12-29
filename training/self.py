"""Çizbot'un kendini tanıması: hazır ağın üstüne küçük bir "bu benim!" algılayıcısı eğitir, model.json'a ekler.
Kimsenin çizdiği hazır bir "robot" verisi yok; o yüzden el çizimine benzeyen binlerce Çizbot üretilir.
Sıra: train.py, export.py, sonra bu dosya.  Kullanım: python self.py"""
import base64, json, math, random, sys
import numpy as np
import torch
import torch.nn.functional as F
from torch import nn
from train import build_net

R = random.Random(5)
u, chance = lambda a, b: R.uniform(a, b), lambda p: R.random() < p

# ---- El çizimi parçaları: her çizgi [(x, y), ...] ----
def shaky(pts, amp):
    """Elin titremesi: yavaş dalgalanma"""
    a, b, f, g = u(0, 6), u(0, 6), u(.02, .06), u(.02, .06)
    return [(x + amp * math.sin(a + y * f + i * .21), y + amp * math.sin(b + x * g + i * .17)) for i, (x, y) in enumerate(pts)]

def line(x0, y0, x1, y1, bend=0):
    mx, my = (x0 + x1) / 2 - (y1 - y0) * bend, (y0 + y1) / 2 + (x1 - x0) * bend
    return [((1 - t) ** 2 * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * my + t * t * y1) for t in np.linspace(0, 1, 9)]

def oval(x, y, rx, ry, n=22):
    a, turn, drift = u(0, 6.28), u(.9, 1.08), u(-.12, .12)
    return [(x + rx * (1 + drift * t) * math.cos(a + 6.283 * turn * t), y + ry * (1 + drift * t) * math.sin(a + 6.283 * turn * t)) for t in np.linspace(0, 1, n)]

def box(x, y, w, h, power=None):
    """Köşeli ya da yuvarlak köşeli kutu (süperelips)"""
    n, a = power or R.choice([4, 5, 7, 12, 30]), u(0, 6.28)
    out, turn = [], u(.94, 1.05)
    for t in np.linspace(0, 1, 44):
        c, s = math.cos(a + 6.283 * turn * t), math.sin(a + 6.283 * turn * t)
        k = (abs(c) ** n + abs(s) ** n) ** (-1 / n)
        out.append((x + w * c * k, y + h * s * k))
    return out

def blob(x, y, r):
    """İçi karalanmış yuvarlak"""
    return [(x + r * math.cos(i * 2.4) * (i % 5) / 5, y + r * math.sin(i * 2.4) * (i % 5) / 5) for i in range(18)]

def finish(strokes):
    amp, t, sx = u(0, 3.2), u(-.16, .16), u(.9, 1.1)
    return [[(sx * (x * math.cos(t) - y * math.sin(t)), x * math.sin(t) + y * math.cos(t)) for x, y in shaky(s, amp)] for s in strokes]

def eyes(x, y, gap, r):
    kind, s = R.choice(['oval', 'oval', 'tall', 'dot', 'arc', 'ring', 'box', 'line']), []
    for e in (-1, 1):
        cx = x + e * gap
        if kind == 'oval': s.append(oval(cx, y, r, r * u(.9, 1.2)))
        elif kind == 'tall': s.append(oval(cx, y, r * .7, r * 1.5))
        elif kind == 'dot': s.append(blob(cx, y, r * .8))
        elif kind == 'arc': s.append([(cx + r * 1.1 * math.cos(a), y + r * math.sin(a)) for a in np.linspace(math.pi, 2 * math.pi, 9)])
        elif kind == 'ring': s += [oval(cx, y, r * 1.2, r * 1.2), blob(cx, y, r * .4)]
        elif kind == 'box': s.append(box(cx, y, r, r, 12))
        else: s.append(line(cx, y - r, cx, y + r))
    return s

def mouth(x, y, w):
    kind = R.choice(['smile', 'smile', 'smile', 'open', 'flat', 'grid'])
    if kind == 'smile': return [line(x - w, y, x + w, y, u(.25, .6))]
    if kind == 'open': return [line(x - w, y, x + w, y, u(.5, .9)) + line(x + w, y, x - w, y)]
    if kind == 'flat': return [line(x - w, y, x + w, y)]
    return [box(x, y, w, w * .3, 12)] + [line(x + k * w * .5, y - w * .3, x + k * w * .5, y + w * .3) for k in (-1, 0, 1)]

def robot():
    """Çizbot: kutu kafa, ekran yüz, anten, yuvarlak kulaklar; bazen gövde, kollar, bacaklar"""
    w, h, s = u(80, 135), u(68, 100), []
    s.append(box(0, 0, w, h))
    if chance(.5): s.append(box(0, u(-3, 5), w * u(.72, .87), h * u(.68, .85)))
    s += eyes(0, -h * u(.05, .3), w * u(.3, .45), u(9, 20))
    if chance(.92): s += mouth(0, h * u(.3, .48), w * u(.2, .42))
    antenna, ears = chance(.86), chance(.62)
    if not antenna and not ears: antenna = True
    if antenna:
        two = chance(.16)
        for x in ((-w * .4, w * .4) if two else (u(-8, 8),)):
            top, lean = u(24, 62), u(-9, 9) + (x * .3 if two else 0)
            s.append(line(x, -h, x + lean, -h - top))
            r = u(8, 17)
            if chance(.93): s.append(oval(x + lean, -h - top - r, r, r) if chance(.75) else blob(x + lean, -h - top - r, r))
        if chance(.25): s.append(line(-20, -h - 6, 20, -h - 6))
    if ears:
        kind, r, rx = R.choice(['oval', 'half', 'box']), u(18, 36), u(9, 24)
        for e in (-1, 1):
            if kind == 'oval': s.append(oval(e * (w + rx * u(.6, 1)), 0, rx, r))
            elif kind == 'box': s.append(box(e * (w + rx), 0, rx, r, 12))
            else: s.append([(e * (w + rx * 1.4 * math.cos(a)), r * math.sin(a)) for a in np.linspace(-1.57, 1.57, 12)])
            if chance(.3): s.append(oval(e * (w + rx), 0, rx * .5, r * .5))
    if chance(.62):
        neck, big = u(0, 20), chance(.4)  # çocuklar gövdeyi çoğu zaman kafadan büyük çizer
        bw, bh = (w * u(.85, 1.45), u(80, 170)) if big else (w * u(.45, .85), u(30, 80))
        y = h + neck + bh
        if neck > 6: s += [line(-9, h, -9, h + neck), line(9, h, 9, h + neck)]
        s.append(box(0, y, bw, bh))
        if chance(.5): s.append(oval(0, y, u(6, 15), u(6, 15)))
        if chance(.2): s.append(box(0, y, bw * .55, bh * .5))
        if chance(.75):
            style, up = R.choice(['line', 'hands', 'line+']), chance(.35)
            for e in (-1, 1):
                ex, ey = e * (bw + u(28, 90)), y + (-u(30, 110) if up else u(5, 80))
                if style != 'hands': s.append(line(e * bw, y - bh * .4, ex, ey, u(-.2, .2)))
                if style != 'line': s.append(oval(ex, ey, u(9, 17), u(9, 17)))
        if chance(.6):
            for e in (-1, 1):
                lx, ly = e * bw * .5, y + bh + u(18, 110 if big else 50)
                s.append(line(lx, y + bh, lx, ly) if chance(.65) else box(lx, (y + bh + ly) / 2, bw * .22, (ly - y - bh) / 2, 20))
                if chance(.6): s.append(line(lx, ly, lx + e * 20, ly) if chance(.5) else oval(lx, ly + 7, 15, 8))
        elif chance(.25): s.append(oval(0, y + bh + 12, w * .9, 12))
    return finish(s)

def lookalike():
    """Benzer ama Çizbot olmayanlar: gülen yüz, televizyon, kedi, ayı, ev, saat, radyo, çöp adam..."""
    kind, w, h, s = R.randrange(15), u(75, 130), u(65, 110), []
    if kind == 0: s = [oval(0, 0, w, w)] + eyes(0, -w * .25, w * .35, u(9, 18)) + mouth(0, w * .35, w * .45)
    elif kind == 1:  # televizyon: ekran boş
        s = [box(0, 0, w, h), box(0, 0, w * .8, h * .78)]
        if chance(.6): s += [line(0, -h, -40, -h - 50), line(0, -h, 40, -h - 50)]
        if chance(.5): s += [line(-w * .5, h, -w * .6, h + 25), line(w * .5, h, w * .6, h + 25)]
    elif kind == 2:  # kedi, tilki
        s = [oval(0, 0, w, w * .85)] + eyes(0, -10, w * .38, 10) + [line(-w * .1, 18, w * .1, 18)]
        for e in (-1, 1): s += [[(e * w * .8, -w * .5), (e * w * .75, -w * 1.25), (e * w * .25, -w * .8)]] + [line(e * 30, 25 + k * 9, e * w * 1.2, 15 + k * 14) for k in range(2)]
    elif kind == 3:  # ayı, fare
        r = w * u(.3, .5)
        s = [oval(0, 0, w, w * .9), oval(-w * .8, -w * .8, r, r), oval(w * .8, -w * .8, r, r)] + eyes(0, -10, w * .35, 9) + mouth(0, w * .4, w * .25)
    elif kind == 4:  # ev
        s = [box(0, 0, w, h, 30), [(-w * 1.1, -h), (0, -h * 1.9), (w * 1.1, -h)], box(0, h * .55, w * .2, h * .45, 30)] + [box(e * w * .55, -h * .25, w * .2, h * .2, 30) for e in (-1, 1)]
    elif kind == 5:  # çalar saat
        s = [oval(0, 0, w, w), line(0, 0, 0, -w * .6), line(0, 0, w * .4, 10)] + [oval(e * w * .6, -w * .95, w * .3, w * .22) for e in (-1, 1)]
    elif kind == 6:  # radyo, teyp
        s = [box(0, 0, w * 1.2, h * .7), oval(-w * .6, 0, h * .4, h * .4), oval(w * .6, 0, h * .4, h * .4), line(w * .7, -h * .7, w, -h * 1.7)]
    elif kind == 7:  # insan yüzü, saçlı
        s = [oval(0, 0, w * .8, w)] + eyes(0, -10, w * .32, 9) + mouth(0, w * .45, w * .3) + [line(k * w * .16, -w * .85, k * w * .2, -w * u(1.1, 1.5), .1) for k in range(-4, 5)]
    elif kind == 8:  # çöp adam
        s = [oval(0, -90, 34, 34), line(0, -56, 0, 40), line(0, -30, -50, 5), line(0, -30, 50, 5), line(0, 40, -40, 110), line(0, 40, 40, 110)] + (eyes(0, -96, 12, 4) if chance(.6) else [])
    elif kind == 9:  # hesap makinesi, telefon, dolap
        s = [box(0, 0, w * .75, w * 1.1), box(0, -w * .7, w * .55, w * .2)] + [box(x * w * .35, y * w * .33 + 10, 11, 11, 12) for x in (-1, 0, 1) for y in (0, 1, 2)]
    elif kind == 10:  # araba, otobüs, tren
        s = [box(0, 0, w * 1.4, h * .6), oval(-w * .7, h * .7, 24, 24), oval(w * .7, h * .7, 24, 24)] + [box(k * w * .7, -h * .2, w * .25, h * .22, 12) for k in (-1, 0, 1)]
    elif kind == 11:  # lamba, mantar, uçan balon: tek saplı yuvarlak
        s = [oval(0, 0, w * .7, w * .7), line(0, w * .7, 0, w * 1.9)] + ([box(0, w * 2, 20, 14)] if chance(.5) else [])
    elif kind == 12:  # uzaylı: oval kafa, iki anten
        s = [oval(0, 0, w * .75, w * 1.1)] + eyes(0, -10, w * .38, u(14, 26)) + mouth(0, w * .6, w * .25)
        for e in (-1, 1): s += [line(e * w * .3, -w, e * w * .5, -w * 1.5), oval(e * w * .5, -w * 1.6, 10, 10)]
    elif kind == 13:  # böcek, arı, uğur böceği
        s = [oval(0, 0, w, w * u(.7, 1)), line(0, -w * .8, 0, w * .8), oval(0, -w * 1.1, w * .4, w * .3)] + [oval(u(-.6, .6) * w, u(-.5, .5) * w, 12, 12) for _ in range(4)]
        s += [line(e * 15, -w * 1.3, e * 40, -w * 1.7) for e in (-1, 1)]
    else:  # rastgele şekiller
        for _ in range(R.randint(2, 7)):
            x, y, a = u(-100, 100), u(-100, 100), u(15, 80)
            s.append(R.choice([lambda: box(x, y, a, a * u(.5, 1.2)), lambda: oval(x, y, a, a), lambda: line(x, y, u(-120, 120), u(-120, 120), u(-.4, .4))])())
    return finish(s)

def raster(strokes, width):
    """public/js/core/net.js içindeki rasterize() ile aynı"""
    pts = np.concatenate([np.array(s, 'f4') for s in strokes])
    lo, hi = pts.min(0), pts.max(0)
    k, mid = 24.5 / max((hi - lo).max(), 40), (lo + hi) / 2
    a = np.concatenate([np.array(s[:1] + s[:-1], 'f4') for s in strokes])
    a, d = (a - mid) * k + 14, (pts - a) * k
    gy, gx = np.mgrid[0:28, 0:28].reshape(2, -1, 1) + .5
    px, py = gx - a[:, 0], gy - a[:, 1]
    t = np.clip((px * d[:, 0] + py * d[:, 1]) / np.maximum((d * d).sum(1), 1e-6), 0, 1)
    return np.clip(width / 2 + .5 - np.hypot(px - t * d[:, 0], py - t * d[:, 1]).min(1), 0, 1).reshape(28, 28).astype('f4')

def draw(make, n):
    return torch.from_numpy(np.stack([raster(make(), u(1.1, 1.75)) for _ in range(n)]))[:, None]

def main(path='../public/model/model.json', count=9000):
    torch.manual_seed(5)
    ck, X = torch.load('model.pt', map_location='cpu'), torch.from_numpy(np.load('data.npy')).float()
    net = build_net(len(ck['words'])).eval()
    net.load_state_dict(ck['state'])
    eye = net[:list(map(type, net)).index(nn.Flatten)]  # ağın gören kısmı
    def see(x):  # kanal sonda: net.js ile aynı sıra
        with torch.no_grad():
            return torch.cat([eye(b).permute(0, 2, 3, 1).flatten(1) for b in x.split(500)])

    torch.manual_seed(1)  # train.py ile aynı ayrım: test çizimleri burada da hiç görülmez
    order, cut = torch.randperm(X.shape[1]), int(X.shape[1] * .88)
    torch.manual_seed(5)
    people, unseen = X[:, order[:cut]].reshape(-1, 1, 28, 28), X[:, order[cut:]].reshape(-1, 1, 28, 28)
    thick = lambda x: torch.maximum(x, torch.rand(len(x), 1, 1, 1) * .6 * F.max_pool2d(x, 3, 1, 1)).clamp(0, 1)
    me, fake = draw(robot, count), draw(lookalike, count)
    me2, fake2 = draw(robot, 2000), draw(lookalike, 2000)
    pos, neg = see(thick(me)), see(torch.cat([people, thick(fake)]))
    head = nn.Sequential(nn.Dropout(.3), nn.Linear(pos.shape[1], 12), nn.ReLU(), nn.Linear(12, 1))
    scale = torch.cat([pos, neg]).std(0).clamp(min=.05)
    opt, steps = torch.optim.AdamW(head.parameters(), 2e-3, weight_decay=.05), 4000
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=steps)
    hard = torch.arange(len(neg))
    for i in range(steps):
        if i and i % 800 == 0:  # en çok yanıltanlara daha sık bak
            with torch.no_grad(): hard = head.eval()(neg / scale)[:, 0].argsort(descending=True)[:4000]
            head.train()
        n = torch.cat([neg[torch.randint(len(neg), (192,))], neg[hard[torch.randint(len(hard), (96,))]]])
        p = pos[torch.randint(len(pos), (160,))]
        out = head(torch.cat([p, n]) / scale)[:, 0]
        loss = F.binary_cross_entropy_with_logits(out, torch.cat([torch.ones(len(p)), torch.zeros(len(n))]))
        opt.zero_grad(); loss.backward(); opt.step(); plan.step()
    head.eval()
    with torch.no_grad():
        a, b, c = (torch.sigmoid(head(see(x) / scale)[:, 0]) for x in (me2, unseen, fake2))
    for t in (.5, .8, .9, .95, .98):
        print(f'eşik {t}: Çizbot {(a > t).float().mean():.3f}, insan çizimi yanlış {(b > t).float().mean():.4f}, benzer yanlış {(c > t).float().mean():.4f}')
    n = X.shape[1] - cut
    worst = (b.view(-1, n) > .9).float().sum(1)
    print('en çok karışan:', [(ck['words'][i][1], int(worst[i])) for i in worst.argsort(descending=True)[:10]])

    # Ağırlıkları model.json'un sonuna ekle
    model = json.load(open(path, encoding='utf-8'))
    blob = bytearray(base64.b64decode(model['weights']))
    del blob[model.get('self', [{'w': {'at': len(blob)}}])[0]['w']['at']:]  # eskisi varsa at
    def pack(t):
        s = float(t.abs().max() / 127) or 1.0
        q, at = torch.round(t / s).to(torch.int8).contiguous().numpy().tobytes(), len(blob)
        blob.extend(q)
        return {'at': at, 'n': len(q), 'scale': s}
    with torch.no_grad():
        model['self'] = [{'type': 'dense', 'o': m.out_features, 'relu': k == 0, 'w': pack((m.weight / scale if k == 0 else m.weight).t()), 'b': pack(m.bias)} for k, m in enumerate((head[1], head[3]))]
    model['weights'] = base64.b64encode(blob).decode()
    json.dump(model, open(path, 'w', encoding='utf-8'), ensure_ascii=False)
    np.save('/tmp/cz/me.npy', me2[:60, 0].numpy()); np.save('/tmp/cz/fake.npy', fake2[:60, 0].numpy()) if '--ornek' in sys.argv else None

if __name__ == '__main__':
    main()
