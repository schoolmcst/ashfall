// 1.2.211 REAL UTILITY (utilhq.js): every throwable becomes its Blender model in flight, the pin stays in the hand, the spoon flies off,
// resting grenades lie on the ground, the gadgets deploy as their models, the item shows in your hand while you aim. SHOTS=dir ut_*.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {}, bad = [], map = process.env.MAP || 'carwash';
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const shot = n => p.screenshot({ path: path.join(out, 'utg_' + n + '.png'), timeout: 120000 }).catch(() => {});
  const ok = (k, c) => { if (!c) bad.push(k); };
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  await p.waitForFunction(() => window.UT_MAKE && window.UT_MAKE('frag'), null, { timeout: 30000 });
  await ev(m => startMatch('tdm', { map: m }), map); await p.waitForTimeout(1500);
  await ev(() => { G.loadT = 0; G.holdT = 0; }); await p.waitForTimeout(1200);
  await ev(() => { G.health = G.maxHp = 1e9; for (const e of enemies) { e.hp = 1e9; e.frozen = true; e.spawnProt = 0; e.group.position.x += 200; } G.state = 'playing'; try { hideLoadScreen(); } catch (e) {} G.holdT = 0; });
  const KINDS = ['frag', 'semtex', 'stun', 'hotbox', 'skunk', 'decoy', 'sensor', 'trophy', 'molotov', 'healsmoke', 'puppet', 'knife'];
  r.throws = await ev(K => { const o = {}; P.pitch = 0.25;
    for (const k of K) { if (!EQUIP[k]) { o[k] = 'no equip'; continue; } G.equip = k; G.grenades = 3; G.throwT = 0; G.state = 'playing'; const n0 = grenadesInFlight.length, s0 = UT.spoons.length;
      throwGrenade(); const g = grenadesInFlight[grenadesInFlight.length - 1]; if (grenadesInFlight.length === n0) { o[k] = 'not thrown'; continue; }
      updateGrenades(0.016); const pin = g.utIn && utPart(g.utIn, 'pin'), sp = g.utIn && utPart(g.utIn, 'spoon');
      o[k] = { model: g.m.name, pinGone: pin ? !pin.visible : null, spoonFlew: UT.spoons.length - s0, flame: !!g.utFlame };
      if (!g.proj) g.fuse = 99; }
    return o; }, KINDS);
  for (const k of KINDS) { const t = r.throws[k]; ok('model_' + k, t && t.model === 'ut_' + k); }
  ok('pin', r.throws.frag.pinGone === true && r.throws.stun.pinGone === true); ok('spoon', r.throws.frag.spoonFlew === 1); ok('flame', r.throws.molotov.flame);
  // let them land: they must lie on the ground, not float
  r.rest = await ev(() => { for (let i = 0; i < 240; i++) updateGrenades(1 / 60); const o = {};
    for (const g of grenadesInFlight) { if (!g.utIn || g.stuck) continue; const b = new THREE.Box3(); g.m.updateMatrixWorld(true); g.m.traverse(o => { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (o.isMesh && v) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); const gy = groundAt(g.m.position.x, g.m.position.z, g.m.position.y + 0.1); o[g.kind] = { gap: +(b.min.y - gy).toFixed(3), rest: !!g.utRest }; }
    o.spoonsResting = UT.spoons.filter(q => q.rest).length; return o; });
  for (const k in r.rest) if (r.rest[k].gap !== undefined) ok('rest_' + k, r.rest[k].rest && Math.abs(r.rest[k].gap) < 0.02);
  // picture: the grenades lined up on the floor in front of you
  await ev(K => { grenadesInFlight.forEach(g => { if (!g.proj) g.fuse = 99; }); const list = grenadesInFlight.filter(g => g.utIn); P.yaw = 0; P.pitch = -0.62;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); list.forEach((g, i) => { const s = (i - (list.length - 1) / 2) * 0.13; g.m.position.set(P.x + fx * 0.9 - fz * s, groundAt(P.x, P.z, P.y + 0.5) + 0.09, P.z + fz * 0.9 + fx * s); g.vx = g.vy = g.vz = 0; g.utRest = { yaw: i * 0.7, roll: i % 2 ? 1 : -1 }; });
    for (let i = 0; i < 5; i++) updateGrenades(1 / 60); for (const g of list) g.spin = 0; UT.held && (UT.held.visible = false); }, KINDS);
  await ev(() => { S.fov = 55; try { applySetting && applySetting('fov', 55); } catch (e) {} });
  await p.waitForTimeout(1500); await shot('floor');
  // gadgets
  r.tac = await ev(() => { grenadesInFlight.forEach(g => { scene.remove(g.m); }); grenadesInFlight.length = 0; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), o = {};
    [['decoy', -0.5], ['sensor', 0], ['trophy', 0.6]].forEach(([k, s]) => tacDetonate({ kind: k, m: { position: new THREE.Vector3(P.x + fx * 1.6 - fz * s, P.y + 0.3, P.z + fz * 1.6 + fx * s) }, by: 'player' }));
    for (const k of ['decoys', 'sensors', 'trophies']) o[k] = TAC[k].map(t => !!t.m.userData.ut); tacTick(0.5);
    const t = TAC.trophies[0]; o.trophyBaseStill = t ? Math.abs((t.m.userData.ut.children.find(c => c.name === 'utp_body').rotation.y + t.m.rotation.y)) < 1e-6 : null; P.pitch = -0.45; return o; });
  ok('tac', r.tac.decoys[0] && r.tac.sensors[0] && r.tac.trophies[0] && r.tac.trophyBaseStill);
  await p.waitForTimeout(1500); await shot('gadgets');
  // in your hand while you aim
  for (const k of ['frag', 'stun', 'hotbox', 'molotov', 'knife']) {
    await ev(k => { tacClear(); G.equip = k; G.grenades = 3; G.nadeHold = G.time - 0.6; P.pitch = 0.05; }, k); await p.waitForTimeout(1200);
    r['held_' + k] = await ev(() => ({ vis: !!(UT.held && UT.held.visible), k: UT.heldK, t: +UT.heldT.toFixed(2) }));
    ok('held_' + k, r['held_' + k].vis && r['held_' + k].k === k); await shot('held_' + k);
  }
  await ev(() => { G.nadeHold = null; });
  r.bad = bad; console.log(JSON.stringify(r, null, 1)); console.log(bad.length ? 'FAIL ' + bad.join(',') : 'ALL OK');
};
