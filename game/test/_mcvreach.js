// share of walkable nav cells bots can reach from spawn 0, with and without mapcover.js (MAPS=a,b): nothing may be cut off
module.exports = async p => {
  const ids = process.env.MAPS ? process.env.MAPS.split(',') : await p.evaluate(() => Object.keys(window.GS_EV('MCV_CFG')));
  await p.evaluate(() => { window.__A.G.noRender = true; });
  const res = {};
  for (const id of ids) {
    const one = off => p.evaluate(([id, off]) => { window.MCV_OFF = off ? 1 : 0; window.GS_EV('curMap = null'); window.__A.loadMap(id); return window.GS_EV(`(() => {
      const s = MAPS[curMap].layout.spawn[0], c0 = cellOf(s.z) * NN + cellOf(s.x); let l0 = levelAt(c0, s.y || 0); if (l0 < 0) return 'no spawn cell';
      const seen = new Uint8Array(NN * NN * NL), q = [c0 * NL + l0]; seen[q[0]] = 1; let n = 0, tot = 0;
      for (let c = 0; c < NN * NN; c++) tot += lvN[c];
      while (q.length) { const k = q.pop(), c = (k / NL) | 0, l = k % NL, cx = c % NN, cz = (c / NN) | 0; n++;
        for (let d = 0; d < 4; d++) { const x = cx + NX[d], z = cz + NZ[d]; if (x < 0 || z < 0 || x >= NN || z >= NN) continue; const c2 = z * NN + x, l2 = stepTo(c2, lvH[c * NL + l], lvS[c * NL + l], NX[d], NZ[d]); if (l2 < 0) continue; const k2 = c2 * NL + l2; if (!seen[k2]) { seen[k2] = 1; q.push(k2); } } }
      if (window.MCV_OFF) { window.__RB = []; for (let k = 0; k < seen.length; k++) if (seen[k]) window.__RB.push(((k / NL) | 0), lvH[k]); return [n, tot, 0, ''] }
      let lost = 0; const ex = []; for (let i = 0; i < window.__RB.length; i += 2) { const c = window.__RB[i], y = window.__RB[i + 1]; let hit = -1; for (let l = 0; l < lvN[c]; l++) if (Math.abs(lvH[c * NL + l] - y) < 0.1) hit = l; if (hit >= 0 && !seen[c * NL + hit]) { lost++; if (ex.length < 4) ex.push([cellPos(c % NN).toFixed(1), cellPos((c / NN) | 0).toFixed(1), y.toFixed(1)].join(',')); } }
      return [n, tot, lost, ex.join(' ')];
    })()`); }, [id, off]);
    const a = await one(1), b = await one(0);
    res[id] = `before ${a[0]}/${a[1]} after ${b[0]}/${b[1]}  CUT OFF ${b[2]} ${b[3]}`;
  }
  await p.evaluate(() => { window.MCV_OFF = 0; });
  return res;
};
