// BREAKABLE WALLS (softwall.js) + HARDCORE (hardcore.js)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {}, map = process.env.MAP || 'killhouse';
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  await ev(m => startMatch('hctdm', { map: m }), map);
  await p.waitForTimeout(5000);
  await ev(() => { G.holdT = 0.01; G.loadT = 0; });
  await p.waitForTimeout(1500);
  r.hc = await ev(() => ({ mode: M.mode, hc: !!M.hc, maxHp: M.maxHp, body: document.body.classList.contains('hcore'), cross: getComputedStyle(document.getElementById('cross')).visibility, name: M.def.name, map: curMap, sel: SW.sel.length }));
  if (!r.hc.sel) return r;
  await ev(() => { G.health = G.maxHp = M.maxHp = 1e9; for (const e of enemies) { e.hp = 1e9; e.frozen = true; } });
  r.panels = await ev(() => ({ n: SW.sel.length, tiles: BRK.list.filter(o => o && o.kind === 'soft').length }));
  // stand in front of the first patch
  const look = () => ev(() => { const s = SW.sel[0], nx = s.alongX ? 0 : 1, nz = s.alongX ? 1 : 0; P.x = s.x + nx * 4; P.z = s.z + nz * 4; P.y = 0; P.yaw = Math.atan2(nx, nz); P.pitch = -0.05; });
  await look(); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, 'sw_before.png'), timeout: 120000 });
  // shoot the middle tile
  r.shot = await ev(() => { const s = SW.sel[0], id = SW_ID + 4, o = BRK.list[id], b0 = boxes.length;
    camera.position.set(P.x, 1.7, P.z); const dx = o.x - P.x, dz = o.z - P.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(o.y0 + o.h / 2 - 1.7, Math.hypot(dx, dz)); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    const w = WEAPONS[G.cur]; let n = 0; for (let i = 0; i < 60 && !o.broken; i++) { w.ammo = 30; G.lastShotTime = -9; G.fireT = 0; shoot(); n++; }
    return { broken: o.broken, shots: n, boxGone: !boxes.includes(o.box), mine: BRK.mine.includes(id) }; });
  // break the rest of the bottom two rows -> a walk-through hole, nav rebuilt
  r.open = await ev(() => { for (let i = 0; i < 9; i++) { const o = BRK.list[SW_ID + i]; if (!o.broken) brkHit(o.id, 999); } return { navOpen: SW.pan[0] ? SW.pan[0].navOpen : null }; });
  await p.waitForTimeout(1500); await look(); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, 'sw_after.png'), timeout: 120000 });
  // a grenade on another patch
  r.boom = await ev(() => { if (SW.sel.length < 2) return 'one patch'; const s = SW.sel[1]; explode({ x: s.x + (s.alongX ? 0 : 0.8), y: 1, z: s.z + (s.alongX ? 0.8 : 0) }, 'grenade', 8, 1, 'player'); return SW.pan[1].ids.filter(id => BRK.list[id].broken).length; });
  // online: someone else's broken list
  r.apply = await ev(() => { const id = SW_ID + 9 * 2 + 4; if (!BRK.list[id]) return 'no third'; brkApply([id]); return BRK.list[id].broken; });
  // next match: whole again, same ids after a reload
  r.reset = await ev(() => { brkReset(); return BRK.list.filter(o => o && o.kind === 'soft' && o.broken).length; });
  r.same = await ev(m => { const a = SW.sel.map(s => s.x + ',' + s.z).join(' '); loadMap(m); return a === SW.sel.map(s => s.x + ',' + s.z).join(' '); }, map);
  // HARDCORE friendly fire: a team-mate bot takes my bullets, a team kill costs score
  r.ff = await ev(() => { leaveGame && 0; const mate = enemies.find(e => e.entry && e.entry.team === M.myTeam && !e.dead); if (!mate) return 'no mate';
    mate.hp = 50; mate.frozen = true; const hp0 = mate.hp, sc0 = MS && MS.score;
    P.x = mate.group.position.x + 3; P.z = mate.group.position.z; P.y = mate.group.position.y || 0; camera.position.set(P.x, (P.y || 0) + 1.7, P.z);
    const dx = mate.group.position.x - P.x, dz = mate.group.position.z - P.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2((mate.group.position.y || 0) + 1.2 - 1.7 - (P.y || 0), Math.hypot(dx, dz)); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    const w = WEAPONS[G.cur]; for (let i = 0; i < 20 && mate.hp > 0 && !mate.dead; i++) { w.ammo = 30; G.lastShotTime = -9; G.fireT = 0; shoot(); }
    return { hit: mate.hp < hp0 || mate.alive === false || mate.dead, tk: HCD.tk }; });
  r.menu = await ev(() => ({ cat: MM_CATS.some(c => c.id === 'hc'), modes: MODE_ORDER.filter(k => /hc/.test(k)).join(',') }));
  await ev(() => startMatch('tdm', { map: 'killhouse' })); await p.waitForTimeout(2500);
  r.normal = await ev(() => { return { hc: !!M.hc, maxHp: M.maxHp, body: document.body.classList.contains('hcore') }; });
  return r;
};
