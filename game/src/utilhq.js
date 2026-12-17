/* ================================================================== 1.2.211 REAL UTILITY: the equipment slot from hq/utility.py
   Every throwable and gadget is a Blender model at real size (HQ2_INDEX u_*): M67 frag, M84 stun, M18 smoke can (HOTBOX, SKUNK,
   HEALING SMOKE and WEED DECOY in their own colours), the sticky grenade, decoy, motion sensor, trophy system, throwing knife and
   molotov. Grenades lose their pin in your hand and their spoon flies off as they leave it; they come to rest lying on the
   ground instead of floating and spinning. The printed labels are canvas text in our own words. A thrown molotov's rag burns.
   While you hold the grenade button the item is in your hand, pin out. window.UT_OFF = old meshes; window.UT_GET for tests. */
const UT = { tpl: {}, mats: {}, spoons: [], held: null, heldK: '', heldT: 0, glow: null, n: 0 };
const UT_MODEL = { frag: 'u_frag', semtex: 'u_semtex', stun: 'u_stun', hotbox: 'u_m18', skunk: 'u_m18', healsmoke: 'u_m18', puppet: 'u_m18',
  decoy: 'u_decoy', sensor: 'u_sensor', trophy: 'u_trophy', knife: 'u_knife', molotov: 'u_molotov' };
// colours per kind: top (smoke colour / pad rim), band, led, label lines + text colour + label ground
const UT_LOOK = {
  frag: { band: 0xc9a21a, label: ['GRENADE HAND FRAG DELAY ASH-67', 'LOT STV-420 · STASH VALLEY WORKS'], ink: '#d9b630' },
  semtex: { band: 0xb07a22, top: 0xd0601a, led: 0x30ff40 },
  stun: { top: 0xd8d8d0, label: ['GRENADE HAND STUN ASH-84', 'DO NOT LOOK AT IT'], ink: '#e6e6dc', ground: '#1d2023' },
  hotbox: { top: 0xdedfd8, band: 0xdedfd8, label: ['GRENADE SMOKE HOTBOX', 'WHITE · ASH-18 · 14 SEC'], ink: '#e9e9e1' },
  skunk: { top: 0x6aae2a, band: 0x6aae2a, label: ['GRENADE SKUNK BOMB', 'GREEN · STINKS · ASH-18S'], ink: '#9ae05a' },
  healsmoke: { top: 0x9ae6a8, band: 0xf2f2f2, label: ['GRENADE SMOKE HEALING', 'BREATHE IN · ASH-18H'], ink: '#c6f5cf' },
  puppet: { top: 0x8a5ad8, band: 0x6aff3a, label: ['WEED DECOY', 'A SMOKE BUDDY · ASH-18D'], ink: '#c6a6ff' },
  decoy: { band: 0xd09a2a, led: 0xffb03a, label: ['DECOY · NOISE MAKER', 'STASH VALLEY WORKS'], ink: '#d9b630' },
  sensor: { band: 0x2a8ad0, led: 0x3ab8ff },
  trophy: { led: 0xff4a3a },
  knife: {},
  molotov: { label: ['STASH VALLEY RESERVE', '0.5 L · 40% · PRODUCT OF THE VALLEY'], ink: '#3a2414', ground: '#e8dcc0', paper: 1 },
};
const UT_BASE = { od: [0x404733, 0.62, 0.25], grey: [0x8a8d90, 0.42, 0.75], metal: [0x2a2c2f, 0.5, 0.7], steel: [0xa4a8ac, 0.28, 0.95], poly: [0x141516, 0.7, 0.0],
  rubber: [0x101010, 0.9, 0.0], cloth: [0x8a7a5c, 0.95, 0.0], cord: [0x23261f, 0.9, 0.0], top: [0xdddddd, 0.6, 0.2], band: [0xc9a21a, 0.6, 0.15],
  lens: [0x1a2024, 0.08, 0.2], label: [0x404733, 0.62, 0.2] };
const UT_KIND = { od: 'metal', grey: 'metal', metal: 'metal', steel: 'steel', poly: 'poly', rubber: 'rubber', cloth: 'rubber', cord: 'rubber' };
function utOn() { return !window.UT_OFF && typeof hq2For === 'function'; }
function utLabelTex(kind, L, lab) {
  // the canvas has the label's real proportions (circumference x height); the text goes round it twice
  const circ = Math.PI * 2 * (lab ? lab[2] : 0.03), hgt = lab ? lab[1] - lab[0] : 0.01, W = 1024, Hh = Math.max(48, Math.min(512, Math.round(W * hgt / circ / 8) * 8));
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'), px = W / circ;   // pixels per metre
  x.fillStyle = L.ground || '#404733'; x.fillRect(0, 0, W, Hh);
  const f1 = Math.min(Hh * 0.34, 0.0062 * px * (L.big || 1)), f2 = Math.min(Hh * 0.22, 0.0042 * px * (L.big || 1));
  if (L.paper) { x.strokeStyle = '#7a1a14'; x.lineWidth = 4; x.strokeRect(6, 6, W / 2 - 12, Hh - 12); x.strokeRect(W / 2 + 6, 6, W / 2 - 12, Hh - 12); }
  x.fillStyle = L.ink || '#ddd'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const half of [W / 4, W * 3 / 4]) { x.font = `bold ${f1}px Arial, sans-serif`; x.fillText(L.label[0], half, Hh / 2 - f1 * 0.62, W / 2 - 24); x.font = `${f2}px Arial, sans-serif`; x.fillText(L.label[1] || '', half, Hh / 2 + f2 * 0.9, W / 2 - 24); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t;
}
function utMat(kind, mk, lab) {
  const key = kind + ':' + mk; if (UT.mats[key]) return UT.mats[key];
  const L = UT_LOOK[kind] || {}; let m;
  if (mk === 'glass') m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x5a2c0c).convertSRGBToLinear(), roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.5, depthWrite: false, envMapIntensity: 1.6 });
  else if (mk === 'fuel') m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb06a12).convertSRGBToLinear(), roughness: 0.1, metalness: 0.0, transparent: true, opacity: 0.8, envMapIntensity: 0.6 });
  else if (mk === 'led') { const c = L.led || 0xff3a3a; m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.2, roughness: 0.3, toneMapped: false }); m.color.convertSRGBToLinear(); }
  else {
    const b = UT_BASE[mk] || UT_BASE.metal; let col = b[0];
    if (mk === 'top' && L.top !== undefined) col = L.top; if (mk === 'band' && L.band !== undefined) col = L.band;
    if (kind === 'hotbox' || kind === 'skunk' || kind === 'healsmoke' || kind === 'puppet') { if (mk === 'od' || mk === 'label') col = 0x3e4531; }
    if (kind === 'stun' && (mk === 'metal' || mk === 'label')) col = 0x23262a;
    m = new THREE.MeshStandardMaterial({ color: col, roughness: b[1], metalness: b[2] }); m.color.convertSRGBToLinear();
    if (mk === 'label' && L.label) { m.map = utLabelTex(kind, L, lab); m.color.setHex(0xffffff); if (L.paper) { m.roughness = 0.85; m.metalness = 0; } }
    if (UT_KIND[mk] && typeof gv2Patch === 'function') try { gv2Patch(m, UT_KIND[mk]); } catch (e) {}
  }
  return (UT.mats[key] = m);
}
// the label rings get cylinder UVs (the packer's are planar)
function utLabelUV(geo, lab) {
  if (geo.userData.utuv) return; geo.userData.utuv = 1;
  const p = geo.attributes.position, uv = geo.attributes.uv, y0 = lab[0], y1 = lab[1];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); uv.setXY(i, 0.5 - Math.atan2(x, -z) / (Math.PI * 2), (y - y0) / (y1 - y0)); }
  uv.needsUpdate = true;
}
// one template per kind; utMake clones it (geometry and materials shared)
function utTpl(kind) {
  if (UT.tpl[kind] !== undefined) return UT.tpl[kind];
  const id = UT_MODEL[kind], H = id && hq2For(id); if (!H) return null;   // not decoded yet: try again later
  const g = new THREE.Group(); g.name = 'ut_' + kind; const A = H.anch || {};
  for (const part in H.parts) {
    const holder = new THREE.Group(); holder.name = 'utp_' + part; const pv = H.pivots[part] || [0, 0, 0]; if (part !== 'body') holder.position.set(pv[0], pv[1], pv[2]);
    for (const mk in H.parts[part]) {
      const geo = H.parts[part][mk]; if (mk === 'label' && A.label) utLabelUV(geo, A.label);
      const m = new THREE.Mesh(geo, utMat(kind, mk, A.label)); m.castShadow = mk !== 'glass' && mk !== 'fuel'; m.receiveShadow = true; m.name = 'utm_' + mk;
      if (mk === 'glass') m.renderOrder = 3; if (mk === 'fuel') m.renderOrder = 2;
      holder.add(m);
    }
    g.add(holder);
  }
  g.userData.ut = { kind, r: A.r || 0.03, h: A.h || 0.1, type: A.kind || 'grenade' };
  return (UT.tpl[kind] = g);
}
function utMake(kind) {
  if (!utOn() || !UT_MODEL[kind]) return null;
  const t = utTpl(kind); if (!t) return null;
  const o = t.clone(); o.userData = { ut: Object.assign({}, t.userData.ut) }; UT.n++; return o;
}
const utPart = (o, p) => o && o.getObjectByName('utp_' + p);
function utLedPos(o) { const b = new THREE.Box3(); let any = false; o.updateMatrixWorld(true); o.traverse(m => { if (m.isMesh && m.name === 'utm_led') { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); any = true; } }); return any ? o.worldToLocal(b.getCenter(new THREE.Vector3())) : null; }
function utGlow(col) {
  if (!UT.glow) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); UT.glow = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: UT.glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.scale.setScalar(0.035); return s;
}
// ---------------------------------------------------------------- thrown: swap the old mesh for the model as soon as it is in the air
function utSwap(g) {
  g.ut = 1; const kind = g.proj === 'knife' ? 'knife' : g.proj ? null : g.kind; if (!kind) return;
  const o = utMake(kind); if (!o || !g.m) return;
  const old = g.m; o.position.copy(old.position); o.quaternion.copy(old.quaternion);
  if (old.parent) old.parent.add(o); old.parent && old.parent.remove(old); g.m = o;
  if (kind === 'knife') { o.rotation.order = old.rotation.order; return; }
  const inner = new THREE.Group(); while (o.children.length) inner.add(o.children[0]); o.add(inner); g.utIn = inner;
  const pin = utPart(inner, 'pin'), spoon = utPart(inner, 'spoon');
  if (pin) pin.visible = false;
  if (spoon) { spoon.visible = false; utSpoonFly(o, spoon, g); }
  if (kind === 'molotov') { const f = utFlame(); f.position.set(0, 0.163, 0); inner.add(f); g.utFlame = f; }
}
function utSpoonFly(o, spoon, g) {
  o.updateMatrixWorld(true); const s = spoon.clone(); s.visible = true; spoon.getWorldPosition(s.position); spoon.getWorldQuaternion(s.quaternion); scene.add(s);
  const a = Math.random() * TAU; UT.spoons.push({ s, vx: (g.vx || 0) * 0.35 + Math.cos(a) * 1.6, vy: (g.vy || 0) * 0.3 + 2.2, vz: (g.vz || 0) * 0.35 + Math.sin(a) * 1.6, wx: 14 + Math.random() * 10, wz: 9, t: 0, rest: 0 });
  while (UT.spoons.length > 24) { const q = UT.spoons.shift(); scene.remove(q.s); }
  try { if (sfx.tick) sfx.tick(at(o.position.x, o.position.z, 6)); } catch (e) {}
}
function utSpoonTick(dt) {
  for (let i = UT.spoons.length - 1; i >= 0; i--) {
    const q = UT.spoons[i]; q.t += dt; if (q.t > (q.life || 25)) { scene.remove(q.s); UT.spoons.splice(i, 1); continue; }
    if (q.rest) continue;
    q.vy -= 13 * dt; q.s.position.x += q.vx * dt; q.s.position.y += q.vy * dt; q.s.position.z += q.vz * dt; q.s.rotation.x += q.wx * dt; q.s.rotation.z += q.wz * dt;
    const gy = groundAt(q.s.position.x, q.s.position.z, q.s.position.y + 0.2) + 0.004;
    if (q.s.position.y < gy) { q.s.position.y = gy; if (Math.abs(q.vy) < 1.2) { q.rest = 1; q.s.rotation.set(Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1), Math.random() * TAU, 0); } else { q.vy = -q.vy * 0.3; q.vx *= 0.5; q.vz *= 0.5; q.wx *= 0.5; } }
  }
}
// a grenade that has stopped lies on its side on the ground (the physics keeps its centre 9 cm up)
function utRest(g, dt) {
  const m = g.m, inner = g.utIn; if (!inner || g.stuck) return;
  const slow = g.vy === 0 && Math.abs(g.vx) + Math.abs(g.vz) < 0.35;
  if (!slow) return;
  if (!g.utRest) { g.utRest = { yaw: Math.random() * TAU, roll: Math.random() < 0.5 ? 1 : -1 }; }
  const u = m.userData.ut || {}, up = u.kind === 'trophy' || u.kind === 'sensor', tall = !up && u.h > u.r * 2.2, R = up ? 0.002 : u.r;   // gadgets stand, cans lie
  m.rotation.set(0, g.utRest.yaw, up ? 0 : tall ? Math.PI / 2 * g.utRest.roll : 0.15);
  const gy = groundAt(m.position.x, m.position.z, m.position.y + 0.1);
  inner.position.set(0, (gy + R + 0.001) - m.position.y, 0).applyQuaternion(m.quaternion.clone().invert());   // straight down in the world
}
// a burning rag
function utFlame() {
  if (!UT.flameTex) { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 46, 1, 16, 40, 26); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.35, 'rgba(255,170,40,.9)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = gr; x.beginPath(); x.ellipse(16, 38, 13, 26, 0, 0, TAU); x.fill(); UT.flameTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: UT.flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.scale.set(0.05, 0.1, 1); s.center.set(0.5, 0.15); return s;
}
if (typeof updateGrenades === 'function') {
  const _utUG = updateGrenades;
  updateGrenades = function (dt) {
    if (utOn()) for (const g of grenadesInFlight) if (!g.ut) try { utSwap(g); } catch (e) { g.ut = 1; }
    const r = _utUG.apply(this, arguments);
    try { for (const g of grenadesInFlight) { if (g.utIn) utRest(g, dt); if (g.utFlame) { const k = 0.8 + Math.random() * 0.5; g.utFlame.scale.set(0.05 * k, 0.1 * k, 1); } } utSpoonTick(dt); } catch (e) {}
    return r;
  };
}
// ---------------------------------------------------------------- deployed gadgets (tactical.js): the real models with an LED glow
if (typeof tacMesh === 'function') {
  const _utTac = tacMesh;
  tacMesh = function (col, glow, h) {
    const kind = h < 0.2 ? 'decoy' : h < 0.3 ? 'sensor' : 'trophy', o = utMake(kind);
    if (!o) return _utTac.apply(this, arguments);
    const g = new THREE.Group(); g.add(o); const lp = utLedPos(o) || new THREE.Vector3(0, (o.userData.ut.h || 0.1), 0);
    const l = utGlow(glow); l.position.copy(lp); (kind === 'trophy' ? (utPart(o, 'head') || o) : o).add(l);
    if (kind === 'trophy') { const hd = utPart(o, 'head'); if (hd) l.position.sub(hd.position); }
    if (kind === 'decoy') { o.rotation.z = Math.PI / 2; o.position.y = 0.0262; l.position.copy(lp); }
    if (kind === 'sensor') o.position.y = 0.002;
    g.userData.light = l; g.userData.ut = o; return g;
  };
}
if (typeof tacTick === 'function') {
  const _utTT = tacTick;
  tacTick = function (dt) {
    const r = _utTT.apply(this, arguments);
    try { for (const t of TAC.trophies) { const o = t.m.userData.ut; if (!o) continue; for (const c of o.children) if (c.name !== 'utp_head') c.rotation.y = -t.m.rotation.y; } } catch (e) {}
    return r;
  };
}
// ---------------------------------------------------------------- in your hand while you hold the grenade button
function utHeldTick(dt) {
  const hold = utOn() && G.state === 'playing' && G.nadeHold != null && G.time - G.nadeHold > 0.12 && G.grenades > 0 && UT_MODEL[G.equip] && typeof vmCamera !== 'undefined';
  const quick = !!UT.quick && utOn() && G.state === 'playing' && typeof vmCamera !== 'undefined', want = hold || quick;
  if (quick) {   // a fast tap (or a throw-back): the whole pull plays quickly, then the swing
    UT.thr = 0; UT.heldT = clamp(UT.heldT + dt * 14, 0, 1); UT.pullT = (UT.pullT || 0) + Math.min(dt, 0.05) * 3.2;
    if (UT.pullT >= utRel() + 0.05) { UT.quick = 0; UT.thr = 0.0001; }
  } else if (hold) { UT.thr = 0; UT.heldT = clamp(UT.heldT + dt * 6, 0, 1); UT.pullT = window.UT_T != null ? window.UT_T : (UT.pullT || 0) + Math.min(dt, 0.05); if (window.UT_T != null) UT.heldT = 1; }
  else if (UT.held && UT.held.visible && UT.heldT > 0.3 && !UT.thr && G.state === 'playing') UT.thr = 0.0001;   // let go = throw swing
  if (!want) {
    if (UT.thr > 0) { UT.thr += dt; if (UT.thr > 0.16) { UT.thr = 0; UT.heldT = 0; } }
    else UT.heldT = clamp(UT.heldT - dt * 6, 0, 1);
  }
  utCookTick(hold);
  if (!want && UT.heldT <= 0) { if (UT.held) { UT.held.parent && UT.held.parent.remove(UT.held); UT.held = null; } if (UT.lh) { UT.lh.parent && UT.lh.parent.remove(UT.lh); UT.lh = null; } UT.pullT = 0; UT.forceK = null; return; }
  if (!UT.held || UT.heldK !== (UT.forceK || G.equip)) utHeldBuild();
  if (!UT.held) return;
  const k = UT.heldT, e = k * k * (3 - 2 * k), H = UT.held;
  H.visible = k > 0.01;
  // right hand: up into view, a small twist away while the pin comes out, then the throw swing forward over the shoulder
  const t = UT.pullT || 0, tw = utBump(t, 0.2, 0.32, 0.5) * 0.12;
  H.position.set(0.11, -0.1 - (1 - e) * 0.16 + Math.sin(NOW * 1.8) * 0.002, -0.34);
  H.rotation.set(0.12, -0.3 - tw, 0.12 + tw * 0.6);
  { const hd = UT_HOLD[UT.heldK] || {}; H.position.y += hd.gy || 0; H.position.z += hd.gz || 0; }
  if (UT.heldK === 'knife' && UT.item) {   // spun through the fingers twice, then flipped into a pinch grip for the throw
    const sp = utEase(t / 0.45), fl = utEase((t - 0.45) / 0.18);
    UT.item.quaternion.copy(UT.base); UT.item.rotateY(sp * TAU * 2); UT.item.rotateX(-0.55 * fl);
    if (t > 0.02 && !UT.whir) { UT.whir = 1; try { burst(0.18, 2600, 0.04, 'bandpass'); } catch (er) {} }
    if (t > 0.5 && UT.whir === 1) { UT.whir = 2; try { tone(1900, 0.03, 0.03, 'triangle', 1500); } catch (er) {} }
  }
  if (UT.blink) {   // armed: the light blinks (the sticky grenade beeps with it)
    const on = UT.armed && (UT.heldK === 'semtex' ? (NOW * 2.5) % 1 < 0.35 : true);
    UT.blink.visible = !!on;
    if (UT.heldK === 'semtex' && UT.armed) { const n = Math.floor(NOW * 2.5); if (n !== UT.bp) { UT.bp = n; try { tone(2400, 0.05, 0.025, 'square'); } catch (er) {} } }
  }
  if (UT.thr > 0) { const q = UT.thr / 0.16, s2 = q * q; H.position.x -= 0.05 * q; H.position.y += 0.11 * Math.sin(q * Math.PI * 0.8); H.position.z -= 0.28 * s2; H.rotation.x -= 1.1 * q; }
  utLeftTick(t);
}
// when the left hand lets go (the trophy's head takes longer to turn)
const utRel = () => UT.lhKind === 'twist' ? 0.5 : 0.42;
// 6: cooking a frag: a tick every second, every quarter second in the last one, the pad rumbling harder each time
function utCookTick(hold) {
  const ok = hold && typeof p72Cookable === 'function' && p72Cookable() && G.time - G.nadeHold > 0.3;
  if (!ok) { UT.ckN = 0; return; }
  const c = G.time - G.nadeHold - 0.3, fuse = (EQUIP.frag || {}).fuse || 2.2;
  if (!UT.ckN) UT.ckN = Math.min(1, fuse - 1);
  if (c >= UT.ckN) {
    const left = fuse - c, late = left < 1.1, k = clamp(1 - left / fuse, 0, 1);
    try { tone(late ? 1650 : 1250, 0.035, 0.05 + 0.04 * k, 'square', late ? 1400 : 1000); burst(0.02, 4000, 0.04, 'highpass'); } catch (er) {}
    try { rumble(0.15 + 0.6 * k, 0.2 + 0.6 * k, late ? 60 : 90); } catch (er) {}
    UT.ck = (UT.ck || 0) + 1; UT.ckN = late ? c + 0.25 : Math.min(c + 1, fuse - 1);
  }
}
const utBump = (t, a, b, c) => t < a ? 0 : t < b ? (t - a) / (b - a) : t < c ? 1 - (t - b) / (c - b) : 0;
const utEase = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function utHeldBuild() {
  if (UT.held) { UT.held.parent && UT.held.parent.remove(UT.held); UT.held = null; }
  if (UT.lh) { UT.lh.parent && UT.lh.parent.remove(UT.lh); UT.lh = null; }
  const KK = UT.forceK || G.equip, o = utMake(KK); if (!o) return; UT.heldK = KK; UT.pin = utPart(o, 'pin'); UT.pinOut = 0; UT.lit = 0; UT.item = o;
  const H = UT_HOLD[KK] || UT_HOLD.frag, g = new THREE.Group();
  o.rotation.set(H.rx || 0, H.ry === undefined ? -Math.PI / 2 : H.ry, 0); o.position.set(0, H.y || 0, H.z || 0);   // the spoon against the palm
  g.add(o);
  try { const h = (UT.hRt || (UT.hRt = makeHandR(-0.009, 0, 0))).clone();   /* 1.2.214: built once, cloned (7 ms each pull) */ const q = 0.75 + 0.25 * H.sx; h.scale.set(q, q, q); h.position.set(0.012, -0.028 - (H.hy || 0), 0.03); g.add(h); } catch (e) {}
  g.traverse(m => { if (m.isMesh) { m.castShadow = false; m.frustumCulled = false; } });
  UT.held = g; vmCamera.add(g);
  // the left hand: pulls the pin, or flicks a lighter for the molotov
  const K = UT.heldK; UT.lhKind = UT.pin ? 'pin' : K === 'molotov' ? 'lighter' : K === 'decoy' || K === 'sensor' ? 'press' : K === 'trophy' ? 'twist' : null;
  UT.ledP = utLedPos(o) || new THREE.Vector3(0, (o.userData.ut && o.userData.ut.h) || 0.08, 0); UT.armed = 0; UT.pinDrop = 0; UT.whir = 0;
  UT.head = utPart(o, 'head'); UT.base = o.quaternion.clone();
  if (UT.pin && UT.pullT > 0.5) UT.pin.visible = false;   // a thrown-back grenade: the pin is long gone
  if (K === 'semtex' || UT.lhKind === 'press' || K === 'trophy') { const col = K === 'semtex' ? 0xff2a20 : ((UT_LOOK[K] || {}).led || 0x30ff40); const l = utGlow(col); l.position.copy(UT.ledP); l.scale.setScalar(0.022); l.visible = false; (UT.head && K === 'trophy' ? UT.head : o).add(l); if (UT.head && K === 'trophy') l.position.sub(UT.head.position); UT.blink = l; } else UT.blink = null;
  if (UT.lhKind) {
    const L = new THREE.Group(), hand = (UT.hLt || (UT.hLt = makeHandL(0, 0, 0, 1))).clone(); hand.scale.setScalar(0.75); L.add(hand);
    if (UT.lhKind === 'lighter') {   // a plastic lighter in the fingers, its flame
      const lt = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x2f8a3a).convertSRGBToLinear(), roughness: 0.35 }), mm = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.9, roughness: 0.35 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.06, 0.012), bm); lt.add(body);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.011), mm); cap.position.y = 0.036; lt.add(cap);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 12), mm); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 0.045, 0.002); lt.add(wheel);
      const f = utFlame(); f.scale.set(0.018, 0.034, 1); f.position.set(0, 0.044, 0); f.visible = false; lt.add(f); UT.ltFlame = f;
      lt.position.set(0.032, 0.012, -0.03); L.add(lt);
    }
    L.traverse(m => { if (m.isMesh) { m.castShadow = false; m.frustumCulled = false; } });
    L.visible = false; vmCamera.add(L); UT.lh = L;
  }
}
// left hand timeline (seconds since the item came up): reach 0-0.2, hook 0.2-0.26, pull 0.26-0.42, drop away 0.42-0.75
const UT_FINGER = new THREE.Vector3(0.036 * 0.75, 0.0, -0.03 * 0.75);
function utLeftTick(t) {
  const L = UT.lh; if (!L) return;
  const K = UT.lhKind, rel = utRel();
  if (K === 'pin' && UT.pinOut && !UT.pinDrop && (t > 0.62 || UT.thr > 0)) utPinDrop();   // 5: the pin falls to the ground
  if (UT.thr > 0 || t > rel + 0.38) { L.visible = false; return; }
  L.visible = true;
  // where the ring / the rag / the button / the trophy head is, in camera space
  const H = UT.held; H.updateMatrixWorld(true); vmCamera.updateMatrixWorld(true);
  const tgt = new THREE.Vector3();
  if (K === 'pin') { if (!UT.pinOut) { UT.pin.updateMatrixWorld(true); UT.pin.localToWorld(tgt.set(0.026, -0.0012, 0)); vmCamera.worldToLocal(tgt); UT.tgt = tgt.clone(); } else tgt.copy(UT.tgt); }
  else if (K === 'lighter') { UT.item.localToWorld(tgt.set(0, 0.168, 0)); vmCamera.worldToLocal(tgt); UT.tgt = tgt.clone(); }
  else if (K === 'twist' && UT.head) { UT.head.localToWorld(tgt.set(0.06, 0.02, 0)); vmCamera.worldToLocal(tgt); }
  else { UT.item.localToWorld(tgt.copy(UT.ledP).add(new THREE.Vector3(0, 0.012, 0))); vmCamera.worldToLocal(tgt); }
  const away = new THREE.Vector3(-0.17, -0.24, 0.08);
  const pull = K === 'pin' ? new THREE.Vector3(-0.085, -0.015, 0.05) : K === 'press' ? new THREE.Vector3(0, -0.006, 0) : K === 'twist' ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(-0.03, 0.0, 0.0);
  const hook = K === 'lighter' ? new THREE.Vector3(-0.012, -0.05, 0.005) : new THREE.Vector3(0, 0, 0);   // the lighter flame goes under the rag
  const pos = tgt.clone().add(hook);
  if (t < 0.2) pos.addScaledVector(away, 1 - utEase(t / 0.2));
  else if (t >= 0.26) { const pk = K === 'press' ? utBump(t, 0.26, 0.31, 0.38) : utEase((t - 0.26) / 0.16); pos.addScaledVector(pull, pk); if (t > rel) pos.addScaledVector(away, utEase((t - rel) / 0.33)); }
  L.rotation.set(0.9, -0.9, 0.0 + (t > 0.26 && t < rel ? (K === 'twist' ? -0.9 : -0.3) * utEase((t - 0.26) / (rel - 0.26)) : 0));
  L.updateMatrix(); const off = UT_FINGER.clone().applyEuler(L.rotation);
  L.position.copy(pos).sub(off);
  if (K === 'twist' && UT.head) UT.head.rotation.y = utEase((t - 0.26) / 0.24) * Math.PI;   // the head turns half round and locks
  if (t >= 0.26 && !UT.pinOut) {   // the pin comes out: it rides on the finger from here
    UT.pinOut = 1;
    if (K === 'pin') { L.updateMatrixWorld(true); L.attach(UT.pin); try { tone(3150, 0.07, 0.05, 'triangle', 2600); tone(4700, 0.05, 0.025, 'sine'); burst(0.05, 5200, 0.05, 'highpass'); } catch (e) {} if (UT.heldK === 'semtex') UT.armed = 1; }
    else if (K === 'lighter') { if (UT.ltFlame) UT.ltFlame.visible = true; try { burst(0.04, 6000, 0.06, 'highpass'); tone(900, 0.05, 0.02, 'square', 500); } catch (e) {} }
    else if (K === 'press') { try { tone(1400, 0.03, 0.04, 'square'); tone(2100, 0.08, 0.04, 'sine', 2600, { delay: 0.06 }); } catch (e) {} }
    else if (K === 'twist') { try { tone(180, 0.24, 0.05, 'sawtooth', 420); burst(0.2, 1800, 0.03, 'bandpass'); } catch (e) {} }
  }
  if (K === 'press' && t > 0.31) UT.armed = 1;
  if (K === 'twist' && t > 0.5 && !UT.armed) { UT.armed = 1; try { tone(2600, 0.06, 0.04, 'sine'); tone(3300, 0.06, 0.04, 'sine', null, { delay: 0.07 }); } catch (e) {} }
  if (K === 'lighter' && t > 0.34 && !UT.lit) {   // the rag catches
    UT.lit = 1; const f = utFlame(); f.position.set(0, 0.163, 0); UT.item.add(f); UT.ragFlame = f; try { burst(0.25, 900, 0.08, 'lowpass'); } catch (e) {}
  }
  if (UT.ltFlame && t > 0.44) UT.ltFlame.visible = false;
  if (UT.ragFlame) { const q = 0.8 + Math.random() * 0.4; UT.ragFlame.scale.set(0.04 * q, 0.08 * q, 1); }
}
// the pulled pin leaves the view model and drops in the world by your feet (stays like a spent case)
function utPinDrop() {
  UT.pinDrop = 1; const pin = UT.pin; if (!pin) return;
  pin.visible = false;
  try {
    const s = pin.clone(); s.visible = true; s.traverse(m => { if (m.isMesh) { m.castShadow = false; m.frustumCulled = true; } });
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), r = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    s.position.copy(camera.position).addScaledVector(f, 0.3).addScaledVector(r, -0.18); s.position.y -= 0.35; s.quaternion.copy(camera.quaternion); scene.add(s);
    utBit(s, f.x * 0.6 - r.x * 0.5 + (P.vx || 0), 0.6, f.z * 0.6 - r.z * 0.5 + (P.vz || 0), 20);
  } catch (e) {}
}
// a small loose part (spoon or pin) falling, bouncing and lying on the ground for `life` seconds
function utBit(s, vx, vy, vz, life) {
  UT.spoons.push({ s, vx, vy, vz, wx: 10 + Math.random() * 10, wz: 7, t: 0, rest: 0, life: life || 25 });
  while (UT.spoons.length > 24) { const q = UT.spoons.shift(); scene.remove(q.s); }
}
// how each item sits in the right hand (sx widens the fist round it, y moves the item so the grip point is in the palm)
const UT_HOLD = { frag: { sx: 2.0 }, semtex: { sx: 1.75 }, stun: { sx: 1.45, y: 0.012 }, hotbox: { sx: 2.0, y: 0.012 }, skunk: { sx: 2.0, y: 0.012 }, healsmoke: { sx: 2.0, y: 0.012 },
  puppet: { sx: 2.0, y: 0.012 }, decoy: { sx: 1.5, y: 0.0 }, sensor: { sx: 2.3, y: -0.018, ry: 0 }, trophy: { sx: 1.0, y: -0.17, ry: 0, gy: -0.15, gz: -0.1 }, molotov: { sx: 0.95, y: -0.118, ry: 0 },
  knife: { sx: 0.55, rx: Math.PI / 2, ry: 0, y: -0.05, sz: 1 } };
if (typeof animateViewmodel === 'function') {
  const _utAV = animateViewmodel;
  animateViewmodel = function (dt) {
    const r = _utAV.apply(this, arguments);
    try { utHeldTick(dt); if (UT.heldT > 0 && typeof viewmodel !== 'undefined' && viewmodel) { const e = UT.heldT; viewmodel.position.y -= e * 0.16; viewmodel.rotation.x -= e * 0.35; viewmodel.position.x -= e * 0.04; } } catch (e) {}
    return r;
  };
}
/* ================================================================== 1.2.213 MORE UTILITY
   2 a quick tap still shows the pull (UT.quick); 3 bots and online players pull the pin with their other hand and wind up before
   the throw (e.utW; you hear the ping and see it coming); 4 THROW BACK a live enemy grenade lying near you (USE); 5 pins and
   spoons lie on the ground for 20-25 s; 6 cooking ticks + rumble (utCookTick). Online: presence x5.ut = [held kind+1 or 0, seq,
   kind, x, y, z, vx, vy, vz] (UT_KL index); others draw the wind-up on your soldier and a grenade you threw (UT.vis, looks only:
   the damage still comes from your own game's hit records). */
const UT_KL = Object.keys(UT_MODEL);
const UT_W = { pull: 0.3, rel: 0.66, end: 0.9 };
if (typeof throwGrenade === 'function') {
  const _utTG = throwGrenade;
  throwGrenade = function () {
    const n0 = grenadesInFlight.length, k = G.equip, pulled = UT.held && UT.held.visible && (UT.pullT || 0) >= utRel();
    const r = _utTG.apply(this, arguments);
    try {
      const g = grenadesInFlight.length > n0 ? grenadesInFlight[grenadesInFlight.length - 1] : null;
      if (g && utOn() && !pulled && UT_MODEL[k] && !UT.quick) { UT.quick = 1; UT.forceK = k; if (!(UT.held && UT.held.visible)) UT.pullT = 0; }
      if (g && UT_MODEL[k]) { const q = v => Math.round(v * 100) / 100; UT.ns = (UT.ns || 0) + 1; UT.nt = [UT.ns, UT_KL.indexOf(k), q(g.m.position.x), q(g.m.position.y), q(g.m.position.z), q(g.vx), q(g.vy), q(g.vz)]; UT.ntT = G.time; }
    } catch (e) {}
    return r;
  };
}
// ---------------------------------------------------------------- 4: THROW BACK
function utTbFind() {
  if (G.state !== 'playing' || !(G.health > 0)) return null;
  let best = null, bd = 1.9;
  for (const g of grenadesInFlight) {
    if (g.proj || g.stuck || !g.by || !g.by.group || !(g.kind === 'frag' || g.kind === 'stun') || g.fuse < 0.45) continue;
    if (Math.abs(g.vx) + Math.abs(g.vy) + Math.abs(g.vz) > 3) continue;
    const m = g.m.position, d = Math.hypot(m.x - P.x, m.z - P.z); if (d < bd && Math.abs(m.y - P.y) < 1.6) { bd = d; best = g; }
  }
  return best;
}
function utTbTick() {
  const g = utTbFind(), u = (typeof kb === 'function' && kb('use')) || (typeof pad !== 'undefined' && pad.use);
  if (g) { try { G.interactTxt = `LIVE GRENADE · PRESS ${actName('use')} TO THROW IT BACK`; showMsgOnce(G.interactTxt); } catch (e) {} if (u && !UT.useH) utThrowBack(g); }
  UT.useH = !!u;
}
function utThrowBack(g) {
  camera.updateMatrixWorld(); const L = nadeLaunch();
  g.m.position.copy(L.p); g.vx = L.v.x; g.vy = L.v.y; g.vz = L.v.z; delete g.by; g.p75tb = 1; g.utRest = null; g.fuse = Math.max(g.fuse, 0.6);
  if (g.utIn) g.utIn.position.set(0, 0, 0);
  UT.tb = (UT.tb || 0) + 1; UT.quick = 1; UT.forceK = g.kind; UT.pullT = 0.62; UT.heldT = 0.6; if (UT.held) utHeldBuild();
  try { burst(0.08, 900, 0.2, 'lowpass'); showMsg('THROWN BACK'); G.score += 25; if (M && M.me) M.me.score += 25; } catch (e) {}
}
// ---------------------------------------------------------------- 3: bots (and other players online) wind up and pull the pin
function utBotStart(e, g, kind, mode) {
  if (!e || !e.rig || !e.rig.elR || e.utW) return false;
  const o = utMake(kind); if (!o) return false;
  const W = { t: 0, g, kind, mode, o, pin: utPart(o, 'pin'), pinOut: 0, done: 0, rel: mode !== 'net' };
  o.rotation.set(0, -Math.PI / 2, Math.PI); o.position.set(0, -SR_HAND - 0.03, 0.025);
  o.traverse(m => { if (m.isMesh) { m.castShadow = false; m.frustumCulled = false; } });
  e.rig.elR.add(o); e.utW = W; UT.bw.push(e); return true;
}
const SR_HAND = typeof SR !== 'undefined' && SR.L2 ? SR.L2 : 0.3;
function utBotEnd(e, drop) {
  const W = e.utW; if (!W) return; e.utW = null;
  if (W.o) { if (drop && W.g && W.pinOut && !W.done) {   // shot while holding a live grenade: it falls at their feet
      const p = new THREE.Vector3(); W.o.getWorldPosition(p); W.g.m.position.copy(p); W.g.vx = rnd(-0.6, 0.6); W.g.vy = 0.5; W.g.vz = rnd(-0.6, 0.6); W.g.fuse = Math.max(1.2, Math.min(W.g.fuse, 2.2)); scene.add(W.g.m); grenadesInFlight.push(W.g); UT.dropped = (UT.dropped || 0) + 1;
    }
    W.o.parent && W.o.parent.remove(W.o); }
  if (W.pin && W.pin.parent && W.pin.parent !== W.o) W.pin.parent.remove(W.pin);
}
function utBotTick(dt) {
  for (let i = UT.bw.length - 1; i >= 0; i--) {
    const e = UT.bw[i], W = e.utW;
    if (!W) { UT.bw.splice(i, 1); continue; }
    const gone = !(e.hp > 0) || e.downed || !enemies.includes(e) || G.state !== 'playing' && G.state !== 'paused';
    if (gone) { utBotEnd(e, true); UT.bw.splice(i, 1); continue; }
    if (W.rel || W.t < 0.45) W.t += dt;
    else W.t = 0.45;   // an online player still holding the button
    if (W.t > 0.05 && !W.snd) { W.snd = 1; try { burst(0.05, 3000, 0.12, 'bandpass', at(e.group.position.x, e.group.position.z, 9)); } catch (er) {} }
    if (W.t >= UT_W.pull && !W.pinOut) {
      W.pinOut = 1; const o = at(e.group.position.x, e.group.position.z, 12);
      try { tone(3150, 0.07, 0.07, 'triangle', 2600, o); tone(4700, 0.05, 0.035, 'sine', null, o); burst(0.05, 5200, 0.07, 'highpass', o); } catch (er) {}
      if (W.pin && e.rig.elL) { e.rig.elL.attach(W.pin); }
    }
    if (W.t >= UT_W.pull + 0.25 && W.pin && W.pin.parent && !W.pinDrop) {   // the pin drops by their feet
      W.pinDrop = 1; try { const s = W.pin.clone(); W.pin.getWorldPosition(s.position); W.pin.getWorldQuaternion(s.quaternion); W.pin.parent.remove(W.pin); scene.add(s); utBit(s, rnd(-0.5, 0.5), 0.4, rnd(-0.5, 0.5), 20); } catch (er) {}
    }
    if (W.t >= UT_W.rel && !W.done) {   // let go: the real grenade leaves the hand (its spoon flies as usual)
      W.done = 1; const p = new THREE.Vector3(); W.o.getWorldPosition(p);
      if (W.g) { W.g.m.position.copy(p); scene.add(W.g.m); grenadesInFlight.push(W.g); }
      W.o.visible = false; try { burst(0.06, 1400, 0.08, 'bandpass', at(p.x, p.z, 10)); } catch (er) {}
    }
    if (W.t >= UT_W.end) { utBotEnd(e, false); UT.bw.splice(i, 1); }
  }
}
// the pose, on top of the normal one (after srSeat placed the hands on the gun)
const _utBv = new THREE.Vector3(), _utBv2 = new THREE.Vector3(), _utBm = new THREE.Matrix4();
function utBotPose(e) {
  const W = e.utW, r = e.rig; if (!W || typeof srIK !== 'function' || !r.torso) return;
  const t = W.t, R = r.armR.position, Lp = r.armL.position;
  const on = utEase(t / 0.15) * (1 - utEase((t - 0.74) / 0.16));   // in and out of the pose
  const cock = utBump(t, 0.45, 0.6, 0.72), lean = utEase((t - 0.45) / 0.15) * (1 - utEase((t - 0.66) / 0.12));
  r.torso.rotation.y += 0.45 * lean * Math.sign(R.x || 1); r.torso.rotation.x -= 0.12 * lean;
  r.gun.position.y -= 0.2 * on; r.gun.rotateX(0.9 * on); r.gun.updateMatrix();
  r.root.updateMatrixWorld(true);
  // where the hands are now (on the gun), in torso space
  _utBm.copy(r.torso.matrixWorld).invert();
  const handNow = (el) => { el.updateMatrixWorld(true); return el.localToWorld(_utBv2.set(0, -SR_HAND, 0)).applyMatrix4(_utBm).clone(); };
  const hR0 = handNow(r.elR), hL0 = handNow(r.elL);
  const chest = new THREE.Vector3(R.x * 0.25, R.y - 0.12, 0.3), back = new THREE.Vector3(R.x * 1.15, R.y + 0.24, -0.14), fwd = new THREE.Vector3(R.x * 0.45, R.y + 0.18, 0.5);
  const tR = hR0.clone().lerp(chest, on);
  if (t > 0.45) tR.lerp(back, utEase((t - 0.45) / 0.15));
  if (t > 0.6) tR.lerp(fwd, utEase((t - 0.6) / 0.08));
  if (t > 0.74) tR.lerp(hR0, utEase((t - 0.74) / 0.16));
  const top = chest.clone().add(_utBv.set(-R.x * 0.25, 0.08, 0)), outL = new THREE.Vector3(Lp.x * 1.35, Lp.y - 0.18, 0.22);
  const tL = hL0.clone();
  if (t >= 0.12 && t < 0.27) tL.lerp(top, utEase((t - 0.12) / 0.15));
  else if (t >= 0.27 && t < 0.34) tL.copy(top).lerp(outL, utEase((t - 0.27) / 0.07));
  else if (t >= 0.34) tL.copy(outL).lerp(hL0, utEase((t - 0.34) / 0.3));
  srIK(r.armR, r.elR, tR, _srPoleR); srIK(r.armL, r.elL, tL, _srPoleL);
}
if (typeof animEnemy === 'function') {
  const _utAE = animEnemy;
  animEnemy = function (e) { const r = _utAE.apply(this, arguments); try { if (e && e.utW && !e._anSk) utBotPose(e); } catch (er) {} return r; };
}
if (typeof botThrowNade === 'function') {
  const _utBT = botThrowNade;
  botThrowNade = function (e) {
    const n0 = grenadesInFlight.length, r = _utBT.apply(this, arguments);
    try { if (r && utOn() && grenadesInFlight.length > n0) { const g = grenadesInFlight[grenadesInFlight.length - 1]; if (g.by === e && !e.utW) { grenadesInFlight.pop(); scene.remove(g.m); if (!utBotStart(e, g, g.kind || 'frag', 'bot')) { scene.add(g.m); grenadesInFlight.push(g); } } } } catch (er) {}
    return r;
  };
}
if (typeof p75BotSmoke === 'function') {
  const _utBS = p75BotSmoke;
  p75BotSmoke = function (e) {
    const n0 = grenadesInFlight.length, r = _utBS.apply(this, arguments);
    try { if (utOn() && grenadesInFlight.length > n0) { const g = grenadesInFlight[grenadesInFlight.length - 1]; if (g.by === e && !e.utW) { grenadesInFlight.pop(); scene.remove(g.m); if (!utBotStart(e, g, g.kind || 'hotbox', 'bot')) { scene.add(g.m); grenadesInFlight.push(g); } } } } catch (er) {}
    return r;
  };
}
// ---------------------------------------------------------------- online: send my hold + throws, draw theirs
if (typeof p75Pres === 'function') {
  const _utPP = p75Pres;
  p75Pres = function () {
    const o = _utPP.apply(this, arguments) || {};
    try {
      const h = G.nadeHold != null && G.time - G.nadeHold > 0.12 && G.grenades > 0 && UT_MODEL[G.equip] ? UT_KL.indexOf(G.equip) + 1 : 0;
      if (h || (UT.nt && G.time - UT.ntT < 3)) o.ut = [h].concat(UT.nt || [0]);
    } catch (e) {}
    return Object.keys(o).length ? o : undefined;
  };
}
if (typeof p75Read === 'function') {
  const _utPR = p75Read;
  p75Read = function (R, pr) {
    const r = _utPR.apply(this, arguments);
    try { utNetRead(R, (pr && pr.x5 && pr.x5.ut) || null); } catch (e) {}
    return r;
  };
}
function utNetRead(R, u) {
  const e = R && R.bot;
  if (!Array.isArray(u)) { if (e && e.utW && e.utW.mode === 'net' && !e.utW.rel) utBotEnd(e, false); return; }
  const h = u[0] | 0, seq = u[1] | 0;
  if (R.utSeq === undefined) { R.utSeq = seq; }
  else if (seq !== R.utSeq) {
    R.utSeq = seq; const kind = UT_KL[u[2] | 0];
    if (kind && u.length >= 9) utVisAdd(kind, u.slice(3, 9).map(Number), e);
    if (e) { if (e.utW && e.utW.mode === 'net') { e.utW.rel = true; e.utW.t = Math.max(e.utW.t, 0.45); } else if (utBotStart(e, null, kind || 'frag', 'net')) { e.utW.rel = true; e.utW.t = 0.45; } }
  }
  if (e && h && !e.utW) utBotStart(e, null, UT_KL[h - 1] || 'frag', 'net');
  if (e && !h && e.utW && e.utW.mode === 'net' && !e.utW.rel && e.utW.t >= 0.45) e.utW.rel = true;
}
// a grenade another player threw: flies, bounces, rests, bursts - nothing here can hurt anyone
function utVisAdd(kind, a, by) {
  if (!utOn() || a.some(v => !isFinite(v))) return;
  const ph = new THREE.Group(); ph.position.set(a[0], a[1], a[2]); scene.add(ph);
  const eq = EQUIP[kind] || EQUIP.frag, g = { m: ph, grav: 13, vx: a[3], vy: a[4], vz: a[5], fuse: kind === 'knife' ? 3 : eq.fuse || 2.5, spin: rnd(6, 12), kind, sticky: !!eq.sticky, vis: 1 };
  if (kind === 'knife') { scene.remove(ph); return; }
  utSwap(g); UT.vis.push(g);
}
function utVisTick(dt) {
  for (let i = UT.vis.length - 1; i >= 0; i--) {
    const g = UT.vis[i], m = g.m;
    if (!g.stuck) { const sp0 = Math.abs(g.vx) + Math.abs(g.vy) + Math.abs(g.vz); if (nadeStep(g, m.position, dt, false)) { if (sp0 > 1.5) try { sfx.thud(at(m.position.x, m.position.z, 10)); } catch (e) {} if (g.sticky) g.stuck = true; } m.rotation.x += g.spin * dt; m.rotation.z += g.spin * 0.6 * dt; if (g.utIn) utRest(g, dt); }
    if (g.utFlame) { const k = 0.8 + Math.random() * 0.5; g.utFlame.scale.set(0.05 * k, 0.1 * k, 1); }
    g.fuse -= dt;
    if (g.fuse <= 0) {
      const p = m.position.clone(); scene.remove(m); UT.vis.splice(i, 1); UT.visBoom = (UT.visBoom || 0) + 1;
      try { if (g.kind === 'frag' || g.kind === 'semtex') { sfx.explode(at(p.x, p.z, 30)); explosionFx(p, 1); } else if (g.kind === 'stun') { sfx.explode(at(p.x, p.z, 20)); explosionFx(p, 0.35); } } catch (e) {}
    }
  }
}
UT.bw = []; UT.vis = [];
if (typeof updateGrenades === 'function') {
  const _utUG2 = updateGrenades;
  updateGrenades = function (dt) {
    const r = _utUG2.apply(this, arguments);
    try { utBotTick(dt); utVisTick(dt); if (utOn()) utTbTick(); } catch (e) {}
    return r;
  };
}
// clean up between matches
if (typeof resetGame === 'function') { const _utRG = resetGame; resetGame = function () { for (const q of UT.spoons) scene.remove(q.s); UT.spoons.length = 0; for (const e of UT.bw.slice()) utBotEnd(e, false); UT.bw.length = 0; for (const g of UT.vis) scene.remove(g.m); UT.vis.length = 0; UT.quick = 0; UT.forceK = null; UT.heldT = 0; UT.thr = 0; UT.pullT = 0; if (UT.held) UT.held.visible = false; if (UT.lh) UT.lh.visible = false; return _utRG.apply(this, arguments); }; }
window.UT_GET = () => UT; window.UT_MAKE = k => utMake(k);
