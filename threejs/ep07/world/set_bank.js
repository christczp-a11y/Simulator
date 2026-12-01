// 央行大厅（x -8…8，z -44…-24，高 9）：冷白大理石 + 黄铜；三条天窗把暖阳打进来（光柱软边），环境偏蓝紫。
import * as THREE from 'three';
import { rbox, box, cyl, lathe, merge, at, mesh, moulding, raisedPanel, canvasTex, softShaftTex, PROF, rand } from './lib.js';
import { wallRun, placeWall } from './walls.js';
import * as P from './props.js';

export function buildBank(MAT, L, lights) {
  const K = L.bank, g = new THREE.Group(); g.name = 'set_bank'; const H = K.h;
  const add = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const addM = (geo, mat, x, y, z, o) => { const m = mesh(geo, mat, x, y, z, o); g.add(m); return m; };
  const cx = (K.x0 + K.x1) / 2, cz = (K.z0 + K.z1) / 2, W = K.x1 - K.x0, D = K.z1 - K.z0;
  // 地面：大理石拼花（白、灰、深绿边）
  const fl = canvasTex(2048, 2048, (c, w, h) => { const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? '#e9e5dc' : '#c9cbcc'; c.fillRect(i * s, j * s, s, s);
      c.fillStyle = (i + j) % 2 ? '#3f5a4f' : '#b8a37a'; c.save(); c.translate(i * s + s / 2, j * s + s / 2); c.rotate(Math.PI / 4); c.fillRect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24); c.restore(); }
    c.strokeStyle = 'rgba(80,80,80,0.5)'; c.lineWidth = 3; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); } });
  const flM = new THREE.MeshPhysicalMaterial({ map: fl, roughness: 0.16, clearcoat: 0.8, clearcoatRoughness: 0.08, normalMap: MAT.marble.normalMap, normalScale: new THREE.Vector2(0.15, 0.15) });
  fl.repeat.set(1, 1); const fg = new THREE.PlaneGeometry(W, D); fg.rotateX(-Math.PI / 2); const uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W / 6.4, uv.getY(i) * D / 6.4);
  addM(fg, flM, cx, 0, cz, { cast: false });
  // 墙：大理石墙裙 2.4 m + 浅灰泥，四面
  const wopt = { wainscot: 0, plaster: MAT.kWall, tileH: 2.4, tileMat: MAT.marbleWall, tileCap: MAT.brass, crownMat: MAT.kTrim, baseMat: MAT.marbleDark, crown: true };
  g.add(placeWall(wallRun(MAT, W, H, [], wopt), K.x0, K.z0, K.x1, K.z0)); g.add(placeWall(wallRun(MAT, W, H, [], wopt), K.x1, K.z1, K.x0, K.z1));
  g.add(placeWall(wallRun(MAT, D, H, [], wopt), K.x1, K.z0, K.x1, K.z1)); g.add(placeWall(wallRun(MAT, D, H, [], wopt), K.x0, K.z1, K.x0, K.z0));
  // 壁柱（每 4 m）+ 大檐口
  for (const z of [-42, -38, -34, -30, -26]) for (const s of [-1, 1]) { addM(rbox(0.5, H - 0.6, 0.18, 0.02), MAT.kTrim, s * (K.x1 - 0.09), (H - 0.6) / 2, z, { ry: Math.PI / 2 }); }
  for (const x of [-6, -2, 2, 6]) addM(rbox(0.5, H - 0.6, 0.18, 0.02), MAT.kTrim, x, (H - 0.6) / 2, K.z0 + 0.09);
  // 柱子：基座 + 带凹槽柱身 + 柱头
  const column = () => { const c = new THREE.Group(); const r = 0.38;
    c.add(mesh(rbox(1.0, 0.25, 1.0, 0.02), MAT.marbleDark, 0, 0.125, 0)); c.add(mesh(lathe([[0, 0], [0.48, 0], [0.48, 0.06], [0.44, 0.1], [0.46, 0.14], [0.42, 0.2], [r, 0.24], [0, 0.24]], 40), MAT.kCol, 0, 0.25, 0));
    c.add(mesh(cyl(r, r * 1.04, H - 1.4, 40), MAT.kCol, 0, 0.49 + (H - 1.4) / 2, 0));
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; c.add(mesh(cyl(0.022, 0.022, H - 1.6, 6), MAT.kColShade, Math.cos(a) * (r + 0.003), 0.59 + (H - 1.6) / 2, Math.sin(a) * (r + 0.003), { cast: false })); }
    c.add(mesh(lathe([[0, 0], [r, 0], [r + 0.04, 0.05], [r + 0.02, 0.1], [r + 0.12, 0.3], [r + 0.16, 0.42], [0, 0.42]], 40), MAT.kCol, 0, H - 0.91, 0));
    c.add(mesh(rbox(1.1, 0.16, 1.1, 0.02), MAT.kCol, 0, H - 0.41, 0)); return c; };
  for (const x of [-6, 6]) for (let i = 0; i < 4; i++) add(column(), x, 0, K.z0 + 3 + i * 5);
  // 天花：藻井格 + 三条天窗（发光的天空玻璃 + 铁格）
  const roofY = H; { const sky = [0, 1, 2].map(i => K.z0 + 5.4 + i * 6.7); let z = K.z0; for (const sz of sky) { const a = sz - 1.3; if (a > z) addM(box(W, 0.3, a - z, 0.4), MAT.kCeil, cx, roofY + 0.15, (z + a) / 2); z = sz + 1.3; } addM(box(W, 0.3, K.z1 - z, 0.4), MAT.kCeil, cx, roofY + 0.15, (z + K.z1) / 2);
    for (const sz of sky) for (const s of [-1, 1]) addM(box(0.6, 0.3, 2.6, 0.4), MAT.kCeil, s * (W / 2 - 0.3), roofY + 0.15, sz); }   // 屋顶在天窗处开洞，阳光真的照进来
  for (let i = 0; i < 3; i++) { const z = K.z0 + 5.4 + i * 6.7; addM(box(W - 1.2, 0.02, 2.6), MAT.skyGlass, cx, roofY + 0.32, z, { cast: false, recv: false }).castShadow = false;
    for (let k = 0; k < 15; k++) addM(box(0.05, 0.12, 2.6), MAT.iron, K.x0 + 0.6 + k * (W - 1.2) / 14, roofY - 0.08, z); addM(box(W - 1.2, 0.12, 0.05), MAT.iron, cx, roofY - 0.08, z); }
  for (let i = 0; i < 9; i++) addM(box(W, 0.4, 0.3, 0.4), MAT.kTrim, cx, roofY - 0.2, K.z0 + 1.2 + i * 2.35);   // 横梁
  // 软边光柱（每条天窗一束，沿太阳方向斜下来）
  const shaftT = softShaftTex(); const shM = new THREE.MeshBasicMaterial({ map: shaftT, color: new THREE.Color('#ffe8c4'), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 3; i++) { const z = K.z0 + 5.4 + i * 6.7; for (let k = 0; k < 4; k++) { const m = mesh(new THREE.PlaneGeometry(3.2, 10), shM, -5 + k * 3.4, H / 2 + 0.2, z + 1.2, { rx: -0.25, cast: false, recv: false }); m.rotation.y = 0.2; g.add(m); } }
  // 讲台 + 规章本（规章本本身是预演道具）：石座 + 斜面读书台
  const Bk = K.book; const ped = new THREE.Group();
  ped.add(mesh(rbox(1.0, 0.12, 0.8, 0.02), MAT.marbleDark, 0, 0.06, 0), mesh(rbox(0.7, 0.8, 0.5, 0.02), MAT.marble, 0, 0.52, 0), mesh(rbox(0.96, 0.08, 0.76, 0.02), MAT.marbleDark, 0, 0.96, 0));
  ped.add(mesh(moulding(PROF.crown, 0.72).rotateY(0), MAT.brass, 0, 0.86, 0.26));
  add(ped, Bk[0], 0, Bk[2]);
  // 黄铜隔离桩 + 红丝绒绳
  const posts = [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]].map(([x, z]) => [Bk[0] + x, Bk[2] + z]);
  for (const [x, z] of posts) { add(new THREE.Group().add(mesh(lathe([[0, 0], [0.17, 0], [0.17, 0.03], [0.04, 0.08], [0.025, 0.9], [0.04, 0.93], [0.045, 0.97], [0, 1.0]], 24), MAT.brass)), x, 0, z); }
  for (let i = 0; i < 4; i++) { if (i === 1) continue; const [x0, z0] = posts[i], [x1, z1] = posts[(i + 1) % 4]; const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 0.9, z0), new THREE.Vector3((x0 + x1) / 2, 0.62, (z0 + z1) / 2), new THREE.Vector3(x1, 0.9, z1));
    addM(new THREE.TubeGeometry(c, 24, 0.022, 8), MAT.velvet, 0, 0, 0); }
  // 展台射灯：天花板上一盏柔边射灯照规章本（展品打光）
  lights.spot('bookSpot', Bk[0] + 0.6, H - 0.3, Bk[2] + 0.8, Bk[0], 1.05, Bk[2], '#ffe6c0', 22, 0.22, 'bank');
  // 两侧柜台（黄铜栅栏），柱子后面
  for (const s of [-1, 1]) { const x = s * (K.x1 - 0.75);
    addM(rbox(0.9, 1.1, D - 4, 0.02), MAT.walnut, x, 0.55, cz); addM(rbox(1.0, 0.05, D - 3.9, 0.012), MAT.marble, x, 1.12, cz);
    for (let i = 0; i < Math.floor((D - 4) / 0.12); i++) addM(cyl(0.008, 0.008, 0.9, 6), MAT.brass, x - s * 0.35, 1.6, K.z0 + 2 + i * 0.12, { cast: false });
    addM(rbox(0.04, 0.04, D - 4, 0.008), MAT.brass, x - s * 0.35, 2.05, cz); addM(rbox(0.04, 0.04, D - 4, 0.008), MAT.brass, x - s * 0.35, 1.15, cz);
    for (let i = 0; i < 5; i++) { const z = K.z0 + 4 + i * 3.2; const t = canvasTex(256, 96, c => { c.fillStyle = '#1d2a33'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#e2c47a'; c.font = 'bold 40px Georgia'; c.textAlign = 'center'; c.fillText('TELLER ' + (i + 1 + (s > 0 ? 5 : 0)), 128, 60); });
      addM(new THREE.PlaneGeometry(0.6, 0.22), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.3 }), x - s * 0.38, 2.3, z, { ry: -s * Math.PI / 2, cast: false }); } }
  // 长椅
  const bench = () => { const b = new THREE.Group(); b.add(mesh(rbox(2.2, 0.08, 0.5, 0.02), MAT.walnut, 0, 0.46, 0), mesh(rbox(2.2, 0.5, 0.06, 0.02), MAT.walnut, 0, 0.78, -0.24));
    for (const x of [-1, 1]) b.add(mesh(rbox(0.08, 0.46, 0.46, 0.015), MAT.walnut, x, 0.23, 0)); return b; };
  add(bench(), -3.2, 0, -27.2, Math.PI); add(bench(), 3.2, 0, -27.2, Math.PI); add(bench(), -3.2, 0, -41.2); add(bench(), 3.2, 0, -41.2);
  // 北墙：大钟 + CENTRAL BANK 铜字
  add(P.wallClock(MAT, 0.7, 12, 0), 0, 6.3, K.z0 + 0.05);
  const nm = canvasTex(2048, 256, c => { c.clearRect(0, 0, 2048, 256); c.fillStyle = '#d8b765'; c.font = 'bold 170px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CENTRAL  BANK', 1024, 130); });
  addM(new THREE.PlaneGeometry(7, 0.88), new THREE.MeshPhysicalMaterial({ map: nm, transparent: true, metalness: 0.9, roughness: 0.3 }), 0, 4.6, K.z0 + 0.12, { cast: false });
  // 黄铜壁灯（柔光）
  for (const z of [-40, -32, -28]) for (const s of [-1, 1]) { const sc = new THREE.Group(); sc.add(mesh(rbox(0.12, 0.3, 0.06, 0.02), MAT.brass, 0, 0, 0), mesh(lathe([[0, 0], [0.12, 0.05], [0.15, 0.2], [0.13, 0.22], [0, 0.22]], 24), MAT.milkGlass, 0, 0.05, 0.16, { cast: false }));
    add(sc, s * (K.x1 - 0.05), 3.0, z, -s * Math.PI / 2); lights.point('kSconce' + z + s, s * (K.x1 - 0.3), 3.2, z, '#ffd8a8', 0.9, 5, 'bank'); }
  return { g };
}
