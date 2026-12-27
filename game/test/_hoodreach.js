// can the dead (and you) get everywhere on LULLABY LANE? Points per room, and a picture of what the flood reaches (SHOTS=dir). EXPR runs first (open doors)
const fs = require('fs');
module.exports = async p => {
  const r = await p.evaluate(X => { window.__A.G.noRender = true; window.__A.loadMap('lullaby'); if (X) window.GS_EV(X); return window.GS_EV(`(() => {
    const s = MAPS[curMap].layout.spawn[0], c0 = cellOf(s.z) * NN + cellOf(s.x), l0 = levelAt(c0, s.y || 0); if (l0 < 0) return 'no spawn cell';
    const seen = new Uint8Array(NN * NN * NL), q = [c0 * NL + l0]; seen[q[0]] = 1; let qi = 0;
    while (qi < q.length) { const k = q[qi++], c = (k / NL) | 0, l = k % NL, cx = c % NN, cz = (c / NN) | 0; for (let d = 0; d < 4; d++) { const x = cx + NX[d], z = cz + NZ[d]; if (x < 0 || z < 0 || x >= NN || z >= NN) continue; const c2 = z * NN + x, l2 = stepTo(c2, lvH[k], lvS[k], NX[d], NZ[d]); if (l2 < 0 || !navGap(k, c2 * NL + l2)) continue; const k2 = c2 * NL + l2; if (!seen[k2]) { seen[k2] = 1; q.push(k2); } } }
    const near = (x, z, y) => { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = (cellOf(z) + dz) * NN + cellOf(x) + dx; for (let l = 0; l < lvN[c]; l++) if (Math.abs(lvH[c * NL + l] - y) < 0.5 && seen[c * NL + l]) return 1; } return 0; };
    const P = []; for (const n in HD_H) { const two = n != 1 && n != 4; const pts = two ? { live: [2, 3.8, HD_F], kit: [-2.5, 3, HD_F], back: [-2, 8.6, HD_F], side: [3.4, 9.2, HD_F], upA: [-2.6, 5, HD_U], upB: [2.6, 4.2, HD_U], upC: [-2.4, 9.3, HD_U], upD: [2.6, 9.6, HD_U] } : { live: [-3, 2, HD_F], kit: [3.5, 2, HD_F], back: [-3, 8, HD_F], side: [3, 9, HD_F] }; for (const k in pts) { const [a, d, y] = pts[k], w = hdAt(+n, a, d); if (!near(w.x, w.z, HD_Y + y)) P.push('No.' + n + ' ' + k); } }
    const O = { drain: [0.9, 10, 0], junction: [2, -16, 0], throat: [0, -25, 0], dairy: [4, -30, 0], dairyBack: [-4, -44, 0], cellar2: [18, 29, 0], watch: [20, -15, 0], pipe: [8, -10, 0], crawl: [-6, 7.8, 0], den: [-15, 7.8, 0], gateC: [8, 31, 0], treehouse: [-39, 9, HD_Y + HD_TH], greenhouse: [-36.4, -31, HD_Y], garage: [18, 41.8, HD_Y], yard1: [-34, 28, HD_Y], yard2: [35, 28, HD_Y], yard3: [-34, 4, HD_Y], yard4: [36, 4, HD_Y], yard5: [-36, -20, HD_Y], yard6: [38, -20, HD_Y], green: [0, -20, HD_Y], back7: [-12, -40, HD_Y], back7b: [16, -42, HD_Y] };
    for (const k in O) if (!near(O[k][0], O[k][1], O[k][2])) P.push(k);
    const cv = document.createElement('canvas'), S = 4; cv.width = NN * S * 3; cv.height = NN * S; const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
    for (let c = 0; c < NN * NN; c++) for (let l = 0; l < lvN[c]; l++) { const y = lvH[c * NL + l], b = y < 2.2 ? 0 : y < 5.2 ? 1 : 2; g.fillStyle = seen[c * NL + l] ? (lvS[c * NL + l] ? '#e8c040' : '#3fa860') : '#7a2a2a'; g.fillRect((c % NN) * S + b * NN * S, ((c / NN) | 0) * S, S, S); }
    return { cut: P, n: q.length, img: cv.toDataURL('image/png') }; })()`); }, process.env.EXPR || '');
  if (r.img) { fs.writeFileSync((process.env.SHOTS || '/tmp') + '/hd_reach.png', Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; } return r;
};
