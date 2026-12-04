/* ================================================================== SOLDIERS PLUS 2 (1.2.156)
   4. MORE SOLDIER OPTIONS in EDIT SOLDIER: HEADWEAR (helmet / beanie / cap / hood / bandana: the helmet's atlas cell is
      repainted as the fabric, then a cuff, pom, brim or hood shell is added), GLASSES (shades / shooting / green lenses /
      round), PATCH (a canvas patch on the chest: leaf, skull, 420, STASH, smiley bud) and three unlockable UNIFORMS
      (TOP SHELF = prestige 1, SEASON STASH = battle pass tier 25, TROPHY CASE = 10 trophies; locked ones are skipped).
      PROG.look gets w / g / p; online they ride on presence so[5..7]. Bots get a random headwear / glasses now and then.
   5. PODIUM POSES: the results podium shows each of the top three as their soldier (yours in your look and gun) in an
      emote pose (splPose: wave / puff / dance / laugh / gg / taunt), rendered off-screen once per match (splShot).
   ================================================================== */
const SPL2 = { cells: {}, tex: {}, shot: null };
const SPL_HW = [['HELMET'], ['BEANIE', 0x1e2c19], ['CAP', 0x1b1d20], ['HOOD', 0x2c2e31], ['BANDANA', 0x24401c]];
const SPL_GL = [['NONE'], ['SHADES', 0x0a0a0c, 0x1a1a1c], ['SHOOTING', 0xe8c040, 0x2a2a2a], ['GREEN LENS', 0x2aa84a, 0x202020], ['ROUND', 0x5a3a8a, 0x9a9ea4]];
const SPL_PT = ['NONE', 'LEAF', 'SKULL', '420', 'STASH', 'SMILEY BUD'];
const SPL_UNLOCK = [   // [name, colours + seed, test, how]
  ['TOP SHELF', [0x1c3a2a, 0x0e1e14, 0x3a6a4a, 41], () => (PROG.pres | 0) >= 1, 'PRESTIGE 1'],
  ['SEASON STASH', [0x5a2a6a, 0x2a1238, 0x8a5aa0, 42], () => { try { return bpTier() >= 25; } catch (e) { return false; } }, 'PASS TIER 25'],
  ['TROPHY CASE', [0x2a3a5a, 0x141c2e, 0x6a8ab0, 43], () => Object.keys(PROG.ach || {}).length >= 10, '10 TROPHIES'],
];
const SPL_U0 = SPL_UNI.length;
for (const [n, c] of SPL_UNLOCK) { SPL_UNI.push(c); SPL_UNIN.push(n); }
const splRow = k => SPL_ROWS.find(r => r[0] === k);
splRow('u')[2] = ['STANDARD ISSUE'].concat(SPL_UNIN);
SPL_ROWS.push(['w', 'HEADWEAR', SPL_HW.map(x => x[0])], ['g', 'GLASSES', SPL_GL.map(x => x[0])], ['p', 'PATCH', SPL_PT]);
const splUniLocked = u => u >= SPL_U0 && !SPL_UNLOCK[u - SPL_U0][2]();
// the editor: uniforms skip locked ones; the label says how to get them
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('#solEd [data-sl^="u:"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  const d = +b.dataset.sl.split(':')[1], l = splLook(), n = SPL_UNI.length + 1; let u = l.u;
  for (let i = 0; i < n; i++) { u = ((u + 1 + d + n) % n) - 1; if (!splUniLocked(u)) break; }
  l.u = u; PROG.look = l; saveProg(); try { sfx.ui(); } catch (e) {} splEdit(true);
}, true);
const _spl2Edit = splEdit;
splEdit = function (on) {
  const r = _spl2Edit.apply(this, arguments);
  try { const o = $('solEd'); if (on && o && !o.querySelector('.sl-lock')) {
    const L = SPL_UNLOCK.map((x, i) => `<span class="${x[2]() ? 'ok' : ''}">${x[0]} · ${x[2]() ? 'UNLOCKED' : x[3]}</span>`).join('');
    o.querySelector('.sl-f').insertAdjacentHTML('beforebegin', `<div class="sl-lock"><small>UNLOCKABLE UNIFORMS</small>${L}</div>`); } } catch (e) {}
  return r;
};
// headwear colours the helmet cell of the atlas (cell 3 = x 48, row 112) and the rails / mount (goggle cell 4) to match
const _spl2Mat = splMat;
splMat = function (key, t, u, w) {
  const m = _spl2Mat.apply(this, arguments); if (!m || !(w > 0) || !SPL_HW[w]) return m;
  const id = key + '|' + t + '|' + u + '|w' + w; if (SPL2.cells[id]) return SPL2.cells[id];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.drawImage(m.map.image, 0, 0);
  const col = new THREE.Color(SPL_HW[w][1]), hx = '#' + col.getHexString(), dk = '#' + col.clone().multiplyScalar(0.7).getHexString();
  g.fillStyle = hx; g.fillRect(48, 112, 16, 16); g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 16; i += 2) g.fillRect(48, 112 + i, 16, 1);
  g.fillStyle = dk; g.fillRect(64, 112, 16, 16);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const m2 = m.clone(); m2.map = tex; m2.skinning = true; try { gcPatch(m2, 'soldier'); } catch (e) {}
  return SPL2.cells[id] = m2;
};
function spl2PatchTex(i) {
  if (SPL2.tex[i]) return SPL2.tex[i];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#15180f'; x.beginPath(); x.roundRect ? x.roundRect(2, 2, 60, 60, 10) : x.rect(2, 2, 60, 60); x.fill(); x.strokeStyle = '#7fd16b'; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#7fd16b'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const n = SPL_PT[i];
  if (n === 'LEAF') { for (let k = -3; k <= 3; k++) { x.save(); x.translate(32, 44); x.rotate(k * 0.42); x.beginPath(); x.ellipse(0, -16 + Math.abs(k) * 2.5, 3.5, 16 - Math.abs(k) * 3, 0, 0, Math.PI * 2); x.fill(); x.restore(); } x.fillRect(31, 40, 2, 16); }
  else if (n === 'SKULL') { x.fillStyle = '#e8e2d0'; x.beginPath(); x.arc(32, 28, 15, 0, Math.PI * 2); x.fill(); x.fillRect(23, 36, 18, 12); x.fillStyle = '#15180f'; x.beginPath(); x.arc(26, 28, 4.5, 0, 7); x.arc(38, 28, 4.5, 0, 7); x.fill(); for (let k = 0; k < 3; k++) x.fillRect(26 + k * 5, 42, 2, 6); }
  else if (n === '420') { x.font = 'bold 26px sans-serif'; x.fillText('420', 32, 34); }
  else if (n === 'STASH') { x.font = 'bold 15px sans-serif'; x.fillText('STASH', 32, 33); x.fillRect(12, 44, 40, 2); x.fillRect(12, 20, 40, 2); }
  else if (n === 'SMILEY BUD') { x.beginPath(); x.arc(32, 32, 19, 0, 7); x.fill(); x.fillStyle = '#15180f'; x.beginPath(); x.arc(25, 28, 3, 0, 7); x.arc(39, 28, 3, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = '#15180f'; x.beginPath(); x.arc(32, 33, 10, 0.3, Math.PI - 0.3); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return SPL2.tex[i] = t;
}
const spl2M = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(col), roughness: 0.85, metalness: 0 }, o || {}));
function spl2Hat(grp, w, scout) {
  const col = SPL_HW[w][1], m = spl2M(col), dk = spl2M(new THREE.Color(col).multiplyScalar(0.72).getHex()), add = (g, mt, x, y, z, rx) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); if (rx) o.rotation.x = rx; grp.add(o); return o; };
  const R = scout ? 0.13 : 0.15;
  if (w === 1) { add(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.045, 24, 1, true), dk, 0, 0.03, 0).material.side = THREE.DoubleSide; add(new THREE.SphereGeometry(0.03, 10, 8), dk, 0, scout ? 0.13 : 0.165, -0.005); }
  if (w === 2) { const b = add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20, 1, false, -Math.PI / 2, Math.PI), m, 0, 0.042, R * 0.78); b.scale.set(1, 1, 0.85); b.rotation.x = -0.12; add(new THREE.SphereGeometry(0.012, 6, 4), dk, 0, scout ? 0.125 : 0.162, 0); }
  if (w === 3) { const h = add(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), m, 0, 0.0, -0.025); h.scale.set(R + 0.016, 0.175, R + 0.022); h.rotation.x = -0.35; h.material.side = THREE.DoubleSide;
    add(new THREE.TorusGeometry(0.115, 0.014, 6, 20, Math.PI * 1.15), dk, 0, -0.02, 0.1, 0).rotation.z = -0.07; }
  if (w === 4) { add(new THREE.BoxGeometry(0.04, 0.03, 0.05), dk, 0, 0.03, -R - 0.01); const t = add(new THREE.BoxGeometry(0.03, 0.09, 0.008), dk, 0.02, -0.02, -R - 0.03); t.rotation.z = 0.3; }
}
function spl2Glasses(grp, gi) {
  const d = SPL_GL[gi]; if (!d || !d[1]) return;
  const lens = spl2M(d[1], { roughness: 0.08, metalness: 0.2, transparent: true, opacity: gi === 1 ? 0.95 : 0.82, emissive: new THREE.Color(d[1]).multiplyScalar(0.15) }), fr = spl2M(d[2], { roughness: 0.4, metalness: 0.5 });
  const L = (x) => { const o = new THREE.Mesh(gi === 4 ? new THREE.CylinderGeometry(0.017, 0.017, 0.004, 16) : new THREE.BoxGeometry(0.034, 0.02, 0.004), lens); if (gi === 4) o.rotation.x = Math.PI / 2; o.position.set(x, -0.012, 0.118); grp.add(o); };
  if (gi === 2) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.004), lens); o.position.set(0, -0.01, 0.119); grp.add(o); } else { L(-0.033); L(0.033); }
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.004, 0.004), fr); br.position.set(0, -0.004, 0.12); grp.add(br);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.11), fr); a.position.set(s * 0.06, -0.006, 0.065); grp.add(a); }
}
const _spl2Apply = splApply;
splApply = function (e, look, key) {
  const r = _spl2Apply.apply(this, arguments);
  try {
    key = key || e.type || 'rifleman';
    const w = look.w | 0, scout = key === 'scout';
    if (w > 0 && SPL_HW[w]) { const skin = e.rig.root.getObjectByName('skin'), m = skin && splMat(key, look.t, look.u, w); if (m) skin.material = m; }
    const grp = e.splG; if (grp) { if (w > 0 && SPL_HW[w]) spl2Hat(grp, w, scout); spl2Glasses(grp, look.g | 0); grp.traverse(o => { if (o.isMesh) { o.layers.mask = e.rig.head.layers.mask; o.castShadow = false; } }); }
    if (e.splP) { e.splP.parent && e.splP.parent.remove(e.splP); e.splP = null; }
    const pi = look.p | 0, t = e.rig.torso;
    if (pi > 0 && SPL_PT[pi] && t) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshStandardMaterial({ map: spl2PatchTex(pi), roughness: 0.9, transparent: true, alphaTest: 0.3 }));
      p.position.set(key === 'heavy' ? 0.1 : 0.085, key === 'heavy' ? 0.42 : 0.45, key === 'heavy' ? 0.2 : 0.168); p.name = 'splPatch'; p.layers.mask = t.layers.mask; t.add(p); e.splP = p;
    }
  } catch (err) {}
  return r;
};
const _spl2Rand = splRandom;
splRandom = function (seed) {
  const l = _spl2Rand.apply(this, arguments); let x = ((seed | 0) * 7919 + 17) % 9973; const R = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  l.w = R() < 0.3 ? 1 + ((R() * (SPL_HW.length - 1)) | 0) : 0; l.g = R() < 0.2 ? 1 + ((R() * (SPL_GL.length - 1)) | 0) : 0; l.p = 0;
  return l;
};
/* ---------- poses (podium + lobby emotes) */
function splPose(e, id, T, k) {
  const r = e.rig; if (!r || !id) return; k = k === undefined ? 1 : k;
  const S = (b, x, y, z) => { if (!b) return; b.rotation.x = lerp(b.rotation.x, x, k); b.rotation.y = lerp(b.rotation.y, y, k); b.rotation.z = lerp(b.rotation.z, z, k); };
  const s = Math.sin(T * 8), c = Math.cos(T * 7);
  if (id === 'wave') { S(r.armR, -2.75, 0, -0.35 + s * 0.28); S(r.elR, -0.45, 0, 0); S(r.armL, -0.15, 0, 0.12); S(r.elL, -0.25, 0, 0); }
  else if (id === 'puff') { S(r.armR, -1.25, -0.45, -0.15); S(r.elR, -2.25, 0, 0); S(r.armL, -0.2, 0, 0.12); S(r.elL, -0.3, 0, 0); S(r.head, -0.25 - Math.max(0, Math.sin(T * 1.6)) * 0.2, 0, 0); }
  else if (id === 'dance') { S(r.armL, -2.6 + Math.sin(T * 7) * 0.4, 0, 0.3); S(r.armR, -2.6 + c * 0.4, 0, -0.3); S(r.elL, -0.4, 0, 0); S(r.elR, -0.4, 0, 0); if (r.hips) r.hips.rotation.y = lerp(r.hips.rotation.y, Math.sin(T * 3.5) * 0.35, k); }
  else if (id === 'laugh') { S(r.armL, -0.55, 0.3, 0.25); S(r.armR, -0.55, -0.3, -0.25); S(r.elL, -1.25, 0, 0); S(r.elR, -1.25, 0, 0); if (r.torso) r.torso.rotation.x = lerp(r.torso.rotation.x, 0.22 + Math.abs(Math.sin(T * 9)) * 0.08, k); S(r.head, -0.3, 0, 0); }
  else if (id === 'gg') { S(r.armR, -1.5, -0.15, -0.15); S(r.elR, -1.45, 0, 0); S(r.armL, -0.15, 0, 0.12); S(r.elL, -0.25, 0, 0); }
  else if (id === 'taunt') { S(r.armL, -1.05, -0.65, 0.35); S(r.armR, -1.0, 0.65, -0.35); S(r.elL, -1.75, 0, 0); S(r.elR, -1.75, 0, 0); S(r.head, -0.12, 0.3, 0); }
  if (e.gunVis) e.gunVis.visible = k < 0.5;
}
/* ---------- podium pictures */
function splShot(look, key, pose, def, T) {
  const W = 200, H = 300;
  if (!SPL2.shot) {
    const sc = new THREE.Scene(); sc.environment = scene.environment || null;
    sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2620, 1.3)); const d1 = new THREE.DirectionalLight(0xfff0dc, 2.6); d1.position.set(1.2, 2.4, 2.2); sc.add(d1); const d2 = new THREE.DirectionalLight(0x9fd8ff, 1.0); d2.position.set(-2, 1.5, -1.5); sc.add(d2);
    const cam = new THREE.PerspectiveCamera(26, W / H, 0.05, 20); cam.position.set(0.35, 1.05, 4.3); cam.lookAt(0, 0.93, 0);
    const rt = new THREE.WebGLRenderTarget(W, H); rt.texture.encoding = THREE.sRGBEncoding;
    SPL2.shot = { sc, cam, rt, buf: new Uint8Array(W * H * 4) };
  }
  const S = SPL2.shot, rig = cloneSoldier(key); rig.root.rotation.order = 'YXZ';
  const e = { rig, group: rig.root, aim: 0, phase: 0.3, phase0: 0.7, flinch: 0, crouchK: 0, holding: false, reloadT: 0, los: false, crouchy: false, flashT: 0, type: key };
  S.sc.add(rig.root); rig.root.rotation.y = 0.12;
  try { if (def) botGunVisual(e, def, (typeof ATTS !== 'undefined' && ATTS[def.id]) || {}, look.me ? camoFor(def.id) : null); } catch (err) {}
  splApply(e, look, key);
  rig.root.traverse(o => { o.layers.set(0); o.frustumCulled = false; });
  try { animEnemy(e, 0.016, 0); } catch (err) {}
  splPose(e, pose, T || 0.6, 1); rig.root.updateMatrixWorld(true);
  const prevT = renderer.getRenderTarget(), prevCC = renderer.getClearColor(new THREE.Color()), prevCA = renderer.getClearAlpha();
  let url = null;
  try {
    renderer.setRenderTarget(S.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); try { renderer.info.reset(); } catch (err) {}
    renderer.render(S.sc, S.cam); renderer.readRenderTargetPixels(S.rt, 0, 0, W, H, S.buf);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H), row = W * 4;
    for (let y = 0; y < H; y++) img.data.set(S.buf.subarray((H - 1 - y) * row, (H - y) * row), y * row);
    cx.putImageData(img, 0, 0); url = cv.toDataURL();
  } finally { renderer.setRenderTarget(prevT); renderer.setClearColor(prevCC, prevCA); S.sc.remove(rig.root); }
  return url;
}
const SPL_BOTGUNS = ['kv47', 'marc', 'spectre', 'vanguard'];
const _spl2Pod = podiumHtml;
podiumHtml = function () {
  let h = _spl2Pod.apply(this, arguments); if (!h || G.noRender || window.SPL_NOSHOT) return h;
  try {
    const top = M.entries.slice().sort((a, b) => (b.score - a.score) || (b.kills - a.kills)).slice(0, 3), order = [top[1], top[0], top[2]], places = [2, 1, 3], ems = EMOTES.map(x => x.id);
    let i = 0;
    h = h.replace(/<div class="pod-em">[^<]*<\/div>/g, m => {
      let en; while (i < 3 && !order[i]) i++; en = order[i]; const place = places[i]; i++; if (!en) return m;
      let hash = 0; for (const ch of en.name || 'x') hash = (hash * 31 + ch.charCodeAt(0)) | 0; hash = Math.abs(hash);
      const look = en.isPlayer ? Object.assign(splLook(), { me: 1 }) : Object.assign(splRandom(hash), { b: hash % 3, u: -1 });
      const key = SPL_BODY[look.b] || 'rifleman', pose = en.isPlayer ? (PROG.emote || 'wave') : ems[(en.name.length + place) % ems.length];
      let def = null; try { def = en.isPlayer ? ARM[activeClass().p] : ARM[SPL_BOTGUNS[hash % SPL_BOTGUNS.length]] || ARMORY[0]; } catch (err) {}
      const url = splShot(look, key, pose, def, 0.4 + (hash % 10) / 10);
      return url ? `<div class="pod-em pod-sol"><img src="${url}" alt=""></div>` : m;
    });
  } catch (err) { reportError(err); }
  return h;
};
(() => {
  const st = document.createElement('style');
  st.textContent = `#solEd .sl-lock{margin-top:10px;font-size:9.5px;letter-spacing:.1em;display:flex;flex-direction:column;gap:2px;opacity:.8}#solEd .sl-lock small{font-size:9px;letter-spacing:.18em;opacity:.7}#solEd .sl-lock .ok{color:#9ef07a}
#solEd{max-height:92vh;overflow:auto}
.pod-em.pod-sol{animation:none;margin-bottom:-6px}.pod-sol img{height:170px;display:block;filter:drop-shadow(0 6px 10px rgba(0,0,0,.6))}.pod1 .pod-sol img{height:200px}`;
  document.head.appendChild(st);
})();
window.SPL2_GET = () => SPL2; window.SPL2_API = { pose: splPose, shot: splShot, locked: splUniLocked };
