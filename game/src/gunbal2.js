/* ================================================================== GUN BALANCE 2.0, in play (1.2.151; the numbers are in gunbal.js)
   gbFire / gbTick: rounds past a gun's hitscan distance fly as real projectiles (muzzle velocity + gravity), checked
   segment by segment against walls and bodies, so you lead moving targets far away. gbSwayTick: aim sway while aiming
   (a slow figure-eight; DMRs and snipers most); hold SPRINT while aimed with a DMR / sniper to hold your breath (4 s,
   then shaky for 2 s). renderLoStats wrapper: the BALANCE panel in CREATE A CLASS (lean triangle, bullets to kill per
   band and zone, kill time, bullet speed, caps). */
const GB = { list: [], sx: 0, sy: 0, breath: 4, tired: 0, held: false };
const _gbP = new THREE.Vector3(), _gbD = new THREE.Vector3(), _gbRay = new THREE.Raycaster();
function gbFire(w, org, dir, start, muz) {
  const t0 = start / w.vel, drop = 0.5 * GB_G * t0 * t0;
  const p = org.clone().addScaledVector(dir, start); p.y -= drop;
  const v = dir.clone().multiplyScalar(w.vel); v.y -= GB_G * t0;
  if (!w.stealth && muz) { try { addTracer(muz, p, 0.05, 0.012); } catch (e) {} }
  GB.list.push({ p, v, dist: start, max: w.range, t: 0, w: { dmg: w.dmg, bands: w.bands, zm: w.zm, head: w.head, eff: w.eff, fallMin: w.fallMin, stealth: w.stealth, def: w.def }, wi: G.cur });
}
function gbTargets() {
  const t = wallMeshes.slice();
  for (const e of enemies) if (!isFriend(e) && e.rig && e.rig.hits) for (const m of e.rig.hits) t.push(m);
  return t;
}
function gbTick(dt) {
  if (!GB.list.length) return;
  const targets = gbTargets();
  for (let i = GB.list.length - 1; i >= 0; i--) {
    const b = GB.list[i]; b.t += dt;
    const a = b.p.clone(); b.v.y -= GB_G * dt; b.p.addScaledVector(b.v, dt);
    _gbD.copy(b.p).sub(a); const seg = _gbD.length(); if (seg < 1e-6) continue; _gbD.multiplyScalar(1 / seg);
    _gbRay.set(a, _gbD); _gbRay.far = seg;
    const h = _gbRay.intersectObjects(targets, false)[0];
    if (!b.w.stealth && (i & 1) === 0) { try { addTracer(a, h ? h.point : b.p, 0.04, 0.01); } catch (e) {} }
    if (h) { gbHit(b, h, b.dist + h.distance); GB.list.splice(i, 1); continue; }
    b.dist += seg;
    let gy = -1e9; try { gy = groundAt(b.p.x, b.p.z, b.p.y + 0.5); } catch (e) {}
    if (b.dist > b.max || b.t > 2 || b.p.y < gy - 0.05 || b.p.y < -60) {
      if (b.p.y < gy) try { puff(b.p.x, gy + 0.05, b.p.z, { color: 0x8a7a66, size: 0.1, grow: 0.5, life: 0.5, vy: 0.4, op: 0.4, minor: 1 }); } catch (e) {}
      GB.list.splice(i, 1); try { statShot(false); } catch (e) {} if (M && M.ph) try { phMissed(); } catch (e) {}
    }
  }
}
function gbHit(b, h, dist) {
  const w = b.w, ud = h.object.userData || {}, fall = dmgFall(w, dist);
  if (ud.barrel) try { damageBarrel(ud.barrel, w.dmg * fall); } catch (e) {}
  if (ud.brk !== undefined) try { brkHit(ud.brk, w.dmg * fall); } catch (e) {}
  if (ud.enemy) {
    const head = !!ud.head, armour = ud.enemy.type === 'heavy' && !ud.enemy.pvp ? (WEAPONS[b.wi] && WEAPONS[b.wi].vsHeavy || 1) : 1;
    let killed = false; try { killed = damageEnemy(ud.enemy, w.dmg * fall * armour * gbZoneMul(w, ud), head, _gbD.clone()); } catch (e) { reportError(e); }
    try { hitEffects(h, true); sfx.flesh(); } catch (e) {}
    try { statShot(true); } catch (e) {}
    if (S.hitMarkers) try { fbMarker(true, killed, head); sfx.hit(head); } catch (e) {}
  } else { try { hitEffects(h, false); } catch (e) {} try { statShot(false); } catch (e) {} if (M && M.ph) try { phMissed(); } catch (e) {} }
}
function gbClear() { GB.list.length = 0; }
// aim sway (applied as a change of aim each frame, so it never fights your own mouse)
function gbSwayTick(dt) {
  const w = WEAPONS[G.cur]; if (!w) return;
  const longGun = w.def && (w.def.cat === 'sr' || w.def.cat === 'mr');
  const hold = longGun && G.adsOn && !!(kb('sprint') || (typeof pad !== 'undefined' && pad.sprint)) && GB.tired <= 0 && GB.breath > 0;
  if (hold) { GB.breath -= dt; if (GB.breath <= 0) { GB.tired = 2; try { sfx.click(); } catch (e) {} } }
  else { GB.tired = Math.max(0, GB.tired - dt); if (GB.tired <= 0) GB.breath = Math.min(4, GB.breath + dt * 1.2); }
  GB.held = hold;
  const post = P.prone ? 0.45 : P.eye < 1.4 ? 0.7 : 1, k = hold ? 0.12 : GB.tired > 0 ? 1.8 : 1;
  GB.amp = lerp(GB.amp || 0, (w.sway || 0) * (G.ads || 0) * post * k, clamp(dt * 6, 0, 1));
  const t = G.time, sx = GB.amp * Math.sin(t * 0.83), sy = GB.amp * 0.6 * Math.sin(t * 1.66 + 0.4);
  P.yaw += sx - GB.sx; P.pitch = clamp(P.pitch + sy - GB.sy, -1.5, 1.5); GB.sx = sx; GB.sy = sy;
}
/* ---------- CREATE A CLASS: the BALANCE panel */
const GB_ZCOL = [['head', 'HEAD'], ['neck', 'NECK'], ['upper', 'UPPER'], ['lower', 'LOWER'], ['limb', 'LIMBS']];
function gbStatsHtml(s, def) {
  if (!def || def.cat === 'la' || def.proj || !s.bands) return '';
  const ln = def.lean || [0, 0, 0], sc = ln.map(v => Math.round(50 + 30 * v));
  const bars = ['LETHALITY', 'HANDLING', 'CONTROL'].map((n, i) => `<div class="gb-l"><span>${n}</span><div><i style="width:${sc[i]}%"></i></div><b>${sc[i]}</b></div>`).join('');
  const sg = def.cat === 'sg', f = def.sgF || 0.7, per = sg ? s.pellets * f : 1;
  const st = { interval: s.interval, burst: s.burst, burstGap: s.burstGap };
  let prev = 0;
  const rows = s.bands.map(([m, k]) => {
    const lab = m >= 1e8 ? `${Math.round(prev)} M +` : `${Math.round(prev)}-${Math.round(m)} M`; prev = m;
    const n = z => Math.max(1, Math.ceil(GB_HP / (s.dmg * k * (z === 'head' ? s.head : s.zm[z]) * per) - 1e-9));
    const up = n('upper');
    return `<tr><td>${lab}</td>${GB_ZCOL.map(([z]) => `<td class="${z === 'upper' ? 'u' : ''}">${n(z)}</td>`).join('')}<td>${Math.round(gbTTK(st, up))} MS</td></tr>`;
  }).join('');
  const bal = s.hs > 0 && s.vel > 0 && s.pellets === 1 ? `INSTANT TO ${Math.round(s.hs)} M, THEN ${Math.round(s.vel)} M/S WITH DROP: LEAD MOVING TARGETS` : 'INSTANT';
  return `<div class="gb-box"><div class="lo-adv-h">BALANCE <span>EVERY GUN SPENDS THE SAME 150 POINTS</span></div>${bars}` +
    `<div class="lo-adv-h">${sg ? 'SHOTS' : 'BULLETS'} TO KILL <span>${sg ? `${Math.round(f * 100)}% OF PELLETS ON TARGET` : 'BY RANGE AND WHERE YOU HIT'}</span></div>` +
    `<table class="gb-t"><tr><th></th>${GB_ZCOL.map(([, n]) => `<th>${n}</th>`).join('')}<th>KILL TIME</th></tr>${rows}</table>` +
    `<div class="gb-n">BULLET · ${bal}</div><div class="gb-n">SPRINT TO FIRE ${Math.round(s.stf * 1000)} MS · AIMED STRAFE ${Math.round(s.strafe * 100)}%${s.sway > 0.002 ? ' · HOLD SPRINT WHILE AIMING TO HOLD YOUR BREATH' : ''}</div>` +
    `<div class="gb-n">ATTACHMENTS ${attPicks(def)} / ${GB_PICKS}${s.capped && s.capped.length ? ` · <em>CAPPED: ${s.capped.map(k => (STAT_TXT[k] ? STAT_TXT[k][0] : k).toUpperCase()).join(', ')}</em>` : ''}</div></div>`;
}
const _gbLoStats = renderLoStats;
renderLoStats = function () {
  _gbLoStats.apply(this, arguments);
  try {
    const { base, shown } = loShown(), row = loRow;
    const s = loPrevW ? computeStats(loPrevW) : loPreview && (row === 'pa' || row === 'sa') ? computeStats(base, loPreview) : computeStats(base);
    const el = $('loStats'); if (el) el.insertAdjacentHTML('beforeend', gbStatsHtml(s, shown));
  } catch (e) { reportError(e); }
};
(function () {
  const st = document.createElement('style');
  st.textContent = `.gb-box{margin-top:10px}.gb-l{display:grid;grid-template-columns:92px 1fr 30px;gap:8px;align-items:center;font-size:11px;letter-spacing:.1em;margin:3px 0}
.gb-l div{height:6px;background:rgba(255,255,255,.08)}.gb-l i{display:block;height:100%;background:#9fd88a}.gb-l b{text-align:right}
.gb-t{width:100%;border-collapse:collapse;font-size:11px;margin:4px 0 6px}.gb-t th{font-weight:600;opacity:.6;letter-spacing:.08em;font-size:10px;padding:2px}
.gb-t td{text-align:center;padding:3px 2px;border-top:1px solid rgba(255,255,255,.07)}.gb-t td:first-child{text-align:left;opacity:.75}.gb-t td.u{color:#b6f08f;font-weight:700}
.gb-n{font-size:10.5px;letter-spacing:.06em;opacity:.8;margin:2px 0}.gb-n em{color:#ffb35c;font-style:normal}
.lo-picks{display:flex;gap:10px;align-items:baseline;font-size:11px;letter-spacing:.12em;margin:0 0 6px}.lo-picks b{color:#b6f08f}.lo-picks.full b{color:#ffb35c}.lo-picks span{opacity:.6;font-size:10px}`;
  document.head.appendChild(st);
})();
window.GB_GET = () => GB;
window.GB_API = { ARM: () => ARM, ARMORY: () => ARMORY, stats: (id, ovr) => computeStats(ARM[id], ovr ? ATT_BY_ID[ovr] : null), fall: gbFallAt, zone: gbZoneMul, pattern: id => gbPattern(ARM[id]),
  picks: id => attPicks(ARM[id]), setAtts: (id, o) => { ATTS[id] = o; }, att: id => ATT_BY_ID[id], atts: () => ATT, relMods, stockFor, attOK, ttk: gbTTK, html: id => gbStatsHtml(computeStats(ARM[id]), ARM[id]),
  weapons: () => WEAPONS, openLo: row => { if (row) loRow = row; openLoadout('menu'); }, cur: () => G.cur, fire: gbFire, tick: gbTick, enemies: () => enemies, P: () => P, G: () => G, cap: GB_CAP };
