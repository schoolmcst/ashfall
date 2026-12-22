/* ================================================================== 1.2.194 REAL GUNS: the detailed Blender guns (hqdata2.js)
   HQ2_BLOB is one gzip of every mesh; it is unpacked once at start (DecompressionStream). Until then, and for bots (HQ2.lod while
   botGunVisual builds), the old meshes in hqdata.js are used. Each vertex carries baked data from Blender (gw = occlusion,
   convex edge, concave edge, 0): gv2Patch adds a surface layer per material - worn bright edges, dirt in the corners,
   occlusion, and fine detail by finish (parkerized grain, brushed steel, stippled polymer, wood grain, rubber) - camos too. */
const HQ2 = { ready: false, buf: null, geo: {}, lod: 0, err: null, mats: {} };
(async () => { try {
  if (typeof HQ2_BLOB === 'undefined' || typeof DecompressionStream === 'undefined') return;
  const bin = Uint8Array.from(atob(HQ2_BLOB), c => c.charCodeAt(0));
  HQ2.buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  HQ2.ready = true;
  try { for (const k in gunCache) delete gunCache[k]; } catch (e) {}
} catch (e) { HQ2.err = String(e); } })();
function hq2For(id) {
  if (!HQ2.ready || HQ2.lod || window.HQ2_OFF || typeof HQ2_INDEX === 'undefined' || !HQ2_INDEX[id]) return null;
  if (HQ2.geo[id]) return HQ2.geo[id];
  const src = HQ2_INDEX[id], B = HQ2.buf, parts = {};
  for (const part in src.parts) { parts[part] = {};
    for (const mk in src.parts[part]) { const [nv, ni, W, op, on, ow, oi] = src.parts[part][mk], geo = new THREE.BufferGeometry();
      const pi = new Int16Array(B, op, nv * 3), p = new Float32Array(nv * 3); for (let k = 0; k < p.length; k++) p[k] = pi[k] / 16000;
      const nn = new Int8Array(B, on, nv * 3), n = new Float32Array(nv * 3); for (let k = 0; k < n.length; k++) n[k] = nn[k] / 127;
      const uv = new Float32Array(nv * 2); for (let i = 0, j = 0; i < p.length; i += 3, j += 2) { uv[j] = p[i + 2] * 4; uv[j + 1] = (p[i + 1] + p[i] * 0.5) * 4; }
      geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setAttribute('gw', new THREE.BufferAttribute(new Uint8Array(B, ow, nv * 4), 4, true));
      geo.setIndex(new THREE.BufferAttribute(W === 4 ? new Uint32Array(B.slice(oi, oi + ni * 4)) : new Uint16Array(B.slice(oi, oi + ni * 2)), 1));
      geo.computeBoundingSphere(); parts[part][mk] = geo; } }
  return (HQ2.geo[id] = { parts, pivots: src.pivots, anch: src.anch, mk: src.mk || null });
}
// the material for a Blender material key: the shared VM ones (camos and settings keep working), standard PBR for the metals
const GV2_KIND = { metal: 'metal', steel: 'steel', poly: 'poly', tan: 'poly', od: 'poly', grey: 'metal', wood: 'wood', rubber: 'rubber', brass: 'steel' };
function gv2Mat(mk) {
  armoryMats();
  const m = mk === 'metal' ? VM.metalStd : mk === 'steel' ? VM.steelStd : VM[mk] || VM.metalStd;
  // 1.2.219: the stock's map was the crate-planks picture (its black board gaps and nails looked like cracks); the wood is the scanned veneer only
  if (mk === 'wood' && m.map) { m.map = m.bumpMap = null; m.color.setRGB(0.042, 0.0175, 0.0085); m.needsUpdate = true; }
  if (m && GV2_KIND[mk]) gv2Patch(m, GV2_KIND[mk]);
  return m;
}
const GV2_GLSL = `
float gvH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gvN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gvH(i), gvH(i + vec3(1, 0, 0)), f.x), mix(gvH(i + vec3(0, 1, 0)), gvH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(gvH(i + vec3(0, 0, 1)), gvH(i + vec3(1, 0, 1)), f.x), mix(gvH(i + vec3(0, 1, 1)), gvH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
vec4 gvTri(sampler2D t, vec3 p, vec3 w) { return texture2D(t, p.yz) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z; }
float gvF(vec3 p) { return gvN(p) * 0.5 + gvN(p * 2.03 + 3.1) * 0.25 + gvN(p * 4.07 + 7.7) * 0.125; }
vec3 gvBump(vec3 N, float h) { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(h), hy = dFdy(h);
  vec3 gvR1 = cross(dpy, N), gvR2 = cross(N, dpx); float det = dot(dpx, gvR1); vec3 g = sign(det) * (hx * gvR1 + hy * gvR2); return normalize(abs(det) * N - g); }
`;
// per finish: colour / roughness / metalness changes (after metalnessmap) and a height for the fine bump (after normal maps)
const GV2_SURF = {
  metal: `float gr = gvF(gvP * 2400.0), sm = gvF(gvP * 26.0);
    diffuseColor.rgb *= 0.86 + 0.28 * gr; roughnessFactor = clamp(roughnessFactor + 0.16 + 0.16 * (gr - 0.5) + 0.12 * (sm - 0.5), 0.2, 0.95); metalnessFactor = min(metalnessFactor, 0.72);
    float wr = gvWear * gvEdge * smoothstep(0.5, 0.66, gvF(gvP * 110.0)) * 0.75;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.31, 0.32), wr); roughnessFactor = mix(roughnessFactor, 0.24, wr); metalnessFactor = mix(metalnessFactor, 1.0, wr);
    gvHt = gr * 0.00009;`,
  steel: `float br = gvN(vec3(gvP.x * 3800.0, gvP.y * 3800.0, gvP.z * 90.0)), sm = gvF(gvP * 30.0);
    diffuseColor.rgb *= 0.88 + 0.22 * br; roughnessFactor = clamp(roughnessFactor + 0.06 + 0.14 * (br - 0.5) + 0.08 * (sm - 0.5), 0.12, 0.9);
    float wr = gvWear * gvEdge * smoothstep(0.45, 0.65, gvF(gvP * 180.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.55, 0.56), wr * 0.6); roughnessFactor = mix(roughnessFactor, 0.16, wr);
    gvHt = br * 0.00004;`,
  poly: `float st = gvN(gvP * 1500.0), st2 = gvN(gvP * 3100.0 + 5.0), sm = gvF(gvP * 22.0);
    diffuseColor.rgb *= 0.9 + 0.16 * st2 + 0.08 * (sm - 0.5); roughnessFactor = clamp(roughnessFactor + 0.08 + 0.12 * (st - 0.5) - 0.1 * (sm - 0.5), 0.3, 0.95); metalnessFactor = 0.0;
    float wr = gvWear * gvEdge * smoothstep(0.48, 0.64, gvF(gvP * 100.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + 0.012, wr * 0.7); roughnessFactor = mix(roughnessFactor, 0.35, wr);
    gvHt = smoothstep(0.5, 0.78, st) * 0.00011 + st2 * 0.00003;`,
  wood: `float rg = sin(gvP.y * 900.0 + gvP.x * 300.0 + gvF(gvP * vec3(60.0, 60.0, 8.0)) * 9.0) * 0.5 + 0.5, sm = gvF(gvP * 18.0), sk = gvF(vec3(gvP.xy * 300.0, gvP.z * 9.0));
    diffuseColor.rgb *= (0.55 + 0.9 * smoothstep(0.25, 0.75, sk)) * (0.93 + 0.1 * rg) + 0.1 * (sm - 0.5); roughnessFactor = clamp(roughnessFactor + 0.1 * (rg - 0.5), 0.3, 0.9);
    float wr = gvWear * gvEdge * smoothstep(0.4, 0.6, gvF(gvP * 90.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.45 + vec3(0.03, 0.02, 0.0), wr); roughnessFactor = mix(roughnessFactor, 0.32, wr);
    gvHt = rg * 0.00006;`,
  rubber: `float st = gvN(gvP * 2200.0), sm = gvF(gvP * 20.0);
    diffuseColor.rgb *= 0.92 + 0.12 * st + 0.1 * (sm - 0.5); roughnessFactor = clamp(roughnessFactor + 0.05 * (st - 0.5), 0.6, 1.0); metalnessFactor = 0.0;
    gvHt = st * 0.00012;`,
  camo: `float gr = gvF(gvP * 2000.0), sm = gvF(gvP * 24.0);
    diffuseColor.rgb *= 0.94 + 0.12 * gr; roughnessFactor = clamp(roughnessFactor + 0.08 * (gr - 0.5) + 0.1 * (sm - 0.5), 0.05, 0.95);
    float wr = gvWear * gvEdge * smoothstep(0.48, 0.66, gvF(gvP * 150.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.51, 0.52), wr); roughnessFactor = mix(roughnessFactor, 0.26, wr); metalnessFactor = mix(metalnessFactor, 1.0, wr);
    gvHt = gr * 0.00005;`,
};
const GV2_SCAN = {
  metal: `vec4 sd = gvTri(gvTexD, gvP * 6.5, gvW); roughnessFactor = clamp(roughnessFactor + (sd.g - 0.5) * 0.26, 0.16, 0.95); diffuseColor.rgb *= 0.95 + 0.1 * sd.g; gvHt += (1.0 - sd.g) * 0.00005;`,
  steel: `vec4 sd = gvTri(gvTexD, gvP * 9.0, gvW); roughnessFactor = clamp(roughnessFactor + (sd.g - 0.5) * 0.22, 0.1, 0.9);`,
  poly: `vec4 sd = gvTri(gvTexD, gvP * 3.2, gvW); diffuseColor.rgb *= 0.94 + 0.12 * sd.b; roughnessFactor = clamp(roughnessFactor + (0.5 - sd.b) * 0.18, 0.3, 0.97); gvHt = gvHt * 0.85 + sd.b * 0.00012;`,
  rubber: `vec4 sd = gvTri(gvTexD, gvP * 5.0, gvW); gvHt = gvHt * 0.85 + sd.b * 0.00012; roughnessFactor = clamp(roughnessFactor + (0.5 - sd.b) * 0.1, 0.6, 1.0);`,
  wood: `vec3 wc = gvTri(gvTexW, gvP * vec3(1.6, 1.6, 0.9), gvW).rgb; vec4 sd = gvTri(gvTexD, gvP * vec3(1.6, 1.6, 0.9), gvW);
    vec3 wb = gvBase.rgb / max(dot(gvBase.rgb, vec3(0.333)), 0.02); float wl = dot(wc, vec3(0.333)) / 0.044;
    diffuseColor.rgb = mix(diffuseColor.rgb, gvBase.rgb * mix(vec3(1.0), wc / max(dot(wc, vec3(0.333)), 0.008), 0.4) * clamp(pow(wl, 1.7), 0.5, 1.7) * (0.55 + 0.9 * smoothstep(0.25, 0.75, sk)), 0.85);
    roughnessFactor = clamp(roughnessFactor - 0.08 + (0.5 - sd.r) * 0.12, 0.28, 0.9); gvHt = sd.r * 0.00012;`,
  camo: `vec4 sd = gvTri(gvTexD, gvP * 6.5, gvW); roughnessFactor = clamp(roughnessFactor + (sd.g - 0.5) * 0.2, 0.05, 0.95);`,
};
const GV2 = { wear: { value: 1 }, dirt: { value: 1 }, on: { value: 1 }, scan: { value: 0 }, texW: { value: null }, texD: { value: null } };
// scanned surfaces (gunscan.js, Poly Haven CC0): rosewood colour + height, scratched metal roughness, leather-grain polymer
(function () { try {
  const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); blank.needsUpdate = true;
  GV2.texW.value = GV2.texD.value = blank;
  if (typeof GSCAN_W === 'undefined' || window.GSCAN_OFF) return;
  let n = 0; const mk = (src, srgb, k) => { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true;
    GV2[k].value = t; if (++n === 2) GV2.scan.value = 1; }; im.src = src; };
  mk(GSCAN_W, true, 'texW'); mk(GSCAN_D, false, 'texD');
} catch (e) {} })();
function gv2Patch(mat, kind) {
  if (!mat || mat.userData.gv2k || !mat.isMeshStandardMaterial || !GV2_SURF[kind]) return;
  mat.userData.gv2k = kind;
  const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.gvWear = GV2.wear; sh.uniforms.gvDirt = GV2.dirt; sh.uniforms.gvOn = GV2.on; sh.uniforms.gvScan = GV2.scan; sh.uniforms.gvTexW = GV2.texW; sh.uniforms.gvTexD = GV2.texD;
    sh.vertexShader = 'attribute vec4 gw;\nvarying vec4 vGw;\nvarying vec3 vGp;\nvarying vec3 vGn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGw = gw; vGp = position; vGn = normal;');
    sh.fragmentShader = 'uniform float gvWear; uniform float gvDirt; uniform float gvOn; uniform float gvScan; uniform sampler2D gvTexW; uniform sampler2D gvTexD;\nvarying vec4 vGw;\nvarying vec3 vGp;\nvarying vec3 vGn;\n' +
      sh.fragmentShader
        .replace('void main() {', GV2_GLSL + '\nvoid main() {')
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  float gvK = (vGw.a > 0.6 ? 0.0 : 1.0) * gvOn, gvHt = 0.0, gvOcc = vGw.r * gvK, gvCav = vGw.b * gvK; vec3 gvP = vGp, gvN0 = vGn;
  if (vGw.a > 0.2) { gvP = vec3(gvP.x, gvP.y * 0.34 + gvP.z * 0.94, gvP.z * 0.34 - gvP.y * 0.94); gvN0 = vec3(gvN0.x, gvN0.y * 0.34 + gvN0.z * 0.94, gvN0.z * 0.34 - gvN0.y * 0.94); }   // upright grain
  float gvCurv = length(fwidth(vNormal)) / max(length(fwidth(vViewPosition)), 1e-6);
  float gvEdge = gvK * clamp(smoothstep(120.0, 700.0, gvCurv) * (0.35 + 0.65 * smoothstep(0.15, 0.6, vGw.g)), 0.0, 1.0);
  float gvFade = clamp(1.0 - length(fwidth(vGp)) * 900.0, 0.0, 1.0);
  if (gvK > 0.5) {
    vec4 gvBase = vec4(diffuseColor.rgb, roughnessFactor);
    ${GV2_SURF[kind]}
    if (gvScan > 0.5) { vec3 gvW = pow(abs(normalize(gvN0)), vec3(4.0)); gvW /= (gvW.x + gvW.y + gvW.z);
      ${GV2_SCAN[kind] || ''} }
    float dirt = gvDirt * clamp(gvCav * 1.6 + gvOcc * 0.9, 0.0, 1.0) * (0.55 + 0.6 * gvF(gvP * 70.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.39, 0.34) + vec3(0.012, 0.01, 0.007), dirt * 0.75);
    roughnessFactor = mix(roughnessFactor, 0.92, dirt * 0.6);
  }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (gvK > 0.5 && gvFade > 0.01) normal = gvBump(normal, gvHt * gvFade);`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  { float ao = 1.0 - gvOcc * 0.9; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= mix(1.0, ao, 0.8); reflectedLight.directDiffuse *= mix(1.0, ao, 0.35); reflectedLight.directSpecular *= mix(1.0, ao, 0.5); }`);
  };
  mat.customProgramCacheKey = () => (pk ? pk.call(mat) : '') + '|gv2' + kind;
  mat.needsUpdate = true;
}
// camos on the detailed guns: worn edges and dirt too (cosmMat materials are shared, patched once)
const _gvApplyCamo = applyCamo;
applyCamo = function (g, id) {
  const r = _gvApplyCamo.apply(this, arguments);
  try { if (g) g.traverse(o => { if (o.isMesh && o.userData.gv2 && o.material && !o.material.userData.gv2k && o.material.isMeshStandardMaterial && !o.material.transparent) gv2Patch(o.material, 'camo'); }); } catch (e) {}
  return r;
};
// bots carry the light meshes (12 of them at once): HQ2.lod while their gun is built
const _gvBotGun = botGunVisual;
botGunVisual = function () { HQ2.lod++; try { return _gvBotGun.apply(this, arguments); } finally { HQ2.lod--; } };
window.HQ2_GET = () => HQ2; window.GV2_GET = () => GV2;
