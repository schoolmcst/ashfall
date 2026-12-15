/* ================================================================== 1.2.197 GUN MARKINGS
   Blender (hq/hqlib.py place_marks) finds flat spots on every detailed gun: a maker stamp on each side of the receiver, selector
   letters over the grip, a serial number, round-count marks on the magazine and the calibre on the barrel. Here the text is drawn
   on small canvases and projected onto the gun's own triangles at those spots (a decal mesh that follows its part: the mag one
   leaves with the mag on a reload). Engraved letters are dark with a lit lower lip; selector letters are white paint.
   Made-up maker names only. window.GMK_OFF = no markings; window.GMK_GET. */
const GMK = { tex: {}, n: 0, on: true };
function gmkCal(def) {
  const m = /(^|\s)(\.?\d[\d.×,]*)(\s?mm|\s?ACP|\s?AE|\s?BMG|\s?NATO|\s?Magnum|-gauge|\s?gauge)?/.exec(def.desc || '');
  if (!m) return '';
  const n = m[2].replace(/[.,]$/, ''), u = (m[3] || '').trim().replace(/^-/, '');
  return n + (u === 'gauge' ? ' GA' : u ? ' ' + u.toUpperCase().replace('MAGNUM', 'MAG') : '');
}
function gmkHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// a leaf mark (5 blades) for the maker stamp
function gmkLeaf(c, x, y, r) {
  c.save(); c.translate(x, y);
  for (let i = -2; i <= 2; i++) { c.save(); c.rotate(i * 0.55); const L = r * (1 - Math.abs(i) * 0.2);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.28, -L * 0.5, 0, -L); c.quadraticCurveTo(-L * 0.28, -L * 0.5, 0, 0); c.fill(); c.restore(); }
  c.fillRect(-r * 0.04, 0, r * 0.08, r * 0.3); c.restore();
}
// engraved text: lit lower lip, dark cut
function gmkCut(c, fn) {
  c.save(); c.fillStyle = 'rgba(255,255,250,0.32)'; c.strokeStyle = c.fillStyle; c.translate(0, 1.6); fn(); c.restore();
  c.save(); c.fillStyle = 'rgba(6,6,6,0.9)'; c.strokeStyle = c.fillStyle; fn(); c.restore();
}
function gmkPaint(c, fn) {
  c.save(); c.fillStyle = 'rgba(10,10,10,0.6)'; c.strokeStyle = c.fillStyle; c.translate(0.8, 1.2); fn(); c.restore();
  c.save(); c.fillStyle = 'rgba(236,234,222,0.96)'; c.strokeStyle = c.fillStyle; fn(); c.restore();
}
function gmkCanvas(def, kind, w, h) {
  const ppm = Math.min(9000, 520 / Math.max(w, h)), W = Math.max(16, Math.round(w * ppm)), H = Math.max(16, Math.round(h * ppm));
  const cv = document.createElement('canvas'); cv.width = W + 8; cv.height = H + 8;   // 4 px clear border: clamp-to-edge stays see-through
  const c = cv.getContext('2d'); c.translate(4, 4); c.textBaseline = 'middle'; c.lineCap = 'round';
  const F = (px, b) => (b ? '700 ' : '600 ') + Math.max(6, Math.round(px)) + 'px "Arial Narrow", Arial, sans-serif';
  const cal = gmkCal(def), name = String(def.name || def.id).toUpperCase(), cat = def.cat;
  const fit = (t, px, maxW, b) => { c.font = F(px, b); const m = c.measureText(t).width; if (m > maxW) { px *= maxW / m; c.font = F(px, b); } return px; };
  if (kind === 'stamp' || kind === 'stampR') {
    const l1 = kind === 'stamp' ? 'ASHFALL ARMS' : 'STASH VALLEY WORKS', l2 = kind === 'stamp' ? name + (cal ? '  ·  ' + cal : '') : (cal ? 'CAL ' + cal + '  ·  ' : '') + 'BATCH 420';
    const lx = kind === 'stamp' ? H * 0.66 : 0;
    gmkCut(c, () => {
      if (kind === 'stamp') gmkLeaf(c, H * 0.3, H * 0.66, H * 0.5);
      const p1 = fit(l1, H * 0.42, W - lx - 2, 1); c.font = F(p1, 1); c.fillText(l1, lx, H * 0.3);
      const p2 = fit(l2, H * 0.3, W - lx - 2, 0); c.font = F(p2, 0); c.fillText(l2, lx, H * 0.76);
    });
  } else if (kind === 'serial') {
    const t = 'SN AF' + String(gmkHash(def.id) % 1000000).padStart(6, '0');
    gmkCut(c, () => { fit(t, H * 0.85, W - 2, 0); c.fillText(t, 0, H * 0.52); });
  } else if (kind === 'brl') {
    const t = (cal || name) + (cat === 'sg' ? '  ·  3 IN CHAMBER' : '  ·  CHROME LINED');
    gmkCut(c, () => { fit(t, H * 0.85, W - 2, 0); c.fillText(t, 0, H * 0.52); });
  } else if (kind === 'sel') {
    const ws = def.auto ? ['SAFE', 'SEMI', 'AUTO'] : ['SAFE', 'FIRE'];
    gmkPaint(c, () => {
      const cx = H * 0.18, cy = H * 0.5, R = H * 0.42;
      c.lineWidth = Math.max(1, H * 0.035); c.beginPath(); c.arc(cx, cy, R * 0.28, 0, Math.PI * 2); c.stroke();
      ws.forEach((t, i) => { const a = (i - (ws.length - 1) / 2) * 0.62, px = fit(t, H * 0.24, W - cx - R - 4, 1);
        c.font = F(px, 1); const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        c.beginPath(); c.arc(cx + Math.cos(a) * R * 0.62, cy + Math.sin(a) * R * 0.62, H * 0.035, 0, Math.PI * 2); c.fill();
        c.fillText(t, x + 2, y); });
    });
  } else if (kind === 'mag') {
    const n = def.mag || 30, step = n >= 60 ? 20 : n >= 25 ? 10 : n >= 12 ? 5 : 2, marks = [];
    for (let k = step; k <= n; k += step) marks.push(k);
    gmkCut(c, () => {
      const t = n + ' RD', px = fit(t, W * 0.42, W - 2, 1); c.save(); c.translate(W * 0.5, H * 0.08); c.font = F(px, 1); c.textAlign = 'center'; c.fillText(t, 0, 0); c.restore();
      c.lineWidth = Math.max(1, W * 0.05);
      marks.forEach(k => { const y = H * (0.2 + 0.74 * (1 - k / n));
        c.beginPath(); c.moveTo(W * 0.08, y); c.lineTo(W * 0.32, y); c.stroke();
        c.font = F(W * 0.3, 0); c.fillText(String(k), W * 0.4, y); });
    });
  }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.encoding = THREE.sRGBEncoding;
  return { tex: t, padU: 4 / cv.width, padV: 4 / cv.height };
}
// project onto the part's own triangles: every triangle facing the side, on the surface, overlapping the box
function gmkGeo(grp, mk) {
  const [kind, mx, my, mz, side, w, h] = mk, P = [], N = [], U = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c3 = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const y0 = my - h / 2, y1 = my + h / 2, z0 = mz - w / 2, z1 = mz + w / 2, tol = Math.max(0.004, h * 0.25);
  for (const m of grp.children) {
    if (!m.isMesh || !m.geometry.index || m.userData.gmk) continue;
    const pa = m.geometry.attributes.position, na = m.geometry.attributes.normal, ix = m.geometry.index.array;
    for (let t = 0; t < ix.length; t += 3) {
      const i0 = ix[t], i1 = ix[t + 1], i2 = ix[t + 2];
      a.fromBufferAttribute(pa, i0); b.fromBufferAttribute(pa, i1); c3.fromBufferAttribute(pa, i2);
      if (Math.max(a.y, b.y, c3.y) < y0 || Math.min(a.y, b.y, c3.y) > y1 || Math.max(a.z, b.z, c3.z) < z0 || Math.min(a.z, b.z, c3.z) > z1) continue;
      if (Math.abs(a.x - mx) > tol || Math.abs(b.x - mx) > tol || Math.abs(c3.x - mx) > tol) continue;
      e1.subVectors(b, a); e2.subVectors(c3, a); e1.cross(e2); const L = e1.length(); if (L < 1e-12 || e1.x / L * side < 0.5) continue;
      for (const i of [i0, i1, i2]) {
        const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), nx = na.getX(i), ny = na.getY(i), nz = na.getZ(i);
        P.push(x + nx * 0.00012, y + ny * 0.00012, z + nz * 0.00012); N.push(nx, ny, nz);
        U.push((side < 0 ? (z - mz) : (mz - z)) / w + 0.5, (y - my) / h + 0.5);
      }
    }
  }
  if (!P.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeBoundingSphere(); return g;
}
function gmkMat(def, mk) {
  const key = def.id + '|' + mk[0]; let e = GMK.tex[key];
  if (!e) {
    const T = gmkCanvas(def, mk[0], mk[5], mk[6]);
    e = GMK.tex[key] = new THREE.MeshStandardMaterial({ map: T.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      roughness: mk[0] === 'sel' ? 0.6 : 0.82, metalness: mk[0] === 'sel' ? 0 : 0.25, envMapIntensity: 0.6 });
    e.userData.pad = [T.padU, T.padV];
  }
  return e;
}
function gmkAdd(g, def) {
  if (!GMK.on || window.GMK_OFF || !g || !def) return;
  const H = hq2For(def.id); if (!H || !H.mk) return;
  const pistolish = def.cat === 'pi' || def.cat === 'sr' || def.cat === 'sg' || def.cat === 'la';
  for (const mk of H.mk) {
    if (mk[0] === 'sel' && (pistolish || !/ar|smg|lmg|mr/.test(def.cat))) continue;
    const grp = g.getObjectByName((mk[7] || 'body') + '_mesh'); if (!grp) continue;
    const mat = gmkMat(def, mk), [pu, pv] = mat.userData.pad;
    const geo = gmkGeo(grp, mk); if (!geo) continue;
    // the canvas has a clear border: squeeze the uvs into the drawn area
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, pu + uv.getX(i) * (1 - 2 * pu), 1 - (pv + (1 - uv.getY(i)) * (1 - 2 * pv)));
    const m = new THREE.Mesh(geo, mat); m.name = 'mark_' + mk[0]; m.userData.gmk = 1; m.userData.gv2 = 1; m.renderOrder = 2; grp.add(m); GMK.n++;
  }
}
{ const _hqGun = hqGun; hqGun = function (def) { const g = _hqGun(def); try { gmkAdd(g, def); } catch (e) { GMK.err = String(e); } return g; }; }
window.GMK_GET = () => GMK;
