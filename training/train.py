"""Çizbot'un çizim tanıma ağını sıfırdan eğitir. Önce prepare.py çalışmalı.
Kullanım: python train.py [tur sayısı] [devam]   'devam' yazılırsa model.pt üstüne eğitim sürer"""
import json, sys, time
import numpy as np
import torch
import torch.nn.functional as F
from torch import nn

def conv(i, o):
    return nn.Sequential(nn.Conv2d(i, o, 3, padding=1), nn.BatchNorm2d(o), nn.ReLU())

def build_net(classes):
    return nn.Sequential(
        conv(1, 24), conv(24, 32), nn.MaxPool2d(2), nn.Dropout2d(.05),
        conv(32, 64), conv(64, 64), nn.MaxPool2d(2), nn.Dropout2d(.1),
        conv(64, 128), conv(128, 128), nn.MaxPool2d(2), nn.Flatten(), nn.Dropout(.4),
        nn.Linear(1152, 320), nn.BatchNorm1d(320), nn.ReLU(), nn.Dropout(.5), nn.Linear(320, classes))

def augment(x):
    """Az veriyle çok çeşit: döndür, büyüt, eğ, aynala, dalgalandır, çizgiyi kalınlaştır"""
    n = len(x)
    r = lambda a: (torch.rand(n) * 2 - 1) * a
    t, s = r(.28), 1.08 + r(.2)
    sy, shear, flip = s * (1 + r(.18)), r(.18), torch.where(torch.rand(n) < .5, -1., 1.)
    A = torch.stack([torch.stack([flip * s * t.cos(), -sy * (t.sin() + shear), r(.08)], 1),
                     torch.stack([flip * s * t.sin(), sy * t.cos(), r(.08)], 1)], 1)
    grid = F.affine_grid(A, x.shape, align_corners=False)
    grid = grid + F.interpolate((torch.rand(n, 2, 5, 5) * 2 - 1) * .11, (28, 28), mode='bicubic').permute(0, 2, 3, 1)
    x = F.grid_sample(x, grid, align_corners=False)
    x = torch.maximum(x, torch.rand(n, 1, 1, 1) * .7 * F.max_pool2d(x, 3, 1, 1)) * (1 + torch.rand(n, 1, 1, 1) * .6)
    # Yarım çizimler: robot, çizim bitmeden de makul tahmin yapmayı öğrensin
    yy, xx = torch.meshgrid(torch.linspace(-1, 1, 28), torch.linspace(-1, 1, 28), indexing='ij')
    angle, cut = torch.rand(n) * 6.283, .15 + torch.rand(n) * .9
    kept = xx[None] * angle.cos()[:, None, None] + yy[None] * angle.sin()[:, None, None] < cut[:, None, None]
    x = torch.where((torch.rand(n) < .35)[:, None, None, None] & ~kept[:, None], torch.zeros(()), x)
    return x.clamp(0, 1)

def main(epochs=48, resume=False, batch=192):
    torch.manual_seed(1)
    X, words = torch.from_numpy(np.load('data.npy')), json.load(open('words.json', encoding='utf-8'))
    K, N = X.shape[:2]
    order, cut = torch.randperm(N), int(N * .88)
    Y = torch.arange(K)[:, None].expand(K, N)
    take = lambda idx: (X[:, idx].reshape(-1, 1, 28, 28).float(), Y[:, idx].reshape(-1))
    (Xt, Yt), (Xv, Yv) = take(order[:cut]), take(order[cut:])  # test çizimleri eğitimde hiç kullanılmaz
    net, avg = build_net(K), build_net(K)
    if resume:
        begin = torch.load('model.pt', map_location='cpu')['state']
        net.load_state_dict(begin)
    avg.load_state_dict(net.state_dict())
    steps, seen, start = len(Xt) // batch, 0, time.time()
    opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=.03)
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, 2.2e-3 if resume else 4e-3, total_steps=epochs * steps, pct_start=.15)
    loss_fn = lambda o, y: F.cross_entropy(o, y, label_smoothing=.1)

    def accuracy():
        avg.eval()
        with torch.no_grad():
            hit = torch.cat([avg(b) for b in Xv.split(500)]).topk(4, 1).indices == Yv[:, None]
        return {'ilk_tahmin': round(hit[:, 0].float().mean().item(), 3), 'ilk_4_tahmin': round(hit.any(1).float().mean().item(), 3)}

    for epoch in range(epochs):
        net.train()
        shuffled = torch.randperm(len(Xt))
        for i in range(steps):
            j = shuffled[i * batch:(i + 1) * batch]
            x, y = augment(Xt[j]), Yt[j]
            lam, mix = np.random.beta(.2, .2), torch.randperm(len(j))
            out = net(lam * x + (1 - lam) * x[mix])
            loss = lam * loss_fn(out, y) + (1 - lam) * loss_fn(out, y[mix])
            opt.zero_grad(); loss.backward(); opt.step(); plan.step()
            seen += 1
            keep = min(.998, seen / (seen + 9))  # ağırlıkların hareketli ortalaması daha iyi geneller
            with torch.no_grad():
                for a, b in zip(avg.state_dict().values(), net.state_dict().values()):
                    a.mul_(keep).add_(b, alpha=1 - keep) if a.is_floating_point() else a.copy_(b)
        if epoch % 5 == 4 or epoch == epochs - 1:
            acc = accuracy()
            print(f'{epoch + 1}/{epochs} {acc} {time.time() - start:.0f} sn', flush=True)
            torch.save({'state': avg.state_dict(), 'words': words, 'accuracy': acc}, 'model.pt')

    if resume:  # ilk ve son ağırlıkların karışımı: tam çizimlerde güç kaybetmeden yarım çizimlerde iyileşir
        first, last = begin, avg.state_dict()
        avg.load_state_dict({k: first[k] * .3 + last[k] * .7 if last[k].is_floating_point() else last[k] for k in last})
        torch.save({'state': avg.state_dict(), 'words': words, 'accuracy': accuracy()}, 'model.pt')
        print('karışım', accuracy())

if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 48, 'devam' in sys.argv)
