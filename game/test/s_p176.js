// 1.2.174 items 23-38: modes + maps (p176a, map_p176), progress (p176b). SHOTS=dir pictures p176_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [];
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'p176_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const wait = async () => { for (let i = 0; i < 200; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; } await p.waitForTimeout(800); };
  const startMatch = async (mode, cfg) => { await p.evaluate(([m, c]) => window.GS_EV('((m, c) => { try { leaveGame(); } catch (e) {} startMatch(m, c); })')(m, c), [mode, cfg]); await wait(); await p.waitForTimeout(2500); };
  const check = (name, ok, v) => { console.log(name, JSON.stringify(v)); if (!ok) bad.push(name); };
  const look = (v) => X(v => { P.x = v[0]; P.z = v[2]; P.y = v[1] > 2.5 ? v[1] - 1.7 : 0; P.vx = P.vz = P.vy = 0; P.yaw = Math.atan2(-(v[3] - v[0]), -(v[5] - v[2])); P.pitch = -0.05; G.spawnProt = 99; for (const e of enemies) e.group.visible = false; tick(1 / 60); return true; }, v);

  // 26 + 27 the two maps
  for (const [id, pt] of [['laundromat', 3], ['carwash', 6]]) {
    await startMatch('tdm', { custom: true, map: id, perTeam: pt, score: 999, time: 10 });
    const m = await X(() => ({ map: curMap, boxes: boxes.length, bots: enemies.length, hp: LAYOUT.hp.length, sites: LAYOUT.sites.length }));
    check('map ' + id, m.map === id && m.boxes > 60 && m.bots === pt * 2 - 1, m);
    const views = await X(id => MAPS[id].views, id);
    for (let i = 0; i < views.length; i++) { await look(views[i]); await shot(id + '_' + i); }
  }
  // 24 SHARPSHOOTER
  await startMatch('ss', { custom: true, map: 'trimhouse', perTeam: 4, score: 999, time: 10 });
  const ss = await X(() => { const g0 = M.pp.gun, same = WEAPONS[G.cur].def.id === g0; M.pp.t = 0.01; G.state = 'playing'; tick(1 / 30); return { ss: M.p76ss, g0, same, g1: M.pp.gun, n: M.pp.n, t: Math.round(M.pp.t), mine: WEAPONS[G.cur].def.id, info: p76Info() }; });
  check('sharpshooter', ss.ss && ss.same && ss.g1 !== ss.g0 && ss.n === 2 && ss.t === 45 && ss.mine === ss.g1 && /NEXT GUN IN/.test(ss.info), ss);
  await X(() => { for (const e of enemies) e.group.visible = true; tick(1 / 60); }); await shot('sharpshooter');
  // 25 HOTBOX KING
  await startMatch('hk', { custom: true, map: 'trimhouse', perTeam: 4, score: 999, time: 10 });
  const hk = await X(() => { const H = M.hk; H.wait = 0; const z = p76HkPoint(); P.x = z.x; P.z = z.z; P.y = z.y || 0; for (const e of enemies) e.group.position.set(z.x + 40, 0, z.z + 40); G.state = 'playing';
    const s0 = M.teamScore[M.myTeam]; for (let i = 0; i < 80; i++) p76HkTick(1 / 60); const s1 = M.teamScore[M.myTeam];
    H.t = 45; p76HkTick(1 / 60); const r45 = H.r; const s2 = M.teamScore[M.myTeam]; H.acc = 0.99; p76HkTick(1 / 60); const dbl = M.teamScore[M.myTeam] - s2;
    const i0 = H.i; H.t = 56.5; p76HkTick(1 / 60); return { s0, s1, r45: +r45.toFixed(2), dbl, moved: H.i !== i0, r: H.r, mk: markerList().some(m => m.t === 'K'), info: p76Info(), mesh: !!P76.hkG }; });
  check('hotbox king', hk.s1 > hk.s0 && hk.r45 < 5 && hk.dbl === 2 && hk.moved && hk.r === 9 && hk.mk && hk.mesh, hk);
  await X(() => { const H = M.hk, z = p76HkPoint(); H.t = 20; p76HkTick(1 / 60); P.x = z.x; P.z = z.z + 13; P.y = z.y || 0; P.yaw = 0; P.pitch = -0.25; for (const e of enemies) e.group.visible = true; tick(1 / 60); });
  await shot('hotboxking');
  const bg = await X(() => { const e = enemies.find(x => x.entry); const rr = Math.random; Math.random = () => 0.3; let g; try { g = botGoal(e, []); } finally { Math.random = rr; } const z = p76HkPoint(); return Math.hypot(g.x - z.x, g.z - z.z); });
  check('bots go to the hotbox', bg < 9, bg);
  // 23 CONTACT HIGH extras
  await startMatch('inf', { custom: true, map: 'trimhouse', perTeam: 4, score: 999, time: 5 });
  const inf = await X(() => { M.inf.state = 'live'; for (const en of M.entries) if (!en.isPlayer) infTurn(en); G.state = 'playing'; WEAPONS[G.cur].ammo = 1; p76InfTick(1 / 60);
    const last = P76.lastSurv === M.me, ammo = WEAPONS[G.cur].ammo === WEAPONS[G.cur].magSize, spd = p75Speed();
    const e = enemies.find(x => x.inf); e.group.position.set(P.x + 4, P.y, P.z); e.p76lcd = 0; e.p76lunge = 0; p76InfTick(1 / 60);
    M.infMe = true; P76.wasGround = true; P.onGround = false; P.vy = 7.4; p76Leap(); const vy = P.vy; M.infMe = false;
    return { last, ammo, spd, lunge: e.p76lunge > 0, vy }; });
  check('contact high extras', inf.last && inf.ammo && inf.spd >= 1.19 && inf.lunge && inf.vy > 9.9, inf);
  // 28 NIGHT rule
  const rr = await X(() => { const R = {}, rows = []; rulesRows(rows, R); return rows.some(r => r.name === 'NIGHT'); });
  await startMatch('tdm', { custom: true, map: 'carwash', perTeam: 4, score: 999, time: 10, rules: { night: true } });
  const nt = await X(() => ({ night: P76.night, exp: renderer.toneMappingExposure }));
  check('night rule', rr && nt.night, Object.assign({ rr }, nt));
  const v = await X(() => MAPS.carwash.views[0]); await look(v); await shot('night_carwash');
  const v2 = await X(() => MAPS.carwash.views[3]); await look(v2); await shot('night_carwash2');
  // 29 zombies speedrun
  await startMatch('zomb', {});
  const zr = await X(() => { G.state = 'playing'; P76.run = null; tick(1 / 60); const R = P76.run; R.t = 95; ZS.flags.add('power'); tick(1 / 60); const sp1 = R.sp.length; R.t = 300; ZS.done = true; tick(1 / 60); const rec = PROG.zrun && PROG.zrun[curMap];
    return { on: !!R, sp1, done: R.done, rec: rec && rec.t, box: !!document.getElementById('p76Run') && !document.getElementById('p76Run').classList.contains('p76hide') }; });
  check('zombies speedrun', zr.on && zr.sp1 === 1 && zr.done && zr.rec > 299 && zr.box, zr);
  await X(() => { ZS.done = false; ZS.flags.delete('power'); P76.run = null; P76.run = { m: M, map: curMap, t: 251.3, ch: 3, sp: [80.2, 150.9, 220.4], done: false, best: PROG.zrun[curMap] }; PROG.zrun[curMap].sp = [90, 140, 230, 260, 280, 295]; ZS.flags.add('power'); ZS.flags.add('card'); P76.drawT = 5; });
  await X(() => { G.state = 'playing'; tick(1 / 60); }); await shot('speedrun');
  await X(() => { ZS.flags.delete('power'); ZS.flags.delete('card'); delete PROG.zrun; P76.run = null; });
  // 30 LAST TOKE RESURGENCE
  const lob = await X(() => { BRLOB.net = 'off'; BRLOB.sq = 1; brlobOpen(); return !!document.querySelector('[data-act="bl-rs+"]'); });
  await X(() => { P76.rsOn = false; brlobAct('bl-rs+'); });
  const lob2 = await X(() => ({ on: P76.rsOn, row: (document.querySelector('.p76rs b') || {}).textContent }));
  check('resurgence lobby row', lob && lob2.on && lob2.row === 'ON', lob2); await shot('br_lobby');
  await X(() => { P76.rsArm = true; leaveGame(); startMatch('br', { map: 'random' }); });
  await wait(); await p.waitForTimeout(3000);
  const rs = await X(() => { const B = M.br; B.phase = 1; B.closing = false; return { rs: M.p76rs, ph: B.phase }; });
  const rs2 = await X(() => { const e = enemies.find(x => x.entry && x.hp > 0); e.spawnProt = 0; damageEnemy(e, 9999, true, new THREE.Vector3(0, 0, -1), false, 'player'); const q = P76.rsQ.length, name = e.entry.name;
    P76.rsQ.forEach(q => q.t = 0.001); G.state = 'playing'; brUpdate(1 / 30); const back = enemies.some(x => x.entry && x.entry.name === name && x.hp > 0); return { q, back }; });
  const rs3 = await X(() => { G.spawnProt = 0; G.health = 1; P.noDmg = false; hurtPlayer(999, P.x + 1, P.z); for (let i = 0; i < 30; i++) { if (G.state === 'deathcam') { G.dc = null; } tick(1 / 30); } const wait = P76.rsMe; P76.rsMe = 0.001; brUpdate(1 / 30); return { wait, alive: playerAlive(), y: Math.round(P.y), st: G.state, n: P76.rsN }; });
  check('resurgence', rs.rs && rs2.q === 1 && rs2.back && rs3.wait > 0 && rs3.n === 1 && rs3.y > 40, [rs, rs2, rs3]);
  await X(() => { P76.rsOn = false; localStorage.setItem('ashfall.p76rs', '0'); });

  // ---- progress
  await startMatch('tdm', { custom: true, map: 'trimhouse', perTeam: 4, score: 999, time: 10 });
  // 36 bounty
  const bt = await X(() => { const en = M.entries.find(x => x.p76w), e = en && enemies.find(x => x.entry === en); if (!e) return { none: true }; const mk = markerList().length; e.group.position.set(P.x, P.y, P.z - 6); const mk2 = markerList().some(m => m.t === 'WANTED');
    e.spawnProt = 0; damageEnemy(e, 9999, true, new THREE.Vector3(0, 0, -1), false, 'player'); return { xp: P76B.xp, mk2, got: P76B.bty.length }; });
  check('bounty', bt.xp >= 300 && bt.mk2 && bt.got === 1, bt);
  // 32 reticle
  await X(() => { ATTS.marc = { optic: 'holo' }; equipClass({ p: 'marc', s: 'sidearm', e: 'frag', k: 'none' }); G.swapT = 0; PROG.pres = PROG.pres || 0; window.__p76pres = PROG.pres; PROG.pres = 1; S.reticle = 'leaf'; tick(1 / 60); tick(1 / 60); });
  const rt = await X(() => { let n = 0, hid = 0; viewmodel.traverse(o => { if (o.material === P76_RTEX.leaf) n++; if (o.userData.p76r && o.userData.p76r.ring && !o.visible) hid++; }); const opts = SCHEMA.GAMEPLAY.find(r => r.k === 'reticle').opts().map(o => o[1]); return { n, hid, opts }; });
  check('reticle', rt.n >= 1 && rt.hid >= 1, rt);
  await X(() => { const d = document.createElement('div'); d.id = 'p76RetShow'; d.style.cssText = 'position:fixed;left:40px;top:120px;z-index:500;display:flex;gap:14px;background:#0a0c0a;padding:16px;border:1px solid #7dff9a';
    for (const [k, n] of P76_RET) { const c = document.createElement('div'); c.style.cssText = 'text-align:center;color:#cfe;font:600 11px sans-serif'; if (k === 'dot') { c.innerHTML = '<div style="width:96px;height:96px;display:flex;align-items:center;justify-content:center;background:#111"><i style="width:10px;height:10px;border-radius:50%;background:#ff3a26;box-shadow:0 0 8px #ff3a26"></i></div>'; } else { const im = p76RetTex(k).map.image; im.style.cssText = 'width:96px;height:96px;background:#111;display:block'; c.appendChild(im); } c.insertAdjacentHTML('beforeend', '<div>' + n + '</div>'); d.appendChild(c); }
    document.body.appendChild(d); });
  await shot('reticles'); await X(() => { document.getElementById('p76RetShow').remove(); S.reticle = 'dot'; PROG.pres = window.__p76pres; tick(1 / 60); });
  // 35 gun story + 38 milestone
  const gs = await X(() => { const gun = WEAPONS[G.cur].def.id; grindKill(false, 72, false); const st = PROG.gst[gun]; const k0 = grindStat(gun).k; grindStat(gun).k = 1000; const got = p76CheckUnlocks(false); grindStat(gun).k = k0; return { ls: st.ls, bs: st.bs, got, html: /THE STORY/.test(p76Stories()) }; });
  check('gun story + milestone charms', gs.ls >= 72 && gs.bs >= 1 && gs.got.includes('p76_ch1000') && gs.got.includes('p76_ch500') && gs.html, gs);
  // 37 token
  const tk = await X(() => { PROG.xpTok = 1; PROG.xpOn = 0; const used = p76UseTok(); const g = progMatchXP(1); return { used, left: PROG.xpTok, rows: g.rows.map(r => r[0]) }; });
  check('2x xp token + bounty xp', tk.used && tk.left === 0 && tk.rows.includes('2X XP TOKEN') && tk.rows.includes('BOUNTIES'), tk);
  // 31 ribbons
  const rb = await X(() => { M.me.kills = 12; M.me.deaths = 0; MS.heads = 9; MS.bestStreak = 8; MS.longest = 64; M.me.score = 99999; M.teamScore[M.myTeam] = 999; endMatch(M.myTeam); return { got: P76B.got, rib: PROG.rib, tot: PROG.ribTot }; });
  check('ribbons', rb.got.includes('win') && rb.got.includes('flaw') && rb.got.includes('hs') && rb.got.includes('bty') && rb.got.length >= 6, rb);
  await p.waitForTimeout(4000);
  const rr2 = await X(() => { showResults(M.myTeam, 1); try { ES_TAB('prog'); } catch (e) {} const b = document.getElementById('p76Rib'); return { box: !!b && b.offsetHeight > 0, n: b ? b.querySelectorAll('.p76r').length : 0 }; });
  check('ribbons on results', rr2.box && rr2.n >= 6, rr2); await shot('ribbons_results');
  // 33 mastery cards + 34 ranked season
  const mc = await X(() => { const guns = ARMORY.slice(0, 5).map(d => d.id); for (const g of guns) PROG.owned[grindKey('g_gold', g)] = 1; const got = p76CheckUnlocks(false); const rk = p76RankSeason(3200); for (const g of guns) delete PROG.owned[grindKey('g_gold', g)]; return { got, rk, own: !!PROG.owned.bn_p76g }; });
  check('mastery card + ranked season cards', mc.own && mc.rk.length === 3, mc);
  // career tabs
  const ct = await X(() => { leaveGame(); showScreen('career'); statTab = 'RIBBONS'; renderStats(); const a = document.getElementById('stBody').querySelectorAll('.p76r').length; return { a, tab: !!document.querySelector('[data-st="GUN STORIES"]') }; });
  check('career ribbons tab', ct.a === 12 && ct.tab, ct); await shot('career_ribbons');
  await X(() => { statTab = 'GUN STORIES'; renderStats(); }); await shot('career_stories');
  // lobby: board, tokens, animated card
  const lb = await X(() => { PROG.banner = 'bn_p76g'; PROG.xpTok = 2; PROG.xpOn = 0; BRLOB.on = false; LOBBY.mode = 'tdm'; showScreen('lobby'); renderLobby(); const b = document.getElementById('p76Board'); return { board: !!b && b.querySelectorAll('.p76bl div').length, anim: !!document.querySelector('.p76anim') }; });
  check('lobby board + animated card', lb.board === 5 && lb.anim, lb); await shot('lobby_board');
  await X(() => { PROG.banner = null; delete PROG.owned.bn_p76g; for (let i = 1; i < 6; i++) delete PROG.owned['bn_p76r' + i]; delete PROG.p76rk; saveProg(); });
  console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'ALL OK');
  if (bad.length) process.exitCode = 1;
};
