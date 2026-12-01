// 光影和反射升级（11-30，对照 saltline 补的技术；只学做法，全部用 TSL 节点自己写，不搬它的 WebGL onBeforeCompile 代码）。
// index.html 默认调用；URL 带 look=1 就是 EP07 原样，方便出前后对比。
// 每一项对应交接文件第二十二节「光影和反射清单」的一条，开关见 OPT。
import * as THREE from 'three';
import { Fn, float, vec3, vec4, mix, max, min, clamp, smoothstep, abs, sqrt, dot, dFdx, dFdy, normalView, normalViewGeometry, normalWorldGeometry, normalWorld, positionWorld, materialColor,
  materialRoughness, mx_noise_float, reflector, positionViewDirection, pow, uniform } from 'three/tsl';

// ---- L3 材质宏观变化 + 镜面抗闪（每个材质只改一次）
// 学 saltline 的 uSlMacro：大尺度（约 1–3 m）噪声让主色亮度 ±6%、粗糙度 ±0.06 起伏，大面不再是一块均匀的塑料；
// 墙根往上 25 cm 压暗一点（地面和墙交界处的脏，saltline 的 slLow）；
// 几何法线变化大的地方（远处细缝、倒角）粗糙度自动加大，镜面高光不在像素间跳 → 连续帧不闪（Kaplanyan 镜面抗闪）。
export function upgradeMaterials(scene, o = {}) {
  const K = { macroC: o.macroC ?? 0.06, macroR: o.macroR ?? 0.06, grime: o.grime ?? 0.12, specAA: o.specAA ?? true, wear: o.wear ?? 0 };
  const done = new Set(); let n = 0;
  const macro = (s, off) => mx_noise_float(positionWorld.mul(s).add(off));     // 约 -1…1
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
      if (!m || done.has(m) || !m.isNodeMaterial || !(m.isMeshStandardNodeMaterial || m.isMeshPhysicalNodeMaterial)) continue;
      done.add(m);
      if (m.transparent || m.userData.noLook) continue;
      if (m.emissiveIntensity > 0 && m.emissive && m.emissive.getHex() !== 0) continue;   // 发光体不动
      const base = m.colorNode ?? materialColor;
      const n1 = macro(0.45, vec3(3.1, 7.7, 1.3)).mul(0.65).add(macro(1.6, vec3(9.2, 2.4, 5.5)).mul(0.35));
      const vert = float(1).sub(abs(normalWorld.y));                              // 竖面 1，平面 0
      // L15（look 3，12-01，学 LanternTown 的风化层）：墙根返潮的上沿不再是一条直线，按噪声参差（25 ± 10 cm）
      const gh = K.wear ? float(0.25).add(macro(2.2, vec3(1.7, 5.3, 2.9)).mul(0.1)) : float(0.25);
      const grime = vert.mul(smoothstep(gh, 0.0, positionWorld.y)).mul(K.grime);
      let col = base.mul(float(1).add(n1.mul(K.macroC))).mul(float(1).sub(grime));
      // 边角磨损（12-01 试过）：屏幕上按“法线每米转多少”找倒角，实测只抓到头发、电线这种平滑曲面，桌角、机器的倒角抓不到
      // （倒角太窄、法线插值不连续）。要做就得在建模时写进顶点属性（lib.js 的 rbox 记下哪些顶点在倒角上），EP08 搭景时一起做，这里不开。
      const wearM = float(0);
      m.colorNode = col;
      const n2 = macro(0.7, vec3(4.4, 1.9, 8.8));
      let r = clamp(materialRoughness.add(n2.mul(K.macroR)).sub(wearM.mul(0.12)), 0.04, 1);   // 磨过的边更光
      // 用几何法线算（不含法线贴图）：第一版用带法线贴图的法线，大理石地砖的细纹让粗糙度整片被抬高，央行地板上的阳光高光暗了一半（11-30 排除法查出）
      if (K.specAA) { const dx = dFdx(normalViewGeometry), dy = dFdy(normalViewGeometry); const v = min(dot(dx, dx).add(dot(dy, dy)).mul(0.5), 0.06); r = sqrt(r.mul(r).add(v)); }
      m.roughnessNode = r;
      m.needsUpdate = true; n++;
    }
  });
  return n;
}

// ---- L2 橱窗平面反射：玻璃从街上看过去要映出街景（SSR 做不到：玻璃透明、不写深度）
// 反射图半分辨率；玻璃不透明度按菲涅耳从 0.16 升到掠射角约 0.75，反射按同一个菲涅耳加进去。
// 只在相机在玻璃外侧时渲染（ReflectorNode 自带背面跳过），面包店里看出去不花钱。
export function shopWindowReflector(scene, glassMesh, o = {}) {
  const refl = reflector({ resolutionScale: o.res ?? 0.5, bounces: false, generateMipmaps: true });
  const t = refl.target; glassMesh.updateMatrixWorld(true);
  t.position.setFromMatrixPosition(glassMesh.matrixWorld);
  t.quaternion.setFromRotationMatrix(new THREE.Matrix4().extractRotation(glassMesh.matrixWorld));
  t.rotateY(o.faceY ?? -Math.PI / 2);                     // 反射平面法线（本地 +z）转到玻璃朝外那面
  scene.add(t);
  // 倒影单独一层：贴在玻璃外侧 5 mm 的面片，加法混合（倒影是“多出来的光”，不挡后面的东西）。
  // 第一版把倒影写进玻璃自己的 emissive，透明混合会再乘一次不透明度（0.16），倒影只剩 3%，看不见。
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
  const nv = clamp(dot(normalView, positionViewDirection), 0, 1);
  const fres = float(0.04).add(float(0.96).mul(pow(float(1).sub(nv), 5)));
  const k = uniform(o.k ?? 1.0);
  // 真实橱窗白天正面反射约 8–10%（两层玻璃面），掠射角按菲涅耳升到接近全反射
  m.colorNode = refl.level(o.blur ?? 0.6).rgb.mul(fres.mul(0.9).add(0.09)).mul(k);
  m.userData.noLook = true;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); sheet.name = 'shopGlassReflection';
  const bb = new THREE.Box3().setFromObject(glassMesh), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  sheet.scale.set(Math.max(sz.x, sz.z), sz.y, 1); sheet.quaternion.copy(t.quaternion);
  sheet.position.copy(c).add(new THREE.Vector3(0, 0, 0.005).applyQuaternion(t.quaternion));
  sheet.castShadow = sheet.receiveShadow = false; scene.add(sheet);
  t.position.copy(c);
  return { refl, k, sheet };
}

// ---- 每个场景的光影参数（L1 环境强度、L5 体积光、L4 曝光）
export const SETLOOK = {
  treasury: { env: 1.0, rays: 0.0, exp: 1.0 },
  bakery: { env: 1.0, rays: 1.0, exp: 1.0 },
  bank: { env: 0.8, rays: 1.0, exp: 0.95 },
  street: { env: 1.2, rays: 0.0, exp: 1.0 },
};

// ==================== look 3（12-01）====================
// 来源：research\visual_study\REPORT.md（Ricks 13 支片场景研究 + Chris Notion 里 7 个项目源码，逐条核实过）。
// 每项在 index.html 里有开关（noL7…noL14=1），--look 2 回到 look 2。
import { Fn as Fn3, If, ivec2, texture as tex3, textureLoad, vogelDiskSample, interleavedGradientNoise, screenCoordinate, fract } from 'three/tsl';

// L9 发光体真的发光：EP07 的灯罩、灯泡、屏幕、EXIT 牌发光强度 0.3–1.2，乘上颜色后低于 Bloom 门槛 1.15，从来不出光晕。
// 按“发光颜色亮度 × 强度 ≥ target”抬到能出光晕（上限 cap）；带发光贴图的（屏幕、招牌）直接给 target。
// 强度 < 0.3 又没贴图的（绿玻璃瓶之类的微微透光）不动。
export function boostEmissive(scene, o = {}) {
  const T = o.target ?? 2.2, cap = o.cap ?? 6, done = new Set(); let n = 0;
  scene.traverse(obj => { if (!obj.isMesh) return;
    for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
      if (!m || done.has(m) || !m.emissive) continue; done.add(m);
      const e = m.emissive, lum = 0.2126 * e.r + 0.7152 * e.g + 0.0722 * e.b, ei = m.emissiveIntensity ?? 1;
      if (lum <= 0 || (ei < 0.3 && !m.emissiveMap)) continue;
      const want = m.emissiveMap ? T : T / Math.max(lum, 0.05);
      m.emissiveIntensity = Math.min(cap, Math.max(ei, want)); n++;
    } });
  return n;
}

// L12 PCSS：接触处锐、离远变虚的太阳影子（look 2 是固定宽度 PCF，radius 6）。
// 0.187 的阴影图是比较采样器，但 textureLoad 不走采样器，能读原始深度（REPORT 第 5 节，小测试页实测）。
// 做法：12 点找遮挡物（textureLoad）→ 平均遮挡距离 × 太阳角直径换算半影宽度 → 16 点硬件比较做可变半径 PCF。
// 每个受光片元多 28 次取样，按 1660 Ti 估 +2–4 ms/次渲染。
export function pcssFilter(o = {}) {
  const N = o.mapSize ?? 4096;
  const U = { texelW: uniform(0.009), depthR: uniform(79), lightK: uniform(o.lightK ?? 0.012), seed: uniform(0), minR: uniform(o.minR ?? 1.0), maxR: uniform(o.maxR ?? 20) };
  const node = Fn3(({ depthTexture, shadowCoord }) => {
    const phi = fract(interleavedGradientNoise(screenCoordinate.xy).add(U.seed)).mul(6.2831853);
    const z = shadowCoord.z, uv = shadowCoord.xy;
    const sum = float(0).toVar(), cnt = float(0).toVar();
    for (let i = 0; i < 12; i++) {
      const p = ivec2(clamp(uv.mul(N).add(vogelDiskSample(i, 12, phi).mul(U.maxR)), 0, N - 1));
      const d = textureLoad(depthTexture, p).x;
      If(d.lessThan(z.sub(0.0003)), () => { sum.addAssign(d); cnt.addAssign(1); });
    }
    const res = float(1).toVar();
    If(cnt.greaterThan(0.5), () => {
      const distM = z.sub(sum.div(cnt)).mul(U.depthR);                      // 遮挡物到受光面的距离（米）
      const r = clamp(U.minR.add(distM.mul(U.lightK).div(U.texelW)), U.minR, U.maxR);   // 半影半径（阴影图像素）
      let acc = float(0);
      for (let i = 0; i < 16; i++) acc = acc.add(tex3(depthTexture, uv.add(vogelDiskSample(i, 16, phi.add(1.7)).mul(r).div(N))).compare(z));
      res.assign(acc.div(16));
    });
    return res;
  });
  // 每帧按太阳阴影相机的范围更新换算系数；seed 每次子渲染换一下，超采样把取样噪点平均掉
  const update = (sun, frameId) => { const c = sun.shadow.camera; U.texelW.value = (c.right - c.left) / N; U.depthR.value = c.far - c.near; U.seed.value = (frameId * 0.618034) % 1; };
  return { node, update, U };
}

// L14 每间屋先设计光（Ricks：每间屋都有画内的“光的入口”和一块带窗格形状的阳光斑，故事动作放在光斑里）。
// EP07 国库窗朝东、太阳却从西边来，屋里一缕直射光都没有（开头 14 秒最压抑的原因）；面包店的太阳 58° 被雨棚挡住。
// sun：每间屋自己的低太阳（仰角 20–30°，穿窗进来）；noCast：拍这间屋时，窗外挡光的楼不投影（只“作弊”影子，楼照样看得见）。
// hemi：天光和地面反弹光改成近中性（look 2 是蓝紫天 + 棕色地，暗部发浑）。palette：深色大面提亮（Ricks 地面反照率约 0.4，EP07 护墙板 0.07）。
export const LOOK3 = {
  sun: { treasury: [-0.85, -0.40, -0.34], bakery: [0.86, -0.42, -0.29] },
  sunK: { treasury: 13, bakery: 12 },   // 低太阳斜照到地上，单位面积的光只有正午的 40%；屋里又有天光和吊灯，光斑要 12–13 才压得住（Ricks 窗光斑接近过曝）
  noCast: { treasury: ['set_street', 'set_bakery'], bakery: ['set_street', 'set_treasury'] },
  hemi: { treasury: ['#b0bdd4', '#7a7470', 0.6], bakery: ['#b4bfd4', '#7c7470', 0.6], bank: ['#b0bcd6', '#787674', 0.45], street: ['#9fb6e8', '#7f7468', 0.9] },   // 室外天光本来就偏蓝（物理上对），保留；室内只去掉紫和棕
  palette: { tWall: '#8fa6b3', wainscot: '#8c5f3f', walnutBeam: '#86634a', parquet: '#ae7b52', walnut: '#87593a' },
};
export function applyPalette(MAT, pal) { let n = 0; for (const [k, c] of Object.entries(pal)) if (MAT[k]?.color) { MAT[k].color.set(c); n++; } return n; }
// 拍某间屋时让窗外的楼不投影（记住原值，换屋时还原）
export function castSwitch(scene) {
  const saved = new Map(); let curOff = [];
  return (names) => {
    const key = (names || []).join(','); if (key === curOff.join(',')) return; 
    for (const [o, v] of saved) o.castShadow = v; saved.clear();
    for (const nm of names || []) { const g = scene.getObjectByName(nm); g?.traverse(o => { if (o.isMesh) { saved.set(o, o.castShadow); o.castShadow = false; } }); }
    curOff = names || [];
  };
}
// 玻璃不挡阳光：EP07 的窗玻璃（透射材质，不透明度 1）照样投实心影子，国库、面包店的阳光全被窗玻璃挡在外面（12-01 射线查出）。
export function glassNoCast(scene) { let n = 0;
  scene.traverse(o => { if (!o.isMesh || !o.castShadow) return; const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && ((m.transmission ?? 0) > 0.05 || (m.transparent && m.opacity < 0.6) || /glass/i.test(o.name))) { o.castShadow = false; n++; } });
  return n; }
