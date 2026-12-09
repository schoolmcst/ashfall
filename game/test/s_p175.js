// 1.2.173 items 1-22 of the owner's third 50: online/social (p175a), gun play (p175b), bots (p175c). SHOTS=dir pictures p175_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [];
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'p175_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const wait = async () => { for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; } await p.waitForTimeout(800); };
  const startMatch = async (mode, cfg) => { await p.evaluate(([m, c]) => window.GS_EV('((m, c) => { try { leaveGame(); } catch (e) {} startMatch(m, c); })')(m, c), [mode, cfg]); await wait(); await p.waitForTimeout(3500); };
  const prep = () => X(() => { if (G.state !== 'playing') { try { respawnPlayer(); } catch (e) {} G.state = 'playing'; } G.spawnProt = 0; G.health = 100; G.meleeT = 0; G.swapT = 0; G.throwT = 0; for (const e of enemies) e.spawnProt = 0; try { P73.ev = null; P73.evDone = true; } catch (e) {} });
  const check = (name, ok, v) => { console.log(name, JSON.stringify(v)); if (!ok) bad.push(name); };
  const map = process.env.MAP || 'town';
  const gun = async (id, sets) => X(([id, sets]) => { ATTS[id] = sets; const d = ARM[id], pri = d.cat !== 'pi'; equipClass({ p: pri ? id : 'marc', s: pri ? 'sidearm' : id, e: 'frag', k: 'none' }); if (!pri) switchWeapon(1); G.swapT = 0; return WEAPONS[G.cur].def.id; }, [id, sets]);

  // 2 emblem editor
  const em = await X(() => { p75EmbOpen(); document.querySelector('#p75Emb [data-e="leaf"]').click(); const n = [...document.querySelectorAll('#p75Emb .gd i')].filter(i => i.style.background && i.style.background !== 'rgb(5, 8, 5)').length; return { n }; });
  check('emblem editor', em.n > 60, em); await shot('emblem');
  const es = await X(() => { document.querySelector('#p75Emb [data-e="save"]').click(); const pk = p75EmbPack(PROG.emb), back = p75EmbUnpack(pk); return { saved: !!PROG.emb, len: pk && pk.length, same: back && back.p === PROG.emb.p, url: (p75EmbUrl(PROG.emb) || '').length, card: playerCard({}).includes('p75emb') }; });
  check('emblem save + pack', es.saved && es.same && es.url > 100 && es.card, es);
  // 1 + 7 social board, feed
  const so = await X(() => { P75.lfm = 0; P75.lfn = 3; p75Lf('post'); p75FeedAdd('reached LEVEL 50'); const c = socMyCard(); showScreen('leaderboard'); try { lbTab('friends'); } catch (e) {} const h = p75SocialExtra(); return { lf: c.lf, af: (c.af || []).length, eb: !!c.eb, board: h.includes('LOOKING FOR CREW'), feed: h.includes('FRIEND ACTIVITY') }; });
  check('looking for crew + activity', so.lf && so.lf[1] === 3 && so.af > 0 && so.eb && so.board, so);
  await X(() => { const d = document.createElement('div'); d.id = 'p75Show'; d.style.cssText = 'position:fixed;left:40px;top:120px;width:560px;z-index:400;background:#0a120c;padding:12px'; d.innerHTML = p75SocialExtra(); document.body.appendChild(d); });
  await shot('social'); await X(() => { document.getElementById('p75Show').remove(); p75Lf('off'); });
  // 3 challenge toast
  const ch = await X(() => { p75ChallengeToast('ABC123', 'BUDZ', 'duelabc1'); const t = document.body.innerText.includes('BUDZ'); return t; });
  check('challenge toast', ch, ch); await shot('challenge');

  // ---- match: B gun play + C bots
  await startMatch('tdm', { score: 999, time: 10, perTeam: 4, players: 8, custom: true, map, rules: { realism: true, bmix: 'rising' } });
  // 22 rising bot skills
  const sk = await X(() => enemies.filter(e => e.entry && !e.net).map(e => +(e.acc || 0).toFixed(2)));
  check('bot skills rising', new Set(sk).size >= 3, sk);
  // 15 realism: hidden ammo, jam + clear
  const re = await X(() => { G.state = 'playing'; tick(1 / 60); const hid = document.body.classList.contains('p75real'); P75B.jam = true; const w = WEAPONS[G.cur], a0 = w.mag; G.fireCd = 0; shoot(); const blocked = w.mag === a0; startReload(); return { hid, blocked, cleared: !P75B.jam }; });
  check('realism rule', re.hid && re.blocked && re.cleared, re); await shot('realism');
  // 9 underbarrel launcher
  await gun('marc', { underbarrel: 'ugl' });
  const ug = await X(() => { const n0 = grenadesInFlight.length, u0 = P75B.ugl; P75B.uglT = 0; p75UglFire(); return { fired: grenadesInFlight.length - n0, left: P75B.ugl, u0 }; });
  check('underbarrel launcher', ug.fired === 1 && ug.left === ug.u0 - 1, ug); await X(() => tick(1 / 60)); await shot('ugl');
  // 11 bayonet
  await prep();
  await gun('marc', { muzzle: 'bayonet' });
  const by = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); e.spawnProt = 0; e.hp = 100; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); e.group.position.set(P.x + fx * 3.1, P.y, P.z + fz * 3.1); G.meleeT = 0; melee(); return new Promise(r => setTimeout(() => r({ hp: e.hp, cd: +G.meleeT.toFixed(2) }), 400)); });
  check('bayonet reach', by.hp < 100, by); await shot('bayonet');
  // 12 dragon's breath
  await gun('breacher', { ammo: 'dragon' });
  const dr = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); e.spawnProt = 0; e.hp = 400; P75B.inShoot = true; damageEnemy(e, 10, false, new THREE.Vector3(0, 0, -1), false, 'player'); P75B.inShoot = false; const h0 = e.hp; for (let i = 0; i < 40; i++) p75BurnTick(1 / 20); return { burn: h0 - e.hp, t: e.p75burnT }; });
  check("dragon's breath burn", dr.burn > 10, dr);
  // 8 akimbo
  await gun('sidearm', { underbarrel: 'akimbo' });
  const ak = await X(() => { const w = WEAPONS[G.cur], plain = computeStats(ARM.sidearm, null, true); const twin = gunObjs[G.cur].getObjectByName('p75akimbo'); return { mag: w.magSize || w.stats && w.stats.mag, plainMag: plain.mag, twin: !!twin }; });
  check('akimbo', ak.twin, ak); await X(() => { tick(1 / 60); }); await shot('akimbo');
  // 13 riot shield
  await prep();
  await gun('marc', {});
  const rs = await X(() => { p75RiotUp(); const h0 = G.health; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); hurtPlayer(30, P.x + fx * 10, P.z + fz * 10, false); const front = G.health === h0; hurtPlayer(10, P.x - fx * 10, P.z - fz * 10, false); const back = G.health < h0; const fire = isFiring(); return { front, back, fire, hp: P75B.riot && P75B.riot.hp, speed: p75Speed() }; });
  check('riot shield', rs.front && rs.back && !rs.fire && rs.hp === 570 && rs.speed < 1, rs); await X(() => { G.health = 100; tick(1 / 60); }); await shot('riot');
  const bs = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); e.spawnProt = 0; e.hp = 100; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); e.group.position.set(P.x + fx * 1.6, P.y, P.z + fz * 1.6); const n = P75B.bashes || 0; p75Bash(); return new Promise(r => setTimeout(() => r({ n: (P75B.bashes || 0) - n, hp: e.hp }), 300)); });
  check('shield bash', bs.n === 1 && bs.hp < 100, bs); await X(() => p75RiotDown(false));
  // 14 tactical sprint
  const ts = await X(() => { P75B.tac = 0; P75B.tacCd = 0; window.P75_TAC(); return { on: P75B.tac > 0, k: p75Speed() }; }); check('tactical sprint', ts.on && ts.k > 1.2, ts); await X(() => { P75B.tac = 0; });
  // 10 laser gives you away
  await gun('marc', { underbarrel: 'laser' });
  const ls = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); e.tgt = null; e.lkp = null; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); e.group.position.set(P.x + fx * 15, P.y, P.z + fz * 15); G.ads = 0; P.pitch = 0; P75B.laserT = 0; p75LaserTick(0.1); return { laser: !!WEAPONS[G.cur].laser, seen: !!e.lkp }; });
  check('laser beam seen', ls.laser && ls.seen, ls);
  // 16 smoke
  const sm = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); const n = grenadesInFlight.length; p75BotSmoke(e, { x: e.group.position.x + 8, y: 0, z: e.group.position.z }); const g = grenadesInFlight[grenadesInFlight.length - 1]; return { n: grenadesInFlight.length - n, kind: g && g.kind, by: !!(g && g.by) }; });
  check('bot smoke', sm.n === 1 && sm.kind === 'hotbox' && sm.by, sm);
  // 17 flank
  await prep();
  const fl = await X(() => { const foes = enemies.filter(x => x.entry && !x.net && !isFriend(x) && x.hp > 0); const a = foes[0], b = foes[1]; a.buddy = b; b.buddy = a; const L = { x: P.x, z: P.z, y: P.y }; for (const e of [a, b]) { e.tgt = null; e.lkp = Object.assign({}, L); e.lkpT = M.t; e.p75flankT = 0; } const n = P75C.flanks; const rr = Math.random; Math.random = () => 0.01; try { for (let i = 0; i < 6 && P75C.flanks === n; i++) { P75C.t = 0; updateBots(1 / 60); a.tgt = null; b.tgt = null; a.lkpT = b.lkpT = M.t; } } finally { Math.random = rr; } return { n: P75C.flanks - n, hold: a.p75holdT > M.t || b.p75holdT > M.t, flank: !!(a.p75flank || b.p75flank) }; });
  check('buddy flank', fl.n >= 1 && fl.hold && fl.flank, fl);
  // 18 overheard callouts
  const oc = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); e.group.position.set(P.x + fx * 8, P.y, P.z + fz * 8); e.reloadT = 1.5; e._p75rl = 0; const n = P75C.heard; const rr = Math.random; Math.random = () => 0.1; try { updateBots(1 / 60); } finally { Math.random = rr; } return P75C.heard - n; });
  check('overheard reload', oc >= 1, oc);
  // 20 throw-back
  const tb = await X(() => { window.P75_TB = 1; const e = enemies.find(x => x.entry && !x.net && !isFriend(x) && x.hp > 0); const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); e.group.position.set(P.x + fx * 12, P.y, P.z + fz * 12); const m = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial()); m.position.set(e.group.position.x + 1, e.group.position.y + 0.1, e.group.position.z); scene.add(m); const g = { m, grav: 13, vx: 0, vy: 0, vz: 0, fuse: 2.5, spin: 0, kind: 'frag' }; grenadesInFlight.push(g); const n = P75C.tb; P75C.t = 1; updateBots(1 / 60); window.P75_TB = undefined; return { n: P75C.tb - n, by: !!g.by, toward: (g.vx * (P.x - e.group.position.x) + g.vz * (P.z - e.group.position.z)) > 0 }; });
  check('grenade throw-back', tb.n === 1 && tb.by && tb.toward, tb); await shot('throwback');
  // 19 nemesis
  const nm = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); P75C.nem = {}; for (let i = 0; i < 3; i++) { P75C.nem[e.entry.name] = (P75C.nem[e.entry.name] || 0) + 1; } e.entry.p75nem = true; const tag = nameHtml(e.entry).includes('NEMESIS'); e.spawnProt = 0; const s0 = G.score; damageEnemy(e, 9999, false, new THREE.Vector3(0, 0, -1), false, 'player'); return { tag, paid: G.score - s0, cleared: !e.entry.p75nem, n: P75C.nemKills }; });
  check('nemesis', nm.tag && nm.cleared && nm.n === 1 && nm.paid >= 250, nm);

  // 21 objectives: dom flag lost -> two nearest rotate
  await startMatch('dom', { score: 999, time: 10, perTeam: 4, players: 8, custom: true, map });
  const ob = await X(() => { const pt = M.dom.pts[0]; const lose = 1 - M.myTeam; P75C.domOwn = M.dom.pts.map(p => p.own); P75C.domOwn[0] = lose; pt.own = M.myTeam; updateBots(1 / 60); const L = P75C.lost[lose]; const bots = enemies.filter(e => e.entry && !e.net && e.team === lose && e.hp > 0); bots.forEach(e => { e.tgt = null; e.goalT = 0; e.p75rot = 0; }); for (const e of bots) botGoal(e, []); return { lost: !!L, rot: bots.filter(e => e.p75rot > 0).length }; });
  check('rotate to lost flag', ob.lost && ob.rot === 2, ob);

  // 4 commends + results
  const cm = await X(() => { showResults(0, 1); const box = document.getElementById('p75Cm'); const b = box && box.querySelector('[data-p75cm="s"]'); if (b) b.click(); return { box: !!box, rows: box ? box.querySelectorAll('.r').length : 0, done: Object.keys(P75.cmDone).length }; });
  check('commends on results', cm.box && cm.rows > 0 && cm.done > 0, cm); await shot('commend');
  // 22 bot skills rule rows in custom match
  const ru = await X(() => { const R = { bmix: 'custom' }, rows = []; rulesRows(rows, R); return rows.filter(r => /^BOT \d/.test(r.name)).length; });
  check('custom bot skill rows', ru === 8, ru);

  await X(() => { try { leaveGame(); } catch (e) {} PROG.emb = null; saveProg(); });
  console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'ALL OK');
  if (bad.length) process.exitCode = 1;
};
