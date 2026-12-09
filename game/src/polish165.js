/* ================================================================== polish165: menus (1.2.162, items 12-16 of the owner's "20 more")
   12 LEVEL UP MOMENT: when a match levels you up, the results screen shows a big LEVEL UP card (old -> new level, DZ and the
      items it unlocked) after the XP count-up; click / any key / 4 s closes it. The XP rows slide in one by one.
   13 NEW DOTS: main-menu TV entries you have never opened and settings added in this patch carry a NEW dot until you open
      them (ashfall.seen.v1).
   14 LOBBY READY: every squad name tag gets a tick that pops in one after another with a soft click; someone joining the
      lobby plays a join chime.
   15 SETTINGS: the VIDEO tab shows ESTIMATED FPS for the current preset / resolution, from the frame rate measured in your
      own matches (P11.fps per preset); detail rows without a hint get a "?" with an explanation (tooltip).
   16 CONTROLLER RUMBLE on hits (light), kills (stronger) and explosions near you (by distance); setting RUMBLE ON HITS.
   window.P11_GET for tests. */
const P11 = { seen: {}, fps: {}, lvShown: 0, ready: new WeakMap(), names: new Set(), lobT: 0, fpsAcc: 0, fpsN: 0 };
try { P11.seen = JSON.parse(localStorage.getItem('ashfall.seen.v1') || '{}') || {}; } catch (e) {}
try { P11.fps = JSON.parse(localStorage.getItem('ashfall.fpsm.v1') || '{}') || {}; } catch (e) {}
function p11Save() { try { localStorage.setItem('ashfall.seen.v1', JSON.stringify(P11.seen)); localStorage.setItem('ashfall.fpsm.v1', JSON.stringify(P11.fps)); } catch (e) {} }
if (S.rumbleHits === undefined) S.rumbleHits = true;
try { DEFAULTS.rumbleHits = true; } catch (e) {}
try { const L = SCHEMA.CONTROLLER; const i = L.findIndex(it => it.k === 'padRumble'); L.splice(i >= 0 ? i + 1 : L.length, 0, { t: 'toggle', k: 'rumbleHits', name: 'RUMBLE ON HITS', hint: 'A light buzz when you hit someone, a stronger one on a kill, and explosions near you shake the controller' }); } catch (e) {}
const P11_NEWSET = ['stepMarks', 'rumbleHits', 'swapFeel'];

(() => { const s = document.createElement('style'); s.textContent = `
#p11Lv{position:fixed;inset:0;z-index:320;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(12,40,20,.92),rgba(0,0,0,.96));opacity:0;transition:opacity .3s;pointer-events:auto;cursor:pointer}
#p11Lv.on{opacity:1}
#p11Lv .cd{text-align:center;font-family:var(--fh);color:#eaffea;transform:scale(.6);transition:transform .45s cubic-bezier(.2,1.6,.4,1)}
#p11Lv.on .cd{transform:scale(1)}
#p11Lv .k{font-size:15px;letter-spacing:8px;color:#7dff9a}
#p11Lv .lv{display:flex;align-items:center;justify-content:center;gap:24px;margin:10px 0}
#p11Lv .lv span{font:700 54px/1 var(--fh);opacity:.45}
#p11Lv .lv b{font:700 130px/1 var(--fh);color:#fff;text-shadow:0 0 30px rgba(125,255,154,.9),0 0 80px rgba(125,255,154,.5)}
#p11Lv .lv i{font-style:normal;font-size:40px;color:#7dff9a}
#p11Lv .u{font-size:16px;letter-spacing:2px;max-width:640px;line-height:1.5}
#p11Lv .x{margin-top:16px;font-size:11px;letter-spacing:3px;opacity:.5}
#p11Lv::before{content:'';position:absolute;left:50%;top:50%;width:1100px;height:1100px;margin:-550px;background:repeating-conic-gradient(from 0deg,rgba(125,255,154,.08) 0 7deg,transparent 7deg 24deg);-webkit-mask:radial-gradient(circle,#000 10%,transparent 62%);mask:radial-gradient(circle,#000 10%,transparent 62%);animation:p11spin 18s linear infinite;pointer-events:none}
@keyframes p11spin{to{transform:rotate(360deg)}}
#resXP .pg-res-rows span{animation:p11row .4s both}
@keyframes p11row{from{opacity:0;transform:translateX(-12px)}}
.p11new{display:inline-block;width:9px;height:9px;border-radius:50%;background:#ff5a3a;box-shadow:0 0 8px #ff5a3a;margin-left:10px;vertical-align:middle}
#mdList button .p11new{width:12px;height:12px;margin-left:14px;vertical-align:.35em}
.setrow .nm .p11nt{display:inline-block;margin-left:8px;font-size:10px;letter-spacing:2px;background:#ff5a3a;color:#000;padding:1px 5px;border-radius:2px;vertical-align:middle}
.p11q{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;margin-left:8px;border-radius:50%;border:1px solid rgba(255,255,255,.4);font-size:11px;opacity:.7;cursor:help;vertical-align:middle}
#p11Fps{display:flex;gap:18px;align-items:center;padding:10px 14px;margin:0 0 10px;background:rgba(125,255,154,.07);border-left:3px solid #7dff9a;font-family:var(--fh);color:#dff5e4}
#p11Fps b{font:700 30px/1 var(--fh);color:#fff}
#p11Fps small{font-size:12px;letter-spacing:1px;opacity:.75;line-height:1.35}
#p11Fps .bar{flex:0 0 160px;height:8px;background:rgba(255,255,255,.1);position:relative}
#p11Fps .bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#ff5a4a,#ffd24a 40%,#7dff9a 75%)}
.lr-tag .p11rd{display:inline-block;margin-left:6px;color:#7dff9a;font-style:normal;font-size:18px;animation:p11pop .35s cubic-bezier(.2,1.8,.4,1) both}
@keyframes p11pop{from{transform:scale(0);opacity:0}}
`; document.head.appendChild(s); })();

/* ---------- 12 level up moment */
function p11LevelUp(g) {
  if (!g || !(g.to > g.from) || P11.lvShown === g.t) return; P11.lvShown = g.t;
  let el = document.getElementById('p11Lv'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'p11Lv';
  const items = (g.items || []).map(id => { try { return `<i style="font-style:normal;color:${RAR[COS[id].r].col}">${COS[id].name}</i>`; } catch (e) { return ''; } }).filter(Boolean);
  el.innerHTML = `<div class="cd"><div class="k">LEVEL UP</div><div class="lv"><span>${g.from}</span><i>▶</i><b>${g.to}</b></div><div class="u">${g.dz ? '+' + g.dz.toLocaleString() + ' DZ' : ''}${items.length ? ' · ' + items.join(' · ') + ' UNLOCKED' : ''}</div><div class="x">CLICK OR PRESS ANY KEY</div></div>`;
  document.body.appendChild(el);
  try { tone(523, 0.18, 0.12, 'triangle'); tone(659, 0.18, 0.12, 'triangle', undefined, { delay: 0.12 }); tone(784, 0.18, 0.12, 'triangle', undefined, { delay: 0.24 }); tone(1047, 0.5, 0.14, 'triangle', undefined, { delay: 0.36 }); } catch (e) {}
  requestAnimationFrame(() => el.classList.add('on'));
  const close = () => { removeEventListener('keydown', key, true); if (!el.parentNode) return; el.classList.remove('on'); setTimeout(() => el.remove(), 320); };
  const key = ev => { if (!el.isConnected) { removeEventListener('keydown', key, true); return; } ev.stopPropagation(); ev.preventDefault(); close(); };
  el.onclick = close; addEventListener('keydown', key, true); setTimeout(close, 4200);
  P11.lvEl = el;
}
const _p11Res = showResults;
showResults = function () {
  const r = _p11Res.apply(this, arguments);
  try { const g = PROG.lastGain; if (g && Date.now() - g.t < 8000 && g.to > g.from) { let n = 0; const w = () => { if (curScreen === 'results') setTimeout(() => { if (curScreen === 'results') p11LevelUp(g); }, 1700); else if (++n < 60 && G.state === 'over') setTimeout(w, 250); }; w(); } } catch (e) {}
  try { document.querySelectorAll('#resXP .pg-res-rows span').forEach((s, i) => { s.style.animationDelay = (0.15 + i * 0.12).toFixed(2) + 's'; }); } catch (e) {}
  return r;
};

/* ---------- 13 NEW dots */
const P11_TV = ['CAMPAIGN', 'ZOMBIES', 'LAST TOKE', 'HOTBOX HORDE'];
function p11TvDots() {
  for (const b of document.querySelectorAll('#mdList button')) {
    const lab = (b.textContent || '').trim(), want = MD.page === 0 && P11_TV.includes(lab) && !P11.seen['tv:' + lab];
    const has = b.querySelector('.p11new'); if (want && !has) b.insertAdjacentHTML('beforeend', '<i class="p11new"></i>'); else if (!want && has) has.remove();
  }
}
const _p11MdList = mdList;
mdList = function () { const r = _p11MdList.apply(this, arguments); try { p11TvDots(); } catch (e) {} return r; };
const _p11MdPick = mdPick;
mdPick = function (i) { try { const r = MD.rows && MD.rows[i]; if (r && r.lab && MD.page === 0) { P11.seen['tv:' + r.lab] = 1; p11Save(); } } catch (e) {} return _p11MdPick.apply(this, arguments); };

/* ---------- 15 settings: NEW tags, ? explanations, FPS estimate */
const P11_EXPL = {
  scale: 'Draws the 3D picture at this share of your screen size. Lower = much faster, softer picture',
  shadows: 'Sun shadows. The single most expensive effect on most maps',
  fxQ: 'Smoke, sparks and debris: how many particles each effect makes', grass: 'How much grass is drawn',
  ao: 'Ambient occlusion: soft dark corners where surfaces meet', shafts: 'Light shafts from the sun through gaps',
  ssr: 'Screen-space reflections on wet and shiny floors', hfog: 'Fog that lies low in valleys and rooms', dof: 'Blur in menus and photo mode',
  mblur: 'Motion blur when turning fast', lensFx: 'Lens dirt and glare when looking at bright lights', chroma: 'Colour fringes on edges (film look)',
  tone: 'Filmic: rich contrast. Neutral: flatter, closer to the textures', upscale: 'Draws at lower resolution and sharpens it back up: big speed gain',
  ssgi: 'Bounce light: sunlit surfaces light up what is near them', rtShadows: 'Ray-traced shadows past the shadow distance and sky shadowing',
  anis: 'Sharper floors at a slant. Cheap on most GPUs', bloom: 'Glow round bright lights', post: 'Colour grading, bloom and sharpening after the 3D picture',
  fov: 'How wide you see. Higher = more on screen, a little slower', dynLights: 'Real lights from neon signs and lamps'
};
const P11_COST = { low: 1, lowplus: 1.12, medium: 1.45, high: 2, ultra: 2.9, ultraplus: 4, custom: 2.2 };
function p11Cost() { const q = typeof qKey === 'function' ? qKey() : S.quality, sc = (S.scale || 100) / 100; return (P11_COST[q] || 2) * (0.35 + 0.65 * sc * sc); }
function p11Est() {
  let best = null; for (const k in P11.fps) { const f = P11.fps[k]; if (f && f.n > 20 && (!best || f.n > best.n)) best = f; }
  if (!best) return null;
  return { fps: Math.max(5, Math.round(best.fps * best.cost / p11Cost())), from: best };
}
function p11Settings() {
  const body = $('setBody'); if (!body) return;
  const list = SCHEMA[curTab] || []; let i = 0;
  for (const row of body.children) {
    if (row.classList.contains('sethead')) { while (list[i] && list[i].t !== 'head') i++; i++; continue; }
    if (!row.classList.contains('setrow')) continue;
    while (list[i] && list[i].t === 'head') i++;
    const it = list[i++]; if (!it) continue; const nm = row.querySelector('.nm'); if (!nm) continue;
    if (it.k && P11_NEWSET.includes(it.k) && !P11.seen['set:' + it.k] && !nm.querySelector('.p11nt')) nm.insertBefore(Object.assign(document.createElement('span'), { className: 'p11nt', textContent: 'NEW' }), nm.firstChild.nextSibling);
    if (it.k && !it.hint && P11_EXPL[it.k] && !nm.querySelector('.p11q')) { const q = document.createElement('span'); q.className = 'p11q'; q.textContent = '?'; q.dataset.tip = P11_EXPL[it.k]; q.title = P11_EXPL[it.k]; nm.insertBefore(q, nm.firstChild.nextSibling); }
  }
  let f = document.getElementById('p11Fps');
  if (curTab === 'VIDEO') {
    if (!f) { f = document.createElement('div'); f.id = 'p11Fps'; body.insertBefore(f, body.firstChild); }
    const e = p11Est(), hz = 60;
    f.innerHTML = e ? `<div><small>ESTIMATED FPS</small><br><b>~${e.fps}</b></div><div class="bar"><i style="width:${Math.min(100, e.fps / (hz * 2) * 100).toFixed(0)}%"></i></div><small>From ${Math.round(e.from.fps)} FPS measured in your matches on ${String(e.from.q || '').toUpperCase()}.<br>Changes here update the estimate.</small>`
      : `<div><small>ESTIMATED FPS</small><br><b>—</b></div><small>Play one match and this shows how fast these settings should run on your computer.</small>`;
  } else if (f) f.remove();
}
const _p11Render = renderSettings;
renderSettings = function () { const r = _p11Render.apply(this, arguments); try { p11Settings(); } catch (e) {} return r; };
const _p11Apply = applySetting;
applySetting = function (k) { const r = _p11Apply.apply(this, arguments); try { if (curScreen === 'settings' && curTab === 'VIDEO') { const f = document.getElementById('p11Fps'); if (f) { f.remove(); p11Settings(); } } } catch (e) {} return r; };
// leaving settings marks this patch's new settings as seen
const _p11Show = showScreen;
showScreen = function (n) {
  const was = curScreen; const r = _p11Show.apply(this, arguments);
  try { if (was === 'settings' && n !== 'settings') { let ch = false; for (const k of P11_NEWSET) if (!P11.seen['set:' + k]) { P11.seen['set:' + k] = 1; ch = true; } if (ch) p11Save(); } } catch (e) {}
  return r;
};
// measure frame rate in matches (real time), per preset
function p11FpsTick() {
  const now = performance.now(), dt = (now - (P11.lastNow || now)) / 1000; P11.lastNow = now;
  if (!(G.state === 'playing' && inMatch() && !(G.holdT > 0)) || dt <= 0 || dt > 0.5 || document.hidden) return;
  P11.fpsAcc += dt; P11.fpsN++;
  if (P11.fpsAcc >= 5) {
    const q = typeof qKey === 'function' ? qKey() : S.quality, f = P11.fpsN / P11.fpsAcc, o = P11.fps[q] || { fps: f, n: 0, cost: p11Cost(), q };
    o.fps = o.n ? o.fps * 0.8 + f * 0.2 : f; o.n += P11.fpsN; o.cost = p11Cost(); o.q = q; P11.fps[q] = o; P11.fpsAcc = 0; P11.fpsN = 0; p11Save();
  }
}

/* ---------- 14 lobby ready ticks + join chime */
function p11LobbyTick() {
  if (curScreen !== 'lobby') { P11.lobT = 0; P11.names.clear(); return; }
  if (!P11.lobT) P11.lobT = performance.now();
  const age = performance.now() - P11.lobT;
  document.querySelectorAll('.lr-tag').forEach((d, i) => {
    if (d.style.display === 'none') return;
    const b = d.querySelector('b'); if (!b) return; const nm = b.textContent;
    if (!P11.names.has(nm)) { P11.names.add(nm); if (age > 1500) try { tone(784, 0.12, 0.09, 'triangle'); tone(1175, 0.2, 0.08, 'triangle', undefined, { delay: 0.1 }); } catch (e) {} }
    let t = P11.ready.get(d); if (!t || t.nm !== nm) { t = { nm, at: performance.now() + 350 + i * 420 }; P11.ready.set(d, t); }
    if (performance.now() >= t.at && !b.querySelector('.p11rd')) { b.insertAdjacentHTML('beforeend', '<i class="p11rd">✔</i>'); try { tone(1400 + i * 120, 0.04, 0.05, 'square'); } catch (e) {} }
  });
}

/* ---------- 16 rumble on hits, kills, explosions */
const _p11Mark = fbMarker;
fbMarker = function (hit, kill, head) { try { if (S.rumbleHits !== false) { if (kill) rumble(0.45, 0.6, 140); else if (hit) rumble(0.08, head ? 0.35 : 0.22, 45); } } catch (e) {} return _p11Mark.apply(this, arguments); };
const _p11Boom = explode;
explode = function (p) {
  try { if (S.rumbleHits !== false && p && G.state === 'playing') { const d = Math.hypot(p.x - P.x, p.z - P.z), k = 1 - d / 28; if (k > 0) rumble(0.85 * k, 0.6 * k, 160 + 200 * k); } } catch (e) {}
  return _p11Boom.apply(this, arguments);
};

setInterval(() => { try { p11LobbyTick(); } catch (e) {} }, 200);
const _p11Tick = tick;
tick = function (dt) { const r = _p11Tick.apply(this, arguments); try { p11FpsTick(); } catch (e) {} return r; };
window.P11_GET = () => P11;
