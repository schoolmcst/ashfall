// 1.2.177: HOT BOX mode (hbx / ohbx) on its three maps only + the killcam replays your death (your soldier, his shots, you fall)
module.exports = async p => {
  const bad = []; const check = (n, ok, v) => { console.log(n, JSON.stringify(v)); if (!ok) bad.push(n); };
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes,#prBoot')) o.remove(); });
  // ---- modes and map picking
  const mp = await X(() => {
    const hb = [], other = [], ohb = [];
    for (let i = 0; i < 60; i++) { hb.push(pickMapFor('random', 'hbx')); other.push(pickMapFor('random', 'tdm')); ohb.push(pickMapFor('town', 'ohbx')); }
    return { modes: !!(MODES.hbx && MODES.ohbx), order: MODE_ORDER.includes('hbx') && MODE_ORDER.includes('ohbx'), hb: [...new Set(hb)].sort(), ohb: [...new Set(ohb)].sort(),
      leak: other.filter(m => HBX_MAPS.includes(m)), keep: pickMapFor('drivethru', 'hbx'), tdmSel: pickMapFor('drivethru', 'tdm'),
      hidden: HBX_MAPS.every(m => MAPS[m] && MAPS[m].hidden), ohbase: MODES.ohbx.base, online: MODES.ohbx.online };
  });
  check('modes registered', mp.modes && mp.order && mp.online && mp.ohbase === 'tdm', mp);
  const HB6 = ['drivethru', 'dryroom', 'lockup', 'nursery', 'rollingtray', 'smokeshack'];
  check('HOT BOX picks only its 6 maps', mp.hb.length === 6 && mp.hb.every(m => HB6.includes(m)) && mp.ohb.every(m => HB6.includes(m)), mp.hb);
  check('other modes never get them', mp.leak.length === 0 && mp.tdmSel !== 'drivethru' && mp.hidden, mp);
  check('a picked HOT BOX map is kept', mp.keep === 'drivethru', mp.keep);
  // ---- a match on each map: starts, bots spawn on the map, a kill scores for the team
  for (const map of ['smokeshack', 'rollingtray', 'drivethru', 'dryroom', 'nursery', 'lockup']) {
    await X(m => { try { leaveGame(); } catch (e) {} startMatch('hbx', { map: m, mapSel: m, score: 50, time: 5, perTeam: 6, custom: true }); }, map);
    for (let i = 0; i < 160; i++) { await p.waitForTimeout(400); if (await X(() => G.state === 'playing' && !(G.holdT > 0))) break; }
    const r = await X(() => {
      G.noRender = true;
      const pr = MAPS[curMap].play, inside = e => e.group.position.x >= pr[0] - 1 && e.group.position.x <= pr[1] + 1 && e.group.position.z >= pr[2] - 1 && e.group.position.z <= pr[3] + 1;
      const foe = enemies.find(e => e.entry && !isFriend(e)), s0 = M.teamScore.slice();
      foe.spawnProt = 0; G.holdT = 0; damageEnemy(foe, 9999, false, new THREE.Vector3(0, 0, 1));
      for (let i = 0; i < 60; i++) tick(1 / 30);
      return { map: curMap, mode: M.mode, def: M.def.name, bots: enemies.length, inside: enemies.filter(inside).length, s0, s1: M.teamScore.slice(), respawn: M.def.respawn, me: [+P.x.toFixed(1), +P.z.toFixed(1)] };
    });
    check('HOT BOX on ' + map, r.map === map && r.mode === 'hbx' && r.bots >= 10 && r.inside === r.bots && r.s1[0] === r.s0[0] + 1, r);
    await X(() => { G.noRender = false; });
  }
  // ---- the killcam replay
  await X(() => { try { leaveGame(); } catch (e) {} startMatch('tdm', { map: 'stackyard', score: 999, time: 10, perTeam: 4, custom: true }); });
  for (let i = 0; i < 160; i++) { await p.waitForTimeout(400); if (await X(() => G.state === 'playing' && !(G.holdT > 0))) break; }
  const kc = await X(() => {
    const sp = LAYOUT.spawn[0]; Object.assign(P, { x: sp.x, z: sp.z, y: sp.y || 0 }); P.yaw = Math.atan2(sp.x, sp.z); G.spawnProt = 0;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), e = enemies.find(x => x.entry && !isFriend(x));
    for (const o of enemies) if (o !== e) o.group.position.y = -500;
    G.potgTest = true; G.noRender = true; const sx = P.x, sz = P.z;
    for (let i = 0; i < 120; i++) { P.x = sx + Math.cos(P.yaw) * Math.sin(i / 40) * 2; P.z = sz - Math.sin(P.yaw) * Math.sin(i / 40) * 2; G.health = 999; e.group.position.set(sx + fx * 10, P.y, sz + fz * 10); tick(1 / 60); }
    const nb = POTG.buf.length; G.health = 100; G.killer = e; G.state = 'playing'; hurtPlayer(500, e.group.position.x, e.group.position.z);
    const dc = G.dc, a = { state: G.state, nb, rp: !!(dc && dc.rp), len: dc && dc.rp && +dc.rp.len.toFixed(2), meVis: !!(dc && dc.rp && dc.rp.me.group.visible), you: !!(kcYou.s && kcYou.s.parent) };
    const dy0 = dying.length; let maxShots = 0, steps = 0;
    while (G.dc && G.dc.rp && !G.dc.rp.done && steps < 600) { updateDeathCam(1 / 60); steps++; maxShots = Math.max(maxShots, G.dc.rp.shots); }
    a.done = !!(G.dc && G.dc.rp && G.dc.rp.done); a.shots = maxShots; a.steps = steps; a.body = dying.length > dy0 && dying[dying.length - 1].e.fx180 === true; a.youAfter = !!(kcYou.s && kcYou.s.parent);
    a.kcT = +G.dc.kcT.toFixed(2);
    for (let i = 0; i < 400 && G.state === 'deathcam'; i++) tick(1 / 30);
    a.after = G.state; G.potgTest = false; G.noRender = false;
    return a;
  });
  check('killcam replays your death', kc.rp && kc.meVis && !kc.you && kc.done && kc.shots >= 3 && kc.body && !kc.youAfter && kc.len > 1.5, kc);
  check('the killcam ends normally', kc.after !== 'deathcam', kc.after);
  // ---- no recording (nothing to replay): the old killcam with the marker
  const old = await X(() => {
    G.state = 'playing'; respawnPlayer && 0; POTG.buf = []; const e = enemies.find(x => x.entry && !isFriend(x)); G.killer = e; G.health = 1; hurtPlayer(500, e.group.position.x, e.group.position.z);
    return { rp: !!(G.dc && G.dc.rp), kc: G.dc && G.dc.kcT, state: G.state };
  });
  check('no recording = old killcam', !old.rp && old.state === 'deathcam', old);
  await X(() => { try { leaveGame(); } catch (e) {} });
  console.log(bad.length ? 'FAILED: ' + bad.join(', ') : 'ALL OK');
};
