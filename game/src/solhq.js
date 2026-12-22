/* ================================================================== NEW PEOPLE (1.2.217)
   Every soldier (bots, online players, lobby squad, killcam, podium, zombies, burnouts) is a modelled person: a real body and face, sewn
   clothes with folds, a plate carrier, pouches, boots and gloves. Made in Blender by hq/people/*.py (see bake.py), data in soldata.js:
   one smooth-skinned mesh a soldier (15 bones: the old 11 + hands and feet), three levels of detail that share their points, and three
   baked pictures (normals, colour detail, shade + roughness).
   COLOURS still come from the small atlas (camo on top, 8 swatches below), so skin tones, uniforms and gloves work as before; the camo is laid on
   the cloth from two sides in the shader. HOLD: right-handed now (hqsSeat): the wrists go to the gun and the hands turn onto the grip.
   FACES: beards, hats, masks, paint and scars are fitted to these heads (soldata ex). window.HQS_OFF before boot = the old soldiers. */
const HQS = { on: !window.HQS_OFF && typeof SOLDATA !== 'undefined', geo: {}, tex: {}, ex: {}, camo: {}, atlas: {}, dummy: null, hand: {}, back: {}, L1: 0.275, L2: 0.24, n: 0 };
const HQS_KEYS = ['rifleman', 'scout', 'heavy'];
const HQS_CAMO = { rifleman: [0x59604a, 0x3f4733, 0x2c3024, 21], scout: [0x8a7b5a, 0x6e6247, 0x51482f, 22], heavy: [0x4b5053, 0x393d40, 0x2a2d30, 23] };
const HQS_SW = { rifleman: [0xc79a78, 0x3a3b2e, 0x3b3f31, 0x474e3c, 0x101214, 0x24262a, 0x4a3a28, 0x1f2124], scout: [0xb98a68, 0x6b5f45, 0x5c5238, 0x7d704f, 0x101214, 0x3a3124, 0x5a452c, 0x1f2124], heavy: [0xa97c5c, 0x34383c, 0x3b4044, 0x42474b, 0x101416, 0x262829, 0x2a2724, 0x25282b] };
if (HQS.on) for (const b of ['handL', 'handR', 'footL', 'footR']) if (!SKIN_BONES.includes(b)) SKIN_BONES.push(b);
const hqsArr = (T, s) => new T(unb64(s));
/* ---------- geometry: lod 0-2, hw = with the helmet */
function hqsGeo(key, lod, hw) {
  const id = key + lod + (hw ? 'h' : ''); if (HQS.geo[id]) return HQS.geo[id];
  const D = SOLDATA[key]; let A = HQS.geo[key];
  if (!A) {
    const n = D.nv, p = hqsArr(Int16Array, D.p), pos = new Float32Array(n * 3), c = hqsArr(Uint8Array, D.c), uv = new Float32Array(n * 2), b = hqsArr(Uint8Array, D.b), w = hqsArr(Uint8Array, D.w), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < pos.length; i++) pos[i] = p[i] / 16000;
    for (let i = 0; i < n; i++) { if (c[i] === 8) { uv[i * 2] = 0.5; uv[i * 2 + 1] = 0.6; } else { uv[i * 2] = (c[i] + 0.5) / 8; uv[i * 2 + 1] = 0.06; } si[i * 4] = b[i * 2]; si[i * 4 + 1] = b[i * 2 + 1]; sw[i * 4] = w[i] / 255; sw[i * 4 + 1] = 1 - w[i] / 255; }
    const B = (a, k, nm) => new THREE.BufferAttribute(a, k, nm);
    A = HQS.geo[key] = { position: B(pos, 3), normal: B(hqsArr(Int8Array, D.n), 3, true), uv: B(uv, 2), hqUv: B(hqsArr(Uint16Array, D.u), 2, true), skinIndex: B(si, 4), skinWeight: B(sw, 4) };
    // the middle of each gloved hand, from its wrist: this is what goes on the grip
    const J = D.joints; HQS.hand[key] = {};
    for (const [nm, bi, sx] of [['handL', 11, -1], ['handR', 12, 1]]) { let x = 0, y = 0, z = 0, m = 0, H = J.hand; for (let i = 0; i < n; i++) if (b[i * 2] === bi && w[i] > 200 && c[i] === 5 && pos[i * 3 + 1] < H[1] - 0.05) { x += pos[i * 3] - sx * H[0]; y += pos[i * 3 + 1] - H[1]; z += pos[i * 3 + 2] - H[2]; m++; } HQS.hand[key][nm] = new THREE.Vector3(x / m, y / m, z / m); }
  }
  const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]);
  const I = [['i', 'hs'], ['i2', 'hs2'], ['i1', 'hs1']][lod], ix = D['_' + I[0]] || (D['_' + I[0]] = hqsArr(Uint16Array, D[I[0]]));
  g.setIndex(new THREE.BufferAttribute(hw ? ix : ix.subarray(0, D[I[1]]), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.4); g.userData = { hqs: key };
  return HQS.geo[id] = g;
}
function hqsBack(key) {   // how far back the gear on the back reaches (torso space): packs sit on it
  if (HQS.back[key]) return HQS.back[key]; hqsGeo(key, 0, true); const g = HQS.geo[key], P = g.position.array, J = SOLDATA[key].joints, z = [];
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.09 && P[i + 1] > 1.2 && P[i + 1] < 1.45 && P[i + 2] < 0) z.push(P[i + 2]); z.sort((a, b) => a - b); return HQS.back[key] = z[(z.length * 0.03) | 0] - (J.torso ? J.torso[2] : 0);
}
function hqsTex(key, k) {
  const id = key + k; if (HQS.tex[id]) return HQS.tex[id];
  const im = new Image(), t = new THREE.Texture(im); t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  im.onload = () => { t.needsUpdate = true; }; im.src = 'data:image/jpeg;base64,' + SOLDATA[key]['t' + k];
  return HQS.tex[id] = t;
}
/* ---------- colours: camo (drawn larger and crisper than the old one) + swatches */
function hqsCamo(c) {
  const id = c.join(); if (HQS.camo[id]) return HQS.camo[id];
  const W = 512, H = 448, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  const r = makeRng(c[3]), n1 = fbm(r, 5, 4), n2 = fbm(r, 7, 4), n3 = fbm(r, 11, 4), hx = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255], A = hx(c[0]), B = hx(c[1]), D = hx(c[2]), E = A.map((v, i) => (v + B[i]) / 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / H; let q = n1(u, v) > 0.5 ? A : B; if (n3(u, v) > 0.6) q = E; if (n2(u, v) > 0.6) q = D;
    const k = 0.95 + 0.06 * ((x + y) % 4 < 2 ? 1 : 0) + (r() - 0.5) * 0.06, i = (y * W + x) * 4; d[i] = q[0] * k; d[i + 1] = q[1] * k; d[i + 2] = q[2] * k; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); return HQS.camo[id] = cv;
}
function hqsAtlas(key, t, u, v) {
  const id = key + '|' + t + '|' + u + '|' + (v | 0); if (HQS.atlas[id]) return HQS.atlas[id];
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), sw = HQS_SW[key].slice();
  g.drawImage(hqsCamo(u >= 0 && SPL_UNI[u] ? SPL_UNI[u] : HQS_CAMO[key]), 0, 0); if (t >= 0) sw[0] = SPL_TONE[t]; if (v > 0) sw[5] = SPL3_GLC[v];
  sw.forEach((h, i) => { g.fillStyle = '#' + h.toString(16).padStart(6, '0'); g.fillRect(i * 64, 448, 64, 64); });
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; return HQS.atlas[id] = tex;
}
/* ---------- the shader */
function hqsPatch(m, key, kind) {
  m.userData.hqs = key; m.userData.hqk = kind; m.userData.fresnel = true; m.skinning = true; try { GC.done.add(m); } catch (e) {}
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { hqDet: { value: hqsTex(key, 'd') }, hqNrm: { value: hqsTex(key, 'n') }, hqOrm: { value: hqsTex(key, 'm') }, gcSky: GC.sky });
    sh.vertexShader = 'attribute vec2 hqUv; varying vec2 vHU; varying vec3 vRP; varying vec3 vRN;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vHU = hqUv; vRP = position; vRN = normal;');
    const Z = kind === 'zombie';
    sh.fragmentShader = `uniform sampler2D hqDet, hqNrm, hqOrm; uniform vec3 gcSky; varying vec2 vHU; varying vec3 vRP; varying vec3 vRN; vec3 hqM = vec3(1.0); float hqSkin = 0.0, hqCloth = 0.0;
float hqH(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hqN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hqH(i), hqH(i + vec3(1,0,0)), f.x), mix(hqH(i + vec3(0,1,0)), hqH(i + vec3(1,1,0)), f.x), f.y), mix(mix(hqH(i + vec3(0,0,1)), hqH(i + vec3(1,0,1)), f.x), mix(hqH(i + vec3(0,1,1)), hqH(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec2 hqT(vec2 q){ q = abs(fract(q * 0.5) * 2.0 - 1.0); return vec2(q.x, 0.13 + 0.865 * q.y); }
vec3 hqBump(vec3 P, vec3 N, vec3 n, float fd){ vec3 q0 = dFdx(P), q1 = dFdy(P); vec2 a = dFdx(vHU), b = dFdy(vHU); float s = sign(b.y * a.x - a.y * b.x); vec3 S = normalize((q0 * b.y - q1 * a.y) * s), T = normalize((-q0 * b.x + q1 * a.x) * s); n.xy *= fd; return normalize(mat3(S, T, N) * n); }
` + sh.fragmentShader
      .replace('#include <map_fragment>', `{ vec3 det = pow(texture2D(hqDet, vHU).rgb, vec3(2.2)); hqM = texture2D(hqOrm, vHU).rgb; float own = step(0.5, hqM.b);
  vec3 wn = abs(vRN); float sd = smoothstep(0.38, 0.62, wn.x / (wn.x + wn.z + 1e-4)); vec3 ca = mapTexelToLinear(texture2D(map, hqT(vRP.xy * 1.5))).rgb, cb = mapTexelToLinear(texture2D(map, hqT(vRP.zy * 1.5 + 0.37))).rgb, sw = mapTexelToLinear(texture2D(map, vUv)).rgb;
  hqCloth = step(0.3, vUv.y) * (1.0 - own); hqSkin = step(vUv.x, 0.12) * (1.0 - step(0.3, vUv.y)) * (1.0 - own);
  vec3 bs = mix(sw, mix(ca, cb, sd), step(0.3, vUv.y));
` + (Z ? `  float rt = hqN(vRP * 26.0) * 0.6 + hqN(vRP * 61.0) * 0.4, bl = smoothstep(0.56, 0.68, hqN(vRP * 9.0 + 3.0) * 0.65 + hqN(vRP * 40.0) * 0.35);
  bs = mix(bs, mix(vec3(0.30, 0.34, 0.22), vec3(0.16, 0.11, 0.12), smoothstep(0.45, 0.72, rt)), hqSkin * 0.85); vec3 vq = vRP * 21.0 + 1.7 * vec3(hqN(vRP * 33.0), hqN(vRP * 33.0 + 7.0), hqN(vRP * 33.0 + 13.0)); float vn = (1.0 - smoothstep(0.0, 0.05, abs(hqN(vq) * 0.65 + hqN(vq * 2.3) * 0.35 - 0.5))) * smoothstep(0.45, 0.62, hqN(vRP * 12.0 + 5.0)); bs *= 1.0 - hqSkin * 0.18 * vn;
  bs = mix(bs, vec3(0.10, 0.008, 0.006), bl * (hqSkin * 0.7 + hqCloth * 0.8)); hqM.g = mix(hqM.g, 0.38, bl * 0.7);
` : '') + `  diffuseColor.rgb *= mix(bs * 2.0 * det * (1.0 - 0.16 * hqSkin), det, own); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(hqM.g, 0.06, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = step(0.5, hqM.b) * step(0.25, hqM.g) * step(hqM.g, 0.45) * 0.8;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = hqBump(-vViewPosition, normal, texture2D(hqNrm, vHU).xyz * 2.0 - 1.0, faceDirection);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { float o = hqM.r; reflectedLight.indirectDiffuse *= o * (1.0 + hqSkin * vec3(0.22, 0.04, 0.0)); reflectedLight.indirectSpecular *= o * o; reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(o) + hqSkin * vec3(0.10, 0.02, 0.0) * (1.0 - o), 0.45); reflectedLight.directSpecular *= mix(1.0, o, 0.7); }')
      .replace('#include <tonemapping_fragment>', '{ float nv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); gl_FragColor.rgb += (gcSky * pow(1.0 - nv, 3.5) * (0.10 + 0.08 * hqCloth)) * hqM.r; }\n#include <tonemapping_fragment>');
  };
  m.customProgramCacheKey = () => 'hqs' + kind; m.clone = function () { const c = new THREE.MeshStandardMaterial(); c.copy(this); return hqsPatch(c, key, kind); }; m.needsUpdate = true; return m;
}
function hqsMat(key, t, u, v) {
  const id = 'hq|' + key + '|' + t + '|' + u + '|' + (v | 0); if (SPL.mats[id]) return SPL.mats[id];
  return SPL.mats[id] = hqsPatch(new THREE.MeshStandardMaterial({ map: hqsAtlas(key, t, u, v), roughness: 0.85, metalness: 0, envMapIntensity: 0.8 }), key, 'man');
}
/* ---------- the templates */
const _hqsBuild = buildSoldierTemplates;
buildSoldierTemplates = function () {
  const r = _hqsBuild.apply(this, arguments); if (!HQS.on) return r;
  try { for (const key of HQS_KEYS) hqsRig(SOLD.tpl[key], key); HQS.ready = true; } catch (e) { HQS.on = false; reportError(e); }
  return r;
};
function hqsRig(root, key) {
  const J = SOLDATA[key].joints, n = q => root.getObjectByName(q), old = n('skin'); if (old) root.remove(old);
  const f = n('srFace'); if (f) f.parent.remove(f);
  for (const s of ['L', 'R']) { const sx = s === 'L' ? -1 : 1, B = (nm, y) => { const b = new THREE.Bone(); b.name = nm; b.position.set(0, y, 0); return b; };
    n('arm' + s).position.set(sx * J.arm[0], J.arm[1] - 1.08, J.arm[2]); n('elbow' + s).position.set(sx * (J.elbow[0] - J.arm[0]), J.elbow[1] - J.arm[1], 0); n('elbow' + s).add(B('hand' + s, J.hand[1] - J.elbow[1]));
    const ft = B('foot' + s, J.foot[1] - J.knee[1]); ft.position.z = J.foot[2]; n('knee' + s).add(ft); }
  root.traverse(o => { if (o.userData.hitbox && o.userData.zone === 'head') { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, h = b.max.y - b.min.y, c = key === 'scout' ? 0.065 : 0.055; o.scale.y = (h - c) / h; o.position.y += b.min.y * (1 - o.scale.y); } });   // these heads are lower than the old helmets: no headshots over the top
  SOLD.skinMats[key] = hqsMat(key, -1, -1, 0);
  const mesh = new THREE.SkinnedMesh(hqsGeo(key, 0, true), SOLD.skinMats[key]); mesh.name = 'skin'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; root.add(mesh);
}
const _hqsClone = cloneSoldier;
cloneSoldier = function (key) {
  const r = _hqsClone.apply(this, arguments); if (!HQS.ready) return r; const n = q => r.root.getObjectByName(q);
  r.hq = key; r.handL = n('handL'); r.handR = n('handR'); r.footL = n('footL'); r.footR = n('footR'); r.skin = n('skin'); r.hw = true; r.lod = 0; return r;
};
function hqsShow(r, lod, hw) { if (r.lod === lod && r.hw === hw) return; r.lod = lod; r.hw = hw; r.skin.geometry = hqsGeo(r.hq, lod, hw); }
const _hqsGc = gcPatch; gcPatch = function (m) { if (m && m.userData && m.userData.hqs) return; return _hqsGc.apply(this, arguments); };
const _hqsZM = zombMat;
zombMat = function (m) { const z = _hqsZM.apply(this, arguments); if (m && m.userData && m.userData.hqs && z.userData.hqk !== 'zombie') { hqsPatch(z, m.userData.hqs, 'zombie'); z.color.set(0xffffff).multiplyScalar(0.85); z.roughness = 0.85; } return z; };
/* ---------- looks */
function hqsExGeo(key, name) {   // decoded pieces: [{m, p, n, a, i}]
  const id = key + name; return HQS.ex[id] || (HQS.ex[id] = (SOLDATA[key].ex[name] || []).map(q => ({ m: q.m, p: hqsArr(Int16Array, q.p), n: hqsArr(Int8Array, q.n), a: q.a ? hqsArr(Uint8Array, q.a) : null, i: hqsArr(Uint16Array, q.i) })));
}
let HQS_OP = null, HQS_AL = null;
function hqsFace(head, key, list) {   // list: [name, colour, dark colour, opacity]; one opaque and one see-through mesh, colours per point
  if (!HQS_OP) { HQS_OP = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true, roughness: 0.92, metalness: 0 }); HQS_AL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); HQS_AL.userData.hqs = 1; }
  const grp = new THREE.Group(); grp.name = 'splFace'; const L = h => new THREE.Color(h).convertSRGBToLinear();
  for (const al of [false, true]) {
    const P = [], N = [], C = [], I = []; let b = 0;
    for (const [name, col, dk, op] of list) for (const q of hqsExGeo(key, name)) { if (!!(q.a || op < 1) !== al) continue; const c = L(q.m === 'd' ? dk : col), n = q.p.length / 3;
      for (let i = 0; i < n; i++) { P.push(q.p[i * 3] / 16000, q.p[i * 3 + 1] / 16000, q.p[i * 3 + 2] / 16000); N.push(q.n[i * 3] / 127, q.n[i * 3 + 1] / 127, q.n[i * 3 + 2] / 127); C.push(c.r, c.g, c.b); if (al) C.push((q.a ? q.a[i] / 255 : 1) * (op || 1)); }
      for (let i = 0; i < q.i.length; i++) I.push(q.i[i] + b); b += n; }
    if (!b) continue; const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('color', F(C, al ? 4 : 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, al ? HQS_AL : HQS_OP); m.userData.p215keep = 1; m.renderOrder = al ? 1 : 0; m.receiveShadow = true; grp.add(m);
  }
  head.add(grp); return grp;
}
/* glasses: each lens is cut to its own outline and curved round the face, in a round frame with a bridge, nose pads and
   arms that hook over the ears. o = right lens outline [x, y] (metres from the middle of the face), f = rim radius (0 = none),
   top = rim only along the top, c = curve */
const HQS_GL = {
  1: { o: [[0.0105, 0.0085], [0.033, 0.0135], [0.059, 0.0125], [0.0605, 0.002], [0.054, -0.0155], [0.036, -0.0205], [0.0175, -0.0165], [0.0115, -0.004]], f: 0.0022, arm: [0.0022, 0.0042], op: 0.97 },
  2: { o: [[0.0, 0.0125], [0.03, 0.0155], [0.062, 0.0115], [0.0665, 0.001], [0.058, -0.0145], [0.035, -0.0205], [0.016, -0.018], [0.0075, -0.0055], [0.0, -0.0015]], f: 0.0021, top: 3, one: 1, arm: [0.0016, 0.0036], op: 0.62 },
  3: { o: [[0.0095, 0.0095], [0.03, 0.0125], [0.054, 0.0115], [0.0605, 0.001], [0.0545, -0.0195], [0.037, -0.0295], [0.0205, -0.0245], [0.0115, -0.008]], f: 0.0011, arm: [0.001, 0.0018], op: 0.8, bar: 1 },
  4: { o: Array.from({ length: 12 }, (_, i) => [0.0335 + 0.0205 * Math.cos(i * Math.PI / 6), -0.004 + 0.0205 * Math.sin(i * Math.PI / 6)]), f: 0.0011, arm: [0.0009, 0.0015], op: 0.8 } };
const hqsGlZ = (x, y) => 0.1075 - 6.4 * x * x - 1.6 * y * y;
function hqsLensMat(gi, col, op) {
  const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(col).convertSRGBToLinear(), roughness: 0.09, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: op, side: THREE.DoubleSide, envMapIntensity: gi === 1 ? 0.45 : 0.8 });
  m.onBeforeCompile = s => {   // darker at the top like a real tint, and the sky and a soft window in the glass at an angle
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGl;').replace('#include <tonemapping_fragment>', `float gN = abs(dot(normalize(vNormal), normalize(vViewPosition))), gF = pow(1.0 - gN, 3.0), gT = smoothstep(-0.034, 0.012, vGl.y);
      vec3 gR = reflect(-normalize(vViewPosition), normalize(vNormal)); float gW = smoothstep(0.05, 0.75, gR.y) * 0.30 + smoothstep(0.03, 0.0, abs(gR.y - 0.34 - gR.x * 0.25)) * 0.16;
      vec3 gL = vec3(0.62, 0.74, 0.9) * dot(gl_FragColor.rgb + 0.12, vec3(0.8)); gl_FragColor.rgb = gl_FragColor.rgb * mix(1.15, 0.55, gT) + gL * (gF * 0.8 + gW);
      gl_FragColor.a = min(0.99, opacity * mix(0.84, 1.0, gT) + gF * 0.4 + gW * 0.4);\n#include <tonemapping_fragment>`); };
  m.customProgramCacheKey = () => 'hqsLens'; return m;
}
function hqsGlassesMake(gi) {
  const d = SPL_GL[gi], c = HQS_GL[gi], fr = spl2M(new THREE.Color(d[2]).convertSRGBToLinear().getHex(), gi > 2 ? { roughness: 0.28, metalness: 0.75 } : { roughness: 0.38, metalness: 0 }), pad = spl2M(0x8c8a84, { roughness: 0.35 }), g = new THREE.Group(), Y0 = -0.0125;
  const V = (x, y, k) => new THREE.Vector3(x, y + Y0, hqsGlZ(x, y) + (k || 0)), tube = (pts, r, n, closed) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!closed, 'centripetal'), n, r, 6, !!closed), fr));
  const P = [], N = [], I = [];
  for (const s of [-1, 1]) {
    const out = new THREE.CatmullRomCurve3(c.o.map(q => new THREE.Vector3(q[0], q[1], 0)), true, 'centripetal').getPoints(47).slice(0, 47), R = 6, b = P.length / 3; let cx = 0, cy = 0; for (const q of c.o) { cx += q[0] / c.o.length; cy += q[1] / c.o.length; }
    for (let r = 0; r <= R; r++) for (const q of out) { const k = r / R, x = Math.max(0, cx + (q.x - cx) * k), y = cy + (q.y - cy) * k; P.push(s * x, y + Y0, hqsGlZ(x, y)); const n = new THREE.Vector3(s * 12.8 * x, 3.2 * y + 0.03, 1).normalize(); N.push(n.x, n.y, n.z); }
    let ar = 0; out.forEach((q, i) => { const n = out[(i + 1) % out.length]; ar += q.x * n.y - n.x * q.y; });   // outlines run either way round: the face of the glass must look out
    const W = out.length; for (let r = 0; r < R; r++) for (let i = 0; i < W; i++) { const a = b + r * W + i, e = b + r * W + (i + 1) % W, f = a + W, h = e + W; if (s * ar > 0) I.push(a, f, h, a, h, e); else I.push(a, h, f, a, e, h); }
    if (c.f) { if (c.top) { if (s > 0) tube(c.o.slice(0, c.top).reverse().map(q => V(-q[0], q[1])).slice(0, -1).concat(c.o.slice(0, c.top).map(q => V(q[0], q[1]))), c.f, 40); } else tube(out.filter((q, i) => i % 2 === 0).map(q => V(s * q.x, q.y)), c.f, 48, true); }
    // the arm: hinge, along the temple, over the ear and down behind it
    const top = c.o[gi === 4 ? 1 : 2], hx = gi === 4 ? 0.054 : top[0], hy = gi === 4 ? 0.0 : top[1] - 0.003, h0 = V(s * hx, hy), arm = [h0, new THREE.Vector3(s * 0.0695, h0.y + 0.001, h0.z - 0.012), new THREE.Vector3(s * 0.0745, h0.y, 0.04), new THREE.Vector3(s * 0.0765, h0.y - 0.002, -0.012), new THREE.Vector3(s * 0.0765, h0.y - 0.012, -0.03), new THREE.Vector3(s * 0.074, h0.y - 0.032, -0.04)];
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arm, false, 'centripetal'), 26, 1, 6, false), cu = new THREE.CatmullRomCurve3(arm, false, 'centripetal'), p = tg.attributes.position, q = new THREE.Vector3();   // flat arms: thin sideways, tall up and down
    for (let i = 0; i <= 26; i++) { cu.getPointAt(i / 26, q); for (let j = 0; j <= 6; j++) { const k = i * 7 + j, a = j / 6 * Math.PI * 2; const t = cu.getTangentAt(i / 26), up = new THREE.Vector3(0, 1, 0).addScaledVector(t, -t.y).normalize(), sd = new THREE.Vector3().crossVectors(up, t).normalize(); p.setXYZ(k, q.x + sd.x * Math.cos(a) * c.arm[0] + up.x * Math.sin(a) * c.arm[1], q.y + sd.y * Math.cos(a) * c.arm[0] + up.y * Math.sin(a) * c.arm[1], q.z + sd.z * Math.cos(a) * c.arm[0] + up.z * Math.sin(a) * c.arm[1]); } }
    tg.computeVertexNormals(); g.add(new THREE.Mesh(tg, fr));
    const hg = new THREE.Mesh(Bx(0.005, c.arm[1] * 2.1, 0.004), fr); hg.position.copy(h0); hg.rotation.y = s * 0.7; g.add(hg);
    const np = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), pad); np.scale.set(0.0018, 0.0048, 0.0032); np.position.copy(V(s * 0.0095, -0.009, -0.004)); np.rotation.set(0, s * 0.5, s * 0.25); g.add(np);
  }
  if (!c.one) { const x = gi === 4 ? 0.0135 : c.o[0][0], y = gi === 4 ? 0.002 : 0.002; tube([V(-x, y), V(-x * 0.4, y + 0.0035, 0.0015), V(x * 0.4, y + 0.0035, 0.0015), V(x, y)], Math.max(c.f, 0.0013), 12); if (c.bar) tube([V(-0.02, 0.0118), V(0, 0.0125, 0.001), V(0.02, 0.0118)], c.f, 12); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); lg.setIndex(I);
  const l = new THREE.Mesh(lg, hqsLensMat(gi, d[1], c.op)); l.userData.p215keep = 1; l.renderOrder = 2; g.add(l); return g;
}
function hqsGlasses(grp, gi) { const d = SPL_GL[gi]; if (!d || !d[1]) return; const g = HQS['gl' + gi] || (HQS['gl' + gi] = hqsGlassesMake(gi)); grp.add(g.clone()); }
const HQS_CHEST = { rifleman: [0.0, 0.45, 0.2], scout: [0.0, 0.45, 0.2], heavy: [0.0, 0.45, 0.2] };
const _hqsApply = splApply;
splApply = function (e, look, key) {
  const r = e && e.rig; if (!r || !r.hq || !HQS.ready) return _hqsApply.apply(this, arguments);
  try {
    key = r.hq; if (look && look.a === undefined && (look.me || (typeof LR !== 'undefined' && LR.sq && LR.sq[0] === e))) look = Object.assign({}, look, splLook2()); e.look = look;
    const w = look.w | 0, h = SPL_HAIR[look.h] || SPL_HAIR[0], tone = SPL_TONE[look.t] || SPL_TONE[2], mixc = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex(), dk = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex(), L = [];
    r.skin.material = hqsMat(key, look.t, look.u, look.v | 0); hqsShow(r, r.lod, !(w > 0));
    if (e.splG) e.splG.parent && e.splG.parent.remove(e.splG);
    if (look.f === 1) L.push(['stub', h, h, 0.55]); if (look.f === 2) L.push(['beard', h, dk(h, 0.7), 1]); if (look.f === 3 || look.f === 4) L.push(['must', h, h, 1]); if (look.f === 4) L.push(['goat', h, h, 1]);
    const sc = mixc(tone, 0xc87a74, 0.5); if (look.s === 1 || look.s === 3) L.push(['scarC', sc, sc, 0.8]); if (look.s === 2 || look.s === 3) L.push(['scarB', sc, sc, 0.8]);
    const a = look.a | 0; if (a) L.push(['paint' + (a === 4 ? 1 : a), [0, 0x2c4a24, 0x0c0c0c, 0x44d060, 0x5f6b50][a], [0, 0x1c1a12, 0x0c0c0c, 0x44d060, 0x3a2a22][a], 0.9]);
    const m = look.m | 0; if (m) L.push([m === 2 ? 'mask2' : 'mask1', SPL3_MASKC[m], dk(SPL3_MASKC[m], 0.65), 1]);
    if (w > 0 && SPL_HW[w]) L.push(['hat' + w, SPL_HW[w][1], dk(SPL_HW[w][1], 0.62), 1]);
    const G0 = e.splG = hqsFace(r.head, key, L); hqsGlasses(G0, look.g | 0); G0.traverse(o => { if (o.isMesh) { o.layers.mask = r.head.layers.mask; o.castShadow = false; } });
    const t = r.torso, pi = look.p | 0; if (e.splP) { e.splP.parent && e.splP.parent.remove(e.splP); e.splP = null; }
    if (pi > 0 && SPL_PT[pi]) { const c = HQS_CHEST[key], p = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshStandardMaterial({ map: spl2PatchTex(pi), roughness: 0.9, transparent: true, alphaTest: 0.3 })); p.position.set(c[0], c[1], c[2]); p.rotation.x = c[3] || 0; p.name = 'splPatch'; p.layers.mask = t.layers.mask; t.add(p); e.splP = p; }
    if (e.spl3K) { e.spl3K.parent && e.spl3K.parent.remove(e.spl3K); e.spl3K = null; } e.spl3K = spl3Pack(t, look.k | 0, key);
    if (e.spl3K) { for (const o of e.spl3K.children.slice()) if (o.position.z > 0.2) e.spl3K.remove(o); const D = hqsBack(key), sc = e.spl3K.scale.x, k = look.k; e.spl3K.position.z = k === 3 ? D + 0.012 + 0.1425 * sc : D + 0.085 + 0.135 * sc; }
  } catch (err) { if (!HQS.err) { HQS.err = String(err && err.stack || err); reportError(err); } }
};
/* ---------- hands on the gun: trigger hand on the soldier's right (-x), support hand on the left (+x) */
const _hqA = new THREE.Vector3(), _hqB = new THREE.Vector3(), _hqC = new THREE.Vector3(), _hqD = new THREE.Vector3(), _hqE = new THREE.Vector3(), _hqX = new THREE.Vector3(), _hqY = new THREE.Vector3(), _hqZ = new THREE.Vector3(), _hqW = new THREE.Vector3(), _hqW2 = new THREE.Vector3();
const _hqM = new THREE.Matrix4(), _hqM2 = new THREE.Matrix4(), _hqQ = new THREE.Quaternion(), _hqQ2 = new THREE.Quaternion(), _hqQ3 = new THREE.Quaternion();
const hqsBasis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const HQS_Q = (() => { const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize(), out = {};
  const grip = rake => { const s = Math.sin(rake), c = Math.cos(rake); return hqsBasis(V(1, 0, 0), V(0, s, -c), V(0, c, s)); };   // palm on the right side of the grip, thumb up, knuckles forward
  const under = (ro, ga) => { const n = V(-Math.sin(ro), Math.cos(ro), 0), f0 = V(-Math.cos(ro), -Math.sin(ro), 0), fi = f0.clone().multiplyScalar(Math.cos(ga)).add(V(0, 0, 1).multiplyScalar(Math.sin(ga))).normalize(), z = new THREE.Vector3(); const x = n.clone().negate(), y = fi.clone().negate(); z.crossVectors(x, y); return hqsBasis(x, y, z); };
  out.trig = grip(0.3); out.pist = grip(0.2); out.sup = under(0.5, 0.75); out.psup = under(1.25, 0.95); return out; })();
function hqsIK(arm, el, T, pole, tw) {   // T = the wrist in torso space; returns the forearm's rotation (torso space) in _hqQ
  const L1 = HQS.L1, L2 = HQS.L2, S = arm.position, d = _hqA.copy(T).sub(S); let D = d.length(); if (D < 1e-4) return; d.multiplyScalar(1 / D); D = clamp(D, 0.12, L1 + L2 - 0.004);
  const cA = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sA = Math.sqrt(1 - cA * cA), p = _hqB.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, -1, 0); p.normalize();
  const up = _hqC.copy(d).multiplyScalar(cA).addScaledVector(p, sA), f = _hqD.copy(d).multiplyScalar(D).addScaledVector(up, -L1).normalize();
  _hqY.copy(up).negate(); _hqZ.copy(f).addScaledVector(_hqY, -f.dot(_hqY)); if (_hqZ.lengthSq() < 1e-6) _hqZ.set(0, 0, 1); _hqZ.normalize(); _hqX.crossVectors(_hqY, _hqZ);
  arm.quaternion.setFromRotationMatrix(_hqM.makeBasis(_hqX, _hqY, _hqZ)); el.rotation.set(-Math.acos(clamp(f.dot(up), -1, 1)), 0, 0);
}
function hqsArm(r, arm, el, hand, hc, target, q, pole) {   // put the middle of the hand on target (torso space), the hand turned to q
  _hqW.copy(hc).applyQuaternion(q).negate().add(target); hqsIK(arm, el, _hqW, pole);
  _hqQ.copy(arm.quaternion).multiply(el.quaternion).invert().multiply(q);   // the hand in the forearm's frame
  let t = 2 * Math.atan2(_hqQ.y, _hqQ.w); while (t > Math.PI) t -= TAU; while (t < -Math.PI) t += TAU; const h = clamp(t * 0.5, -0.9, 0.9);   // half of the twist happens along the forearm
  el.quaternion.multiply(_hqQ2.setFromAxisAngle(_hqX.set(0, 1, 0), h)); hand.quaternion.copy(_hqQ2.invert().multiply(_hqQ));
}
const _hqPT = new THREE.Vector3(-0.8, -1, -0.3), _hqPS = new THREE.Vector3(0.45, -1, -0.1), _hqF = new THREE.Vector3(), _hqU = new THREE.Vector3(), _hqS = new THREE.Vector3(), _hqTR = new THREE.Vector3(), _hqTL = new THREE.Vector3(), _hqG0 = new THREE.Vector3();
function hqsSeat(e) {
  const r = e.rig, vis = e.gunVis, gp = vis && vis.userData.grips || SR_DEF, a = clamp(e.aim || 0, 0, 1), H = HQS.hand[r.hq];
  const def = e.gunId && typeof ARM !== 'undefined' ? ARM[e.gunId] : null, pistol = !!(def ? def.cat === 'pi' : (vis && gp.len < 0.42));
  const run = pistol ? 0 : clamp(((e.spd || 0) - 3.2) / 1.4, 0, 1) * (1 - a) * (e.reloadT > 0 ? 0 : 1);
  const sw = e.swapT > 0 ? Math.sin(clamp(e.swapT / 0.6, 0, 1) * Math.PI) : 0, wall = clamp(e.wallK || 0, 0, 1) * (1 - sw), kick = clamp((e.flashT || 0) / 0.06, 0, 1) * (pistol ? 1 : 0.6);
  { const bl = e.srNoBlade ? 0 : pistol ? 0.04 * a : (0.10 + 0.20 * a) * (1 - 0.6 * run); r.torso.rotation.y -= 0.36 * a + bl; r.head.rotation.y += 0.36 * a + bl; }   // left shoulder forward (animEnemy's own turn is for the old left-handed hold)
  r.root.updateMatrixWorld(true); _hqM.copy(r.torso.matrixWorld).invert(); _hqM2.multiplyMatrices(_hqM, r.root.matrixWorld);
  let pitch = pistol ? lerp(-0.85, 0.02, a) : lerp(-0.46, 0, a) + (e.reloadT > 0 ? 0.25 : 0); pitch = lerp(lerp(lerp(pitch, 0.3, run), 1.0, wall), -1.15, sw) + kick * 0.09;
  const yaw = pistol ? 0 : lerp(lerp(0.14, 0.0, a), 0.95, run), F = _hqF.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).transformDirection(_hqM2), U0 = _hqU.set(0, 1, 0).transformDirection(_hqM2);
  const Sd = _hqS.crossVectors(U0, F).normalize(), U = _hqA.crossVectors(F, Sd).normalize(); r.gun.quaternion.setFromRotationMatrix(_hqM.makeBasis(Sd, U, F)); if (e.gunCant) r.gun.rotateZ(-e.gunCant);
  const vp = vis ? vis.position : _hqB.set(0, 0, 0), k = r.hq === 'heavy' ? 0.02 : 0;
  if (pistol) { const an = _hqC.set(lerp(-0.1, -0.035, a), lerp(0.24, 0.585, a) - 0.12 * sw, lerp(lerp(0.32, 0.47, a), 0.24, wall) - 0.03 * kick); r.gun.position.copy(an).sub(_hqD.fromArray(gp.r).add(vp).applyQuaternion(r.gun.quaternion)); }
  else { const an = _hqC.set(lerp(lerp(-0.135, -0.105, a), -0.04, run), lerp(lerp(0.42, 0.535, a), 0.38, run) - 0.14 * sw, lerp(lerp(0.155, 0.135, a), 0.25, run) + k - 0.05 * wall - 0.035 * kick); r.gun.position.copy(an).sub(_hqD.fromArray(gp.butt).add(vp).applyQuaternion(r.gun.quaternion)); }
  r.gun.updateMatrix(); const tT = _hqTR.fromArray(gp.r).add(vp).applyMatrix4(r.gun.matrix), tS = _hqTL.fromArray(gp.l || gp.r).add(vp).applyMatrix4(r.gun.matrix), gq = r.gun.quaternion;
  if (pistol) { tS.copy(tT); tS.add(_hqW.set(0.03, -0.012, 0.012).applyQuaternion(gq)); }
  let mk = 0; if (e.reloadT > 0 && e.reloadDur) { mk = Math.sin(clamp(1 - e.reloadT / e.reloadDur, 0, 1) * Math.PI); tS.lerp(_hqW.set(0, -0.15, 0.11).applyQuaternion(gq).add(tT), mk); }
  const qT = _hqQ3.copy(gq).multiply(pistol ? HQS_Q.pist : HQS_Q.trig); hqsArm(r, r.armL, r.elL, r.handL, H.handL, tT, qT, _hqPT);
  const qS = _hqQ3.copy(gq).multiply(pistol ? HQS_Q.psup : HQS_Q.sup), reach = HQS.L1 + HQS.L2 - 0.012, S0 = r.armR.position, off = _hqE.copy(H.handR).applyQuaternion(qS).negate(), far = t => _hqW2.copy(t).add(off).distanceTo(S0) > reach;
  if (far(tS)) { const g0 = _hqG0.copy(tS), span = g0.distanceTo(tT), mx = span > 0.13 ? 1 - 0.12 / span : 0; let lo = 0, hi = 1; for (let i = 0; i < 12; i++) { const q = (lo + hi) / 2; tS.copy(g0).lerp(tT, q * mx); if (far(tS)) lo = q; else hi = q; } tS.copy(g0).lerp(tT, hi * mx); }
  hqsArm(r, r.armR, r.elR, r.handR, H.handR, tS, qS, _hqPS);
  if (!pistol) { r.head.rotation.x += 0.13 * a; r.head.rotation.z = 0.15 * a; } else r.head.rotation.z = 0;
}
const _hqsSeat0 = seatGun;
seatGun = function (e) { const r = e.rig; if (!r || !r.hq || !HQS.ready || !r.gun) return _hqsSeat0(e); try { hqsSeat(e); } catch (err) { if (!HQS.err) { HQS.err = String(err.stack || err); reportError(err); } } };
const hqsHands = r => { r.handL.quaternion.set(0, 0, 0, 1); r.handR.quaternion.set(0, 0, 0, 1); };
function hqsFeet(r) { const h = r.hips.rotation.x; for (const [l, k, f] of [[r.legL, r.knL, r.footL], [r.legR, r.knR, r.footR]]) { const p = h + l.rotation.x + k.rotation.x; f.rotation.x = clamp(-p, -0.55, 0.6) * (p > 0.6 ? clamp(1.6 - p, 0.25, 1) : 1); } }
const _hqsAnim = animEnemy;
animEnemy = function (e) {
  const r = e.rig; if (!r || !r.hq) return _hqsAnim.apply(this, arguments);
  if (!e.gcEyes) { HQS.dummy = HQS.dummy || new THREE.Object3D(); e.gcEyes = e.gcTail = HQS.dummy; }   // no painted-on eyes or scarf on these heads
  const x = _hqsAnim.apply(this, arguments); if (e._anSk) return x;
  if (e.crouchK > 0.01) { const q = r.legL.rotation.x, k = r.knL.rotation.x; r.legL.rotation.x = r.legR.rotation.x; r.knL.rotation.x = r.knR.rotation.x; r.legR.rotation.x = q; r.knR.rotation.x = k; }   // kneel on the right knee
  if (e.utW) hqsHands(r); hqsFeet(r); return x;
};
const _hqsZAnim = animZombie; animZombie = function (e) { const x = _hqsZAnim.apply(this, arguments); const r = e.rig; if (r && r.hq && !e.crawl) hqsFeet(r); return x; };
const _hqsPose = splPose; splPose = function (e, id) { const x = _hqsPose.apply(this, arguments); if (e.rig && e.rig.hq && id) hqsHands(e.rig); return x; };
const _hqsRag = makeRagdoll; makeRagdoll = function (e) { const r = e.rig; if (r && r.hq) { hqsHands(r); r.elL.rotation.y = r.elR.rotation.y = 0; r.footL.rotation.x = r.footR.rotation.x = 0.35; } return _hqsRag.apply(this, arguments); };
const _hqsZE = gcZombieEyes;
gcZombieEyes = function (e) {
  if (!e.rig || !e.rig.hq) return _hqsZE.apply(this, arguments); if (e.gcZE || e.dog || e.hhMob) return; e.gcZE = true; HQS.ze = HQS.ze || new THREE.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false }); HQS.zg = HQS.zg || new THREE.SphereGeometry(0.0125, 8, 6);
  const E = SOLDATA[e.rig.hq].eye[0]; for (const s of [-1, 1]) { const q = new THREE.Mesh(HQS.zg, HQS.ze); q.position.set(s * E[0], E[1] - 1.78, E[2] + 0.0016); e.rig.head.add(q); }
};
const _hqsMkZ = makeZombie; makeZombie = function () { const e = _hqsMkZ.apply(this, arguments); if (e && e.rig && e.rig.hq && Math.random() < 0.6) hqsShow(e.rig, e.rig.lod, false); return e; };   // most lost their helmet
/* ---------- your own body, looking down (polish184a.js): the legs, the belt and the bottom of the shirt, closed at the waist */
function hqsLegs(o, look) {
  const r = o.rig, id = r.hq + 'legs';
  if (look && !HQS.geo[id]) { const g = hqsGeo(r.hq, 0, false).clone(), b = g.attributes.skinIndex.array, w = g.attributes.skinWeight.array, x = g.index.array, k = [], up = i => { const q = w[i * 4] >= 0.5 ? b[i * 4] : b[i * 4 + 1]; return (q >= 1 && q <= 6) || q === 11 || q === 12; }, P0 = g.attributes.position.array, c = new Set();
    for (let i = 0; i < x.length; i += 3) if (!up(x[i]) && !up(x[i + 1]) && !up(x[i + 2])) k.push(x[i], x[i + 1], x[i + 2]);
    g.setIndex(k); let y = 0, X = 0, z0 = 9, z1 = -9; for (const i of k) if (P0[i * 3 + 1] > 1.03) c.add(i); for (const i of c) y += P0[i * 3 + 1] / c.size;
    for (const i of c) { X = Math.max(X, Math.abs(P0[i * 3])); z0 = Math.min(z0, P0[i * 3 + 2]); z1 = Math.max(z1, P0[i * 3 + 2]); } g.userData.cap = [y, X, z0, z1]; HQS.geo[id] = g; }
  if (o.hqLeg === look) return; o.hqLeg = look;
  if (look && !o.hqCap) { const q = HQS.geo[id].userData.cap, m = new THREE.MeshStandardMaterial({ map: r.skin.material.map, roughness: 0.95, envMapIntensity: 0.5 }), g = new THREE.CircleGeometry(1, 24), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.2 + u.getX(i) * 0.3, 0.4 + u.getY(i) * 0.3);
    o.hqCap = new THREE.Mesh(g, m); o.hqCap.rotation.x = -Math.PI / 2; o.hqCap.scale.set(q[1] * 0.97, (q[3] - q[2]) * 0.485, 1); r.hips.updateWorldMatrix(true, false); o.group.updateWorldMatrix(true, false);
    const h = SOLDATA[r.hq].joints.leg; o.hqCap.position.set(0, q[0] - 0.012 - (h ? h[1] : 0.98), (q[2] + q[3]) / 2); o.hqCap.castShadow = false; r.hips.add(o.hqCap); }
  if (o.hqCap) o.hqCap.visible = look;
  if (look) r.skin.geometry = HQS.geo[id]; else { r.lod = -1; hqsShow(r, 0, r.hw); }
  for (const q of [r.head, r.gun, o.splP, o.spl3K]) if (q) q.visible = !look;
}
/* ---------- level of detail by size on the screen */
const _hqsTick = tick;
tick = function () {
  const x = _hqsTick.apply(this, arguments);
  if (HQS.ready && !G.noRender && (HQS.n = (HQS.n + 1) % 8) === 0) try {
    const z = Math.tan(camera.fov * Math.PI / 360) / 0.767, c = camera.position, hi = /^(ultra|ultraplus)$/.test(qKey()) ? 1.35 : S.perfMode || /^low/.test(qKey()) ? 0.6 : 1;
    const f = (e, g) => { const r = e && e.rig; if (r && r.hq && g) { const d = Math.hypot(g.position.x - c.x, g.position.y - c.y, g.position.z - c.z) * z / hi; hqsShow(r, d < 7 ? 0 : d < 20 ? 1 : 2, r.hw); } };
    for (const e of enemies) f(e, e.group); for (const d of dying) f(d.e, d.e && d.e.group); } catch (e) {}
  return x;
};
window.HQS_GET = () => HQS;
