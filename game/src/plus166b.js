/* ================================================================== 1.2.166 IN THE MATCH (items 6-10)
   6 WEAPON SHOWCASE: HOLD inspect (F / D-pad down) and the gun comes up to the middle of the screen; the mouse / right stick turns it;
     a tag shows the gun, camo, charm, sticker and gun level. Firing, aiming, reloading or sprinting ends it (IN).
   7 NEAR MISSES: enemy shots that miss crack past your head (close) or whizz (further) by how near they came; misses that hit the
     world near you ricochet with a sound by surface (metal ping, concrete crack, wood thunk) and sparks/dust (nmMiss from enemyShoot).
   8 MATCH MUSIC (S.mxMusic): a quiet layered track that builds with the fight (taking or dealing fire, enemies on you, the clock under
     60 / 30 s, match point) and drops back when it is calm. Own WebAudio scheduler (MX), MUSIC VOLUME scales it.
   9 DEATH RECAP: on death, a panel with the killer, their gun and range, every hit you took in the last 10 s (head / body, damage,
     range) and what you did to them (RC).
   10 HEADSHOT PUNCH (S.hsPunch): a 70 ms freeze (offline only) + a sharp snap + a white crosshair flash on headshot kills. */
if (S.mxMusic === undefined) S.mxMusic = true;
if (S.hsPunch === undefined) S.hsPunch = true;
try {
  const ai = SCHEMA.AUDIO.findIndex(x => x.k === 'music');
  SCHEMA.AUDIO.splice(ai + 1, 0, { k: 'mxMusic', t: 'toggle', name: 'MATCH MUSIC', hint: 'A quiet track in matches that builds up when the fight gets heavy or the clock runs low (MUSIC VOLUME sets how loud)' });
  SCHEMA.GAMEPLAY.push({ k: 'hsPunch', t: 'toggle', name: 'HEADSHOT KILL PUNCH', hint: 'A tiny freeze, a sharp snap and a crosshair flash on headshot kills (the freeze is offline only)' });
} catch (e) {}
/* ---------- 6 weapon showcase */
const IN = { hold: 0, on: false, k: 0, yaw: 0, pitch: 0, keep: null, auto: 0 };
function inHeld() {
  if (kb('inspect')) return true;
  try { const gp = pad.gp; if (gp && gp.buttons) { const b = gp.buttons[pb('inspect')]; if (b && b.pressed && !(M && (M.br || TERR.on))) return true; } } catch (e) {}
  return false;
}
function inLabel(show) {
  let el = $('inLab');
  if (!show) { if (el) el.classList.remove('on'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'inLab'; document.body.appendChild(el); }
  const w = WEAPONS[G.cur]; if (!w) return; const id = w.def.id, cm = camoFor(id), ch = charmFor(id), st = stickerFor(id), key = id + cm + ch + st;
  if (el.dataset.k !== key) {
    el.dataset.k = key; let lv = 1; try { lv = gsLevel(id); } catch (e) {}
    const row = (n, v, r) => `<div><span>${n}</span><b style="${r !== undefined && RAR[r] ? 'color:' + RAR[r].col : ''}">${v}</b></div>`;
    el.innerHTML = `<small>WEAPON SHOWCASE</small><h3>${w.def.name}</h3>` + row('GUN LEVEL', lv) + row('CAMO', cm ? COS[cm].name : 'NONE', cm ? COS[cm].r : undefined) +
      row('CHARM', ch ? COS[ch].name : 'NONE', ch ? COS[ch].r : undefined) + row('STICKER', st ? COS[st].name : 'NONE', st ? COS[st].r : undefined) +
      `<p>${document.body.classList.contains('padnav') ? 'RIGHT STICK' : 'MOUSE'} TURNS IT · LET GO TO PUT IT AWAY</p>`;
  }
  el.classList.add('on');
}
const _inAnim = animateViewmodel;
animateViewmodel = function (dt, hs, sprint, bobOn) {
  const r = _inAnim.apply(this, arguments);
  try {
    const w = WEAPONS[G.cur], stop = !w || isFiring() || G.reloading || G.adsOn || sprint || G.swapT > 0 || G.throwT > 0 || G.meleeT > 0 || G.state !== 'playing' || G.downed || VH.me;
    if (inHeld() && !stop) { const now = performance.now(); if (!IN.t0) IN.t0 = now; IN.hold = (now - IN.t0) / 1000; if (IN.hold > 0.45 && !IN.on) { IN.on = true; IN.yaw = 0; IN.pitch = 0; IN.auto = 0; IN.keep = [P.yaw, P.pitch]; try { tone(520, 0.05, 0.05, 'triangle'); } catch (e) {} } }
    else { IN.hold = 0; IN.t0 = 0; if (IN.on) { IN.on = false; IN.keep = null; } }
    { const now = performance.now(), rdt = Math.min(0.25, (now - (IN.last || now)) / 1000); IN.last = now; IN.k = clamp(IN.k + (IN.on ? rdt * 5 : -rdt * 7), 0, 1); }
    if (IN.on && IN.keep) { P.yaw = IN.keep[0]; P.pitch = IN.keep[1]; G.inspectT = 0;
      try { const gp = pad.gp; if (gp && gp.axes && gp.axes.length > 3) { const ax = Math.abs(gp.axes[2]) > 0.15 ? gp.axes[2] : 0, ay = Math.abs(gp.axes[3]) > 0.15 ? gp.axes[3] : 0; IN.yaw += ax * dt * 3; IN.pitch = clamp(IN.pitch + ay * dt * 2, -0.8, 0.8); } } catch (e) {}
      IN.auto += dt; }
    if (IN.k > 0.001 && w) {
      const k = smooth(0, 1, IN.k), len = w.def.len || w.len || 0.6, sw = Math.sin(IN.auto * 0.9) * 0.18;
      const tp = [0.0, -0.03, -0.62 - len * 0.5], tr = [0.12 + IN.pitch, Math.PI * 0.5 + IN.yaw + sw, 0.06];
      viewmodel.position.set(lerp(viewmodel.position.x, tp[0], k), lerp(viewmodel.position.y, tp[1], k), lerp(viewmodel.position.z, tp[2], k));
      viewmodel.rotation.set(lerp(viewmodel.rotation.x, tr[0], k), lerp(viewmodel.rotation.y, tr[1], k), lerp(viewmodel.rotation.z, tr[2], k));
    }
    inLabel(IN.k > 0.5);
  } catch (e) { reportError(e); }
  return r;
};
addEventListener('mousemove', e => { if (!IN.on) return; IN.yaw += e.movementX * 0.006; IN.pitch = clamp(IN.pitch + e.movementY * 0.004, -0.8, 0.8); }, true);
/* ---------- 7 near misses + ricochets */
const NM = { ray: new THREE.Raycaster(), n: 0, t: 0, a: new THREE.Vector3(), d: new THREE.Vector3(), head: new THREE.Vector3() };
function nmCrack(close, o) {
  if (!actx) return; const v = (o && o.vol !== undefined ? o.vol : 1);
  if (close) { burst(0.018, 6500, 0.5 * v, 'highpass', o); burst(0.05, 2400, 0.22 * v, 'bandpass', o); tone(3200, 0.12, 0.05 * v, 'sawtooth', 900, o); G.shake = Math.max(G.shake, 0.006); }
  else { burst(0.16, 1800 + Math.random() * 1400, 0.14 * v, 'bandpass', o); tone(1900, 0.18, 0.025 * v, 'sine', 700, o); }
}
function nmRico(kind, o) {
  if (kind === 'metal') { tone(2600 + Math.random() * 1200, 0.28, 0.07, 'sine', 1300, o); burst(0.03, 5000, 0.2, 'highpass', o); }
  else if (kind === 'wood') { burst(0.06, 700, 0.3, 'lowpass', o); tone(220, 0.06, 0.08, 'triangle', 120, o); }
  else if (kind === 'soft') { burst(0.05, 900, 0.16, 'lowpass', o); }
  else { burst(0.03, 3800, 0.32, 'highpass', o); if (Math.random() < 0.5) tone(1700 + Math.random() * 900, 0.32, 0.035, 'sine', 600, Object.assign({}, o, { delay: ((o && o.delay) || 0) + 0.02 })); }
}
function nmMiss(from, to, dist) {
  if (!inMatch() && !(M && M.mode === 'surv')) { if (dist > 4) { const f = at(to.x, to.z, 8); f.vol *= 0.8; sfx.flyby(f); } return; }
  NM.head.set(P.x, P.y + P.eye, P.z); NM.d.copy(to).sub(from); const L = NM.d.length() || 1; NM.d.multiplyScalar(1 / L);
  NM.a.copy(NM.head).sub(from); const tt = clamp(NM.a.dot(NM.d), 0, L + 6), miss = NM.a.addScaledVector(NM.d, -tt).length();
  if (dist > 3) { if (miss < 1.1) nmCrack(true, at(to.x, to.z, 6)); else if (miss < 2.6) nmCrack(false, at(to.x, to.z, 8)); else { const f = at(to.x, to.z, 8); f.vol *= 0.8; sfx.flyby(f); } }
  // ricochet: where the round lands behind / around you (throttled)
  if (G.time - NM.t > 1) { NM.t = G.time; NM.n = 0; } if (NM.n >= 6 || typeof wallMeshes === 'undefined') return; NM.n++;
  NM.ray.set(from, NM.d); NM.ray.far = dist + 25; const h = NM.ray.intersectObjects(wallMeshes, false)[0];
  if (!h || h.distance < dist - 6 || Math.hypot(h.point.x - P.x, h.point.z - P.z) > 14) return;
  try { hitEffects(h, false); } catch (e) {}
  const m = h.object.material, kind = m === MAT.metal || (m && m.metalness > 0.5) ? 'metal' : m === MAT.wood ? 'wood' : m === MAT.sand ? 'soft' : 'hard';
  nmRico(kind, at(h.point.x, h.point.z, 10, h.point.y - 1.1));
  if (kind === 'metal') try { chunks('spark', h.point, 6, 4, 0.3); } catch (e) {}
}
/* ---------- 8 match music */
const MX = { g: null, k: 0, want: 0, next: 0, step: 0, on: false, shots: 0, shotT: -9, bar: 0 };
const MX_STEP = 60 / 112 / 4, MX_ROOT = [38, 38, 34, 36], MX_ARP = [62, 65, 69, 72, 69, 65, 62, 60];
function mxOsc(type, f, t, dur, vol, cut) {
  const o = actx.createOscillator(), g = actx.createGain(), fl = actx.createBiquadFilter(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(fl); fl.connect(g); g.connect(MX.g); o.start(t); o.stop(t + dur + 0.05);
}
function mxNoise(t, dur, vol, type, f) { const s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain(); s.buffer = getNoise(); fl.type = type; fl.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(MX.g); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
function mxKick(t, v) { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.13);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.33); o.connect(g); g.connect(MX.g); o.start(t); o.stop(t + 0.35); }
function mxStep(t) {
  const s = MX.step % 16, root = MX_ROOT[MX.bar % 4], I = MX.k;
  if (s === 0) { mxOsc('sine', mhz(root), t, MX_STEP * 16, 0.06, 600); mxOsc('sawtooth', mhz(root + 12), t, MX_STEP * 16, 0.012 + 0.012 * I, 500 + 900 * I); }
  if (I > 0.3 && s % 2 === 0) mxOsc('sawtooth', mhz(root), t, MX_STEP * 1.5, 0.05 + 0.03 * I, 300 + 400 * I);
  if (I > 0.3 && s % 2 === 1) mxNoise(t, 0.04, 0.02 + 0.02 * I, 'highpass', 7000);
  if (I > 0.55) { if (s % 4 === 0) mxKick(t, 0.32 + 0.15 * I); if (s === 4 || s === 12) mxNoise(t, 0.14, 0.08, 'bandpass', 1700); }
  if (I > 0.8 && s % 2 === 0) mxOsc('triangle', mhz(MX_ARP[(s / 2) % 8] + (MX.bar % 4 === 2 ? -2 : 0)), t, MX_STEP * 1.2, 0.03, 4200);
  MX.step++; if (MX.step % 16 === 0) MX.bar++;
}
function mxIntensity() {
  if (!inMatch() || !M || M.mode === 'zomb' || M.mode === 'range' || M.mode === 'camp' || G.holdT > 0 || G.state === 'over') return 0;
  let v = 0.12;
  if (G.time - (G.lastHit || -99) < 5) v += 0.45;
  if (MS && MS.shots !== MX.shots) { MX.shots = MS.shots; MX.shotT = G.time; } if (G.time - MX.shotT < 3) v += 0.3;
  let on = 0; try { for (const e of enemies) if (e.tgt === 'P' && e.los && !e.dead && e.hp > 0) on++; } catch (e) {} v += Math.min(0.45, on * 0.18);
  try { const left = p10Left(); if (left >= 0 && left <= 30) v += 0.5; else if (left >= 0 && left <= 60) v += 0.3; if (P10.mp && (P10.mp[0] || P10.mp[1])) v += 0.3; } catch (e) {}
  return clamp(v, 0, 1);
}
function mxTick() {
  if (!actx || !bus) return;
  if (!MX.g) { MX.g = actx.createGain(); MX.g.gain.value = 0; MX.g.connect(bus.master); }
  MX.want = S.mxMusic && S.music > 0 ? mxIntensity() : 0;
  MX.k += (MX.want - MX.k) * (MX.want > MX.k ? 0.12 : 0.02);
  const vol = MX.want > 0 ? (S.music / 100) * (0.25 + 0.45 * MX.k) : 0;
  MX.g.gain.setTargetAtTime(vol, actx.currentTime, 0.4);
  if (MX.want === 0 && MX.g.gain.value < 0.003) { MX.on = false; return; }
  if (!MX.on) { MX.on = true; MX.next = actx.currentTime + 0.1; MX.step = 0; }
  if (MX.next < actx.currentTime - 0.1) MX.next = actx.currentTime + 0.05;
  while (MX.next < actx.currentTime + 0.3) { mxStep(MX.next); MX.next += MX_STEP; }
}
setInterval(() => { try { mxTick(); } catch (e) {} }, 100);
/* ---------- 9 death recap */
const RC = { hits: [], dealt: new Map(), last: null };
function rcOn() { return inMatch() && M && M.mode !== 'zomb' && M.mode !== 'camp' && M.mode !== 'range' && !M.hh; }
const _rcHurt = hurtPlayer;
hurtPlayer = function (dmg, fx, fz, boom) {
  const h0 = G.health; let rec = null;
  try { if (rcOn() && G.state === 'playing') {
    const src = !boom && G.killer && G.killer.group ? G.killer : null, d = fx !== undefined ? Math.hypot(fx - P.x, fz - P.z) : 0;
    rec = { t: G.time, dmg: Math.round(Math.min(dmg, Math.max(0, h0))), head: !!(src && src.dmg && dmg > src.dmg * (typeof botFall === 'function' && inMatch() ? botFall(src, d) : 1) * 1.35), boom: !!boom, d: Math.round(d), name: src ? rcName(src) : boom ? 'EXPLOSION' : 'UNKNOWN' };
    RC.hits.push(rec); if (RC.hits.length > 30) RC.hits.shift(); } } catch (e) {}
  const r = _rcHurt.apply(this, arguments);
  try { if (rec) { const took = h0 - Math.max(0, G.health); if (G.health > 0 || took > 0) { if (took > 0) rec.dmg = Math.round(took); else { const i = RC.hits.indexOf(rec); if (i >= 0) RC.hits.splice(i, 1); } } if (RC.last) rcShow(); } } catch (e) {}
  return r;
};
function rcName(e) { return (e.entry && e.entry.name) || e.name || (e.net && e.net.name) || 'ENEMY'; }
const _rcDmg = damageEnemy;
damageEnemy = function (e, dmg, head, dir, boom, by) {
  const hp = e && e.hp, r = _rcDmg.apply(this, arguments);
  try { if ((by === undefined || by === 'player') && e && rcOn()) { const o = RC.dealt.get(e) || { d: 0, n: 0, h: 0 }; const got = Math.max(0, (hp || 0) - Math.max(0, e.hp)); if (!(got > 0)) return r; o.d += got; o.n++; if (head) o.h++; RC.dealt.set(e, o); } } catch (er) {}
  return r;
};
const _rcDie = die;
die = function () {
  try { if (rcOn()) {
    const k = G.killer, hits = RC.hits.filter(h => G.time - h.t <= 10), d = k && k.group ? Math.round(Math.hypot(k.group.position.x - P.x, k.group.position.z - P.z)) : null;
    const dealt = k ? RC.dealt.get(k) : null;
    RC.last = { name: k ? rcName(k) : hits.length ? hits[hits.length - 1].name : 'UNKNOWN', gun: k ? botGunName(k) : '', d, hits: hits.slice(-8), dealt: dealt || { d: 0, n: 0, h: 0 } };
    rcShow();
  } } catch (e) { reportError(e); }
  return _rcDie.apply(this, arguments);
};
const _rcResp = respawnPlayer;
respawnPlayer = function () { RC.hits.length = 0; RC.dealt = new Map(); RC.last = null; rcShow(); return _rcResp.apply(this, arguments); };
function rcShow() {
  let el = $('rcBox'); const L = RC.last; if (L) L.total = L.hits.reduce((a, h) => a + h.dmg, 0);
  if (!L) { if (el) el.classList.remove('on'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'rcBox'; document.body.appendChild(el); }
  el.innerHTML = `<small>DEATH RECAP</small><h3>KILLED BY <b>${l3Esc(String(L.name).toUpperCase())}</b></h3><div class="rc-sub">${L.gun ? l3Esc(L.gun) : ''}${L.d !== null ? ' · ' + L.d + ' M' : ''} · ${L.total} DAMAGE IN ${L.hits.length} HIT${L.hits.length === 1 ? '' : 'S'}</div>` +
    `<div class="rc-hits">${L.hits.map(h => `<div class="${h.head ? 'hd' : h.boom ? 'bm' : ''}"><i>${h.boom ? 'BLAST' : h.head ? 'HEAD' : 'BODY'}</i><b>-${h.dmg}</b><span>${h.boom ? '' : h.d + ' M'}</span><em>${l3Esc(String(h.name).toUpperCase())}</em></div>`).join('') || '<div><em>NO HITS RECORDED</em></div>'}</div>` +
    `<div class="rc-you">YOU DEALT <b>${Math.round(L.dealt.d)}</b> DAMAGE TO THEM${L.dealt.n ? ` · ${L.dealt.n} HIT${L.dealt.n === 1 ? '' : 'S'}${L.dealt.h ? `, ${L.dealt.h} TO THE HEAD` : ''}` : ''}</div>`;
  el.classList.add('on');
}
(function rcLoop() { try { const el = $('rcBox'); if (el && el.classList.contains('on') && (G.state === 'playing' || !inMatch() || G.state === 'over' || G.state === 'menu')) { el.classList.remove('on'); RC.last = null; } } catch (e) {} setTimeout(rcLoop, 250); })();
/* ---------- 10 headshot punch */
const HSP = { t: 0 };
const _hsKill = onKill;
onKill = function (e, head, boom, bonusOnly) {
  const r = _hsKill.apply(this, arguments);
  try { if (head && !boom && !bonusOnly && S.hsPunch && M && M.mode !== 'zomb' && !G.bench) {
    if (!M.online) HSP.t = 0.07;
    burst(0.02, 8000, 0.35, 'highpass'); tone(2400, 0.08, 0.07, 'square', 1600); tone(140, 0.12, 0.3, 'sine', 50);
    let f = $('hsPunch'); if (!f) { f = document.createElement('div'); f.id = 'hsPunch'; document.body.appendChild(f); }
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  } } catch (er) {}
  return r;
};
const _hsTick = tick;
tick = function (dt) { if (HSP.t > 0) { HSP.t -= dt; dt *= 0.12; } return _hsTick.call(this, dt); };
(function () {
  const st = document.createElement('style');
  st.textContent = `#inLab{position:fixed;right:5vw;top:50%;transform:translate(20px,-50%);opacity:0;transition:opacity .25s,transform .25s;z-index:9;pointer-events:none;min-width:240px;padding:14px 18px;background:linear-gradient(90deg,rgba(6,12,8,.4),rgba(6,12,8,.85));border-right:3px solid #7dff9a;color:#e8ffe8;font-family:var(--fb,sans-serif)}
#inLab.on{opacity:1;transform:translate(0,-50%)}#inLab small{font-size:10px;letter-spacing:.2em;color:#7dff9a}#inLab h3{margin:4px 0 10px;font:700 26px/1 var(--fh,sans-serif);letter-spacing:.05em}
#inLab div{display:flex;justify-content:space-between;gap:16px;font-size:12px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.06)}#inLab div span{font-size:10px;letter-spacing:.16em;opacity:.6}
#inLab p{margin:10px 0 0;font-size:9.5px;letter-spacing:.14em;opacity:.5}
#rcBox{position:fixed;left:2.5vw;top:34vh;width:330px;z-index:8;pointer-events:none;display:none;padding:12px 16px;background:linear-gradient(90deg,rgba(14,6,6,.9),rgba(14,6,6,.6));border-left:3px solid #ff5a4a;color:#ffe8e4;font-family:var(--fb,sans-serif);animation:rcIn .35s ease-out}
#rcBox.on{display:block}@keyframes rcIn{from{opacity:0;transform:translateX(-20px)}}
#rcBox small{font-size:10px;letter-spacing:.2em;color:#ff8a7a}#rcBox h3{margin:4px 0 2px;font:600 15px/1.2 var(--fh,sans-serif);letter-spacing:.06em}#rcBox h3 b{color:#ff5a4a;font-size:19px}
#rcBox .rc-sub{font-size:10.5px;letter-spacing:.1em;opacity:.7;margin-bottom:8px}
#rcBox .rc-hits div{display:grid;grid-template-columns:46px 44px 44px 1fr;gap:6px;align-items:center;font-size:11px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.05)}
#rcBox .rc-hits i{font-style:normal;font-size:9px;letter-spacing:.12em;padding:2px 4px;background:rgba(255,255,255,.08);text-align:center}#rcBox .rc-hits .hd i{background:#ff5a4a;color:#fff}#rcBox .rc-hits .bm i{background:#ff9a3a;color:#111}
#rcBox .rc-hits b{color:#ff8a7a}#rcBox .rc-hits span{opacity:.6}#rcBox .rc-hits em{font-style:normal;opacity:.55;font-size:10px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#rcBox .rc-you{margin-top:8px;font-size:10.5px;letter-spacing:.08em;color:#cfe8c4}#rcBox .rc-you b{color:#7dff9a;font-size:13px}
#hsPunch{position:fixed;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border:2px solid #fff;border-radius:50%;opacity:0;pointer-events:none;z-index:7}
#hsPunch.on{animation:hsP .32s ease-out}@keyframes hsP{0%{opacity:1;transform:scale(.4);box-shadow:0 0 18px #fff}100%{opacity:0;transform:scale(1.7)}}`;
  document.head.appendChild(st);
})();
window.IN_GET = () => IN; window.MX_GET = () => MX; window.RC_GET = () => RC; window.NM_MISS = (a, b, d) => nmMiss(a, b, d);
