/* ================================================================== 1.2.173 BOTS (items 16-22 of the owner's third 50)
   16 SMOKE PUSHES: a bot that knows where an enemy is but can't see them throws a HOTBOX smoke between them and pushes.
   17 FLANKS: buddy pairs that lose sight of the same enemy split - one holds the angle, the other runs round the side.
   18 YOU CAN OVERHEAR enemy bots: "RELOADING!" and "HE'S WEAK!" when they are close (built-in voices).
   19 NEMESIS: a bot that kills you 3 times in a match becomes your NEMESIS (red tag); killing it pays +250.
   20 THROW-BACKS: a bot standing next to your frag sometimes picks it up and throws it back.
   21 OBJECTIVES: in TURF WAR the two nearest bots rotate to retake a flag their team just lost; in HARDPOINT bots
       rush the zone when the other team holds it alone.
   22 BOT SKILLS rule in CUSTOM MATCH: SAME / MIXED / RISING / CUSTOM (pick a level for bots 1-8). */
const P75C = { t: 0, lost: [null, null], domOwn: null, nem: {}, nemKills: 0, tb: 0, smokes: 0, flanks: 0, heard: 0, weakT: -99 };
SQV_LINES.p75weak = ["He's weak!", "He's one shot!", 'Finish him!'];
SQV_LINES.p75tb = ['Not today!', 'Sending it back!', 'Return to sender!'];
const P75_SKL = ['recruit', 'regular', 'veteran', 'hardened', 'elite'];

/* ---------- 22 bot skills rule */
{ const _rr = rulesRows; rulesRows = function (rows, R) {
  _rr.apply(this, arguments);
  rows.push({ name: 'BOT SKILLS', hint: 'SAME: the match level · MIXED: random per bot · RISING: each bot harder · CUSTOM: pick below', t: 'seg', opts: [['', 'SAME'], ['mixed', 'MIXED'], ['rising', 'RISING'], ['custom', 'CUSTOM']], get: () => R.bmix || '', set: v => { const re = (v === 'custom') !== (R.bmix === 'custom'); R.bmix = v; if (re) setTimeout(() => { try { if (curScreen === 'custom') renderCustom(); } catch (e) {} }, 0); } });
  if (R.bmix === 'custom') { if (!Array.isArray(R.bsk)) R.bsk = [1, 1, 2, 2, 3, 3, 4, 4];
    for (let i = 0; i < 8; i++) rows.push({ name: 'BOT ' + (i + 1), t: 'seg', opts: P75_SKL.map((k, j) => [j, SKILL[k].name]), get: () => R.bsk[i] | 0, set: v => { R.bsk[i] = +v | 0; } }); }
}; }
function p75BotLevel(en) {
  const R = M.cfg && M.cfg.custom && M.cfg.rules; if (!R || !R.bmix || M.online) return null;
  if (en.p75sk === undefined) { const bots = M.entries.filter(x => !x.isPlayer); const i = Math.max(0, bots.indexOf(en));
    en.p75sk = R.bmix === 'mixed' ? (Math.random() * 5) | 0 : R.bmix === 'rising' ? Math.min(4, Math.floor(i * 5 / Math.max(1, bots.length))) : (Array.isArray(R.bsk) ? R.bsk[i % 8] | 0 : 1); }
  return SKILL[P75_SKL[clamp(en.p75sk | 0, 0, 4)]];
}
{ const _sb = spawnBot; spawnBot = function (en, pos) {
  const r = _sb.apply(this, arguments);
  try { const sk = p75BotLevel(en), e = en.bot; if (sk && e) Object.assign(e, { dmg: sk.dmg * (M.cfg.hardcore ? 1.4 : 1), acc: sk.acc, aimRate: sk.aim, iq: sk.iq, hs: sk.hs }); } catch (er) {}
  return r;
}; }

/* ---------- 19 nemesis */
{ const _die = die; die = function () {
  try { const k = G.killer; if (k && k.entry && !k.isPlayer && M && M.def && M.def.teams !== undefined && inMatch() && M.mode !== 'zomb') {
    const n = k.entry.name; P75C.nem[n] = (P75C.nem[n] || 0) + 1;
    if (P75C.nem[n] === 3 && !k.entry.p75nem) { k.entry.p75nem = true; setTimeout(() => { try { showBanner('NEMESIS', `${String(n).toUpperCase()} has killed you 3 times · take them down for +250`); } catch (e) {} }, 1200); }
  } } catch (e) {}
  return _die.apply(this, arguments);
}; }
{ const _ok = onKill; onKill = function (e, head, boom, bonusOnly) {
  const r = _ok.apply(this, arguments);
  try { if (!bonusOnly && e && e.entry && e.entry.p75nem) { e.entry.p75nem = false; P75C.nem[e.entry.name] = 0; P75C.nemKills++; G.score += 250; if (M.me) M.me.score += 250; setTimeout(() => popScore('NEMESIS DOWN', 'big', '+250 · REVENGE'), 400); try { sfx.streak(); } catch (er) {} } } catch (er) {}
  return r;
}; }
{ const _nh = nameHtml; nameHtml = function (en) { const h = _nh.apply(this, arguments); return en && en.p75nem ? h + ' <b style="color:#ff4a3a;font-size:.8em;letter-spacing:1px">NEMESIS</b>' : h; }; }

/* ---------- 16 smoke */
let p75SmGeo = null, p75SmMat = null;
function p75BotSmoke(e, p) {
  const g = e.group.position, dx = p.x - g.x, dz = p.z - g.z, dist = Math.hypot(dx, dz);
  if (!p75SmGeo) { p75SmGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10); p75SmMat = new THREE.MeshStandardMaterial({ color: 0x4f5a46, roughness: 0.6, metalness: 0.3 }); }
  const m = new THREE.Mesh(p75SmGeo, p75SmMat); m.position.set(g.x, g.y + 1.6, g.z); scene.add(m);
  const t = clamp(dist / 15, 0.6, 1.6), grav = 13;
  grenadesInFlight.push({ m, grav, vx: dx / t, vy: ((p.y || 0) + 0.3 - (g.y + 1.6) + 0.5 * grav * t * t) / t, vz: dz / t, fuse: t + 0.4, spin: rnd(6, 12), kind: 'hotbox', by: e });
  P75C.smokes++; try { sfx.pin(); } catch (er) {}
}

/* ---------- the bots' loop */
{ const _ub = updateBots; updateBots = function (dt) {
  const r = _ub.apply(this, arguments);
  try { if (!M || !M.def || !inMatch() || M.mode === 'zomb' || M.mode === 'hh') return r;
    P75C.t -= dt; const slow = P75C.t <= 0; if (slow) P75C.t = 0.5;
    for (const e of enemies) {
      if (!e.group || !(e.hp > 0) || e.net || !e.entry || e.downed) continue;
      const g = e.group.position, foe = !isFriend(e), dP = Math.hypot(P.x - g.x, P.z - g.z);
      // 18 overheard callouts (enemies near you)
      if (foe && playerAlive() && dP < 20) {
        if (e.reloadT > 0 && !e._p75rl) { e._p75rl = 1; if (Math.random() < 0.6) { sqvSay(e, 'p75rl'); P75C.heard++; } } else if (!(e.reloadT > 0)) e._p75rl = 0;
      }
      if (foe && e.tgt === 'P' && dP < 25 && G.health < (G.maxHp || 100) * 0.35 && playerAlive() && G.time - P75C.weakT > 12) { P75C.weakT = G.time; sqvSay(e, 'p75weak'); P75C.heard++; }
      if (!slow) continue;
      // 16 smoke push: knows where an enemy is, can't see them, 12-28 m away
      if (!e.p75smk && !e.tgt && e.lkp && M.t - e.lkpT < 6 && (e.iq || 0.5) > 0.4 && Math.random() < 0.08) {
        const d = Math.hypot(e.lkp.x - g.x, e.lkp.z - g.z);
        if (d > 12 && d < 28) { e.p75smk = 1; p75BotSmoke(e, { x: g.x + (e.lkp.x - g.x) * 0.55, y: e.lkp.y || 0, z: g.z + (e.lkp.z - g.z) * 0.55 }); e.p75pushT = M.t + 6; e.goal = { x: e.lkp.x, z: e.lkp.z, y: e.lkp.y || 0 }; e.goalT = M.t + 6; }
      }
      // 17 flank: buddy pair, both lost the same enemy recently
      const b = e.buddy;
      if (b && enemies.includes(b) && b.hp > 0 && !e.tgt && !b.tgt && e.lkp && b.lkp && !(e.p75flankT > M.t) && !(b.p75flankT > M.t) && M.t - e.lkpT < 6 && Math.hypot(e.lkp.x - b.lkp.x, e.lkp.z - b.lkp.z) < 6 && Math.random() < 0.12) {
        const L = e.lkp, dx = L.x - b.group.position.x, dz = L.z - b.group.position.z, l = Math.hypot(dx, dz) || 1, s = Math.random() < 0.5 ? 1 : -1;
        const fp = { x: L.x + (-dz / l) * 10 * s - dx / l * 2, z: L.z + (dx / l) * 10 * s - dz / l * 2, y: L.y || 0 };
        if (Math.abs(fp.x) < ARENA - 2 && Math.abs(fp.z) < ARENA - 2 && gridClear(L.x, L.z, fp.x, fp.z)) { b.p75flank = fp; b.p75flankT = M.t + 10; e.p75holdT = M.t + 8; e.p75flankT = M.t + 8; P75C.flanks++; }
      }
      if (e.p75holdT > M.t && !e.tgt && e.lkp) { e.pauseT = Math.max(e.pauseT || 0, 0.6); e.lookYaw = Math.atan2(-(e.lkp.x - g.x), -(e.lkp.z - g.z)); }
    }
    // 20 throw-backs
    for (const n of grenadesInFlight) {
      if (n.by || n.proj || n.kind !== 'frag' || n.p75tb || n.fuse < 1.0) continue;
      const sp = Math.abs(n.vx) + Math.abs(n.vy) + Math.abs(n.vz); if (sp > 2.5) continue;
      const np = n.m.position; let best = null, bd = 2.2;
      for (const e of enemies) { if (!e.entry || e.net || !(e.hp > 0) || isFriend(e) || e.downed) continue; const d = Math.hypot(e.group.position.x - np.x, e.group.position.z - np.z); if (d < bd) { bd = d; best = e; } }
      if (!best) continue; n.p75tb = 1;
      if (Math.random() > ((window.P75_TB !== undefined) ? window.P75_TB : 0.3) || !playerAlive()) continue;
      const g = best.group.position, tx = P.x + rnd(-1, 1), tz = P.z + rnd(-1, 1), dist = Math.hypot(tx - g.x, tz - g.z), t = clamp(dist / 15, 0.5, 1.5), grav = n.grav || 13;
      np.set(g.x, g.y + 1.5, g.z); n.vx = (tx - g.x) / t; n.vz = (tz - g.z) / t; n.vy = (P.y + 0.3 - (g.y + 1.5) + 0.5 * grav * t * t) / t; n.fuse = Math.min(n.fuse, t + 0.35); n.by = best;
      P75C.tb++; sqvSay(best, 'p75tb', true); try { showMsg(`${best.name} THREW YOUR GRENADE BACK`); } catch (e) {}
    }
    // 21 objectives
    if (M.dom && M.dom.pts) { const own = M.dom.pts.map(p => p.own); if (P75C.domOwn) own.forEach((o, i) => { const was = P75C.domOwn[i]; if (was >= 0 && o !== was) P75C.lost[was] = { i, t: M.t }; }); P75C.domOwn = own; }
  } catch (e) { reportError(e); }
  return r; }; }
{ const _bg = botGoal; botGoal = function (e, cands) {
  try {
    if (e.p75flank && e.p75flankT > M.t && !e.tgt) { if (Math.hypot(e.p75flank.x - e.group.position.x, e.p75flank.z - e.group.position.z) > 2) { e.goalT = M.t + 1; return e.p75flank; } e.p75flank = null; }
    if (e.p75holdT > M.t && !e.tgt) { e.goalT = M.t + 0.5; return { x: e.group.position.x, z: e.group.position.z, y: e.group.position.y }; }
    if (M.dom && M.dom.pts && !e.tgt && e.entry) { const L = P75C.lost[e.team];
      if (L && M.t - L.t < 20) { const pt = M.dom.pts[L.i]; if (pt && pt.own !== e.team) {
        const mates = enemies.filter(x => x.entry && !x.net && x.team === e.team && x.hp > 0).sort((a, b) => Math.hypot(a.group.position.x - pt.x, a.group.position.z - pt.z) - Math.hypot(b.group.position.x - pt.x, b.group.position.z - pt.z));
        if (mates.indexOf(e) >= 0 && mates.indexOf(e) < 2) { e.goalT = M.t + 2; e.p75rot = (e.p75rot || 0) + 1; return { x: pt.x + rnd(-2, 2), z: pt.z + rnd(-2, 2), y: pt.y || 0 }; } } } }
    if (M.mode === 'hp' && M.hp && !M.hp.wait && !e.tgt && e.entry && LAYOUT.hp) { const z = LAYOUT.hp[M.hp.idx], hold = M.hp.owner !== undefined ? M.hp.owner : M.hp.own;
      if (z && hold !== undefined && hold !== null && hold >= 0 && hold !== e.team && Math.random() < 0.7) { e.goalT = M.t + 2.5; return { x: z.x + rnd(-3, 3), z: z.z + rnd(-3, 3), y: z.y || 0 }; } }
  } catch (er) {}
  return _bg.apply(this, arguments);
}; }
{ const _cm = clearMatch; clearMatch = function () { P75C.nem = {}; P75C.lost = [null, null]; P75C.domOwn = null; return _cm.apply(this, arguments); }; }
window.P75C_GET = () => P75C;
