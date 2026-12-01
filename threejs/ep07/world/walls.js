// 墙：一面墙按“开口”切成灰泥块、护墙板、踢脚线、腰线、天花线脚、门窗套。
// 局部坐标：墙沿 +X 从 0 到 L，室内面在 z = 0 朝 +Z，墙厚往 -Z。y 从 0（地面）到 h。
import * as THREE from 'three';
import { rbox, box, moulding, raisedPanel, merge, at, mesh, PROF } from './lib.js';

export function wallRun(MAT, L, h, openings = [], o = {}) {
  const g = new THREE.Group(); const T = o.thick ?? 0.22, hw = o.wainscot ?? 0, base = o.base !== false, crown = o.crown !== false;
  const ops = [...openings].sort((a, b) => a.a - b.a);
  const add = (geo, mat, x, y, z, opt) => { const m = mesh(geo, mat, x, y, z, opt); g.add(m); return m; };
  const plaster = o.plaster ?? MAT.wall, lower = o.lowerMat ?? plaster;
  const pieces = [];   // [x0, x1, y0, y1]
  let x = 0;
  for (const op of ops) { if (op.a > x) pieces.push([x, op.a, 0, h]); if (op.y0 > 0) pieces.push([op.a, op.b, 0, op.y0]); if (op.y1 < h) pieces.push([op.a, op.b, op.y1, h]); x = op.b; }
  if (x < L) pieces.push([x, L, 0, h]);
  for (const [x0, x1, y0, y1] of pieces) {
    // 灰泥（上半）+ 下半（有护墙板时下半也是灰泥打底）
    add(box(x1 - x0, y1 - y0, T, 1), plaster, (x0 + x1) / 2, (y0 + y1) / 2, -T / 2, { cast: true });
    // 瓷砖墙裙（面包店）：灰泥前面贴一层砖，到 tileH 为止，顶上一条圆边压条
    if (o.tileH && y0 < o.tileH) { const yt = Math.min(y1, o.tileH); add(box(x1 - x0, yt - y0, 0.012, 1), o.tileMat, (x0 + x1) / 2, (y0 + yt) / 2, 0.006, { cast: false });
      if (yt === o.tileH) add(rbox(x1 - x0, 0.035, 0.03, 0.012), o.tileCap ?? o.tileMat, (x0 + x1) / 2, o.tileH, 0.012); }
  }
  // 护墙板：凸起面板沿墙排，跳过开口
  if (hw > 0) {
    const segs = []; let s = 0;
    for (const op of ops) { if (op.y0 < hw) { if (op.a > s) segs.push([s, op.a, hw]); s = op.b; } else { if (op.a > s) segs.push([s, op.a, hw]); segs.push([op.a, op.b, Math.min(hw, op.y0)]); s = op.b; } }
    if (s < L) segs.push([s, L, hw]);
    for (const [a, b, top] of segs) { const w = b - a; if (w < 0.08) continue;
      const n = Math.max(1, Math.round(w / (o.panelW ?? 0.6))), pw = w / n, ph = top - 0.16;
      add(box(w, top, 0.012), MAT.wainscot, (a + b) / 2, top / 2, 0.006);
      if (ph > 0.12) for (let i = 0; i < n; i++) add(raisedPanel(pw - 0.05, ph - 0.04, 0.02, 0.05), MAT.wainscot, a + pw * (i + 0.5), 0.13 + (ph) / 2, 0.012);
      add(moulding(PROF.chair, w), MAT.wainscot, (a + b) / 2, top - 0.03, 0.012);
    }
  }
  // 踢脚线（门洞处断开）、天花线脚
  if (base) { let s = 0; for (const op of ops) { if (op.y0 <= 0.01) { if (op.a - s > 0.02) add(moulding(PROF.base, op.a - s), o.baseMat ?? MAT.trim, (s + op.a) / 2, 0, 0.012); s = op.b; } } if (L - s > 0.02) add(moulding(PROF.base, L - s), o.baseMat ?? MAT.trim, (s + L) / 2, 0, 0.012); }
  if (crown) { const c = add(moulding(PROF.crown, L), o.crownMat ?? MAT.trimLight, L / 2, h - 0.13, 0); }
  // 门窗套：两侧 + 顶 + （窗）窗台
  for (const op of ops) { if (op.noCasing) continue; const ow = op.b - op.a, cm = o.casingMat ?? MAT.trim;
    const side = moulding(PROF.casing, op.y1 - op.y0 + 0.09); side.rotateZ(Math.PI / 2);
    add(side.clone(), cm, op.a - 0.045, (op.y0 + op.y1) / 2 + 0.045, 0); const s2 = side.clone(); s2.rotateY(Math.PI); s2.rotateZ(0); add(moulding(PROF.casing, op.y1 - op.y0 + 0.09).rotateZ(-Math.PI / 2), cm, op.b + 0.045, (op.y0 + op.y1) / 2 + 0.045, 0);
    add(moulding(PROF.casing, ow + 0.18), cm, (op.a + op.b) / 2, op.y1, 0);
    add(rbox(ow + 0.04, 0.06, 0.05, 0.008), cm, (op.a + op.b) / 2, op.y1 + 0.12, 0.02);   // 门楣
    if (op.y0 > 0.05) { add(rbox(ow + 0.14, 0.035, T + 0.1, 0.008), o.sillMat ?? MAT.stone, (op.a + op.b) / 2, op.y0 - 0.0175, -T / 2 + 0.05); }
    // 洞口内侧的侧板（门窗洞的深度面）
    add(box(0.02, op.y1 - op.y0, T), cm, op.a + 0.01, (op.y0 + op.y1) / 2, -T / 2); add(box(0.02, op.y1 - op.y0, T), cm, op.b - 0.01, (op.y0 + op.y1) / 2, -T / 2);
    add(box(ow, 0.02, T), cm, (op.a + op.b) / 2, op.y1 - 0.01, -T / 2);
  }
  return g;
}

// 把墙段摆到世界：起点 (x0,z0) → 终点 (x1,z1)，室内在左手边（沿走向看）
export function placeWall(g, x0, z0, x1, z1) {
  const ang = Math.atan2(z1 - z0, x1 - x0); g.position.set(x0, 0, z0); g.rotation.y = -ang; return g;
}

// 天花：灰泥平顶 + 木梁格子（藻井）
export function ceiling(MAT, x0, x1, z0, z1, h, o = {}) {
  const g = new THREE.Group(); const w = x1 - x0, d = z1 - z0;
  const c = mesh(box(w, 0.08, d, 0.5), o.mat ?? MAT.ceiling, (x0 + x1) / 2, h + 0.04, (z0 + z1) / 2, { cast: true }); g.add(c);
  if (o.beams) { const n = o.beams; for (let i = 1; i < n; i++) g.add(mesh(box(0.14, 0.16, d, 1), o.beamMat ?? MAT.beam, x0 + w * i / n, h - 0.08, (z0 + z1) / 2, { cast: false }));
    const m = o.cross ?? 2; for (let i = 1; i < m; i++) g.add(mesh(box(w, 0.1, 0.1, 1), o.beamMat ?? MAT.beam, (x0 + x1) / 2, h - 0.05, z0 + d * i / m, { cast: false })); }
  return g;
}
