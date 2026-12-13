// 1.2.190: mud/hay/bark textures, weather under roofs, craters (polish190a.js); breakable props (polish190b.js). SHOTS=dir p190_*.png, PART=a,b
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {}, bad = [], part = process.env.PART || 'a,b';
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const shot = n => p.screenshot({ path: path.join(out, 'p190_' + n + '.png'), timeout: 120000 }).catch(() => {});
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
  if (part.includes('a')) {
    /* ---------- textures */
    await start('ridgeline');
    r.tex = await ev(() => { const o = {}; for (const k of ['mud', 'graveMud', 'hay', 'deadGrass', 'bark']) { const m = MAT[k]; o[k] = m ? (m.map === TEX.concrete.map ? 'CONCRETE' : m.userData.p90 ? 'fixed' : 'other') : 'none'; } return o; });
    ok('tex', !Object.values(r.tex).includes('CONCRETE'));
    // a mud / hay surface picture: find a mesh with that material
    r.texSpot = await ev(() => { const o = {}; scene.traverse(m => { if (!m.isMesh || !m.geometry || !m.material) return; for (const k of ['mud', 'hay']) if (m.material === MAT[k] && !o[k]) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld), c = b.getCenter(new THREE.Vector3()); o[k] = [+c.x.toFixed(1), +b.max.y.toFixed(1), +c.z.toFixed(1)]; } }); return o; });
    if (r.texSpot.hay) { const h = r.texSpot.hay; await ev(() => { G.noRender = false; }); await look({ px: h[0] + 2.5, pz: h[2] + 2.5, x: h[0], y: h[1] - 0.3, z: h[2] }); await p.waitForTimeout(2500); await shot('hay'); }
    /* ---------- weather under roofs: force rain, run the particle step, count drops under a roof */
    await start('blackwell');
    r.wx = await ev(() => { GA.forceWx = 'rain'; ambStart(); const roofAt = p90Roof; // put the player inside: the highest roof cell near the middle
      let best = null; for (let x = -30; x <= 30; x += 2) for (let z = -30; z <= 30; z += 2) { const g = groundAt(x, z, 0.6), h = roofAt(x, z); if (!best && h - g > 2.4 && Math.abs(x) < 30 && Math.abs(z) < 30) best = { x, z, g, h }; }
      if (!best) return { none: 1 }; P.x = best.x; P.z = best.z; P.y = best.g; camera.position.set(P.x, P.y + 1.7, P.z);
      for (let f = 0; f < 90; f++) ambTick(1 / 30);
      const pa = AMB.pts.geometry.attributes.position.array; let under = 0, n = 0; for (let j = 0; j < pa.length; j += 3) { n++; const h = roofAt(pa[j], pa[j + 2]); if (h > -900 && pa[j + 1] < h - 0.3) under++; }
      GA.forceWx = null; return { spot: best, n, under, moved: P90.n.drop }; });
    ok('rainunderroof', r.wx.none || r.wx.under === 0);
    r.indoorWx = await ev(() => { const keep = curMap; const m = MAPS[curMap]; const was = m.indoor; m.indoor = true; GA.forceWx = 'rain'; const k = ambPick(); m.indoor = was; GA.forceWx = null; return k; });
    ok('indoornowx', r.indoorWx === '');
    /* ---------- craters: hard ground (spire concrete) */
    await start('spire');
    r.hard = await ev(() => { let s = null; for (let rr = 4; rr < 40 && !s; rr += 2) for (let a = 0; a < 20; a++) { const x = P.x + Math.cos(a / 20 * TAU) * rr, z = P.z + Math.sin(a / 20 * TAU) * rr, g = groundAt(x, z, P.y + 0.5); if (Math.abs(g - P.y) > 0.05) continue; let flat = true; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (Math.abs(groundAt(x + dx, z + dz, g + 0.4) - g) > 0.05) flat = false; if (flat && !(typeof P89_KIND === 'function' && P89_KIND(x, z))) { s = { x, z, y: g }; break; } }
      if (!s) return null; const n0 = P90.n.hard; explode(new THREE.Vector3(s.x, s.y + 0.1, s.z), 'grenade', 8, 0, 'test'); const c = P90.craters.find(c => c.m.visible); return { s, hard: P90.n.hard - n0, vis: !!c, y: c ? +c.m.position.y.toFixed(3) : null, rub: P90.rub ? P90.rub.count : 0, smo: P90.smo.length }; });
    ok('hardcrater', r.hard && r.hard.hard === 1 && r.hard.vis && r.hard.rub > 4);
    if (r.hard) { const s = r.hard.s; await ev(() => { G.noRender = false; for (const q of spritePool) { q.on = false; q.s.visible = false; } for (let i = 0; i < 40; i++) p90SmokeTick(1 / 20); }); await look({ px: s.x + 3, pz: s.z + 3, x: s.x, y: s.y, z: s.z }); await p.waitForTimeout(3000); await shot('crater_hard'); }
    /* ---------- craters: soft ground (dustwater sand) gets soot */
    await start('dustwater');
    r.soft = await ev(() => { let s = null; for (let rr = 0; rr < 120 && !s; rr += 1.5) for (let a = 0; a < 28; a++) { const x = P.x + Math.cos(a / 28 * TAU) * rr, z = P.z + Math.sin(a / 28 * TAU) * rr; if (Math.abs(x) > ARENA - 14 || Math.abs(z) > ARENA - 14) continue; if (P89_KIND(x, z) !== "sand") continue; let all = true; for (let xx = x - 4; xx <= x + 4 && all; xx += 1) for (let zz = z - 4; zz <= z + 4 && all; zz += 1) if (P89_KIND(xx, zz) !== 'sand') all = false; if (all) { s = { x, z, y: p89Base(x, z) }; break; } }
      if (!s) return null; const n0 = P90.n.soft; explode(new THREE.Vector3(s.x, s.y + 0.1, s.z), 'grenade', 8, 0, 'test'); let burn = 0; for (const t of P89.tiles.values()) if (t.burn) for (const v of t.burn) burn = Math.max(burn, v); for (const t of P89.tiles.values()) p89Draw(t); return { s, soft: P90.n.soft - n0, burn: +burn.toFixed(2) }; });
    ok('softsoot', r.soft && r.soft.soft === 1 && r.soft.burn > 0.5);
    if (r.soft) { const s = r.soft.s; await ev(() => { G.noRender = false; for (const q of spritePool) { q.on = false; q.s.visible = false; } for (let i = 0; i < 40; i++) p90SmokeTick(1 / 20); }); await look({ px: s.x + 3, pz: s.z + 3, x: s.x, y: s.y, z: s.z }); await p.waitForTimeout(3000); await shot('crater_sand'); }
    /* ---------- an upper floor: no crater disc floating at y 0, the scorch goes on the floor */
    r.air = await ev(() => { const n0 = P90.n.crater; explode(new THREE.Vector3(P.x, P.y + 4, P.z), 'grenade', 8, 0, 'test'); return P90.n.crater - n0; });
    ok('airburst', r.air === 0);
  }
  if (part.includes('b') && typeof (await ev(() => typeof P90B)) === 'string' && (await ev(() => typeof P90B)) !== 'undefined') {
    const maps = (process.env.PMAPS || 'spire,docks,town,metro,ruins,carwash,blackwell,smokeshack').split(',');
    r.props = {};
    for (const m of maps) {
      await start(m);
      const st = await ev(() => { const L = P90B.units; let hit = null; for (const u of L) { if (u.broken) continue; const d = Math.hypot(u.cx - P.x, u.cz - P.z); const v = u.w * u.d * u.h; if (d > 5 && d < 40 && u.h > 0.6 && (!hit || v > hit.v)) hit = { u, d, v }; } const o = { map: curMap, units: L.length, kinds: {} }; for (const u of L) o.kinds[u.mat] = (o.kinds[u.mat] || 0) + 1; if (hit) { const u = hit.u; o.test = { id: u.id, mat: u.mat, hp: u.hp, x: +u.cx.toFixed(1), z: +u.cz.toFixed(1), y: +u.y1.toFixed(1), y0: +u.y0.toFixed(1), w: +u.w.toFixed(1), d: +u.d.toFixed(1), h: +u.h.toFixed(1) }; } return o; });
      r.props[m] = st; ok('props_' + m, st.units >= (/ruins/.test(st.map) ? 2 : 5));
      if (st.test) {
        const t = st.test;
        await ev(() => { G.noRender = false; }); await look({ px: t.x + 3.2, pz: t.z + 3.2, py: t.y0, x: t.x, y: t.y0 + 0.5, z: t.z }); await p.waitForTimeout(1800);
        if (m === maps[0] || m === 'docks') await shot('prop_before_' + m);
        const res = await ev(id => { const u = P90B.units.find(u => u.id === id); for (let i = 0; i < 40 && !u.broken; i++) brkHit(u.id, 40); const boxIn = u.bx.every(b => boxes.includes(b)); const hitIn = wallMeshes.includes(u.hit); return { dead: !!u.broken, boxIn, hitIn, frags: P90B.n.frag }; }, t.id);
        ok('break_' + m, res.dead && !res.boxIn && !res.hitIn); st.res = res;
        if (m === maps[0] || m === 'docks') { await p.waitForTimeout(500); await shot('prop_break_' + m); await p.waitForTimeout(1800); await shot('prop_after_' + m); }
        const rs = await ev(id => { brkReset(); const u = P90B.units.find(u => u.id === id); return { dead: !!u.broken, boxIn: u.bx.every(b => boxes.includes(b)) }; }, t.id);
        ok('reset_' + m, !rs.dead && rs.boxIn);
      }
      // plain barrels burst and spill
      const bs = await ev(() => { const L = P90B.units.filter(u => u.leak); let best = null; for (const u of L) { const d = Math.hypot(u.cx - P.x, u.cz - P.z); if (!best || d < best.d) best = { id: u.id, d, x: u.cx, z: u.cz, y0: u.y0, kind: u.leak.kind }; } return { n: L.length, best }; });
      st.barrels = bs.n;
      if (bs.best && !r.barrel) {
        const b = bs.best; await ev(() => { G.noRender = false; }); await look({ px: b.x + 2.4, pz: b.z + 2.4, py: b.y0, x: b.x, y: b.y0 + 0.4, z: b.z }); await p.waitForTimeout(1500); await shot('barrel_before');
        const res = await ev(id => { const u = P90B.units.find(u => u.id === id); const n0 = P87B.leak.length; for (let i = 0; i < 20 && !u.broken; i++) brkHit(u.id, 40); return { dead: u.broken, leakGone: P87B.leak.indexOf(u.leak) < 0 && P87B.leak.length === n0 - 1, spill: P90B.n.spill || 0, drops: P87B.drops.filter(d => d.on).length }; }, b.id);
        await p.waitForTimeout(250); await shot('barrel_burst'); await p.waitForTimeout(2200); await shot('barrel_after');
        const rs = await ev(id => { brkReset(); const u = P90B.units.find(u => u.id === id); return { dead: u.broken, leakBack: P87B.leak.indexOf(u.leak) >= 0 }; }, b.id);
        r.barrel = Object.assign({ map: m, kind: b.kind }, res, rs); ok('barrel', res.dead && res.leakGone && res.spill > 0 && res.drops > 10 && !rs.dead && rs.leakBack);
      }
    }
    // concrete is never a prop
    r.noHard = await ev(() => P90B.units.filter(u => /concrete|brick|stone|asphalt|rock/.test(u.mat)).length); ok('nohard', r.noHard === 0);
  }
  console.log(JSON.stringify(r, null, 1));
  console.log(bad.length ? 'FAIL ' + bad.join(' ') : 'ALL OK');
};
