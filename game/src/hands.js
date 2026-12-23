/* ================================================================== 1.2.198 HANDS
   The first-person gloves were plain boxes. Same places and sizes (so every grip still lines up), new shapes: rounded palms and
   thumbs, fingers in three joints with creases and taper, knuckle pads, a cuff with a velcro strap, and a fine fabric weave on the
   glove material. window.HND_OFF = the old box hands. */
const HND = { geo: new Map() };
// a box with rounded edges: every vertex pushed out from an inner box by r (exact normals, no seams)
function hndRound(w, h, d, r, sg) {
  const k = w + '|' + h + '|' + d + '|' + r; if (HND.geo.has(k)) return HND.geo.get(k);
  const g = new THREE.BoxGeometry(w, h, d, sg || 4, sg || 4, sg || 4), p = g.attributes.position, n = g.attributes.normal;
  const hx = Math.max(0, w / 2 - r), hy = Math.max(0, h / 2 - r), hz = Math.max(0, d / 2 - r), v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    v.sub(c); if (v.lengthSq() < 1e-14) v.fromBufferAttribute(n, i); v.normalize();
    n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  HND.geo.set(k, g); return g;
}
// HB = the glove's Bx: long thin boxes become 3-joint fingers along their long axis, the rest rounded blocks
function HB(w, h, d) {
  const dims = [w, h, d], L = Math.max(w, h, d), t = Math.min(w, h, d), ax = dims.indexOf(L);
  if (L / t < 2.3 || t > 0.026) return hndRound(w, h, d, Math.min(0.009, t * 0.42), 5);
  const parts = [], fr = [0.4, 0.33, 0.27], gap = 0.0007, use = L - gap * 2; let at = -L / 2;
  fr.forEach((f, i) => {
    const len = use * f, tp = 1 - i * 0.07, ds = dims.map((x, j) => j === ax ? len : x * tp);
    const r = Math.min(ds[0], ds[1], ds[2]) * 0.36, c = [0, 0, 0]; c[ax] = at + len / 2;
    parts.push({ g: hndRound(ds[0], ds[1], ds[2], r, 5), m: new THREE.Matrix4().makeTranslation(c[0], c[1], c[2]) });
    at += len + gap;
  });
  return mergeGeos(parts);
}
const HND_PAD = (x, y, z, w) => Pt(hndRound(w, 0.008, 0.016, 0.0036, 4), VM.glovePad || VM.glove, x, y, z);
function hndCuff(a, b) {   // velcro strap round the glove cuff
  const ax = (a[0] + b[0]) / 2, ay = (a[1] + b[1]) / 2, az = (a[2] + b[2]) / 2, s = tube(a, b, 0.0395, 0.0395, VM.glovePad || VM.glove);
  s.g = new THREE.CylinderGeometry(0.0405, 0.0405, 0.016, 18); s.m.setPosition(ax, ay, az); return s;
}
function hndMats() {
  if (VM.glovePad || !VM.glove) return;
  VM.glovePad = VM.glove.clone(); VM.glovePad.color = VM.glove.color.clone().multiplyScalar(0.55); VM.glovePad.roughness = 0.95; VM.glovePad.envMapIntensity = 0.3; VM.glovePad.onBeforeCompile = VM.glove.onBeforeCompile;
  for (const m of [VM.glove, VM.glovePad]) {
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      try { if (prev) prev.call(this, sh, r); } catch (e) {}
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHp = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 q = vHp * 4200.0; float wv = sin(q.x + sin(q.z * 0.5) * 1.6) * sin(q.z + sin(q.y * 0.5) * 1.6) * 0.5 + 0.5;
            float h = wv * 0.00005; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(h), hy = dFdy(h);
            vec3 r1n = cross(dpy, normal), r2n = cross(normal, dpx); float det = dot(dpx, r1n);
            normal = normalize(abs(det) * normal - sign(det) * (hx * r1n + hy * r2n)); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + (sin(vHp.x * 4200.0) * sin(vHp.z * 4200.0)) * 0.05, 0.3, 1.0);');
    };
    const pk = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => ''; m.customProgramCacheKey = () => pk() + 'hndGlove';
    m.needsUpdate = true;
  }
}
// 1.2.222: one finger / thumb joint from a to b: w wide along the side axis, t thick
function hndSeg(a, b, w, t, side) {
  const A = new THREE.Vector3(...a), Y = new THREE.Vector3(...b).sub(A), L = Y.length(); Y.normalize();
  const Z = new THREE.Vector3(...side), X = new THREE.Vector3().crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y);
  const m = new THREE.Matrix4().makeBasis(X, Y, Z); m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return { g: hndRound(t, L + t * 0.75, w, t * 0.46, 5), mat: VM.glove, m };
}
/* 1.2.222: the support hand is one connected hand in two poses with the same vertices: 0 = on the gun, 1 = closed round a magazine or a
   round. hndCurl(hand, k) blends between them, so away from the gun nothing floats apart. */
const HND_CHAIN = (o, pts) => pts.map(q => [o[0] + q[0], o[1] + q[1], o[2] + q[2]]);
function hndLeft(o, c, S) {   // S: pose {palm [w,h,d,x,y,z], f [[3 points] x 4], fs side axis, th [3 points], pad, arm [a, b], cuff [a, b]}
  const fw = 0.0185, out = [Pt(hndRound(S.palm[0], S.palm[1], S.palm[2], 0.0125, 5), VM.glove, o[0] + S.palm[3], o[1] + S.palm[4], o[2] + S.palm[5])];
  for (const f of S.f) { const q = HND_CHAIN(o, f); out.push(hndSeg(q[0], q[1], fw, 0.0145, S.fs), hndSeg(q[1], q[2], fw * 0.94, 0.0128, S.fs)); }
  const t = HND_CHAIN(o, S.th); out.push(hndSeg(t[0], t[1], 0.025, 0.019, S.ts), hndSeg(t[1], t[2], 0.02, 0.0155, S.ts));
  out.push(Pt(hndRound(S.pad[0], S.pad[1], S.pad[2], 0.0035, 4), VM.glovePad, o[0] + S.pad[3], o[1] + S.pad[4], o[2] + S.pad[5]));
  const a = HND_CHAIN(o, S.arm); out.push(tube(a[0], a[1], 0.034, S.arm[2] || 0.05, VM.sleeve)); const u = HND_CHAIN(o, S.cuff); out.push(hndCuff(u[0], u[1]));
  return out;
}
const hndFingers = (x0, y0, x1, y1, x2, y2, z0, dz) => [0, 1, 2, 3].map(i => { const z = z0 + i * dz, k = i === 3 ? 0.88 : 1; return [[x0, y0, z], [x1, y1, z], [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, z]]; });
const HND_WRAP = { palm: [0.067, 0.045, 0.092, 0, -0.045, 0], f: hndFingers(0.0295, -0.045, 0.039, -0.012, 0.035, 0.015, -0.034, 0.0215), fs: [0, 0, 1], th: [[-0.027, -0.038, 0.026], [-0.039, -0.006, 0.012], [-0.0375, 0.026, -0.012]], ts: [0, 0, 1], pad: [0.008, 0.02, 0.07, 0.031, -0.043, 0], arm: [[-0.02, -0.05, 0.05], [-0.15, -0.25, 0.46]], cuff: [[-0.026, -0.058, 0.064], [-0.034, -0.07, 0.088]] };
const HND_GRAB = Object.assign({}, HND_WRAP, { f: hndFingers(0.0295, -0.045, 0.031, -0.014, 0.0165, 0.009, -0.03, 0.0195), th: [[-0.027, -0.038, 0.026], [-0.034, -0.012, 0.008], [-0.0175, 0.012, -0.008]] });
const HND_PWRAP = { palm: [0.05, 0.075, 0.06, -0.04, -0.062, 0.045], f: [0, 1, 2, 3].map(i => { const y = -0.05 - i * 0.0155, b = i * 0.003; return [[-0.047, y, 0.024 + b], [-0.033, y, -0.006 + b], [-0.008, y, -0.014 + b]]; }), fs: [0, 1, 0], th: [[-0.042, -0.04, 0.036], [-0.034, -0.014, 0.006], [-0.022, -0.009, -0.044]], ts: [0, 1, 0], pad: [0.008, 0.02, 0.05, -0.066, -0.05, 0.043], arm: [[-0.045, -0.07, 0.07], [-0.15, -0.22, 0.46]], cuff: [[-0.05, -0.078, 0.08], [-0.056, -0.087, 0.1]] };
const HND_OFFS = (S, d) => { const q = p => [p[0] + d[0], p[1] + d[1], p[2] + d[2]], b = a => [a[0], a[1], a[2], a[3] + d[0], a[4] + d[1], a[5] + d[2]]; return Object.assign({}, S, { palm: b(S.palm), pad: b(S.pad), f: S.f.map(f => f.map(q)), th: S.th.map(q), arm: S.arm.map(q), cuff: S.cuff.map(q) }); };
function hndFar(S, ext) { if (!ext) return S; const [a, b] = S.arm, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = 1 + ext / L; return Object.assign({}, S, { arm: [a, [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k), 0.05 + 0.016 * (k - 1) / 1] }); }
function hndTwo(o, A, B) {   // the hand as built (pose A) plus the way to pose B
  const h = seg(hndLeft(o, 0, A), 'handL'), hb = seg(hndLeft(o, 1, B), 'b'), ma = [], mb = []; h.traverse(m => { if (m.isMesh) ma.push(m); }); hb.traverse(m => { if (m.isMesh) mb.push(m); });
  ma.forEach((m, i) => { const g0 = m.geometry, g1 = mb[i].geometry, D = {}; for (const n of ['position', 'normal']) { const p = g0.attributes[n].array, q = g1.attributes[n].array, d = new Float32Array(p.length); for (let k = 0; k < p.length; k++) d[k] = q[k] - p[k]; D[n] = d; } HND.d.set(m, D); g1.dispose(); });
  return h;
}
HND.d = new WeakMap(); HND.b = new WeakMap(); HND.k = new WeakMap();
function hndCurl(h, k) {
  k = Math.round(clamp(k, 0, 1) * 40) / 40; if (!h || (HND.k.get(h) || 0) === k) return; HND.k.set(h, k);
  h.traverse(m => { const D = m.isMesh && HND.d.get(m); if (!D) return; const g = m.geometry; let B = HND.b.get(g); if (!B) HND.b.set(g, B = { position: g.attributes.position.array.slice(), normal: g.attributes.normal.array.slice() });
    for (const n of ['position', 'normal']) { const a = g.attributes[n], p = a.array, b = B[n], d = D[n]; for (let i = 0; i < p.length; i++) p[i] = b[i] + d[i] * k; a.needsUpdate = true; } });
}
if (!window.HND_OFF) {
  makeHandR = function (x, y, z) {
    hndMats(); const f = [[0.028, 0.07, 0.022], [0.004, 0.07, 0.022], [-0.02, 0.065, 0.022], [-0.042, 0.055, 0.02]];
    return seg([
      Pt(HB(0.05, 0.075, 0.08), VM.glove, x + 0.03, y, z + 0.015),
      ...f.map(q => Pt(HB(0.012, q[2], q[1]), VM.glove, x - 0.012, y + q[0], z)),
      ...f.map((q, i) => hndSeg([x + 0.02, y + Math.max(-0.032, q[0]), z - 0.02], [x - 0.011, y + q[0], z - q[1] / 2 + 0.003], q[2] * 0.96, 0.013, [0, 1, 0])),   // 1.2.222: the first joint, round the front of the grip
      Pt(HB(0.02, 0.025, 0.07), VM.glove, x + 0.036, y + 0.045, z - 0.01, 0.2),
      HND_PAD(x + 0.03, y + 0.039, z - 0.012, 0.03), HND_PAD(x + 0.03, y + 0.014, z - 0.018, 0.026),
      tube([x + 0.04, y - 0.02, z + 0.04], [x + 0.12, y - 0.2, z + 0.52], 0.034, 0.05, VM.sleeve),
      tube([x + 0.04, y - 0.01, z + 0.04], [x + 0.052, y - 0.03, z + 0.07], 0.036, 0.04, VM.glove),
      hndCuff([x + 0.044, y - 0.016, z + 0.05], [x + 0.05, y - 0.026, z + 0.066]),
    ], 'handR');
  };
  // ext: metres of extra sleeve, for guns whose hand goes far forward (the cut end must stay out of view)
  makeHandL = function (x, y, z, forward, ext) { hndMats(); return hndTwo([x, y, z], hndFar(HND_WRAP, ext), hndFar(HND_GRAB, ext)); };
  pistolLeftHand = function () { hndMats(); return hndTwo([0, 0, 0], HND_PWRAP, HND_OFFS(HND_GRAB, [-0.022, -0.05, 0.04])); };
}
window.HND_GET = () => HND;
