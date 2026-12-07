// every view of each map through the real frame (SHOTS=dir MAPS=a,b TAG=before|after N=views per map): <id>_<i>_<TAG>.jpg
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x', N = +(process.env.N || 4), res = {};
  const ids = process.env.MAPS ? process.env.MAPS.split(',') : await p.evaluate(() => window.__A.MAP_ORDER.filter(id => !window.__A.MAPS[id].hidden));
  await p.evaluate(() => { const h = document.getElementById('hcSplash'); if (h) h.remove(); window.__A.G.noRender = true; });
  for (const id of ids) {
    if (process.env.LAY) await p.evaluate(() => { window.MV_LAY = 1; });
    if (process.env.MPDOFF) await p.evaluate(() => { window.MPD_OFF = 1; });
    const r = await p.evaluate(([id, N]) => { const A = window.__A; try { A.loadMap(id); } catch (e) { return { err: String(e) }; }
      let vs = A.MAPS[id].views || []; const shots = [];
      if (window.MV_LAY) { const L = A.MAPS[id].layout, P = A.MAPS[id].play || [-40, 40, -40, 40], c = [(P[0] + P[1]) / 2, (P[2] + P[3]) / 2], hp = L.hp || [];
        vs = [[P[0] * 0.75, 34, P[3] * 0.95, c[0], 0, c[1]]];
        for (const s of (L.spawn || []).slice(0, 2)) vs.push([s.x, 1.7, s.z, c[0] * 0.5 + s.x * 0.5, 1.2, c[1] * 0.5 + s.z * 0.5 * 0]);
        for (let i = 0; i < hp.length; i++) { const a = hp[i], b = hp[(i + 1) % hp.length]; vs.push([a.x, 1.7, a.z, b.x, 1.2, b.z]); } }
      const st = window.MV_LAY ? 1 : Math.max(1, Math.floor(vs.length / N));
      A.renderer.setSize(960, 540, false); A.camera.aspect = 16 / 9; A.camera.updateProjectionMatrix(); A.S.post = 'high';
      for (let i = 0; i < vs.length && shots.length < N; i += st) { const v = vs[i];
        A.camera.position.set(v[0], v[1] + 0.3, v[2]); A.camera.lookAt(v[3], v[4], v[5]); A.camera.updateMatrixWorld();
        A.renderer.info.reset(); A.renderFrame(); A.renderer.info.reset(); A.renderFrame(); shots.push(A.renderer.domElement.toDataURL('image/jpeg', 0.82)); }
      return { shots, draws: A.renderer.info.render.calls, tris: A.renderer.info.render.triangles, boxes: A.boxes.length, ms: A.MAP_BUILD_MS, dress: (() => { try { return window.GS_EV('typeof MPD_STAT === "undefined" ? null : MPD_STAT')[id] || null; } catch (e) { return null; } })() };
    }, [id, N]);
    if (r.err) { res[id] = r.err; continue; }
    r.shots.forEach((u, i) => fs.writeFileSync(path.join(out, `${id}_${i}_${tag}.jpg`), Buffer.from(u.split(',')[1], 'base64')));
    res[id] = { n: r.shots.length, draws: r.draws, tris: r.tris, boxes: r.boxes, ms: r.ms, dress: r.dress };
  }
  return res;
};
