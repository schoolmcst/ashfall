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
if (!window.HND_OFF) {
  makeHandR = function (x, y, z) {
    hndMats();
    return seg([
      Pt(HB(0.05, 0.075, 0.08), VM.glove, x + 0.03, y, z + 0.015),
      Pt(HB(0.012, 0.022, 0.07), VM.glove, x - 0.012, y + 0.028, z), Pt(HB(0.012, 0.022, 0.07), VM.glove, x - 0.012, y + 0.004, z), Pt(HB(0.012, 0.022, 0.065), VM.glove, x - 0.012, y - 0.02, z), Pt(HB(0.012, 0.02, 0.055), VM.glove, x - 0.012, y - 0.042, z),
      Pt(HB(0.02, 0.025, 0.07), VM.glove, x + 0.036, y + 0.045, z - 0.01, 0.2),
      HND_PAD(x + 0.03, y + 0.039, z - 0.012, 0.03), HND_PAD(x + 0.03, y + 0.014, z - 0.018, 0.026),
      tube([x + 0.04, y - 0.02, z + 0.04], [x + 0.12, y - 0.2, z + 0.52], 0.034, 0.05, VM.sleeve),
      tube([x + 0.04, y - 0.01, z + 0.04], [x + 0.052, y - 0.03, z + 0.07], 0.036, 0.04, VM.glove),
      hndCuff([x + 0.044, y - 0.016, z + 0.05], [x + 0.05, y - 0.026, z + 0.066]),
    ], 'handR');
  };
  makeHandL = function (x, y, z, forward) {
    hndMats();
    return seg([
      Pt(HB(0.065, 0.045, 0.09), VM.glove, x, y - 0.045, z),
      Pt(HB(0.012, 0.03, 0.06), VM.glove, x + 0.036, y + 0.0, z - forward * 0.03), Pt(HB(0.012, 0.03, 0.06), VM.glove, x + 0.036, y + 0.0, z + forward * 0.0), Pt(HB(0.012, 0.028, 0.055), VM.glove, x + 0.036, y + 0.0, z + forward * 0.03),
      Pt(HB(0.022, 0.02, 0.07), VM.glove, x - 0.03, y + 0.03, z + 0.0, 0, 0, 0.3),
      Pt(hndRound(0.008, 0.02, 0.07, 0.0035, 4), VM.glovePad, x + 0.029, y - 0.03, z),
      tube([x - 0.02, y - 0.05, z + 0.05], [x - 0.15, y - 0.25, z + 0.46], 0.034, 0.05, VM.sleeve),
      hndCuff([x - 0.026, y - 0.058, z + 0.064], [x - 0.034, y - 0.07, z + 0.088]),
    ], 'handL');
  };
  pistolLeftHand = function () {
    hndMats();
    return seg([
      Pt(HB(0.05, 0.075, 0.06), VM.glove, -0.04, -0.062, 0.045), Pt(HB(0.012, 0.022, 0.06), VM.glove, 0.0, -0.035, 0.03), Pt(HB(0.012, 0.022, 0.06), VM.glove, 0.0, -0.058, 0.03), Pt(HB(0.012, 0.02, 0.05), VM.glove, 0.0, -0.08, 0.03),
      Pt(HB(0.018, 0.02, 0.07), VM.glove, -0.02, -0.01, -0.03, 0, 0, 0.1),
      tube([-0.045, -0.07, 0.07], [-0.15, -0.22, 0.46], 0.034, 0.05, VM.sleeve),
      hndCuff([-0.05, -0.078, 0.08], [-0.056, -0.087, 0.1]),
    ], 'handL');
  };
}
window.HND_GET = () => HND;
