// 1.2.162 polish (items 1-20): polish163-166. SHOTS=dir saves pictures.
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [], errs = []; p.on('pageerror', e => errs.push(String(e)));
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'p162_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { try { localStorage.removeItem('ashfall.seen.v1'); } catch (e) {} for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  // 13 NEW dots on the TV
  await p.evaluate(() => { const A = window.__A; A.showScreen('menu'); });
  await p.waitForTimeout(2500);
  const dots = await X(() => { P11.seen = {}; try { mdList(); MD.sig = ''; mdList(); } catch (e) {} return document.querySelectorAll('#mdList .p11new').length; });
  console.log('tv dots', dots); if (!(dots >= 1)) bad.push('no NEW dots on the TV (' + dots + ')');
  await shot('tvnew');
  // 15 settings FPS estimate + ? + NEW
  const set = await X(() => { P11.fps = { high: { fps: 72, n: 400, cost: p11Cost(), q: 'high' } }; showScreen('settings'); curTab = 'VIDEO'; renderSettings(); const f = document.getElementById('p11Fps'); const q = document.querySelectorAll('#setBody .p11q').length; curTab = 'GAMEPLAY'; renderSettings(); const nt = document.querySelectorAll('#setBody .p11nt').length; curTab = 'VIDEO'; renderSettings(); return { f: f && f.textContent, q, nt }; });
  console.log('settings', JSON.stringify(set)); if (!set.f || !/~\d+/.test(set.f)) bad.push('no FPS estimate'); if (!(set.nt >= 2)) bad.push('NEW settings tags ' + set.nt);
  await shot('settings');
  // 14 + 19 lobby: ready ticks, pre-warm
  await p.evaluate(() => { const A = window.__A; A.showScreen('menu'); try { document.querySelector('.cod-tile.primary').click(); } catch (e) {} });
  let lob = null; for (let i = 0; i < 40; i++) { await p.waitForTimeout(500); lob = await X(() => ({ scr: curScreen, rd: document.querySelectorAll('.lr-tag .p11rd').length, warm: P12.warmQ, q: THUMB.q.length })); if (lob.rd && lob.warm) break; }
  console.log('lobby', JSON.stringify(lob)); if (lob.scr !== 'lobby') bad.push('lobby not open ' + lob.scr); else { if (!lob.rd) bad.push('no ready ticks'); if (!lob.warm) bad.push('no lobby pre-warm'); }
  await shot('lobby');
  // a match with markers (hardpoint)
  await p.evaluate(() => { const A = window.__A; try { A.leaveGame(); } catch (e) {} A.startMatch('hp', { score: 50, time: 5, perTeam: 3, players: 6, custom: true }); });
  for (let i = 0; i < 120; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; }
  await p.waitForTimeout(1500);
  // 1 hit sounds by zone
  const hs = await X(() => { const r = []; for (const z of ['arm', 'chest', 'stomach']) { P9.zone = ''; P9.arm = false; gbZoneMul(WEAPONS[G.cur], { zone: z }); sfx.hit(false); r.push(P9.lastSnd); } P9.zone = ''; gbZoneMul(WEAPONS[G.cur], { zone: 'chest', enemy: { armor: 50 } }); sfx.hit(false); r.push(P9.lastSnd); sfx.hit(true); r.push(P9.lastSnd); return r; });
  console.log('hit sounds', hs); if (hs.join() !== 'limb,upper,lower,armor,head') bad.push('hit sounds ' + hs);
  // 2 + 3 low ammo, reload bar, cancel
  await X(() => { const w = WEAPONS[G.cur]; w.ammo = 1; w.reserve = 60; });
  await p.waitForTimeout(800);
  const low = await p.evaluate(() => document.body.classList.contains('p9low'));
  await X(() => { startReload(); });
  await p.waitForTimeout(400);
  const rl = await p.evaluate(() => document.getElementById('p9Rl').classList.contains('on'));
  await shot('reload');
  await X(() => { switchWeapon(G.cur === 0 ? 1 : 0); });
  let rc = false; for (let i = 0; i < 20 && !rc; i++) { await p.waitForTimeout(150); rc = await p.evaluate(() => document.getElementById('p9Rc').classList.contains('on')); }
  const sw = await X(() => P12.lastSwap);
  console.log('low', low, 'reload bar', rl, 'cancel', rc, 'swap', JSON.stringify(sw));
  if (!low) bad.push('no low ammo pulse'); if (!rl) bad.push('no reload bar'); if (!rc) bad.push('no RELOAD CANCELLED'); if (!sw || !sw.cat) bad.push('swap feel not applied');
  // 4 crosshair over an enemy
  const ch = await X(async () => {
    const e = enemies.find(e => e.entry && !isFriend(e)); if (!e) return 'no enemy';
    let got = ''; for (let i = 0; i < 40 && !got; i++) { const f = new THREE.Vector3(); camera.getWorldDirection(f); e.group.position.set(camera.position.x + f.x * 2.6, e.group.position.y, camera.position.z + f.z * 2.6); e.spawnProt = 9; await new Promise(r => setTimeout(r, 120)); if ($('cross').classList.contains('p9en')) got = 'en'; }
    return got || 'none';
  });
  console.log('crosshair', ch); if (ch !== 'en') bad.push('crosshair not red over an enemy: ' + ch);
  await shot('cross');
  // 5 footstep markers
  const st = await X(() => { S.stepMarks = true; const e = enemies.find(e => e.entry && !isFriend(e)); const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); e.group.position.set(P.x + fx * 6, e.group.position.y, P.z + fz * 6); P9.lastPos.set(e, { x: e.group.position.x - 0.2, z: e.group.position.z }); p9StepTick(1 / 30); const n = P9.steps.length; return n; });
  console.log('steps', st); if (!(st >= 1)) bad.push('no footstep marker for an enemy running behind');
  await shot('steps');
  await X(() => { S.stepMarks = false; });
  // 8 + 9 radar + marker arrows
  const mk = await X(() => { if (M.hp) M.hp.wait = 0; drawRadar(); updateMarkers(); return { a: document.querySelectorAll('#marks .p10a').length, e: document.querySelectorAll('#marks .mk.p10e').length }; });
  console.log('markers', JSON.stringify(mk)); if (!(mk.a >= 1)) bad.push('no marker arrows');
  // 10 TAB
  const tb = await X(() => { setScoreboard(true); const b = document.querySelector('#board .p10x'); return b ? b.textContent : ''; });
  console.log('tab', tb); if (!/YOUR RANK/.test(tb)) bad.push('TAB extras missing');
  await p.keyboard.down('Tab'); await shot('tab'); await p.keyboard.up('Tab');
  await X(() => { setScoreboard(false); });
  // 11 match point + clock
  await X(() => { M.teamScore[M.myTeam] = M.cfg.score - 1; M.t = M.cfg.time * 60 - 20; });
  await p.waitForTimeout(1500);
  const mp = await X(() => ({ mp: !!P10.mp[M.myTeam], low: $('ttClock') && $('ttClock').classList.contains('p10low'), ban: document.getElementById('banner') && document.getElementById('banner').textContent }));
  console.log('match point', JSON.stringify(mp)); if (!mp.mp) bad.push('no match point'); if (!mp.low) bad.push('clock not red under 30 s');
  await shot('matchpoint');
  await X(() => { M.teamScore[M.myTeam] = 0; M.t = 20; });
  // 18 bots still fight (run a bit) + 20 crash guard
  const cg = await X(() => { const f = cgWrap('zzTest', () => { throw new Error('boom'); }); f(); f(); f(); f(); return { off: !!CG.off.zzTest, n: CG.n.zzTest, rep: /CRASH GUARD/.test(lnReport()), wrapped: P_GUARD.filter(n => { try { return String(eval(n)).includes('CG.off'); } catch (e) { return false; } }).length }; });
  console.log('guard', JSON.stringify(cg)); if (!cg.off || cg.n !== 3 || !cg.rep || cg.wrapped < 10) bad.push('crash guard ' + JSON.stringify(cg));
  await X(() => { delete CG.off.zzTest; CG.log.length = 0; });
  // 6 + 7 death: killcam frame + respawn screen + class switch
  await X(() => { G.spawnProt = 0; const e = enemies.find(e => e.entry && !isFriend(e)); e.spawnProt = 0; G.killer = e; hurtPlayer(9999, e.group.position.x, e.group.position.z); });
  let rs = null; for (let i = 0; i < 40; i++) { await p.waitForTimeout(250); rs = await X(() => ({ st: G.state, on: document.getElementById('p9Rs') && document.getElementById('p9Rs').classList.contains('on'), kf: document.getElementById('p9Kf') && document.getElementById('p9Kf').style.display })); if (rs.on && rs.kf === 'block') break; }
  console.log('death', JSON.stringify(rs)); if (!rs.on) bad.push('no respawn screen');
  await shot('killcam');
  const c0 = await X(() => ACTIVE_CLASS); await p.keyboard.press(c0 === 1 ? 'Digit3' : 'Digit2');
  const c1 = await X(() => ACTIVE_CLASS); console.log('class', c0, '->', c1); if (c1 === c0) bad.push('class did not switch while dead');
  for (let i = 0; i < 240; i++) { await p.waitForTimeout(250); if (await p.evaluate(() => window.__A.G.state === "playing")) break; }
  const after = await X(() => ({ st: G.state, rs: document.getElementById('p9Rs').classList.contains('on'), bots: P12 }));
  console.log('respawned', JSON.stringify(after)); if (after.st !== 'playing' || after.rs) bad.push('respawn screen stuck ' + JSON.stringify(after));
  // 12 level up
  await X(() => { showScreen('results'); p11LevelUp({ from: 23, to: 24, t: 123, dz: 500, items: [] }); });
  await p.waitForTimeout(700);
  const lv = await p.evaluate(() => !!document.getElementById('p11Lv'));
  await shot('levelup');
  await p.keyboard.press('KeyK'); let lv2 = true;
  for (let i = 0; i < 40 && lv2; i++) { await p.waitForTimeout(250); lv2 = await p.evaluate(() => !!document.getElementById('p11Lv')); }
  console.log('level up', lv, 'closed', !lv2); if (!lv) bad.push('no LEVEL UP card'); if (lv2) bad.push('LEVEL UP card did not close');
  if (errs.length) bad.push('errors ' + errs.slice(0, 3).join(' | '));
  return bad.length ? 'FAIL ' + bad.join(' ; ') : 'PASS';
};
