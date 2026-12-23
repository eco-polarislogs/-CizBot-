"""Eğitim verisini hazırlar: data.npy (kelime x örnek x 28 x 28).

  python prepare.py                          npm'deki quickdraw.js paketi, kelime başına 100 çizim
  python prepare.py --google --count 2000    Google'ın asıl verisi: daha iyi model, daha uzun eğitim

Veri: Quick, Draw! (Google, CC BY 4.0)"""
import argparse, glob, gzip, io, json, os, re, subprocess, tarfile, urllib.parse, urllib.request
import numpy as np

SIZE = 28
key = lambda s: re.sub('[^a-z]', '', s.lower())

def center(img):
    r, c = np.where(img > .15)
    y0, y1, x0, x1 = r.min(), r.max() + 1, c.min(), c.max() + 1
    out, top, left = np.zeros_like(img), (SIZE - y1 + y0) // 2, (SIZE - x1 + x0) // 2
    out[top:top + y1 - y0, left:left + x1 - x0] = img[y0:y1, x0:x1]
    return out

def raster(strokes, width=1.35, fit=26.0):
    """Oyundaki rasterize() ile aynı yöntem"""
    pts = np.concatenate([np.array(s[:2], 'f4').T for s in strokes])
    lo, hi = pts.min(0), pts.max(0)
    k, mid, img = fit / max((hi - lo).max(), 1), (lo + hi) / 2, np.zeros((SIZE, SIZE), 'f4')
    gy, gx = np.mgrid[0:SIZE, 0:SIZE] + .5
    for s in strokes:
        p = (np.array(s[:2], 'f4').T - mid) * k + SIZE / 2
        for a, b in zip(p[:-1], p[1:]) if len(p) > 1 else [(p[0], p[0])]:
            d = b - a
            t = np.clip(((gx - a[0]) * d[0] + (gy - a[1]) * d[1]) / max(d @ d, 1e-6), 0, 1)
            img = np.maximum(img, np.clip(width / 2 + .5 - np.hypot(gx - a[0] - t * d[0], gy - a[1] - t * d[1]), 0, 1))
    return img

def from_npm():
    if not os.path.isdir('raw/package'):
        os.makedirs('raw', exist_ok=True)
        subprocess.run('npm pack quickdraw.js@1.0.6', cwd='raw', shell=True, check=True)
        tarfile.open(glob.glob('raw/*.tgz')[0]).extractall('raw', filter='data')
    files = {key(os.path.basename(f)[:-10]): f for f in glob.glob('raw/package/src/drawings/*.gz')}
    def load(word):
        with gzip.open(files[key(word)], 'rt') as f:
            return [center(np.array(json.loads(line), 'f4').reshape(SIZE, SIZE)) for line in f]
    return load

def from_google(count):
    def load(word):
        name = urllib.parse.quote(word.replace('_', ' '))
        with urllib.request.urlopen(f'https://storage.googleapis.com/quickdraw_dataset/full/simplified/{name}.ndjson') as res:
            out = []
            for line in io.TextIOWrapper(res, 'utf-8'):
                d = json.loads(line)
                if d['recognized']:
                    out.append(raster(d['drawing']))
                if len(out) == count:
                    return out
        raise RuntimeError(f'{word}: yeterli çizim yok')
    return load

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--google', action='store_true')
    ap.add_argument('--count', type=int, default=2000)
    a = ap.parse_args()
    load, words = from_google(a.count) if a.google else from_npm(), json.load(open('words.json', encoding='utf-8'))
    data = []
    for n, (word, *_) in enumerate(words, 1):
        data.append(np.stack(load(word)).astype('f2'))
        print(f'{n}/{len(words)} {word}', flush=True)
    np.save('data.npy', np.stack(data))
