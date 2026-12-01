# 风格帧色彩测量（WORKFLOW 第 6 步色彩五条）：暗部 b*、暗部饱和度、中间调饱和度、亮度中值、<40 比例。用法：python labstat.py <目录或图片...>
import sys, glob, os, json
import numpy as np
from PIL import Image
def lab(rgb):
    a = rgb / 255.0; a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]); xyz = a @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
files = []
for p in sys.argv[1:]: files += sorted(glob.glob(os.path.join(p, '*.jpg'))) if os.path.isdir(p) else [p]
rows = []
for f in files:
    im = np.asarray(Image.open(f).convert('RGB').resize((270, 480))).astype(np.float32); L = lab(im).reshape(-1, 3); C = np.hypot(L[:, 1], L[:, 2]); Y = im.reshape(-1, 3) @ [0.299, 0.587, 0.114]
    sh = L[:, 0] < 35; mid = (L[:, 0] >= 35) & (L[:, 0] < 70)
    rows.append(dict(f=os.path.basename(f), shadow_b=round(float(L[sh, 2].mean()), 1) if sh.any() else None, shadow_C=round(float(C[sh].mean()), 1) if sh.any() else None,
                     mid_C=round(float(C[mid].mean()), 1) if mid.any() else None, luma_med=round(float(np.median(Y)), 0), dark40=round(float((Y < 40).mean() * 100), 1), shadow_pct=round(float(sh.mean() * 100), 1)))
for r in rows: print(r)
k = lambda key: [r[key] for r in rows if r[key] is not None]
print('MEAN', {key: round(float(np.mean(k(key))), 1) for key in ['shadow_b', 'shadow_C', 'mid_C', 'luma_med', 'dark40']})
