// 1.2.171 items 1-22 of the owner's 50: online (p172a), gun play (p172b), bots (p172c). SHOTS=dir pictures p172_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [];
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'p172_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const startMatch = async (mode, cfg) => {
    await p.evaluate(([m, c]) => { const A = window.__A; try { A.leaveGame(); } catch (e) {} A.startMatch(m, c); }, [mode, cfg]);
    for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; }
    await p.waitForTimeout(800);
  };
  const check = (name, ok, v) => { console.log(name, JSON.stringify(v)); if (!ok) bad.push(name); };
  const map = process.env.MAP || 'town';

  // ---- A: menus
  const pa = await X(() => {
    const app = NET.app; NET.app = true; localStorage.setItem('ashfall.playagain', JSON.stringify({ s: 'test-slot', m: Object.keys(MODES).find(k => MODES[k].online), at: Date.now() }));
    toMenu(); p72PaTile(); MD.sig = ''; const rows = mdRows().map(r => r.lab); const t = !!document.getElementById('paTile'); NET.app = app; return { t, rows, items: MD_ITEMS.map(x => x[1]) };
  });
  check('play again tile', pa.t && pa.rows.includes('PLAY AGAIN') && pa.items.includes('REJOIN MATCH'), pa);
  await p.waitForTimeout(1200); await shot('tv_playagain');
  await X(() => { localStorage.removeItem('ashfall.playagain'); p72PaTile(); });
  await X(() => p72FriendToast({ n: 'BUDLIGHT', c: 'ABCDEF', d: 'IN A LOBBY' }));
  check('friend toast', await X(() => !!document.querySelector('.p72t')), 1); await shot('friend'); await X(() => { for (const t of document.querySelectorAll('.p72t')) t.remove(); });
  const tg = await X(() => nameHtml({ name: 'Kush', tag: 'WEED', team: 1 })); check('crew tag colour', /p72tag/.test(tg), tg);

  await startMatch('tdm', { score: 999, time: 10, perTeam: 4, players: 8, custom: true, map });
  // 4 mid-match card + 5 mute (pretend online for a moment)
  const mid = await X(() => {
    const on = M.online, ts = NET.teamSet; M.online = true; NET.teamSet = true; M.teamScore = [12, 18]; P72.midShown = ''; p72MidCheck();
    const html = (document.getElementById('p72Mid') || {}).innerHTML || '';
    const en = Object.assign({}, M.entries.find(x => !x.isPlayer), { bot: null, botLabel: null, netPeer: null }); const row = p6RowTags(en);
    M.online = on; NET.teamSet = ts; M.teamScore = [0, 0]; return { mid: /IN PROGRESS/.test(html), mute: /data-p72mute/.test(row) };
  });
  check('mid card + mute button', mid.mid && mid.mute, mid); await shot('midcard');
  const mu = await X(() => { const n = 'TESTNAME'; p72Mute(n, true); const a = CHAT.muted.has(n) && VOICE.muted.has(n); p72Mute(n, false); return a && !CHAT.muted.has(n); }); check('mute lists', mu, mu);

  // ---- B
  // 8 lean
  const ln = await X(() => { G.spawnProt = 0; const f = () => { for (let i = 0; i < 30; i++) updatePlayer(1 / 60); return { x: camera.position.x - P.x, z: camera.position.z - P.z, roll: camera.rotation.z }; };
    const a = f(); keys[bind('lean')] = true; const b = f(); keys[bind('lean')] = false; const c = f(); return { off: Math.hypot(b.x - a.x, b.z - a.z), roll: b.roll, back: Math.hypot(c.x - a.x, c.z - a.z) }; });
  check('lean', ln.off > 0.1 && ln.back < 0.03, ln);
  await X(() => { keys[bind('lean')] = true; }); await p.waitForTimeout(1500); await shot('lean'); await X(() => { keys[bind('lean')] = false; });
  // 9 zoom sens
  const zm = await X(() => { P72B.zk = 1; const a = adsSensMul(); P72B.zk = 1.8; const b = adsSensMul(); P72B.zk = 1; return a / b; }); check('zoom sens', Math.abs(zm - 1.8) < 0.01, zm);
  // 10 cook
  const ck = await X(() => { G.equip = 'frag'; G.grenades = 3; G.throwT = 0; G.nadeHold = G.time - 1.3; nadeHold(false); const g = grenadesInFlight[grenadesInFlight.length - 1]; return g ? g.fuse : null; });
  check('cook', ck !== null && Math.abs(ck - 1.2) < 0.05, ck);
  await X(() => { G.grenades = 3; G.nadeHold = G.time - 1.0; }); await p.waitForTimeout(250); await shot('cook'); await X(() => { G.nadeHold = null; });
  // 11 lunge
  await X(() => { for (const e of enemies) e.spawnProt = 0; try { P73.ev = null; P73.evDone = true; } catch (er) {} });
  const lu = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x)); const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); e.group.position.set(P.x + fx * 3.6, P.y, P.z + fz * 3.6); e.goal = null; G.meleeT = 0; G.swapT = 0; G.throwT = 0;
    const x0 = P.x, z0 = P.z; melee(); const L = !!P72B.lunge; for (let i = 0; i < 12; i++) updatePlayer(1 / 60); return { L, moved: Math.hypot(P.x - x0, P.z - z0) }; });
  check('lunge', lu.L && lu.moved > 0.8, lu);
  // 12 ammo box from a kill
  await X(() => { for (const e of enemies) e.spawnProt = 0; try { P73.ev = null; P73.evDone = true; } catch (er) {} });
  await p.waitForTimeout(400);
  const am = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); const n0 = P72B.boxes.length; damageEnemy(e, 9999, false, new THREE.Vector3(0, 0, -1), false, 'player'); const n1 = P72B.boxes.length; if (!n1) return { n0, n1 };
    const b = P72B.boxes[n1 - 1]; const w = WEAPONS[G.cur]; w.reserve = 0; P.x = b.g.position.x; P.z = b.g.position.z; P.y = b.g.position.y; G.state = 'playing'; p72BoxTick(0.016); return { n0, n1, res: w.reserve, left: P72B.boxes.length }; });
  check('ammo box', am.n1 > am.n0 && am.res > 0, am);
  // 13 fall
  const fl = await X(() => { G.health = 100; G.spawnProt = 0; P72B.lastFall = null; P.y += 9; P.vy = 0; P.onGround = false; for (let i = 0; i < 120 && !P72B.lastFall; i++) updatePlayer(1 / 60); return P72B.lastFall && { d: +P72B.lastFall.drop.toFixed(1), dmg: Math.round(P72B.lastFall.dmg), hp: Math.round(G.health) }; });
  check('fall damage', fl && fl.dmg > 0 && fl.hp < 100, fl); await X(() => { G.health = 100; });
  // 14 flash shapes
  const fs = await X(() => ['comp', 'brake', 'hider', 'choke'].every(k => p72FlashTex(k) && p72FlashTex(k).isTexture)); check('flash textures', fs, fs);
  if (out) { await X(() => { const u = gunObjs[G.cur].userData; u.flash.material.map = p72FlashTex('comp'); u.flash.visible = true; u.flash.scale.set(0.5, 0.5, 1); u.flash.material.rotation = 0; G.flashT = 9; }); await p.waitForTimeout(300); await shot('flash_comp'); await X(() => { const u = gunObjs[G.cur].userData; u.flash.visible = false; G.flashT = 0; u.flash.material.map = u.flash.userData.p72o || u.flash.material.map; }); }
  // 15 ricochet
  const rc = await X(() => { const r0 = P72B.rics || 0; const n = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion); const obj = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), MAT.metal); obj.updateMatrixWorld();
    P72B.inShoot = true; for (let i = 0; i < 12; i++) hitEffects({ object: obj, point: camera.position.clone().add(new THREE.Vector3(0, 0, -5).applyQuaternion(camera.quaternion)), face: { normal: n } }, false); P72B.inShoot = false; return (P72B.rics || 0) - r0; });
  check('ricochet', rc > 0, rc);

  // ---- C
  await X(() => { for (const e of enemies) e.spawnProt = 0; try { P73.ev = null; P73.evDone = true; } catch (er) {} });
  const bo = await X(() => { p72Pair(); const pairs = enemies.filter(e => e.buddy).length; const e = enemies.find(x => x.buddy && x.hp > 0 && x.buddy.hp > 0 && !isFriend(x)); if (!e) return { pairs };
    const b = e.buddy; b.tgt = null; damageEnemy(e, 9999, false, new THREE.Vector3(0, 0, -1), false, 'player'); return { pairs, trade: b.lkpWho === 'P' }; });
  check('buddy trade', bo.pairs >= 2 && bo.trade, bo);
  const ua = await X(() => { M.teamScore = [M.myTeam === 0 ? 10 : 0, M.myTeam === 0 ? 0 : 10]; P72C.uavT = 0; P72C.uavOn = 0; p72UavTick(0.016); return { on: P72C.uavOn, el: !!document.getElementById('p72Uav') }; });
  check('enemy uav', ua.on > 0 && ua.el, ua); await shot('uav'); await X(() => { P72C.uavOn = 0.01; p72UavTick(0.02); M.teamScore = [0, 0]; });
  await X(() => { for (const e of enemies) e.spawnProt = 0; try { P73.ev = null; P73.evDone = true; } catch (er) {} });
  const st = await X(() => { P.vx = 8; P.vz = 0; P.onGround = true; P72C.stepT = 0; P72C.lastStep = 0; p72StepTick(0.5); const a = P72C.lastStep; keys[bind('crouch')] = true; P72C.stepT = 0; P72C.lastStep = 0; p72StepTick(0.5); keys[bind('crouch')] = false; return [a, P72C.lastStep]; });
  check('footsteps heard', st[0] === 16 && st[1] === 0, st);
  const ta = await X(() => { const r = Math.random; Math.random = () => 0.1; const e = enemies.find(x => x.entry && x.hp > 0); const a = P72C.taunts; p72Taunt(e); Math.random = r; return P72C.taunts - a; }); check('taunt', ta === 1, ta);
  await shot('taunt');
  const ad = await X(() => { const was = PROG.adapt, s = S.adaptBots; PROG.adapt = [3, 3, 3]; S.adaptBots = true; const a = matchCfg('tdm').skill; PROG.adapt = [0.2, 0.3]; const b = matchCfg('tdm').skill; PROG.adapt = was; S.adaptBots = s; return [a, b]; });
  check('adaptive', ad[0] === 'elite' && ad[1] === 'recruit', ad);
  const sn = await X(() => { S.strainNames = true; p72Names(); const a = BOT_NAMES[0]; S.strainNames = false; p72Names(); return [a, BOT_NAMES[0]]; }); check('strain names', sn[0] === 'Kush' && sn[1] === 'Ghost', sn);
  const hr = await X(() => { const e = enemies.find(x => x.entry && x.hp > 50 && !isFriend(x)); P72C.zone = { e, z: 'leg', t: performance.now() }; damageEnemy(e, 1, false, new THREE.Vector3(0, 0, -1), false, 'player'); const a = e.p72limp > 0 && e.slowT > 0;
    P72C.zone = { e, z: 'head', t: performance.now() }; damageEnemy(e, 1, true, new THREE.Vector3(0, 0, -1), false, 'player'); return { limp: a, snap: e.p72snap > 0 }; });
  check('hit reactions', hr.limp && hr.snap, hr);

  // 7 spectate views (after the bot checks: it changes the state)
  const sp = await X(() => { G.state = 'spectate'; G.specIdx = 0; G.specView = '1p'; updateSpectate(1 / 60); const m = enemies.filter(e => e.team === M.myTeam)[0]; const d1 = m ? Math.hypot(camera.position.x - m.group.position.x, camera.position.z - m.group.position.z) : -1;
    p72SpecCycle(); const f0 = camera.position.clone(); keys[bind('fwd')] = true; for (let i = 0; i < 30; i++) updateSpectate(1 / 60); keys[bind('fwd')] = false; return { d1, view: G.specView, moved: camera.position.distanceTo(f0) }; });
  check('spectate views', sp.d1 >= 0 && sp.d1 < 0.6 && sp.view === 'free' && sp.moved > 1, sp);
  await shot('spec_free'); await X(() => { G.specView = '3p'; G.state = 'playing'; });

  await X(() => { try { leaveGame(); } catch (e) {} });
  console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'ALL OK');
  if (bad.length) process.exitCode = 1;
};
