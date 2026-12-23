"""Eğitilen ağı oyunun okuduğu model.json dosyasına çevirir (8 bit ağırlıklar)."""
import base64, json, sys
import torch
from torch import nn
from train import build_net

def main(src='model.pt', out='../public/model/model.json'):
    ck = torch.load(src, map_location='cpu')
    words = ck['words']
    net = build_net(len(words)).eval()
    net.load_state_dict(ck['state'])
    blob, layers = bytearray(), []

    def pack(t):
        scale = float(t.abs().max() / 127) or 1.0
        q = torch.round(t / scale).to(torch.int8).contiguous().numpy().tobytes()
        at = len(blob)
        blob.extend(q)
        return {'at': at, 'n': len(q), 'scale': scale}

    def fold(w, b, bn, shape):  # toplu normalizasyonu katmanın içine göm
        k = bn.weight / torch.sqrt(bn.running_var + bn.eps)
        return w * k.view(shape), (b - bn.running_mean) * k + bn.bias

    mods = [m for x in net for m in (x if isinstance(x, nn.Sequential) else [x])]
    with torch.no_grad():
        for i, m in enumerate(mods):
            after = mods[i + 1] if i + 1 < len(mods) else None
            if isinstance(m, nn.Conv2d):
                w, b = fold(m.weight, m.bias, after, (-1, 1, 1, 1))
                # ağırlık sırası: yükseklik, genişlik, giriş, çıkış
                layers.append({'type': 'conv', 'i': m.in_channels, 'o': m.out_channels, 'w': pack(w.permute(2, 3, 1, 0)), 'b': pack(b)})
            elif isinstance(m, nn.MaxPool2d):
                layers.append({'type': 'pool'})
            elif isinstance(m, nn.Linear):
                w, b = (m.weight, m.bias) if after is None else fold(m.weight, m.bias, after, (-1, 1))
                if after is not None:  # ilk yoğun katman: kanal önce -> kanal sonda
                    w = w.view(m.out_features, -1, 3, 3).permute(0, 2, 3, 1).reshape(m.out_features, -1)
                layers.append({'type': 'dense', 'o': m.out_features, 'relu': after is not None, 'w': pack(w.t()), 'b': pack(b)})
    model = {'words': [{'ad': w[1], 'tur': w[2]} for w in words], 'accuracy': ck['accuracy'], 'layers': layers, 'weights': base64.b64encode(blob).decode()}
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(model, f, ensure_ascii=False)
    print(f'{out} yazıldı: {len(blob) / 1024:.0f} KB, doğruluk {ck["accuracy"]}')

if __name__ == '__main__':
    main(*sys.argv[1:])
