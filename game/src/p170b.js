/* ================================================================== 1.2.170 BOTS (items 41-50 of the 100)
   41 CALLOUTS: teammate bots call out in built-in voices (squadvox.js sqvSay): reloading, grenade out, enemy up high, contact.
   42 CAMPERS GET A GRENADE: stand in one spot for 7 s where an enemy bot last saw you and it may lob one at you.
   43 CROUCH-WALK: in Search and Destroy bots crouch-walk once they are near a bomb site (not while fighting).
   44 CORNER CHECK: walking into a building a bot stops for a moment and checks the corners left and right.
   45 WINNERS CELEBRATE: the winning team's bots crouch up and down at the end (S.botTaunt; offline only).
   46 PERSONALITIES: a bot name always plays the same style (FFA: rusher / camper / flanker / roamer, teams: its job when free);
       teammate tags show it.
   47 FAIR SPAWNS: for 1.5 s after you spawn, bots shooting at you aim much worse.
   48 BLAST FLINCH: bots near an explosion that survive it stagger and slow down.
   49 RELOAD AFTER A KILL: a bot that just got a kill with a half-empty mag reloads before the next fight.
   50 DIFFICULTY NAMES: SOBER / BUZZED / BAKED / COOKED / BLAZED with a line on what each means. */
if (S.botTaunt === undefined) S.botTaunt = true;
try { SCHEMA.GAMEPLAY.push({ k: 'botTaunt', t: 'toggle', name: 'BOTS CELEBRATE', hint: 'The winning bots crouch up and down at the end of a match' }); } catch (e) {}
const BT = { spawnT: -9, camp: { x: 0, z: 0, t: 0 }, overT: 0 };
// ---------- 50 names
const BT_SKILL = { recruit: ['SOBER', 'Slow to react and miss a lot. Good for learning a map.'], regular: ['BUZZED', 'Fair fights: they aim, move and use cover like an average player.'],
  veteran: ['BAKED', 'Quick on target, flank and use grenades. A real fight.'], hardened: ['COOKED', 'Very quick and accurate, play the objective hard and punish mistakes.'], elite: ['BLAZED', 'Near-perfect aim and team play. Bring friends.'] };
for (const k in BT_SKILL) if (SKILL[k]) { SKILL[k].name = BT_SKILL[k][0]; SKILL[k].desc = BT_SKILL[k][1]; }
try { DIFFS.recruit.name = 'SOBER'; DIFFS.regular.name = 'BUZZED'; DIFFS.veteran.name = 'BAKED'; } catch (e) {}
setInterval(() => { try { if (curScreen !== 'lobby' && curScreen !== 'custom' && curScreen !== 'plobby') return; for (const el of document.querySelectorAll('#lobby .cod-row, #custom .cod-row, .lob-row')) { const t = el.textContent || ''; for (const k in BT_SKILL) if (t.includes(BT_SKILL[k][0]) && !el.querySelector('.bt-d')) { const d = document.createElement('small'); d.className = 'bt-d'; d.textContent = BT_SKILL[k][1]; el.appendChild(d); } else if (el.querySelector('.bt-d') && t.includes(BT_SKILL[k][0])) { const d = el.querySelector('.bt-d'); if (d.textContent !== BT_SKILL[k][1]) d.textContent = BT_SKILL[k][1]; } } } catch (e) {} }, 600);
// ---------- 41 callout lines
try { Object.assign(SQV_LINES, { reload: ['Reloading!', 'Changing mags!', 'Cover me, reloading!'], nade: ['Frag out!', 'Grenade out!', 'Throwing one!'], roof: ['Enemy on the roof!', "He's up high!", 'Up top!'], contact: ['Contact front!', 'Enemy spotted!', 'Eyes on one!'] }); } catch (e) {}
const btSay = (e, k) => { try { if (e && isFriend(e) && !e.net && Math.hypot(e.group.position.x - P.x, e.group.position.z - P.z) < 40) sqvSay(e, k); } catch (er) {} };
{ const _bn = botThrowNade; botThrowNade = function (e) { const r = _bn.apply(this, arguments); if (r) btSay(e, 'nade'); return r; }; }
// ---------- 46 personalities that stick to a name
const btHash = s => { let h = 0; for (const c of String(s || 'x')) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
{ const _ri = botRoleInit; botRoleInit = function (e, pos) {
  try { const en = e.entry; if (en && !en.isPlayer && !en.net) { const h = btHash(en.name);
    if (!M.def.teams) { if (!en.pers) en.pers = FFA_PERS[h % FFA_PERS.length]; }
    else if (!en.job) { const want = ['entry', 'anchor', 'support', 'overwatch', 'lurk', 'slayer'][h % 6], n = M.entries.filter(o => o !== en && o.team === en.team && o.job === want).length; if (n < 2) en.job = want; } } } catch (er) {}
  return _ri.apply(this, arguments); }; }
const BT_STYLE = { entry: 'ENTRY', support: 'SUPPORT', anchor: 'ANCHOR', overwatch: 'SNIPER', lurk: 'FLANKER', slayer: 'SLAYER', rusher: 'RUSHER', camper: 'CAMPER', flanker: 'FLANKER', roamer: 'ROAMER' };
window.BT_STYLE_OF = e => BT_STYLE[e.job] || BT_STYLE[e.pers] || '';
// ---------- 47 fair spawns
{ const _rp = respawnPlayer; respawnPlayer = function () { BT.spawnT = G.time; return _rp.apply(this, arguments); }; }
{ const _bs = botShoot; botShoot = function (e, t) { if (t === 'P' && G.time - BT.spawnT < 1.5 && e && e.acc) { const a = e.acc; e.acc = a * 0.25; try { return _bs.apply(this, arguments); } finally { e.acc = a; } } return _bs.apply(this, arguments); }; }
// ---------- 48 blast flinch
{ const _ex = explode; explode = function (p, src, R = 8) { const r = _ex.apply(this, arguments); try { for (const e of enemies) { if (!e.group || e.hp <= 0) continue; const d = Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z); if (d < R * 1.7) { const k = 1 - d / (R * 1.7); e.flinch = Math.max(e.flinch || 0, k); e.slowT = Math.max(e.slowT || 0, 0.4 + k * 1.2); e.stunT = Math.max(e.stunT || 0, k > 0.5 ? 0.35 : 0); e.group.rotation.y += rnd(-0.5, 0.5) * k; } } } catch (e) {} return r; }; }
// ---------- 45 crouch control for animEnemy (crouch-walk + celebrate)
{ const _ae = animEnemy; animEnemy = function (e, dt, sp) { if (e && e._btCr) { const h = e.holding, c = e.crouchy, l = e.los; e.holding = true; e.crouchy = true; e.los = true; try { return _ae.apply(this, arguments); } finally { e.holding = h; e.crouchy = c; e.los = l; } } return _ae.apply(this, arguments); }; }
// ---------- the per-frame bot extras
const _btRc = new THREE.Raycaster();
{ const _ub = updateBots; updateBots = function (dt) {
  const r = _ub.apply(this, arguments);
  try { if (!M || !M.def || !inMatch()) return r;
    // 42 is the player camping?
    const c = BT.camp; if (Math.hypot(P.x - c.x, P.z - c.z) > 2) { c.x = P.x; c.z = P.z; c.t = G.time; }
    const camping = G.time - c.t > 7 && playerAlive();
    const sn = M.mode === 'snd' && M.snd, live = sn && (sn.state === 'live' || sn.state === 'planted');
    for (const e of enemies) { if (!e.group || e.hp <= 0 || e.net || !e.entry) continue; const g = e.group.position;
      // 41 reload callout + 49 reload after a kill
      if (e.reloadT > 0 && !e._btRl) { e._btRl = 1; btSay(e, 'reload'); } else if (!(e.reloadT > 0)) e._btRl = 0;
      const k = e.entry.kills | 0; if (e._btK === undefined) e._btK = k; if (k > e._btK) { e._btK = k; if (!(e.reloadT > 0) && e.mag < e.magSize * 0.6) { e.mag = e.magSize; e.reloadDur = e.reloadT = rnd(1.6, 2.2); e.reloadSnd = false; } }
      // 41 contact / up high when a friendly bot picks up a new target
      const tg = e.tgt || null; if (tg !== e._btT) { e._btT = tg; if (tg && isFriend(e)) { const tp = tpos(tg); if (tp && (tp.y || 0) - g.y > 2.6) btSay(e, 'roof'); else if (Math.random() < 0.35) btSay(e, 'contact'); } }
      // 42 a grenade for a camper
      if (camping && !isFriend(e) && e.nades > 0 && M.t >= e.nadeT && e.lkp && Math.hypot(e.lkp.x - P.x, e.lkp.z - P.z) < 4 && M.t - e.lkpT < 6 && Math.random() < dt * 0.25) { const d = Math.hypot(P.x - g.x, P.z - g.z); if (d > 8 && d < 28) botThrowNade(e, { x: P.x, y: P.y, z: P.z }); }
      // 43 crouch-walk near a bomb site
      let cr = false; if (live && !e.tgt) for (const s of LAYOUT.sites || []) if (Math.hypot(s.x - g.x, s.z - g.z) < 11) { cr = true; break; }
      e._btCr = cr; if (cr) e.slowT = Math.max(e.slowT || 0, 0.05);
      // 44 corner check walking into a building
      if ((e._btInT = (e._btInT || 0) - dt) <= 0) { e._btInT = 0.3; const inside = typeof mpdRoofOver === 'function' && mpdRoofOver(g.x, g.z, g.y);
        if (inside && e._btIn === false && !e.tgt && !(e.pauseT > 0)) { e.pauseT = rnd(0.55, 0.9); e._btLook = 2; e._btLookT = 0; e._btYaw = e.group.rotation.y; } e._btIn = inside; }
      if (e._btLook > 0 && !e.tgt) { e._btLookT -= dt; if (e._btLookT <= 0) { e._btLookT = 0.32; e.lookYaw = e._btYaw + (e._btLook === 2 ? 0.95 : -0.95); e._btLook--; } }
    }
  } catch (e) { reportError(e); }
  return r; }; }
// ---------- 45 the winners celebrate on the results / intermission
{ const _tk = tick; tick = function (dt) { const r = _tk.apply(this, arguments); try { if (G.state === 'over' && M && M.def && inMatch() && !M.online && S.botTaunt && !G.noRender) { BT.overT += dt;
    const win = M.def.teams ? (M.result === 1 ? M.myTeam : M.result === -1 ? 1 - M.myTeam : -1) : -2;
    for (const e of enemies) { if (!e.group || e.hp <= 0 || !e.entry) continue; const w = win === -2 ? e.entry === (M.entries.slice().sort((a, b) => b.kills - a.kills)[0]) : e.team === win; if (!w) { e._btCr = false; continue; }
      if (Math.abs(e.group.position.x - camera.position.x) > 40 || Math.abs(e.group.position.z - camera.position.z) > 40) continue; e._btCr = Math.sin(BT.overT * 7 + (e.phase0 || 0)) > 0; try { animEnemy(e, dt, 0); } catch (er) {} } } else BT.overT = 0; } catch (e) {} return r; }; }
(() => { const s = document.createElement('style'); s.textContent = `.bt-d{display:block;font:500 10px var(--fb,sans-serif);letter-spacing:.5px;color:rgba(200,255,215,.6);margin-top:2px;text-transform:none}`; document.head.appendChild(s); })();
