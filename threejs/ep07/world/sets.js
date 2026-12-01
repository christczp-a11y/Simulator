// EP07 第 6 步：把预演体块换成精细场景 + 灯光 + 环境反射。index.html 调 dressSets()，每帧调 SETS.update()。
import * as THREE from 'three';
import { texture, uv, mix, vec3, float, color as tslColor } from 'three/tsl';
import { loadTex, M, rbox, box, cyl, lathe, mesh, canvasTex, rand } from './lib.js';
import { buildTreasury } from './set_treasury.js';
import { buildStreet } from './set_street.js';
import { buildBakery } from './set_bakery.js';
import { buildBank } from './set_bank.js';
import * as P from './props.js';

const AVG = await (await fetch('/threejs/ep07/world/tex/avg.json')).json();

// 材质：主色 + 很淡的扫描细节（detail = 花纹强度），缎面粗糙度；WORKFLOW 第 6 步色彩五条
async function materials() {
  const T = {}; for (const n of Object.keys(AVG)) T[n] = await loadTex(n);
  const mk = (color, o = {}) => {
    const m = M(THREE, { color, ...o });
    if (o.tex && o.detail !== 0) { const a = AVG[o.texName]; const tx = texture(m.map, uv().mul(o.scale ?? 1));
      m.colorNode = tslColor(m.color).mul(mix(vec3(1), tx.rgb.div(vec3(a[0], a[1], a[2])), float(o.detail ?? 0.35))); m.map = null; }
    if (o.tex && o.scale && m.normalMap) { m.normalMap = m.normalMap.clone(); m.normalMap.repeat.set(o.scale, o.scale); m.normalMap.needsUpdate = true; }
    if (o.tex && o.scale && m.roughnessMap) { m.roughnessMap = m.roughnessMap.clone(); m.roughnessMap.repeat.set(o.scale, o.scale); m.roughnessMap.needsUpdate = true; }
    return m; };
  const t = (n, o) => ({ tex: T[n], texName: n, ...o });
  const tileTex = (draw, w = 1024, h = 1024) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; return tx; };
  const checkerT = tileTex((c, w, h) => { const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (i + j) % 2; const r = (Math.random() - 0.5) * 10; c.fillStyle = v ? `rgb(${42 + r},${42 + r},${44 + r})` : `rgb(${236 + r},${228 + r},${212 + r})`; c.fillRect(i * s, j * s, s, s); }
    c.strokeStyle = '#9a9080'; c.lineWidth = 4; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); } });
  checkerT.repeat.set(0.42, 0.42);
  const subwayT = tileTex((c, w, h) => { c.fillStyle = '#d8d2c4'; c.fillRect(0, 0, w, h); const tw = w / 4, th = h / 12; for (let r = 0; r < 12; r++) for (let k = -1; k < 5; k++) { const x = k * tw + (r % 2) * tw / 2, y = r * th; const gr = c.createLinearGradient(0, y, 0, y + th); gr.addColorStop(0, '#fbf8f0'); gr.addColorStop(0.5, '#f3eee2'); gr.addColorStop(1, '#e6e0d2'); c.fillStyle = gr; c.fillRect(x + 4, y + 4, tw - 8, th - 8); } }); subwayT.repeat.set(1.67, 1.11);
  return {
    // 国库：冷青蓝灰泥墙、胡桃木护墙板、橡木人字地板（缎面清漆）
    tWall: mk('#5f7f93', t('painted_plaster_wall', { detail: 0.25, rough: 0.75, nrm: 0.35, scale: 0.6 })),
    wainscot: mk('#6a4229', t('walnut_veneer', { detail: 0.55, rough: 0.42, clear: 0.35, nrm: 0.3, scale: 1.2 })),
    trim: mk('#4e3220', t('walnut_veneer', { detail: 0.4, rough: 0.4, clear: 0.3, nrm: 0.2, scale: 2 })),
    trimLight: mk('#e6dfcd', { rough: 0.45 }), ceiling: mk('#e9e4d8', t('white_stucco', { detail: 0.2, rough: 0.85, nrm: 0.25, scale: 0.8 })),
    walnutBeam: mk('#5a3a24', t('walnut_veneer', { detail: 0.5, rough: 0.5, nrm: 0.3, scale: 1 })),
    parquet: mk('#94603a', t('herringbone_parquet', { detail: 1.0, rough: 0.4, clear: 0.55, clearRough: 0.2, nrm: 0.3, scale: 0.42 })),   // 法线减半：人字地板细纹在镜头移动时不再闪
    walnut: mk('#6b4428', t('walnut_veneer', { detail: 0.6, rough: 0.36, clear: 0.45, nrm: 0.3, scale: 1.5 })),
    oakTop: mk('#b8834f', t('oak_veneer_01', { detail: 0.6, rough: 0.4, clear: 0.3, nrm: 0.3, scale: 1.5 })),
    doorWood: mk('#6b4428', t('walnut_veneer', { detail: 0.55, rough: 0.4, clear: 0.35, nrm: 0.3, scale: 1.5 })),
    windowWood: mk('#efe9dc', { rough: 0.4, clear: 0.2 }),
    stone: mk('#cfc6b4', t('marble_01', { detail: 0.4, rough: 0.35, nrm: 0.2, scale: 1.5 })),
    marble: mk('#e4ded2', t('marble_01', { detail: 0.6, rough: 0.22, clear: 0.6, nrm: 0.15, scale: 1.2 })),
    vaultSteel: mk('#8d96a0', t('metal_plate_02', { detail: 0.25, rough: 0.32, metal: 0.9, nrm: 0.4, scale: 1.2 })),
    vaultWall: mk('#58636e', t('metal_plate_02', { detail: 0.35, rough: 0.45, metal: 0.6, nrm: 0.5, scale: 0.8 })),
    diamondPlate: mk('#6f7a84', t('metal_plate_02', { detail: 0.4, rough: 0.38, metal: 0.8, nrm: 0.8, scale: 1.2 })),
    boxSteel: mk('#a7aeb5', { rough: 0.3, metal: 0.85 }), trayGray: mk('#6f7780', { rough: 0.4, metal: 0.6 }), bandPaper: mk('#d9c48c', { rough: 0.8 }),
    steelPaint: mk('#7d8a84', { rough: 0.38, metal: 0.35, clear: 0.2 }), safeGreen: mk('#3f5a4b', { rough: 0.32, metal: 0.4, clear: 0.4 }),
    chrome: mk('#e8ebee', { rough: 0.12, metal: 1 }), brass: mk('#c9a253', { rough: 0.26, metal: 1 }), gilt: mk('#b88f3e', { rough: 0.3, metal: 0.95 }),
    darkMetal: mk('#2c3136', { rough: 0.4, metal: 0.7 }), black: mk('#141414', { rough: 0.4 }), rubber: mk('#1a1a1a', { rough: 0.75 }),
    radiator: mk('#e4e0d6', { rough: 0.35, clear: 0.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xeaf2f6, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.5, depthWrite: false }),
    greenGlass: mk('#1f6b3a', { rough: 0.15, clear: 1, emissive: '#2f8f52', ei: 0.25, side: THREE.DoubleSide }),
    milkGlass: mk('#fff3df', { rough: 0.3, emissive: '#ffd9a8', ei: 0.32 }), enamel: mk('#2f3f3a', { rough: 0.3, clear: 0.6, side: THREE.DoubleSide }),
    bulbHot: mk('#fff2d0', { emissive: '#ffd59a', ei: 2 }),
    paper: mk('#f2eee3', { rough: 0.85 }), folder: mk('#c9a86a', { rough: 0.8 }), paperBlock: mk('#f4f1e8', { rough: 0.9 }), cardboard: mk('#b58a58', { rough: 0.9 }),
    leather: mk('#5a2e22', { rough: 0.45, sheen: 0.3 }), leatherGreen: mk('#2f4f3a', { rough: 0.5, sheen: 0.3 }), coatWool: mk('#3b3f46', { rough: 0.9, sheen: 0.8, sheenColor: '#7b8290' }), felt: mk('#1e1e22', { rough: 0.9, sheen: 0.6 }),
    binderRed: mk('#8a2c2a', { rough: 0.5 }), binderBlue: mk('#2b4a78', { rough: 0.5 }), binderGreen: mk('#2f5a3e', { rough: 0.5 }), binderBlack: mk('#25272a', { rough: 0.45 }), binderTan: mk('#b89a68', { rough: 0.6 }),
    terracotta: mk('#b4613e', { rough: 0.7 }), soil: mk('#3a2a1e', { rough: 1 }), stem: mk('#4a3a22', { rough: 0.7 }), leaf: mk('#3e7a3a', { rough: 0.35, clear: 0.4 }), leafDark: mk('#2a5a2c', { rough: 0.4, clear: 0.3 }),
    bakelite: mk('#151515', { rough: 0.18, clear: 0.8 }), mugWhite: mk('#f1ece2', { rough: 0.2, clear: 0.6 }), coffee: mk('#2a160b', { rough: 0.05 }),
    tape: mk('#c8a66a', { rough: 0.4, clear: 0.6 }),
    printerBody: mk('#2f5f52', { rough: 0.28, metal: 0.35, clear: 0.8 }), printerDark: mk('#22282a', { rough: 0.35, metal: 0.5 }), roller: mk('#1c1c1c', { rough: 0.55 }),
    cageSteel: mk('#b9c0c6', { rough: 0.22, metal: 0.95 }),
    // 街道
    cobble: mk('#8d8579', t('cobblestone_floor_001', { detail: 0.85, rough: 0.55, nrm: 0.9, scale: 0.7 })), granite: mk('#a9a59c', t('concrete_pavement', { detail: 0.4, rough: 0.5, nrm: 0.4, scale: 1.5 })),
    sidewalk: mk('#b5aa98', t('concrete_pavement', { detail: 0.7, rough: 0.6, nrm: 0.6, scale: 0.8 })), gutter: mk('#5d5a55', { rough: 0.35 }),
    stoneFacade: mk('#b8b0a0', t('white_stucco', { detail: 0.35, rough: 0.7, nrm: 0.5, scale: 0.5 })), stoneTrim: mk('#d6cfbf', { rough: 0.55 }),
    plasterOchre: mk('#d1a866', t('painted_plaster_wall', { detail: 0.35, rough: 0.8, nrm: 0.4, scale: 0.4 })), plasterRose: mk('#c98f7e', t('painted_plaster_wall', { detail: 0.35, rough: 0.8, nrm: 0.4, scale: 0.4 })),
    plasterCream: mk('#eadbb8', t('painted_plaster_wall', { detail: 0.3, rough: 0.8, nrm: 0.4, scale: 0.4 })), plasterBlue: mk('#8fa9b8', t('painted_plaster_wall', { detail: 0.35, rough: 0.8, nrm: 0.4, scale: 0.4 })),
    brickFacade: mk('#a8604a', t('brick_wall_001', { detail: 0.8, rough: 0.75, nrm: 0.8, scale: 0.5 })), trimCream: mk('#efe6d2', { rough: 0.5 }),
    winDark: mk('#1d2630', { rough: 0.06, metal: 0.2, clear: 1 }), curtainA: mk('#c9b48e', { rough: 0.9, sheen: 0.5 }), curtainB: mk('#8a3a3a', { rough: 0.9, sheen: 0.5 }),
    iron: mk('#22262a', { rough: 0.42, metal: 0.6 }), lampGlass: mk('#fff3d8', { rough: 0.2, emissive: '#ffe2b0', ei: 0.6 }),
    binGreen: mk('#2f4f3f', { rough: 0.4, metal: 0.4 }), binGreenDark: mk('#223a2e', { rough: 0.45, metal: 0.4 }), bark: mk('#5b4a3a', { rough: 0.9 }),
    foliage: mk('#5f8a3a', { rough: 0.6 }), foliageLight: mk('#86a64a', { rough: 0.6 }), foliageDark: mk('#3e6a2e', { rough: 0.65 }),
    awnWhite: mk('#f1ece0', { rough: 0.8 }), awnGreen: mk('#2f6b4a', { rough: 0.8 }),
    // 面包店
    bWall: mk('#efe0c0', t('painted_plaster_wall', { detail: 0.22, rough: 0.8, nrm: 0.3, scale: 0.6 })), bCeil: mk('#f3ead6', t('white_stucco', { detail: 0.2, rough: 0.85, nrm: 0.25, scale: 0.8 })),
    bTrim: mk('#2f5a44', { rough: 0.35, clear: 0.4 }), bTrimDark: mk('#24463a', { rough: 0.35, clear: 0.4 }), greenWood: mk('#2f5a44', { rough: 0.35, clear: 0.4 }),
    oakDark: mk('#8a5a32', t('oak_veneer_01', { detail: 0.6, rough: 0.38, clear: 0.4, nrm: 0.3, scale: 1.5 })), oakBeam: mk('#7a5030', t('oak_veneer_01', { detail: 0.5, rough: 0.5, nrm: 0.3, scale: 1 })),
    crust: mk('#c98a45', { rough: 0.62, sheen: 0.3, sheenColor: '#f3c88a' }), crustDark: mk('#a5652e', { rough: 0.6, sheen: 0.3, sheenColor: '#e0a060' }),
    paperBag: mk('#c9a578', { rough: 0.9 }), keyCap: mk('#f0eadc', { rough: 0.3 }), enamelCream: mk('#ece3cf', { rough: 0.25, clear: 0.6 }), enamelGreen: mk('#2f5a44', { rough: 0.25, clear: 0.8, side: THREE.DoubleSide }),
    chalk: mk('#f4f1ea', { rough: 0.9 }), wicker: mk('#b48a52', { rough: 0.85 }), curtainCream: mk('#efe4cc', { rough: 0.9, sheen: 0.4 }), curtainGreen: mk('#3f6a52', { rough: 0.9, sheen: 0.4 }),
    brickInt: mk('#a86a4e', t('brick_wall_001', { detail: 0.8, rough: 0.8, nrm: 0.8, scale: 0.8 })), ovenGlow: mk('#ff8a3a', { emissive: '#ff7a2a', ei: 3 }), burlap: mk('#c4ab7e', { rough: 0.95, sheen: 0.4 }),
    jarGlass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false }), jam: mk('#8a1f2a', { rough: 0.2 }), sugar: mk('#f2ede2', { rough: 0.7 }),
    ledStrip: mk('#ffffff', { emissive: '#fff0d8', ei: 3 }),
    // 央行
    kWall: mk('#dfe2e6', t('white_stucco', { detail: 0.25, rough: 0.75, nrm: 0.3, scale: 0.5 })), kTrim: mk('#e8e6e0', t('marble_01', { detail: 0.3, rough: 0.35, nrm: 0.15, scale: 0.8 })),
    kCol: mk('#ecebe6', t('marble_01', { detail: 0.45, rough: 0.28, clear: 0.4, nrm: 0.15, scale: 0.8 })), kColShade: mk('#b8b6b0', { rough: 0.4 }), kCeil: mk('#e4e6ea', { rough: 0.8 }),
    marbleWall: mk('#e2ddd2', t('marble_01', { detail: 0.7, rough: 0.2, clear: 0.6, nrm: 0.15, scale: 0.6 })), marbleDark: mk('#5d6b66', t('marble_01', { detail: 0.6, rough: 0.22, clear: 0.6, nrm: 0.15, scale: 1 })),
    skyGlass: mk('#cfe0f2', { emissive: '#dceaff', ei: 2.2 }), velvet: mk('#7a1a24', { rough: 0.8, sheen: 1, sheenColor: '#d05060' }),
    bill: null,
    checker: Object.assign(new THREE.MeshPhysicalNodeMaterial({ map: checkerT, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.1 }), { }),
    subway: new THREE.MeshPhysicalNodeMaterial({ map: subwayT, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.08 }),
  };
}

// 印钞机（台式凹版印钞机，0.5 × 0.36 × 0.42），挂在 R.printer 下面：出钞口朝 +x，控制面板在顶上 -x 那边（按键、指示灯位置和预演一致）
function printerDetail(MAT) {
  const g = new THREE.Group(); g.name = 'printerDetail';
  const a = (geo, mat, x, y, z, o) => { const m = mesh(geo, mat, x, y, z, o); g.add(m); return m; };
  a(rbox(0.5, 0.05, 0.42, 0.012), MAT.printerDark, 0, 0.025, 0);
  for (const s of [-1, 1]) { a(rbox(0.5, 0.3, 0.03, 0.012, 3), MAT.printerBody, 0, 0.2, s * 0.195);
    for (let k = 0; k < 5; k++) a(rbox(0.12, 0.008, 0.006, 0.003), MAT.printerDark, -0.14, 0.12 + k * 0.025, s * 0.212);   // 侧面散热槽
    a(cyl(0.06, 0.06, 0.012, 32), MAT.brass, 0.08, 0.2, s * 0.214, { rx: Math.PI / 2 }); a(cyl(0.035, 0.035, 0.02, 6), MAT.printerDark, 0.08, 0.2, s * 0.222, { rx: Math.PI / 2 });   // 齿轮盖
    for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; a(box(0.012, 0.012, 0.008), MAT.brass, 0.08 + Math.cos(an) * 0.065, 0.2 + Math.sin(an) * 0.065, s * 0.214, { rz: an }); } }
  a(rbox(0.22, 0.3, 0.36, 0.015, 3), MAT.printerBody, -0.14, 0.2, 0);                                     // 后半机身（控制面板在上）
  const hood = new THREE.CylinderGeometry(0.15, 0.15, 0.36, 32, 1, false, 0, Math.PI); hood.rotateX(Math.PI / 2); hood.rotateZ(-Math.PI / 2);
  a(hood, MAT.printerBody, 0.1, 0.2, 0);                                                                  // 前半圆罩（滚筒）
  for (let k = 0; k < 3; k++) a(cyl(0.028, 0.028, 0.37, 24), k === 1 ? MAT.chrome : MAT.roller, 0.15 + k * 0.035, 0.11 + (k % 2) * 0.03, 0, { rx: Math.PI / 2 });
  a(rbox(0.012, 0.03, 0.32, 0.004), MAT.printerDark, 0.255, 0.12, 0);                                     // 出钞口
  a(rbox(0.16, 0.008, 0.3, 0.004), MAT.chrome, 0.32, 0.09, 0, { rz: -0.2 });                               // 出钞托盘
  a(rbox(0.2, 0.012, 0.32, 0.004), MAT.printerDark, -0.14, 0.355, 0);                                     // 控制面板
  const ct = canvasTex(256, 64, c => { c.fillStyle = '#0d0f0e'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#ffb347'; c.font = 'bold 44px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('004 127', 128, 34); });
  a(new THREE.PlaneGeometry(0.1, 0.025), new THREE.MeshStandardMaterial({ map: ct, emissive: new THREE.Color('#ffffff'), emissiveMap: ct, emissiveIntensity: 1.2 }), -0.2, 0.362, 0.0, { rx: -Math.PI / 2, cast: false });
  for (const z of [-0.02, 0.02]) a(cyl(0.015, 0.015, 0.015, 20), MAT.chrome, -0.08, 0.37, z * 3);
  a(rbox(0.1, 0.006, 0.12, 0.002), MAT.brass, -0.16, 0.362, 0.1, { cast: false });
  const pl = canvasTex(256, 64, c => { c.fillStyle = '#c9a253'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#2a2a2a'; c.font = 'bold 30px Georgia'; c.textAlign = 'center'; c.fillText('MODEL 1992', 128, 42); });
  a(new THREE.PlaneGeometry(0.12, 0.03), new THREE.MeshStandardMaterial({ map: pl, metalness: 0.7, roughness: 0.3 }), -0.14, 0.16, 0.211, { cast: false });
  for (const [x, z] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) a(cyl(0.02, 0.022, 0.012, 12), MAT.rubber, x, -0.004, z);
  // 进纸架：-x 侧斜架 + 一叠空白纸
  a(rbox(0.14, 0.008, 0.3, 0.003), MAT.chrome, -0.29, 0.32, 0, { rz: 0.5 }); a(box(0.12, 0.03, 0.26), MAT.paperBlock, -0.29, 0.335, 0, { rz: 0.5 });
  return g;
}

export async function dressSets({ renderer, scene, SC, msg }) {
  const MAT = await materials();
  const L = SC.TL.layout, N = SC.named, R = SC.R;
  // ---- 灯：点光源柔和（不投影、平方衰减）；太阳是唯一投影的硬光源，阴影用软 PCF
  const LG = new THREE.Group(); LG.name = 'lights'; scene.add(LG);
  const pts = [];
  const lights = { point: (name, x, y, z, col, k, dist, set) => { const l = new THREE.PointLight(col, k * 6, dist, 2); l.position.set(x, y, z); l.name = name; l.userData.set = set; l.userData.k = k * 6; LG.add(l); pts.push(l); return l; },
    spot: (name, x, y, z, tx, ty, tz, col, k, ang, set) => { const l = new THREE.SpotLight(col, k * 6, 0, ang, 0.85, 2); l.position.set(x, y, z); l.target.position.set(tx, ty, tz); l.name = name; l.userData.set = set; LG.add(l, l.target); pts.push(l); return l; } };
  const sun = new THREE.DirectionalLight('#ffd6a0', 5.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.02; sun.shadow.radius = 6;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#8f9fd6', '#6a5040', 0.55); scene.add(hemi);
  // ---- 隐藏预演体块（只藏静态布景，会动的道具留着换皮）
  const HIDE = /^(t_floor|t_ceiling|t_wall|t_window$|t_winBar|t_lamp|t_lampCord|t_winPatch|t_shaft|t_table|t_tableLeg|t_vaultSign|t_facade|v_|desk$|deskBody|deskLamp|deskLampBulb|bin$|bankLedge|printerBody|printerSlot|vaultDoor|b_floor|b_ceiling|b_wall|b_window|b_winBar|b_door$|b_lamp|b_winPatch|b_shaft|b_facade|counter$|counterTop|boardFrame|spotLamp|rack_|tvBezel|k_|pedestal|ground$|walk|skyDome$|alley|drainGrate|fireBoxBody|potPlant|plantLeaves)/;
  const hidden = []; for (const [n, o] of Object.entries(N)) if (HIDE.test(n)) { o.visible = false; o.userData.keepHidden = true; hidden.push(n); }
  R.vaultPivot.children.forEach(c => { if (c.geometry && c.geometry.type === 'TorusGeometry') c.visible = false; });
  // ---- 国库
  msg('精细场景：国库'); const TR = buildTreasury(MAT, L, lights); scene.add(TR.g);
  TR.vaultDoor.position.set(L.treasury.vault.r, L.treasury.vault.y, -0.2); R.vaultPivot.add(TR.vaultDoor);
  R.printer.add(printerDetail(MAT));
  msg('精细场景：街道'); const ST = buildStreet(MAT, L, lights); scene.add(ST.g);
  msg('精细场景：面包店'); const BK = buildBakery(MAT, L, lights); scene.add(BK.g); R.bDoor.add(BK.door);
  msg('精细场景：央行大厅'); const KB = buildBank(MAT, L, lights); scene.add(KB.g);
  // 面包：预演的方块换成有割口的长面包（底面贴台面）
  const loaf = P.breadGeo('loaf'); loaf.translate(0, -0.024, 0); R.breads.forEach((b, i) => { b.geometry = loaf; b.material = i % 2 ? MAT.crust : MAT.crustDark; });
  // 霓虹 $ 挂进橱窗里（预演里在墙里面）；国旗挂在门边外墙上，加一根横杆
  R.neon.position.set(3.12, 1.95, 1.85); R.neon.scale.setScalar(0.85);
  R.flag.position.set(2.42, 2.75, -1.6); { const pole = mesh(cyl(0.012, 0.012, 0.75, 10), MAT.brass, 2.42, 2.97, -1.6, { rx: Math.PI / 2 }); pole.name = 'flagPole'; ST.g.add(pole); }
  // 写出黑板框、写到墙上的数字（Chris 11-29：要真实，不许字被切掉一半）
  // 墙上一块透明画布：z -2.2…0.05（黑板左边到挂历下面）、y 0.9…2.6；数字从黑板边开始往左下写，一个比一个大，
  // 每个数字整体都在画布里、绕开挂历；粉笔笔触：手写倾斜、笔画边缘不齐、粉末颗粒，写的时候一笔笔出来。
  { const ov = N.boardOverflow, CW = 2048, CH = 1514, PW = 2.3, PH = 1.7, z0 = -2.25, y1 = 2.6;
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g2 = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    ov.geometry = new THREE.BoxGeometry(0.002, PH, PW); ov.position.set(L.bakery.x1 - 0.018, y1 - PH / 2, z0 + PW / 2);
    ov.material = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const px = (z, y) => [(z - z0) / PW * CW, (y1 - y) / PH * CH];
    // 每个数字的位置（世界坐标：中心 z、y、字高 m、倾斜）：$55 紧贴黑板左边，$89 往左下，$144 最大、在挂历下面
    const SLOT = [[-0.3, 2.0, 0.26, -0.06], [-0.78, 1.62, 0.3, 0.05], [-1.86, 1.36, 0.28, -0.04]];   // $144 在挂历左下、墙裙瓷砖上沿之上
    const noise = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const d = g.createImageData(256, 256); let s = 7;
      for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s / 2147483647; d.data[i + 3] = v < 0.12 ? 255 : 0; } g.putImageData(d, 0, 0); return g.createPattern(c, 'repeat'); })();
    let last = null;
    R.setOverflow = (txt) => { if (txt === last) return; last = txt; g2.clearRect(0, 0, CW, CH);
      const words = (txt || '').split(/\s+/).filter(Boolean);
      words.forEach((w, i) => { const sl = SLOT[i]; if (!sl) return; const full = ['$55', '$89', '$144'][i] || w; const [cx, cy] = px(sl[0], sl[1]); const hpx = sl[2] / PH * CH;
        g2.save(); g2.translate(cx, cy); g2.rotate(sl[3]); g2.font = `bold ${hpx * 1.25}px "Comic Sans MS", "Segoe Print", Arial`; g2.textAlign = 'left'; g2.textBaseline = 'middle';
        const fw = g2.measureText(full).width; const x0 = -fw / 2;
        // 手写：每个字符单独画，略微上下、旋转抖一点；没写完的字只画已写的字符
        let x = x0; for (let k = 0; k < w.length; k++) { const ch = w[k], cwid = g2.measureText(ch).width;
          g2.save(); g2.translate(x + cwid / 2, Math.sin(i * 3 + k * 1.7) * hpx * 0.04); g2.rotate(Math.sin(k * 2.3 + i) * 0.05);
          g2.lineJoin = 'round'; g2.strokeStyle = 'rgba(40,50,44,0.45)'; g2.lineWidth = hpx * 0.035; g2.strokeText(ch, -cwid / 2, 0);
          g2.fillStyle = 'rgba(45,56,50,0.9)'; g2.fillText(ch, -cwid / 2, 0); g2.restore(); x += cwid * 0.98; }
        g2.restore(); });
      // 粉笔颗粒：在字上随机抠掉小点（粉笔在灰泥上的干擦感）
      g2.save(); g2.globalCompositeOperation = 'destination-out'; g2.fillStyle = noise; g2.globalAlpha = 0.3; g2.fillRect(0, 0, CW, CH); g2.restore();
      tex.needsUpdate = true; ov.visible = !!txt; }; }
  // 规章本内页（Chris 11-29：字要居中、不许被书脊和页边切掉）：左页 1992 + PROTECT / THE MONEY 两行，按页宽自动缩字号；
  // 写的时候从左到右一笔笔出来（a 变大），擦掉时淡掉（a 变小）
  { const pg = N.rulebookPage, W2 = 1536, H2 = 1024, cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const g = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; pg.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    const fit = (txt, maxW, size, family) => { let s = size; g.font = `bold ${s}px ${family}`; while (g.measureText(txt).width > maxW && s > 10) { s -= 2; g.font = `bold ${s}px ${family}`; } return s; };
    let lastKey = null, prevA = 0, writing = true;
    R.setRule = (txt, a, key, mode) => { if (key === lastKey) return; lastKey = key; writing = mode ? mode === 'write' : a > prevA; prevA = a;
      const L0 = 60, LW = W2 / 2 - 120, R0 = W2 / 2 + 60;
      g.fillStyle = '#efe6cf'; g.fillRect(0, 0, W2, H2);
      const gr = g.createLinearGradient(W2 / 2 - 60, 0, W2 / 2 + 60, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(90,70,40,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(W2 / 2 - 60, 0, 120, H2);   // 书脊阴影
      g.fillStyle = '#3a2e22'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const s1 = fit('CENTRAL BANK CHARTER', LW, 50, 'Georgia'); g.fillText('CENTRAL BANK CHARTER', L0 + LW / 2, 110);
      g.fillStyle = '#7a5a3a'; g.fillRect(L0 + LW * 0.2, 150, LW * 0.6, 4);
      // 右页：条文（细线）+ 页码
      g.fillStyle = '#3a2e22'; const s2 = fit('ARTICLE 3', W2 / 2 - 160, 44, 'Georgia'); g.fillText('ARTICLE 3', R0 + (W2 / 2 - 120) / 2, 110);
      g.fillStyle = 'rgba(40,40,40,0.55)'; for (let k = 0; k < 12; k++) g.fillRect(R0 + 20, 200 + k * 56, (W2 / 2 - 160) * (k % 4 === 3 ? 0.6 : 1), 7);
      g.fillStyle = '#6a5a48'; g.font = '30px Georgia'; g.fillText('3', R0 + (W2 / 2 - 120) / 2, H2 - 60); g.fillText('2', L0 + LW / 2, H2 - 60);
      if (txt) { const ink = '#1b2a6b';
        const lines = [['1992', 150], ['PROTECT', 116], ['THE MONEY', 116]]; const ys = [380, 560, 700];
        g.save(); g.beginPath(); const reveal = writing ? Math.min(1, a) : 1; g.rect(L0, 0, LW * reveal + 2, H2); g.clip();
        g.globalAlpha = writing ? 1 : a; g.fillStyle = ink; g.textAlign = 'center';
        lines.forEach(([t, sz], k) => { const s = fit(t, LW * 0.92, sz, 'Georgia'); g.font = `bold ${s}px Georgia`; g.fillText(t, L0 + LW / 2, ys[k]); });
        g.restore(); }
      tex.needsUpdate = true; }; }
  // 小道具换材质：锁盒、信用卡、购物袋、蛋糕架、规章本封面、纸箱
  R.lockbox.traverse(o => { if (o.isMesh && /lockbox(Body|Lid)/.test(o.name)) o.material = MAT.vaultSteel; });
  if (N.creditCard) N.creditCard.material = new THREE.MeshPhysicalMaterial({ color: 0x1f3f7a, roughness: 0.2, metalness: 0.5, clearcoat: 1 });
  R.bag.material = MAT.paperBag; { R.bag.material = new THREE.MeshBasicMaterial({ visible: false }); const bg = new THREE.Group(); bg.add(mesh(box(0.3, 0.3, 0.14, 2), MAT.paperBag, 0, -0.025, 0)); for (const s of [-1, 1]) bg.add(mesh(box(0.3, 0.06, 0.004, 2), MAT.paperBag, 0, 0.15, s * 0.05, { rx: s * 0.5 })); bg.add(mesh(P.breadGeo('baguette'), MAT.crust, 0.02, 0.2, 0, { rz: 1.2, ry: 0.2 })); R.bag.add(bg); } R.stand.material = MAT.chrome; if (N.tvScreen) { N.tvScreen.material.roughness = 0.6; N.tvScreen.material.emissiveIntensity = 1.0; }
  if (N.rulebook) N.rulebook.material = new THREE.MeshPhysicalMaterial({ color: 0x6b1f22, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#c46a6a') });
  { const c = new THREE.Group(); c.name = 'crateDetail'; const cm = MAT.cardboard;
    c.add(mesh(box(0.9, 0.3, 0.56, 2), cm, 0, 0.15, 0)); for (const [x, y, z, rx, rz, w, d] of [[0, 0.2, 0.36, 2.7, 0, 0.9, 0.25], [0, 0.2, -0.36, -2.7, 0, 0.9, 0.25], [0.53, 0.2, 0, 0, -2.7, 0.25, 0.56], [-0.53, 0.2, 0, 0, 2.7, 0.25, 0.56]]) { const f = mesh(box(w, 0.006, d, 2), cm, x, y, z, { rx, rz }); c.add(f); }   // 箱子放得下整台印钞机（含两边托盘）
    c.add(mesh(box(0.92, 0.05, 0.002, 2), MAT.tape, 0, 0.32, 0.281)); c.add(P.plant(MAT, 0.55).translateX(0.62).translateY(-0.06).translateZ(-0.2)); R.crate.add(c); if (N.fireLabel) N.fireLabel.position.z = 0.284; }   // 绿植放在箱子旁边地上，不和机器挤在一起
  R.btn.material = MAT.chrome.clone(); R.btn.material.color.set('#2f9f4a'); R.btn.material.metalness = 0.2; R.btn.material.roughness = 0.25;
  R.cage.traverse(o => { if (o.isMesh) o.material = MAT.cageSteel; }); R.lock.material = MAT.brass; R.key.material = MAT.brass;
  if (N.bankShutter) { N.bankShutter.material = MAT.vaultSteel; }
  // 钞票：虚构绿色纸币贴图（正面）
  const billM = new THREE.MeshPhysicalMaterial({ map: P.billTex('100'), roughness: 0.75, sheen: 0.3, side: THREE.DoubleSide });
  for (const b of R.bills) b.material = billM;
  // ---- 环境反射（每个场景一张，从场景中央拍立方体图）
  const pm = new THREE.PMREMGenerator(renderer);
  const envAt = (pos) => { const hideChars = Object.values(SC.ppl).map(c => [c.root, c.root.visible]); hideChars.forEach(([r]) => r.visible = false);
    const rt = pm.fromScene(scene, 0.02, 0.1, 200, { position: new THREE.Vector3(...pos), size: 256 }); hideChars.forEach(([r, v]) => r.visible = v); return rt.texture; };
  const SETCFG = {
    treasury: { probe: [-6.5, 1.6, 0.3], box: [-12, 12, -9, 9], exp: 1.0, hemi: ['#8f9fd6', '#5a4636', 0.5], sunK: 6.0, env: 0.55 },
    bakery: { probe: [6, 1.6, 0], box: [-12, 12, -9, 9], exp: 1.0, hemi: ['#9aa8d8', '#6a5040', 0.55], sunK: 5.5, env: 0.55 },
    bank: { probe: [0, 2.5, -34], box: [-9, 9, -45, -23], exp: 0.95, hemi: ['#9aa6d8', '#6c6470', 0.4], sunK: 7.5, env: 0.45 },
    street: { probe: [0, 1.7, 0], box: [-12, 12, -9, 9], exp: 1.0, hemi: ['#9fb6e8', '#7a6a58', 0.9], sunK: 5.0, env: 0.8 },
  };
  const ENV = {};
  // 先按场景把太阳摆好再拍环境图（太阳照进屋里的光斑也进反射）
  const sunFor = (set, dir) => { const c = SETCFG[set], b = c.box, cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, r = Math.max(b[1] - b[0], b[3] - b[2]) * 0.75;
    sun.target.position.set(cx, 0, cz); sun.position.set(cx - dir[0] * 30, -dir[1] * 30, cz - dir[2] * 30);
    const sc = sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 80; sc.updateProjectionMatrix(); sun.intensity = c.sunK;
    hemi.color.set(c.hemi[0]); hemi.groundColor.set(c.hemi[1]); hemi.intensity = c.hemi[2]; };
  const VIS = { treasury: [TR.g, ST.g, BK.g], bakery: [BK.g, ST.g, TR.g], bank: [KB.g], street: [TR.g, BK.g, ST.g] };
  const setVis = set => { for (const gg of [TR.g, ST.g, BK.g, KB.g]) gg.visible = VIS[set].includes(gg); };
  const SUNDIR = { treasury: [0.42, -0.85, -0.32], bakery: [0.42, -0.85, -0.32], bank: [0.2, -0.95, 0.25], street: [0.42, -0.85, -0.32] };   // 街区一个太阳（午后，从西南来）：面包店橱窗进直射光；国库靠灯和窗外反光
  for (const set of ['treasury', 'bakery', 'bank', 'street']) { msg('环境反射：' + set); setVis(set); sunFor(set, SUNDIR[set]); ENV[set] = envAt(SETCFG[set].probe); }
  pm.dispose();
  const TLs = SC.TL;
  let curSet = null;
  const update = (f, t, camera) => {
    const p = camera.position; const set = p.z < -20 ? 'bank' : (p.x > 3.02 && Math.abs(p.z) < 3.05) ? 'bakery' : (p.x < -2.98 && p.z > -7.2 && p.z < 3.05) ? 'treasury' : 'street'; const dir = SUNDIR[set];   // 按相机在哪个房间定（预演的镜头分组不准）
    sunFor(set, dir); scene.environment = ENV[set] || ENV.treasury; scene.environmentIntensity = SETCFG[set].env;
    renderer.toneMappingExposure = SETCFG[set].exp;
    for (const l of pts) l.visible = set === 'bank' ? l.userData.set === 'bank' : l.userData.set !== 'bank';
    for (const n of hidden) N[n].visible = false;
    // 推拉窗扇跟着预演里的窗
    TR.sash.position.y = N.t_window.position.y - (L.treasury.window.y0 + L.treasury.window.y1) / 2;
    setVis(set);
    curSet = set;
  };
  return { update, MAT, sun, hemi, lights: pts, ENV, SUNDIR, cur: () => curSet };
}
