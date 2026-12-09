/* ================================================================== 1.2.172 MODES + MAPS (items 23-30 of the owner's 50)
   23 WEATHER in CUSTOM MATCH (RULES: AUTO / CLEAR / RAIN / MIST / LEAVES / SNOW / HAZE).
   24 MAP EVENTS (offline matches, once a match, somewhere between 35% and 75% of it): FREIGHT TRAIN (rumble, horn, shake;
      gunshots carry less while it passes), AIR RAID DRILL (siren, red pulse; bots cannot hear footsteps), POWER CUT on the
      night maps (it goes dark for 10 s, then flickers back).
   25 S&D FINAL KILLCAM: when you get the last kill of an offline S&D match, the end replays it as FINAL KILLCAM.
   26 S&D PRACTICE in the STASH YARD (pause menu): PLANT RACE (run to the site, plant 4 s) and DEFUSE RACE (find the bomb,
      defuse 6 s). Bests kept.
   27 ZOMBIES STORY TRACKER: the pause menu in zombies lists every chapter of the map's story, done / now / next.
   28 HIGH NOON: a 1v1 duel vs one bot, pistols only, first to 10, on a small map (PLAYLIST screen, HIGH NOON card).
   29 RULES: ONE SHOT KILLS (everything kills in one hit, both sides) and NO HUD.
   30 MAP RECORDS: your best score and kills on every map (career stats, and the lobby map card). */
const P73 = { ev: null, evAt: 0, evDone: false, final: false, drill: null };
const P73_WX = [['auto', 'AUTO'], ['', 'CLEAR'], ['rain', 'RAIN'], ['mist', 'MIST'], ['leaves', 'LEAVES'], ['snow', 'SNOW'], ['haze', 'HAZE']];
(function () {
  const st = document.createElement('style');
  st.textContent = `#p73Dark{position:fixed;inset:0;z-index:6;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,8,.55),rgba(0,0,6,.92));opacity:0;transition:opacity .15s}
#p73Red{position:fixed;inset:0;z-index:6;pointer-events:none;box-shadow:inset 0 0 160px 40px rgba(255,20,20,.55);opacity:0}
body.p73nohud #hud>*:not(#cross):not(#hitmarker){visibility:hidden!important}body.p73nohud #tacTop,body.p73nohud #tacHp,body.p73nohud #tacAmmo,body.p73nohud #hcCmp{visibility:hidden!important}
.p73ee{margin:10px 0;padding:10px 12px;background:rgba(10,20,12,.85);border-left:3px solid #7dff9a;font:600 12px var(--fb,sans-serif);color:#dfe}
.p73ee h4{margin:0 0 6px;font:700 12px var(--fh,sans-serif);letter-spacing:3px;color:#7dff9a}.p73ee div{padding:2px 0;opacity:.55}.p73ee div.d{opacity:.9;text-decoration:line-through}.p73ee div.n{opacity:1;color:#fff}
.p73ee div i{font-style:normal;display:inline-block;width:18px;color:#7dff9a}
.p73rec{width:100%;border-collapse:collapse;font:600 12px var(--fb,sans-serif);margin-top:8px}.p73rec td,.p73rec th{padding:4px 8px;border-bottom:1px solid rgba(255,255,255,.08);text-align:left}.p73rec th{color:#7dff9a;letter-spacing:2px;font-size:11px}
#p73Drill{position:fixed;left:50%;top:150px;transform:translateX(-50%);z-index:30;background:rgba(0,0,0,.6);padding:6px 16px;font:700 14px var(--fb,sans-serif);color:#fff;letter-spacing:2px;text-align:center;pointer-events:none}#p73Drill small{display:block;font-size:11px;color:#7dff9a}`;
  document.head.appendChild(st);
})();

/* ---------- 23 + 29 rules */
{ const _rr = rulesRows; rulesRows = function (rows, R) {
  _rr(rows, R);
  if (R.wx === undefined) R.wx = 'auto';
  rows.push({ name: 'WEATHER', hint: 'AUTO = the map decides', t: 'seg', opts: P73_WX, get: () => R.wx, set: v => { R.wx = v; } });
  rows.push({ name: 'ONE SHOT KILLS', hint: 'Every hit kills, bots too', t: 'toggle', get: () => !!R.oneshot, set: v => { R.oneshot = v; } });
  rows.push({ name: 'NO HUD', hint: 'Only the crosshair', t: 'toggle', get: () => !!R.nohud, set: v => { R.nohud = v; } });
}; }
const p73Rule = k => !!(M && M.cfg && M.cfg.rules && M.cfg.rules[k]);
{ const _hp = hurtPlayer; hurtPlayer = function (dmg, fx, fz, boom) { if (p73Rule('oneshot') && inMatch() && dmg > 0) dmg = 9999; return _hp.call(this, dmg, fx, fz, boom); }; }
{ const _de = damageEnemy; damageEnemy = function (e, dmg) { if (p73Rule('oneshot') && inMatch() && dmg > 0 && e && e.entry) { const a = [].slice.call(arguments); a[1] = 9999; return _de.apply(this, a); } return _de.apply(this, arguments); }; }

/* ---------- 28 HIGH NOON + per-match setup */
const P73_NOON_MAPS = ['skatepark', 'killhouse', 'trimhouse'];
function p73Noon() {
  const map = P73_NOON_MAPS.find(m => MAPS[m] && !MAPS[m].hidden) || DEFAULT_MAP;
  try { initAudio(); clearMenuSoldiers(); } catch (e) {}
  startMatch('ffa', { custom: true, noon: 1, map, players: 2, score: 10, time: 6, rules: Object.assign(rulesDefault(), { weap: 'pistols', streaks: false, nades: false }) });
}
{ const _rp = renderPlaylist; renderPlaylist = function () {
  _rp.apply(this, arguments);
  try { const g = $('plGrid'); if (g && !g.querySelector('[data-noon]')) { const b = document.createElement('button'); b.className = 'mode-card pl-card p73noon'; b.dataset.noon = '1';
    b.innerHTML = '<i>1v1</i><b>HIGH NOON</b><p>A pistol duel with one bot. No streaks, no grenades. First to 10.</p><span>OFFLINE · 1v1 · PISTOLS</span><em>PLAY NOW ▸</em>';
    b.onclick = () => { sfx.ui(); p73Noon(); }; g.appendChild(b); } } catch (e) {}
}; }
{ const _sm = startMatch; startMatch = function (mode, custom) {
  const r = _sm.apply(this, arguments);
  try {
    P73.ev = null; P73.evDone = false; P73.final = false; P73.evAt = rnd(0.35, 0.75); p73EvEnd(true);
    const R = M && M.cfg && M.cfg.rules;
    if (typeof GA !== 'undefined') { if (R && R.wx !== undefined && R.wx !== 'auto') { GA.forceWx = R.wx; P73.wxSet = true; try { ambStart(); } catch (e) {} } else if (P73.wxSet) { GA.forceWx = null; P73.wxSet = false; } }
    document.body.classList.toggle('p73nohud', !!(R && R.nohud));
    if (M && M.cfg && M.cfg.noon) setTimeout(() => { try { showBanner('HIGH NOON', 'one on one · pistols · first to 10'); for (let i = 0; i < 3; i++) tone([660, 880, 990][i], 0.5, 0.05, 'sine', [700, 840, 1320][i], { delay: i * 0.45 }); } catch (e) {} }, 1200);
  } catch (e) {}
  return r;
}; }
{ const _lg = leaveGame; leaveGame = function () { document.body.classList.remove('p73nohud'); p73EvEnd(true); p73DrillStop(true); if (P73.wxSet && typeof GA !== 'undefined') { GA.forceWx = null; P73.wxSet = false; } return _lg.apply(this, arguments); }; }

/* ---------- 24 map events */
function p73EvWanted() { return M && M.def && !M.online && inMatch() && !M.br && !M.hh && !M.ph && M.mode !== 'range' && M.mode !== 'camp' && M.cfg && (M.cfg.time || 0) > 0 && !(M.cfg && M.cfg.noon); }
function p73EvStart(kind) {
  const night = /_night/.test(curMap || ''); kind = kind || (night && Math.random() < 0.5 ? 'blackout' : Math.random() < 0.5 ? 'train' : 'siren');
  P73.ev = { k: kind, t: 0, len: kind === 'blackout' ? 11 : kind === 'train' ? 9 : 10 }; P73.evDone = true; P73.evN = (P73.evN || 0) + 1;
  const o = { vol: 0.8 };
  if (kind === 'train') { showBanner('FREIGHT TRAIN', 'it is loud: shots carry less while it passes'); burst(8, 180, 0.22, 'lowpass', o); burst(7, 700, 0.06, 'bandpass', Object.assign({}, o, { delay: 0.8 })); for (let i = 0; i < 2; i++) { tone(233, 1.3, 0.09, 'sawtooth', 228, { delay: 0.6 + i * 1.6 }); tone(277, 1.3, 0.08, 'sawtooth', 272, { delay: 0.6 + i * 1.6 }); } }
  if (kind === 'siren') { showBanner('AIR RAID DRILL', 'the siren covers your footsteps'); for (let i = 0; i < 4; i++) tone(420, 1.2, 0.07, 'sawtooth', 820, { delay: i * 2.4 }), tone(820, 1.2, 0.07, 'sawtooth', 420, { delay: i * 2.4 + 1.2 }); }
  if (kind === 'blackout') { showBanner('POWER CUT', 'the lights are out'); burst(0.3, 3000, 0.2, 'highpass'); tone(110, 0.6, 0.06, 'square', 40); }
}
function p73EvEnd(quiet) { P73.ev = null; const d = $('p73Dark'), r = $('p73Red'); if (d) d.style.opacity = 0; if (r) r.style.opacity = 0; }
function p73EvTick(dt) {
  if (!P73.ev && !P73.evDone && p73EvWanted() && G.state === 'playing' && M.t > M.cfg.time * 60 * P73.evAt) p73EvStart();
  const E = P73.ev; if (!E) return; E.t += dt;
  if (E.t > E.len || !M || G.state === 'over') { p73EvEnd(); return; }
  if (E.k === 'train') G.shake = Math.max(G.shake, 0.004 * Math.sin(Math.PI * E.t / E.len));
  if (E.k === 'siren') { let r = $('p73Red'); if (!r) { r = document.createElement('div'); r.id = 'p73Red'; document.body.appendChild(r); } r.style.opacity = (0.25 + 0.25 * Math.sin(E.t * 2.6)).toFixed(2); }
  if (E.k === 'blackout') { let d = $('p73Dark'); if (!d) { d = document.createElement('div'); d.id = 'p73Dark'; document.body.appendChild(d); }
    const back = E.len - E.t; d.style.opacity = back < 1.5 ? (Math.random() < 0.5 ? 0.85 : 0.1) * (back / 1.5) : 0.85; }
}
{ const _bh = botsHear; botsHear = function (x, z, team, r, who) { if (P73.ev && P73.ev.k === 'train') r *= 0.45; return _bh.call(this, x, z, team, r, who); }; }
{ const _st = p72StepTick; p72StepTick = function (dt) { if (P73.ev && P73.ev.k === 'siren') return; return _st(dt); }; }

/* ---------- 25 S&D final killcam */
{ const _pw = potgWanted; potgWanted = function () {
  P73.final = false;
  try {
    if (M && M.mode === 'snd' && !M.online && POTG.kills.length && S.potg !== false) {
      const k = POTG.kills[POTG.kills.length - 1];
      if (M.t - k.t < 6) { const fr = POTG.buf.filter(f => f.t >= k.t - 4.5 && f.t <= k.t + 1.5); if (fr.length > 10) { POTG.pend = null; POTG.best = { score: 999, kills: 1, heads: k.head ? 1 : 0, frames: fr, dead: [[k.key, k.t]] }; P73.final = true; return true; } }
    }
  } catch (e) {}
  return _pw.apply(this, arguments);
}; }
{ const _pp = potgPlay; potgPlay = function (done) {
  const r = _pp.apply(this, arguments);
  try { if (P73.final) { const b = document.querySelector('#potgOv .po-tag b'); if (b) b.textContent = 'FINAL KILLCAM'; const s = document.querySelector('#potgOv .po-tag span'); if (s) s.textContent = 'THE ROUND THAT WON IT'; } } catch (e) {}
  return r;
}; }

/* ---------- 26 S&D practice in the STASH YARD */
function p73DrillStart(k) {
  if (!M || M.mode !== 'range') return false; p73DrillStop(true);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), d = k === 'plant' ? 14 : rnd(16, 24), a = P.yaw + rnd(-0.6, 0.6);
  let x = P.x - Math.sin(a) * d, z = P.z - Math.cos(a) * d; x = clamp(x, PLAYRECT[0] + 3, PLAYRECT[1] - 3); z = clamp(z, PLAYRECT[2] + 3, PLAYRECT[3] - 3);
  const y = groundAt(x, z, 50);
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.RingGeometry(k === 'plant' ? 2.6 : 0.9, k === 'plant' ? 3 : 1.1, 40), new THREE.MeshBasicMaterial({ color: k === 'plant' ? 0xffc040 : 0xff3a3a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  if (k === 'defuse') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0xff2020, emissiveIntensity: 0.4 })); b.position.y = 0.11; g.add(b); }
  else { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), new THREE.MeshBasicMaterial({ color: 0xffc040 })); pole.position.y = 1.5; g.add(pole); }
  g.position.set(x, y, z); scene.add(g);
  P73.drill = { k, g, x, z, t: 0, hold: 0, need: k === 'plant' ? 4 : 6, r: k === 'plant' ? 3 : 1.6 };
  try { showBanner(k === 'plant' ? 'PLANT RACE' : 'DEFUSE RACE', k === 'plant' ? 'run to the yellow site and hold USE for 4 s' : 'find the bomb and hold USE for 6 s'); sfx.ui(); } catch (e) {}
  return true;
}
function p73DrillStop(quiet, done) {
  const D = P73.drill; if (!D) return; scene.remove(D.g); P73.drill = null; const h = $('p73Drill'); if (h) h.remove();
  if (done) { PROG.sndpr = PROG.sndpr || {}; const old = PROG.sndpr[D.k], best = !old || D.t < old; if (best) PROG.sndpr[D.k] = +D.t.toFixed(2); try { saveProg(); } catch (e) {}
    P73.lastDrill = { k: D.k, t: D.t, best }; try { showBanner(`${D.k === 'plant' ? 'PLANTED' : 'DEFUSED'} · ${D.t.toFixed(2)} S`, best ? 'NEW BEST' : `best ${old.toFixed(2)} s`); sfx.streak(); } catch (e) {} }
}
function p73DrillTick(dt) {
  const D = P73.drill; if (!D) return; if (G.state !== 'playing') return;
  D.t += dt; D.g.children[0].material.opacity = 0.5 + 0.3 * Math.sin(D.t * 6);
  let use = kb('use'); try { const g = pad.gp; if (g && g.buttons[2] && g.buttons[2].pressed) use = true; } catch (e) {}
  const inside = Math.hypot(P.x - D.x, P.z - D.z) < D.r;
  if (inside && use) { D.hold += dt; if (D.hold >= D.need) { p73DrillStop(false, true); return; } } else D.hold = 0;
  let h = $('p73Drill'); if (!h) { h = document.createElement('div'); h.id = 'p73Drill'; document.body.appendChild(h); }
  const best = (PROG.sndpr || {})[D.k];
  h.innerHTML = `${D.k === 'plant' ? 'PLANT RACE' : 'DEFUSE RACE'} · ${D.t.toFixed(1)} S${D.hold > 0 ? ` · ${D.k === 'plant' ? 'PLANTING' : 'DEFUSING'} ${Math.round(D.hold / D.need * 100)}%` : inside ? ' · HOLD USE' : ''}<small>${best ? 'BEST ' + best.toFixed(2) + ' S' : 'NO BEST YET'}</small>`;
}
{ const _ap = aimPauseButtons; aimPauseButtons = function () {
  const r = _ap.apply(this, arguments);
  try {
    const box = $('aimPz'); const sp = PROG.sndpr || {};
    if (box && !box.querySelector('[data-p73d]')) { box.insertAdjacentHTML('beforeend', `<div class="aim-pz-h">S&amp;D PRACTICE</div><button class="btn" data-p73d="plant">PLANT RACE<small> · ${sp.plant ? 'best ' + sp.plant.toFixed(2) + ' s' : 'run + 4 s plant'}</small></button><button class="btn" data-p73d="defuse">DEFUSE RACE<small> · ${sp.defuse ? 'best ' + sp.defuse.toFixed(2) + ' s' : 'find it + 6 s defuse'}</small></button>`);
      for (const x of box.querySelectorAll('[data-p73d]')) x.onclick = () => { try { resumeGame(); } catch (e) {} p73DrillStart(x.dataset.p73d); }; }
    p73EeBox();
  } catch (e) {}
  return r;
}; }

/* ---------- 27 zombies story tracker (pause menu) */
function p73EeHtml() {
  if (!M || M.mode !== 'zomb' || typeof ZS === 'undefined' || ZS.off || typeof ZS_CHAPTERS === 'undefined') return '';
  const c = zsChapterNow();
  return `<h4>${ZS_TEXT.title} · THE STORY</h4>` + ZS_CHAPTERS.map((ch, i) => { const st = i < c || ZS.done ? 'd' : i === c ? 'n' : '';
    const extra = i === c ? (i === 0 ? ` (${zsFuses()}/3)` : i === 2 ? ` (${zsStashes()}/3)` : '') : '';
    return `<div class="${st}"><i>${st === 'd' ? '✓' : st === 'n' ? '▸' : '·'}</i>${i + 1}. ${ch.name}${st === 'n' ? ' · ' + ch.goal + extra : ''}</div>`; }).join('') + (ZS.done ? '<div class="n"><i>★</i>STORY COMPLETE</div>' : '');
}
function p73EeBox() {
  const side = $('pzSide'); let box = $('p73Ee'); const html = p73EeHtml();
  if (!html) { if (box) box.remove(); return; }
  if (!box && side) { box = document.createElement('div'); box.id = 'p73Ee'; box.className = 'p73ee'; side.parentNode.insertBefore(box, side); }
  if (box) box.innerHTML = html;
}

/* ---------- 30 map records */
function p73RecordMatch() {
  if (!M || !M.me || !curMap || G.bench || M.mode === 'range' || M.mode === 'camp' || M.mode === 'zomb' || M.hh) return;
  const R = PROG.mapRec = PROG.mapRec || {}, o = R[curMap] = R[curMap] || { s: 0, k: 0, n: 0, w: 0 };
  const sc = M.me.score | 0, k = M.me.kills | 0; o.n++; if (M.result === 1) o.w++;
  if (sc > o.s) { o.s = sc; o.sm = M.mode; P73.newRec = curMap; } if (k > o.k) o.k = k;
  try { saveProg(); } catch (e) {}
}
{ const _em = endMatch; endMatch = function () { const was = M && M.over; const r = _em.apply(this, arguments); try { if (!was) p73RecordMatch(); } catch (e) {} return r; }; }
function p73RecHtml() {
  const R = PROG.mapRec || {}, ks = Object.keys(R).filter(k => MAPS[k]).sort((a, b) => R[b].s - R[a].s);
  if (!ks.length) return '<div class="p73rec-none">PLAY A MATCH TO SET YOUR FIRST MAP RECORD</div>';
  return `<table class="p73rec"><tr><th>MAP</th><th>BEST SCORE</th><th>MOST KILLS</th><th>MATCHES</th><th>WINS</th></tr>${ks.map(k => `<tr><td>${MAPS[k].name}</td><td>${R[k].s.toLocaleString()}</td><td>${R[k].k}</td><td>${R[k].n}</td><td>${R[k].w}</td></tr>`).join('')}</table>`;
}
{ const _rs = renderStats; renderStats = function () {
  const r = _rs.apply(this, arguments);
  try { const host = document.querySelector('#career .career-body, #career .cr-body, #career') ; if (host) { let b = $('p73Rec'); if (!b) { b = document.createElement('div'); b.id = 'p73Rec'; b.className = 'p73ee'; host.appendChild(b); } b.innerHTML = '<h4>MAP RECORDS</h4>' + p73RecHtml(); } } catch (e) {}
  return r;
}; }
// the lobby map card: your record on that map
setInterval(() => { try { const c = $('lrMap'); if (!c || curScreen !== 'lobby') return; const nm = c.textContent || ''; const id = Object.keys(MAPS).find(k => MAPS[k].name && nm.includes(MAPS[k].name)); let t = c.querySelector('.p73mr');
  const o = id && (PROG.mapRec || {})[id]; if (!o) { if (t) t.remove(); return; } if (!t) { t = document.createElement('div'); t.className = 'p73mr'; t.style.cssText = 'font:700 10px var(--fb,sans-serif);letter-spacing:2px;color:#7dff9a;margin-top:4px'; c.appendChild(t); }
  t.textContent = `YOUR RECORD · ${o.s.toLocaleString()} SCORE · ${o.k} KILLS`; } catch (e) {} }, 1000);

{ const _tk = tick; tick = function (dt) { _tk(dt); try { p73EvTick(dt); p73DrillTick(dt); } catch (e) {} }; }
window.P73_GET = () => P73;
