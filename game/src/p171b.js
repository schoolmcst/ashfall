/* ================================================================== 1.2.171 SOUND & MUSIC (items 71-80 of the 100)
   71 FOOTSTEPS BY STANCE: your sprint steps are heavier, crouch steps soft; crouching enemies are much quieter, sprinting ones louder.
   72 RAIN ON ROOFS: in the rain, a drum of rain on the roof over your head when you are under one.
   73 MUSIC DUCKS while you aim down sights and when you are low on health (a gain node in front of both music players).
   74 EAR RINGING: a close blast rings in your ears and muffles the world for a moment (S.earRing).
   75 ROOM TONE: a soft hum indoors, a deeper rumble underground (S.roomTone).
   76 VOLUMES: UI SOUNDS (S.uiVol) and VOICES (S.voiceVol: every spoken line) get their own sliders.
   77 TEAMMATE DOWN: a soft falling cue when someone on your team dies.
   78 SPAWNS: a short chirp when a teammate spawns near you, a low thud for an enemy.
   79 CROWD: cheers when you win, groans when you lose on the results screen.
   80 RADIO: ◀ station ▶ on the main menu and in the lobbies (RADIO list, radioSet). */
const SND7 = { duck: null, routed: new WeakSet(), rain: null, room: null, alive: new Map(), uiK: 0, muf: 0 };
for (const [k, v] of [['earRing', true], ['roomTone', true], ['uiVol', 100], ['voiceVol', 100]]) if (S[k] === undefined) S[k] = v;
try { SCHEMA.AUDIO.push(
  { k: 'uiVol', t: 'range', name: 'UI SOUNDS VOLUME', hint: 'Menu clicks, hovers and tabs', min: 0, max: 100, step: 5, fmt: v => v + '%' },
  { k: 'voiceVol', t: 'range', name: 'VOICES VOLUME', hint: 'Every spoken line: squad callouts, countdown, survivors', min: 0, max: 100, step: 5, fmt: v => v + '%' },
  { k: 'earRing', t: 'toggle', name: 'EAR RINGING', hint: 'A close explosion rings in your ears and muffles sound for a moment' },
  { k: 'roomTone', t: 'toggle', name: 'ROOM TONE', hint: 'A quiet hum indoors and a rumble underground' }); } catch (e) {}

/* ---------- 76 UI and voice volume */
{ const _p = prcUi; prcUi = function () { SND7.uiK++; try { return _p.apply(this, arguments); } finally { SND7.uiK--; } }; }
{ const _tn = tone; tone = function (f, d, g) { if (SND7.uiK > 0) { const k = (S.uiVol !== undefined ? S.uiVol : 100) / 100; if (k <= 0) return; arguments[2] = g * k; } return _tn.apply(this, arguments); }; }
{ const _bu = burst; burst = function (d, c, g) { if (SND7.uiK > 0) { const k = (S.uiVol !== undefined ? S.uiVol : 100) / 100; if (k <= 0) return; arguments[2] = g * k; } if (SND7.muf > 0 && c > 1200) arguments[1] = c * (1 - 0.7 * SND7.muf); return _bu.apply(this, arguments); }; }
try { if (window.speechSynthesis && !speechSynthesis._snd7) { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { try { u.volume = clamp((u.volume !== undefined ? u.volume : 1) * ((S.voiceVol !== undefined ? S.voiceVol : 100) / 100), 0, 1); } catch (e) {} return sp(u); }; speechSynthesis._snd7 = 1; } } catch (e) {}

/* ---------- 71 footsteps by stance */
{ const _st = sfx.step; sfx.step = function (v) { let k = 1; try { if (P.eye < 1.35) k = 0.4; else if (Math.hypot(P.vx, P.vz) > 6.2) { k = 1.35; burst(0.05, 220, 0.06 * (v || 1)); } } catch (e) {} return _st.call(this, (v === undefined ? 1 : v) * k); }; }
updateEnemyFootsteps = function () {
  for (const e of enemies) {
    const x = e.group.position.x, z = e.group.position.z;
    if (e.fsX === undefined) { e.fsX = x; e.fsZ = z; e.fsD = Math.random(); continue; }
    const step = Math.hypot(x - e.fsX, z - e.fsZ); e.fsD += step; e.fsX = x; e.fsZ = z;
    if (e.fsD > 0.8) { e.fsD = 0; if (e.silent) continue; const d = Math.hypot(x - P.x, z - P.z), aw = perk('aware'), cr = (e.crouchK || 0) > 0.5 || e._btCr;
      const reach = (aw ? 38 : 22) * (cr ? 0.5 : 1); if (d >= reach) continue;
      const o = at(x, z, aw ? 11 : 6); if (cr) o.vol *= 0.35; else if (e.speed && step > 0 && (e.sprintT > 0 || (e.mvSp || 0) > 5.5)) o.vol *= 1.3; sfx.estep(o); }
  }
};

/* ---------- 73 music duck */
function snd7Duck(dt) {
  if (!actx || !bus) return;
  if (!SND7.duck) { SND7.duck = actx.createGain(); SND7.duck.connect(bus.master); }
  for (const g of [typeof MUS !== 'undefined' && MUS.g, typeof MX !== 'undefined' && MX.g]) if (g && !SND7.routed.has(g)) { try { g.disconnect(); g.connect(SND7.duck); SND7.routed.add(g); } catch (e) {} }
  let k = 1; if (G.state === 'playing') { if (G.adsOn) k = Math.min(k, 0.55); const hp = G.health / Math.max(1, G.maxHp || 100); if (hp < 0.35) k = Math.min(k, 0.4 + hp); }
  SND7.duck.gain.setTargetAtTime(k, actx.currentTime, 0.25);
}

/* ---------- 74 ear ringing */
{ const _ex = explode; explode = function (p) {
  const r = _ex.apply(this, arguments);
  try { if (S.earRing && playerAlive()) { const d = Math.hypot(P.x - p.x, P.y + 1 - p.y, P.z - p.z); if (d < 9) { const k = 1 - d / 9; SND7.muf = Math.max(SND7.muf, k);
    tone(3600 + Math.random() * 500, 1.2 + 2.2 * k, 0.05 * k + 0.012, 'sine'); if (bus) { const t = actx.currentTime; bus.sfx.gain.cancelScheduledValues(t); bus.sfx.gain.setValueAtTime(S.sfx / 100 * (1 - 0.65 * k), t); bus.sfx.gain.linearRampToValueAtTime(S.sfx / 100, t + 0.6 + 2 * k); } } } } catch (e) {}
  return r; }; }

/* ---------- 72 rain on roofs + 75 room tone: two looping noise beds on the ambience bus */
function snd7Bed(type, f, q) { const s = actx.createBufferSource(); s.buffer = getNoise(); s.loop = true; const fl = actx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = actx.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(bus.amb); s.start(); return { s, fl, g }; }
function snd7Beds(dt) {
  if (!actx || !bus) return;
  const inM = G.state === 'playing' && M && M.def && typeof inMatch === 'function' && inMatch();
  let roof = false; try { roof = inM && typeof mpdRoofOver === 'function' && mpdRoofOver(P.x, P.z, P.y); } catch (e) {}
  let under = false; try { under = inM && (P.y < -2.5 || (typeof curMap === 'string' && /metro|tunnel|bunker/.test(curMap) && roof)); } catch (e) {}
  const rain = inM && typeof AMB !== 'undefined' && AMB.kind === 'rain';
  if (!SND7.rain && rain) SND7.rain = snd7Bed('bandpass', 2600, 0.5);
  if (SND7.rain) SND7.rain.g.gain.setTargetAtTime(rain ? (roof ? 0.11 : 0.025) : 0, actx.currentTime, 0.35);
  if (SND7.rain && rain && roof && Math.random() < dt * 9) burst(0.02, 3000 + Math.random() * 2500, 0.025, 'highpass', { bus: 'amb' });
  const room = S.roomTone && inM && (roof || under);
  if (!SND7.room && room) SND7.room = snd7Bed('lowpass', 140, 1.2);
  if (SND7.room) { SND7.room.fl.frequency.setTargetAtTime(under ? 70 : 150, actx.currentTime, 0.5); SND7.room.g.gain.setTargetAtTime(room ? (under ? 0.22 : 0.12) : 0, actx.currentTime, 0.6); }
  SND7.muf = Math.max(0, SND7.muf - dt * 0.6);
}

/* ---------- 77 teammate down + 78 spawns */
function snd7Lives() {
  if (!M || !M.entries || !M.def) return;
  for (const en of M.entries) { if (en.isPlayer) continue; const was = SND7.alive.get(en), now = en.alive !== false; SND7.alive.set(en, now);
    if (was === undefined || was === now) continue;
    const mate = (M.def.teams || M.squad > 1) && en.team === M.myTeam, e = enemies.find(q => q.entry === en), p = e && e.group.position;
    if (!now && mate) { try { tone(520, 0.35, 0.05, 'triangle', 260); tone(390, 0.5, 0.04, 'sine', 180, { delay: 0.12 }); } catch (er) {} }
    if (now && p && Math.hypot(p.x - P.x, p.z - P.z) < 30) { const o = at(p.x, p.z, 10); try { if (mate) { tone(1200, 0.06, 0.04, 'sine', 1600, o); tone(1600, 0.06, 0.03, 'sine', 2000, Object.assign({}, o, { delay: (o.delay || 0) + 0.07 })); } else { tone(110, 0.25, 0.09, 'sine', 70, o); burst(0.12, 300, 0.06, 'lowpass', o); } } catch (er) {} }
  }
}

/* ---------- 79 crowd on results */
function snd7Crowd(win) {
  if (!actx || !bus) return; const t = actx.currentTime;
  const s = actx.createBufferSource(); s.buffer = getNoise(); s.loop = true; const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = win ? 1400 : 600; f.Q.value = 0.6;
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(win ? 0.14 : 0.08, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + (win ? 3.2 : 2.2));
  if (!win) f.frequency.linearRampToValueAtTime(320, t + 2); s.connect(f); f.connect(g); g.connect(bus.sfx); s.start(t); s.stop(t + 3.4);
  if (win) for (let i = 0; i < 26; i++) burst(0.03, 2400 + Math.random() * 1600, 0.05, 'bandpass', { delay: 0.3 + Math.random() * 2.4, pan: rnd(-0.8, 0.8) });
  else for (let i = 0; i < 4; i++) tone(180 - i * 12 + Math.random() * 20, 1.2, 0.025, 'sawtooth', 120, { delay: 0.1 + i * 0.08 });
}
{ const _sr = showResults; showResults = function () {
  const r = _sr.apply(this, arguments);
  try { if (M && M.def && !G.bench && M.mode !== 'range') { let win = null; if (M.def.teams) win = M.result === 1 ? true : M.result === -1 ? false : null; else if (M.me) { const top = M.entries.slice().sort((a, b) => b.kills - a.kills)[0]; win = top === M.me; }
    if (win !== null) setTimeout(() => { try { snd7Crowd(win); } catch (e) {} }, 400); } } catch (e) {}
  return r; }; }

/* ---------- 80 radio widget */
function snd7Radio() {
  const show = (curScreen === 'menu' || curScreen === 'lobby') && G.state !== 'playing' && typeof RADIO !== 'undefined' && S.music > 0;
  let el = $('sndRadio'); if (!show) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'sndRadio'; el.innerHTML = '<button data-d="-1" title="Previous station">◀</button><div><small>STASH RADIO</small><b></b></div><button data-d="1" title="Next station">▶</button>'; document.body.appendChild(el);
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const i = RADIO.findIndex(r => r.id === (S.radio || 'fm')), n = RADIO[(i + (+b.dataset.d) + RADIO.length) % RADIO.length]; try { radioSet(n.id); } catch (er) { S.radio = n.id; saveSettings(); } try { prcUi('tab'); } catch (er) {} snd7Radio(); }; }
  const st = RADIO.find(r => r.id === (S.radio || 'fm')) || RADIO[0], b = el.querySelector('b'); if (b.textContent !== st.n) { b.textContent = st.n; el.title = st.d || ''; el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
  el.style.display = 'flex';
}
setInterval(() => { try { snd7Radio(); } catch (e) {} }, 500);

{ const _t = tick; tick = function (dt) { const r = _t.apply(this, arguments);
  try { snd7Duck(dt); } catch (e) {} try { snd7Beds(dt); } catch (e) {} try { if (G.state === 'playing' && M && M.def) snd7Lives(); } catch (e) {}
  return r; }; }
{ const _sm = startMatch; startMatch = function () { SND7.alive = new Map(); return _sm.apply(this, arguments); }; }
(() => { const s = document.createElement('style'); s.textContent = `
#sndRadio{position:fixed;left:18px;bottom:54px;z-index:65;display:none;align-items:center;gap:8px;background:rgba(6,10,7,.72);border:1px solid rgba(125,255,154,.3);border-left:3px solid #7dff9a;padding:6px 8px;font:600 11px var(--fb,sans-serif);color:#cfe}
#sndRadio button{background:transparent;border:1px solid rgba(125,255,154,.35);color:#7dff9a;width:26px;height:26px;cursor:pointer;font-size:11px;border-radius:3px}#sndRadio button:hover{background:rgba(125,255,154,.15)}
#sndRadio small{display:block;font-size:9px;letter-spacing:2px;color:#7a9}#sndRadio b{display:block;font:800 13px var(--fh,sans-serif);letter-spacing:1px;color:#fff;min-width:120px}
#sndRadio.flip b{animation:sndFl .35s}@keyframes sndFl{from{opacity:0;transform:translateY(6px)}}
`; document.head.appendChild(s); })();
window.SND7_GET = () => SND7;
