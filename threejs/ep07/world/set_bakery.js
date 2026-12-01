// 面包店（x 3…9，z -3…3，高 3）：主色调暖奶油 + 深绿 + 木色；午后阳光从西边橱窗和门照进来。
// 黑白格子地砖（缎面，有倒影）、白色地铁砖墙裙、橡木柜台 + 玻璃展柜、靠墙面包架、收银机、后厨门帘（后面烤炉发暖光）。
import * as THREE from 'three';
import { rbox, box, cyl, lathe, merge, at, mesh, moulding, raisedPanel, canvasTex, PROF, rand } from './lib.js';
import { wallRun, placeWall, ceiling } from './walls.js';
import * as P from './props.js';

export function buildBakery(MAT, L, lights) {
  const B = L.bakery, g = new THREE.Group(); g.name = 'set_bakery'; const H = B.h;
  const add = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const addM = (geo, mat, x, y, z, o) => { const m = mesh(geo, mat, x, y, z, o); g.add(m); return m; };
  const wopt = { wainscot: 0, plaster: MAT.bWall, tileH: 1.2, tileMat: MAT.subway, tileCap: MAT.bTrim, crownMat: MAT.bTrim, baseMat: MAT.bTrimDark, casingMat: MAT.bTrimDark };
  // 地板
  addM(box(B.x1 - B.x0, 0.04, B.z1 - B.z0, 1), MAT.checker, (B.x0 + B.x1) / 2, -0.02, 0, { cast: false });
  // 墙
  const BD = B.door, BW = B.window, KD = { z0: 2.0, z1: 2.8 };
  g.add(placeWall(wallRun(MAT, 6, H, [], wopt), B.x0, B.z0, B.x1, B.z0));
  g.add(placeWall(wallRun(MAT, 6, H, [], wopt), B.x1, B.z1, B.x0, B.z1));
  g.add(placeWall(wallRun(MAT, 6, H, [{ a: KD.z0 - B.z0, b: KD.z1 - B.z0, y0: 0, y1: 2.1 }], wopt), B.x1, B.z0, B.x1, B.z1));
  g.add(placeWall(wallRun(MAT, 6, H, [{ a: B.z1 - BD.z1, b: B.z1 - BD.z0, y0: 0, y1: 2.1 }, { a: B.z1 - BW.z1, b: B.z1 - BW.z0, y0: BW.y0, y1: BW.y1 }], wopt), B.x0, B.z1, B.x0, B.z0));
  g.add(ceiling(MAT, B.x0, B.x1, B.z0, B.z1, H, { mat: MAT.bCeil, beams: 3, cross: 1, beamMat: MAT.oakBeam }));
  // 橱窗：深绿木框 + 竖梃 + 横梃 + 玻璃；窗台上一个三层蛋糕架摆面包
  const wz0 = BW.z0, wz1 = BW.z1, wy0 = BW.y0, wy1 = BW.y1, wx = B.x0 - 0.06;
  addM(rbox(0.1, 0.06, wz1 - wz0, 0.01), MAT.greenWood, wx, wy1 - 0.03, (wz0 + wz1) / 2); addM(rbox(0.1, 0.06, wz1 - wz0, 0.01), MAT.greenWood, wx, wy0 + 0.03, (wz0 + wz1) / 2);
  for (const z of [wz0 + 0.03, wz0 + (wz1 - wz0) / 3, wz0 + 2 * (wz1 - wz0) / 3, wz1 - 0.03]) addM(rbox(0.1, wy1 - wy0, 0.05, 0.008), MAT.greenWood, wx, (wy0 + wy1) / 2, z);
  addM(rbox(0.08, 0.04, wz1 - wz0, 0.008), MAT.greenWood, wx, wy0 + (wy1 - wy0) * 0.72, (wz0 + wz1) / 2);
  addM(box(0.006, wy1 - wy0 - 0.1, wz1 - wz0 - 0.08), MAT.glass, wx, (wy0 + wy1) / 2, (wz0 + wz1) / 2, { cast: false, name: 'shopGlass' });   // look.js 的橱窗反射按名字找它
  addM(rbox(0.32, 0.04, wz1 - wz0 + 0.1, 0.01), MAT.bTrim, B.x0 + 0.08, wy0 - 0.02, (wz0 + wz1) / 2);
  const tier = new THREE.Group(); for (const [y, r] of [[0, 0.28], [0.26, 0.2], [0.48, 0.13]]) { tier.add(mesh(cyl(r, r, 0.015, 32), MAT.chrome, 0, y + 0.1, 0)); for (let i = 0; i < Math.round(r * 22); i++) { const a = i / Math.round(r * 22) * Math.PI * 2; tier.add(mesh(P.breadGeo('round'), MAT.crust, Math.cos(a) * r * 0.6, y + 0.13, Math.sin(a) * r * 0.6)); } }
  tier.add(mesh(cyl(0.012, 0.012, 0.6, 10), MAT.chrome, 0, 0.32, 0)); add(tier, B.x0 + 0.3, wy0, 1.3);
  for (let i = 0; i < 5; i++) addM(P.breadGeo('baguette'), MAT.crustDark, B.x0 + 0.28, wy0 + 0.04 + (i % 2) * 0.06, 2.3 + (i - 2) * 0.08, { ry: Math.PI / 2 + (i - 2) * 0.05 });
  // 门：玻璃门挂在预演的 b_doorPivot 上（往外开）
  const door = P.panelDoor({ ...MAT, doorWood: MAT.greenWood }, BD.z1 - BD.z0, 2.08, 0.045, true); door.rotation.y = -Math.PI / 2;
  // ---- 柜台：x 5.7…6.3，z -1.8…1.8；客人那面（-x）是玻璃展柜，里面两层面包；面包师那面是抽屉和搁板
  const Kc = B.counter, kx = Kc.x, kd = Kc.d, kh = Kc.h, kz0 = Kc.z0, kz1 = Kc.z1, kl = kz1 - kz0;
  addM(rbox(kd + 0.1, 0.045, kl + 0.08, 0.012), MAT.marble, kx, kh - 0.0225, 0);                             // 大理石台面（顶 0.95）
  addM(rbox(kd - 0.04, 0.3, kl, 0.01), MAT.oakDark, kx, 0.15, 0);                                            // 踢脚 + 底座
  addM(rbox(kd - 0.1, kh - 0.35, kl - 0.04, 0.01), MAT.oakDark, kx + 0.04, 0.3 + (kh - 0.35) / 2, 0);          // 柜体
  const fx = kx - kd / 2;                                                                                    // 客人那面
  addM(box(0.006, kh - 0.42, kl - 0.06), MAT.glass, fx - 0.005, 0.35 + (kh - 0.42) / 2, 0, { cast: false });   // 展柜玻璃
  for (const z of [kz0 + 0.02, 0, kz1 - 0.02]) addM(rbox(0.04, kh - 0.4, 0.04, 0.008), MAT.brass, fx, 0.35 + (kh - 0.4) / 2, z);
  addM(rbox(0.04, 0.03, kl, 0.008), MAT.brass, fx, 0.335, 0); addM(rbox(0.04, 0.03, kl, 0.008), MAT.brass, fx, kh - 0.07, 0);
  addM(box(0.36, 0.012, kl - 0.06), MAT.chrome, fx + 0.2, 0.6, 0);                                            // 展柜里的搁板
  addM(box(0.02, 0.006, kl - 0.08), MAT.ledStrip, fx + 0.04, kh - 0.09, 0, { cast: false });                  // 展柜灯条
  for (let i = 0; i < 12; i++) { const z = kz0 + 0.2 + i * 0.28; addM(P.breadGeo(i % 3 === 0 ? 'round' : 'loaf'), i % 2 ? MAT.crust : MAT.crustDark, fx + 0.18, 0.39, z, { ry: (rand() - 0.5) * 0.3 });
    if (i % 2 === 0) addM(P.breadGeo('baguette'), MAT.crust, fx + 0.2, 0.65, z + 0.1, { ry: 0.2 }); }
  for (let i = 0; i < 3; i++) addM(raisedPanel(0.28, (kl - 0.1) / 3, 0.02, 0.04).rotateY(-Math.PI / 2), MAT.oakDark, fx + 0.01, 0.17, kz0 + 0.05 + (i + 0.5) * (kl - 0.1) / 3);   // 踢脚面板
  const bx = kx + kd / 2;                                                                                    // 面包师那面：抽屉 + 敞开搁板
  for (let i = 0; i < 4; i++) { const z = kz0 + 0.45 + i * 0.9; addM(raisedPanel(0.8, 0.18, 0.018, 0.03).rotateY(Math.PI / 2), MAT.oakDark, bx, kh - 0.16, z); addM(rbox(0.03, 0.018, 0.12, 0.006), MAT.brass, bx + 0.025, kh - 0.13, z); }
  addM(box(0.5, 0.015, kl - 0.1), MAT.oakDark, kx + 0.04, 0.5, 0);
  for (let i = 0; i < 5; i++) addM(rbox(0.3, 0.2, 0.3, 0.01), MAT.paperBag, bx - 0.2, 0.61, kz0 + 0.4 + i * 0.7);   // 纸袋
  // 收银机（复古黄铜，键盘、显示窗、抽屉），在柜台北端
  const reg = new THREE.Group(); reg.add(mesh(rbox(0.36, 0.12, 0.42, 0.02), MAT.brass, 0, 0.06, 0)); reg.add(mesh(rbox(0.34, 0.18, 0.22, 0.03, 3), MAT.brass, 0, 0.2, 0.06, { rx: -0.35 }));
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) reg.add(mesh(cyl(0.013, 0.013, 0.02, 12), MAT.keyCap, -0.13 + c * 0.052, 0.2 + r * 0.03 - 0.02, -0.02 + r * 0.04, { rx: -0.35 }));
  reg.add(mesh(rbox(0.3, 0.1, 0.08, 0.02), MAT.brass, 0, 0.36, 0.14)); const rt = canvasTex(256, 64, c => { c.fillStyle = '#efe6cf'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#1b1b1b'; c.font = 'bold 44px Georgia'; c.textAlign = 'center'; c.fillText('$ 2.00', 128, 46); });
  reg.add(mesh(new THREE.PlaneGeometry(0.2, 0.05), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.4 }), 0, 0.37, 0.181, { ry: Math.PI, cast: false }));
  reg.add(mesh(cyl(0.02, 0.02, 0.1, 12), MAT.brass, 0.21, 0.15, 0.05, { rz: Math.PI / 2 }), mesh(new THREE.SphereGeometry(0.03, 12, 8), MAT.chrome, 0.27, 0.15, 0.05));
  add(reg, kx + 0.02, kh, kz0 + 0.3, Math.PI / 2);
  // 台秤
  const sc = new THREE.Group(); sc.add(mesh(rbox(0.22, 0.08, 0.26, 0.02), MAT.enamelCream, 0, 0.04, 0), mesh(lathe([[0, 0], [0.13, 0], [0.14, 0.02], [0.13, 0.03], [0, 0.03]], 32), MAT.chrome, 0, 0.09, 0));
  sc.add(mesh(cyl(0.09, 0.09, 0.03, 32), MAT.enamelCream, 0, 0.16, -0.12, { rx: Math.PI / 2 })); add(sc, kx + 0.1, kh, kz1 - 0.15, Math.PI / 2);
  // ---- 东墙：价目黑板木框 + 粉笔槽；面包架（南北两侧）；挂钟；后厨门帘
  const Bb = B.board;
  addM(rbox(0.05, Bb.h + 0.12, 0.06, 0.012), MAT.oakDark, Bb.x - 0.07, Bb.y, Bb.z - Bb.w / 2 - 0.03); addM(rbox(0.05, Bb.h + 0.12, 0.06, 0.012), MAT.oakDark, Bb.x - 0.07, Bb.y, Bb.z + Bb.w / 2 + 0.03);
  addM(rbox(0.05, 0.06, Bb.w + 0.12, 0.012), MAT.oakDark, Bb.x - 0.07, Bb.y + Bb.h / 2 + 0.03, Bb.z); addM(rbox(0.12, 0.05, Bb.w + 0.12, 0.012), MAT.oakDark, Bb.x - 0.1, Bb.y - Bb.h / 2 - 0.03, Bb.z);
  for (let i = 0; i < 3; i++) addM(cyl(0.006, 0.006, 0.06, 8), MAT.chalk, Bb.x - 0.13, Bb.y - Bb.h / 2 - 0.0, Bb.z - 0.3 + i * 0.12, { rx: Math.PI / 2, ry: i * 0.3 });
  const shelfUnit = (w, h, n) => { const s = new THREE.Group(); const d = 0.38;
    for (const zz of [-w / 2, w / 2]) s.add(mesh(rbox(d, h, 0.03, 0.006), MAT.oakDark, 0, h / 2, zz));
    for (let k = 0; k < n; k++) { const y = 0.25 + k * (h - 0.3) / (n - 1); s.add(mesh(rbox(d, 0.025, w, 0.005), MAT.oakDark, 0, y, 0));
      if (k < n - 1) { const m = Math.max(1, Math.floor(w / 0.32)); for (let i = 0; i < m; i++) { const z = -w / 2 + (i + 0.5) * w / m;
        s.add(mesh(lathe([[0, 0], [0.12, 0], [0.13, 0.08], [0.135, 0.09], [0, 0.09]], 14), MAT.wicker, 0, y + 0.0125, z));
        for (let b = 0; b < 3; b++) s.add(mesh(P.breadGeo(k % 2 ? 'round' : 'loaf'), b % 2 ? MAT.crust : MAT.crustDark, (b - 1) * 0.05, y + 0.07 + (b % 2) * 0.03, z + (b - 1) * 0.02, { ry: rand() * 2 })); } } }
    s.add(mesh(rbox(d + 0.04, 0.05, w + 0.04, 0.008), MAT.oakDark, 0, h + 0.025, 0)); return s; };
  add(shelfUnit(0.7, 2.25, 5), B.x1 - 0.2, 0, -2.6);
  add(shelfUnit(0.38, 2.0, 4), B.x1 - 0.2, 0, 1.79);   // 离黑板远一点：面包师写字的右手不碰架子
  add(P.wallClock(MAT, 0.15, 3, 40), B.x1 - 0.03, 2.55, Bb.z, -Math.PI / 2);
  // 后厨门帘（竖条布）+ 后厨：砖墙、烤炉口发暖光、面粉袋
  for (let i = 0; i < 8; i++) addM(box(0.01, 1.95, 0.095), i % 2 ? MAT.curtainCream : MAT.curtainGreen, B.x1 - 0.03, 1.12, KD.z0 + 0.05 + i * 0.1, { cast: false });
  addM(cyl(0.01, 0.01, 0.9, 8), MAT.brass, B.x1 - 0.03, 2.1, (KD.z0 + KD.z1) / 2, { rx: Math.PI / 2 });
  addM(box(3, 0.04, 2, 1), MAT.checker, B.x1 + 1.5, -0.02, 2.4, { cast: false }); addM(box(0.2, H, 2.2, 0.8), MAT.brickInt, B.x1 + 2.6, H / 2, 2.4);
  addM(box(3, 0.1, 2.2, 1), MAT.bCeil, B.x1 + 1.5, H, 2.4); addM(box(2.75, H, 0.2, 0.8), MAT.brickInt, B.x1 + 1.625, H / 2, 3.5); addM(box(2.75, H, 0.2, 0.8), MAT.brickInt, B.x1 + 1.625, H / 2, 1.3);   // 后厨砖墙从东墙外侧开始（原来端面和店里墙面共面在闪）
  const oven = new THREE.Group(); oven.add(mesh(rbox(0.6, 1.6, 1.4, 0.04), MAT.brickInt, 0, 0.8, 0)); oven.add(mesh(new THREE.CircleGeometry(0.28, 32, 0, Math.PI), MAT.ovenGlow, -0.301, 0.75, 0, { ry: -Math.PI / 2, cast: false }));
  oven.add(mesh(box(0.02, 0.06, 0.6), MAT.iron, -0.31, 0.74, 0)); add(oven, B.x1 + 2.15, 0, 2.4);
  lights.point('ovenGlow', B.x1 + 1.6, 0.8, 2.4, '#ff9a4a', 1.2, 4, 'bakery');
  for (let i = 0; i < 3; i++) { const sack = new THREE.SphereGeometry(0.22, 16, 12); sack.scale(1, 1.4, 0.8); addM(sack, MAT.burlap, B.x1 + 0.7 + i * 0.4, 0.3, 3.1 - 0.15, { ry: i }); }
  // ---- 北墙：电视（壁挂支架 + 窄边框）；罐子搁板
  const Tv = B.tv;
  addM(rbox(Tv.w + 0.04, Tv.h + 0.04, 0.045, 0.008), MAT.black, Tv.x, Tv.y, Tv.z + 0.05); addM(rbox(0.2, 0.2, 0.06, 0.01), MAT.darkMetal, Tv.x, Tv.y, Tv.z + 0.02);
  const jars = new THREE.Group(); jars.add(mesh(rbox(1.6, 0.03, 0.25, 0.006), MAT.oakDark, 0, 0, 0)); for (const x of [-0.7, 0.7]) jars.add(mesh(rbox(0.03, 0.15, 0.2, 0.006), MAT.iron, x, -0.08, -0.02));
  for (let i = 0; i < 9; i++) { const h = 0.16 + (i % 3) * 0.05; jars.add(mesh(lathe([[0, 0], [0.06, 0], [0.065, 0.01], [0.065, h], [0.045, h + 0.02], [0.045, h + 0.04], [0, h + 0.04]], 20), MAT.jarGlass, -0.7 + i * 0.175, 0.015, 0, { cast: false }));
    jars.add(mesh(cyl(0.058, 0.058, h * 0.7, 16), [MAT.jam, MAT.sugar, MAT.crustDark][i % 3], -0.7 + i * 0.175, 0.015 + h * 0.36, 0, { cast: false })); jars.add(mesh(cyl(0.05, 0.05, 0.03, 16), MAT.brass, -0.7 + i * 0.175, 0.03 + h + 0.03, 0)); }
  add(jars, 7.5, 1.65, B.z0 + 0.14);
  // 北墙电视下：咖啡台（橡木柜 + 大理石面 + 黄铜咖啡机、杯子），电视左边一张老海报，右边手写菜单
  const side = new THREE.Group(); side.add(mesh(rbox(1.5, 0.88, 0.5, 0.01), MAT.oakDark, 0, 0.44, 0), mesh(rbox(1.56, 0.04, 0.56, 0.01), MAT.marble, 0, 0.9, 0));
  for (let i = 0; i < 3; i++) side.add(mesh(raisedPanel(0.46, 0.7, 0.018, 0.04), MAT.oakDark, -0.5 + i * 0.5, 0.44, 0.255), mesh(rbox(0.02, 0.1, 0.03, 0.006), MAT.brass, -0.5 + i * 0.5 + 0.18, 0.55, 0.28));
  const cm = new THREE.Group(); cm.add(mesh(rbox(0.5, 0.42, 0.42, 0.04, 3), MAT.chrome, 0, 0.21, 0), mesh(rbox(0.46, 0.05, 0.38, 0.02), MAT.brass, 0, 0.44, 0), mesh(lathe([[0, 0], [0.05, 0], [0.05, 0.18], [0.06, 0.2], [0, 0.22]], 20), MAT.brass, 0.12, 0.46, 0));
  for (const x of [-0.1, 0.1]) cm.add(mesh(cyl(0.025, 0.03, 0.08, 16), MAT.black, x, 0.15, 0.24), mesh(rbox(0.03, 0.12, 0.03, 0.01), MAT.black, x, 0.2, 0.3, { rx: 0.3 }));
  side.add(cm); cm.position.set(-0.2, 0.92, 0); for (let i = 0; i < 4; i++) { const m = P.mug(MAT, MAT.mugWhite); m.position.set(0.35 + (i % 2) * 0.1, 0.92 + Math.floor(i / 2) * 0.1, (i % 2) * 0.08 - 0.05); side.add(m); }
  add(side, 4.6, 0, B.z0 + 0.36);
  const poster = canvasTex(384, 512, (c, w, h) => { c.fillStyle = '#e9dcb8'; c.fillRect(0, 0, w, h); c.fillStyle = '#b5402e'; c.fillRect(0, 0, w, 120); c.fillStyle = '#f4ead0'; c.font = 'bold 64px Georgia'; c.textAlign = 'center'; c.fillText('FRESH', w / 2, 82);
    c.fillStyle = '#7a4a22'; c.beginPath(); c.ellipse(w / 2, 300, 130, 70, 0, 0, 7); c.fill(); c.fillStyle = '#c98a45'; c.beginPath(); c.ellipse(w / 2, 290, 120, 58, 0, 0, 7); c.fill(); c.fillStyle = '#2f4a3a'; c.font = 'bold 40px Georgia'; c.fillText('EVERY MORNING', w / 2, 440); });
  const pf = new THREE.Group(); pf.add(mesh(rbox(0.5, 0.66, 0.03, 0.006), MAT.oakDark, 0, 0, 0), mesh(new THREE.PlaneGeometry(0.44, 0.6), new THREE.MeshStandardMaterial({ map: poster, roughness: 0.7 }), 0, 0, 0.017, { cast: false })); add(pf, 3.75, 1.75, B.z0 + 0.03);
  const menu = canvasTex(384, 512, (c, w, h) => { c.fillStyle = '#1f2e28'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe6d0'; c.font = 'bold 44px "Comic Sans MS", Arial'; c.textAlign = 'center'; c.fillText('COFFEE', w / 2, 70); c.font = '30px "Comic Sans MS", Arial'; c.textAlign = 'left';
    ['ESPRESSO', 'CORTADO', 'CAFE CON LECHE', 'TEA'].forEach((t, i) => c.fillText(t, 30, 150 + i * 70)); c.fillStyle = '#e3c06a'; c.textAlign = 'right'; ['$', '$', '$', '$'].forEach((t, i) => c.fillText(t, w - 30, 150 + i * 70)); });
  const mf = new THREE.Group(); mf.add(mesh(rbox(0.5, 0.66, 0.03, 0.006), MAT.oakDark, 0, 0, 0), mesh(new THREE.PlaneGeometry(0.44, 0.6), new THREE.MeshStandardMaterial({ map: menu, roughness: 0.9 }), 0, 0, 0.017, { cast: false })); add(mf, 6.15, 1.95, B.z0 + 0.03);
  // 窗边小桌 + 两把椅子（西北角）
  const tb = new THREE.Group(); tb.add(mesh(cyl(0.32, 0.32, 0.03, 32), MAT.marble, 0, 0.74, 0), mesh(lathe([[0, 0], [0.22, 0], [0.2, 0.03], [0.03, 0.06], [0.025, 0.72], [0, 0.73]], 20), MAT.iron));
  add(tb, 3.5, 0, -1.75); add(P.chair({ ...MAT, leather: MAT.greenWood, walnut: MAT.iron }), 3.5, 0, -1.08, Math.PI);
  add(P.mug(MAT, MAT.mugWhite), 3.55, 0.755, -1.7);
  // 南墙：老照片 + 挂衣钩 + 面粉袋（低）
  const photo = (w, h, seed) => { const t = canvasTex(256, Math.round(256 * h / w), (c, W, Hh) => { c.fillStyle = '#d9cdb2'; c.fillRect(0, 0, W, Hh); const gr = c.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#a89a80'); gr.addColorStop(1, '#5e5444'); c.fillStyle = gr; c.fillRect(14, 14, W - 28, Hh - 28);
      c.fillStyle = '#3d362a'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(40 + i * 50 + seed * 7, Hh * 0.5, 16, 0, 7); c.fill(); c.fillRect(26 + i * 50 + seed * 7, Hh * 0.5 + 14, 28, 60); } });
    const f = new THREE.Group(); f.add(mesh(rbox(w + 0.06, h + 0.06, 0.025, 0.006), MAT.black, 0, 0, 0), mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0, 0.014, { cast: false })); return f; };
  add(photo(0.35, 0.26, 1), 4.6, 1.75, B.z1 - 0.02, Math.PI); add(photo(0.26, 0.34, 2), 5.2, 1.85, B.z1 - 0.02, Math.PI); add(photo(0.4, 0.28, 3), 7.4, 1.8, B.z1 - 0.02, Math.PI);
  for (let i = 0; i < 2; i++) { const sack = new THREE.SphereGeometry(0.22, 16, 12); sack.scale(1, 1.3, 0.75); addM(sack, MAT.burlap, 8.45 + i * 0.05, 0.28 + i * 0.4, 2.65, { ry: i * 0.7 }); }
  // ---- 灯：两盏搪瓷吊灯 + 黑板射灯（暖、柔）
  for (const z of [-1.2, 1.2]) { const p = P.pendant({ ...MAT, enamel: MAT.enamelGreen }, 0.5, 'dome'); add(p.g, 5.2, H, z); lights.point('bLamp' + z, 5.2, H - 0.68, z, '#ffd39a', 1.6, 6, 'bakery'); }
  const spot = new THREE.Group(); spot.add(mesh(cyl(0.05, 0.07, 0.16, 20), MAT.black, 0, 0, 0, { rz: 0.9 }), mesh(cyl(0.01, 0.01, 0.3, 8), MAT.black, 0.08, 0.12, 0)); add(spot, Bb.x - 0.45, 2.75, Bb.z);
  lights.point('boardSpot', Bb.x - 0.5, 2.6, Bb.z, '#fff0d6', 0.8, 3, 'bakery');
  return { g, door };
}
