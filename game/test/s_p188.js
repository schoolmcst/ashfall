// 1.2.188: 30 more small details + glass and water physics (polish188a/b/c.js). MAP=<id> (glass), WMAP=<id> (water), SHOTS=dir p188_*.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {}, map = process.env.MAP || 'blackwell', wmap = process.env.WMAP || 'blackwater', bad = [];
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const shot = n => p.screenshot({ path: path.join(out, 'p188_' + n + '.png'), timeout: 120000 }).catch(() => {});
  const ok = (k, c) => { if (!c) bad.push(k); };
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  const start = async m => {
    await ev(m => startMatch('tdm', { map: m }), m);
    await p.waitForTimeout(1500);
    await ev(() => { G.loadT = 0; G.holdT = 0; });
    await p.waitForTimeout(1200);
    await ev(() => { G.health = G.maxHp = 1e9; for (const e of enemies) { e.hp = 1e9; e.frozen = true; e.spawnProt = 0; } G.state = 'playing'; try { hideLoadScreen(); } catch (e) {} G.holdT = 0; });
  };
  const look = (o) => ev(o => { const keep = P.y; P.x = o.px; P.z = o.pz; P.y = groundAt(o.px, o.pz, (o.py === undefined ? keep : o.py) + 0.5); P.vx = P.vz = 0; const dx = o.x - P.x, dz = o.z - P.z, dy = o.y - (P.y + (P.eye || 1.7)); P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); for (const e of enemies) if (e.entry && Math.hypot(e.group.position.x - P.x, e.group.position.z - P.z) < 12) e.group.position.x += 30; return [P.x, P.y, P.z]; }, o);
  await start(map);
  r.map = await ev(() => ({ map: curMap, panes: P77B.pane.length, hangs: (MPL.hangs || []).length, doors: (MPL.doors || []).length, trees: P88B.trees.length, stamp: P88B.n.stamp }));
  // 7 blast stagger
  r.stag = await ev(() => { G.state = 'playing'; P88.stag = 0; const before = P88.n.stag; const pp = new THREE.Vector3(P.x + 3, P.y + 0.5, P.z); let clear = true; try { clear = blastClear(pp, P.x, P.y + 1, P.z); } catch (e) {} try { explode(new THREE.Vector3(P.x + 3, P.y + 0.5, P.z), null, 6); } catch (e) { return 'err ' + e.message; } G.health = 1e9; return { n: P88.n.stag - before, stag: +P88.stag.toFixed(2), clear }; });
  ok('stagger', r.stag.n >= 1 || r.stag.clear === false);
  // 8 bump
  r.bump = await ev(() => { const m = enemies.find(e => e.entry && isFriend(e) && e.hp > 0); if (!m) return 'no mate'; m.group.position.set(P.x + 0.3, P.y, P.z); m.p88bt = -9; const x0 = m.group.position.x; p88Bump(0.016); return { pushed: +(m.group.position.x - x0).toFixed(3), n: P88.n.bump }; });
  ok('bump', r.bump === 'no mate' || r.bump.pushed > 0);
  // 9 slide
  r.slide = await ev(() => { P.slideT = 0.5; P.onGround = true; P.vx = 7; P.vz = 0; P88.slT = 0; P88.slSurf = null; const n0 = P88.n.spark; p88Slide(0.016); P.slideT = 0; P.vx = 0; return { n: P88.n.spark - n0, surf: P88.slSurf }; });
  ok('slide', r.slide.n >= 1);
  // 10 bots open doors
  r.door = await ev(() => { const o = (MPL.doors || [])[0]; if (!o) return 'none'; const e = enemies.find(q => q.entry && q.hp > 0); const keep = e.group.position.clone(); o.p88k = 0; e.group.position.set(o.cx + 2, o.y, o.cz); p88BotDoors(0.016); e.group.position.set(o.cx + 0.5, o.y, o.cz); const v0 = o.v; p88BotDoors(0.016); const v1 = o.v; e.group.position.copy(keep); return { pushed: v1 < v0 }; });
  ok('botdoor', r.door === 'none' || r.door.pushed);
  // 11 flashed bots
  r.blind = await ev(() => { const e = enemies.find(q => q.entry && !isFriend(q) && q.hp > 0); e.stunT = 2; let n0 = P88.n.blind; for (let i = 0; i < 30; i++) { e.p88bl = 0; p88Blind(0.05); } animEnemy(e, 0.1, 0); const fk = e.p88fk; e.stunT = 0; return { n: P88.n.blind - n0, fk: +fk.toFixed(2) }; });
  ok('blind', r.blind.n >= 1 && r.blind.fk > 0);
  // 12 hand signal
  r.sig = await ev(() => { const m = enemies.find(e => e.entry && isFriend(e) && e.hp > 0); if (!m) return 'no mate'; m.tgt = null; m.group.position.set(P.x + 1, P.y, P.z); const n0 = P88.n.sig; let pp; try { PING.mine = null; pp = pingAdd({ kind: 'go', x: P.x + 8, y: P.y, z: P.z }, 'me'); } catch (e) { return 'err ' + e.message; } return { n: P88.n.sig - n0, p: !!pp, down: !!m.downed, hp: m.hp, gc: gridClear(m.group.position.x, m.group.position.z, P.x, P.z, m.group.position.y, P.y), mates: enemies.filter(e => e.entry && isFriend(e) && !e.tgt).length }; });
  ok('signal', r.sig === 'no mate' || r.sig.n >= 1);
  // 6 quick draw
  r.qd = await ev(() => { const w = WEAPONS[G.cur]; w.ammo = 0; w.reserve = 0; G.reloading = false; G.swapT = 0; P88.qd = 0; const keep = isFiring; isFiring = () => true; p88QuickDraw(); isFiring = keep; const c = G.cur; G.cur = 0; WEAPONS[0].ammo = WEAPONS[0].magSize; WEAPONS[0].reserve = 90; G.swapT = 0; return { n: P88.n.qd, cur: c }; });
  ok('quickdraw', r.qd.n >= 1 && r.qd.cur !== 0);
  // 2 sights + 3 scope shadow + 4 laser (smoke)
  r.light = await ev(() => +p88Light().toFixed(2));
  r.scope = await ev(() => { G.scoped = true; P.vx = 4; P.vz = 0; for (let i = 0; i < 20; i++) p88Scope(0.05); const o = +$('p88Ss').style.opacity; G.scoped = false; p88Scope(0.05); P.vx = 0; return o; });
  ok('scopeshadow', r.scope > 0.2);
  r.murky = await ev(() => { SMK.clouds.push({ x: P.x, z: P.z - 3, y: P.y, R: 3, t: 0, life: 10, kind: 'x' }); const k = p88Murky({ x: P.x, z: P.z }, { x: P.x, z: P.z - 8 }); SMK.clouds.pop(); return k; });
  ok('lasersmoke', r.murky > 0);
  // 13 height chevrons + 14 radar tag + 29 rumble
  r.rad = await ev(() => { P88B.radT = 2.2; p88bRadHud(0.016); const el = $('p88Rad'); return { shown: !!el && getComputedStyle(el).display !== 'none' && +getComputedStyle(el).opacity > 0 }; });
  // 15 map stamp
  r.stamp = await ev(() => { P88B.stampDone = null; P88B.hold0 = 1; G.holdT = 0; p88bStampTick(); return { n: P88B.n.stamp, clock: p88bClock() }; });
  ok('stamp', r.stamp.n >= 1 && /\d\d:\d\d/.test(r.stamp.clock));
  await p.waitForTimeout(1600); await shot('stamp');
  // 16 kill tags
  r.tags = await ev(() => { const keep = p10Left; p10Left = () => 1; const e = enemies.find(q => q.entry && !isFriend(q)); e.hp = 5; e.spawnProt = 0; e.group.position.set(P.x + 5, P.y, P.z); const n0 = P88B.n.tags; damageEnemy(e, 100, false, null); p10Left = keep; return { n: P88B.n.tags - n0 }; });
  ok('buzzer', r.tags.n >= 1);
  // 17 names on hover
  r.hover = await ev(() => { const e = enemies.find(q => q.entry && q.hp > 0 && q.group.visible); if (!e) return 'none'; const q = e.group.position; camera.position.set(q.x, q.y + 1.3, q.z + 6); camera.lookAt(q.x, q.y + 1.2, q.z); camera.updateMatrixWorld(); P.x = q.x; P.z = q.z + 6; P.y = q.y; P.yaw = 0; P.pitch = 0;
    for (let i = 0; i < 4; i++) { P88B.hvF = 0; p88bHover(); } return { text: $('p88Nm') ? $('p88Nm').textContent : '', n: P88B.n.hover }; });
  // 20 swinging lamps / 21 leaves via the world shot
  r.world = await ev(() => { const n0 = P88B.n.swing + P88B.n.leaf; const hg = (MPL.hangs || [])[0], tr = P88B.trees[0], t = hg ? { x: hg.o.position.x, y: hg.o.position.y - 0.55, z: hg.o.position.z } : tr ? { x: tr.x, y: tr.y, z: tr.z } : null; if (!t) return 'none';
    camera.position.set(t.x, t.y, t.z + 1.1); camera.lookAt(t.x, t.y, t.z); camera.updateMatrixWorld(); p88bShotWorld(); return { n: P88B.n.swing + P88B.n.leaf - n0, kind: hg ? 'lamp' : 'tree' }; });
  ok('world', r.world === 'none' || r.world.n >= 1);
  // 22 explosions shake props
  r.props = await ev(() => { const c = (MPL.react || []).find(q => q.live && !q.fly); if (!c) return 'none'; const n0 = P88B.n.topple + (c.fly ? 1 : 0); explode(new THREE.Vector3(c.o.position.x + 7, c.o.position.y, c.o.position.z), null, 4); G.health = 1e9; return { fly: !!c.fly, fall: !!c.p88fall, kind: c.kind }; });
  // 23 wet prints, 24 dust, 25 moths: counters after a few ticks
  r.prints = await ev(() => { const pd = (MPL.puddles || [])[0]; if (!pd) return 'no puddles'; const keep = [P.x, P.z, P.y]; P.onGround = true; G.state = 'playing'; P.x = pd.x; P.z = pd.z; P.y = pd.y; P88B.wet.delete('P'); p88bPrints(); const n0 = P88B.n.print;
    for (let k = 1; k <= 6; k++) { P.x = pd.x + pd.r + k * 0.8; P.y = groundAt(P.x, P.z, pd.y + 0.3); p88bPrints(); } [P.x, P.z, P.y] = keep; return { n: P88B.n.print - n0 }; });
  ok('prints', r.prints === 'no puddles' || r.prints.n >= 3);
  // 27 body falls (already fired by the kill above), 28 cloth
  r.cloth = await ev(() => { P88B.eye0 = 1.7; P.eye = 1.0; const n0 = P88B.n.swish; p88bCloth(0.016); P.eye = 1.7; return { n: P88B.n.swish - n0, fall: P88B.n.fall }; });
  ok('cloth', r.cloth.n >= 1); ok('bodyfall', r.cloth.fall >= 1);
  // 30 team-mate reactions + 18 cones + 26 crack: counters
  r.counts = await ev(() => Object.assign({}, P88.n, P88B.n));

  /* ---------- GLASS */
  r.glass = await ev(() => {
    const i = P77B.pane.findIndex(q => !q.broken); if (i < 0) return 'no glass';
    const pn = P77B.pane[i]; const nx = pn.ax ? 0 : 1, nz = pn.ax ? 1 : 0;
    // stand 3 m in front of the pane, aim at it
    camera.position.set(pn.x + nx * 3, pn.y, pn.z + nz * 3); camera.lookAt(pn.x, pn.y, pn.z); camera.updateMatrixWorld();
    const pistol = WEAPONS.findIndex(w => w.def.cat === 'pi' || w.def.cat === 'smg' || w.def.cat === 'ar'); const keep = G.cur; G.cur = pistol >= 0 ? pistol : G.cur;
    const strong = /^(sg|sr|mr|lmg|la)$/.test(WEAPONS[G.cur].def.cat);
    p77ShotGlass(); const c1 = P88C.crack.has(i) ? P88C.crack.get(i).hits : 0, b1 = pn.broken;
    if (!strong) { camera.lookAt(pn.x + 0.2 * (pn.ax ? 1 : 0), pn.y + 0.2, pn.z + 0.2 * (pn.ax ? 0 : -1)); camera.updateMatrixWorld(); }
    p77ShotGlass(); const c2 = P88C.crack.has(i) ? P88C.crack.get(i).hits : 0;
    window.__p188pane = i; G.cur = keep;
    return { i, strong, c1, c2, b1, broken: pn.broken, shards: P88C.n.shard, cracks: P88C.n.crack };
  });
  ok('glasscrack', r.glass === 'no glass' || r.glass.strong || (r.glass.c1 === 1 && r.glass.c2 === 2 && !r.glass.b1));
  if (r.glass.i !== undefined) { const pn = await ev(i => { const q = P77B.pane[i]; return { x: q.x, y: q.y, z: q.z, ax: q.ax }; }, r.glass.i);
    const side = await ev(pn => { const nx = pn.ax ? 0 : 1, nz = pn.ax ? 1 : 0; const a = groundAt(pn.x + nx * 2.2, pn.z + nz * 2.2, pn.y), b = groundAt(pn.x - nx * 2.2, pn.z - nz * 2.2, pn.y); return Math.abs(a - (pn.y - 1.2)) < Math.abs(b - (pn.y - 1.2)) ? 1 : -1; }, pn);
    r.glassStand = await look({ px: pn.x + (pn.ax ? 0 : 1) * 2.2 * side, pz: pn.z + (pn.ax ? 1 : 0) * 2.2 * side, py: pn.y - 1.3, x: pn.x, y: pn.y, z: pn.z }); }
  await p.waitForTimeout(800); await shot('glass_cracked');
  r.glass2 = await ev(() => { const i = window.__p188pane; if (i === undefined) return 'none'; const pn = P77B.pane[i]; const nx = pn.ax ? 0 : 1, nz = pn.ax ? 1 : 0; camera.position.set(pn.x + nx * 3, pn.y, pn.z + nz * 3); camera.lookAt(pn.x, pn.y, pn.z); camera.updateMatrixWorld(); if (!pn.broken) p77ShotGlass(); const br = pn.broken; const n = P88C.n.shard; return { broken: br, shards: n, crackGone: !P88C.crack.has(i) }; });
  ok('glassbreak', r.glass2 === 'none' || (r.glass2.broken && r.glass2.shards >= 10 && r.glass2.crackGone));
  await p.waitForTimeout(250); await shot('glass_flying');
  r.glass3 = await ev(() => { for (let k = 0; k < 400; k++) p88cShardsTick(1 / 60); const live = P88C.shL.filter(s => s.on), rest = live.filter(s => s.rest).length; return { live: live.length, rest, landed: P88C.n.land, minY: Math.min(...live.map(s => s.y)).toFixed(2) }; });
  ok('shardsland', r.glass2 === 'none' || r.glass3.rest >= 5);
  await p.waitForTimeout(600); await shot('glass_floor');
  r.glassReset = await ev(() => { brkReset(); return { on: P88C.shL.filter(s => s.on).length, cracks: P88C.crack.size, panes: P77B.pane.filter(q => q.broken).length }; });
  ok('glassreset', r.glassReset.on === 0 && r.glassReset.cracks === 0);

  /* ---------- WATER */
  await start(wmap);
  r.water = await ev(() => {
    const wm = P88C.wm.length; if (!wm) return { wm: 0, map: curMap };
    // find water near the player: spiral search
    let spot = null; for (let rr = 2; rr < 120 && !spot; rr += 2) for (let a = 0; a < 24; a++) { const x = P.x + Math.cos(a / 24 * TAU) * rr, z = P.z + Math.sin(a / 24 * TAU) * rr, y = P88C_WY(x, z), tp = P88C_TOP(x, z); if (!isNaN(y) && (isNaN(tp) || tp < y) && Math.abs(x) < ARENA - 8 && Math.abs(z) < ARENA - 8) { spot = { x, z, y }; break; } }
    window.__p188w = spot; return { wm, map: curMap, spot };
  });
  ok('watermeshes', r.water.wm > 0 && r.water.spot);
  if (r.water.spot) {
    r.ripple = await ev(() => {
      const s = window.__p188w; // stand on the shore, camera above the spot looking down at it
      camera.position.set(s.x, s.y + 5, s.z + 7); camera.lookAt(s.x, s.y, s.z); camera.updateMatrixWorld();
      P88C.a = null; p88cGrid(); const any = P88C.any;
      const okI = p88cImpulse(s.x, s.z, 2, 0.6); for (let k = 0; k < 20; k++) p88cSim(); let e = 0; for (const v of P88C.a) e += Math.abs(v);
      // the ring spread: energy at 1.5 m from the centre
      const N = P88C.N, c = P88C.S / (N - 1), q = Math.round((s.x + 1.5 - (P88C.cx - P88C.S / 2)) / c), r = Math.round((s.z - (P88C.cz - P88C.S / 2)) / c), ring = Math.abs(P88C.a[r * N + q]);
      p88cOverlay(); p88cOverlayDraw(); P88C.ov.visible = true; P88C.act = 5;
      return { any, imp: okI, energy: +e.toFixed(2), ring: +ring.toFixed(4), wy: +P88C.wy.toFixed(2) };
    });
    ok('ripple', r.ripple.any > 50 && r.ripple.imp && r.ripple.energy > 0.5);
    r.bullet = await ev(() => { const s = window.__p188w, n0 = P88C.n.drop; hitEffects({ point: new THREE.Vector3(s.x, s.y, s.z), face: { normal: new THREE.Vector3(0, 1, 0) }, object: P88C.wm[0] }, false); return { drops: P88C.n.drop - n0 }; });
    ok('splash', r.bullet.drops >= 6);
    // hold the camera while the ripples render
    r.wStand = await ev(() => { const s = window.__p188w; let best = null; for (let a = 0; a < 16; a++) for (const d of [4, 6, 8, 11, 14, 18]) { const x = s.x + Math.cos(a / 16 * TAU) * d, z = s.z + Math.sin(a / 16 * TAU) * d; if (isNaN(P88C_WY(x, z)) && groundAt(x, z, s.y + 3) > s.y - 0.2) { best = { px: x, pz: z }; break; } if (best) break; } return best; });
    if (r.wStand) await look(Object.assign({ x: r.water.spot.x, y: r.water.spot.y, z: r.water.spot.z, py: r.water.spot.y + 0.7 }, r.wStand));
    await ev(() => { const s = window.__p188w; P88C.a = null; p88cGrid(); p88cImpulse(s.x, s.z, 2, 0.6); p88cImpulse(s.x + 1.5, s.z + 1, 1.5, 0.5); P88C.act = 6; });
    await p.waitForTimeout(500); await shot('water_ripples');
    r.blast = await ev(() => { const s = window.__p188w, n0 = P88C.n.drop; explode(new THREE.Vector3(s.x, s.y + 0.2, s.z), null, 5); G.health = 1e9; return { drops: P88C.n.drop - n0 }; });
    ok('blastsplash', r.blast.drops >= 30);
    await p.waitForTimeout(300); await shot('water_blast');
    r.drops = await ev(() => { for (let k = 0; k < 120; k++) p88cDropsTick(1 / 60); return P88C.dl.filter(d => d.on).length; });
    ok('dropsfall', r.drops < 40);
    // wading
    r.wade = await ev(() => { const s = window.__p188w, keep = [P.x, P.z, P.y]; P.x = s.x; P.z = s.z; P.y = s.y - 0.6; P.onGround = true; P.vx = 5; P.vz = 0; P88C.stepT = 0; P88C.wadeT = 0; const x0 = P.x; p88cWade(0.05); const slowed = P.x < x0; const dep = P88C.wade; [P.x, P.z, P.y] = keep; P.vx = 0; return { depth: +dep.toFixed(2), slowed, steps: P88C.n.steps }; });
    ok('wade', r.wade.depth > 0.3 && r.wade.slowed);
    // grenade sinks
    r.nade = await ev(() => { const s = window.__p188w, m = new THREE.Object3D(); m.position.set(s.x, s.y - 0.1, s.z); const g = { m, vx: 6, vy: -8, vz: 0, fuse: 3, kind: 'frag' }; grenadesInFlight.push(g); p88cWorld(0.05); grenadesInFlight.splice(grenadesInFlight.indexOf(g), 1); return { vx: +g.vx.toFixed(2), vy: g.vy, n: P88C.n.nade }; });
    ok('nadesink', r.nade.vx < 6 && r.nade.vy >= -1.4);
  }
  r.waterCount = await ev(() => Object.assign({}, P88C.n));
  r.err = await p.evaluate(() => { const e = document.getElementById('errBox') || document.querySelector('.err-box'); return e && e.offsetParent ? e.textContent.slice(0, 300) : ''; });
  ok('noerror', !r.err);
  console.log(JSON.stringify(r, null, 1));
  console.log(bad.length ? 'FAILED: ' + bad.join(', ') : 'ALL OK');
};
