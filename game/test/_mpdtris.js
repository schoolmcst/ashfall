// triangles per material on a map (MAPS=a,b): the 12 heaviest; MPDOFF=1 for the undressed map
module.exports = async p => {
  const ids = (process.env.MAPS || 'ruins_night').split(','), res = {};
  await p.evaluate(() => { window.__A.G.noRender = true; });
  for (const id of ids) res[id] = await p.evaluate(id => { const A = window.__A; A.loadMap(id); const by = {}, nm = new Map(); for (const k in A.MAT) if (A.MAT[k] && A.MAT[k].isMaterial) nm.set(A.MAT[k], k);
    A.scene.traverse(o => { if (!o.isMesh || !o.geometry) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); const k = nm.get(o.material) || (o.material && o.material.name) || '?'; by[k] = (by[k] || 0) + n; });
    return Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => k + ':' + Math.round(n / 1000) + 'k').join(' '); }, id);
  return res;
};
