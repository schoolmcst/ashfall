/* ================================================================== pro163b: MATCH PRESENTATION (1.2.163, items 9-13)
   9  HUD FADE (setting S.hudFade, on): after 4 s with nothing happening (full health, no shots, no reload, no damage, no
      score change) the health / ammo / minimap / equipment dim to 45%; anything happening brings them straight back.
   10 MODE INTRO CARD: when the loading hold ends, a 2.8 s card under the score strip: mode name, the goal in one line
      (first sentence of MODES[k].desc), the rules line (modeRules) and the mode's accent colour. Not in zombies, LAST TOKE,
      HORDE, campaign or the range (they have their own intros).
   11 KILL MEDALS: a popScore wrapper turns the tags (DOUBLE KILL .. RAMPAGE, HEADSHOT, LONGSHOT, EXPLOSIVE, BARREL) into
      medal chips with icons that slide in beside the crosshair, one short sting each.
   12 ROUND CARDS (S&D and every mode that uses its rounds): startRound / sndRespawnMe wrappers show ROUND n with both
      teams' round wins in team colours, ATTACK / DEFEND, SIDES SWITCHED and MATCH POINT tags.
   13 END-OF-MATCH CAMERA: a showResults wrapper (outermost) holds the results for 2.8 s while the camera sweeps slowly over
      the map with VICTORY / DEFEAT / DRAW in the winner's colour and letterbox bars; any key skips. Offline only and not
      when the play of the game runs; window.PRO_OFF (run.js / mp_lib) turns it off for tests.
   window.PRB_GET for tests. */
const PRB = { calm: false, last: 0, sig: '', intro: false, medals: 0, rounds: 0, end: null, ends: 0 };
if (S.hudFade === undefined) S.hudFade = true;
try { DEFAULTS.hudFade = true; } catch (e) {}
try { const L = SCHEMA.GAMEPLAY; const i = L.findIndex(it => it.k === 'swapFeel'); L.splice(i >= 0 ? i + 1 : L.length, 0, { t: 'toggle', k: 'hudFade', name: 'HUD FADE', hint: 'Health, ammo and the minimap dim when nothing is happening and come back the moment anything does' }); } catch (e) {}

/* ---------- 9 HUD fade */
function prbHudTick() {
  const on = S.hudFade !== false && G.state === 'playing' && inMatch() && !(G.holdT > 0);
  if (!on) { if (PRB.calm) { document.body.classList.remove('prCalm'); PRB.calm = false; } PRB.last = G.time; return; }
  const w = WEAPONS[G.cur] || {};
  const sig = [G.health | 0, w.ammo, G.reloading ? 1 : 0, G.cur, G.grenades, M.teamScore ? M.teamScore.join() : '', G.kills, G.scoped ? 1 : 0, mouseDown ? 1 : 0].join('|');
  if (sig !== PRB.sig || G.health < 100 || mouseDown) { PRB.sig = sig; PRB.last = G.time; }
  const calm = G.time - PRB.last > 4;
  if (calm !== PRB.calm) { document.body.classList.toggle('prCalm', calm); PRB.calm = calm; }
}

/* ---------- 10 mode intro card */
const PRB_COL = { tdm: '#5aaeff', ffa: '#ffb84a', gun: '#ff7a3a', hp: '#ffd24a', ctf: '#6aff9a', snd: '#ff5a4a', kc: '#c78aff', dom: '#4ad8ff', ph: '#9dff5a' };
function prbIntro() {
  if (PRB.intro || !inMatch() || !M.def || M.br || M.hh || M.mode === 'zomb' || M.mode === 'camp' || M.mode === 'range' || M.mode === 'surv') return;
  PRB.intro = true;
  const k = M.mode, d = M.def, col = PRB_COL[d.base || k] || PRB_COL[k] || 'var(--accent)';
  const goal = String(d.desc || '').split(/(?<=\.)\s/)[0];
  let rules = ''; try { rules = modeRules(k, M.cfg); } catch (e) {}
  let el = $('prIntro'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'prIntro'; el.style.setProperty('--mc', col);
  el.innerHTML = `<div class="k">${M.online ? 'ONLINE · ' : ''}${(curMap && MAPS[curMap] && MAPS[curMap].name) || ''}</div><b>${d.name}</b><div class="g">${goal}</div>${rules ? `<div class="r">${rules}</div>` : ''}<i class="bar"></i>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => el.classList.remove('on'), 2800); setTimeout(() => el.remove(), 3300);
}

/* ---------- 11 kill medals */
const PRB_MED = { 'DOUBLE KILL': ['boom', '#7dff9a'], 'TRIPLE KILL': ['boom', '#7dff9a'], 'MULTI KILL': ['boom', '#ffd24a'], 'RAMPAGE': ['flame', '#ff7a3a'], HEADSHOT: ['head', '#ffb84a'], LONGSHOT: ['target', '#4ad8ff'], EXPLOSIVE: ['frag', '#ff7a3a'], BARREL: ['flame', '#ff5a3a'] };
function prbMedals(sub) {
  if (!sub || G.bench) return;
  const tags = String(sub).split(' · ').filter(t => PRB_MED[t]); if (!tags.length) return;
  let box = $('prMed'); if (!box) { box = document.createElement('div'); box.id = 'prMed'; ($('hud') || document.body).appendChild(box); }
  tags.forEach((t, i) => {
    const [ic, col] = PRB_MED[t], m = document.createElement('div'); m.className = 'm'; m.style.setProperty('--mc', col); m.style.animationDelay = (i * 0.09) + 's';
    m.innerHTML = `<span class="i">${priIcon(ic, 18)}</span><b>${t}</b>`; box.prepend(m); PRB.medals++;
    setTimeout(() => m.remove(), 2400);
    try { const f = t.includes('KILL') || t === 'RAMPAGE' ? 880 + 110 * i : t === 'HEADSHOT' ? 1320 : 990; tone(f, 0.06, 0.05, 'triangle', undefined, { delay: 0.05 + i * 0.09 }); tone(f * 1.5, 0.1, 0.04, 'sine', undefined, { delay: 0.1 + i * 0.09 }); } catch (e) {}
  });
  while (box.children.length > 4) box.lastChild.remove();
}
const _prbPop = popScore;
popScore = function (text, cls, sub) { const r = _prbPop.apply(this, arguments); try { prbMedals(sub); } catch (e) {} return r; };

/* ---------- 12 round cards */
function prbRound() {
  const sn = M.snd; if (!sn || !sn.round) return;
  const me = M.myTeam, w = sn.wins || M.teamScore || [0, 0], lim = Math.ceil(M.cfg.score || 4), att = sn.att === me;
  const tags = [];
  if (sn.round === lim && sn.round > 1) tags.push('SIDES SWITCHED');
  if ((w[me] === lim - 1 || w[1 - me] === lim - 1) && lim > 1) tags.push('MATCH POINT');
  let el = $('prRound'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'prRound';
  el.innerHTML = `<div class="t" style="--c:${TEAM_COL[0]}"><small>${TEAM_NAME[0]} · YOU</small><b>${w[me] | 0}</b></div><div class="mid"><small>${tags.join(' · ') || 'FIRST TO ' + lim}</small><b>ROUND ${sn.round}</b><span class="${att ? 'at' : 'df'}">${att ? 'ATTACK' : 'DEFEND'}</span></div><div class="t" style="--c:${TEAM_COL[1]}"><small>${TEAM_NAME[1]}</small><b>${w[1 - me] | 0}</b></div>`;
  ($('hud') || document.body).appendChild(el); PRB.rounds++;
  requestAnimationFrame(() => el.classList.add('on'));
  try { tone(330, 0.25, 0.08, 'triangle'); tone(495, 0.35, 0.08, 'triangle', undefined, { delay: 0.16 }); } catch (e) {}
  setTimeout(() => el.classList.remove('on'), 3200); setTimeout(() => el.remove(), 3700);
}
const _prbRound = startRound;
startRound = function () { const r = _prbRound.apply(this, arguments); try { if (!M.online) prbRound(); } catch (e) {} return r; };
const _prbRoundMe = sndRespawnMe;
sndRespawnMe = function () { const r = _prbRoundMe.apply(this, arguments); try { prbRound(); } catch (e) {} return r; };

/* ---------- 13 end-of-match camera */
const PRB_END = 2.8;
function prbEndOk() { return !window.PRO_OFF && inMatch() && !M.online && M.def && !M.br && !M.hh && M.mode !== 'zomb' && M.mode !== 'camp' && M.mode !== 'range' && G.state === 'over'; }
const _prbRes = showResults;
showResults = function (winner, won) {
  const r = _prbRes.apply(this, arguments);
  try {
    if (prbEndOk() && curScreen === 'results') {
      showScreen(null);
      const col = won > 0 ? '#7dff9a' : won < 0 ? '#ff5a4a' : '#e8e6d8', title = won > 0 ? 'VICTORY' : won < 0 ? 'DEFEAT' : 'DRAW';
      let cx = 0, cz = 0; try { const sp = LAYOUT.spawns || []; if (sp.length) { for (const s of sp) { cx += s.x; cz += s.z; } cx /= sp.length; cz /= sp.length; } } catch (e) {}
      const R = Math.min(42, Math.max(18, (typeof ARENA === 'number' ? ARENA : 40) * 0.6)), a0 = Math.atan2(P.x - cx, P.z - cz);
      PRB.end = { t: 0, t0: performance.now(), cx, cz, R, a0, col }; PRB.ends++;
      let el = $('prEnd'); if (el) el.remove();
      el = document.createElement('div'); el.id = 'prEnd'; el.style.setProperty('--ec', col);
      el.innerHTML = `<i class="lb t"></i><i class="lb b"></i><div class="w"></div><div class="tx"><small>${M.def.name}${M.def.teams ? ' · ' + M.teamScore[M.myTeam] + ' – ' + M.teamScore[1 - M.myTeam] : ''}</small><b>${title}</b></div>`;
      document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
      try { prcSting(won > 0 ? 'win' : won < 0 ? 'lose' : 'draw'); } catch (e) {}
    }
  } catch (e) {}
  return r;
};
function prbEndDone() {
  if (!PRB.end) return; PRB.end = null;
  const el = $('prEnd'); if (el) { el.classList.remove('on'); el.classList.add('out'); setTimeout(() => el.remove(), 400); }
  removeEventListener('keydown', prbEndKey, true);
  if (G.state === 'over' && inMatch()) showScreen('results');
}
function prbEndKey(ev) { if (PRB.end && PRB.end.t > 0.3) { ev.stopPropagation(); ev.preventDefault(); prbEndDone(); } }
addEventListener('keydown', prbEndKey, true);
addEventListener('pointerdown', () => { if (PRB.end && PRB.end.t > 0.3) prbEndDone(); }, true);
function prbEndTick(dt) {
  const e = PRB.end; if (!e) return;
  if (G.state !== 'over') { PRB.end = null; const el = $('prEnd'); if (el) el.remove(); return; }
  e.t = (performance.now() - e.t0) / 1000;   // real time: the clip lasts the same on a slow machine
  const k = Math.min(1, e.t / PRB_END), s = k * k * (3 - 2 * k), a = e.a0 + 0.55 * s, rr = e.R * (1.05 - 0.15 * s), h = 15 - 5 * s;
  camera.position.set(e.cx + Math.sin(a) * rr, h, e.cz + Math.cos(a) * rr);
  camera.lookAt(e.cx, 1.5, e.cz);
  if (camera.fov !== baseFov) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
  if (e.t >= PRB_END) prbEndDone();
}

/* ---------- ticks */
let _prbWasHold = true;
const _prbStart = startMatch;
startMatch = function () { PRB.intro = false; _prbWasHold = true; PRB.end = null; const r = _prbStart.apply(this, arguments); return r; };
const _prbTick = tick;
tick = function (dt) {
  const r = _prbTick.apply(this, arguments);
  try { prbHudTick(); } catch (e) {}
  try { const hold = G.holdT > 0 || document.body.classList.contains('flyOn') || G.state !== 'playing'; if (_prbWasHold && !hold && inMatch()) prbIntro(); _prbWasHold = hold; } catch (e) {}
  try { prbEndTick(dt); } catch (e) {}
  return r;
};

(() => { const s = document.createElement('style'); s.textContent = `
body.prCalm #tacHp,body.prCalm #tacAmmo,body.prCalm #radar,body.prCalm #health,body.prCalm #ammo,body.prCalm #stkHud,body.prCalm #fuHud{opacity:.45;transition:opacity 1.2s}
#tacHp,#tacAmmo,#radar,#stkHud,#fuHud{transition:opacity .15s}
#prIntro{position:fixed;left:50%;top:29vh;transform:translate(-50%,-10px);z-index:9;pointer-events:none;opacity:0;transition:opacity .35s,transform .45s cubic-bezier(.2,.8,.2,1);text-align:center;min-width:380px;max-width:640px;padding:14px 30px 16px;background:linear-gradient(180deg,rgba(6,8,10,.86),rgba(6,8,10,.6));border-top:3px solid var(--mc);font-family:var(--fh);color:#eef3ee;overflow:hidden}
#prIntro.on{opacity:1;transform:translate(-50%,0)}
#prIntro .k{font-size:11px;letter-spacing:.42em;color:var(--mc);min-height:12px}
#prIntro b{display:block;font-size:34px;letter-spacing:.2em;margin:4px 0 6px}
#prIntro .g{font:14px/1.35 var(--fb);color:rgba(238,243,238,.85)}
#prIntro .r{margin-top:6px;font-size:11px;letter-spacing:.3em;color:rgba(238,243,238,.6)}
#prIntro .bar{position:absolute;left:0;bottom:0;height:2px;background:var(--mc);width:100%;transform-origin:left;animation:prBar 2.8s linear forwards}
@keyframes prBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
#prMed{position:absolute;left:calc(50% + 70px);top:calc(50% - 30px);display:flex;flex-direction:column;gap:4px;pointer-events:none;z-index:6}
#prMed .m{display:flex;align-items:center;gap:7px;padding:3px 12px 3px 4px;background:linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,0));border-left:2px solid var(--mc);animation:prMed 2.4s ease-out both;font-family:var(--fh)}
#prMed .m .i{display:grid;place-items:center;width:26px;height:26px;color:var(--mc);background:rgba(255,255,255,.06);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
#prMed .m b{font-size:13px;letter-spacing:.22em;color:#fff;text-shadow:0 0 6px #000}
@keyframes prMed{0%{opacity:0;transform:translateX(-18px) scale(1.25)}10%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateX(10px)}}
#prRound{position:absolute;left:50%;top:24vh;transform:translate(-50%,0) scale(.96);display:flex;align-items:stretch;gap:0;opacity:0;transition:opacity .3s,transform .4s cubic-bezier(.2,.8,.2,1);z-index:9;pointer-events:none;font-family:var(--fh)}
#prRound.on{opacity:1;transform:translate(-50%,0) scale(1)}
#prRound .t{width:110px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,var(--c),rgba(0,0,0,.4));color:#fff;padding:10px 0}
#prRound .t small{font-size:10px;letter-spacing:.3em;opacity:.85}#prRound .t b{font-size:46px;line-height:1}
#prRound .mid{min-width:260px;padding:12px 26px;background:rgba(6,8,10,.86);text-align:center;color:#eef3ee}
#prRound .mid small{display:block;font-size:11px;letter-spacing:.38em;color:#ffd24a;min-height:12px}
#prRound .mid b{display:block;font-size:40px;letter-spacing:.18em;margin:2px 0}
#prRound .mid span{font-size:14px;letter-spacing:.4em}#prRound .mid .at{color:#ff8a6a}#prRound .mid .df{color:#7ab8ff}
#prEnd{position:fixed;inset:0;z-index:240;pointer-events:none;opacity:0;transition:opacity .4s}
#prEnd.on{opacity:1}#prEnd.out{opacity:0}
#prEnd .lb{position:absolute;z-index:1;left:0;right:0;height:11vh;background:#000;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
#prEnd .lb.t{top:0;transform:translateY(-100%)}#prEnd .lb.b{bottom:0;transform:translateY(100%)}
#prEnd.on .lb{transform:none}
#prEnd .w{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,transparent 40%,rgba(0,0,0,.55)),linear-gradient(0deg,color-mix(in srgb,var(--ec) 22%,transparent),transparent 45%)}
#prEnd .tx{position:absolute;left:0;right:0;bottom:15vh;text-align:center;font-family:var(--fh);color:#fff}
#prEnd .tx small{display:block;font-size:13px;letter-spacing:.45em;opacity:.8;margin-bottom:6px}
#prEnd .tx b{font-size:clamp(54px,8vw,110px);letter-spacing:.24em;color:var(--ec);text-shadow:0 0 30px color-mix(in srgb,var(--ec) 60%,transparent);animation:prEndT .9s .15s cubic-bezier(.2,.8,.2,1) both}
@keyframes prEndT{from{opacity:0;letter-spacing:.6em;filter:blur(6px)}to{opacity:1;letter-spacing:.24em;filter:none}}
`; document.head.appendChild(s); })();
window.PRB_GET = () => PRB;
