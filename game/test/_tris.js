// where the triangles go: the heaviest meshes per map (instances counted), whether they cast shadows / can be frustum-culled
module.exports = async p => p.evaluate(maps => { const A = window.__A, out = {}; A.G.noRender = true; A.applyPresetL('ultra');
  for (const id of maps) { A.loadMapL(id); A.tickL(0.016); const L = []; let tot = 0, shTot = 0, shN = 0, n = 0;
    A.scene.traverse(o => { if (!o.isMesh || !o.visible) return; const g = o.geometry; const t = (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 * (o.isInstancedMesh ? o.count : 1); n++; tot += t; if (o.castShadow) { shTot += t; shN++; }
      if (!g.boundingSphere) g.computeBoundingSphere(); L.push([Math.round(t / 1000), o.name || (o.material && (o.material.name || o.material.type)) || '?', o.isInstancedMesh ? 'inst' + o.count : '', o.castShadow ? 'SH' : '', o.frustumCulled ? 'cull' : 'NOCULL', Math.round(g.boundingSphere.radius)]); });
    L.sort((a, b) => b[0] - a[0]); out[id] = { meshes: n, ktris: Math.round(tot / 1000), shadowCasters: shN, shadowKtris: Math.round(shTot / 1000), top: L.slice(0, 14).map(x => x.join(' ')) }; }
  return out; }, (process.env.MAPS || 'docks,town,funfair,stashisle').split(','));
