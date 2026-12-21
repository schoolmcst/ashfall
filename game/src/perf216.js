/* ===== 1.2.216 PERF 3: the living-map details in a few draws (fans, doors, hanging lamps, bottles, cans, papers, flag poles,
   extinguisher tops, radio handles, breakable wall tiles). Neon signs, light shafts and flag cloths stay as they are.
   Every piece used to be its own draw (~100 a frame). Pieces of the same shape and surface are now one InstancedMesh; any box is the
   same unit box stretched, so all door slabs / panels / fan blades share one, and plain colours travel per instance.
   The original objects stay in the scene and game code keeps moving / hiding / breaking them as before: their meshes are only taken off
   the camera's layer, and p216Sync copies what changed into the instances each frame. A piece whose material is swapped (a shot-out
   bulb, a cracked tile) is drawn by itself again until the material comes back.
   Must be before warm214 in build.sh (its load warm-up then builds these shaders too). window.P216_OFF (before a load), P216_GET. */
const P216 = { roots: [], g: [], n: 0, up: 0 };
const P216_BOX = new THREE.BoxGeometry(1, 1, 1);
const _p216M = new THREE.Matrix4(), _p216Z = new THREE.Matrix4().makeScale(0, 0, 0), _p216W = new THREE.Color(1, 1, 1);
function p216GeoKey(g) {
  if (g.type === 'BoxGeometry') { const p = g.parameters; if (p && p.widthSegments === 1 && p.heightSegments === 1 && p.depthSegments === 1) return 'box'; }
  const a = g.attributes.position, n = a.count - 1; let s = 0; for (let i = 0; i < a.count; i++) s += a.getX(i) * 3 + a.getY(i) * 7 + a.getZ(i) * 11;
  return g.type + JSON.stringify(g.parameters || g.uuid) + '|' + s.toFixed(4) + '|' + a.getX(n).toFixed(4) + a.getY(n).toFixed(4) + a.getZ(n).toFixed(4);
}
function p216Plain(m) { return m.type === 'MeshStandardMaterial' && !m.map && !m.normalMap && !m.bumpMap && !m.alphaMap && !m.emissiveMap && !m.roughnessMap && !m.metalnessMap && !m.vertexColors && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile; }
function p216MatKey(m) { return p216Plain(m) ? ['p', m.roughness, m.metalness, m.emissive.getHex(), m.emissiveIntensity, m.side, m.transparent, m.opacity, m.flatShading, m.depthWrite, m.envMapIntensity].join() : m.uuid; }
function p216Mat(m) { const c = m.clone(); if (p216Plain(m)) c.color.setRGB(1, 1, 1);
  if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } return c; }
function p216Drop() { for (const r of P216.roots) for (const l of r.l) l.o.layers.mask = l.lay; for (const g of P216.g) { if (g.im.parent) g.im.parent.remove(g.im); g.im.material.dispose(); if (g.im.geometry !== P216_BOX && g.own) g.im.geometry.dispose(); g.im.dispose(); } P216.roots = []; P216.g = []; P216.n = 0; }
/* fixed: pieces that never cast (small things) or whose shadow is drawn elsewhere (wall tiles: perf215) */
function p216Roots() {
  const R = [], add = (o, skip, noSh) => { if (o && o.parent === scene) R.push({ o, skip, noSh }); };
  for (const f of MPL.fans) add(f.o); for (const h of MPL.hangs) add(h.o); for (const d of MPL.doors) add(d.g); for (const r of MPL.react) add(r.o);
  for (const f of MPL.flags) add(f.m.parent, f.m);
  try { for (const x of P86B.ext) add(x.g, x.b); } catch (e) {} try { for (const r of P87B.radio) add(r.g, r.body); } catch (e) {}
  try { for (const o of BRK.list) if (o && o.kind === 'soft') add(o.g, null, typeof P215 !== 'undefined' && p215On()); } catch (e) {}
  return R;
}
function p216Build() {
  p216Drop(); if (window.P216_OFF || typeof MPL === 'undefined') return;
  const G0 = new Map();
  for (const { o: root, skip, noSh } of p216Roots()) { root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), rec = { o: root, l: [], s: new Float64Array(11).fill(NaN) };
    root.traverse(o => { if (!o.isMesh || o === skip || Array.isArray(o.material) || !o.geometry.attributes.position) return;
      const gk = p216GeoKey(o.geometry), cast = o.castShadow && !noSh, key = [gk, p216MatKey(o.material), cast, o.receiveShadow, o.renderOrder].join('#');
      let q = G0.get(key); if (!q) G0.set(key, q = { k: gk, m: o.material, geo: o.geometry, cast, rec: o.receiveShadow, ro: o.renderOrder, l: [] });
      const l = { o, root: rec, q, m: o.material, inv, lay: o.layers.mask, loc: new THREE.Matrix4(), rz: NaN, vis: null };
      if (gk === 'box') { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); l.fit = new THREE.Matrix4().makeScale(s.x, s.y, s.z).setPosition(c); }
      q.l.push(l); rec.l.push(l); });
    P216.roots.push(rec); }
  for (const q of G0.values()) {
    if (q.l.length < 2) { for (const l of q.l) l.root.l.splice(l.root.l.indexOf(l), 1); continue; }
    const im = q.im = new THREE.InstancedMesh(q.k === 'box' ? P216_BOX : q.geo, p216Mat(q.m), q.l.length), plain = p216Plain(q.m);
    im.castShadow = q.cast; im.receiveShadow = q.rec; im.renderOrder = q.ro; im.frustumCulled = false; im.matrixAutoUpdate = false; im.name = 'p216'; im.userData.p215 = 1; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    q.l.forEach((l, i) => { l.i = i; if (plain) im.setColorAt(i, l.m.color || _p216W); l.o.layers.mask = 0; P216.n++; });
    scene.add(im); worldObjs.push(im); P216.g.push(q);
  }
  P216.roots = P216.roots.filter(r => r.l.length); p216Sync();
}
function p216Sync() {
  for (const r of P216.roots) { const o = r.o, p = o.position, q = o.quaternion, s = r.s, on = o.visible && o.parent === scene ? 1 : 0; let ch = s[7] !== on;
    if (!ch && on) ch = !(Math.abs(s[0] - p.x) < 1e-4 && Math.abs(s[1] - p.y) < 1e-4 && Math.abs(s[2] - p.z) < 1e-4 && Math.abs(s[3] - q.x) < 2e-4 && Math.abs(s[4] - q.y) < 2e-4 && Math.abs(s[5] - q.z) < 2e-4 && Math.abs(s[6] - q.w) < 2e-4 && s[8] === o.scale.x);
    if (ch) { s[0] = p.x; s[1] = p.y; s[2] = p.z; s[3] = q.x; s[4] = q.y; s[5] = q.z; s[6] = q.w; s[7] = on; s[8] = o.scale.x; if (on) o.updateMatrix(); }
    for (const l of r.l) { const lo = l.o, own = lo.material !== l.m, vis = on && lo.visible && !own; if (!ch && vis === l.vis && l.rz === lo.rotation.z) continue;
      if (lo !== o && l.rz !== lo.rotation.z) { lo.updateMatrix(); l.loc.copy(lo.matrix); for (let a = lo.parent; a && a !== o; a = a.parent) { a.updateMatrix(); l.loc.premultiply(a.matrix); } } l.rz = lo.rotation.z;
      if (vis !== l.vis) { l.vis = vis; lo.layers.mask = own ? l.lay : 0; }
      if (vis) { _p216M.copy(o.matrix); if (lo !== o) _p216M.multiply(l.loc); if (l.fit) _p216M.multiply(l.fit); l.q.im.setMatrixAt(l.i, _p216M); } else l.q.im.setMatrixAt(l.i, _p216Z);
      l.q.im.instanceMatrix.needsUpdate = true; P216.up++; } }
}
// cans and papers are loose meshes: optdraw's odScan froze four or more alike into one mesh, and a shot can no longer moved. The mark keeps them out.
{ const _a = mplAdd; mplAdd = function (o) { const r = _a.apply(this, arguments); if (o.isMesh && !o.isInstancedMesh) o.userData.mpl = 1; return r; }; }
{ const _l = loadMap; loadMap = function () { p216Drop(); const r = _l.apply(this, arguments); if (r !== false) try { p216Build(); } catch (e) { p216Drop(); reportError(e); } return r; }; }
{ const _t = tick; tick = function () { const r = _t.apply(this, arguments); try { if (P216.roots.length) p216Sync(); } catch (e) {} return r; }; }
window.P216_GET = () => ({ n: P216.n, groups: P216.g.length, roots: P216.roots.length, up: P216.up, list: P216.g.map(q => q.k.slice(0, 40) + ' x' + q.l.length + (q.cast ? ' cast' : '')) });
