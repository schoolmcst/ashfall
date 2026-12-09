/* ================================================================== 1.2.171 PROGRESS & COSMETICS (items 61-70 of the 100)
   61 LOCKER SPIN: the locker gun already turns with a drag (attach.js pvInspectWire); kept as it is.
   62 NEXT UNLOCK: the results PROGRESS tab shows the three things you are closest to (level, battle pass tier, trophies).
   63 DAILY STREAK: play on following days for DZ on day 3 (250), 5 (500) and 7 (1,000), then it starts again (PROG.login).
   64 CHARM PHYSICS: charms on your gun swing harder when you sprint, jump and land (charmTick wrapper).
   65 TITLES: any trophy you have can be your title on the player card (PROG.ttl; pick it on the back of the card).
   66 KILL COUNTER: a small kill number on the side of the gun, switched on per gun in the locker (PROG.kcg).
   67 DUPLICATE REFUND: DZ coins fly into the wallet when a duplicate pays you back.
   68 PASS SCRUB BAR: drag along the whole battle pass track (#bpScrub).
   69 PRESTIGE CINEMATIC: rings, light and the new emblem when you prestige (#prsCin).
   70 FAVOURITE CAMOS: press F on a camo in the locker to star it (5 max); RANDOM FAVOURITE CAMO puts one on every match. */
const PG7 = { lastDz: -1, coinT: 0, kcK: {}, gnd: true, vy: 0 };
if (S.favRand === undefined) S.favRand = false;
try { SCHEMA.GAMEPLAY.push({ k: 'favRand', t: 'toggle', name: 'RANDOM FAVOURITE CAMO', hint: 'Each match puts one of your starred camos (press F on a camo in the locker) on your guns' }); } catch (e) {}

/* ---------- 62 next unlock */
function pg7Next() {
  const out = [];
  try { const l = lvlOf(PROG.xp); if (l < MAXLVL) { const a = XP_AT[l], b = XP_AT[l + 1]; out.push({ n: `LEVEL ${l + 1}`, d: `${(b - PROG.xp).toLocaleString()} XP to go`, f: clamp((PROG.xp - a) / Math.max(1, b - a), 0, 1) }); } } catch (e) {}
  try { const p = bpProgress(); if (p.t < PASS.tiers) out.push({ n: `PASS TIER ${p.t + 1}`, d: `${(p.need - p.into).toLocaleString()} XP to go`, f: clamp(p.into / Math.max(1, p.need), 0, 1) }); } catch (e) {}
  try { const c = achCnt(), A = PROG.ach, tro = [];
    for (const a of ACH) { if (A[a.id] || a.secret || !a.v) continue; const v = c[a.k] | 0; if (v <= 0) continue; tro.push({ n: a.n, d: `${a.d || ''} · ${v.toLocaleString()} / ${a.v.toLocaleString()}`, f: clamp(v / a.v, 0, 0.999) }); }
    tro.sort((x, y) => y.f - x.f); out.push(...tro.slice(0, 2)); } catch (e) {}
  return out.sort((x, y) => y.f - x.f).slice(0, 3);
}
function pg7NextHtml() {
  const L = pg7Next(); if (!L.length) return '';
  return `<div class="pg7-h">CLOSEST UNLOCKS</div>` + L.map(u => `<div class="pg7-u"><div><b>${u.n}</b><small>${u.d}</small></div><i><u style="width:${(u.f * 100).toFixed(1)}%"></u></i><span>${Math.floor(u.f * 100)}%</span></div>`).join('');
}
{ const _sr = showResults; showResults = function () {
  const r = _sr.apply(this, arguments);
  try { const side = document.querySelector('#results .res-side'); if (side) { let el = $('pg7Next'); if (!el) { el = document.createElement('div'); el.id = 'pg7Next'; side.appendChild(el); } el.innerHTML = pg7NextHtml(); } } catch (e) {}
  return r; }; }

/* ---------- 63 daily login streak */
const PG7_DAYKEY = d => d.toISOString().slice(0, 10);
function pg7Login(now) {
  now = now || new Date(); const today = PG7_DAYKEY(now), y = PG7_DAYKEY(new Date(now.getTime() - 864e5)), L = PROG.login || { d: '', n: 0 };
  if (L.d === today) return null;
  L.n = L.d === y ? L.n + 1 : 1; L.d = today; PROG.login = L;
  const day = ((L.n - 1) % 7) + 1, pay = { 3: 250, 5: 500, 7: 1000 }[day] || 0; if (pay) PROG.dz = (PROG.dz | 0) + pay;
  saveProg(); return { n: L.n, day, pay };
}
function pg7LoginCard(r) {
  if (!r) return; const el = document.createElement('div'); el.id = 'pg7Day';
  const pips = [1, 2, 3, 4, 5, 6, 7].map(d => `<i class="${d < r.day ? 'got' : d === r.day ? 'now' : ''}${[3, 5, 7].includes(d) ? ' pay' : ''}">${d}<small>${{ 3: '250', 5: '500', 7: '1K' }[d] || ''}</small></i>`).join('');
  el.innerHTML = `<b>DAILY STREAK · DAY ${r.n}</b><div class="pg7-pips">${pips}</div><span>${r.pay ? `+${r.pay.toLocaleString()} DZ` : r.day < 3 ? `come back tomorrow · DZ on day 3` : r.day < 5 ? 'DZ again on day 5' : 'the big one on day 7'}</span>`;
  document.body.appendChild(el); try { prcUi(r.pay ? 'buy' : 'select'); } catch (e) {}
  setTimeout(() => el.classList.add('out'), 6500); setTimeout(() => el.remove(), 7200); el.onclick = () => el.remove();
}
setTimeout(() => { try { if (window.PG7_NOLOGIN) return; pg7LoginCard(pg7Login()); } catch (e) {} }, 5200);

/* ---------- 64 charm physics */
{ const _ct = charmTick; charmTick = function (dt) {
  try { if (typeof P !== 'undefined' && CHM_LIVE.length && G.state === 'playing') {
    const sp = Math.hypot(P.vx, P.vz), up = !P.onGround && PG7.gnd && P.vy > 2, land = P.onGround && !PG7.gnd && PG7.vy < -3;
    const gun = typeof gunObjs !== 'undefined' && gunObjs[G.cur];
    for (const p of CHM_LIVE) { if (p.parent !== gun) continue; const s = p.userData.sw;
      if (up) s.vz -= 3.5; if (land) s.vz += Math.min(7, -PG7.vy * 0.6);
      if (sp > 6.2 && P.onGround) { s.vx += Math.sin(NOW * 13) * dt * 22; s.vz += Math.cos(NOW * 26) * dt * 10; } }
    PG7.gnd = P.onGround; PG7.vy = P.vy; } } catch (e) {}
  return _ct.apply(this, arguments); }; }

/* ---------- 65 trophy titles */
{ const _t = prcTitle; prcTitle = function () { try { if (PROG.ttl && PROG.ach && PROG.ach[PROG.ttl]) { const a = ACH.find(q => q.id === PROG.ttl); if (a) return a.n; } } catch (e) {} return _t.apply(this, arguments); }; }
{ const _mf = mnuFlip; mnuFlip = function (c) {
  const r = _mf.apply(this, arguments);
  try { const b = document.querySelector('#mnuCard .mnu-b'); if (b && !b.querySelector('.pg7-tt')) { const got = ACH.filter(a => PROG.ach && PROG.ach[a.id]);
    const d = document.createElement('label'); d.className = 'pg7-tt'; d.innerHTML = `<span>TITLE</span><select><option value="">YOUR LEVEL TITLE</option>${got.map(a => `<option value="${a.id}"${PROG.ttl === a.id ? ' selected' : ''}>${a.n}</option>`).join('')}</select>`;
    d.onclick = e => e.stopPropagation(); const s = d.querySelector('select'); s.onchange = () => { PROG.ttl = s.value; saveProg(); try { prcUi('select'); } catch (e) {} for (const el of document.querySelectorAll('.pg-card')) try { el.outerHTML = progCardHtml(); } catch (e) {} }; b.appendChild(d); } } catch (e) {}
  return r; }; }

/* ---------- 66 kill counter on the gun */
function pg7KcTex(n) { const c = document.createElement('canvas'); c.width = 128; c.height = 48; const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,14,10,.85)'; g.fillRect(0, 0, 128, 48); g.strokeStyle = '#7dff9a'; g.lineWidth = 3; g.strokeRect(2, 2, 124, 44);
  g.fillStyle = '#7dff9a'; g.font = 'bold 30px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.min(99999, n)).padStart(5, '0'), 64, 26);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
function pg7KcTick() {
  const w = WEAPONS && WEAPONS[G.cur], g = typeof gunObjs !== 'undefined' && gunObjs[G.cur]; if (!w || !w.def || !g) return;
  const id = w.def.id, on = !!(PROG.kcg && PROG.kcg[id]); let pl = g.userData.pg7kc;
  if (!on) { if (pl) pl.visible = false; return; }
  const k = grindStat(id).k | 0;
  if (!pl) { g.updateMatrixWorld(true); const box = new THREE.Box3(), inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), tmp = new THREE.Box3();
    g.traverse(o => { if (!o.isMesh || !o.visible || o === pl) return; for (let p = o; p && p !== g; p = p.parent) if (/^hand/.test(p.name)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tmp.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); box.union(tmp); });
    if (box.isEmpty()) return; const sz = box.getSize(new THREE.Vector3());
    pl = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.0225), new THREE.MeshBasicMaterial({ map: pg7KcTex(k), transparent: true, toneMapped: false }));
    pl.position.set(box.min.x - 0.002, box.min.y + sz.y * 0.66, box.min.z + sz.z * 0.7); pl.rotation.y = -Math.PI / 2; pl.renderOrder = 2; g.add(pl); g.userData.pg7kc = pl; pl.userData.k = k; }
  pl.visible = true; if (pl.userData.k !== k) { pl.userData.k = k; pl.material.map.dispose(); pl.material.map = pg7KcTex(k); pl.material.needsUpdate = true; }
}
{ const _rl = renderLocker; renderLocker = function () {
  const r = _rl.apply(this, arguments);
  try { const L = document.querySelector('#locker .lk-left'); if (L && LK.gun && !L.querySelector('.pg7-kcb')) { const on = !!(PROG.kcg && PROG.kcg[LK.gun]);
    const b = document.createElement('button'); b.className = 'btn pg7-kcb' + (on ? ' on' : ''); b.textContent = `KILL COUNTER: ${on ? 'ON' : 'OFF'} · ${(grindStat(LK.gun).k | 0).toLocaleString()} KILLS`;
    b.onclick = () => { PROG.kcg = PROG.kcg || {}; if (PROG.kcg[LK.gun]) delete PROG.kcg[LK.gun]; else PROG.kcg[LK.gun] = 1; saveProg(); try { prcUi('select'); } catch (e) {} renderLocker(); }; L.appendChild(b); }
    pg7Stars(); } catch (e) {}
  return r; }; }

/* ---------- 67 coins into the wallet */
function pg7Coins(n) {
  const w = document.querySelector('#rewards .sh-wal') || document.querySelector('.sh-wal'); if (!w || !w.offsetParent) return;
  const q = w.getBoundingClientRect(), tx = q.left + 20, ty = q.top + q.height / 2, cnt = Math.min(14, 4 + Math.round(Math.log10(Math.max(10, n)) * 2));
  for (let i = 0; i < cnt; i++) { const c = document.createElement('i'); c.className = 'pg7-coin'; c.textContent = 'DZ';
    const sx = innerWidth / 2 + rnd(-90, 90), sy = innerHeight / 2 + rnd(-50, 50); c.style.left = sx + 'px'; c.style.top = sy + 'px'; document.body.appendChild(c);
    setTimeout(() => { c.style.transform = `translate(${tx - sx}px,${ty - sy}px) scale(.6)`; c.style.opacity = '0.2'; }, 30 + i * 55);
    setTimeout(() => { c.remove(); try { tone(1800 + i * 60, 0.05, 0.03, 'triangle'); } catch (e) {} }, 700 + i * 55); }
  const t = document.createElement('div'); t.className = 'pg7-plus'; t.textContent = `+${n.toLocaleString()} DZ`; t.style.left = (tx - 10) + 'px'; t.style.top = (q.bottom + 4) + 'px'; document.body.appendChild(t); setTimeout(() => t.remove(), 1700);
  w.classList.remove('pg7-pulse'); void w.offsetWidth; w.classList.add('pg7-pulse');
}
setInterval(() => { try { const dz = PROG.dz | 0; if (PG7.lastDz < 0) { PG7.lastDz = dz; return; } const d = dz - PG7.lastDz; PG7.lastDz = dz;
  if (d <= 0 || d > 20000 || dz === 999999999) return; const ov = ['bkOv', 'pkOv', 'boxOv'].some(id => { const e = $(id); return e && e.offsetParent; }); if (curScreen === 'rewards' && ov) pg7Coins(d); } catch (e) {} }, 250);

/* ---------- 68 battle pass scrub bar */
{ const _rb = renderBattlePass; renderBattlePass = function () {
  const r = _rb.apply(this, arguments);
  try { const pg = $('bpPages'); if (pg && !$('bpScrub')) { const d = document.createElement('div'); d.id = 'bpScrub'; d.innerHTML = `<input type="range" min="1" max="${PASS.tiers}" step="1"><b></b>`; pg.parentNode.insertBefore(d, pg.nextSibling);
      const inp = d.querySelector('input'); inp.oninput = () => { const t = +inp.value; d.querySelector('b').textContent = 'TIER ' + t; const pgN = Math.floor((t - 1) / 10); if (pgN !== BPV.page || !BPV.sel || BPV.sel.t !== t) { BPV.page = pgN; BPV.sel = { t, prem: false }; renderBattlePass(); try { tone(1400 + (t % 10) * 40, 0.02, 0.025, 'sine'); } catch (e) {} } }; }
    const s = $('bpScrub'); if (s) { const inp = s.querySelector('input'), t = BPV.sel ? BPV.sel.t : BPV.page * 10 + 1; if (document.activeElement !== inp) inp.value = t; s.querySelector('b').textContent = 'TIER ' + inp.value;
      const p = bpProgress(); inp.style.background = `linear-gradient(90deg,#7dff9a ${(p.t / PASS.tiers * 100).toFixed(1)}%,rgba(255,255,255,.12) 0)`; } } catch (e) {}
  return r; }; }

/* ---------- 69 prestige cinematic */
{ const _pg = presGo; presGo = function () {
  const was = PROG.pres | 0, r = _pg.apply(this, arguments);
  try { if ((PROG.pres | 0) > was) pg7PresCin(PROG.pres | 0); } catch (e) {}
  return r; }; }
function pg7PresCin(n) {
  const el = document.createElement('div'); el.id = 'prsCin'; let nm = ''; try { nm = PRES_NAMES[n - 1] || ''; } catch (e) {}
  el.innerHTML = `<div class="r r1"></div><div class="r r2"></div><div class="r r3"></div><div class="ray"></div><div class="em"><svg viewBox="0 0 100 100"><polygon points="50,4 92,27 92,73 50,96 8,73 8,27" fill="none" stroke="#7dff9a" stroke-width="4"/><polygon points="50,18 79,34 79,66 50,82 21,66 21,34" fill="rgba(125,255,154,.18)" stroke="#e8fff0" stroke-width="2"/><text x="50" y="60" text-anchor="middle" font-size="30" font-weight="900" fill="#fff" font-family="sans-serif">${n}</text></svg></div><div class="t"><small>PRESTIGE</small><b>${n}</b><span>${nm}</span></div>`;
  document.body.appendChild(el);
  try { tone(55, 3, 0.16, 'sawtooth', 110); tone(220, 0.6, 0.08, 'triangle', 440, { delay: 0.9 }); tone(660, 1.6, 0.07, 'sine', 990, { delay: 1.3 }); burst(1.8, 900, 0.08, 'lowpass', { delay: 1.2 }); } catch (e) {}
  const done = () => { el.classList.add('out'); setTimeout(() => el.remove(), 600); }; el.onclick = done; setTimeout(done, 4600);
}

/* ---------- 70 favourite camos */
const pg7Favs = () => (PROG.favC = Array.isArray(PROG.favC) ? PROG.favC : []);
function pg7Stars() { const F = pg7Favs(); for (const t of document.querySelectorAll('#lkGrid [data-lk]')) { const on = F.includes(t.dataset.lk); let s = t.querySelector('.pg7-star'); if (on && !s) { s = document.createElement('i'); s.className = 'pg7-star'; s.textContent = '★'; t.appendChild(s); } else if (!on && s) s.remove(); } }
addEventListener('keydown', e => { if (e.code !== 'KeyF' || curScreen !== 'locker' || e.repeat) return; const t = document.querySelector('#lkGrid [data-lk]:hover'); if (!t) return; const id = t.dataset.lk, c = COS[id]; if (!c || c.kind !== 'camo') return;
  const F = pg7Favs(), i = F.indexOf(id); if (i >= 0) F.splice(i, 1); else { if (F.length >= 5) { try { toast2('5 FAVOURITES MAX · UNSTAR ONE FIRST'); prcUi('err'); } catch (er) {} return; } F.push(id); }
  saveProg(); pg7Stars(); try { prcUi('select'); toast2(i >= 0 ? `${c.name} UNSTARRED` : `${c.name} STARRED · ${F.length} / 5`); } catch (er) {} });
setInterval(() => { try { if (curScreen === 'locker') pg7Stars(); } catch (e) {} }, 700);
function pg7FavPick() {
  if (!S.favRand) return null; const F = pg7Favs().filter(id => COS[id] && PROG.owned[id] && !camoPerGun(COS[id])); if (!F.length) return null;
  const id = F[(Math.random() * F.length) | 0]; PROG.equip.all = id; saveProg(); return id;
}
{ const _sm = startMatch; startMatch = function () { try { pg7FavPick(); } catch (e) {} return _sm.apply(this, arguments); }; }
{ const _t = tick; tick = function (dt) { const r = _t.apply(this, arguments); try { if (G.state === 'playing' && !G.noRender) pg7KcTick(); } catch (e) {} return r; }; }

(() => { const s = document.createElement('style'); s.textContent = `
#pg7Next{border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.28);padding:12px 14px;border-left:3px solid #7dff9a}
#results .panel.res.es .res-body:not([data-es="prog"]) #pg7Next{display:none}
.pg7-h{font:700 11px var(--fb,sans-serif);letter-spacing:2px;color:#9ab;margin-bottom:6px}
.pg7-u{display:grid;grid-template-columns:minmax(0,1fr) 180px 44px;gap:10px;align-items:center;padding:5px 0}.pg7-u b{display:block;font:800 14px var(--fh,sans-serif);color:#fff}.pg7-u small{font:500 11px var(--fb);color:#9ab}
.pg7-u i{display:block;height:6px;background:rgba(255,255,255,.1)}.pg7-u u{display:block;height:100%;background:linear-gradient(90deg,#3fae5a,#7dff9a)}.pg7-u span{font:800 13px var(--fh);color:#7dff9a;text-align:right}
#pg7Day{position:fixed;right:22px;bottom:90px;z-index:420;background:linear-gradient(160deg,#0f1c13,#070b08);border:1px solid rgba(125,255,154,.4);border-left:4px solid #7dff9a;padding:12px 16px;font:600 12px var(--fb,sans-serif);color:#cfe;box-shadow:0 10px 30px rgba(0,0,0,.6);animation:pg7In .45s cubic-bezier(.3,1.4,.5,1);cursor:pointer;transition:opacity .6s,transform .6s}
#pg7Day.out{opacity:0;transform:translateX(30px)}#pg7Day b{display:block;font:800 14px var(--fh);letter-spacing:2px;color:#7dff9a;margin-bottom:8px}
@keyframes pg7In{from{opacity:0;transform:translateY(20px)}}
.pg7-pips{display:flex;gap:5px;margin-bottom:8px}.pg7-pips i{width:30px;height:38px;display:flex;flex-direction:column;align-items:center;justify-content:center;font:800 13px var(--fh);font-style:normal;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#789}
.pg7-pips i small{font-size:8px;color:#ffd25a}.pg7-pips i.got{background:rgba(125,255,154,.18);color:#7dff9a;border-color:rgba(125,255,154,.4)}.pg7-pips i.now{background:#7dff9a;color:#041;border-color:#fff;box-shadow:0 0 12px #7dff9a}.pg7-pips i.now small{color:#041}
.pg7-tt{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font:600 11px var(--fb);color:#9ab;letter-spacing:1px}.pg7-tt select{background:#0b130d;color:#fff;border:1px solid rgba(125,255,154,.4);font:700 11px var(--fb);padding:3px}
.pg7-kcb{margin-top:8px;width:100%}.pg7-kcb.on{border-color:#7dff9a!important;color:#7dff9a}
.pg7-coin{position:fixed;z-index:500;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#bfffcf,#3fae5a 60%,#1d5a2c);color:#062;font:900 8px/22px sans-serif;text-align:center;font-style:normal;box-shadow:0 0 10px rgba(125,255,154,.7);transition:transform .65s cubic-bezier(.5,-0.3,.6,1),opacity .65s;pointer-events:none}
.pg7-plus{position:fixed;z-index:500;font:800 14px var(--fh,sans-serif);color:#7dff9a;text-shadow:0 1px 3px #000;pointer-events:none;animation:pg7Up 1.6s ease-out forwards}@keyframes pg7Up{to{transform:translateY(-26px);opacity:0}}
.sh-wal.pg7-pulse{animation:pg7Pulse .5s 2}@keyframes pg7Pulse{50%{transform:scale(1.12);filter:drop-shadow(0 0 8px #7dff9a)}}
#bpScrub{display:flex;align-items:center;gap:12px;margin:8px auto 0;max-width:900px}#bpScrub input{flex:1;-webkit-appearance:none;appearance:none;height:6px;border-radius:3px;outline:none}
#bpScrub input::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:22px;background:#fff;border:2px solid #7dff9a;border-radius:3px;cursor:grab}#bpScrub b{font:800 13px var(--fh,sans-serif);color:#fff;min-width:70px}
#prsCin{position:fixed;inset:0;z-index:600;background:radial-gradient(circle,rgba(20,60,30,.85),rgba(0,0,0,.96) 70%);display:flex;align-items:center;justify-content:center;flex-direction:column;animation:pg7Fade .5s;transition:opacity .6s;cursor:pointer}
#prsCin.out{opacity:0}@keyframes pg7Fade{from{opacity:0}}
#prsCin .r{position:absolute;left:50%;top:44%;border:2px solid rgba(125,255,154,.6);border-radius:50%;transform:translate(-50%,-50%) scale(.2);opacity:0;animation:pg7Ring 2.6s cubic-bezier(.2,.8,.3,1) forwards}
#prsCin .r1{width:300px;height:300px;animation-delay:.9s}#prsCin .r2{width:460px;height:460px;animation-delay:1.1s;border-style:dashed}#prsCin .r3{width:640px;height:640px;animation-delay:1.3s;border-width:1px}
@keyframes pg7Ring{20%{opacity:1}100%{opacity:.25;transform:translate(-50%,-50%) scale(1) rotate(60deg)}}
#prsCin .ray{position:absolute;left:50%;top:44%;width:1400px;height:1400px;transform:translate(-50%,-50%);background:repeating-conic-gradient(rgba(125,255,154,.07) 0 6deg,transparent 6deg 18deg);animation:pg7Spin 12s linear infinite;opacity:0;animation:pg7Spin 12s linear infinite,pg7Fade 1s 1s reverse forwards}
@keyframes pg7Spin{to{transform:translate(-50%,-50%) rotate(360deg)}}
#prsCin .em{width:190px;height:190px;transform:scale(0);animation:pg7Em .9s .8s cubic-bezier(.3,1.6,.5,1) forwards;filter:drop-shadow(0 0 30px #7dff9a);margin-top:-40px}
@keyframes pg7Em{to{transform:scale(1)}}
#prsCin .t{text-align:center;margin-top:20px;opacity:0;animation:pg7Fade .6s 1.6s reverse forwards;animation:pg7T .6s 1.6s forwards}@keyframes pg7T{to{opacity:1}}
#prsCin .t small{display:block;font:700 14px var(--fb,sans-serif);letter-spacing:8px;color:#7dff9a}#prsCin .t b{display:block;font:900 64px var(--fh,sans-serif);color:#fff;line-height:1}#prsCin .t span{font:600 15px var(--fb);letter-spacing:3px;color:#cfe}
.pg7-star{position:absolute;right:4px;top:2px;color:#ffd25a;font-style:normal;font-size:15px;text-shadow:0 0 6px #000;pointer-events:none}#lkGrid [data-lk]{position:relative}
`; document.head.appendChild(s); })();
window.PG7_GET = () => PG7;
