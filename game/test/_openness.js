// how open is each map (MAPS=a,b; default every rotation map): indoor share, mean sightline, long lanes, cover gaps
// indoor = a roof 1.9-9 m over the floor; sight = 16 horizontal rays at eye height (capped 60 m); bare = no >= 1 m cover within 4 m
module.exports = async p => {
  const ids = process.env.MAPS ? process.env.MAPS.split(',') : await p.evaluate(() => { const A = window.__A; return A.MAP_ORDER.filter(id => !A.MAPS[id].hidden); });
  await p.evaluate(() => { window.__A.G.noRender = true; });
  const res = {};
  for (const id of ids) res[id] = await p.evaluate(id => {
    const A = window.__A; A.loadMap(id);
    return window.GS_EV(`(() => {
      const P = PLAYRECT, out = { n: 0, indoor: 0, sight: 0, long: 0, rays: 0, bare: 0, roof: 0 };
      const s0 = MAPS[curMap].layout.spawn[0], c0 = cellOf(s0.z) * NN + cellOf(s0.x), seen = new Uint8Array(NN * NN * NL); { const l0 = Math.max(0, levelAt(c0, s0.y || 0)), q = [c0 * NL + l0]; seen[q[0]] = 1;
        while (q.length) { const k = q.pop(), c = (k / NL) | 0, l = k % NL, cx = c % NN, cz = (c / NN) | 0;
          for (let d = 0; d < 4; d++) { const x = cx + NX[d], z = cz + NZ[d]; if (x < 0 || z < 0 || x >= NN || z >= NN) continue; const c2 = z * NN + x, l2 = stepTo(c2, lvH[c * NL + l], lvS[c * NL + l], NX[d], NZ[d]); if (l2 < 0) continue; const k2 = c2 * NL + l2; if (!seen[k2]) { seen[k2] = 1; q.push(k2); } } } }
      const ray = (ox, oy, oz, dx, dz, max) => { let t = max; for (const b of boxes) { if (b.bot > oy || b.top < oy) continue; let t0 = 0, t1 = t;
          if (Math.abs(dx) < 1e-9) { if (ox < b.minx || ox > b.maxx) continue; } else { let a = (b.minx - ox) / dx, c = (b.maxx - ox) / dx; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); }
          if (Math.abs(dz) < 1e-9) { if (oz < b.minz || oz > b.maxz) continue; } else { let a = (b.minz - oz) / dz, c = (b.maxz - oz) / dz; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); }
          if (t0 <= t1 && t0 < t && t0 > 0.05) t = t0; } return t; };
      for (let x = P[0] + 1; x < P[1]; x += 2.5) for (let z = P[2] + 1; z < P[3]; z += 2.5) {
        const c = cellOf(z) * NN + cellOf(x); if (!lvN[c]) continue;
        for (let l = 0; l < lvN[c]; l++) { const h = lvH[c * NL + l]; if (!seen[c * NL + l]) continue;
          if (boxes.some(b => b.mcv && Math.abs(b.top - h) < 0.05 && x > b.minx && x < b.maxx && z > b.minz && z < b.maxz)) out.roof++;
          out.n++;
          if (boxes.some(b => b.bot > h + 1.9 && b.bot < h + 9 && x > b.minx && x < b.maxx && z > b.minz && z < b.maxz)) out.indoor++;
          if (!boxes.some(b => b.top >= h + 1.0 && b.bot < h + 0.5 && Math.max(b.minx - x, 0, x - b.maxx) ** 2 + Math.max(b.minz - z, 0, z - b.maxz) ** 2 < 16)) out.bare++;
          for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, d = ray(x, h + 1.5, z, Math.cos(a), Math.sin(a), 60); out.sight += d; out.rays++; if (d > 30) out.long++; }
        }
      }
      return { pts: out.n, indoor: Math.round(100 * out.indoor / out.n), sight: +(out.sight / out.rays).toFixed(1), long30: Math.round(100 * out.long / out.rays), bare: Math.round(100 * out.bare / out.n), boxes: boxes.length, roofPts: out.roof };
    })()`);
  }, id);
  return res;
};
