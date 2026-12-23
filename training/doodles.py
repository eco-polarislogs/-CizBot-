"""Kapışma modunun nokta nokta açılan çizimlerini seçer.
Eğitimde hiç kullanılmayan çizimlerden, her kelime için en anlaşılır olanları alır."""
import base64, json, sys
import numpy as np
import torch
from train import build_net

PER_WORD, SKIP = 3, {'circle', 'square', 'triangle', 'hexagon', 'octagon', 'stitches', 'spreadsheet', 'yoga', 'hockey_puck', 'ceiling_fan', 'hot_tub',
                     'elbow', 'knee', 'arm', 'leg', 'toe', 'finger', 'wine_glass', 'wine_bottle', 'The_Great_Wall_of_China', 'power_outlet', 'roller_coaster', 'beard', 'lighter', 'cannon', 'skull'}

def main(out='../public/model/doodles.json'):
    ck, X = torch.load('model.pt', map_location='cpu'), torch.from_numpy(np.load('data.npy')).float()
    net = build_net(len(ck['words'])).eval()
    net.load_state_dict(ck['state'])
    torch.manual_seed(1)  # train.py ile aynı ayrım
    order = torch.randperm(X.shape[1])
    held = order[int(X.shape[1] * .88):]
    words, blob = [], bytearray()
    with torch.no_grad():
        for w, (key, *_) in enumerate(ck['words']):
            if key in SKIP:
                continue
            imgs = X[w, held]
            p = net(imgs[:, None]).softmax(1)[:, w]
            for i in p.argsort(descending=True)[:PER_WORD]:
                if p[i] < .12:  # model bile tanımıyorsa insan için de anlaşılmazdır
                    continue
                q = (imgs[i].flatten().clamp(0, 1) * 3).round().byte().numpy().reshape(-1, 4)
                blob.extend((q[:, 0] | q[:, 1] << 2 | q[:, 2] << 4 | q[:, 3] << 6).tobytes())
                words.append(w)
    with open(out, 'w') as f:
        json.dump({'words': words, 'data': base64.b64encode(blob).decode()}, f)
    print(f'{len(words)} çizim, {len(set(words))} kelime, {len(blob) // 1024} KB')

if __name__ == '__main__':
    main(*sys.argv[1:])
