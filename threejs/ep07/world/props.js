// EP07 第 6 步：可复用的精细道具（纯代码）。每个函数返回 THREE.Group，原点在物体底面中心（除非注明），单位米，正面朝 +Z。
import * as THREE from 'three';
import { rbox, box, cyl, lathe, merge, at, mesh, raisedPanel, moulding, PROF, canvasTex, rand } from './lib.js';

const G = () => new THREE.Group();
const put = (g, geo, mat, x = 0, y = 0, z = 0, o = {}) => { const m = mesh(geo, mat, x, y, z, o); g.add(m); return m; };

// 文件柜：4 抽屉，钢板倒角，抽屉面板有凹边、拉手、标签框
export function filingCabinet(MAT, w = 0.46, h = 1.33, d = 0.62, drawers = 4) {
  const g = G(); put(g, rbox(w, h, d, 0.012, 2), MAT.steelPaint, 0, h / 2, 0);
  const dh = (h - 0.06) / drawers;
  for (let i = 0; i < drawers; i++) {
    const y = 0.04 + dh * (i + 0.5);
    put(g, rbox(w - 0.03, dh - 0.012, 0.018, 0.006, 2), MAT.steelPaint, 0, y, d / 2 + 0.006);
    put(g, rbox(0.14, 0.022, 0.03, 0.008, 2), MAT.chrome, 0, y + dh * 0.12, d / 2 + 0.03);       // 拉手
    put(g, rbox(0.08, 0.04, 0.006, 0.002), MAT.chrome, 0, y + dh * 0.3, d / 2 + 0.017);          // 标签框
    put(g, box(0.068, 0.03, 0.002), MAT.paper, 0, y + dh * 0.3, d / 2 + 0.02);
  }
  put(g, box(w - 0.02, 0.03, d - 0.02), MAT.darkMetal, 0, 0.015, 0);   // 底座
  return g;
}

// 书架 + 活页夹、纸盒
export function bookshelf(MAT, w = 1.0, h = 2.0, d = 0.34) {
  const g = G(); const t = 0.025;
  put(g, rbox(t, h, d, 0.004), MAT.walnut, -w / 2 + t / 2, h / 2, 0); put(g, rbox(t, h, d, 0.004), MAT.walnut, w / 2 - t / 2, h / 2, 0);
  put(g, rbox(w, t, d, 0.004), MAT.walnut, 0, h - t / 2, 0); put(g, box(w - 2 * t, h - 0.1, 0.01), MAT.walnut, 0, h / 2, -d / 2 + 0.005);
  put(g, rbox(w + 0.04, 0.05, d + 0.03, 0.01), MAT.walnut, 0, h + 0.02, 0.005);   // 顶檐
  put(g, box(w - 2 * t, 0.08, 0.02), MAT.walnut, 0, 0.04, d / 2 - 0.01);           // 踢脚
  const shelves = 5; const COL = [MAT.binderRed, MAT.binderBlue, MAT.binderGreen, MAT.binderBlack, MAT.binderTan];
  for (let s = 0; s < shelves; s++) {
    const y = 0.08 + s * (h - 0.12) / shelves; put(g, rbox(w - 2 * t, 0.022, d - 0.02, 0.003), MAT.walnut, 0, y, 0.005);
    if (s === shelves - 1) continue;
    let x = -w / 2 + t + 0.01; const lim = w / 2 - t - 0.04 - (s % 2 ? 0.25 : 0.05);
    while (x < lim) {
      const bw = 0.045 + rand() * 0.035, bh = 0.26 + rand() * 0.08, lean = rand() < 0.08 ? 0.18 : 0;
      const m = put(g, rbox(bw, bh, 0.26, 0.004, 2), COL[Math.floor(rand() * COL.length)], x + bw / 2, y + 0.011 + bh / 2, 0.01, { rz: lean });
      put(g, box(bw * 0.7, 0.05, 0.002), MAT.paper, x + bw / 2, y + 0.011 + bh * 0.72, 0.141, { rz: lean });   // 书脊标签
      x += bw + 0.002;
    }
    if (s % 2) { put(g, rbox(0.22, 0.12, 0.28, 0.006), MAT.cardboard, w / 2 - t - 0.13, y + 0.071, 0.0); put(g, rbox(0.22, 0.1, 0.28, 0.006), MAT.cardboard, w / 2 - t - 0.13, y + 0.19, 0.0, { ry: 0.08 }); }
  }
  return g;
}

// 挂钟（钟面画布、表框、指针）
export function wallClock(MAT, r = 0.17, hh = 10, mm = 8) {
  const g = G();
  const face = canvasTex(512, 512, (c, w) => { c.fillStyle = '#f4efe2'; c.fillRect(0, 0, w, w); c.translate(256, 256); c.fillStyle = '#222';
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(-2, -236, 4, i % 5 ? 12 : 30); c.restore(); }
    c.font = 'bold 54px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; c.fillText(String(i), Math.sin(a) * 176, -Math.cos(a) * 176); } });
  put(g, lathe([[0, -0.03], [r + 0.02, -0.03], [r + 0.025, 0.0], [r + 0.02, 0.025], [r, 0.03], [0, 0.03]], 48), MAT.walnut, 0, 0, 0, { rx: Math.PI / 2 });
  put(g, new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }), 0, 0, 0.031, { cast: false });
  put(g, new THREE.CircleGeometry(r, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.12, metalness: 0 }), 0, 0, 0.045, { cast: false });
  const hand = (len, wid, ang, z) => { const m = put(g, box(wid, len, 0.003), MAT.black, 0, 0, z); m.geometry.translate(0, len / 2 - 0.015, 0); m.rotation.z = -ang; };
  hand(r * 0.55, 0.012, (hh + mm / 60) * Math.PI / 6, 0.036); hand(r * 0.82, 0.008, mm * Math.PI / 30, 0.039);
  put(g, cyl(0.008, 0.008, 0.01, 12), MAT.brass, 0, 0, 0.041, { rx: Math.PI / 2 });
  return g;
}

// 挂衣架 + 大衣 + 礼帽
export function coatRack(MAT) {
  const g = G();
  put(g, lathe([[0, 0], [0.2, 0], [0.2, 0.02], [0.03, 0.05], [0.025, 1.7], [0.04, 1.74], [0.035, 1.78], [0, 1.8]], 24), MAT.walnut);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const hook = put(g, cyl(0.009, 0.009, 0.2, 8), MAT.brass, Math.cos(a) * 0.08, 1.66, Math.sin(a) * 0.08, { rz: Math.cos(a) * 0.9, rx: -Math.sin(a) * 0.9 }); }
  // 大衣：上窄下宽的布筒，略斜挂
  const coat = put(g, lathe([[0.0, 0], [0.19, 0.0], [0.2, 0.25], [0.17, 0.7], [0.12, 0.92], [0.05, 0.98], [0, 0.99]], 20), MAT.coatWool, 0.11, 0.62, 0.0, { rz: 0.06 });
  coat.scale.set(1, 1, 0.55);
  put(g, lathe([[0, 0], [0.16, 0], [0.16, 0.012], [0.1, 0.016], [0.095, 0.12], [0, 0.125]], 32), MAT.felt, -0.06, 1.74, 0.07, { rz: -0.25 });
  return g;
}

// 盆栽（橡皮树）：陶盆 + 土 + 弯曲茎 + 叶片
export function plant(MAT, h = 1.3) {
  const g = G();
  put(g, lathe([[0, 0], [0.15, 0], [0.19, 0.32], [0.205, 0.33], [0.205, 0.36], [0, 0.36]], 28), MAT.terracotta);
  put(g, cyl(0.185, 0.185, 0.01, 24), MAT.soil, 0, 0.345, 0);
  const leaf = new THREE.SphereGeometry(1, 10, 6); leaf.scale(0.05, 0.012, 0.11); leaf.translate(0, 0, 0.1);
  for (let s = 0; s < 3; s++) {
    const a0 = s * 2.1; const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(new THREE.Vector3(Math.cos(a0) * 0.06 * u * 3, 0.34 + u * (h - 0.34) * (0.8 + s * 0.1), Math.sin(a0) * 0.06 * u * 3)); }
    const curve = new THREE.CatmullRomCurve3(pts); put(g, new THREE.TubeGeometry(curve, 16, 0.012, 6), MAT.stem);
    for (let k = 3; k <= 16; k++) { const p = curve.getPoint(k / 16); const m = put(g, leaf, rand() < 0.15 ? MAT.leafDark : MAT.leaf, p.x, p.y, p.z, { ry: k * 2.4 + s, rx: -0.5 - rand() * 0.5 }); m.scale.setScalar(0.7 + k / 16 * 0.6); }
  }
  return g;
}

// 暖气片（窗下）
export function radiator(MAT, w = 1.4, h = 0.62) {
  const g = G(); const n = Math.floor(w / 0.06);
  for (let i = 0; i < n; i++) put(g, rbox(0.045, h, 0.09, 0.02, 3), MAT.radiator, -w / 2 + 0.03 + i * 0.06, h / 2 + 0.1, 0);
  put(g, cyl(0.018, 0.018, w, 12), MAT.radiator, 0, 0.16, 0, { rz: Math.PI / 2 }); put(g, cyl(0.018, 0.018, w, 12), MAT.radiator, 0, h + 0.04, 0, { rz: Math.PI / 2 });
  for (const s of [-1, 1]) put(g, cyl(0.012, 0.012, 0.12, 8), MAT.chrome, s * (w / 2 - 0.05), 0.05, 0);
  put(g, cyl(0.025, 0.025, 0.05, 12), MAT.brass, w / 2 + 0.03, 0.16, 0, { rz: Math.PI / 2 });
  return g;
}

// 带凸起面板的门扇（原点在铰链一侧底部，门往 +X 展开）
export function panelDoor(MAT, w = 0.9, h = 2.08, t = 0.045, glass = false) {
  const g = G(); const mat = MAT.doorWood;
  if (!glass) { put(g, raisedPanel(w * 0.5 - 0.06, h * 0.45, t * 0.5), mat, w * 0.27, h * 0.72, t * 0.2); put(g, raisedPanel(w * 0.5 - 0.06, h * 0.45, t * 0.5), mat, w * 0.73, h * 0.72, t * 0.2);
    put(g, raisedPanel(w * 0.5 - 0.06, h * 0.38, t * 0.5), mat, w * 0.27, h * 0.24, t * 0.2); put(g, raisedPanel(w * 0.5 - 0.06, h * 0.38, t * 0.5), mat, w * 0.73, h * 0.24, t * 0.2); }
  put(g, rbox(w, h, t * 0.6, 0.006), mat, w / 2, h / 2, 0);
  const rail = (x, y, ww, hh) => put(g, rbox(ww, hh, t, 0.006), mat, x, y, 0);
  rail(0.06, h / 2, 0.12, h); rail(w - 0.06, h / 2, 0.12, h); rail(w / 2, h - 0.07, w, 0.14); rail(w / 2, 0.11, w, 0.22); rail(w / 2, h * 0.47, w, 0.12);
  if (glass) { put(g, box(w - 0.24, h * 0.42, 0.008), MAT.glass, w / 2, h * 0.73, 0, { cast: false }); rail(w / 2, h * 0.73, 0.03, h * 0.42); }
  // 球形把手 + 锁盖
  for (const s of [1, -1]) { put(g, lathe([[0, 0], [0.028, 0], [0.028, 0.008], [0.01, 0.02], [0.01, 0.045], [0.03, 0.06], [0.026, 0.085], [0, 0.09]], 20), MAT.brass, w - 0.08, 1.0, s * t / 2, { rx: s * Math.PI / 2 }); }
  put(g, rbox(0.045, 0.12, 0.006, 0.003), MAT.brass, w - 0.08, 1.0, t / 2 + 0.003);
  for (const y of [0.25, h - 0.25]) put(g, cyl(0.009, 0.009, 0.1, 10), MAT.brass, 0.003, y, 0);   // 合页
  return g;
}

// 办公椅（木头 + 皮坐垫）
export function chair(MAT) {
  const g = G();
  put(g, rbox(0.46, 0.06, 0.44, 0.02, 3), MAT.leather, 0, 0.47, 0);
  put(g, rbox(0.44, 0.04, 0.42, 0.01), MAT.walnut, 0, 0.43, 0);
  for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) put(g, cyl(0.018, 0.014, 0.43, 10), MAT.walnut, x, 0.215, z);
  for (const x of [-0.19, 0.19]) put(g, cyl(0.016, 0.016, 0.5, 10), MAT.walnut, x, 0.72, -0.19);
  put(g, rbox(0.44, 0.18, 0.04, 0.015, 3), MAT.leather, 0, 0.86, -0.2, { rx: -0.1 });
  put(g, rbox(0.4, 0.03, 0.02, 0.008), MAT.walnut, 0, 0.6, -0.19);
  return g;
}

// 台灯（银行家灯：黄铜底座 + 绿玻璃罩），返回 {g, bulbPos}
export function bankersLamp(MAT) {
  const g = G();
  put(g, rbox(0.2, 0.025, 0.12, 0.01, 3), MAT.brass, 0, 0.0125, 0);
  put(g, cyl(0.008, 0.008, 0.3, 10), MAT.brass, -0.06, 0.16, 0);
  put(g, cyl(0.008, 0.008, 0.3, 10), MAT.brass, 0.06, 0.16, 0);
  const shade = new THREE.CylinderGeometry(0.02, 0.07, 0.34, 24, 1, true, 0, Math.PI); shade.rotateZ(Math.PI / 2); shade.rotateX(Math.PI);
  put(g, shade, MAT.greenGlass, 0, 0.32, 0.0, { cast: true });
  put(g, cyl(0.012, 0.012, 0.32, 12), MAT.bulbHot, 0, 0.31, 0.0, { rz: Math.PI / 2, cast: false });
  put(g, cyl(0.006, 0.006, 0.08, 8), MAT.brass, 0.05, 0.15, 0.03);
  return { g, bulb: new THREE.Vector3(0, 0.28, 0) };
}

// 吊灯：天花托 + 线 + 乳白玻璃罩 + 灯泡，原点在天花板，往下垂 drop
export function pendant(MAT, drop = 0.7, kind = 'dome') {
  const g = G();
  put(g, lathe([[0, 0], [0.07, 0], [0.065, -0.02], [0.02, -0.04], [0, -0.04]], 24), MAT.brass, 0, 0, 0);
  put(g, cyl(0.004, 0.004, drop, 6), MAT.black, 0, -drop / 2, 0, { cast: false });
  if (kind === 'dome') { put(g, lathe([[0.025, 0], [0.04, -0.02], [0.13, -0.11], [0.19, -0.2], [0.2, -0.21], [0.19, -0.205], [0.12, -0.12], [0.03, -0.03]], 32), MAT.enamel, 0, -drop, 0); }
  else { put(g, lathe([[0.02, 0], [0.05, -0.02], [0.1, -0.08], [0.13, -0.17], [0.12, -0.24], [0.09, -0.28], [0.04, -0.3], [0, -0.3]], 32), MAT.milkGlass, 0, -drop, 0, { cast: false }); }
  put(g, new THREE.SphereGeometry(0.035, 16, 10), MAT.bulbHot, 0, -drop - 0.12, 0, { cast: false });
  return { g, bulb: new THREE.Vector3(0, -drop - 0.14, 0) };
}

// 废纸篓（金属网）
export function wireBin(MAT) {
  const g = G(); const r = 0.15, h = 0.32;
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; put(g, cyl(0.002, 0.002, h, 4), MAT.darkMetal, Math.cos(a) * (r - 0.02), h / 2, Math.sin(a) * (r - 0.02), { rz: Math.cos(a) * 0.06, rx: -Math.sin(a) * 0.06, cast: false }); }
  for (const y of [0.005, 0.1, 0.2, h]) put(g, new THREE.TorusGeometry(r - 0.02 + y * 0.06, 0.004, 6, 32), MAT.darkMetal, 0, y, 0, { rx: Math.PI / 2 });
  put(g, cyl(r - 0.02, r - 0.02, 0.006, 24), MAT.darkMetal, 0, 0.003, 0);
  // 几团揉皱的纸
  for (let i = 0; i < 4; i++) { const s = new THREE.IcosahedronGeometry(0.04, 1); const p = s.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (0.8 + rand() * 0.4), p.getY(k) * (0.8 + rand() * 0.4), p.getZ(k) * (0.8 + rand() * 0.4)); s.computeVertexNormals();
    put(g, s, MAT.paper, (rand() - 0.5) * 0.12, 0.06 + i * 0.03, (rand() - 0.5) * 0.12); }
  return g;
}

// 旋转拨号电话
export function rotaryPhone(MAT) {
  const g = G();
  put(g, rbox(0.2, 0.08, 0.22, 0.03, 4), MAT.bakelite, 0, 0.04, 0);
  put(g, rbox(0.16, 0.05, 0.14, 0.02, 3), MAT.bakelite, 0, 0.1, -0.02, { rx: -0.25 });
  put(g, cyl(0.065, 0.065, 0.01, 32), MAT.chrome, 0, 0.087, 0.06, { rx: -0.35 });
  const hs = new THREE.CapsuleGeometry(0.025, 0.16, 6, 12); hs.rotateZ(Math.PI / 2); put(g, hs, MAT.bakelite, 0, 0.15, -0.03);
  for (const s of [-1, 1]) put(g, new THREE.SphereGeometry(0.035, 16, 10), MAT.bakelite, s * 0.1, 0.14, -0.03);
  return g;
}

// 一叠纸 / 文件夹
export function paperStack(MAT, n = 8, w = 0.22, d = 0.3) {
  const g = G(); for (let i = 0; i < n; i++) put(g, box(w, 0.004, d), i % 4 === 3 ? MAT.folder : MAT.paper, (rand() - 0.5) * 0.012, 0.002 + i * 0.0045, (rand() - 0.5) * 0.012, { ry: (rand() - 0.5) * 0.06 });
  return g;
}
// 马克杯
export function mug(MAT, mat) {
  const g = G(); put(g, lathe([[0, 0], [0.04, 0], [0.042, 0.005], [0.042, 0.095], [0.038, 0.095], [0.036, 0.01], [0, 0.01]], 24), mat);
  put(g, new THREE.TorusGeometry(0.025, 0.007, 8, 16, Math.PI), mat, 0.042, 0.05, 0, { rz: -Math.PI / 2 });
  put(g, cyl(0.036, 0.036, 0.002, 20), MAT.coffee, 0, 0.08, 0, { cast: false });
  return g;
}

// 面包：法棍、圆面包、吐司（顶部有割口），返回几何
export function breadGeo(kind = 'loaf') {
  if (kind === 'baguette') { const g = new THREE.CapsuleGeometry(0.035, 0.42, 8, 16); g.rotateZ(Math.PI / 2); g.scale(1, 0.8, 1); return g; }
  if (kind === 'round') { const g = new THREE.SphereGeometry(0.09, 24, 14); g.scale(1, 0.62, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.3); g.computeVertexNormals(); return g; }
  // loaf：拱形顶、方底，三道斜割口（顶点往下压）
  const g = new THREE.CapsuleGeometry(0.06, 0.12, 8, 16); g.rotateX(Math.PI / 2); g.scale(1, 0.75, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let y = p.getY(i); if (y < 0) y *= 0.35; const z = p.getZ(i), x = p.getX(i);
    if (y > 0.025) { const s = Math.abs(((z + x * 0.6) * 18) % 1 - 0.5); if (s < 0.08) y -= 0.008 * (1 - s / 0.08); }
    p.setY(i, y); }
  g.computeVertexNormals(); return g;
}

// 钞票的贴图（虚构的绿色纸币，不仿任何真钞）
export function billTex(label = '100') {
  return canvasTex(512, 220, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#c7d9b8'); gr.addColorStop(1, '#a9c39a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#3d6040'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); c.lineWidth = 2; c.strokeRect(18, 18, w - 36, h - 36);
    for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(60,96,64,${0.08 + (i % 3) * 0.03})`; c.beginPath(); c.ellipse(w / 2, h / 2, 60 + i * 4, 40 + i * 2, 0, 0, 7); c.stroke(); }
    c.fillStyle = '#e8eedd'; c.beginPath(); c.ellipse(w / 2, h / 2, 58, 72, 0, 0, 7); c.fill(); c.strokeStyle = '#3d6040'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#3d6040'; c.font = 'bold 54px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(label, 70, 60); c.fillText(label, w - 70, h - 50); c.font = 'bold 22px Georgia'; c.fillText('ONE HUNDRED', w / 2, h - 30);
    c.beginPath(); c.arc(w / 2, h / 2 - 8, 26, 0, 7); c.fill(); c.fillRect(w / 2 - 34, h / 2 + 14, 68, 26);
  });
}
