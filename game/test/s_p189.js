// 1.2.189: sand / snow / dirt deformation (polish189a.js) + debris and more water (polish189b.js). SHOTS=dir p189_*.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {}, bad = [];
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const shot = n => p.screenshot({ path: path.join(out, 'p189_' + n + '.png'), timeout: 120000 }).catch(() => {});
  const ok = (k, c) => { if (!c) bad.push(k); };
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  const start = async (m, mode) => {
    await ev((m, mode) => startMatch(mode || 'tdm', { map: m }), m, mode);
    await p.waitForTimeout(1500);
    await ev(() => { G.loadT = 0; G.holdT = 0; });
    await p.waitForTimeout(1200);
    await ev(() => { G.health = G.maxHp = 1e9; for (const e of enemies) { e.hp = 1e9; e.frozen = true; e.spawnProt = 0; } G.state = 'playing'; try { hideLoadScreen(); } catch (e) {} G.holdT = 0; });
  };
  const look = (o) => ev(o => { P.x = o.px; P.z = o.pz; P.y = groundAt(o.px, o.pz, (o.py === undefined ? 0 : o.py) + 0.5); P.vx = P.vz = 0; P.onGround = true; const dx = o.x - P.x, dz = o.z - P.z, dy = o.y - (P.y + (P.eye || 1.7)); P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); for (const e of enemies) if (e.entry && Math.hypot(e.group.position.x - P.x, e.group.position.z - P.z) < 14) e.group.position.x += 40; return [P.x, P.y, P.z]; }, o);
  // a soft open spot (kind k) near the player with 6 m of the same ground round it
  const findSoft = k => ev(k => { for (let rr = 0; rr < 120; rr += 1.5) for (let a = 0; a < 28; a++) { const x = P.x + Math.cos(a / 28 * TAU) * rr, z = P.z + Math.sin(a / 28 * TAU) * rr; if (Math.abs(x) > ARENA - 6 || Math.abs(z) > ARENA - 6) continue; if (P89_KIND(x, z) !== k) continue; let all = true; for (let xx = x - 4; xx <= x + 4 && all; xx += 1) for (let zz = z - 4; zz <= z + 4 && all; zz += 1) if (P89_KIND(xx, zz) !== k) all = false; if (all) return { x, z, y: p89Base(x, z) }; } return null; }, k);
  const simGrains = (n) => ev(n => { for (let i = 0; i < n; i++) p89GrainsTick(1 / 30); for (const t of P89.tiles.values()) for (let i = 0; i < 40; i++) p89Slump(t); return P89.n.landed; }, n);
  const drawAll = () => ev(() => { for (const t of P89.tiles.values()) p89Draw(t); return P89.tiles.size; });

  /* ---------- SAND (dustwater) */
  await start('dustwater');
  const s = await findSoft('sand'); r.sandSpot = s; ok('sandspot', !!s);
  if (s) {
    // footsteps: walk 6 m east
    r.steps = await ev(s => { P.x = s.x - 3; P.z = s.z + 1; P.y = s.y; P.onGround = true; P.vx = 3; P.vz = 0; P.yaw = -Math.PI / 2; P89.steps.clear(); const n0 = P89.n.step; for (let i = 0; i < 40; i++) { P.x += 0.15; p89Feet(0.05); } let minH = 0; for (let x = s.x - 3; x < s.x + 3; x += 0.05) for (let dz = -0.3; dz < 0.3; dz += 0.05) minH = Math.min(minH, P89_H(x, s.z + 1 + dz)); P.vx = 0; return { n: P89.n.step - n0, minH: +minH.toFixed(3) }; }, s);
    ok('footprints', r.steps.n >= 5 && r.steps.minH < -0.015);
    // slide groove
    r.slide = await ev(s => { P.x = s.x - 3; P.z = s.z - 1.5; P.y = s.y; P.onGround = true; P.vx = 7; P.vz = 0; P.slideT = 0.6; P89.slL = null; const n0 = P89.n.slide; for (let i = 0; i < 20; i++) { P.x += 0.2; p89Moves(0.03); } P.slideT = 0; P.vx = 0; let minH = 0; for (let x = s.x - 3; x < s.x + 1; x += 0.1) minH = Math.min(minH, P89_H(x, s.z - 1.5)); return { n: P89.n.slide - n0, minH: +minH.toFixed(3) }; }, s);
    ok('slidegroove', r.slide.n >= 5 && r.slide.minH < -0.03);
    // a shot into the sand
    r.pit = await ev(s => { P.x = s.x; P.z = s.z + 4; P.y = s.y; P.yaw = 0; P.pitch = -0.6; const w = WEAPONS[G.cur]; w.ammo = 30; G.reloading = false; G.swapT = 0; const n0 = P89.n.pit, g0 = P89.n.grain; camera.position.set(P.x, P.y + 1.7, P.z); camera.rotation.set(-0.6, 0, 0, 'YXZ'); camera.updateMatrixWorld(true); try { shoot(false); } catch (e) { return 'err ' + e.message; } return { pits: P89.n.pit - n0, grains: P89.n.grain - g0, catchOut: wallMeshes.filter(m => m.name === 'p89catch').length }; }, s);
    ok('bulletpit', r.pit.pits >= 1 && r.pit.grains > 3 && r.pit.catchOut === 0);
    // a grenade lands and stops
    r.nade = await ev(s => { const m = new THREE.Object3D(); m.position.set(s.x + 2, s.y + 0.05, s.z - 3); const g = { m, vx: 6, vy: -3, vz: 0, fuse: 3, kind: 'frag' }; grenadesInFlight.push(g); p89Nades(0.03); grenadesInFlight.splice(grenadesInFlight.indexOf(g), 1); return { vx: +g.vx.toFixed(2), n: P89.n.nade }; }, s);
    ok('nadesticks', r.nade.vx < 2 && r.nade.n >= 1);
    // a blast digs a crater, the sand slumps
    r.crater = await ev(s => { const c = { x: s.x + 1, z: s.z - 3 }; explode(new THREE.Vector3(c.x, s.y + 0.1, c.z), 'grenade', 8, 0, 'test'); const h0 = P89_H(c.x, c.z); const slope = () => { let m = 0; for (let a = 0; a < 16; a++) for (let rr = 0.2; rr < 2.6; rr += 0.125) { const x = c.x + Math.cos(a / 16 * TAU) * rr, z = c.z + Math.sin(a / 16 * TAU) * rr; m = Math.max(m, Math.abs(P89_H(x + 0.125 * Math.cos(a / 16 * TAU), z + 0.125 * Math.sin(a / 16 * TAU)) - P89_H(x, z))); } return m; }; const s0 = slope(); for (const t of P89.tiles.values()) for (let i = 0; i < 160; i++) p89Slump(t); return { h0: +h0.toFixed(3), h1: +P89_H(c.x, c.z).toFixed(3), slope0: +s0.toFixed(3), slope1: +slope().toFixed(3), grains: P89.n.grain }; }, s);
    ok('crater', r.crater.h0 < -0.15);
    ok('slump', r.crater.slope1 < r.crater.slope0 - 0.005);
    r.landed = await simGrains(120); ok('grainsland', r.landed > 10);
    // body print
    r.body = await ev(s => { P89.bodies.push({ e: {}, t: 0, a: 0.5, x: s.x - 2, z: s.z + 3 }); p89Bodies(0.1); return { n: P89.n.body, h: +P89_H(s.x - 2 + Math.sin(0.5) * 0.4, s.z + 3 + Math.cos(0.5) * 0.4).toFixed(3) }; }, s);
    ok('bodyprint', r.body.n >= 1 && r.body.h < -0.02);
    // slows you
    r.slow = await ev(s => { P.x = s.x + 3.5; P.z = s.z + 3.5; P.y = s.y; P.onGround = true; P.vx = 5; P.vz = 0; P.slideT = 0; const x0 = P.x; p89Moves(0.1); const dx = P.x - x0; P.vx = 0; return { dx: +dx.toFixed(3) }; }, s);
    ok('sandslows', r.slow.dx < 0);
    // pictures: the crater + prints from eye level
    await drawAll(); await ev(() => { G.noRender = false; });
    await look({ px: s.x + 1, pz: s.z + 2.5, x: s.x + 1, y: s.y, z: s.z - 3 }); await ev(() => { for (const t of P89.tiles.values()) p89Draw(t); });
    await p.waitForTimeout(2500); await shot('sand_crater');
    await look({ px: s.x + 4, pz: s.z + 1, x: s.x - 3, y: s.y, z: s.z + 1 }); await p.waitForTimeout(2500); await shot('sand_prints');
    // blast mid-air -> picture of grains flying
    await ev(s => { explode(new THREE.Vector3(s.x - 2, s.y + 0.1, s.z - 6), 'grenade', 8, 0, 'test'); for (let i = 0; i < 6; i++) p89GrainsTick(1 / 30); }, s);
    await look({ px: s.x + 3, pz: s.z + 1, x: s.x - 2, y: s.y + 1, z: s.z - 6 }); await p.waitForTimeout(400); await shot('sand_blast');
    r.streaks = await ev(s => { P.x = s.x; P.z = s.z; P89.st.forEach(q => q.t = 0); p89StreaksTick(0.05); return P89.streaks ? { vis: P89.streaks.visible, n: P89.streaks.count, k: P89_KIND(P.x, P.z) } : null; }, s); ok('windstreaks', r.streaks && r.streaks.vis);
  }
  // cost: 12 bots + you walking on sand, then the redraw
  r.cost = await ev(s => { const bots = enemies.filter(e => e.entry).slice(0, 12); bots.forEach((e, i) => { e.group.position.set(s.x - 3 + (i % 4) * 2, s.y, s.z - 3 + (i >> 2) * 2); e._p89x = undefined; }); let tf = 0, td = 0; for (let f = 0; f < 120; f++) { for (const e of bots) { e.group.position.x += 0.08; } P.x += 0.08; P.vx = 4; P.onGround = true; let t0 = performance.now(); p89Feet(1 / 60); tf += performance.now() - t0; if (f % 4 === 0) { t0 = performance.now(); let k = 0; for (const t of P89.tiles.values()) if (t.dirty && k < 6) { p89Draw(t); k++; } td += performance.now() - t0; } } P.vx = 0; return { feetMsPerFrame: +(tf / 120).toFixed(3), drawMsPer15Hz: +(td / 30).toFixed(3), tiles: P89.tiles.size }; }, s);
  ok('cost', r.cost.feetMsPerFrame < 1.5 && r.cost.drawMsPer15Hz < 6);
  // walls chip into rubble that settles
  r.rubble = await ev(() => { let w = null; for (const b of boxesNear(P.x, P.z)) { if (b.top > 2.2 && b.maxx - b.minx > 1) { w = b; break; } } if (!w) for (const b of boxes) if (b.top > 2.2 && b.maxx - b.minx > 2 && Math.abs((b.minx + b.maxx) / 2) < ARENA - 6) { w = b; break; } if (!w) return 'nowall'; const cx = (w.minx + w.maxx) / 2, cz = w.maxz + 3;
    P.x = cx; P.z = cz; P.y = groundAt(cx, cz, 2); P.yaw = 0; P.pitch = 0.05; camera.position.set(P.x, P.y + 1.7, P.z); camera.rotation.set(0.05, 0, 0, 'YXZ'); camera.updateMatrixWorld(true); const n0 = P89B.n.chip; const w2 = WEAPONS[G.cur]; for (let i = 0; i < 6; i++) { w2.ammo = 30; G.reloading = false; G.swapT = 0; try { shoot(false); } catch (e) {} }
    for (let i = 0; i < 150; i++) p89bRubbleTick(1 / 30); return { chips: P89B.n.chip - n0, rest: P89B.n.rest, live: P89B.rb.filter(q => q.on).length, wall: [cx, cz] }; });
  ok('rubble', r.rubble === 'nowall' || (r.rubble.chips >= 1 && r.rubble.rest >= 1));
  if (r.rubble.wall) { await ev(() => { for (const q of P89B.rb) if (q.on) q.life = 18; }); await look({ px: r.rubble.wall[0] + 0.4, pz: r.rubble.wall[1] - 1.2, x: r.rubble.wall[0], y: 0, z: r.rubble.wall[1] - 2.9 }); await p.waitForTimeout(2000); await shot('rubble'); }

  /* ---------- SNOW (whiteout) */
  await start('whiteout');
  const w = await findSoft('snow'); r.snowSpot = w; ok('snowspot', !!w);
  if (w) {
    r.snow = await ev(w => { P.x = w.x - 3; P.z = w.z; P.y = w.y; P.onGround = true; P.vx = 3; P.vz = 0; P.yaw = -Math.PI / 2; P89.steps.clear(); for (let i = 0; i < 40; i++) { P.x += 0.15; p89Feet(0.05); } P.vx = 0; let minH = 0; for (let x = w.x - 3; x < w.x + 3; x += 0.05) for (let dz = -0.3; dz < 0.3; dz += 0.05) minH = Math.min(minH, P89_H(x, w.z + dz)); return { minH: +minH.toFixed(3) }; }, w);
    ok('snowprints', r.snow.minH < -0.035);
    // two players' trails crossing + a crater for the picture
    await ev(w => { P.x = w.x; P.z = w.z - 3; P89.steps.clear(); P.yaw = 0; P.vx = 0; P.vz = -3; for (let i = 0; i < 40; i++) { P.z += 0.15; p89Feet(0.05); } P.vz = 0; explode(new THREE.Vector3(w.x + 2.5, w.y + 0.1, w.z - 1.5), 'grenade', 8, 0, 'test'); for (const t of P89.tiles.values()) for (let i = 0; i < 60; i++) p89Slump(t); for (let i = 0; i < 90; i++) p89GrainsTick(1 / 30); for (const t of P89.tiles.values()) p89Draw(t); }, w);
    await look({ px: w.x - 3.5, pz: w.z + 3.5, x: w.x + 0.5, y: w.y, z: w.z - 0.5 }); await p.waitForTimeout(2500); await shot('snow_trails');
  }

  /* ---------- DIRT / MUD + leaves (smokeout) */
  await start('smokeout');
  const dk = await ev(() => P89_KIND(P.x, P.z) || 'none'); r.dirtKindHere = dk;
  const dm = (await findSoft('mud')) || (await findSoft('dirt')); r.dirtSpot = dm; ok('dirtspot', !!dm);
  if (dm) {
    r.mud = await ev(d => { const k = P89_KIND(d.x, d.z); const n0 = P89B.n.litter; explode(new THREE.Vector3(d.x, d.y + 0.1, d.z), 'grenade', 8, 0, 'test'); for (let i = 0; i < 200; i++) p89bLitterTick(1 / 30); return { kind: k, h: +P89_H(d.x, d.z).toFixed(3), litter: P89B.n.litter - n0, rest: P89B.lit.filter(q => q.on && q.rest).length }; }, dm);
    ok('mudcrater', r.mud.h < -0.1); ok('litter', r.mud.litter > 5 && r.mud.rest > 3);
    await ev(() => { for (const t of P89.tiles.values()) { for (let i = 0; i < 40; i++) p89Slump(t); p89Draw(t); } });
    await look({ px: dm.x + 3, pz: dm.z + 3, x: dm.x, y: dm.y, z: dm.z }); await p.waitForTimeout(2500); await shot('mud_crater');
  }
  r.trees = await ev(() => { const t = P88B.trees.find(t => !t.hedge); if (!t) return 'none'; const n0 = P89B.n.leaves; explode(new THREE.Vector3(t.x + 1.5, groundAt(t.x + 1.5, t.z, 3) + 0.2, t.z), 'grenade', 8, 0, 'test'); return { leaves: P89B.n.leaves - n0 }; });
  ok('treeshake', r.trees === 'none' || r.trees.leaves >= 1);

  /* ---------- WATER extras (blackwater) */
  await start('blackwater');
  r.water = await ev(() => { let spot = null; for (let rr = 2; rr < 120 && !spot; rr += 1.5) for (let a = 0; a < 36; a++) { const x = P.x + Math.cos(a / 36 * TAU) * rr, z = P.z + Math.sin(a / 36 * TAU) * rr, y = P88C_WY(x, z), tp = P88C_TOP(x, z); if (!isNaN(y) && (isNaN(tp) || tp < y) && x > PLAYRECT[0] + 2 && x < PLAYRECT[1] - 2 && z > PLAYRECT[2] + 2 && z < PLAYRECT[3] - 2) { spot = { x, z, y }; break; } } window.__p189w = spot; return spot; });
  ok('waterspot', !!r.water);
  if (r.water) {
    r.body = await ev(() => { const s = window.__p189w; const e = enemies.find(q => q.entry && !isFriend(q)); e.frozen = false; e.hp = 5; e.spawnProt = 0; e.group.position.set(s.x, s.y - 0.6, s.z); const n0 = P89B.n.body; let k; try { k = damageEnemy(e, 999, false, new THREE.Vector3(0, 0, -1)); } catch (er) { return 'err ' + er.message; } return { killed: k, n: P89B.n.body - n0 }; });
    ok('bodysplash', r.body.n >= 1);
    r.plop = await ev(() => { const s = window.__p189w; const c = casings[0]; c.on = true; c.m.visible = true; c.m.position.set(s.x, s.y - 0.01, s.z); c.vy = -1; const n0 = P89B.n.plop; p89bWaterTick(0.03); return { n: P89B.n.plop - n0, on: c.on }; });
    ok('casingplop', r.plop.n >= 1 && !r.plop.on);
    r.drip = await ev(() => { P88C.wade = 0.8; p89bWaterTick(0.03); P88C.wade = 0; p89bWaterTick(0.03); const t = P89B.wetT; const n0 = P89B.n.drip; for (let i = 0; i < 30; i++) p89bWaterTick(0.1); return { wetT: +t.toFixed(1), drips: P89B.n.drip - n0, wetGun: P84.wet }; });
    ok('drip', r.drip.wetT > 5 && r.drip.drips >= 2);
    r.sink = await ev(() => { const s = window.__p189w; p89bChip(s.x, s.y + 1, s.z, 6, 0x888888, 1, 0, 0, 0, 1); const n0 = P89B.n.sink; for (let i = 0; i < 60; i++) p89bRubbleTick(1 / 30); return { n: P89B.n.sink - n0 }; });
    ok('rubblesinks', r.sink.n >= 1);
    r.wadeIn = await ev(() => { const s = window.__p189w; P.x = s.x; P.z = s.z; P.y = groundAt(s.x, s.z, 1); P.onGround = true; P.vx = P.vz = 0; G.state = 'playing'; P89B.sinkP = 0; const sk = p89bSink(P.x, P.z, P.y); for (let i = 0; i < 30; i++) updatePlayer(0.05); const cy = camera.position.y; P.vx = 4; P88C.stepT = 0; const x0 = P.x; p88cWade(0.05); const slowed = P.x < x0; P.vx = 0; return { sink: +sk.toFixed(2), sinkP: +P89B.sinkP.toFixed(2), camY: +cy.toFixed(2), py: P.y, wade: +(P88C.wade || 0).toFixed(2), slowed }; });
    ok('wadein', r.wadeIn.sink > 0.8 && r.wadeIn.sinkP > 0.8 && r.wadeIn.wade > 0.3 && r.wadeIn.slowed);
    await ev(() => { const s = window.__p189w; P.x = s.x + 2.5; P.z = s.z + 2.5; P.y = groundAt(P.x, P.z, 1); P.yaw = Math.atan2(2.5, 2.5); P.pitch = -0.35; const e = enemies.find(q => q.entry && q.hp > 0); if (e) { e.hp = 1e9; e.frozen = true; e.group.position.set(s.x, groundAt(s.x, s.z, 1), s.z); } for (let i = 0; i < 20; i++) { updatePlayer(0.05); if (e) animEnemy(e, 0.05, 0); } p88cGrid(); p88cImpulse(s.x, s.z, 1.2, 0.5); });
    await p.waitForTimeout(2500); await shot('wade');
  }

  /* ---------- the river current (STASH ISLAND) */
  await start('stashisle', 'br');
  r.river = await ev(() => { if (typeof STASH_RIVER === 'undefined') return 'nomap'; const [ax, az] = STASH_RIVER[1], [bx, bz] = STASH_RIVER[2], x = (ax + bx) / 2, z = (az + bz) / 2; const c = p89bCurrent(x, z); if (!c) return { none: true, th: TH(x, z) }; P.x = x; P.z = z; P.y = TH(x, z); G.state = 'playing'; const x0 = P.x, z0 = P.z; p89bRiverTick(0.5); return { moved: +Math.hypot(P.x - x0, P.z - z0).toFixed(3), dirx: +c.x.toFixed(2), th: +TH(x, z).toFixed(2), sticks: P89B.float ? P89B.float.count : 0 }; });
  ok('current', r.river === 'nomap' || (r.river.moved > 0.1));
  r.isleKind = await ev(() => { const k = {}; for (let i = 0; i < 60; i++) { const x = rnd(-150, 150), z = rnd(-150, 150), q = P89_KIND(x, z) || 'none'; k[q] = (k[q] || 0) + 1; } return k; });

  r.count = await ev(() => Object.assign({}, P89.n, { tiles: P89.tiles.size }));
  r.countB = await ev(() => Object.assign({}, P89B.n));
  r.err = await p.evaluate(() => { const e = document.getElementById('errBox') || document.querySelector('.err-box'); return e && e.offsetParent ? e.textContent.slice(0, 300) : ''; });
  ok('noerror', !r.err);
  console.log(JSON.stringify(r, null, 1));
  console.log(bad.length ? 'FAILED: ' + bad.join(', ') : 'ALL OK');
};
