// EP07 第 6 步：建模和材质的公共函数（纯代码，几何全由代码生成；贴图只用 tex\ 里的 1K CC0 扫描图做细节层）。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TEXROOT = '/threejs/ep07/world/tex/';
const loader = new THREE.TextureLoader();
const texCache = {};
export async function loadTex(name) {
  if (texCache[name]) return texCache[name];
  const get = (k, srgb) => new Promise((res, rej) => loader.load(`${TEXROOT}${name}/${k}.jpg`, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej));
  const [map, normalMap, roughnessMap] = await Promise.all([get('diff', true), get('nor'), get('rough')]);
  return (texCache[name] = { map, normalMap, roughnessMap });
}

// 盒投影 UV：按每个面的法线挑两个轴，UV = 局部坐标（米）× 密度。贴图按真实尺寸铺，不拉伸。
export function boxUV(g, perMeter = 1, off = [0, 0, 0]) {
  g = g.index ? g.toNonIndexed() : g;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + off[0], y = p.getY(i) + off[1], z = p.getZ(i) + off[2], ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v; if (ay >= ax && ay >= az) { u = x; v = z * Math.sign(n.getY(i) || 1); } else if (ax >= az) { u = z * -Math.sign(n.getX(i) || 1); v = y; } else { u = x * Math.sign(n.getZ(i) || 1); v = y; }
    uv[i * 2] = u * perMeter; uv[i * 2 + 1] = v * perMeter;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// 材质：扫描图只做很淡的细节层（WORKFLOW 色彩第 4 条：缎面不是颗粒）。color 定主色，贴图颜色按 detail 混进去。
// o: { tex, scale(每米几张), detail(0–1 扫描颜色权重), rough, rmin/rmax, metal, nrm(法线强度), clear(清漆), sheen, emissive }
export function M(THREE_, o = {}) {
  const m = new (THREE.MeshPhysicalNodeMaterial || THREE.MeshPhysicalMaterial)({ color: new THREE.Color(o.color ?? '#ffffff'), roughness: o.rough ?? 0.5, metalness: o.metal ?? 0,
    clearcoat: o.clear ?? 0, clearcoatRoughness: o.clearRough ?? 0.15, envMapIntensity: o.env ?? 1, side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent, opacity: o.opacity ?? 1, transmission: o.transmission ?? 0, thickness: o.thickness ?? 0, ior: o.ior ?? 1.5,
    sheen: o.sheen ?? 0, sheenColor: new THREE.Color(o.sheenColor ?? '#ffffff'), sheenRoughness: 0.6,
    emissive: new THREE.Color(o.emissive ?? '#000000'), emissiveIntensity: o.ei ?? 1, depthWrite: o.depthWrite ?? true });
  if (o.tex) {
    const t = o.tex; m.userData.tex = o.tex;
    if (o.detail !== 0) { m.map = t.map; m.color.multiplyScalar(1); m.userData.detail = o.detail ?? 0.35; }
    if (o.nrm !== 0) { m.normalMap = t.normalMap; const s = o.nrm ?? 0.6; m.normalScale = new THREE.Vector2(s, s); }
    if (o.rmap !== false) m.roughnessMap = t.roughnessMap;
  }
  if (o.map) m.map = o.map;
  if (o.emissiveMap) m.emissiveMap = o.emissiveMap;
  return m;
}

// 扫描颜色只当细节：把贴图颜色往中灰拉（detail 越小越淡），乘到主色上。用 TSL 改 colorNode。
import { texture, uv, mix, vec3, float, color as tslColor } from 'three/tsl';
export function detailColor(m) {
  if (!m.map || m.userData.detail == null) return m;
  const d = m.userData.detail, base = tslColor(m.color);
  const tx = texture(m.map, uv());
  // 扫描图归一化到平均亮度 ≈ 1，再按 detail 混：1 = 原图花纹满强度，0 = 纯主色
  const avg = m.userData.avg ?? 0.45;
  m.colorNode = base.mul(mix(vec3(1), tx.rgb.div(avg), float(d)));
  m.map = null;
  return m;
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; if (o.name) m.name = o.name;
  return m;
}
// 倒角方块（所有硬边倒角，交接文件十八节第 2 条）。尺寸是米；r 是倒角半径。
export const rbox = (w, h, d, r = 0.01, seg = 2, uvs = 1) => boxUV(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)), uvs);
export const box = (w, h, d, uvs = 1) => boxUV(new THREE.BoxGeometry(w, h, d), uvs);
export const cyl = (rt, rb, h, seg = 24, uvs = 1, open = false) => boxUV(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), uvs);
export const merge = gs => mergeGeometries(gs.map(g => g.index ? g.toNonIndexed() : g), false);
export const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); return g.clone().applyMatrix4(m); };

// 线脚：按截面轮廓（[[外凸, 高], ...]，单位米）沿一条直线挤出，长 len，沿 +X。用于踢脚线、腰线、檐口、门框。
export function moulding(profile, len, uvs = 2) {
  const s = new THREE.Shape(); s.moveTo(0, 0); for (const [a, b] of profile) s.lineTo(a, b); s.lineTo(0, profile[profile.length - 1][1]); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 6 });
  g.rotateY(-Math.PI / 2); g.translate(len / 2, 0, 0);   // 截面在 YZ 平面，外凸朝 +Z（墙外侧朝屋里），沿 X 方向。
  // 11-29 修：原来转 +90° 把线脚翻进了墙里，背面和墙面共面 → 全片线脚、踢脚、门窗套一路 z-fighting 闪烁
  return boxUV(g, uvs);
}
// 圆滑的线脚轮廓（带凹弧、凸弧）
export const PROF = {
  base: [[0.018, 0], [0.018, 0.09], [0.012, 0.1], [0.012, 0.115], [0.006, 0.125]],                       // 踢脚线 12.5 cm
  chair: [[0.01, 0], [0.022, 0.012], [0.024, 0.025], [0.014, 0.035], [0.02, 0.045], [0.006, 0.055]],   // 腰线
  crown: [[0.0, 0], [0.03, 0.02], [0.06, 0.06], [0.08, 0.1], [0.09, 0.11], [0.09, 0.13]],             // 天花线脚
  casing: [[0.012, 0], [0.02, 0.01], [0.02, 0.06], [0.026, 0.07], [0.026, 0.085], [0.008, 0.09]],       // 门窗套
};

// 凸起面板（护墙板、柜门、门扇）：外框 + 斜面 + 中间凸台
export function raisedPanel(w, h, t = 0.022, rail = 0.07) {
  const out = [rbox(w, h, t * 0.6, 0.004).translate(0, 0, t * 0.3)];
  const iw = w - rail * 2, ih = h - rail * 2;
  if (iw > 0.04 && ih > 0.04) {
    const frame = []; const bev = 0.025;
    frame.push(rbox(w, rail, t, 0.004).translate(0, h / 2 - rail / 2, t / 2), rbox(w, rail, t, 0.004).translate(0, -h / 2 + rail / 2, t / 2));
    frame.push(rbox(rail, ih, t, 0.004).translate(-w / 2 + rail / 2, 0, t / 2), rbox(rail, ih, t, 0.004).translate(w / 2 - rail / 2, 0, t / 2));
    const field = rbox(iw - bev * 2, ih - bev * 2, t * 0.9, 0.006, 3).translate(0, 0, t * 0.55);
    out.push(...frame, field);
  }
  return merge(out);
}

// 车削（灯罩、柱子、瓶子、面包）
export const lathe = (pts, seg = 32, uvs = 1) => boxUV(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), uvs);

// 画布贴图
export function canvasTex(w, h, draw, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// 软边光柱：竖直渐变 + 横向羽化（不出现硬边，Chris 11-29）
export function softShaftTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / (w - 1), v = y / (h - 1);
      const side = Math.pow(Math.sin(Math.PI * u), 2.2), along = Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.15)), 1.4) * (0.55 + 0.45 * (1 - v));
      const a = side * along; const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0);
  }, false);
}

export const rand = (s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; })(20261129);
