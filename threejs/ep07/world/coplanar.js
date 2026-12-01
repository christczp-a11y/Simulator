(() => { const THREE = window.THREE; const out = []; const B = [];
  for (const n of ['set_treasury', 'set_street', 'set_bakery', 'set_bank']) { const g = window.scene.getObjectByName(n); g.visible = true; g.updateMatrixWorld(true);
    g.traverse(o => { if (!o.isMesh || !o.geometry || o.material?.transparent) return; const b = new THREE.Box3().setFromObject(o); const s = b.getSize(new THREE.Vector3()); if (Math.max(s.x, s.y, s.z) > 30) return; B.push([o, b, n]); }); }
  const E = 0.0015;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const [oa, a] = B[i], [ob, b] = B[j];
    for (const ax of ['x', 'y', 'z']) { const o1 = ax === 'x' ? ['y', 'z'] : ax === 'y' ? ['x', 'z'] : ['x', 'y'];
      const ov = (k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]);
      const area = ov(o1[0]) * ov(o1[1]); if (!(ov(o1[0]) > 0.02 && ov(o1[1]) > 0.02)) continue;
      // 同向面重合：两个盒子的同一侧面（都是 max 或都是 min）在同一平面上
      for (const side of ['min', 'max']) if (Math.abs(a[side][ax] - b[side][ax]) < E) { const sa = a.getSize(new THREE.Vector3())[ax], sb = b.getSize(new THREE.Vector3())[ax]; if (sa < 0.004 || sb < 0.004) continue;
        out.push([B[i][2], oa.parent?.name || '', oa.material?.name || oa.geometry.type, ob.material?.name || ob.geometry.type, ax, side, +a[side][ax].toFixed(3), +area.toFixed(3), [a.min, a.max].map(v => v.toArray().map(x => +x.toFixed(2)))]); } } }
  out.sort((p, q) => q[7] - p[7]); return { n: B.length, count: out.length, top: out.slice(0, 40) }; })()
