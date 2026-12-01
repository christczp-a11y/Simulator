"""EP07: Poly Haven CC0 扫描贴图（只要 1K JPG：颜色、法线、粗糙度；不要位移、不要 EXR）→ tex/<名字>/{diff,nor,rough}.jpg"""
import json, os, sys, urllib.request
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex'); UA = {'User-Agent': 'asset-fetch/1.0'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read()
for t in sys.argv[1].split(','):
    f = json.loads(get(f'https://api.polyhaven.com/files/{t}'))
    for m, key in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough')):
        p = os.path.join(OUT, t, key + '.jpg')
        if os.path.exists(p): continue
        os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(get(f[m]['1k']['jpg']['url']))
    print(t, sorted(os.listdir(os.path.join(OUT, t))), flush=True)
