/* ===== 1.2.215 PERF 2: fewer draw calls (measured in a 6v6 match on spire: ~370 scene + ~290 shadow draws a frame)
   P1 BOT SHADOWS: only a soldier's body ('skin') casts a sun shadow; gun parts, faces, packs, pouches did too (~12 draws a bot
      in the shadow pass, and any of them moving forced the shadow map to redraw).
   P2 RIGID MERGE: the face pieces (stubble, beard, scars, hat, glasses, paint, mask) and the backpack of each soldier are merged
      into one mesh per kind of surface (vertex colours carry the colours): ~7 draws a soldier -> ~2.
   P3 BREAKABLE COVER: each crate / fence / pallet stack is one mesh per material (fences were 7 meshes); breakable wall tiles do
      not cast shadows one by one: each wall panel has one merged shadow piece, rebuilt when a tile breaks or comes back.
   P4 TINY CASTERS: scenery smaller than ~25 cm (bottles, cans, radios, extinguisher handles...) stops casting sun shadows.
   window.P215_OFF = all off (set before a match). window.P215_GET for tests. */
const P215 = { bots: 0, merged: 0, tiny: 0, brk: 0, panels: 0, ck: 0 };
function p215On() { return !window.P215_OFF; }
/* merge the meshes under a rigid group: same material -> one mesh; plain untextured standard materials -> one vertex-coloured mesh per look */
const P215_VC = {};
function p215VcMat(m) { const k = [m.roughness, m.metalness, m.emissive ? m.emissive.getHex() : 0, m.side, m.flatShading ? 1 : 0].join('|');
  return P215_VC[k] || (P215_VC[k] = new THREE.MeshStandardMaterial({ roughness: m.roughness, metalness: m.metalness, emissive: m.emissive ? m.emissive.clone() : 0, side: m.side, flatShading: !!m.flatShading, vertexColors: true })); }
function p215Plain(m) { return m && m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.map && !m.normalMap && !m.alphaMap && !m.emissiveMap && !m.roughnessMap && !m.bumpMap && !m.transparent && !m.onBeforeCompile.toString().includes('shader') && m.opacity === 1 && !m.vertexColors && m.visible; }
function p215Merge(root) {
  if (!root || root.userData.p215m) return 0; root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), groups = new Map(), list = [];
  root.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.visible || Array.isArray(o.material) || o.userData.p215keep || o.children.length) return;
    let p = o.parent; while (p && p !== root) { if (!p.visible) return; p = p.parent; }
    const g = o.geometry; if (!g || !g.attributes.position || !g.attributes.normal || g.morphAttributes.position) return;
    const m = o.material, key = p215Plain(m) ? p215VcMat(m) : m; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(o); list.push(o); });
  let n = 0;
  for (const [mat, ms] of groups) { if (ms.length < 2) continue;
    const vc = !!mat.vertexColors && !ms[0].material.vertexColors; let total = 0, idxN = 0;
    for (const o of ms) { const g = o.geometry; total += g.attributes.position.count; idxN += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), col = vc ? new Float32Array(total * 3) : null, idx = new Uint32Array(idxN);
    let b = 0, ii = 0; const M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const o of ms) { const g = o.geometry, P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, c = o.material.color;
      M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); pos.set([v.x, v.y, v.z], (b + i) * 3);
        v.fromBufferAttribute(Nn, i).applyMatrix3(N).normalize(); nor.set([v.x, v.y, v.z], (b + i) * 3);
        if (U) { uv[(b + i) * 2] = U.getX(i); uv[(b + i) * 2 + 1] = U.getY(i); } if (col) col.set([c.r, c.g, c.b], (b + i) * 3); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[ii++] = g.index.getX(i) + b; else for (let i = 0; i < P.count; i++) idx[ii++] = b + i;
      b += P.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
    const mesh = new THREE.Mesh(out, mat); mesh.castShadow = ms.some(o => o.castShadow); mesh.receiveShadow = ms.some(o => o.receiveShadow); mesh.layers.mask = ms[0].layers.mask;
    mesh.userData.p215 = 1; root.add(mesh); for (const o of ms) { o.visible = false; o.castShadow = false; o.userData.p215h = 1; } n += ms.length - 1; }
  root.userData.p215m = 1; P215.merged += n; return n;
}
/* ---------- P2: soldier faces + packs (after every look change: splApply is wrapped by solplus2/3 before this file) */
if (typeof splApply === 'function') { const _p215Spl = splApply;
  splApply = function (e) { const r = _p215Spl.apply(this, arguments);
    try { if (p215On() && e && !e.isPlayerGhost) { if (e.splG) { e.splG.userData.p215m = 0; p215Merge(e.splG); } if (e.spl3K) { e.spl3K.userData.p215m = 0; p215Merge(e.spl3K); } } } catch (er) {}
    return r; }; }
/* ---------- P1: bot shadows */
function p215BotShadows() {
  for (const e of enemies) { const g = e.group; if (!g || !e.rig) continue; let n = 0; g.traverse(() => n++); if (e.p215n === n) continue; e.p215n = n;
    g.traverse(o => { if (o.isMesh && o.castShadow && !(o.isSkinnedMesh && o.name === 'skin') && !(o.material && o.material.colorWrite === false)) o.castShadow = false; }); P215.bots++; }
}
/* ---------- P3: breakable cover + wall tiles */
function p215Brk() {
  if (typeof BRK === 'undefined' || !BRK.list) return;
  for (const o of BRK.list) { if (!o || !o.g || o.p215 || o.kind === 'soft' || o.kind === 'shield' || o.kind === 'prop' || !o.g.isGroup) continue; o.p215 = 1;
    if (o.g.children.length > 1) { const pos = o.g.position.clone(); P215.brk += p215Merge(o.g); o.g.position.copy(pos); } }
}
const P215_SH = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function p215PanelShadow(pan) {
  if (pan.p215s) { if (pan.p215s.parent) pan.p215s.parent.remove(pan.p215s); pan.p215s.geometry.dispose(); pan.p215s = null; }
  const parts = []; for (const id of pan.ids) { const o = BRK.list[id]; if (!o || o.broken || !o.tile) continue; o.tile.castShadow = false; o.g.updateMatrixWorld(true); parts.push({ g: o.tile.geometry, m: o.tile.matrixWorld.clone() }); }
  if (!parts.length) return; const m = new THREE.Mesh(mergeGeos(parts), P215_SH); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = -1; m.userData.p215 = 1; scene.add(m); pan.p215s = m; P215.panels++;
}
function p215Panels() { if (typeof BRK === 'undefined' || !BRK.list) return; const seen = new Set(); for (const o of BRK.list) if (o && o.kind === 'soft' && o.pan && !seen.has(o.pan)) { seen.add(o.pan); if (o.pan.p215d !== false) { o.pan.p215d = false; p215PanelShadow(o.pan); } } }
function p215PanelDirty(o) { if (o && o.kind === 'soft' && o.pan) o.pan.p215d = true; }
if (typeof brkBreak === 'function') { const _b = brkBreak; brkBreak = function (o) { const r = _b.apply(this, arguments); try { p215PanelDirty(o); } catch (e) {} return r; }; }
if (typeof brkReset === 'function') { const _b = brkReset; brkReset = function () { const r = _b.apply(this, arguments); try { if (BRK.list) for (const o of BRK.list) p215PanelDirty(o); } catch (e) {} return r; }; }
/* ---------- P4: tiny casters */
function p215Tiny() {
  const en = new Set(); for (const e of enemies) if (e.group) en.add(e.group); const v = new THREE.Vector3();
  for (const c of scene.children) { if (en.has(c) || c.userData.p215 || c.userData.isEnemyRoot) continue;
    c.traverse(o => { if (!o.isMesh || !o.castShadow || o.isSkinnedMesh || o.isInstancedMesh || (o.material && o.material.colorWrite === false)) return;
      const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return; if (!g.boundingSphere) g.computeBoundingSphere(); o.getWorldScale(v);
      if (g.boundingSphere.radius * Math.max(v.x, v.y, v.z) < 0.25) { o.castShadow = false; P215.tiny++; } }); }
}
function p215Scan() { if (!p215On()) return; try { p215Brk(); } catch (e) {} try { p215Tiny(); } catch (e) {} try { p215Panels(); } catch (e) {} }
{ const _p215Load = loadMap; loadMap = function () { const r = _p215Load.apply(this, arguments); P215.ck = 2; return r; }; }
{ const _p215Start = startMatch; startMatch = function () { const r = _p215Start.apply(this, arguments); P215.ck = 2; return r; }; }
{ const _p215Tick = tick; tick = function () { const r = _p215Tick.apply(this, arguments);
    try { if (M && p215On()) { if (P215.ck > 0 && --P215.ck === 0) p215Scan(); if (((P215.t = (P215.t || 0) + 1) % 15) === 0) { p215BotShadows(); p215Panels(); } } } catch (e) {}
    return r; }; }
window.P215_GET = () => P215;
