/* ================================================================== MASTERY CAMOS REMADE (1.2.126, the owner sent 3 pictures)
   The three weapon-grind rewards get new looks (same ids, same unlock rules):
   GOLD    polished yellow gold: mirror-like metal with soft brushing, darker recesses and hand-engraved scrollwork.
   DIAMOND a gold body paved with thousands of tiny cut crystals: white/silver stones with a few pale rainbow ones, each lit
           brighter on one side, thin dark gaps, and sparkles that twinkle.
   NOVA    the final mastery: glossy black-blue with flowing purple and blue swirls (domain-warped noise), the brightest
           veins glow and slowly drift.
   cosmPaint is wrapped for the three new pattern types; the material settings are put on after gfxfix.js's camo pass
   (this file loads after it), so gold keeps its shine. */
/* 1.2.137 (owner: "make diamond, nova and gold more shiny"): lower roughness, stronger reflections (env), a clear top coat (cc =
   clearcoat roughness, ccs = its strength: a full coat reflects the sky white at the side-on angle you see the gun from),
   more diamond sparkles and a brighter gold highlight. */
const MASTERY = {
  g_gold: { g: { t: 'mgold', c: [0xf6bc30, 0x9a6410, 0xfff0b0] }, m: { rough: 0.14, metal: 0.82 }, env: 1.35 },
  g_diamond: { g: { t: 'mpave', c: [0xc4ccd8, 0xffffff, 0xe7b84a] }, m: { rough: 0.05, metal: 0.7, anim: 'twinkle', emis: 3.0 }, env: 1.1, cc: 0.03, ccs: 0.35 },
  g_nova: { g: { t: 'mswirl', c: [0x120c40, 0x2638c8, 0x8a2ee6, 0xd8a8ff] }, m: { rough: 0.16, metal: 0.5, anim: 'scroll', emis: 2.7 }, env: 0.6, cc: 0.04, ccs: 0.3 },
};
for (const id in MASTERY) { const c = COS[id]; if (c) { c.g = MASTERY[id].g; c.m = MASTERY[id].m; } }

function mastPaint(c, N) {
  const g = c.g, R = makeRng(strHash(c.id + 'm2')), C = (g.c || []).map(hx3), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const cl = v => Math.max(0, Math.min(1, v)); let fn;
  if (g.t === 'mgold') {
    const br = tileNoise(3, R, 140), lo = fbmT(R, 2, 3), sc = fbmT(R, 3, 2), pa = fbmT(R, 2, 2);
    fn = (u, v) => {
      let k = 0.9 + br(u, v) * 0.1 + (lo(u, v) - 0.5) * 0.5;                              // brushing + broad polish
      k += Math.pow(0.5 + 0.5 * Math.sin((v * 2 + lo(u, v) * 0.9) * Math.PI * 2), 8) * 0.3;   // a bright polished band
      let col = mix(C[1], C[0], cl(k - 0.2)); if (k > 1.0) col = mix(col, C[2], cl((k - 1.0) * 2.2));
      // scrollwork in panels: smooth curling grooves, dark in the cut with a bright lip
      if (pa(u, v) > 0.52) { const t = Math.abs(Math.sin((u * 3 + sc(u, v) * 2.2) * Math.PI * 2 + Math.sin((v * 3 + sc(u, v)) * Math.PI * 2) * 1.6));
        if (t < 0.14) col = mix(col, [96, 56, 10], 0.7 * (1 - t / 0.14)); else if (t < 0.24) col = mix(col, C[2], 0.5 * (1 - (t - 0.14) / 0.1)); }
      return [col[0], col[1], col[2], 0];
    };
  } else if (g.t === 'mpave') {   // crushed crystals: a jittered grid of stones (irregular cells), 3 faces each, thin dark seams
    const n = 40, pts = new Float32Array(n * n * 6), tint = [[255, 255, 255], [170, 215, 255], [255, 185, 230], [185, 255, 215], [255, 234, 165]];
    for (let i = 0; i < n * n; i++) { pts[i * 6] = 0.15 + R() * 0.7; pts[i * 6 + 1] = 0.15 + R() * 0.7; pts[i * 6 + 2] = 0.55 + R() * 0.45; pts[i * 6 + 3] = R() < 0.25 ? 1 + ((R() * 4) | 0) : 0; pts[i * 6 + 4] = R() < 0.2 ? 0.6 + R() * 0.4 : 0; pts[i * 6 + 5] = R() * Math.PI * 2; }
    fn = (u, v) => {
      const X = u * n, Y = v * n, gx = Math.floor(X), gy = Math.floor(Y); let d1 = 9, d2 = 9, bi = 0, bdx = 0, bdy = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const cx = ((gx + ox) % n + n) % n, cy = ((gy + oy) % n + n) % n, i = (cy * n + cx) * 6, px = gx + ox + pts[i], py = gy + oy + pts[i + 1], dx = X - px, dy = Y - py, d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; bi = i; bdx = dx; bdy = dy; } else if (d < d2) d2 = d; }
      if (Math.sqrt(d2) - Math.sqrt(d1) < 0.07) return [55, 58, 66, 0];                   // seam
      const face = Math.floor(((Math.atan2(bdy, bdx) + pts[bi + 5]) / (Math.PI * 2 / 3) % 3 + 3) % 3), lit = [1.15, 0.85, 0.55][face];
      let col = mix(C[0], C[1], cl(pts[bi + 2] * lit - 0.2)); if (d1 < 0.02) col = mix(col, [255, 255, 255], 0.6);
      if (pts[bi + 3]) col = mix(col, tint[pts[bi + 3]], 0.55);
      const k = 0.62 + lit * 0.38; return [Math.min(255, col[0] * k), Math.min(255, col[1] * k), Math.min(255, col[2] * k), pts[bi + 4] && face === 0 ? pts[bi + 4] : 0];
    };
  } else {   // mswirl
    const a = fbmT(R, 2, 4), b = fbmT(R, 2, 4), w = fbmT(R, 3, 4);
    fn = (u, v) => {
      const qx = a(u, v), qy = b(u, v), t = w((u + qx * 0.9) % 1, (v + qy * 0.9) % 1);       // swirled noise
      const s = 0.5 + 0.5 * Math.sin((t * 5 + qx * 2) * Math.PI * 2), ridge = Math.pow(1 - Math.abs(s * 2 - 1), 6);
      let col = mix(C[0], C[1], cl(s)); col = mix(col, C[2], cl((qy - 0.4) * 2.6) * cl(s * 1.3));
      const glow = cl(ridge * (0.3 + qx)); col = mix(col, C[3], glow * 0.6);
      return [col[0], col[1], col[2], glow > 0.5 ? glow * 0.7 : 0];
    };
  }
  const cc = document.createElement('canvas'); cc.width = cc.height = N;
  const cx = cc.getContext('2d'), img = cx.createImageData(N, N), em = new Float32Array(N * N); let any = false;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = fn(x / N, y / N), i = (y * N + x) * 4; img.data[i] = r[0]; img.data[i + 1] = r[1]; img.data[i + 2] = r[2]; img.data[i + 3] = 255; if (r[3] > 0) { em[y * N + x] = Math.min(1, r[3]); any = true; } }
  cx.putImageData(img, 0, 0);
  let ec = null; if (any) { ec = document.createElement('canvas'); ec.width = ec.height = N; const ex = ec.getContext('2d'), ei = ex.createImageData(N, N); for (let i = 0; i < N * N; i++) { const k = em[i]; ei.data[i * 4] = img.data[i * 4] * k; ei.data[i * 4 + 1] = img.data[i * 4 + 1] * k; ei.data[i * 4 + 2] = img.data[i * 4 + 2] * k; ei.data[i * 4 + 3] = 255; } ex.putImageData(ei, 0, 0); }
  return { cc, ec };
}
{ const _mp = cosmPaint; cosmPaint = function (c, N) { return c && c.g && /^m(gold|pave|swirl)$/.test(c.g.t) ? mastPaint(c, N) : _mp.apply(this, arguments); }; }
// 1.2.137: the camo materials are MeshStandardMaterial (no clear coat): turn one into a MeshPhysicalMaterial with a glassy top coat
// (same maps and shader patches; the COS_ANIM entry follows it). sprout.js uses it too.
function cosmPhys(id, m, ccRough, ccs) { ccs = ccs == null ? 1 : ccs; if (!m || m.isMeshPhysicalMaterial) { if (m) { m.clearcoat = ccs; m.clearcoatRoughness = ccRough; } return m; }
  const p = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(p, m); p.defines = { STANDARD: '', PHYSICAL: '' };
  p.clearcoat = ccs; p.clearcoatRoughness = ccRough; p.onBeforeCompile = m.onBeforeCompile; p.customProgramCacheKey = m.customProgramCacheKey; p.userData = Object.assign({}, m.userData);
  for (const a of COS_ANIM) if (a.mat === m) a.mat = p; COS_MAT[id] = p; m.dispose(); return p; }
{ const _mm = cosmMat; cosmMat = function (id) { const had = !!COS_MAT[id]; let m = _mm.apply(this, arguments); const M = MASTERY[id]; if (M && m && !had) { m.envMapIntensity = M.env;
  // the edge sheen (pbr.js addFresnel) is a white-blue rim: on these it takes the camo's own colour, so gold stays gold side-on
  const prev = m.onBeforeCompile; m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('vec3(0.55, 0.66, 0.82) * fr', 'mix(vec3(0.55, 0.66, 0.82), diffuseColor.rgb, 0.9) * fr * 0.6'); };
  if (M.gloss && 0) { const p2 = m.onBeforeCompile; m.onBeforeCompile = function (sh, r) { p2.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>',
    '{ vec3 nn = normalize(normal), vv = normalize(vViewPosition); float ct = 1.0 - clamp(dot(nn, vv), 0.0, 1.0); gl_FragColor.rgb += mix(vec3(0.55, 0.4, 1.0), vec3(1.0), 0.35) * pow(ct, 3.0) * 0.2; }\n#include <tonemapping_fragment>'); }; }
  m.customProgramCacheKey = () => 'mast' + id; if (M.cc != null) m = cosmPhys(id, m, M.cc, M.ccs); m.needsUpdate = true; }
  return m; }; }
// anything painted before this file ran (menu card, swatches) is drawn again with the new look
for (const id in MASTERY) { for (const k of Object.keys(COS_TEX)) if (k.startsWith(id + '@')) delete COS_TEX[k]; delete COS_MAT[id]; }
