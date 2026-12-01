// 国库后屋（x -11…-3，z -3…3，高 3.2）+ 金库（x -10…-5，z -7…-3）。主色调：冷青蓝墙 + 胡桃木护墙板 + 黄铜点缀；早上的暖阳从东窗斜进来。
import * as THREE from 'three';
import { rbox, box, cyl, lathe, merge, at, mesh, moulding, raisedPanel, canvasTex, PROF, rand } from './lib.js';
import { wallRun, placeWall, ceiling } from './walls.js';
import * as P from './props.js';

export function buildTreasury(MAT, L, lights) {
  const T = L.treasury, g = new THREE.Group(); g.name = 'set_treasury';
  const add = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const addM = (geo, mat, x, y, z, o) => { const m = mesh(geo, mat, x, y, z, o); g.add(m); return m; };
  const H = T.h, wainH = 1.05;
  const wopt = { wainscot: wainH, plaster: MAT.tWall, crownMat: MAT.trimLight, panelW: 0.62 };
  // ---- 地板：人字拼橡木，缎面清漆（有柔和倒影）
  addM(box(T.x1 - T.x0, 0.04, T.z1 - T.z0, 1.2), MAT.parquet, (T.x0 + T.x1) / 2, -0.02, 0, { cast: false });
  // ---- 四面墙（开口：南墙金库门、北墙央行窗口、东墙临街窗、西墙后门）
  const V = T.vault, Wn = T.window, BW = T.bankWin, BD = T.backDoor;
  g.add(placeWall(wallRun(MAT, 8, H, [{ a: V.x - V.r - T.x0 - 0.15, b: V.x + V.r - T.x0 + 0.15, y0: 0, y1: 2.55, noCasing: true }], wopt), T.x0, T.z0, T.x1, T.z0));
  g.add(placeWall(wallRun(MAT, 8, H, [{ a: T.x1 - (BW.x + 0.48), b: T.x1 - (BW.x - 0.48), y0: BW.y - 0.32, y1: BW.y + 0.33 }], wopt), T.x1, T.z1, T.x0, T.z1));
  g.add(placeWall(wallRun(MAT, 6, H, [{ a: Wn.z0 - T.z0, b: Wn.z1 - T.z0, y0: Wn.y0, y1: Wn.y1 }], wopt), T.x1, T.z0, T.x1, T.z1));
  g.add(placeWall(wallRun(MAT, 6, H, [{ a: T.z1 - BD.z1, b: T.z1 - BD.z0, y0: 0, y1: 2.1 }], wopt), T.x0, T.z1, T.x0, T.z0));
  g.add(ceiling(MAT, T.x0, T.x1, T.z0, T.z1, H, { mat: MAT.ceiling, beams: 4, cross: 2, beamMat: MAT.walnutBeam }));
  // ---- 金库门：厚钢圆门（同心圈、径向锁栓、六辐转轮、铰链），门框是方钢框带圆孔。门本体挂在 vaultPivot 上随动画开
  const frame = new THREE.Shape(); const fw = V.r + 0.32; frame.moveTo(-fw, -V.r - 0.12); frame.lineTo(fw, -V.r - 0.12); frame.lineTo(fw, V.r + 0.3); frame.lineTo(-fw, V.r + 0.3); frame.lineTo(-fw, -V.r - 0.12);
  const hole = new THREE.Path(); hole.absarc(0, 0, V.r + 0.02, 0, Math.PI * 2, true); frame.holes.push(hole);
  const fg = new THREE.ExtrudeGeometry(frame, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 64 });
  addM(fg, MAT.vaultSteel, V.x, V.y, T.z0 - 0.02);
  addM(new THREE.TorusGeometry(V.r + 0.05, 0.05, 16, 96), MAT.vaultSteel, V.x, V.y, T.z0 + 0.12);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; addM(cyl(0.022, 0.022, 0.03, 12), MAT.brass, V.x + Math.cos(a) * (V.r + 0.2), V.y + Math.sin(a) * (V.r + 0.2), T.z0 + 0.13, { rx: Math.PI / 2 }); }
  const vd = new THREE.Group(); vd.name = 'vaultDoorDetail';
  vd.add(mesh(lathe([[0, 0], [V.r - 0.01, 0], [V.r, 0.02], [V.r, 0.26], [V.r - 0.04, 0.3], [V.r - 0.16, 0.3], [V.r - 0.18, 0.32], [V.r - 0.32, 0.32], [V.r - 0.34, 0.34], [0, 0.34]], 96), MAT.vaultSteel, 0, 0, 0, { rx: Math.PI / 2 }));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; vd.add(mesh(cyl(0.035, 0.035, 0.12, 16), MAT.chrome, Math.cos(a) * (V.r - 0.02), Math.sin(a) * (V.r - 0.02), -0.02, { rz: a + Math.PI / 2 })); }
  const hub = mesh(cyl(0.12, 0.14, 0.12, 32), MAT.brass, 0, 0, 0.38, { rx: Math.PI / 2 }); vd.add(hub);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = mesh(cyl(0.022, 0.022, 0.42, 12), MAT.brass, Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0.42, { rz: a - Math.PI / 2 }); vd.add(sp);
    vd.add(mesh(new THREE.SphereGeometry(0.04, 16, 10), MAT.brass, Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0.42)); }
  vd.add(mesh(new THREE.TorusGeometry(0.43, 0.018, 10, 64), MAT.brass, 0, 0, 0.42));
  const dial = canvasTex(256, 256, (c) => { c.fillStyle = '#1d1f22'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.fillStyle = '#d8c690'; c.font = 'bold 22px Arial'; c.textAlign = 'center';
    for (let i = 0; i < 20; i++) { c.save(); c.translate(128, 128); c.rotate(i * Math.PI / 10); c.fillRect(-2, -118, 4, i % 2 ? 10 : 20); if (!(i % 2)) c.fillText(String(i * 5), 0, -84); c.restore(); } });
  vd.add(mesh(cyl(0.105, 0.105, 0.03, 48), MAT.chrome, -0.55, 0.42, 0.33, { rx: Math.PI / 2 }), mesh(new THREE.CircleGeometry(0.1, 48), new THREE.MeshPhysicalMaterial({ map: dial, metalness: 0.5, roughness: 0.35 }), -0.55, 0.42, 0.346, { cast: false }));
  vd.add(mesh(rbox(0.36, 0.22, 0.02, 0.006), MAT.brass, 0.0, -0.62, 0.33));   // 铭牌
  for (const y of [-0.6, 0.6]) vd.add(mesh(cyl(0.07, 0.07, 0.32, 24), MAT.vaultSteel, -V.r - 0.02, y, 0.15));   // 铰链
  // ---- 金库里：钢板墙 + 空保险柜架（空格子、拉开的空抽屉）+ 裸灯泡
  const VR = T.vaultRoom, vx = (VR.x0 + VR.x1) / 2, vz = (VR.z0 + VR.z1) / 2;
  addM(box(VR.x1 - VR.x0, 0.04, VR.z1 - VR.z0, 1.5), MAT.diamondPlate, vx, -0.02, vz, { cast: false });
  for (const [x0, z0, x1, z1] of [[VR.x0, VR.z0, VR.x1, VR.z0], [VR.x0, VR.z1 - 0.23, VR.x0, VR.z0], [VR.x1, VR.z0, VR.x1, VR.z1 - 0.23]]) g.add(placeWall(wallRun(MAT, Math.hypot(x1 - x0, z1 - z0), H, [], { plaster: MAT.vaultWall, crown: false, baseMat: MAT.vaultSteel }), x0, z0, x1, z1));
  addM(box(VR.x1 - VR.x0, 0.08, VR.z1 - VR.z0, 1), MAT.vaultWall, vx, H + 0.04, vz);
  // 墙上的保险箱格（后墙一整面，正对门）
  const cols = 9, rows = 7, cw = 0.4, ch = 0.3, sx = vx - cols * cw / 2 + cw / 2;
  addM(box(cols * cw + 0.08, rows * ch + 0.08, 0.5), MAT.vaultSteel, vx, 0.2 + rows * ch / 2, VR.z0 + 0.25);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = sx + i * cw, y = 0.2 + ch / 2 + j * ch, open = (i * 7 + j * 3) % 5 === 0;
    const z = VR.z0 + 0.5 + (open ? 0.22 : 0.0);
    addM(rbox(cw - 0.02, ch - 0.02, 0.03, 0.005), MAT.boxSteel, x, y, z);
    addM(cyl(0.012, 0.012, 0.02, 12), MAT.brass, x - 0.1, y, z + 0.02, { rx: Math.PI / 2 }); addM(cyl(0.012, 0.012, 0.02, 12), MAT.brass, x + 0.1, y, z + 0.02, { rx: Math.PI / 2 });
    addM(rbox(0.1, 0.03, 0.005, 0.002), MAT.brass, x, y + 0.08, z + 0.017);
    if (open) { addM(box(cw - 0.05, 0.02, 0.22), MAT.boxSteel, x, y - ch / 2 + 0.03, z - 0.12); addM(box(0.02, ch - 0.06, 0.22), MAT.boxSteel, x - cw / 2 + 0.035, y - 0.01, z - 0.12); addM(box(0.02, ch - 0.06, 0.22), MAT.boxSteel, x + cw / 2 - 0.035, y - 0.01, z - 0.12); }
  }
  // 两侧空钢架 + 几个空钱盒（只剩捆钞带）
  for (const x of [VR.x0 + 0.35, VR.x1 - 0.35]) { for (let k = 0; k < 4; k++) addM(rbox(0.5, 0.03, 2.4, 0.004), MAT.vaultSteel, x, 0.3 + k * 0.6, vz + 0.3);
    for (const z of [vz - 0.88, vz + 1.48]) addM(box(0.04, 2.3, 0.04), MAT.vaultSteel, x, 1.15, z);
    for (let k = 0; k < 3; k++) { const y = 0.33 + k * 0.6; addM(rbox(0.32, 0.08, 0.22, 0.01), MAT.trayGray, x, y + 0.04, vz + (k - 1) * 0.7); addM(box(0.04, 0.002, 0.07), MAT.bandPaper, x + 0.05, y + 0.09, vz + (k - 1) * 0.7 + 0.03, { ry: 0.4 }); } }
  const vb = P.pendant(MAT, 0.5, 'dome'); add(vb.g, vx, H, vz); lights.point('vaultBulb', vx, H - 0.64, vz, '#ffcf8a', 2.5, 7, 'treasury');
  // ---- 临街窗：窗框 + 上下推拉窗扇（扇随 t_window 动画上推）+ 窗台 + 窗下暖气片
  const wf = new THREE.Group(); wf.name = 'tWinFrame';
  const wz0 = Wn.z0, wz1 = Wn.z1, wy0 = Wn.y0, wy1 = Wn.y1;
  wf.add(mesh(rbox(0.12, 0.07, wz1 - wz0, 0.01), MAT.windowWood, 0, wy1 - 0.035, (wz0 + wz1) / 2), mesh(rbox(0.12, 0.05, wz1 - wz0, 0.01), MAT.windowWood, 0, wy0 + 0.025, (wz0 + wz1) / 2));
  for (const z of [wz0 + 0.035, wz1 - 0.035]) wf.add(mesh(rbox(0.12, wy1 - wy0, 0.07, 0.01), MAT.windowWood, 0, (wy0 + wy1) / 2, z));
  add(wf, T.x1 - 0.08, 0, 0);
  const sash = new THREE.Group(); sash.name = 'tSash'; const sh = (wy1 - wy0) / 2;
  const sashOne = (y, gx) => { const s = new THREE.Group(); const ww = wz1 - wz0 - 0.07;
    s.add(mesh(rbox(0.05, 0.05, ww, 0.006), MAT.windowWood, gx, y + sh / 2 - 0.025, 0), mesh(rbox(0.05, 0.05, ww, 0.006), MAT.windowWood, gx, y - sh / 2 + 0.025, 0));
    for (const z of [-ww / 2 + 0.025, ww / 2 - 0.025]) s.add(mesh(rbox(0.05, sh, 0.05, 0.006), MAT.windowWood, gx, y, z));
    for (const z of [-ww / 6, ww / 6]) s.add(mesh(rbox(0.025, sh - 0.05, 0.022, 0.004), MAT.windowWood, gx, y, z));
    s.add(mesh(box(0.006, sh - 0.06, ww - 0.06), MAT.glass, gx, y, 0, { cast: false })); return s; };
  sash.add(sashOne(wy0 + sh * 0.5, -0.02)); const upper = sashOne(wy0 + sh * 1.5, 0.03); add(upper, T.x1 - 0.08, 0, 0); upper.position.z = (wz0 + wz1) / 2;
  add(sash, T.x1 - 0.08, 0, (wz0 + wz1) / 2);
  addM(rbox(0.3, 0.04, wz1 - wz0 + 0.2, 0.01), MAT.stone, T.x1 - 0.1, wy0 - 0.02, 0);
  add(P.radiator(MAT, 1.5, 0.6), T.x1 - 0.16, 0, 0, Math.PI / 2);
  // 窗外铁护栏不做（钥匙、钞票要从窗口飞出去）
  // ---- 印钞桌（钢架 + 木台面）：台面顶 0.88
  const Pp = T.printer;
  addM(rbox(1.0, 0.04, 0.7, 0.008), MAT.oakTop, Pp[0], Pp[1] - 0.02, Pp[2]);
  for (const [x, z] of [[-0.46, -0.31], [0.46, -0.31], [-0.46, 0.31], [0.46, 0.31]]) { addM(rbox(0.04, 0.86, 0.04, 0.006), MAT.darkMetal, Pp[0] + x, 0.43, Pp[2] + z); addM(cyl(0.025, 0.025, 0.015, 12), MAT.rubber, Pp[0] + x, 0.0075, Pp[2] + z); }
  addM(rbox(0.9, 0.03, 0.6, 0.005), MAT.darkMetal, Pp[0], 0.18, Pp[2]);   // 下层搁板
  addM(rbox(0.3, 0.2, 0.24, 0.01), MAT.cardboard, Pp[0] - 0.2, 0.3, Pp[2]); addM(rbox(0.3, 0.12, 0.24, 0.01), MAT.paperBlock, Pp[0] + 0.2, 0.255, Pp[2]);   // 纸箱、空白纸
  // 电源线：从机器后面垂到地上再到东墙插座
  const cable = new THREE.CatmullRomCurve3([[Pp[0] - 0.2, Pp[1] + 0.1, Pp[2] - 0.2], [Pp[0] - 0.3, Pp[1] - 0.05, Pp[2] - 0.32], [Pp[0] - 0.2, 0.3, Pp[2] - 0.36], [Pp[0] + 0.2, 0.02, Pp[2] - 0.5], [T.x1 - 0.3, 0.02, Pp[2] - 0.6], [T.x1 - 0.13, 0.3, Pp[2] - 0.62]].map(p => new THREE.Vector3(...p)));
  addM(new THREE.TubeGeometry(cable, 60, 0.008, 8), MAT.rubber, 0, 0, 0);
  addM(rbox(0.02, 0.12, 0.08, 0.004), MAT.trimLight, T.x1 - 0.12, 0.3, Pp[2] - 0.62);
  // ---- 办公桌（胡桃木，两侧抽屉柜，皮面），桌面顶 0.785
  const D = T.desk; const dk = new THREE.Group(); dk.name = 'deskDetail';
  dk.add(mesh(rbox(1.32, 0.04, 0.68, 0.012), MAT.walnut, 0, 0.765, 0), mesh(rbox(1.1, 0.006, 0.5, 0.003), MAT.leatherGreen, 0, 0.788, 0.02, { cast: false }));
  for (const s of [-1, 1]) { const ped = new THREE.Group(); ped.add(mesh(rbox(0.42, 0.72, 0.62, 0.01), MAT.walnut, 0, 0.37, 0));
    for (let k = 0; k < 3; k++) { const y = 0.14 + k * 0.215; ped.add(mesh(raisedPanel(0.38, 0.19, 0.018, 0.035), MAT.walnut, 0, y, 0.31), mesh(rbox(0.09, 0.018, 0.03, 0.008), MAT.brass, 0, y + 0.03, 0.335)); }
    ped.add(mesh(rbox(0.44, 0.04, 0.64, 0.008), MAT.walnut, 0, 0.02, 0)); dk.add(ped); ped.position.x = s * 0.43; }
  dk.add(mesh(raisedPanel(0.4, 0.12, 0.018, 0.03), MAT.walnut, 0, 0.66, 0.31), mesh(box(0.42, 0.5, 0.02), MAT.walnut, 0, 0.45, -0.29));
  // 桌朝 -Z（坐的人在北边）：转 180°，抽屉朝北
  add(dk, D[0], 0, D[1], 0);
  const lamp = P.bankersLamp(MAT); add(lamp.g, D[0] + 0.45, 0.79, D[1] - 0.15, Math.PI); lights.point('deskLamp', D[0] + 0.45, 1.06, D[1] - 0.12, '#ffc982', 0.9, 2.5, 'treasury');
  add(P.rotaryPhone(MAT), D[0] + 0.35, 0.79, D[1] + 0.12, 2.6);
  add(P.paperStack(MAT, 12), D[0] - 0.42, 0.79, D[1] + 0.12, 0.2); add(P.paperStack(MAT, 6, 0.24, 0.32), D[0] + 0.05, 0.79, D[1] + 0.14, -0.1);
  add(P.mug(MAT, MAT.mugWhite), D[0] + 0.12, 0.79, D[1] - 0.2);
  addM(lathe([[0, 0], [0.035, 0], [0.035, 0.1], [0.032, 0.1], [0.03, 0.005], [0, 0.005]], 20), MAT.brass, D[0] - 0.55, 0.79, D[1] - 0.18);   // 笔筒
  for (let i = 0; i < 4; i++) addM(cyl(0.004, 0.004, 0.15, 6), i % 2 ? MAT.black : MAT.binderBlue, D[0] - 0.55 + (i - 1.5) * 0.01, 0.86, D[1] - 0.18, { rz: (i - 1.5) * 0.12 });
  const np = canvasTex(256, 64, c => { c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#d9c27a'; c.font = 'bold 30px Georgia'; c.textAlign = 'center'; c.fillText('THE TREASURER', 128, 42); });
  addM(rbox(0.27, 0.065, 0.035, 0.006), MAT.walnut, D[0], 0.822, D[1] - 0.26); addM(new THREE.PlaneGeometry(0.25, 0.055), new THREE.MeshPhysicalMaterial({ map: np, roughness: 0.3, metalness: 0.3 }), D[0], 0.822, D[1] - 0.279, { ry: Math.PI, cast: false });
  add(P.chair(MAT), D[0] - 0.35, 0, D[1] + 0.68, Math.PI);
  add(P.wireBin(MAT), D[0] - 0.9, 0, D[1] + 0.2);
  // ---- 北墙央行窗口：黄铜栅栏 + 大理石台 + 招牌（预演里的牌子和卷帘保留，换材质）
  const bwin = new THREE.Group(); bwin.name = 'bankWinDetail';
  bwin.add(mesh(rbox(1.08, 0.06, 0.36, 0.01), MAT.marble, 0, -0.33, 0.12));
  for (let i = 0; i < 11; i++) bwin.add(mesh(cyl(0.007, 0.007, 0.6, 8), MAT.brass, -0.42 + i * 0.084, 0.0, 0.03));
  bwin.add(mesh(rbox(0.92, 0.03, 0.03, 0.006), MAT.brass, 0, 0.3, 0.03), mesh(rbox(0.92, 0.03, 0.03, 0.006), MAT.brass, 0, -0.29, 0.03));
  bwin.add(mesh(new THREE.TorusGeometry(0.09, 0.008, 8, 24, Math.PI), MAT.brass, 0, -0.29, 0.035));
  add(bwin, BW.x, BW.y, T.z1 - 0.15, Math.PI);
  // ---- 西墙：后门、文件柜、书架、挂衣架、保险柜
  const door = P.panelDoor(MAT, 0.92, 2.06); add(door, T.x0 + 0.04, 0, BD.z1 - 0.04, -Math.PI / 2); door.rotation.y = Math.PI / 2;
  door.position.set(T.x0 + 0.05, 0, BD.z1 - 0.04);
  const exitT = canvasTex(256, 96, c => { c.fillStyle = '#1e7a3c'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#e8ffe8'; c.font = 'bold 56px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EXIT', 128, 50); });
  addM(rbox(0.04, 0.14, 0.34, 0.006), new THREE.MeshStandardMaterial({ map: exitT, emissive: new THREE.Color('#ffffff'), emissiveMap: exitT, emissiveIntensity: 0.8 }), T.x0 + 0.13, 2.32, (BD.z0 + BD.z1) / 2);
  for (let i = 0; i < 3; i++) add(P.filingCabinet(MAT), T.x0 + 0.42, 0, -1.25 + i * 0.5, Math.PI / 2);
  add(P.bookshelf(MAT, 1.0, 2.05, 0.34), T.x0 + 0.3, 0, 2.38, Math.PI / 2);
  add(P.coatRack(MAT), T.x0 + 0.45, 0, 0.35);
  const safe = new THREE.Group(); safe.add(mesh(rbox(0.7, 0.95, 0.65, 0.04, 3), MAT.safeGreen, 0, 0.475 + 0.06, 0)); safe.add(mesh(rbox(0.6, 0.85, 0.03, 0.02), MAT.safeGreen, 0, 0.535, 0.33));
  safe.add(mesh(cyl(0.07, 0.07, 0.03, 32), MAT.brass, 0, 0.65, 0.35, { rx: Math.PI / 2 }), mesh(rbox(0.04, 0.16, 0.04, 0.012), MAT.brass, 0.2, 0.5, 0.36));
  for (const x of [-0.3, 0.3]) for (const z of [-0.28, 0.28]) safe.add(mesh(cyl(0.035, 0.035, 0.06, 12), MAT.darkMetal, x, 0.03, z));
  const goldT = canvasTex(256, 64, c => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, 256, 64); c.strokeStyle = '#d6b45a'; c.lineWidth = 3; c.strokeRect(6, 6, 244, 52); c.fillStyle = '#d6b45a'; c.font = 'bold 30px Georgia'; c.textAlign = 'center'; c.fillText('RESERVE', 128, 42); });
  safe.add(mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshStandardMaterial({ map: goldT, transparent: true, roughness: 0.4, metalness: 0.5 }), 0, 0.88, 0.352, { cast: false }));
  add(safe, T.x0 + 0.5, 0, T.z0 + 0.5, Math.PI / 4);
  // ---- 北墙：挂钟、两幅画、温度计；南墙：公告板
  add(P.wallClock(MAT, 0.18, 10, 8), -8.6, 2.35, T.z1 - 0.025, Math.PI);
  const art = (w, h, draw) => { const fr = new THREE.Group(); const t = canvasTex(512, Math.round(512 * h / w), draw);
    fr.add(mesh(rbox(w + 0.1, h + 0.1, 0.035, 0.008), MAT.gilt, 0, 0, 0), mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }), 0, 0, 0.019, { cast: false })); return fr; };
  add(art(0.7, 0.5, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fb7c9'); gr.addColorStop(0.55, '#e6d6b0'); gr.addColorStop(0.56, '#7f8e5a'); gr.addColorStop(1, '#4f5c38'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#5d6b4a'; c.beginPath(); c.moveTo(0, h * 0.56); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * 0.5 - Math.sin(x * 0.02) * 30 - Math.sin(x * 0.05) * 12); c.lineTo(w, h * 0.56); c.fill(); }), -7.4, 1.75, T.z1 - 0.03, Math.PI);
  add(art(0.42, 0.55, (c, w, h) => { c.fillStyle = '#efe7d4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a5a2a'; c.lineWidth = 8; c.strokeRect(24, 24, w - 48, h - 48); c.fillStyle = '#3a3a3a'; c.font = 'bold 34px Georgia'; c.textAlign = 'center'; c.fillText('CERTIFICATE', w / 2, 120); for (let k = 0; k < 7; k++) c.fillRect(70, 190 + k * 34, w - 140, 6); c.fillStyle = '#b8862e'; c.beginPath(); c.arc(w / 2, h - 110, 40, 0, 7); c.fill(); }), -9.7, 1.75, T.z1 - 0.03, Math.PI);
  const cork = canvasTex(512, 384, (c, w, h) => { c.fillStyle = '#b7895a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${90 + rand() * 60},${60 + rand() * 40},${30},0.25)`; c.fillRect(rand() * w, rand() * h, 2, 2); }
    const notes = [['#f5f1e4', 30, 30, 160, 200], ['#fff4a8', 220, 40, 120, 120], ['#e8eef7', 360, 30, 130, 170], ['#f5f1e4', 210, 190, 170, 170], ['#ffd6d6', 40, 250, 130, 110]];
    for (const [col, x, y, ww, hh] of notes) { c.fillStyle = col; c.fillRect(x, y, ww, hh); c.fillStyle = '#555'; for (let k = 0; k < 6; k++) c.fillRect(x + 12, y + 24 + k * 18, ww - 24, 4); c.fillStyle = '#c0392b'; c.beginPath(); c.arc(x + ww / 2, y + 8, 6, 0, 7); c.fill(); } });
  const cb = new THREE.Group(); cb.add(mesh(rbox(1.0, 0.75, 0.03, 0.006), MAT.walnut, 0, 0, 0), mesh(new THREE.PlaneGeometry(0.92, 0.67), new THREE.MeshStandardMaterial({ map: cork, roughness: 0.9 }), 0, 0, 0.017, { cast: false }));
  add(cb, -4.4, 1.7, T.z0 + 0.03);
  // ---- 地毯（中间，暗红花纹，四边流苏）
  const rugT = canvasTex(1024, 768, (c, w, h) => { c.fillStyle = '#6d2a2a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a25a'; c.lineWidth = 10; c.strokeRect(30, 30, w - 60, h - 60); c.strokeStyle = '#2f3b55'; c.lineWidth = 26; c.strokeRect(70, 70, w - 140, h - 140);
    c.fillStyle = '#8a3a34'; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { c.save(); c.translate(170 + i * 137, 170 + j * 145); c.rotate(Math.PI / 4); c.fillRect(-34, -34, 68, 68); c.fillStyle = '#c9a25a'; c.fillRect(-10, -10, 20, 20); c.fillStyle = '#8a3a34'; c.restore(); }
    c.globalAlpha = 0.12; for (let i = 0; i < 9000; i++) { c.fillStyle = rand() < 0.5 ? '#000' : '#fff'; c.fillRect(rand() * w, rand() * h, 2, 2); } c.globalAlpha = 1; });
  rugT.wrapS = rugT.wrapT = THREE.ClampToEdgeWrapping;
  addM(rbox(3.2, 0.012, 2.4, 0.004), new THREE.MeshPhysicalMaterial({ map: rugT, roughness: 0.95, sheen: 0.25, sheenColor: new THREE.Color('#8a4a3a') }), -8.4, 0.006, -0.3, { cast: false });
  // ---- 盆栽（东北角）、墙上插座和开关、暖气管
  add(P.plant(MAT, 1.35), -3.45, 0, 2.55);
  for (const [x, z, ry] of [[-3.12, 1.6, -Math.PI / 2], [-10.88, -1.9, Math.PI / 2]]) { const o = mesh(rbox(0.08, 0.12, 0.015, 0.004), MAT.trimLight, x, 0.32, z); o.rotation.y = ry; g.add(o); }
  const sw = mesh(rbox(0.08, 0.12, 0.015, 0.004), MAT.trimLight, -10.88, 1.3, -0.25); sw.rotation.y = Math.PI / 2; g.add(sw);
  addM(cyl(0.025, 0.025, H, 12), MAT.radiator, T.x1 - 0.16, H / 2, T.z0 + 0.16);
  // ---- 吊灯（三盏，乳白玻璃，柔光）
  for (const x of [-9, -6.4, -4.2]) { const p = P.pendant(MAT, 0.55, 'globe'); add(p.g, x, H, 0); lights.point('tLamp' + x, x, H - 0.98, 0, '#ffd7a0', 0.8, 6, 'treasury'); }
  // ---- 金库门上方的 TREASURY 牌：换成铜字铭牌
  const tsT = canvasTex(1024, 192, c => { c.fillStyle = '#1f2a33'; c.fillRect(0, 0, 1024, 192); c.strokeStyle = '#c8a04e'; c.lineWidth = 8; c.strokeRect(12, 12, 1000, 168); c.fillStyle = '#e2c47a'; c.font = 'bold 104px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TREASURY', 512, 100); });
  addM(rbox(1.74, 0.36, 0.04, 0.01), MAT.gilt, V.x, 2.78, T.z0 + 0.04); addM(new THREE.PlaneGeometry(1.7, 0.32), new THREE.MeshPhysicalMaterial({ map: tsT, roughness: 0.35, metalness: 0.4, clearcoat: 0.5 }), V.x, 2.78, T.z0 + 0.062, { cast: false });
  return { g, vaultDoor: vd, sash, upperSash: upper };
}
