(() => { const THREE = window.THREE, SC = window.SC, TL = window.TL;
  const groups = ['set_treasury', 'set_street', 'set_bakery', 'set_bank'].map(n => window.scene.getObjectByName(n));
  groups.forEach(g => { g.visible = true; g.updateMatrixWorld(true); });
  const boxes = []; for (const g of groups) g.traverse(o => { if (!o.isMesh || !o.geometry) return; const b = new THREE.Box3().setFromObject(o); const s = b.getSize(new THREE.Vector3()); if (s.x * s.y * s.z < 1e-7 || Math.max(s.x, s.y, s.z) > 25 || /skyDome/.test(o.name)) return; boxes.push([o.name || o.parent?.name || g.name, b, g.name]); });
  const BONES = ['UpperTorso', 'LowerTorso', 'Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'LeftLowerArm', 'RightLowerArm', 'LeftLowerLeg', 'RightLowerLeg'];
  const hits = {}, ground = {}; const v = new THREE.Vector3(), bb = new THREE.Box3();
  for (let f = 0; f < TL.nframes; f += 3) { SC.apply(f);
    for (const [k, c] of Object.entries(SC.ppl)) { if (!c.root.visible) continue;
      for (const bn of BONES) { const b = c.bones[bn]; if (!b) continue; b.getWorldPosition(v);
        for (const [n, box, gname] of boxes) if (box.containsPoint(v)) { const key = `${k}|${bn}|${gname}`; const e = hits[key] || (hits[key] = { f0: f, f1: f, n, at: v.toArray().map(x => +x.toFixed(3)), box: [box.min.toArray().map(x => +x.toFixed(3)), box.max.toArray().map(x => +x.toFixed(3))] }); e.f1 = f; break; } }
      bb.setFromObject(c.root); const g = ground[k] || (ground[k] = { min: 9, max: -9, fmin: 0, fmax: 0 }); if (bb.min.y < g.min) { g.min = bb.min.y; g.fmin = f; } if (bb.min.y > g.max) { g.max = bb.min.y; g.fmax = f; } } }
  return { nboxes: boxes.length, hits, ground }; })()
