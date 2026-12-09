// 1.2.169 items 1-30: living maps (p169a), gun feel (p169b), HUD (p169c). MAP=town_night  SHOTS=dir pictures p169_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [], info = {};
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(900); await p.screenshot({ path: path.join(out, 'p169_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const startMatch = async (mode, cfg) => {
    await p.evaluate(([m, c]) => { const A = window.__A; try { A.leaveGame(); } catch (e) {} A.startMatch(m, c); }, [mode, cfg]);
    for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; }
    await p.waitForTimeout(800);
  };
  const look = (a) => X(([x, z, tx, ty, tz]) => { G.state = 'playing'; P.x = x; P.z = z; P.y = groundAt(x, z, 50); P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = Math.atan2(ty - (P.y + 1.7), Math.hypot(tx - x, tz - z)); for (const e of enemies) e.spawnProt = 99; G.spawnProt = 99; }, a);
  const map = process.env.MAP || 'town_night';
  await startMatch('tdm', { score: 999, time: 10, perTeam: 4, players: 8, custom: true, map });
  info.counts = await X(() => ({ map: curMap, fans: MPL.fans.length, steam: MPL.steam.length, flags: MPL.flags.length, hangs: MPL.hangs.length, doors: MPL.doors.length, react: MPL.react.length, birds: MPL.birds.length, neon: MPL.neon.length, puddles: MPL.puddles.length, shafts: MPL.shafts.length, lamps: MPL.lamps.length, fog: !!MPL.fog }));
  console.log('counts', JSON.stringify(info.counts));
  for (const k of ['fans', 'doors', 'react', 'birds']) if (!info.counts[k]) bad.push('no ' + k);
  // 2 shooting a bottle / a can
  const re = await X(() => { const out = {}; for (const kind of ['bottle', 'can', 'paper']) { const r = MPL.react.find(q => q.kind === kind && q.live); if (!r) { out[kind] = 'none'; continue; }
    const org = new THREE.Vector3(r.x, r.y + 1.2, r.z), dir = new THREE.Vector3(0, -1, 0); mplShot(org, dir, 50); out[kind] = { live: r.live, fly: r.fly }; } return out; });
  console.log('react', JSON.stringify(re)); if (re.bottle && re.bottle.live !== false && re.bottle !== 'none') bad.push('bottle did not break ' + JSON.stringify(re));
  // 4 birds
  const bd = await X(() => { const b = MPL.birds[0]; if (!b) return null; mplBirdScare(b.x, b.z, 20); return MPL.birds.filter(q => q.st === 1).length; }); console.log('birds flying', bd); if (bd === 0) bad.push('birds did not fly');
  // 3 a door rocks when you run past
  const dr = await X(() => { const d = MPL.doors[0]; if (!d) return null; P.x = d.cx; P.z = d.cz; P.y = d.y; P.vx = 5; P.vz = 0; d.near = 0; camera.position.set(d.cx, d.y + 1.7, d.cz); mplTick(1 / 30); for (let i = 0; i < 5; i++) mplTick(1 / 30); return +d.a.toFixed(3); }); console.log('door angle', dr); if (dr === 0) bad.push('door did not move');
  // pictures of the living map
  const sp = await X(() => { const r = MPL.react.find(q => q.live) || MPL.react[0], n = MPL.neon[0], d = MPL.doors[1] || MPL.doors[0], b = MPL.birds.find(q => q.st === 0) || MPL.birds[0], f = MPL.fans[0];
    return { r: r && [r.x, r.y, r.z], n: n && [n.x, n.y, n.z], d: d && [d.cx, d.cz, d.y], b: b && [b.hx, b.hy, b.hz], f: f && [f.o.position.x, f.o.position.y, f.o.position.z] }; });
  if (sp.n) { await look([sp.n[0] + 0.01, sp.n[2] + 0.01, sp.n[0], sp.n[1], sp.n[2]]); await X(([x, y, z]) => { const n = MPL.neon[0]; const s = n.m.map; P.x = x; P.z = z; }, sp.n); await X(() => { const n = MPL.neon[0], q = n.m; const a = Math.atan2(Math.sin(0), 1); }, 0);
    await X(() => { const n = MPL.neon[0]; for (const o of scene.children) if (o.isMesh && o.material === n.m) { const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion); P.x = o.position.x + fwd.x * 5; P.z = o.position.z + fwd.z * 5; P.y = groundAt(P.x, P.z, 50); P.yaw = Math.atan2(-(o.position.x - P.x), -(o.position.z - P.z)); P.pitch = 0.05; } }); await shot('neon'); }
  if (sp.d) { await X(([x, z, y]) => { const d = MPL.doors.find(q => q.cx === x); const ox = x + d.nx * 4 + (d.ax || 0) * -2, oz = z + d.nz * 4 + (d.az || 0) * -2; P.x = ox; P.z = oz; P.y = groundAt(ox, oz, y + 2); P.yaw = Math.atan2(-(x - ox), -(z - oz)); P.pitch = -0.05; }, sp.d); await shot('door'); }
  if (sp.b) { await X(([x, y, z]) => { const a = 0.6; P.x = x + 6; P.z = z + 6; P.y = groundAt(P.x, P.z, y + 3); P.yaw = Math.atan2(-(x - P.x), -(z - P.z)); P.pitch = Math.atan2(y - (P.y + 1.7), Math.hypot(x - P.x, z - P.z)); }, sp.b); await shot('birds'); }
  if (sp.r) { await X(([x, y, z]) => { P.x = x + 1.6; P.z = z + 0.6; P.y = groundAt(P.x, P.z, y + 0.5); P.yaw = Math.atan2(-(x - P.x), -(z - P.z)); P.pitch = Math.atan2(y - (P.y + 1.7), Math.hypot(x - P.x, z - P.z)); }, sp.r); await shot('bottles'); }
  // 8 area name + 9 edge
  const ar = await X(() => { MPL.area = ''; mplAreaTick(0.1); const el = document.getElementById('mplArea'); return el && el.textContent; }); console.log('area', ar); if (!ar) bad.push('no area name');
  const ed = await X(() => { P.x = PLAYRECT[1] - 0.6; P.z = (PLAYRECT[2] + PLAYRECT[3]) / 2; P.y = groundAt(P.x, P.z, 30); P.yaw = -Math.PI / 2; P.pitch = 0; mplEdgeTick(0.1); const el = document.getElementById('mplEdge'); return { on: el && el.classList.contains('on'), fog: MPL.fog && MPL.fog.mat.opacity }; });
  console.log('edge', JSON.stringify(ed)); if (!ed.on) bad.push('edge warning missing'); await shot('edge');
  // 10 background: a plane
  const pl = await X(() => { mplPlane(); MPL.plane.t = 19; mplBgTick(0.01); return !!MPL.plane.g.visible; }); if (!pl) bad.push('plane');
  // ---- gun feel
  const gf = await X(() => { const o = {}; const w = WEAPONS[G.cur]; G.state = 'playing'; G.reloading = false; G.swapT = 0;
    w.ammo = 0; w.reserve = 0; mouseDown = true; startReload(); o.dry = GFL.dry > 0; mouseDown = false;
    w.ammo = w.magSize; w.reserve = 90; startReload(); o.mc = GFL.mc > 0; G.reloading = false;
    o.surf = gfSurf(P.x, P.z, P.y); GFL.heat = 10; GFL.lastShot = G.time - 0.3; animateViewmodel(1 / 60, 0, false, 1); o.smoke = GFL.smokeT > 0; return o; });
  console.log('gun', JSON.stringify(gf)); if (!gf.dry || !gf.mc || !gf.smoke) bad.push('gun feel ' + JSON.stringify(gf));
  // ---- HUD: teammate tags, grenade warning, compass, streak bar
  const hud = await X(() => { G.state = 'playing'; const mate = enemies.find(e => isFriend(e)), foe = enemies.find(e => !isFriend(e));
    if (mate) { mate.group.position.set(P.x - Math.sin(P.yaw) * 6, P.y, P.z - Math.cos(P.yaw) * 6); mate.hp = 55; }
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshBasicMaterial({ color: 0x334433 })); m.position.set(P.x - Math.sin(P.yaw) * 3 + 1, P.y + 0.1, P.z - Math.cos(P.yaw) * 3); scene.add(m);
    grenadesInFlight.push({ m, grav: 0, vx: 0, vy: 0, vz: 0, fuse: 999, spin: 0, kind: 'frag', by: foe, stuck: true }); HCU.rlT = 0;
    if (foe) { foe.reloadT = 3; foe.reloadDur = 3; foe.group.position.set(P.x - Math.sin(P.yaw) * 12 - 2, P.y, P.z - Math.cos(P.yaw) * 12); }
    hcTags(0.3); hcNades(); hcCompass(); hcStreak(); hcXp(5, 'HOLDING');
    const vis = id => [...(document.getElementById(id) || { children: [] }).children].filter(c => c.style.display !== 'none').length;
    return { tags: vis('hcTags'), nade: vis('hcNade'), cmp: (document.getElementById('hcCmp') || {}).style.display !== 'none' && !!document.getElementById('hcCmp'), stk: !!document.getElementById('hcStk') && document.getElementById('hcStk').style.display !== 'none', stkTxt: (document.getElementById('hcStk') || {}).textContent }; });
  console.log('hud', JSON.stringify(hud)); if (!hud.tags || !hud.nade || !hud.cmp) bad.push('hud ' + JSON.stringify(hud));
  await shot('hud');
  await X(() => { for (const g of grenadesInFlight.slice()) if (g.fuse > 900) { scene.remove(g.m); grenadesInFlight.splice(grenadesInFlight.indexOf(g), 1); } });
  // 30 clock urgency
  const cl = await X(() => { M.t = M.cfg.time * 60 - 5; M.teamScore = [10, 11]; hcClock(0.1); return document.body.classList.contains('hcUrgent'); }); console.log('urgent', cl); if (!cl) bad.push('clock urgency');
  await X(() => { M.t = 0; hcClock(0.1); });
  // 29 last alive in S&D
  await startMatch('snd', { score: 99, time: 10, perTeam: 3, players: 6, custom: true, map });
  const la = await X(() => { const sn = M.snd; sn.state = 'live'; for (const e of M.entries) if (e.team === M.myTeam && !e.isPlayer) e.alive = false; HCU.lastAlive = -1; hcLastAlive(); const el = document.getElementById('hcLast'); return el && el.classList.contains('on') ? el.textContent : null; });
  console.log('last alive', la); if (!la) bad.push('last alive'); await shot('lastalive');
  // 28 XP ticks while holding a hardpoint
  await startMatch('hp', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map });
  const xp = await X(() => { const z = LAYOUT.hp[M.hp.idx]; P.x = z.x; P.z = z.z; P.y = groundAt(z.x, z.z, 30); for (const e of enemies) { e.group.position.x += 60; } M.hp.wait = 0; let n = 0; for (let i = 0; i < 160; i++) { updateMatch(1 / 30); } return document.getElementById('hcXp') ? document.getElementById('hcXp').children.length : 0; });
  console.log('xp ticks', xp); if (!xp) bad.push('no xp ticks');
  return { bad, info };
};
