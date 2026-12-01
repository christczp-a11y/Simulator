// 调试：打开渲染页，执行一段表达式，打印结果。node dbg.mjs "<js 表达式>" [shot]
import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'); const require = createRequire(path.join(ROOT, 'threejs', 'ep05pure') + path.sep); const { chromium } = require('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const br = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-webgpu', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 540, height: 960 } });
pg.on('pageerror', e => { console.log('PAGEERR', e.message); process.exit(2); });
pg.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 600)); });
await pg.goto(`http://127.0.0.1:${srv.address().port}/threejs/ep07/world/index.html?w=540&h=960&sub=1${process.argv[3] ? "&" + process.argv[3] : ""}`);
await pg.waitForFunction(() => window.ready, null, { timeout: 600000 });
console.log('EVAL', JSON.stringify(await pg.evaluate(process.argv[2]), null, 0).slice(0, 6000));
await br.close(); srv.close();
