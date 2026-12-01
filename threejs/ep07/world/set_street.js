// 街道（南北向，x -3…3）+ 两边立面（国库在西、面包店在东）+ 街具。石块路、花岗岩路沿、人行道方砖。
import * as THREE from 'three';
import { rbox, box, cyl, lathe, merge, at, mesh, moulding, canvasTex, PROF, rand } from './lib.js';

// 一栋楼的立面（面朝 +X，原点在立面底部中线，z 方向宽 w，高 h）。openings：首层开口 [{z0,z1,y0,y1}]，这些位置不出墙。
function facade(MAT, o) {
  const g = new THREE.Group(); const { w, h, wall, trim } = o; const fl = o.floorH ?? 3.4, gH = o.groundH ?? 3.6;
  const add = (geo, mat, x, y, z, opt) => { const m = mesh(geo, mat, x, y, z, opt); g.add(m); return m; };
  const ops = (o.openings || []).slice().sort((a, b) => a.z0 - b.z0);
  // 首层：按开口切墙
  const pieces = []; let z = -w / 2;
  for (const op of ops) { if (op.z0 > z) pieces.push([z, op.z0, 0, gH]); if (op.y0 > 0) pieces.push([op.z0, op.z1, 0, op.y0]); if (op.y1 < gH) pieces.push([op.z0, op.z1, op.y1, gH]); z = op.z1; }
  if (z < w / 2) pieces.push([z, w / 2, 0, gH]);
  for (const [a, b, y0, y1] of pieces) add(box(0.3, y1 - y0, b - a, 0.8), o.groundMat ?? wall, 0.15, (y0 + y1) / 2, (a + b) / 2);
  // 首层石基座、首层檐
  { let z0 = -w / 2; for (const op of [...ops.filter(o => o.y0 <= 0.01), { z0: w / 2, z1: w / 2 }]) { if (op.z0 - z0 > 0.02) add(rbox(0.08, 0.5, op.z0 - z0, 0.01), MAT.granite, 0.32, 0.25, (z0 + op.z0) / 2); z0 = op.z1; } }   // 石基座在门洞处断开（Chris 11-29）
  for (const op of ops.filter(o => o.y0 <= 0.01)) add(rbox(0.34, 0.03, op.z1 - op.z0 + 0.1, 0.008), MAT.granite, 0.17, 0.015, (op.z0 + op.z1) / 2);   // 门槛石，和人行道、室内地面齐平
  add(moulding([[0, 0], [0.08, 0.04], [0.14, 0.1], [0.16, 0.18], [0.1, 0.22], [0.02, 0.24]], w), trim, 0.3, gH - 0.04, 0).rotation.y = Math.PI / 2;
  // 上层：整墙 + 窗（窗洞、窗套、窗台、深色玻璃、窗帘、偶尔阳台）
  const ups = Math.max(1, Math.floor((h - gH) / fl));
  add(box(0.3, h - gH, w, 0.6), wall, 0.15, gH + (h - gH) / 2, 0);
  const nWin = Math.max(1, Math.round(w / (o.winSpacing ?? 2.2)));
  for (let k = 0; k < ups; k++) for (let i = 0; i < nWin; i++) {
    const zc = -w / 2 + w * (i + 0.5) / nWin, y0 = gH + k * fl + 0.85, wh = 1.55, ww = 0.95;
    add(box(0.04, wh, ww), MAT.winDark, 0.31, y0 + wh / 2, zc, { cast: false });
    const cur = rand() < 0.6; if (cur) add(box(0.02, wh * 0.85, ww * 0.35), rand() < 0.5 ? MAT.curtainA : MAT.curtainB, 0.29, y0 + wh * 0.55, zc + (rand() < 0.5 ? -1 : 1) * ww * 0.3, { cast: false });
    for (const s of [-1, 1]) add(rbox(0.08, wh + 0.12, 0.09, 0.01), trim, 0.34, y0 + wh / 2, zc + s * (ww / 2 + 0.045));
    add(rbox(0.1, 0.12, ww + 0.3, 0.012), trim, 0.35, y0 + wh + 0.1, zc);                                    // 窗楣
    add(rbox(0.16, 0.06, ww + 0.2, 0.01), MAT.granite, 0.38, y0 - 0.03, zc);                                // 窗台
    add(rbox(0.05, wh, 0.03, 0.005), MAT.windowWood, 0.33, y0 + wh / 2, zc); add(rbox(0.05, 0.03, ww, 0.005), MAT.windowWood, 0.33, y0 + wh * 0.62, zc);
    if (o.balcony && k === 0 && i % 2 === 0) { add(rbox(0.6, 0.12, ww + 0.5, 0.02), MAT.granite, 0.6, y0 - 0.06, zc);
      for (let b = 0; b < 9; b++) add(cyl(0.008, 0.008, 0.85, 6), MAT.iron, 0.86, y0 + 0.42, zc - (ww + 0.4) / 2 + b * (ww + 0.4) / 8);
      add(rbox(0.04, 0.03, ww + 0.45, 0.008), MAT.iron, 0.86, y0 + 0.86, zc); for (let p = 0; p < 2; p++) add(cyl(0.12, 0.1, 0.22, 12), MAT.terracotta, 0.65, y0 + 0.11, zc + (p - 0.5) * 0.5); }
  }
  // 楼层腰线、顶檐（带齿饰）、女儿墙
  for (let k = 1; k < ups; k++) add(rbox(0.1, 0.12, w, 0.01), trim, 0.33, gH + k * fl, 0);
  add(moulding([[0, 0], [0.1, 0.06], [0.2, 0.14], [0.36, 0.22], [0.42, 0.32], [0.42, 0.4], [0.05, 0.42]], w), trim, 0.28, h - 0.42, 0).rotation.y = Math.PI / 2;
  for (let i = 0; i < Math.floor(w / 0.22); i++) add(box(0.08, 0.09, 0.1), trim, 0.38, h - 0.24, -w / 2 + 0.11 + i * 0.22);
  add(box(0.3, 0.6, w, 0.8), wall, 0.15, h + 0.3, 0); add(rbox(0.38, 0.06, w + 0.04, 0.01), MAT.granite, 0.15, h + 0.63, 0);
  // 立柱（两端）
  for (const s of [-1, 1]) add(rbox(0.12, h, 0.34, 0.012), trim, 0.33, h / 2, s * (w / 2 - 0.17));
  return g;
}

export function buildStreet(MAT, L, lights) {
  const g = new THREE.Group(); g.name = 'set_street';
  const add = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const addM = (geo, mat, x, y, z, o) => { const m = mesh(geo, mat, x, y, z, o); g.add(m); return m; };
  const ZN = -26, ZS = 26, len = ZS - ZN;
  // 地面：石块路（中间微拱）、路沿石、人行道方砖、排水沟
  addM(box(3.0, 0.06, len, 0.7), MAT.cobble, 0, -0.15, 0, { cast: false });   // 车行道比人行道低 12 cm
  for (const s of [-1, 1]) { addM(rbox(0.16, 0.16, len, 0.02), MAT.granite, s * 1.58, -0.08, 0); addM(box(0.25, 0.02, len, 1), MAT.gutter, s * 1.38, -0.115, 0, { cast: false });
    addM(box(1.12, 0.12, len, 0.9), MAT.sidewalk, s * 2.22, -0.06, 0, { cast: false }); }   // 人行道顶面 = 0，和室内地面、人物脚底一样高
  // 远处：路一直延伸到街尾楼
  addM(box(40, 0.05, 40, 0.2), MAT.cobble, 0, -0.2, 0, { cast: false });
  // ---- 西侧：国库那栋（z -3…3，石材立面，首层有临街窗）+ 南北邻楼
  const T = L.treasury;
  const tf = facade(MAT, { w: 6.6, h: 9.2, wall: MAT.stoneFacade, trim: MAT.stoneTrim, groundMat: MAT.stoneFacade, groundH: 3.8, openings: [{ z0: T.window.z0 - 0.0, z1: T.window.z1, y0: T.window.y0, y1: T.window.y1 }], balcony: false, winSpacing: 2.2 });
  add(tf, -2.78, 0, 0); tf.rotation.y = 0;
  // 国库门牌（临街窗旁）+ 窗外的铜质名牌
  const plq = canvasTex(512, 256, c => { c.fillStyle = '#b48a3c'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#5a3d10'; c.lineWidth = 10; c.strokeRect(14, 14, 484, 228); c.fillStyle = '#2a1c08'; c.font = 'bold 60px Georgia'; c.textAlign = 'center'; c.fillText('NATIONAL', 256, 110); c.fillText('TREASURY', 256, 190); });
  addM(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshPhysicalMaterial({ map: plq, metalness: 0.8, roughness: 0.3 }), -2.47, 2.0, 1.7, { ry: Math.PI / 2, cast: false });
  for (const [z0, z1] of [[-13, -3.3], [3.3, 13]]) { const fw = z1 - z0; add(facade(MAT, { w: fw, h: 10.5 + rand() * 3, wall: rand() < 0.5 ? MAT.plasterOchre : MAT.plasterRose, trim: MAT.trimCream, groundH: 3.6, balcony: true, openings: [{ z0: -fw / 2 + 1.2, z1: -fw / 2 + 3.4, y0: 0.4, y1: 2.6 }, { z0: fw / 2 - 3.0, z1: fw / 2 - 1.8, y0: 0, y1: 2.4 }] }), -2.78, 0, (z0 + z1) / 2);
    // 首层店铺：深色橱窗 + 门
    addM(box(0.05, 2.2, 2.2), MAT.winDark, -2.5, 1.5, (z0 + z1) / 2 - fw / 2 + 2.3, { cast: false }); addM(box(0.05, 2.4, 1.2), MAT.doorWood, -2.5, 1.2, (z0 + z1) / 2 + fw / 2 - 2.4); }
  // ---- 东侧：面包店那栋（暖奶油灰泥 + 条纹雨棚 + 招牌）+ 邻楼
  const B = L.bakery;
  add(facade(MAT, { w: 6.6, h: 10.2, wall: MAT.plasterCream, trim: MAT.trimCream, groundMat: MAT.plasterCream, groundH: 3.4, balcony: true, openings: [{ z0: B.door.z0, z1: B.door.z1, y0: 0, y1: 2.1 }, { z0: -B.window.z1, z1: -B.window.z0, y0: B.window.y0, y1: B.window.y1 }] }), 2.78, 0, 0, Math.PI);
  for (const [z0, z1] of [[-13, -3.3], [3.3, 13]]) { const fw = z1 - z0; add(facade(MAT, { w: fw, h: 11 + rand() * 3, wall: rand() < 0.5 ? MAT.plasterBlue : MAT.brickFacade, trim: MAT.trimCream, groundH: 3.6, balcony: true, openings: [{ z0: -fw / 2 + 1.5, z1: -fw / 2 + 3.7, y0: 0.4, y1: 2.6 }, { z0: fw / 2 - 3.0, z1: fw / 2 - 1.8, y0: 0, y1: 2.4 }] }), 2.78, 0, (z0 + z1) / 2, Math.PI);
    addM(box(0.05, 2.2, 2.2), MAT.winDark, 2.5, 1.5, (z0 + z1) / 2 + fw / 2 - 2.6, { cast: false }); addM(box(0.05, 2.4, 1.2), MAT.doorWood, 2.5, 1.2, (z0 + z1) / 2 - fw / 2 + 2.4); }
  // 面包店招牌（门窗上方，木框 + 金字）+ 条纹雨棚
  const sg = canvasTex(1024, 192, c => { c.fillStyle = '#2d4a3a'; c.fillRect(0, 0, 1024, 192); c.strokeStyle = '#d9b35c'; c.lineWidth = 8; c.strokeRect(14, 14, 996, 164); c.fillStyle = '#f0d58a'; c.font = 'bold 110px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BAKERY', 512, 100); });
  addM(rbox(0.08, 0.5, 3.6, 0.02), MAT.doorWood, 2.4, 3.12, 1.0); addM(new THREE.PlaneGeometry(3.4, 0.42), new THREE.MeshPhysicalMaterial({ map: sg, roughness: 0.4, clearcoat: 0.6 }), 2.355, 3.12, 1.0, { ry: -Math.PI / 2, cast: false });
  const aw = canvasTex(512, 256, c => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f1ece0' : '#2f6b4a'; c.fillRect(i * 32, 0, 32, 256); } });
  const awM = new THREE.MeshPhysicalMaterial({ map: aw, roughness: 0.8, sheen: 0.4, side: THREE.DoubleSide });
  const awn = mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.9, 32, 1, true, Math.PI, Math.PI / 2).rotateX(Math.PI / 2), awM, 2.5, 2.3, 1.0); awn.scale.set(1, 0.62, 1); g.add(awn);   // 条纹雨棚：从墙上往街边弯下来
  for (let i = 0; i < 20; i++) { const z = -0.92 + i * 0.2; const v = mesh(box(0.01, 0.14, 0.2), i % 2 ? MAT.awnWhite : MAT.awnGreen, 1.6, 2.24, z + 0.1, { cast: false }); g.add(v); }   // 垂边
  // ---- 街具：路灯（铸铁柱 + 灯笼）、长椅、垃圾桶、矮柱、树坑 + 树、下水道口、井盖、路牌
  const lamp = () => { const l = new THREE.Group(); l.add(mesh(lathe([[0, 0], [0.16, 0], [0.16, 0.08], [0.12, 0.14], [0.1, 0.5], [0.07, 0.6], [0.055, 0.62], [0.05, 3.6], [0.07, 3.65], [0.07, 3.72], [0, 3.74]], 20), MAT.iron));
    l.add(mesh(lathe([[0.04, 0], [0.16, 0.05], [0.2, 0.18], [0.18, 0.5], [0.1, 0.56], [0.03, 0.62], [0, 0.66]], 6), MAT.iron, 0, 3.74, 0));
    l.add(mesh(cyl(0.13, 0.15, 0.36, 6), MAT.lampGlass, 0, 3.98, 0, { cast: false })); return l; };
  for (const z of [-9, 5.5]) add(lamp(), -2.15, 0, z); for (const z of [-4.5, 9.5]) add(lamp(), 2.15, 0, z);
  const bench = () => { const b = new THREE.Group(); for (let i = 0; i < 4; i++) b.add(mesh(rbox(0.09, 0.03, 1.6, 0.01), MAT.oakTop, i * 0.1 - 0.15, 0.45, 0));
    for (let i = 0; i < 3; i++) b.add(mesh(rbox(0.03, 0.09, 1.6, 0.01), MAT.oakTop, -0.24, 0.6 + i * 0.11, 0, { rz: 0.15 }));
    for (const z of [-0.65, 0.65]) { b.add(mesh(rbox(0.5, 0.05, 0.05, 0.01), MAT.iron, 0, 0.42, z), mesh(rbox(0.05, 0.42, 0.05, 0.01), MAT.iron, -0.18, 0.21, z), mesh(rbox(0.05, 0.42, 0.05, 0.01), MAT.iron, 0.18, 0.21, z), mesh(rbox(0.05, 0.45, 0.05, 0.01), MAT.iron, -0.26, 0.65, z, { rz: 0.15 })); }
    return b; };
  add(bench(), -2.4, 0, -6.5, Math.PI); add(bench(), 2.45, 0, 6.5, 0);
  const bin = () => { const b = new THREE.Group(); b.add(mesh(lathe([[0, 0], [0.22, 0], [0.24, 0.1], [0.24, 0.8], [0.26, 0.82], [0.26, 0.86], [0, 0.86]], 24), MAT.binGreen)); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.add(mesh(box(0.02, 0.6, 0.03), MAT.binGreenDark, Math.cos(a) * 0.243, 0.45, Math.sin(a) * 0.243, { ry: -a })); } return b; };
  add(bin(), -2.3, 0, 4.2); add(bin(), 2.35, 0, -6.2);
  for (const z of [-3.6, 3.6, -11, 11]) for (const s of [-1, 1]) addM(lathe([[0, 0], [0.1, 0], [0.1, 0.7], [0.11, 0.72], [0.08, 0.8], [0, 0.82]], 16), MAT.iron, s * 1.78, 0, z);
  // 树坑 + 梧桐（弯曲树干、分叉、叶团）
  const tree = (h = 6) => { const t = new THREE.Group(); const trunk = new THREE.CatmullRomCurve3([[0, 0, 0], [0.05, 1.2, 0.02], [-0.04, 2.4, 0.05], [0.08, 3.4, -0.03]].map(p => new THREE.Vector3(...p)));
    t.add(mesh(new THREE.TubeGeometry(trunk, 16, 0.12, 10), MAT.bark));
    for (let i = 0; i < 4; i++) { const a = i * 1.7, br = new THREE.CatmullRomCurve3([[0.08, 3.2, -0.03], [Math.cos(a) * 0.6, 3.9, Math.sin(a) * 0.6], [Math.cos(a) * 1.1, 4.6, Math.sin(a) * 1.1]].map(p => new THREE.Vector3(...p))); t.add(mesh(new THREE.TubeGeometry(br, 8, 0.06, 6), MAT.bark)); }
    for (let i = 0; i < 26; i++) { const a = rand() * Math.PI * 2, r = 0.4 + rand() * 1.3, s = new THREE.IcosahedronGeometry(0.55 + rand() * 0.35, 1); const p = s.attributes.position; for (let k = 0; k < p.count; k++) { const f = 0.85 + rand() * 0.3; p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.85, p.getZ(k) * f); } s.computeVertexNormals();
      t.add(mesh(s, rand() < 0.3 ? MAT.foliageDark : rand() < 0.5 ? MAT.foliageLight : MAT.foliage, Math.cos(a) * r, 4.2 + rand() * 1.6, Math.sin(a) * r)); }
    return t; };
  for (const [x, z] of [[-2.3, -12], [2.3, -14], [-2.3, 12.5]]) { add(tree(), x, 0, z); addM(rbox(0.9, 0.02, 0.9, 0.005), MAT.iron, x, 0.01, z); }
  addM(cyl(0.32, 0.32, 0.03, 24), MAT.iron, 0.4, -0.12, -5, { cast: false });                                               // 井盖
  addM(rbox(0.6, 0.03, 0.4, 0.006), MAT.iron, L.treasury.drain[0], 0.005, L.treasury.drain[1]);                            // 钥匙掉进去的下水道口
  for (let i = 0; i < 9; i++) addM(box(0.025, 0.035, 0.34), MAT.darkMetal, L.treasury.drain[0] - 0.26 + i * 0.065, 0.01, L.treasury.drain[1]);
  // 街尾的楼（北、南）
  for (const zEnd of [ZN - 1, ZS + 1]) for (let i = 0; i < 4; i++) { const m = addM(box(6, 12 + i * 2, 3, 0.4), [MAT.plasterOchre, MAT.plasterRose, MAT.plasterBlue, MAT.brickFacade][i], -9 + i * 6, 6 + i, zEnd + Math.sign(zEnd) * 1.5, { cast: false }); }
  // 天空（渐变 + 积云，画出来的）
  const sky = canvasTex(2048, 1024, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5f88c6'); gr.addColorStop(0.45, '#9dbbe0'); gr.addColorStop(0.62, '#e8dcc8'); gr.addColorStop(1, '#c8b9a6'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = rand() * w, y = h * (0.18 + rand() * 0.32), r = 40 + rand() * 90; for (let k = 0; k < 7; k++) { const gg = c.createRadialGradient(x + k * r * 0.6, y - Math.sin(k) * r * 0.3, 0, x + k * r * 0.6, y - Math.sin(k) * r * 0.3, r); gg.addColorStop(0, 'rgba(255,252,246,0.85)'); gg.addColorStop(1, 'rgba(255,252,246,0)'); c.fillStyle = gg; c.fillRect(x + k * r * 0.6 - r, y - r * 2, r * 2, r * 3); } } });
  sky.wrapS = THREE.RepeatWrapping; sky.wrapT = THREE.ClampToEdgeWrapping;
  const skyM = new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false }); skyM.color.setScalar(1.35);
  const sd = mesh(new THREE.SphereGeometry(260, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), skyM, 0, -40, 0, { cast: false, recv: false }); sd.name = 'skyDome2'; g.add(sd);
  return { g };
}
