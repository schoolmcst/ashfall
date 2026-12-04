// 1.2.155: soldiers (looks, editor, faces, moves), room life (cat, channel flips, idles), the map fly-in, the gun report
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', bad = [], info = {};
  await p.setViewportSize({ width: 1600, height: 900 });
  const skip = () => p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(SKIP|LATER)/.test(b.textContent.trim())) b.click(); });
  // ---- the menu room: the cat walks, a channel flips
  await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(2500); await skip();
  await X(p, () => { RL.flipT = 0; }); await p.waitForTimeout(3000);
  info.room = await X(p, () => ({ cat: !!RL.cat, x: RL.cat && +RL.cat.x.toFixed(2), flip: !!RL.flip || RL.flipT > 5 }));
  if (!info.room.cat) bad.push('no cat'); if (!info.room.flip) bad.push('no channel flip');
  await X(p, () => { RL.cat.x = 0.9; RL.cat.z = -2.2; RL.cat.st = 'sit'; RL.cat.t = 99; RL.cat.yaw = 0.6; }); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(out, 'p155_menu_cat.png') });
  // ---- the lobby: my look, the editor, idles
  await p.evaluate(() => { const t = document.querySelector('.cod-tile.primary'); t && t.click(); }); await p.waitForTimeout(3500); await skip(); await p.waitForTimeout(2000);
  await X(p, () => { PROG.look = { b: 2, t: 4, f: 2, h: 0, s: 1, u: 4 }; }); await p.waitForTimeout(3000);
  info.lobby = await X(p, () => { const e = LR.sq[0]; return { scr: curScreen, body: e && e.bodyKey, look: e && e.look, sig: !!(e && e.lookSig) }; });
  if (!info.lobby.look || info.lobby.body !== 'heavy') bad.push('lobby soldier did not take my look ' + JSON.stringify(info.lobby));
  await X(p, () => { RL.cat.x = -1.0; RL.cat.z = -3.4; RL.cat.yaw = 1.2; }); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, 'p155_lobby_look.png') });
  await p.keyboard.press('KeyO'); await p.waitForTimeout(800);
  if (!(await p.evaluate(() => !!document.getElementById('solEd')))) bad.push('O did not open the soldier editor');
  await p.click('#solEd [data-sl="t:1"]'); await p.click('#solEd [data-sl="f:1"]'); await p.waitForTimeout(2500);
  info.edited = await X(p, () => PROG.look);
  await p.screenshot({ path: path.join(out, 'p155_lobby_editor.png') });
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  info.idle = await X(p, () => { let n = 0; for (const e of LR.sq) { e.idleT = 0; } return LR.sq.length; }); await p.waitForTimeout(2500);
  info.idles = await X(p, () => LR.sq.map(e => e.idle || (e.idleT > 3 ? 'done' : '-')));
  // ---- bots get different faces; online look round trip
  await X(p, () => { G.noRender = true; startMatch('tdm', { score: 999, time: 0, perTeam: 6, skill: 'regular', custom: true, map: 'dustwater' }); }); await p.waitForTimeout(2500);
  info.faces = await X(p, () => { const L = enemies.filter(e => e.look).map(e => JSON.stringify([e.look.t, e.look.f, e.look.h, e.look.s])); return { bots: L.length, unique: new Set(L).size }; });
  if (info.faces.bots < 6 || info.faces.unique < 4) bad.push('bots look alike ' + JSON.stringify(info.faces));
  info.net = await X(p, () => { const so = solNetLook(), e = makeEnemy('rifleman', 0, 0); solNetApply(e, so); scene.remove(e.group); return [so, e.look]; });
  // moves: sprint carry and swap change the gun's angle
  info.moves = await X(p, () => { const e = enemies.find(x => x.gunVis && x.entry); e.aim = 0; e.flashT = 0; e.swapT = 0; e.wallK = 0; e.wallW = 0; e.wallT = 99;
    animEnemy(e, 0.016, 0); const q0 = e.rig.gun.quaternion.clone(); animEnemy(e, 0.016, 5); const q1 = e.rig.gun.quaternion.clone(); e.swapT = 0.3; animEnemy(e, 0.016, 0); const q2 = e.rig.gun.quaternion.clone();
    return [+q0.angleTo(q1).toFixed(2), +q0.angleTo(q2).toFixed(2)]; });
  if (!(info.moves[0] > 0.3 && info.moves[1] > 0.3)) bad.push('moves did not change the hold ' + info.moves);
  // ---- gun report: some hits in each zone, then the results
  info.report = await X(p, () => { const w = WEAPONS[G.cur]; for (let i = 0; i < 9; i++) statShot(i < 7);
    const e = enemies.find(x => x.entry && x.team !== M.myTeam); for (const z of ['head', 'chest', 'chest', 'stomach', 'arm', 'leg']) gbZoneMul(w, z === 'head' ? { head: true, enemy: e } : { zone: z, enemy: e });
    statKill(e, true, false); endMatch(M.me); return MS.zones; });
  await p.waitForTimeout(3000);
  if (!(await p.evaluate(() => /GUN REPORT/.test((document.getElementById('resGun') || {}).textContent || '')))) bad.push('no gun report');
  await p.screenshot({ path: path.join(out, 'p155_report.png') });
  await X(p, () => { G.noRender = false; });
  // ---- the fly-in
  await X(p, () => { window.FLY_OFF = 0; leaveGame(); startMatch('tdm', { score: 999, time: 0, perTeam: 6, skill: 'regular', custom: true, map: 'dustwater' }); });
  await p.waitForTimeout(800);
  info.fly = await X(p, () => ({ on: FLY.on }));
  if (!info.fly.on) bad.push('no fly-in');
  for (const s of [1.6, 3.2, 4.4]) { await X(p, s => { window.FLY_AT(s); }, s); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(out, `p155_fly_${s}.png`) }); }
  await X(p, () => { window.FLY_GET().hold = null; });
  for (let i = 0; i < 30 && await p.evaluate(() => window.FLY_GET().on); i++) await p.waitForTimeout(1000);
  info.flyEnd = await X(p, () => ({ on: FLY.on, hold: G.holdT }));
  if (info.flyEnd.on) bad.push('fly-in did not end');
  if (bad.length) throw new Error(bad.join('; ') + ' ' + JSON.stringify(info));
  return info;
};
