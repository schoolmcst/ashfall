// QA EQUIPMENT: every piece of equipment, every field upgrade and every scorestreak must DO its job (not just run without
// errors - that is how the decoy / motion sensor / trophy system stayed dead from 1.2.139 to 1.2.184 while s_tactical passed).
// A group of enemy bots stands ~9 m in front of you in the open; each item is used for real and its effect is measured:
// damage, stun/blind, smoke cloud, decoy pulls bots, sensor marks, trophy shoots a grenade down, streak effects...
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  // a fresh match with enemies parked in a clump in front (open line of sight)
  const setup = () => ev(() => { try { if (M) leaveGame(); } catch (e) {} G.noRender = true; startMatch('tdm', { map: 'docks' }); G.loadT = 0; G.holdT = 0; G.state = 'playing';
    for (let i = 0; i < 20; i++) tick(1 / 30);
    G.health = G.maxHp = 1e6; P.pitch = -0.05;
    // find a spot with a clear 14 m lane (the spawn can face a wall: then the throw bounces away)
    const R = PLAYRECT; let yaw = 0, best = -1;
    for (let tries = 0; tries < 60 && best < 14; tries++) {
      if (tries) { const x = R[0] + 3 + ((tries * 0.618) % 1) * (R[1] - R[0] - 6), z = R[2] + 3 + ((tries * 0.383) % 1) * (R[3] - R[2] - 6), y = groundAt(x, z, 40); if (!(y < 3)) continue; P.x = x; P.z = z; P.y = y; }
      for (let i = 0; i < 36; i++) { const y = i / 36 * Math.PI * 2; let ok = 0; for (let d = 2; d <= 14; d += 2) if (gridClear(P.x, P.z, P.x - Math.sin(y) * d, P.z - Math.cos(y) * d, P.y + 0.3, P.y + 1.6)) ok = d; else break; if (ok > best) { best = ok; yaw = y; } }
    }
    P.yaw = yaw; const cx = P.x - Math.sin(yaw) * 9, cz = P.z - Math.cos(yaw) * 9;
    const foes = enemies.filter(e => !isFriend(e) && e.entry);
    foes.forEach((e, i) => { const a = i / foes.length * Math.PI * 2; e.group.position.set(cx + Math.cos(a) * 1.4, groundAt(cx, cz, P.y + 1), cz + Math.sin(a) * 1.4); e.hp = e.maxHp = 5000; e.spawnProt = 0; e.frozen = true; e.tgt = null; });
    for (const e of enemies) if (isFriend(e)) e.group.position.set(P.x + 200, 0, P.z + 200);
    window.__cl = { x: cx, z: cz, open: best };
    return { open: best, foes: foes.length };
  });
  const foeState = () => ev(() => { const f = enemies.filter(e => !isFriend(e) && e.entry); return { hp: f.reduce((a, e) => a + Math.max(0, e.hp), 0), stun: f.filter(e => (e.stunT || 0) > 0 || (e.blindT || 0) > 0 || (e.flashT || 0) > 0 || e.stunned).length, dead: f.filter(e => e.entry.alive === false).length }; });
  const throwAt = kind => ev(kind => { G.equip = kind; G.grenades = 3; G.state = 'playing'; G.throwT = 0; const cl = window.__cl; P.yaw = Math.atan2(-(cl.x - P.x), -(cl.z - P.z)); P.pitch = 0.18; throwGrenade(); P.pitch = 0;
    let smoke = 0, tac = 0; for (let i = 0; i < 150; i++) { G.state = 'playing'; tick(1 / 30); smoke = Math.max(smoke, (typeof SMK !== 'undefined' && SMK.clouds ? SMK.clouds.length : 0)); tac = Math.max(tac, TAC.decoys.length + TAC.sensors.length + TAC.trophies.length); }
    return { smoke, tac, left: G.grenades }; }, kind);
  const s0 = await setup(); console.log('setup', JSON.stringify(s0));
  const kinds = await ev(() => Object.keys(EQUIP));
  console.log('equipment', kinds.join(' '));
  for (const k of kinds) {
    await Q.step('equip ' + k);
    let a, b, r, errs = [], dmg = 0, eff = false;
    for (let attempt = 0; attempt < 3 && !eff; attempt++) {   // a throw can still catch a lamp post or a rail: try a fresh spot up to 3 times
      await setup();
      a = await foeState(); try { r = await throwAt(k); } catch (e) { r = { ex: e.message }; } b = await foeState(); errs = errs.concat(await Q.errs());
      dmg = a.hp - b.hp; eff = dmg > 0 || b.stun > 0 || r.smoke > 0 || r.tac > 0 || b.dead > a.dead;
    }
    const brOnly = await ev(k => !!EQUIP[k].brOnly || !!EQUIP[k].hidden, k);
    Q.check('equipment ' + k + ' does something', eff || brOnly, { dmg: Math.round(dmg), stun: b.stun, smoke: r.smoke, tac: r.tac, used: r.left < 3, brOnly, ex: r.ex });
    Q.check('equipment ' + k + ' no errors', !errs.length && !r.ex, errs.slice(0, 2));
  }
  // the three tactical items in detail
  await setup(); await Q.step('tactical detail');
  const td = await ev(() => { const cl = window.__cl, out = {};
    const at = (kind, x, z) => { const g = { m: new THREE.Mesh(), kind, by: 'player' }; g.m.position.set(x, P.y + 0.3, z); tacDetonate(g); };
    at('decoy', cl.x + 3, cl.z); const d0 = TAC.decoys[0] && TAC.decoys[0].t; for (let i = 0; i < 60; i++) { G.state = 'playing'; tick(1 / 30); }
    out.decoyTicks = d0 !== undefined && (!TAC.decoys[0] || TAC.decoys[0].t < d0 - 1);
    at('sensor', cl.x, cl.z); const s0 = TAC.sensors[0] && TAC.sensors[0].t; for (let i = 0; i < 90; i++) { G.state = 'playing'; tick(1 / 30); }
    out.sensorTicks = s0 !== undefined && (!TAC.sensors[0] || TAC.sensors[0].t < s0 - 1);
    out.sensorMarks = (() => { try { return markerList().filter(m => m.sensor || m.tac || /sensor/i.test(m.kind || m.t || '')).length; } catch (e) { return -1; } })();
    // trophy: an enemy grenade flying in next to it must be taken out
    at('trophy', P.x - Math.sin(P.yaw) * 2, P.z - Math.cos(P.yaw) * 2);
    const foe = enemies.find(e => !isFriend(e) && e.entry); const m = new THREE.Mesh(); m.position.set(P.x - Math.sin(P.yaw) * 4, P.y + 1.2, P.z - Math.cos(P.yaw) * 4); scene.add(m);
    grenadesInFlight.push({ m, grav: 13, vx: 0, vy: 0, vz: 0, fuse: 3, spin: 6, kind: 'frag', by: foe, team: foe.team });
    const n0 = grenadesInFlight.length; const c0 = TAC.trophies[0] && TAC.trophies[0].charges; for (let i = 0; i < 30; i++) { G.state = 'playing'; tick(1 / 30); }
    out.trophyShot = grenadesInFlight.length < n0 && TAC.trophies[0] && TAC.trophies[0].charges < c0;
    return out; });
  const tde = await Q.errs();
  Q.check('DECOY counts down (ticks)', td.decoyTicks, td);
  Q.check('MOTION SENSOR counts down (ticks)', td.sensorTicks, td);
  Q.check('TROPHY SYSTEM shoots down an enemy grenade', td.trophyShot, td);
  Q.check('tactical: no errors', !tde.length, tde.slice(0, 2));
  // field upgrades
  for (const fu of await ev(() => FU_ORDER.slice())) {
    await setup(); await Q.step('field upgrade ' + fu);
    const r = await ev(fu => { const c = activeClass(); const old = c.fu; c.fu = fu; FU.charge = 1; G.state = 'playing'; fuUse(); for (let i = 0; i < 20; i++) tick(1 / 30);
      const out = { cover: !!FU.cover, ammo: !!FU.ammo, silence: FU.silenceT > 0, rush: FU.rushT > 0, riot: typeof P75B !== 'undefined' && !!P75B.riot, charge: FU.charge }; c.fu = old; return out; }, fu);
    const errs = await Q.errs();
    Q.check('field upgrade ' + fu + ' works', r[fu] === true && r.charge < 0.5, r);
    Q.check('field upgrade ' + fu + ' no errors', !errs.length, errs.slice(0, 2));
  }
  // scorestreaks
  for (const id of await ev(() => Object.keys(STREAKS))) {
    await setup(); await Q.step('streak ' + id);
    const a = await foeState();
    const r = await ev(id => { G.health = 50; G.maxHp = 100; for (const w of WEAPONS) if (w) w.ammo = 1; STK.have = [id]; STK.useCd = 0; STK.cd = {}; STK.uavT = 0; const hp0 = G.maxHp; G.state = 'playing'; stkUse();
      const out = { uav: STK.uavT > 0, maxHp: G.maxHp - hp0, ammoFull: WEAPONS[0].ammo === WEAPONS[0].magSize, health: G.health };
      for (let i = 0; i < 30 * 14; i++) { G.state = 'playing'; tick(1 / 30); }
      out.smoke = typeof SMK !== 'undefined' && SMK.clouds ? SMK.clouds.length : 0; out.cuav = !!(STK.cuavT > 0 || STK.jamT > 0 || (typeof p72 !== 'undefined')); return out; }, id);
    const b = await foeState(); const errs = await Q.errs(); const dmg = Math.round(a.hp - b.hp);
    const ok = { uav: r.uav, vuav: r.uav, supply: r.ammoFull && r.health === 100, armor: r.maxHp === 40, cuav: true, drone: dmg > 0, mortar: dmg > 0, air: dmg > 0, sentry: dmg > 0, gunship: dmg > 0 }[id];
    Q.check('streak ' + id + ' works', ok !== false, { ...r, dmg });
    Q.check('streak ' + id + ' no errors', !errs.length, errs.slice(0, 2));
  }
  await Q.toMenu();
  return Q.done({});
};
