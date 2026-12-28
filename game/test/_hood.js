// pictures of LULLABY LANE (SHOTS=dir, V='[[x,y,z,tx,ty,tz],...]' or VIEWS=1 for the map's own, TAG, EXPR = game-scope code run first)
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'v';
  const r = await p.evaluate(([V, X, id]) => { const A = window.__A; const h = document.getElementById('hcSplash'); if (h) h.remove(); A.G.noRender = true; const errs = []; const oe = console.error; console.error = (...a) => { errs.push(a.join(' ').slice(0, 200)); };
    try { A.loadMap(id); } catch (e) { return { err: String(e) + String(e.stack).split('\n').slice(1, 6).join(' | ').replace(/http\S+\//g, '') }; } let xr = null; if (X) try { xr = window.GS_EV(X); } catch (e) { xr = 'ERR ' + e + String(e.stack).split('\n').slice(1, 5).join('|'); }
    const vs = V ? (V[0] === '=' ? window.GS_EV(V.slice(1)) : JSON.parse(V)) : A.MAPS[id].views, shots = []; A.renderer.setSize(960, 540, false); A.camera.aspect = 16 / 9; A.camera.updateProjectionMatrix(); A.S.post = 'high'; let info = [];
    for (const v of vs) { A.camera.position.set(v[0], v[1], v[2]); window.GS_EV('sky.position.copy(camera.position)'); A.camera.lookAt(v[3], v[4], v[5]); A.camera.updateMatrixWorld(); for (let k = 0; k < 2; k++) { A.renderer.info.reset(); A.renderFrame(); } info.push([A.renderer.info.render.calls, A.renderer.info.render.triangles]); shots.push(A.renderer.domElement.toDataURL('image/jpeg', 0.84)); }
    console.error = oe; return { shots, info, xr, errs: errs.slice(0, 8), boxes: A.boxes.length, ms: A.MAP_BUILD_MS, miss: window.GS_EV("typeof MNS!=='undefined'?JSON.stringify({full:MNS.full}):''") }; }, [process.env.V || '', process.env.EXPR || '', process.env.MAP || 'lullaby']);
  if (r.shots) { r.shots.forEach((u, i) => fs.writeFileSync(path.join(out, `hd_${tag}${i}.jpg`), Buffer.from(u.split(',')[1], 'base64'))); delete r.shots; } return r;
};
