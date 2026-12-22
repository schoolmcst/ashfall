/* ================================================================== SOLDIERS PLUS (1.2.155)
   Follow-ups to the new soldiers (solreal.js), the owner said "do it all":
   5. YOUR SOLDIER: PROG.look = {b: body 0-2, t: skin tone, f: face (clean/stubble/beard/moustache/goatee), h: hair colour,
      s: scar, u: uniform (-1 = the body's own)}. Edited in the lobby (EDIT SOLDIER under your name tag, #solEd); your
      lobby soldier wears it and holds your gun with its camo, attachments AND charm (botguns.js reads e.charm). Online,
      other players see your skin, face and uniform (presence so = [t, f, h, s, u]; netMakeBot -> solNetApply).
   6. MOVES (in srSeat): the gun across the chest at a sprint, a kick on every shot, a dip on a weapon swap
      (botGunVisual wrapper sets swapT), high port when the muzzle would go into a wall (a ray every 0.3 s, near bots).
   7. FACES: every bot gets a seeded random look from makeEnemy (skin tone, beard / moustache / goatee, hair colour,
      scars), so a squad no longer looks like clones. Skin tone + uniform = a copy of the type's atlas with the skin
      swatch / camo repainted (cached per combination, SPL.mats); the face pieces are small meshes on the head bone.
   ================================================================== */
const SPL = { mats: {}, faceMats: {}, geos: null, ray: new THREE.Raycaster(), v: new THREE.Vector3(), d: new THREE.Vector3(), ed: false };
const SPL_BODY = ['rifleman', 'scout', 'heavy'], SPL_BODYN = ['RIFLEMAN', 'SCOUT', 'HEAVY'];
const SPL_TONE = [0xf1cdb0, 0xdcae8a, 0xc79a78, 0xa97c5c, 0x8a5e40, 0x5e3f2b], SPL_TONEN = ['FAIR', 'LIGHT', 'MEDIUM', 'TAN', 'BROWN', 'DARK'];
const SPL_FACEN = ['CLEAN SHAVEN', 'STUBBLE', 'FULL BEARD', 'MOUSTACHE', 'GOATEE'];
const SPL_HAIR = [0x17120e, 0x3a2616, 0x6b4a2a, 0x8f8a82, 0x8a3e1c], SPL_HAIRN = ['BLACK', 'DARK BROWN', 'BROWN', 'GREY', 'RED'];
const SPL_SCARN = ['NONE', 'CHEEK', 'BROW', 'BOTH'];
const SPL_UNI = [[0x4a5a3a, 0x2e3a24, 0x6b6a48, 31], [0xb59a6a, 0x8d7448, 0xd2bd8e, 32], [0x6a6e72, 0x4a4e52, 0x8a8e92, 33], [0x23262e, 0x17191f, 0x30343e, 34], [0x3f6a2a, 0x2a4a1c, 0x6a8a3a, 35], [0x4a3a5a, 0x2e2438, 0x6a5a7a, 36]];
const SPL_UNIN = ['WOODLAND', 'DESERT', 'URBAN', 'NIGHT', 'GREEN STASH', 'PURPLE HAZE'];
const splLook = () => { const l = PROG.look || {}; return { b: l.b | 0, t: l.t === undefined ? 2 : l.t | 0, f: l.f === undefined ? 1 : l.f | 0, h: l.h | 0, s: l.s | 0, u: l.u === undefined ? -1 : l.u | 0, w: l.w | 0, g: l.g | 0, p: l.p | 0 }; };
// a skinned material for a body + tone + uniform
function splMat(key, t, u) {
  const id = key + '|' + t + '|' + u; if (SPL.mats[id]) return SPL.mats[id];
  const base = SOLD.skinMats && SOLD.skinMats[key]; if (!base || !SOLD.mats[key] || !SOLD.mats[key].map) return null;
  const src = SOLD.mats[key].map.image, c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  if (u >= 0 && SPL_UNI[u]) { const q = SPL_UNI[u]; g.drawImage(camoCanvas(q[0], q[1], q[2], q[3]), 0, 0, 128, 112); }
  g.fillStyle = '#' + SPL_TONE[t].toString(16).padStart(6, '0'); g.fillRect(0, 112, 16, 16);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const m = base.clone(); m.map = tex; m.skinning = true;
  try { gcPatch(m, 'soldier'); } catch (e) {}
  return SPL.mats[id] = m;
}
function splFaceMat(col) { return SPL.faceMats[col] || (SPL.faceMats[col] = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: 0.9, metalness: 0 })); }
function splGeos() {
  if (SPL.geos) return SPL.geos;
  const sph = (ps, pl, ts, tl, sx, sy, sz, x, y, z) => { const g = new THREE.SphereGeometry(1, 18, 8, ps, pl, ts, tl); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
  const box = (w, h, d, x, y, z, rz) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
  return SPL.geos = {
    stub: sph(Math.PI / 2 - 1.1, 2.2, 2.0, 0.85, 0.1155, 0.123, 0.121, 0, 0, 0.009),
    beard: sph(Math.PI / 2 - 1.25, 2.5, 1.86, 1.05, 0.122, 0.13, 0.128, 0, -0.004, 0.006),
    must: box(0.046, 0.011, 0.014, 0, -0.07, 0.117),
    goat: sph(Math.PI / 2 - 0.55, 1.1, 2.2, 0.8, 0.118, 0.125, 0.124, 0, -0.002, 0.008),
    scarC: box(0.004, 0.034, 0.004, 0.052, -0.035, 0.103, 0.35), scarB: box(0.004, 0.026, 0.004, -0.04, 0.0, 0.116, -0.25),
  };
}
// dress one rig in a look (body type is the rig itself)
function splApply(e, look, key) {
  const r = e.rig; if (!r || !r.root) return; key = key || e.type || 'rifleman';
  const skin = r.root.getObjectByName('skin'); const m = skin && splMat(key, look.t, look.u); if (m) skin.material = m;
  const head = r.head; if (!head) return;
  if (e.splG) head.remove(e.splG); const grp = new THREE.Group(); grp.name = 'splFace'; e.splG = grp; head.add(grp);
  const G = splGeos(), hair = splFaceMat(SPL_HAIR[look.h] || SPL_HAIR[0]), add = (g, mt) => { const o = new THREE.Mesh(g, mt); o.castShadow = false; grp.add(o); };
  // the template's own stubble (part of srFace) is hidden behind a skin-coloured shell for clean faces, re-coloured for the rest
  const stubCol = new THREE.Color(SPL_TONE[look.t]).lerp(new THREE.Color(SPL_HAIR[look.h] || 0x17120e), look.f === 0 ? 0 : 0.55);
  add(G.stub, splFaceMat(stubCol.getHex()));
  if (look.f === 2) add(G.beard, hair);
  if (look.f === 3) add(G.must, hair);
  if (look.f === 4) { add(G.goat, hair); add(G.must, hair); }
  const scar = splFaceMat(new THREE.Color(SPL_TONE[look.t]).lerp(new THREE.Color(0xb86a6a), 0.55).getHex());
  if (look.s === 1 || look.s === 3) add(G.scarC, scar);
  if (look.s === 2 || look.s === 3) add(G.scarB, scar);
  grp.traverse(o => { if (o.isMesh) o.layers.mask = head.layers.mask; });
  e.look = look;
}
// seeded random look for a bot
function splRandom(seed) {
  let x = (seed * 9301 + 49297) % 233280; const R = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  return { t: (R() * SPL_TONE.length) | 0, f: (R() * SPL_FACEN.length) | 0, h: R() < 0.12 ? 3 : (R() * 3) | 0, s: R() < 0.25 ? 1 + ((R() * 3) | 0) : 0, u: -1 };
}
const _splMake = makeEnemy;
makeEnemy = function (type) {
  const e = _splMake.apply(this, arguments);
  try { if (SPL_BODY.includes(type) && e.rig && e.rig.root.getObjectByName('skin')) splApply(e, splRandom((Math.random() * 233280) | 0), type); } catch (err) {}
  return e;
};
// online: what I send, and dressing someone else's stand-in
function solNetLook() { const l = splLook(); return [l.t, l.f, l.h, l.s, l.u, l.w, l.g, l.p]; }
function solNetApply(e, so) {
  if (!Array.isArray(so) || !e || !e.rig) return; const n = (v, hi) => clamp(v | 0, 0, hi);
  splApply(e, { t: n(so[0], SPL_TONE.length - 1), f: n(so[1], SPL_FACEN.length - 1), h: n(so[2], SPL_HAIR.length - 1), s: n(so[3], 3), u: clamp(so[4] | 0, -1, SPL_UNI.length - 1), w: n(so[5], 9), g: n(so[6], 9), p: n(so[7], 9) }, e.type || 'rifleman');
}
/* ---------- moves: speed for the sprint carry, swap dips, the wall check */
const _splAnim = animEnemy;
animEnemy = function (e, dt, sp) {
  e.spd = sp || 0;
  if (e.swapT > 0) e.swapT -= dt;
  try {
    if (e.gunVis && !e.zombie && !G.noRender && (e.wallT = (e.wallT || 0) - dt) <= 0) {
      e.wallT = 0.3 + Math.random() * 0.1; e.wallW = 0;
      const g = e.group, p = g.position;
      if (typeof wallMeshes !== 'undefined' && camera && camera.position.distanceToSquared(p) < 35 * 35) {
        const len = (e.gunVis.userData.grips && e.gunVis.userData.grips.len) || 0.9, y = g.rotation.y;
        SPL.v.set(p.x, p.y + 1.42, p.z); SPL.d.set(Math.sin(y), 0, Math.cos(y)); SPL.ray.set(SPL.v, SPL.d); SPL.ray.far = len + 0.25;
        e.wallW = SPL.ray.intersectObjects(wallMeshes, false).length ? 1 : 0;
      }
    }
    e.wallK = lerp(e.wallK || 0, e.wallW || 0, Math.min(1, dt * 8));
  } catch (err) {}
  return _splAnim.apply(this, arguments);
};
const _splGunVis = botGunVisual;
botGunVisual = function (e, def) {
  if (e && e.gunVis && e.gunId && def && def.id !== e.gunId) e.swapT = 0.6;
  return _splGunVis.apply(this, arguments);
};
/* ---------- the lobby: my soldier wears my look and my charm; EDIT SOLDIER */
function splLookSig() { const l = splLook(); return JSON.stringify(l); }
const _splLr = lrTick;
lrTick = function (dt) {
  try {
    if (LR.built && LR.sq[0] && LR.g) {
      const e = LR.sq[0], l = splLook(), sig = JSON.stringify(l), key = SPL_BODY[l.b] || 'rifleman';
      if (e.lookSig !== sig) {
        if (e.bodyKey !== key) {
          LR.g.remove(e.group); const rig = cloneSoldier(key); rig.root.rotation.order = 'YXZ'; LR.g.add(rig.root);
          Object.assign(e, { rig, group: rig.root, gunVis: null, gunSig: '', bodyKey: key, type: key });
          lrLayers(e.group); MD.shN = Math.max(MD.shN || 0, 2);
        }
        splApply(e, l, key); e.lookSig = sig; MD.shN = Math.max(MD.shN || 0, 2);
      }
      let ch = null; try { const c = activeClass(); ch = charmFor(c.p); } catch (err) {}
      if (e.charm !== ch) { e.charm = ch; e.gunSig = ''; }
      for (let i = 1; i < LR.sq.length; i++) { const o = LR.sq[i]; if (!o.lookSig) { splApply(o, splRandom(i * 97 + 13), ['rifleman', 'scout', 'heavy', 'rifleman'][i]); o.lookSig = 'r'; } }
    }
  } catch (err) { reportError(err); }
  const r = _splLr.apply(this, arguments);
  try { splBtnTick(); } catch (err) {}
  return r;
};
function splBtnTick() {
  let b = $('solBtn');
  const show = typeof MD !== 'undefined' && MD.on && (MD.vk || 0) > 0.85 && curScreen === 'lobby' && LR.tags[0] && LR.tags[0].style.display === 'block' && !SPL.ed;
  if (!show) { if (b) b.style.display = 'none'; if (LR.tags[0] && LR.tags[0].style.marginTop) LR.tags[0].style.marginTop = ''; return; }
  if (!b) { b = document.createElement('button'); b.id = 'solBtn'; b.innerHTML = 'EDIT SOLDIER <em>O</em>'; b.onclick = () => splEdit(true); document.body.appendChild(b); }
  const t = LR.tags[0]; b.style.display = 'block'; b.style.left = t.style.left; t.style.marginTop = '-14px'; b.style.top = (parseFloat(t.style.top) - 10) + 'px';   // under the name, over the head
}
const SPL_ROWS = [['b', 'BODY', SPL_BODYN], ['t', 'SKIN', SPL_TONEN], ['f', 'FACE', SPL_FACEN], ['h', 'HAIR', SPL_HAIRN], ['s', 'SCARS', SPL_SCARN], ['u', 'UNIFORM', ['STANDARD ISSUE'].concat(SPL_UNIN)]];
function splEdit(on) {
  SPL.ed = on; let o = $('solEd');
  if (!on) { if (o) o.remove(); return; }
  if (!o) { o = document.createElement('div'); o.id = 'solEd'; document.body.appendChild(o);
    o.addEventListener('click', ev => { const b = ev.target.closest('[data-sl]'); if (!b) return; const [k, d] = b.dataset.sl.split(':'); if (k === 'x') { splEdit(false); return; }
      if (k === 'rnd') { const r = splRandom((Math.random() * 233280) | 0); PROG.look = Object.assign({ b: (Math.random() * 3) | 0 }, r, { u: Math.random() < 0.5 ? -1 : (Math.random() * SPL_UNI.length) | 0 }); }
      else { const row = SPL_ROWS.find(x => x[0] === k), l = splLook(), n = row[2].length, off = k === 'u' ? 1 : 0; l[k] = ((l[k] + off + (+d) + n) % n) - off; PROG.look = l; }
      saveProg(); try { sfx.ui(); } catch (e) {} splEdit(true); }); }
  const l = splLook();
  o.innerHTML = `<div class="sl-h">YOUR SOLDIER<small>WHAT YOUR SQUAD AND OTHER PLAYERS SEE</small></div>` +
    SPL_ROWS.map(([k, n, L]) => `<div class="sl-r"><span>${n}</span><button data-sl="${k}:-1">‹</button><b>${L[k === 'u' ? l[k] + 1 : l[k]]}</b><button data-sl="${k}:1">›</button></div>`).join('') +
    `<div class="sl-f"><button data-sl="rnd">RANDOM</button><button data-sl="x" data-close="1">DONE</button></div>`;
}
addEventListener('keydown', ev => {
  if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) return;
  if (SPL.ed && (ev.code === 'Escape' || ev.code === 'KeyO')) { ev.preventDefault(); ev.stopImmediatePropagation(); splEdit(false); return; }
  if (!SPL.ed && ev.code === 'KeyO' && curScreen === 'lobby' && typeof MD !== 'undefined' && MD.on) { ev.preventDefault(); splEdit(true); }
}, true);
(() => {
  const st = document.createElement('style');
  st.textContent = `#solBtn{position:fixed;transform:translateX(-50%);z-index:40;background:rgba(10,16,10,.82);border:1px solid rgba(150,230,130,.45);color:#d8f5c8;font:inherit;font-size:10px;letter-spacing:.16em;padding:5px 10px;cursor:pointer}
#solBtn em{font-style:normal;opacity:.6;margin-left:6px}#solBtn:hover{background:rgba(60,110,50,.9)}
#solEd{position:fixed;left:3vw;top:50%;transform:translateY(-50%);z-index:60;width:min(380px,90vw);background:rgba(8,12,9,.94);border:1px solid rgba(150,230,130,.35);padding:14px 16px;color:#e4f0de;font-size:12px;letter-spacing:.08em}
#solEd .sl-h{font-size:16px;letter-spacing:.2em;font-weight:800;color:#c8f5b0;margin-bottom:10px}#solEd .sl-h small{display:block;font-size:9px;letter-spacing:.14em;opacity:.6;font-weight:400;margin-top:3px}
#solEd .sl-r{display:grid;grid-template-columns:80px 30px 1fr 30px;align-items:center;gap:6px;margin:6px 0}#solEd .sl-r span{font-size:10px;letter-spacing:.16em;opacity:.7}
#solEd .sl-r b{text-align:center;font-size:12px;letter-spacing:.1em}#solEd button{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);color:#e4f0de;font:inherit;font-size:12px;padding:5px 0;cursor:pointer}
#solEd button:hover,#solEd button:focus{background:rgba(90,150,80,.45);outline:none}#solEd .sl-f{display:flex;gap:8px;margin-top:12px}#solEd .sl-f button{flex:1;font-size:11px;letter-spacing:.16em;padding:7px 0}`;
  document.head.appendChild(st);
})();
window.SPL_GET = () => SPL; window.SPL_API = { apply: splApply, random: splRandom, look: splLook, edit: splEdit, mat: splMat };
