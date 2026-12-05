/* ================================================================== GUNS PLUS 3 (1.2.157)
   1. GUN PRESTIGE: a gun at GUN LEVEL 20 can PRESTIGE (LEVEL TRACK drawer) back to level 1 for a star on its weapon-select
      card (up to GP3_MAX). PROG.gpres[gun] = {n, b}: b = the gun's kills when it last prestiged, so gsKills (the level) counts
      from there; the camo grind still reads the real kills. Parts stay unlocked after the first prestige. Prestige 1-5 give a
      LEAF COUNTER charm (gp_ch_1..5: a fan leaf with a little screen that shows the kills of the gun it hangs on).
   2. BUILD LIKES: a LIKE button on each FROM YOUR FRIENDS build (PROG.blk 'code|gun'); my friend card carries bk = the likes I
      gave, friends' cards are read in a socPeek wrapper (GP3.lk[gun] = friends who like my build). The gunsmith shows the
      likes on the level box and the most liked gun gets a MOST LIKED tag on its weapon-select card.
   3. RANGE DRILLS (GUN DRILLS in the range pause menu, next to the AIM TRAINER): HEADSHOTS (5 head hits on a dummy 40 m
      out), STRAFE (12 hits on a strafing dummy), RELOAD RACE (3 reloads). Best times per gun in PROG.rch[gun][drill].
   4. PART COMPARE: in the gunsmith hold C (pad LT) over a part: a TTK chart WITHOUT / WITH that part and the hits it takes
      at 10 / 25 / 50 m.
   ================================================================== */
const GP3 = { lk: {}, lkBy: {}, kcTex: null, kcN: -1, cmp: false, dr: null };
const GP3_MAX = 10, GP3_CH = [[1, 'GREEN', 0x3aa84a, 0x9aff7a], [2, 'TEAL', 0x2aa8a0, 0x8af0e8], [3, 'PURPLE', 0x7a4ac8, 0xd0a8ff], [4, 'RED', 0xc83a3a, 0xff9a8a], [5, 'FROST', 0xd8e8f0, 0xffffff]];
for (const [n, nm, c0, c1] of GP3_CH) { const it = { id: 'gp_ch_' + n, name: `LEAF COUNTER ${['I', 'II', 'III', 'IV', 'V'][n - 1]}`, kind: 'charm', r: n >= 4 ? 3 : 2, gp: n, g: { t: 'kc', c: [c0, 0x1a2a14, c1], spin: 0 } }; COSM.push(it); COS[it.id] = it; }
const _gp3How = howToGet;
howToGet = function (c) { return c && c.gp ? `PRESTIGE ANY GUN ${c.gp} TIME${c.gp > 1 ? 'S' : ''} (GUN LEVEL 20, LEVEL TRACK)` : _gp3How.apply(this, arguments); };
const gp3Raw = gun => { try { return (PROG.grind && PROG.grind[gun] && PROG.grind[gun].k) || 0; } catch (e) { return 0; } };
const gp3P = gun => (PROG.gpres && PROG.gpres[gun]) || { n: 0, b: 0 };
const gp3Pres = gun => gp3P(gun).n | 0;
const _gp3Kills = gsKills;
gsKills = function (gun) { const k = _gp3Kills.apply(this, arguments); return Math.max(0, k - (gp3P(gun).b | 0)); };
const _gp3Lock = gsLocked;
gsLocked = function (def, a) { if (def && gp3Pres(def.id) > 0) return false; return _gp3Lock.apply(this, arguments); };
function gp3Prestige(gun) {
  if (!ARM[gun] || gsLevel(gun) < GS_MAXLV || gp3Pres(gun) >= GP3_MAX) return false;
  PROG.gpres = PROG.gpres || {}; const n = gp3Pres(gun) + 1; PROG.gpres[gun] = { n, b: gp3Raw(gun) };
  let ch = null; for (const [m] of GP3_CH) if (n >= m && !PROG.owned['gp_ch_' + m]) { PROG.owned['gp_ch_' + m] = Date.now(); ch = COS['gp_ch_' + m]; }
  saveProg();
  try { showBanner(`${ARM[gun].name} · PRESTIGE ${n}`, ch ? `UNLOCKED ${ch.name}` : 'BACK TO GUN LEVEL 1 · PARTS STAY UNLOCKED'); sfx.streak(); } catch (e) {}
  return { n, ch };
}
const gp3Stars = n => n > 0 ? `<em class="gp3-st" title="PRESTIGE ${n}">${n > 5 ? '★' + n : '★'.repeat(n)}</em>` : '';
/* ---------- the leaf counter charm: a fan leaf with a screen; one shared canvas shows the kills of the gun it hangs on */
function gp3KcTex() {
  if (GP3.kcTex) return GP3.kcTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; GP3.kcCv = c;
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return GP3.kcTex = t;
}
function gp3KcDraw(n) {
  if (n === GP3.kcN) return; GP3.kcN = n; gp3KcTex(); const x = GP3.kcCv.getContext('2d');
  x.fillStyle = '#071207'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#7dff6a'; x.font = 'bold 22px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(Math.min(99999, n | 0)).padStart(4, '0'), 32, 17); x.fillStyle = 'rgba(125,255,106,.12)'; for (let y = 0; y < 32; y += 3) x.fillRect(0, y, 64, 1);
  GP3.kcTex.needsUpdate = true;
}
const _gp3Charm = charmBuild;
charmBuild = function (id) {
  const c = COS[id]; if (!c || !c.g || c.g.t !== 'kc') return _gp3Charm.apply(this, arguments);
  const piv = _gp3Charm.call(this, 'gl_ch_15'), body = piv.userData.body;   // ring + chain + a leaf body we recolour
  const [c0, c1, c2] = c.g.c;
  body.traverse(o => { if (o.isMesh) o.material = chmMat(c0, { emissive: c2, emissiveIntensity: 0.6 }); });
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.009, 0.003), chmMat(c1, { roughness: 0.4 })); scr.position.set(0, -0.013, 0.002); body.add(scr);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.015, 0.0075), new THREE.MeshBasicMaterial({ map: gp3KcTex(), toneMapped: false })); face.position.set(0, -0.013, 0.0037); body.add(face);
  const back = face.clone(); back.rotation.y = Math.PI; back.position.z = 0.0003; body.add(back);
  for (const o of [scr, face, back]) { o.userData.att = true; o.renderOrder = 2; }
  gp3KcDraw(GP3.kcN < 0 ? 0 : GP3.kcN); return piv;
};
function gp3KcTick() {
  if (!GP3.kcTex) return;
  let gun = null; try { gun = curScreen === 'loadout' && L3.mode ? l3Def().id : (WEAPONS[G.cur] && WEAPONS[G.cur].def.id); } catch (e) {}
  gp3KcDraw(gun ? gp3Raw(gun) : 0);
}
/* ---------- the level track: prestige row; the level box: stars + likes; weapon select cards: stars + MOST LIKED */
const _gp3Track = gs2TrackHtml;
gs2TrackHtml = function (d) {
  const h = _gp3Track.apply(this, arguments), n = gp3Pres(d.id), L = gsLevel(d.id);
  const can = L >= GS_MAXLV && n < GP3_MAX, next = GP3_CH.find(x => x[0] === n + 1);
  const row = `<div class="gp3-pr${can ? ' can' : ''}"><div><b>PRESTIGE ${n} / ${GP3_MAX}</b> ${gp3Stars(n)}<small>${n >= GP3_MAX ? 'TOP PRESTIGE' : can ? 'BACK TO GUN LEVEL 1 FOR A STAR · PARTS STAY UNLOCKED' : 'REACH GUN LEVEL 20 TO PRESTIGE'}${next ? ` · NEXT: ${COS['gp_ch_' + next[0]].name} CHARM` : ''}</small></div>` +
    `<button class="l3-btn" data-l3="gp3:pres"${can ? '' : ' disabled'}>PRESTIGE</button></div>`;
  return h.replace('<div class="l3-items gs2-track">', row + '<div class="l3-items gs2-track">');
};
const gp3Best = () => { let b = null, bn = 0; for (const g in GP3.lk) if (GP3.lk[g] > bn) { bn = GP3.lk[g]; b = g; } return b; };
const _gp3Render = l3Render;
l3Render = function () {
  const r = _gp3Render.apply(this, arguments);
  try {
    const best = gp3Best();
    for (const b of document.querySelectorAll('#l3 .l3-card[data-l3h]')) { const g = b.dataset.l3h; if (b.querySelector('.gp3-st,.gp3-ml')) continue;
      b.insertAdjacentHTML('beforeend', gp3Stars(gp3Pres(g)) + (g === best ? `<em class="gp3-ml">👍 MOST LIKED</em>` : '')); }
    const lv = document.querySelector('#l3 .gs-lv'); if (lv && !lv.querySelector('.gp3-x')) { const d = l3Def(), n = gp3Pres(d.id), lk = GP3.lk[d.id] | 0;
      lv.querySelector('b').insertAdjacentHTML('afterend', `<span class="gp3-x">${gp3Stars(n)}${lk ? `<i class="gp3-lk">👍 ${lk}</i>` : ''}</span>`); }
  } catch (e) {}
  return r;
};
/* ---------- build likes */
const gp3LkKey = (code, gun) => code + '|' + gun;
const _gp3BH = gsBuildsHtml;
gsBuildsHtml = function (d) {
  let i = 0; const fr = gs2FriendBuilds(d), mine = GP3.lk[d.id] | 0;
  let h = _gp3BH.apply(this, arguments).replace(/data-l3="gs2:fr:(\d+)">LOAD<\/button>/g, (m, k) => { const b = fr[+k], on = b && PROG.blk && PROG.blk[gp3LkKey(b.c, d.id)];
    return `${m}<button class="l3-btn gp3-like${on ? ' on' : ''}" data-l3="gp3:like:${k}">${on ? '👍 LIKED' : '👍 LIKE'}</button>`; });
  if (mine) h = h.replace('<div class="gs2-fh">YOUR BUILDS</div>', `<div class="gs2-fh">YOUR BUILDS <span class="gp3-lk">👍 ${mine} FRIEND${mine > 1 ? 'S' : ''} LIKE YOUR ${l3Esc(d.name)} BUILD${gp3Best() === d.id ? ' · YOUR MOST LIKED' : ''}</span></div>`);
  return h;
};
// friend builds need the friend's code for likes
const _gp3FB = gs2FriendBuilds;
gs2FriendBuilds = function (d) {
  const out = []; try { for (const f of (typeof FRIENDS !== 'undefined' ? FRIENDS : [])) for (const b of (Array.isArray(f.bd) ? f.bd : [])) if (Array.isArray(b) && b[0] === d.id && b[1] && typeof b[1] === 'object') out.push({ n: f.n || 'FRIEND', c: f.c, a: b[1] }); } catch (e) {}
  return out.slice(0, 6);
};
const _gp3Card = socMyCard;
socMyCard = function () { const c = _gp3Card.apply(this, arguments); try { c.bk = Object.keys(PROG.blk || {}).slice(-24).map(k => k.split('|')); } catch (e) {} return c; };
function gp3ReadLikes(fcode, cd) {   // a friend's card: which of my builds they like
  if (!cd || !fcode) return; const mine = typeof MYCODE !== 'undefined' ? MYCODE : '';
  for (const g in GP3.lkBy) GP3.lkBy[g].delete(fcode);
  for (const x of (Array.isArray(cd.bk) ? cd.bk.slice(0, 24) : [])) if (Array.isArray(x) && String(x[0]) === mine && ARM[x[1]]) (GP3.lkBy[x[1]] || (GP3.lkBy[x[1]] = new Set())).add(fcode);
  GP3.lk = {}; for (const g in GP3.lkBy) if (GP3.lkBy[g].size) GP3.lk[g] = GP3.lkBy[g].size;
  PROG.blkIn = GP3.lk;
}
try { if (PROG.blkIn && typeof PROG.blkIn === 'object') for (const g in PROG.blkIn) if (ARM[g]) GP3.lk[g] = PROG.blkIn[g] | 0; } catch (e) {}
const _gp3Peek = socPeek;
socPeek = async function (code) { const r = await _gp3Peek.apply(this, arguments); try { if (r && r.card && r.card.card) gp3ReadLikes(cleanFcode(code), r.card.card); } catch (e) {} return r; };
const _gp3Act = l3Act;
l3Act = function (a) {
  const p = String(a).split(':'); if (p[0] !== 'gp3') return _gp3Act.apply(this, arguments);
  const d = l3Def();
  if (p[1] === 'pres') { if (gp3Prestige(d.id)) { L3.drawer = 'track'; l3Render(); } return; }
  if (p[1] === 'like') { const b = gs2FriendBuilds(d)[+p[2]]; if (!b || !b.c) return; PROG.blk = PROG.blk || {}; const k = gp3LkKey(b.c, d.id);
    if (PROG.blk[k]) delete PROG.blk[k]; else PROG.blk[k] = 1; saveProg(); sfx.ui(); l3Drawer(); try { toast2(PROG.blk[k] ? `YOU LIKED ${b.n}'S BUILD` : 'LIKE REMOVED'); } catch (e) {} }
};
/* ---------- part compare: hold C (pad LT) in the gunsmith over a part */
function gp3Cmp() {
  let el = $('gp3Cmp'); const want = GP3.cmp && curScreen === 'loadout' && L3.mode === 'gs' && L3.drawer && L3.hov && ATT_BY_ID[L3.hov];
  if (!want) { if (el) el.style.display = 'none'; GP3.cmpK = ''; return; }
  const d = l3Def(), a = ATT_BY_ID[L3.hov], on = equipped(d, a.slot), stock = stockFor(d, a.slot), key = d.id + a.id + on.id;
  if (!el) { el = document.createElement('div'); el.id = 'gp3Cmp'; ($('l3') || document.body).appendChild(el); }
  el.style.display = ''; if (GP3.cmpK === key) return; GP3.cmpK = key;
  if (a === stock && on === stock) { el.innerHTML = `<div class="gs2-th">${l3Esc(a.name)}<span>THE FACTORY PART · HOVER ANOTHER PART TO COMPARE</span></div>`; return; }
  const sWith = computeStats(d, a), sWo = computeStats(d, a === on ? stock : on);
  const A = gs2Ttk(d, sWo), B = gs2Ttk(d, sWith); if (!A || !B) { el.innerHTML = `<div class="gs2-th">${l3Esc(a.name)}<span>NO TTK FOR THIS GUN</span></div>`; return; }
  const at = (L, m) => (L[Math.min(L.length - 1, m)] || L[L.length - 1]);
  const rows = [10, 25, 50].map(m => { const x = at(A, m), y = at(B, m), dt = Math.round(y[1] - x[1]);
    return `<div><b>${m} M</b><span>${x[2]} → ${y[2]} HITS</span><span class="${dt < 0 ? 'up' : dt > 0 ? 'dn' : ''}">${dt > 0 ? '+' : ''}${dt} MS</span></div>`; }).join('');
  el.innerHTML = gs2Chart(d, sWo, d, sWith).replace(/WITH THE PART/, 'WITH ' + l3Esc(a.name)).replace(`<span class="a">${l3Esc(d.name)}</span>`, `<span class="a">WITHOUT ${a === on ? l3Esc(a.name) : 'IT'}</span>`) + `<div class="gp3-rows">${rows}</div>`;
}
addEventListener('keydown', e => { if (e.code === 'KeyC' && curScreen === 'loadout' && L3.mode === 'gs' && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) { GP3.cmp = true; gp3Cmp(); } }, true);
addEventListener('keyup', e => { if (e.code === 'KeyC') { GP3.cmp = false; gp3Cmp(); } }, true);
/* ---------- range drills */
const GP3_DR = { heads: { n: 'HEADSHOTS', d: '5 head hits on the dummy 40 m out', s: '5 heads · 40 m', need: 5 }, strafe: { n: 'STRAFE', d: '12 hits on the strafing dummy', s: '12 hits', need: 12 }, reload: { n: 'RELOAD RACE', d: '3 full reloads', s: '3 reloads', need: 3 } };
function gp3DrillStart(k) {
  if (!M || M.mode !== 'range' || !GP3_DR[k]) return false; gp3DrillStop(true); try { aimStop(true); } catch (e) {}
  const w = WEAPONS[G.cur], gun = w && w.def ? w.def.id : null; if (!gun) return false;
  const D = GP3.dr = { k, gun, t: 0, n: 0, rl: !!G.reloading, e: null };
  if (k !== 'reload') {
    const dist = k === 'heads' ? 40 : 16; let c = null;
    for (const da of [0, 0.1, -0.1, 0.2, -0.2, 0.35, -0.35]) { const a = P.yaw + da, q = openNear(P.x - Math.sin(a) * dist, P.z - Math.cos(a) * dist); if (!c) c = q; let ok = false; try { ok = gridClear(P.x, P.z, q.x, q.z, (P.y || 0) + 1.5, (P.y || 0) + 1.5); } catch (e) {} if (ok) { c = q; break; } }
    const s = { x: c.x, z: c.z, y: groundAt(c.x, c.z, (P.y || 0) + 1.5), strafe: false, t: 0 }; const e = rangeDummy(s);
    if (s.label) { scene.remove(s.label); scene.remove(s.ring); }
    e.hp = e.maxHp = 1e6; e.gp3 = 1; D.e = e; D.s = s; D.base = { x: s.x, z: s.z }; D.yaw = P.yaw;
    for (const x of RG.dummies) if (x !== e) x.group.visible = false;
  }
  try { showBanner(GP3_DR[k].n, GP3_DR[k].d + ' · the clock starts now'); sfx.ui(); } catch (e) {}
  gp3DrillHud(); return true;
}
function gp3DrillStop(quiet) {
  const D = GP3.dr; GP3.dr = null; const h = $('gp3Dr'); if (h) h.remove();
  if (D && D.e) { const i = enemies.indexOf(D.e); if (i >= 0) enemies.splice(i, 1); scene.remove(D.e.group); const j = RG.dummies.indexOf(D.e); if (j >= 0) RG.dummies.splice(j, 1); }
  for (const x of RG.dummies) x.group.visible = true;
  if (!D || quiet) return null;
  PROG.rch = PROG.rch || {}; const g = PROG.rch[D.gun] || (PROG.rch[D.gun] = {}), old = g[D.k], best = !old || D.t < old; if (best) { g[D.k] = Math.round(D.t * 100) / 100; saveProg(); }
  try { showBanner(`${GP3_DR[D.k].n} · ${D.t.toFixed(2)} S`, best ? `NEW BEST WITH THE ${ARM[D.gun].name}` : `best: ${old.toFixed(2)} s`); sfx.streak(); } catch (e) {}
  return { k: D.k, t: D.t, best };
}
function gp3DrillTick(dt) {
  const D = GP3.dr; if (!D) return; if (!M || M.mode !== 'range' || !RG.on) { gp3DrillStop(true); return; }
  if (G.state !== 'playing') { const h = $('gp3Dr'); if (h) h.style.display = 'none'; return; }
  D.t += dt;
  if (D.k === 'reload') { if (D.rl && !G.reloading) { D.n++; try { sfx.pickup(); } catch (e) {} } D.rl = !!G.reloading; }
  if (D.e) { D.e.hp = D.e.maxHp; if (D.k === 'strafe') { const o = Math.sin(D.t * 1.6) * 3.2, rx = Math.cos(D.yaw), rz = -Math.sin(D.yaw); D.e.group.position.x = D.base.x + rx * o; D.e.group.position.z = D.base.z + rz * o; animEnemy(D.e, dt, 2.6); } else animEnemy(D.e, dt, 0); }
  if (D.n >= GP3_DR[D.k].need) return gp3DrillStop();
  if (D.t > 120) return gp3DrillStop(true);
  gp3DrillHud();
}
function gp3DrillHud() {
  const D = GP3.dr; if (!D) return; let h = $('gp3Dr'); if (!h) { h = document.createElement('div'); h.id = 'gp3Dr'; document.body.appendChild(h); }
  const best = ((PROG.rch || {})[D.gun] || {})[D.k];
  h.style.display = ''; h.innerHTML = `<b>${GP3_DR[D.k].n}</b><span>${D.n} / ${GP3_DR[D.k].need} · ${D.t.toFixed(1)} s</span><small>${best ? 'BEST ' + best.toFixed(2) + ' S' : 'NO BEST YET'} · ${ARM[D.gun].name}</small>`;
}
const _gp3Dmg = damageEnemy;
damageEnemy = function (e, dmg, head) {
  const D = GP3.dr;
  if (D && e && e === D.e) { if (D.k === 'strafe' || (D.k === 'heads' && head)) { D.n++; try { sfx.hit(!!head); } catch (er) {} } e.hitAt = NOW; e.hp = e.maxHp; return; }
  return _gp3Dmg.apply(this, arguments);
};
const _gp3Pz = aimPauseButtons;
aimPauseButtons = function () {
  const r = _gp3Pz.apply(this, arguments);
  try { const box = $('aimPz'); if (box && !box.querySelector('[data-gp3]')) { const w = WEAPONS[G.cur], gun = w && w.def ? w.def.id : null, b = ((PROG.rch || {})[gun]) || {};
    box.classList.add('gp3'); box.insertAdjacentHTML('beforeend', `<div class="aim-pz-h">GUN DRILLS · ${w ? w.def.name : ''}</div>` + Object.entries(GP3_DR).map(([k, d]) => `<button class="btn" data-gp3="${k}">${d.n}<small> · ${b[k] ? 'best ' + b[k].toFixed(2) + ' s' : d.s}</small></button>`).join(''));
    for (const x of box.querySelectorAll('[data-gp3]')) x.onclick = () => { try { resumeGame(); } catch (e) {} gp3DrillStart(x.dataset.gp3); }; } } catch (e) {}
  return r;
};
const _gp3RT = rangeTick;
rangeTick = function (dt) { const r = _gp3RT.apply(this, arguments); try { gp3DrillTick(dt); } catch (e) { reportError(e); } return r; };
const _gp3Clear = clearMatch;
clearMatch = function () { try { gp3DrillStop(true); } catch (e) {} return _gp3Clear.apply(this, arguments); };
(function gp3Loop() { try { gp3KcTick(); const pad = navigator.getGamepads && [...navigator.getGamepads()].find(g => g && g.connected);
  if (pad && curScreen === 'loadout' && L3.mode === 'gs') { const lt = pad.buttons[6] && pad.buttons[6].value > 0.5; if (lt !== GP3.padLt) { GP3.padLt = lt; GP3.cmp = lt; } }
  if (GP3.cmp) gp3Cmp(); } catch (e) {} requestAnimationFrame(gp3Loop); })();
(() => {
  const st = document.createElement('style');
  st.textContent = `.gp3-st{position:absolute;right:26px;top:5px;font-style:normal;font-size:10px;color:#ffd86a;letter-spacing:1px;text-shadow:0 1px 2px #000}
#l3 .gs-lv .gp3-x .gp3-st{position:static;margin-left:8px}.gp3-lk{font-style:normal;color:#9ef07a;margin-left:8px;font-size:10px;letter-spacing:.08em}
.gp3-ml{position:absolute;left:6px;bottom:4px;font-style:normal;font-size:8.5px;letter-spacing:.12em;color:#9ef07a;background:rgba(0,0,0,.55);padding:1px 4px}
#l3 .gp3-pr{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;margin-bottom:8px;border:1px solid rgba(255,216,106,.25);background:rgba(60,48,10,.25)}
#l3 .gp3-pr.can{border-color:#ffd86a;background:linear-gradient(90deg,rgba(120,90,20,.45),rgba(30,24,8,.4))}#l3 .gp3-pr b{font-size:12px;letter-spacing:.12em;color:#ffe8a8}#l3 .gp3-pr small{display:block;font-size:9px;letter-spacing:.1em;opacity:.7;margin-top:2px}
#l3 .gp3-pr .gp3-st{position:static}#l3 .gp3-like.on{background:#3a7a2a;border-color:#9ef07a}
#gp3Cmp{position:absolute;left:24px;bottom:90px;width:340px;background:rgba(8,12,9,.94);border:1px solid rgba(160,230,140,.35);padding:8px 10px;z-index:9;pointer-events:none}
#gp3Cmp .gs2-th{font-size:10px;letter-spacing:.14em;color:#d8f5c8;display:flex;justify-content:space-between}#gp3Cmp .gs2-th span{opacity:.65;font-size:9px}
#gp3Cmp svg{width:100%;height:auto;display:block;background:rgba(0,0,0,.28)}#gp3Cmp text{font-size:7px;fill:rgba(255,255,255,.5)}#gp3Cmp .g{stroke:rgba(255,255,255,.08)}#gp3Cmp path{fill:none;stroke-width:2}#gp3Cmp path.a{stroke:#9ef07a}#gp3Cmp path.b{stroke:#ffb84a;stroke-dasharray:4 3}
#gp3Cmp .gs2-lg{display:flex;gap:10px;font-size:9px;letter-spacing:.1em;opacity:.85;margin-top:2px}#gp3Cmp .gs2-lg .a{color:#9ef07a}#gp3Cmp .gs2-lg .b{color:#ffb84a}
#gp3Cmp .gp3-rows{display:grid;gap:2px;margin-top:6px}#gp3Cmp .gp3-rows div{display:grid;grid-template-columns:48px 1fr 70px;font-size:10px;letter-spacing:.08em}#gp3Cmp .gp3-rows .up{color:#9ef07a}#gp3Cmp .gp3-rows .dn{color:#ff8a6a}
#aimPz.gp3{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,auto);grid-auto-flow:column;column-gap:14px;row-gap:4px}#aimPz.gp3 .btn{padding:7px 10px}
#gp3Dr{position:fixed;left:50%;top:90px;transform:translateX(-50%);background:rgba(6,10,6,.7);border:1px solid rgba(127,209,107,.35);padding:6px 16px;text-align:center;color:#dfe8d8;pointer-events:none;z-index:20}
#gp3Dr b{display:block;font-size:12px;letter-spacing:.2em;color:#9ef07a}#gp3Dr span{display:block;font-size:20px;font-weight:800;letter-spacing:.06em}#gp3Dr small{font-size:9px;letter-spacing:.12em;opacity:.7}`;
  document.head.appendChild(st);
})();
window.GP3_GET = () => GP3; window.GP3_API = { prestige: gp3Prestige, pres: gp3Pres, drill: gp3DrillStart, stop: gp3DrillStop, likes: gp3ReadLikes, cmp: gp3Cmp };
