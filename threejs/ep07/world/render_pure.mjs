// EP07 纯代码渲染（WebGPU）（Edge + 显卡）。用法同 EP05：--shot S01 --out 目录 | --bench 5 | --frames a,b --out 目录 | --cam x,y,z,tx,ty,tz,fov
//   node render_threejs.mjs --shot S29 --out frames_S29            whole shot
//   node render_threejs.mjs --shot S29 --bench 5                    time 5 frames, write nothing
//   node render_threejs.mjs --shot S29 --frames 1590,1600 --out stills
import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import http from 'http'; import fs from 'fs'; import path from 'path';
// 根目录按脚本位置推（threejs\ep07\world\ 往上三层），本机文件夹改不改名都能跑（11-30：原来写死 C:\YoutubeNewscopia，文件夹还没改名时整个渲染跑不起来）
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const require = createRequire(path.join(ROOT, 'threejs', 'ep05pure') + path.sep); const { chromium } = require('playwright');

const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.wasm': 'application/wasm' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s);
}).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));

const br = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-webgpu', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
pg.on('pageerror', e => { console.log('PAGEERR', e.message, e.stack); process.exit(2); });
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text().slice(0, 2000)); });
const shot = A.shot || 'S01';
const qs = new URLSearchParams({ shot, ...(A.sub ? { sub: A.sub } : {}), ...(A.nogi ? { nogi: 1 } : {}), ...(A.nossr ? { nossr: 1 } : {}), ...(A.notraa ? { notraa: 1 } : {}), ...(A.exp ? { exp: A.exp } : {}), ...(A.cam ? { cam: A.cam } : {}), ...(A.raw ? { raw: 1 } : {}), ...(A.f ? { f: A.f } : {}),
  ...(A.look ? { look: A.look } : {}), ...Object.fromEntries(Object.keys(A).filter(k => /^(noL|win|con|vib|satm|piv)/.test(k)).map(k => [k, /^noL/.test(k) ? 1 : A[k]])) });   // 11-30：光影升级默认开；--look 1 回到 EP07 原样，--noL3 1 之类单项关掉
const t0 = Date.now();
await pg.goto(`http://127.0.0.1:${srv.address().port}/threejs/ep07/world/index.html?${qs}`);
await pg.waitForFunction(() => window.ready, null, { timeout: 600000 });
console.log(`loaded in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log('backend:', await pg.evaluate(() => window.backend));
const [f0, f1] = await pg.evaluate(id => window.shotRange(id), shot);
let frames = []; if (A.frames) frames = A.frames.split(',').map(Number); else for (let f = f0; f <= f1; f++) frames.push(f);
if (A.all) { const n = await pg.evaluate(() => window.shotList().slice(-1)[0][3] + 1); frames = []; for (let f = 0; f < n; f++) frames.push(f); }   // 整片一次渲完（只载入、编译一次）

if (A.cams) {   // 近景检查图：--cams 文件（[{name, f, cam:[x,y,z,tx,ty,tz,fov]}]）--out 目录
  const list = JSON.parse(fs.readFileSync(A.cams, 'utf8')), out = A.out || 'closeups'; fs.mkdirSync(out, { recursive: true });
  for (const c of list) { const d = await pg.evaluate(({ cam, f }) => { window.renderCam(cam, f); return document.getElementById('c').toDataURL('image/jpeg', 0.94); }, c);
    fs.writeFileSync(path.join(out, c.name + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); console.log('cam', c.name); }
} else if (A.bench) {
  const n = +A.bench, ts = [];
  for (let k = 0; k < n; k++) { const f = frames[Math.floor(k * frames.length / n)]; ts.push(await pg.evaluate(f => window.timeFrame(f), f)); }
  console.log('bench ms/frame (render only):', ts.map(v => v.toFixed(0)).join(' '));
  const t1 = Date.now(); const d = await pg.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.96)); console.log(`readback+encode ${(Date.now() - t1)} ms`);
} else {
  const out = A.out || `frames_${shot}`; fs.mkdirSync(out, { recursive: true });
  const ts = Date.now(); let n = 0; const per = globalThis.__per = [];
  for (const f of frames) { const tf = Date.now();
    const file = path.join(out, `f${String(f).padStart(5, '0')}.jpg`);
    const d = await pg.evaluate(f => { window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', 0.96); }, f);
    fs.writeFileSync(file, Buffer.from(d.split(',')[1], 'base64')); n++; per.push((Date.now() - tf) / 1000);
    if (n % 10 === 0 || n === frames.length) console.log(`${n}/${frames.length}  ${((Date.now() - ts) / n / 1000).toFixed(2)} s/frame`);
  }
}
{ const per = globalThis.__per || []; if (per.length > 1) { const q = per.slice(1).sort((x, y) => x - y); console.log(`per-frame after first: median ${q[q.length >> 1].toFixed(3)} s, max ${q[q.length - 1].toFixed(3)} s, first ${per[0].toFixed(2)} s`); } }
await br.close(); srv.close();
