/* ---------- 1.2.170 MODES polish (items 51-60): zombies limbs + chalk rounds, LAST TOKE players left / TOP 10, loot glow,
   HORDE wave ring + plant alarm arrow, Prop Hunt whistles + taunt, S&D bomb light + last-seconds whine, TURF WAR capture
   meter, FFA "1 KILL TO WIN", range dummy health bars. State MQ. */
const MQ = { chunks: [], glows: [], ffa: {}, left: -1, top10: false, top3: false, hhMax: 0, hhPh: '', phT: {}, tauntT: 0, pingH: false, bombL: null, whine: false, rbars: [] };
(function mqCss() {
  const s = document.createElement('style'); s.textContent = `
#mqRound{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);font:900 170px/1 'Chalkduster','Comic Sans MS',var(--fb,sans-serif);color:#d9d2c0;
 text-shadow:0 0 2px #fff,3px 3px 0 rgba(120,0,0,.55),-2px 1px 0 rgba(255,255,255,.25);opacity:0;pointer-events:none;z-index:40;letter-spacing:-6px;filter:url(#mqChalk)}
#mqRound.on{animation:mqRnd 3.4s ease-out forwards}
@keyframes mqRnd{0%{opacity:0;transform:translate(-50%,-50%) scale(2.4) rotate(-6deg)}12%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-3deg)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-60%) scale(.9) rotate(-3deg)}}
#mqLeft{position:fixed;right:24px;top:174px;font:800 15px var(--fh,sans-serif);color:#fff;background:rgba(0,0,0,.55);border-left:3px solid #ff5a3a;padding:5px 12px;pointer-events:none;z-index:31;display:none}
#mqLeft b{font-size:26px;margin-right:6px}#mqLeft.pop{animation:mqPop .45s}
@keyframes mqPop{0%{transform:scale(1.35);background:rgba(255,90,58,.7)}100%{transform:scale(1)}}
#mqHh{position:fixed;left:calc(50% + 236px);top:56px;width:64px;height:64px;pointer-events:none;z-index:31;display:none}
#mqHh b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 20px var(--fh,sans-serif);color:#fff}
#mqPlant{position:fixed;pointer-events:none;z-index:32;display:none;font:800 12px var(--fh,sans-serif);color:#ff5a5a;text-align:center;text-shadow:0 1px 3px #000;transform:translate(-50%,-50%)}
#mqPlant i{display:block;margin:0 auto 2px;width:0;height:0;border-left:13px solid transparent;border-right:13px solid transparent;border-bottom:22px solid #ff3a3a;filter:drop-shadow(0 0 6px #f00)}
#mqCap{position:fixed;left:50%;top:62%;transform:translateX(-50%);display:none;pointer-events:none;z-index:31;text-align:center;font:800 13px var(--fh,sans-serif);color:#fff;text-shadow:0 1px 3px #000}
#mqCap .r{width:56px;height:56px;border-radius:50%;margin:0 auto 4px;display:flex;align-items:center;justify-content:center;font-size:22px;
 -webkit-mask:radial-gradient(circle,transparent 21px,#000 22px);mask:radial-gradient(circle,transparent 21px,#000 22px)}
#mqCap .l{position:relative;margin-top:-46px;height:42px;font-size:22px;line-height:36px}
#mqCap.ct .r{animation:mqFl .4s infinite alternate}@keyframes mqFl{to{opacity:.35}}
`; document.head.appendChild(s);
  const add = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html || ''; document.body.appendChild(d); return d; };
  add('mqRound'); add('mqLeft'); add('mqPlant', '<i></i>PLANT UNDER ATTACK'); add('mqCap', '<div class="r"></div><div class="l"></div><div class="t"></div>');
  add('mqHh', '<svg viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="27" fill="rgba(0,0,0,.5)" stroke="rgba(255,255,255,.15)" stroke-width="5"/><circle id="mqHhA" cx="32" cy="32" r="27" fill="none" stroke="#9dff6a" stroke-width="5" stroke-linecap="round" transform="rotate(-90 32 32)" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b></b>');
  const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('width', 0); sv.setAttribute('height', 0); sv.style.position = 'absolute';
  sv.innerHTML = '<filter id="mqChalk"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>'; document.body.appendChild(sv);
})();
const mqOn = id => { const e = $(id); if (e) e.style.display = 'block'; return e; };
const mqOff = id => { const e = $(id); if (e && e.style.display !== 'none') e.style.display = 'none'; };

/* 51 zombies: headshots stagger, explosive kills throw limbs */
{ const _de = damageEnemy; damageEnemy = function (e, dmg, head, dir, boom, by) {
  const r = _de.apply(this, arguments);
  try { if (e && e.zombie && head && !boom && e.hp > 0 && (by === undefined || by === 'player') && !e.boss && Math.random() < 0.55) { e.stunT = Math.max(e.stunT || 0, 0.35); e.flinch = 1; e.atkT = 0; } } catch (er) {}
  return r; }; }
const MQ_LIMB = (() => { let m = null; return () => m || (m = [new THREE.MeshStandardMaterial({ color: 0x5a3a30, roughness: 0.85 }), new THREE.MeshStandardMaterial({ color: 0x6a1010, roughness: 0.5 })]); })();
function mqLimbs(e) {
  const p = e.group.position, mats = MQ_LIMB(), n = 3 + ((Math.random() * 2) | 0);
  for (let i = 0; i < n; i++) {
    const long = i < 2, g = new THREE.Mesh(new THREE.BoxGeometry(long ? 0.12 : 0.16, long ? 0.5 : 0.16, long ? 0.12 : 0.16), mats[i % 3 === 2 ? 1 : 0]);
    g.position.set(p.x, p.y + 1 + Math.random() * 0.4, p.z); g.castShadow = false; scene.add(g);
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 4;
    MQ.chunks.push({ g, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 4 + Math.random() * 4, rx: rnd(-9, 9), rz: rnd(-9, 9), t: 0 });
  }
  try { for (let i = 0; i < 4; i++) puff(p.x, p.y + 1.1, p.z, { color: 0x5a0a0a, size: 0.5, grow: 1.6, life: 0.7, vx: rnd(-1, 1), vy: rnd(0.5, 2), vz: rnd(-1, 1), op: 0.8 }); } catch (er) {}
}
{ const _zk = zombKill; zombKill = function (e, head, boom) { const r = _zk.apply(this, arguments); try { if (boom && e && e.group && !e.boss) mqLimbs(e); } catch (er) {} return r; }; }
function mqChunks(dt) {
  for (let i = MQ.chunks.length - 1; i >= 0; i--) {
    const c = MQ.chunks[i]; c.t += dt; const g = c.g;
    if (!c.rest) { c.vy -= 18 * dt; g.position.x += c.vx * dt; g.position.y += c.vy * dt; g.position.z += c.vz * dt; g.rotation.x += c.rx * dt; g.rotation.z += c.rz * dt;
      let gy = 0; try { gy = groundAt(g.position.x, g.position.z, g.position.y + 0.3); } catch (er) {}
      if (g.position.y < gy + 0.07) { g.position.y = gy + 0.07; if (c.vy < -3) { c.vy *= -0.3; c.vx *= 0.5; c.vz *= 0.5; } else c.rest = true; } }
    if (c.t > 6) { g.scale.multiplyScalar(0.92); if (c.t > 7) { scene.remove(g); g.geometry.dispose(); MQ.chunks.splice(i, 1); } }
  }
}
/* 52 zombies: a big chalk round number */
{ const _zr = zombRound; zombRound = function () { const r = _zr.apply(this, arguments); try { if (!(typeof Z !== 'undefined' && Z.dogRound)) mqRoundShow(Z.round); } catch (er) {} return r; }; }
function mqRoundShow(n) { const el = $('mqRound'); if (!el) return; el.textContent = n; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }

/* 53 LAST TOKE: players left + TOP 10 / FINAL 3; 54 loot glow */
function mqBr() {
  const B = M.br; if (!B || !(B.phase >= 0)) { mqOff('mqLeft'); return; }
  let n = -1; try { n = enemies.filter(e => e.entry && e.entry.alive !== false).length + (playerAlive() ? 1 : 0); if (M.online && typeof NET !== 'undefined' && NET.peers) n = Math.max(n, B.alive || n); } catch (er) {}
  if (n < 0) return; const el = mqOn('mqLeft');
  if (n !== MQ.left) { el.innerHTML = `<b>${n}</b>LEFT`; if (MQ.left > 0 && n < MQ.left) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } MQ.left = n; }
  if (playerAlive() && !M.over) {
    if (!MQ.top10 && n <= 10 && n > 3) { MQ.top10 = true; showBanner('TOP 10', 'stay in the smoke'); try { tone(660, 0.2, 0.1, 'triangle'); tone(990, 0.3, 0.08, 'triangle', null, { delay: 0.12 }); } catch (er) {} }
    if (!MQ.top3 && n <= 3 && n > 1) { MQ.top3 = MQ.top10 = true; showBanner('FINAL 3', 'one last toke'); try { tone(520, 0.25, 0.1, 'sawtooth', 780); } catch (er) {} }
  }
}
const MQ_GLOWT = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();
{ const _im = brlItemMesh; brlItemMesh = function (it) {
  const r = _im.apply(this, arguments);
  try { if (it && it.mesh && it.k === 'gun' && it.tier >= 1 && !(S && S.lootGlow === false)) {
    const col = BRL_RAR[it.tier].col, d = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: MQ_GLOWT(), color: col, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    d.rotation.x = -Math.PI / 2; d.position.y = 0.012; d.renderOrder = 3; it.mesh.add(d); const gl = { d, k: it.tier, ph: Math.random() * 6 };
    if (it.tier >= 3) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 3.2, 10, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })); b.position.y = 1.6; it.mesh.add(b); gl.b = b; }
    MQ.glows.push(gl); } } catch (er) {}
  return r; }; }
function mqGlows() {
  for (let i = MQ.glows.length - 1; i >= 0; i--) { const g = MQ.glows[i]; if (!g.d.parent || !g.d.parent.parent) { MQ.glows.splice(i, 1); continue; }
    const s = 0.5 + 0.5 * Math.sin(NOW * 2.4 + g.ph); g.d.material.opacity = 0.3 + 0.1 * g.k + 0.15 * s; if (g.b) g.b.material.opacity = 0.1 + 0.08 * s; }
}

/* 55 HORDE: wave ring while building, arrow to the plant when it is hit off screen */
const _mqV = new THREE.Vector3();
function mqEdge(el, x, y, z) {
  _mqV.set(x, y, z).project(camera); const behind = _mqV.z > 1; let sx = _mqV.x, sy = _mqV.y; if (behind) { sx = -sx; sy = -sy; }
  const on = !behind && Math.abs(sx) < 0.85 && Math.abs(sy) < 0.8; if (on) { el.style.display = 'none'; return false; }
  const k = 0.85 / Math.max(Math.abs(sx), Math.abs(sy) / 0.94, 0.001); sx *= k; sy *= k;
  el.style.display = 'block'; el.style.left = ((sx * 0.5 + 0.5) * innerWidth) + 'px'; el.style.top = ((-sy * 0.5 + 0.5) * innerHeight) + 'px';
  const i = el.querySelector('i'); if (i) i.style.transform = `rotate(${Math.atan2(sx, sy)}rad)`; return true;
}
function mqHh() {
  const H = M.hh; if (!H || H.over) { mqOff('mqHh'); mqOff('mqPlant'); return; }
  if (H.phase === 'prep' && H.t > 0) {
    if (MQ.hhPh !== 'prep' || H.t > MQ.hhMax) MQ.hhMax = Math.max(H.t, 1); const k = clamp(H.t / MQ.hhMax, 0, 1), el = mqOn('mqHh');
    const a = $('mqHhA'); a.setAttribute('stroke-dashoffset', (169.6 * (1 - k)).toFixed(1)); a.setAttribute('stroke', H.t < 10 ? '#ff5a3a' : '#9dff6a');
    const b = el.querySelector('b'), s = String(Math.ceil(H.t)); if (b.textContent !== s) { b.textContent = s; if (H.t < 5.5) try { tone(880, 0.06, 0.05, 'square'); } catch (er) {} }
  } else mqOff('mqHh');
  MQ.hhPh = H.phase;
  const p = H.plant; if (p && NOW - (p.hitT || 0) < 1.8 && playerAlive()) mqEdge($('mqPlant'), p.x, (p.y || 0) + 1.5, p.z); else mqOff('mqPlant');
}

/* 56 Prop Hunt: props whistle more often as the clock runs down; a prop can taunt (PING) for points */
function mqWhistle(x, z, loud) { try { const o = at(x, z, 26); tone(1700, 0.14, 0.09 * loud, 'sine', 2500, o); tone(2500, 0.18, 0.08 * loud, 'sine', 1900, Object.assign({}, o, { delay: (o.delay || 0) + 0.17 })); } catch (er) {} }
function mqPh(dt) {
  const ph = M.ph; if (!ph) return; let hiding = false; try { hiding = phHiding(); } catch (er) {}
  if (!hiding && ph.t < 75 && !M.over) {
    const k = clamp(1 - ph.t / 75, 0, 1), gap = 16 - k * 11, props = 1 - ph.hunt;
    for (const e of enemies) if (e.entry && e.entry.alive !== false && e.team === props && !e.net) {
      const id = e.entry.name || e.id; if (MQ.phT[id] === undefined) MQ.phT[id] = Math.random() * gap;
      if ((MQ.phT[id] -= dt) <= 0) { MQ.phT[id] = gap * (0.7 + Math.random() * 0.6); mqWhistle(e.group.position.x, e.group.position.z, 0.6 + k * 0.8); }
    }
  }
  let meProp = false; try { meProp = phMeProp() && playerAlive(); } catch (er) {}
  const down = !!(kb('ping') || (typeof pad !== 'undefined' && pad.ping));
  if (meProp && !hiding && down && !MQ.pingH && NOW - MQ.tauntT > 8) { MQ.tauntT = NOW; mqWhistle(P.x, P.z, 1.2); G.score += 25; if (M.me) M.me.score = (M.me.score || 0) + 25; try { popScore('+25', '', 'TAUNT'); } catch (er) {} }
  MQ.pingH = down;
}

/* 57 S&D: a red light pulses with the bomb's LED; a rising whine in the last 5 s */
function mqBomb() {
  const sn = M.snd, on = sn && sn.state === 'planted' && sn.bomb && typeof OBJ !== 'undefined' && OBJ.bomb;
  if (!on) { if (MQ.bombL) MQ.bombL.intensity = 0; MQ.whine = false; return; }
  if (!MQ.bombL || !MQ.bombL.parent) mqBombLight();
  const led = OBJ.bomb.userData.led; MQ.bombL.position.set(sn.bomb.x, (sn.bomb.y || 0) + 0.35, sn.bomb.z); MQ.bombL.intensity = led && led.visible ? 2.2 : 0.15;
  if (sn.bomb.t < 5 && !MQ.whine) { MQ.whine = true; try { tone(500, 5, 0.06, 'sine', 3200, at(sn.bomb.x, sn.bomb.z, 16)); } catch (er) {} }
}

/* 58 TURF WAR: a capture meter while you stand on a spot */
function mqDom() {
  const D = M.dom, el = $('mqCap'); if (!D || !playerAlive()) { mqOff('mqCap'); return; }
  let p = null; for (const q of D.pts) if (Math.hypot(P.x - q.x, P.z - q.z) < DOM_R && Math.abs(P.y - (q.y || 0)) < 2.5) p = q;
  if (!p) { mqOff('mqCap'); return; }
  const me = M.myTeam, mine = (TEAM_COL && TEAM_COL[me]) || '#5ab0ff', them = (TEAM_COL && TEAM_COL[1 - me]) || '#ff7a3a';
  let txt, col, k = p.prog || 0;
  if (p.status) { txt = 'CONTESTED'; col = '#ffd25a'; }
  else if (p.own === me && k >= 1) { txt = 'HOLDING'; col = mine; }
  else if (p.capT === me || p.capT === -1) { txt = 'TAKING'; col = mine; }
  else { txt = 'CLEARING'; col = them; }
  el.style.display = 'block'; el.classList.toggle('ct', !!p.status);
  el.querySelector('.r').style.background = `conic-gradient(${col} ${(k * 360).toFixed(1)}deg, rgba(255,255,255,.14) 0)`;
  el.querySelector('.l').textContent = p.n; el.querySelector('.t').textContent = `${txt} ${p.n}` + (txt === 'HOLDING' ? '' : ` · ${Math.round(k * 100)}%`);
}
/* 59 FFA: a banner when someone is one kill from winning */
function mqFfa() {
  if (!M.def || M.def.teams || M.over || !M.cfg || !(M.cfg.score > 1) || ['gun', 'br', 'ph', 'snd', 'inf', 'gf', 'zomb', 'hh', 'camp', 'range', 'surv'].includes(M.mode) || M.br || M.hh) return;
  const lim = M.cfg.score;
  for (const en of M.entries) if (en.kills === lim - 1 && !MQ.ffa[en.name]) {
    MQ.ffa[en.name] = 1;
    if (en.isPlayer) { showBanner('1 KILL TO WIN', 'finish it'); try { tone(784, 0.18, 0.1, 'triangle'); tone(1175, 0.35, 0.09, 'triangle', null, { delay: 0.15 }); } catch (er) {} }
    else { showBanner('1 KILL TO WIN', `${en.name} is on match point`); try { tone(220, 0.4, 0.1, 'sawtooth', 160); } catch (er) {} }
  }
}
/* 60 range: health bars over the dummies */
function mqBarTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const t = new THREE.CanvasTexture(c); t.userData = { c }; return t; }
function mqBarDraw(b, hp, max, dmg) {
  const c = b.tex.userData.c, g = c.getContext('2d'), k = clamp(hp / max, 0, 1); g.clearRect(0, 0, 128, 32);
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(4, 14, 120, 12); g.fillStyle = k > 0.5 ? '#7dff6a' : k > 0.25 ? '#ffd25a' : '#ff4a3a'; g.fillRect(6, 16, 116 * k, 8);
  g.font = 'bold 13px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(dmg > 0 ? `${Math.round(hp)} / ${max}  (-${Math.round(dmg)})` : `${Math.round(hp)} / ${max}`, 64, 11); b.tex.needsUpdate = true;
}
{ const _rd = rangeDummy; rangeDummy = function (s) {
  const e = _rd.apply(this, arguments);
  try { const tex = mqBarTex(), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    sp.scale.set(0.9, 0.225, 1); sp.position.y = 2.05; sp.visible = false; e.group.add(sp); const b = { e, sp, tex, hp: -1, full: e.maxHp }; MQ.rbars.push(b); mqBarDraw(b, e.hp, e.maxHp, 0); } catch (er) {}
  return e; }; }
function mqRange() {
  for (let i = MQ.rbars.length - 1; i >= 0; i--) { const b = MQ.rbars[i], e = b.e;
    if (!enemies.includes(e) || M.mode !== 'range') { MQ.rbars.splice(i, 1); continue; }
    const hp = Math.max(0, e.hp); if (hp !== b.hp) { mqBarDraw(b, hp, e.maxHp, hp < e.maxHp ? e.maxHp - hp : 0); b.hp = hp; }
    b.sp.visible = hp < e.maxHp; }
}

{ const _t = tick; tick = function (dt) {
  const r = _t.apply(this, arguments);
  try { if (MQ.chunks.length) mqChunks(dt); } catch (er) {}
  try { if (G.state === 'playing' || G.state === 'respawning' || G.state === 'over') {
    if (M && M.br) mqBr(); else mqOff('mqLeft');
    if (MQ.glows.length) mqGlows();
    if (M && M.hh) mqHh(); else { mqOff('mqHh'); mqOff('mqPlant'); }
    if (M && M.ph) mqPh(dt);
    if (M && M.mode === 'snd' || MQ.bombL) mqBomb();
    if (M && M.dom) mqDom(); else mqOff('mqCap');
    mqFfa();
    if (MQ.rbars.length) mqRange();
  } else { mqOff('mqLeft'); mqOff('mqHh'); mqOff('mqPlant'); mqOff('mqCap'); } } catch (er) {}
  return r; }; }
{ const _sm = startMatch; startMatch = function () {
  MQ.ffa = {}; MQ.left = -1; MQ.top10 = MQ.top3 = false; MQ.phT = {}; MQ.whine = false; MQ.hhPh = ''; MQ.glows = []; MQ.rbars = [];
  for (const c of MQ.chunks) scene.remove(c.g); MQ.chunks = [];
  return _sm.apply(this, arguments); }; }
window.MQ_GET = () => MQ;

// 1.2.214: adding a light in the middle of a match makes three.js rebuild the shader of every material on screen (the light count
// is part of every shader): planting the bomb froze the game. The bomb light now goes in when an S&D match starts (warm214.js), switched off.
function mqBombLight() { if (!MQ.bombL) MQ.bombL = new THREE.PointLight(0xff2010, 0, 5, 2); if (!MQ.bombL.parent) scene.add(MQ.bombL); }
