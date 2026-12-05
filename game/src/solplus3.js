/* ================================================================== SOLDIERS PLUS 3 (1.2.157)
   5. MORE LOOKS in EDIT SOLDIER: FACE PAINT (a), MASK (m), BACKPACK (k), GLOVES (v), kept in PROG.look2 (splLook is a const
      that only knows the old keys). Four are earned outside multiplayer: ROTTEN face paint = zombies round 15, BONE gloves =
      zombies round 30, GROW PACK = win 5 HOTBOX HORDE missions, BURNOUT RAG mask = wave 10 of THE LONG NIGHT. Bots wear a
      backpack / mask / paint now and then.
   6. YOUR LOOK EVERYWHERE: online presence so carries the body type and the new pieces (so[8..12]); netMakeBot builds the
      right body (rifleman / scout / heavy). The death cam card shows a picture of whoever killed you in their own look,
      holding their gun (splShot of e.look).
   ================================================================== */
const SPL3 = { pics: {}, gl: {} };
const SPL3_ROWS = [
  ['a', 'FACE PAINT', ['NONE', 'WOODLAND STRIPES', 'EYE BLACK', 'WAR LINES', 'ROTTEN']],
  ['m', 'MASK', ['NONE', 'BANDANA', 'GAITER', 'LEAF BANDANA', 'BURNOUT RAG']],
  ['k', 'BACKPACK', ['NONE', 'ASSAULT PACK', 'RADIO PACK', 'HYDRATION', 'GROW PACK']],
  ['v', 'GLOVES', ['STANDARD', 'BLACK', 'TAN', 'GREEN', 'BONE']],
];
const spl3Z = () => { try { return zstCard()[0] | 0; } catch (e) { return 0; } };
const spl3H = () => { try { return hhLoad(); } catch (e) { return {}; } };
const SPL3_LOCK = {   // 'row:index' -> [test, how]
  'a:4': [() => spl3Z() >= 15, 'ZOMBIES ROUND 15'], 'v:4': [() => spl3Z() >= 30, 'ZOMBIES ROUND 30'],
  'k:4': [() => (spl3H().wins | 0) >= 5, 'WIN 5 HORDE MISSIONS'], 'm:4': [() => (spl3H().longBest | 0) >= 10, 'LONG NIGHT WAVE 10'],
};
const spl3Locked = (k, i) => { const L = SPL3_LOCK[k + ':' + i]; return !!(L && !window.SPL3_ALL && !L[0]()); };
const splLook2 = () => { const l = PROG.look2 || {}; return { a: l.a | 0, m: l.m | 0, k: l.k | 0, v: l.v | 0 }; };
const SPL3_GLC = [null, 0x16171a, 0x9a8460, 0x3a5a2a, 0xe0dccf];
const SPL3_MASKC = [null, 0x2a2e3a, 0x3a3f36, 0x2e6a2a, 0x5a4a32];
/* ---------- the editor: four more rows (locked picks are skipped) */
const _spl3Edit = splEdit;
splEdit = function (on) {
  const r = _spl3Edit.apply(this, arguments);
  try { const o = $('solEd'); if (on && o && !o.querySelector('.sl3')) {
    const l = splLook2(), rows = SPL3_ROWS.map(([k, n, L]) => `<div class="sl-r sl3"><span>${n}</span><button data-sl3="${k}:-1">‹</button><b>${L[l[k]]}</b><button data-sl3="${k}:1">›</button></div>`).join('');
    const lk = Object.entries(SPL3_LOCK).map(([id, [t, how]]) => { const [k, i] = id.split(':'), row = SPL3_ROWS.find(x => x[0] === k); return `<span class="${t() ? 'ok' : ''}">${row[2][+i]} · ${t() ? 'UNLOCKED' : how}</span>`; }).join('');
    const anchor = o.querySelector('.sl-lock') || o.querySelector('.sl-f');
    anchor.insertAdjacentHTML('beforebegin', rows + `<div class="sl-lock sl3l"><small>EARNED IN ZOMBIES AND HOTBOX HORDE</small>${lk}</div>`); } } catch (e) {}
  return r;
};
function spl3Step(k, d) {
  const row = SPL3_ROWS.find(x => x[0] === k); if (!row) return; const l = splLook2(), n = row[2].length; let i = l[k];
  for (let s = 0; s < n; s++) { i = (i + d + n) % n; if (!spl3Locked(k, i)) break; }
  l[k] = i; PROG.look2 = l; saveProg(); spl3Dirty();
}
function spl3Dirty() { try { if (LR.sq[0]) LR.sq[0].lookSig = ''; } catch (e) {} }
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('#solEd [data-sl3], #solEd [data-sl="rnd"]'); if (!b) return;
  if (b.dataset.sl === 'rnd') {   // the old handler re-rolls the rest; this rolls the new pieces too
    const l = {}; for (const [k, , L] of SPL3_ROWS) { let i = Math.random() < 0.5 ? 0 : (Math.random() * L.length) | 0; if (spl3Locked(k, i)) i = 0; l[k] = i; } PROG.look2 = l; spl3Dirty(); return; }
  ev.stopPropagation(); ev.preventDefault(); const [k, d] = b.dataset.sl3.split(':'); spl3Step(k, +d); try { sfx.ui(); } catch (e) {} splEdit(true);
}, true);
/* ---------- the pieces */
const spl3M = (col, o) => { o = Object.assign({}, o || {}); if (o.emissive) o.emissive = o.emissive.clone().convertSRGBToLinear(); return new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(col).convertSRGBToLinear(), roughness: 0.85, metalness: 0 }, o)); };
const SPL3_MAT = {}; const spl3Mat = (col, o) => SPL3_MAT[col + JSON.stringify(o || {})] || (SPL3_MAT[col + JSON.stringify(o || {})] = spl3M(col, o));
function spl3Paint(grp, a) {
  const add = (g, m, x, y, z, rz) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (rz) o.rotation.z = rz; grp.add(o); return o; };
  if (a === 1) { const m = spl3Mat(0x1f3a18); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.034, 0.006, 0.006), m, s * 0.043, -0.03, 0.104, s * 0.35); add(new THREE.BoxGeometry(0.03, 0.006, 0.006), m, s * 0.047, -0.044, 0.1, s * 0.35); } add(new THREE.BoxGeometry(0.06, 0.006, 0.006), spl3Mat(0x2e2a1a), 0, 0.012, 0.113); }
  if (a === 2) { const m = spl3Mat(0x0a0a0a, { roughness: 0.6 }); for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.026, 0.009, 0.006), m, s * 0.034, -0.029, 0.11); }
  if (a === 3) { const m = spl3Mat(0x3aff6a, { emissive: new THREE.Color(0x1a8a2a), roughness: 0.5 }); for (const s of [-1, 1]) for (const o of [0, 0.011]) add(new THREE.BoxGeometry(0.004, 0.032, 0.006), m, s * (0.04 + o), -0.04, 0.105 - o * 0.3); }
  if (a === 4) { const m = spl3Mat(0x6a7a5a, { roughness: 0.95 }), d = spl3Mat(0x3a2a22, { roughness: 0.95 });
    [[0.04, -0.03, 0.106, 0.016], [-0.045, -0.04, 0.102, 0.013], [0.02, -0.065, 0.104, 0.011], [-0.025, 0.005, 0.114, 0.012], [0.05, -0.005, 0.104, 0.01]].forEach(([x, y, z, r], i) => { const o = add(new THREE.SphereGeometry(r, 8, 6), i % 2 ? d : m, x, y, z); o.scale.z = 0.3; }); }
}
function spl3Mask(grp, m) {
  if (!m) return; const mt = spl3Mat(SPL3_MASKC[m]), dk = spl3Mat(new THREE.Color(SPL3_MASKC[m]).multiplyScalar(0.7).getHex());
  if (m === 2) { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.105, 0.11, 22, 1, true), mt); g.position.set(0, -0.085, 0.01); g.material.side = THREE.DoubleSide; grp.add(g); return; }
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.112, 0.075, 22, 1, true, -Math.PI * 0.58, Math.PI * 1.16), mt); f.position.set(0, -0.06, 0.004); f.material.side = THREE.DoubleSide; grp.add(f);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.07, 3), mt); tip.rotation.x = Math.PI; tip.scale.z = 0.25; tip.position.set(0, -0.125, 0.1); grp.add(tip);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), dk); knot.position.set(0, -0.045, -0.115); grp.add(knot);
  if (m === 3) { const lf = spl3Mat(0x8aff6a, { emissive: new THREE.Color(0x1a5a1a) }); for (let i = -2; i <= 2; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), lf); o.scale.set(0.6, 3 - Math.abs(i) * 0.6, 0.4); o.position.set(0.05 + Math.sin(i * 0.4) * 0.012, -0.06 + Math.cos(i * 0.4) * 0.012, 0.11); o.rotation.z = -i * 0.4; grp.add(o); } }
  if (m === 4) for (const [x, y] of [[-0.05, -0.1], [0.04, -0.115], [0.0, -0.1]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.03, 0.003), dk); o.position.set(x, y, 0.105); o.rotation.z = x * 6; grp.add(o); }
}
function spl3Pack(t, k, key) {
  if (!k || !t) return null; const g = new THREE.Group(); g.name = 'spl3Pack'; const heavy = key === 'heavy', sc = heavy ? 1.1 : key === 'scout' ? 0.92 : 1;
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const cloth = spl3Mat(k === 4 ? 0x6a5a3a : k === 3 ? 0x1a1c1e : 0x3e4430), dk = spl3Mat(0x1c1e1a), strap = spl3Mat(0x222420);
  if (k === 1) { add(new THREE.BoxGeometry(0.25, 0.25, 0.11), cloth, 0, 0.3, -0.19); add(new THREE.BoxGeometry(0.19, 0.1, 0.05), cloth, 0, 0.25, -0.255); add(new THREE.BoxGeometry(0.21, 0.02, 0.06), dk, 0, 0.33, -0.255);
    for (const x of [-0.145, 0.145]) add(new THREE.BoxGeometry(0.05, 0.16, 0.08), cloth, x, 0.27, -0.19);
    add(new THREE.CylinderGeometry(0.038, 0.038, 0.26, 10), spl3Mat(0x2a3a22), 0, 0.455, -0.18).rotation.z = Math.PI / 2; }
  if (k === 2) { add(new THREE.BoxGeometry(0.2, 0.22, 0.12), spl3Mat(0x23272a), 0, 0.31, -0.19); add(new THREE.BoxGeometry(0.15, 0.07, 0.02), spl3Mat(0x0e1012), 0, 0.36, -0.255);
    for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8), spl3Mat(0x8a8e92, { metalness: 0.6, roughness: 0.4 }), -0.05 + i * 0.05, 0.27, -0.255).rotation.x = Math.PI / 2;
    const ant = add(new THREE.CylinderGeometry(0.004, 0.007, 0.7, 6), spl3Mat(0x111111), 0.075, 0.76, -0.2); ant.rotation.z = -0.1;
    add(new THREE.SphereGeometry(0.01, 6, 4), spl3Mat(0xff3a2a, { emissive: new THREE.Color(0xff2a1a) }), -0.06, 0.38, -0.252); }
  if (k === 3) { add(new THREE.BoxGeometry(0.17, 0.27, 0.045), cloth, 0, 0.3, -0.165); add(new THREE.BoxGeometry(0.12, 0.05, 0.01), spl3Mat(0x3a8a4a), 0, 0.36, -0.19);
    const tb = add(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6), spl3Mat(0x14161a), 0.11, 0.38, -0.08); tb.rotation.x = 0.5; }
  if (k === 4) { add(new THREE.BoxGeometry(0.26, 0.24, 0.13), cloth, 0, 0.29, -0.2); add(new THREE.BoxGeometry(0.2, 0.08, 0.02), spl3Mat(0x2a4a1c), 0, 0.27, -0.27);
    add(new THREE.CylinderGeometry(0.06, 0.05, 0.08, 12), spl3Mat(0x8a5a32), 0, 0.45, -0.2);
    const lf = spl3Mat(0x4ab83a, { roughness: 0.6, emissive: new THREE.Color(0x0a2a08) }); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, o = add(new THREE.SphereGeometry(0.02, 8, 5), lf, Math.sin(a) * 0.09, 0.56 + Math.cos(a) * 0.08, -0.2); o.scale.set(0.55, 3.4 - Math.abs(i - 3) * 0.55, 0.35); o.rotation.z = -a; }
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 5), spl3Mat(0x3a6a2a), 0, 0.51, -0.2); }
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.035, 0.32, 0.012), strap, s * 0.085, 0.38, 0.28);   // shoulder straps on the chest
  g.scale.setScalar(sc); g.position.z = -0.15 * sc; g.traverse(o => { if (o.isMesh) o.layers.mask = t.layers.mask; }); t.add(g); return g;
}
function spl3Gloves(e, v) {
  const skin = e.rig.root.getObjectByName('skin'); if (!skin || !skin.material || !skin.material.map || !v) return;
  const cur = skin.material, id = cur.uuid + '|v' + v; if (SPL3.gl[id]) { skin.material = SPL3.gl[id]; return; }
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.drawImage(cur.map.image, 0, 0);
  g.fillStyle = '#' + new THREE.Color(SPL3_GLC[v]).getHexString(); g.fillRect(80, 112, 16, 16);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const m2 = cur.clone(); m2.map = tex; m2.skinning = true; try { gcPatch(m2, 'soldier'); } catch (er) {}
  skin.material = SPL3.gl[id] = m2;
}
const _spl3Apply = splApply;
splApply = function (e, look, key) {
  try { if (look && look.a === undefined && (look.me || (typeof LR !== 'undefined' && LR.sq && LR.sq[0] === e))) look = Object.assign({}, look, splLook2()); } catch (er) {}
  const r = _spl3Apply.call(this, e, look, key);
  try {
    key = key || e.type || 'rifleman'; e.look = look;
    if (e.splG) { spl3Paint(e.splG, look.a | 0); spl3Mask(e.splG, look.m | 0); e.splG.traverse(o => { if (o.isMesh) { o.layers.mask = e.rig.head.layers.mask; o.castShadow = false; } }); }
    if (e.spl3K) { e.spl3K.parent && e.spl3K.parent.remove(e.spl3K); e.spl3K = null; }
    e.spl3K = spl3Pack(e.rig.torso, look.k | 0, key);
    spl3Gloves(e, look.v | 0);
  } catch (er) {}
  return r;
};
const _spl3Rand = splRandom;
splRandom = function (seed) {
  const l = _spl3Rand.apply(this, arguments); let x = ((seed | 0) * 4421 + 91) % 9973; const R = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  l.a = R() < 0.18 ? 1 + ((R() * 3) | 0) : 0; l.m = R() < 0.15 ? 1 + ((R() * 3) | 0) : 0; l.k = R() < 0.35 ? 1 + ((R() * 3) | 0) : 0; l.v = R() < 0.4 ? 1 + ((R() * 3) | 0) : 0;
  return l;
};
/* ---------- online: body type + the new pieces */
const _spl3NetLook = solNetLook;
solNetLook = function () { const a = _spl3NetLook.apply(this, arguments), l = splLook(), l2 = splLook2(); return a.concat([l.b, l2.a, l2.m, l2.k, l2.v]); };
const _spl3NetApply = solNetApply;
solNetApply = function (e, so) {
  if (!Array.isArray(so) || !e || !e.rig) return; const n = (v, hi) => clamp(v | 0, 0, hi);
  const look = { t: n(so[0], SPL_TONE.length - 1), f: n(so[1], SPL_FACEN.length - 1), h: n(so[2], SPL_HAIR.length - 1), s: n(so[3], 3), u: clamp(so[4] | 0, -1, SPL_UNI.length - 1), w: n(so[5], 9), g: n(so[6], 9), p: n(so[7], 9),
    a: n(so[9], 4), m: n(so[10], 4), k: n(so[11], 4), v: n(so[12], 4) };
  splApply(e, look, e.type || 'rifleman');
};
const spl3Body = pr => { const b = pr && Array.isArray(pr.so) ? pr.so[8] | 0 : 0; return SPL_BODY[clamp(b, 0, 2)] || 'rifleman'; };
const _spl3MakeBot = netMakeBot;
netMakeBot = function (R, pr) {
  const type = spl3Body(pr); if (type === 'rifleman') return _spl3MakeBot.apply(this, arguments);
  const _mk = makeEnemy; makeEnemy = function (t) { const a = Array.from(arguments); a[0] = type; return _mk.apply(this, a); };
  try { return _spl3MakeBot.apply(this, arguments); } finally { makeEnemy = _mk; }
};
/* ---------- death cam: the killer's picture */
function spl3KillerPic(k) {
  if (!k || !k.rig || G.noRender || window.SPL_NOSHOT) return null;
  const key = k.type && SPL_BODY.includes(k.type) ? k.type : 'rifleman', look = k.look || splRandom(strHash(String(k.name || 'x')));
  const sig = (k.name || '') + JSON.stringify(look) + (k.gunId || '');
  if (SPL3.pics[sig]) return SPL3.pics[sig];
  let def = null; try { def = ARM[k.gunId] || null; } catch (e) {}
  const url = splShot(Object.assign({}, look, { me: 0 }), key, 'taunt', def, 0.5);
  const ks = Object.keys(SPL3.pics); if (ks.length > 12) delete SPL3.pics[ks[0]];
  return SPL3.pics[sig] = url;
}
const _spl3DC = startDeathCam;
startDeathCam = function () {
  const r = _spl3DC.apply(this, arguments);
  try {
    const card = document.querySelector('.kc-card'); let im = card && card.querySelector('.kc-sol');
    const k = G.dc && G.dc.killer, url = k ? spl3KillerPic(k) : null;
    if (card && url) { if (!im) { im = document.createElement('img'); im.className = 'kc-sol'; im.alt = ''; card.appendChild(im); } im.src = url; im.style.display = ''; card.classList.add('sol'); }
    else if (im) { im.style.display = 'none'; card.classList.remove('sol'); }
  } catch (e) { reportError(e); }
  return r;
};
(() => {
  const st = document.createElement('style');
  st.textContent = `#killcam .kc-card{position:relative}#killcam .kc-card.sol{padding-right:120px}#killcam .kc-card.bn.sol{padding-right:150px}
#killcam .kc-sol{position:absolute;right:4px;bottom:0;height:150%;filter:drop-shadow(0 4px 8px rgba(0,0,0,.7));pointer-events:none}
#solEd .sl3l{margin-top:8px}`;
  document.head.appendChild(st);
})();
window.SPL3_GET = () => SPL3; window.SPL3_API = { look2: splLook2, step: spl3Step, locked: spl3Locked, pic: spl3KillerPic, body: spl3Body };
