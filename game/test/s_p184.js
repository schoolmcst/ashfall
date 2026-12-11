// 1.2.184: countdown + 28 small details (polish184a/b/c.js). SHOTS=dir for pictures p184_*.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {}, map = process.env.MAP || 'killhouse';
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const shot = n => p.screenshot({ path: path.join(out, 'p184_' + n + '.png'), timeout: 120000 }).catch(() => {});
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); window.CD_OFF = 0; });
  // COUNTDOWN
  await ev(m => startMatch('tdm', { map: m }), map);
  await p.waitForTimeout(1500);
  r.cdHold = await ev(() => ({ on: P84.cd.on, hold: +G.holdT.toFixed(2), load: +G.loadT.toFixed(2) }));
  await ev(() => { G.loadT = 0; G.holdT = 2.6; });
  await p.waitForTimeout(900);
  r.cd3 = await ev(() => { const o = document.getElementById('cdOv'); return o ? { show: o.classList.contains('show'), n: o.dataset.n, txt: o.querySelector('.cd-n').textContent, mode: o.querySelector('.cd-mode').textContent } : null; });
  await ev(() => { G.holdT = 2.6; }); await p.waitForTimeout(250); await shot('countdown');
  await ev(() => { G.holdT = 0.02; }); await p.waitForTimeout(350);
  r.go = await ev(() => { const o = document.getElementById('cdOv'); return { go: o.classList.contains('go'), txt: o.querySelector('.cd-n').textContent, hold: G.holdT, raise: P84.raise > 0 }; });
  await shot('go');
  await p.waitForTimeout(1500);
  await ev(() => { G.health = G.maxHp = 1e9; for (const e of enemies) { if (!isFriend(e)) { e.hp = 1e9; } e.frozen = true; } });
  // 1 chamber
  r.chamber = await ev(() => { const w = WEAPONS[G.cur]; w.reserve = 200; w.ammo = 10; G.reloading = false; startReload(); finishReload(); const a = w.ammo; w.ammo = 0; startReload(); finishReload(); return { tac: a, mag: w.magSize, empty: w.ammo }; });
  // 2 mag drop
  r.mag = await ev(() => { const w = WEAPONS[G.cur]; w.ammo = 3; G.reloading = false; startReload(); G.reloadT = G.reloadDur * 0.6; p84MagTick(0.016); return { mags: P84.mags.length }; });
  await p.waitForTimeout(1600);
  r.magRest = await ev(() => P84.mags.map(q => ({ rest: q.rest, y: +q.m.position.y.toFixed(2) })));
  // 3 dip at a teammate
  r.dip = await ev(() => { const mate = enemies.find(e => isFriend(e) && e.entry); if (!mate) return 'no mate'; G.reloading = false;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); mate.group.position.set(P.x + fx * 3, P.y, P.z + fz * 3); P.pitch = Math.atan2(1.2 - (P.eye || 1.7), 3);
    for (let i = 0; i < 30; i++) p84DipTick(0.016); const w = WEAPONS[G.cur]; w.ammo = 20; G.fireT = 0; shoot(); const blocked = w.ammo === 20;
    mate.group.position.set(P.x - fx * 20, P.y, P.z - fz * 20); for (let i = 0; i < 30; i++) p84DipTick(0.016); return { blocked, after: P84.dip }; });
  // 5 mount: a crate in front at chest height
  r.mount = await ev(() => { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.25, 0.4), new THREE.MeshBasicMaterial()); b.position.set(P.x + fx * 0.7, P.y + 0.62, P.z + fz * 0.7); b.rotation.y = P.yaw; b.updateMatrixWorld(); scene.add(b); wallMeshes.push(b);
    G.adsOn = true; P.onGround = true; P.vx = P.vz = 0; P.prone = false; P84.mT = 0; for (let i = 0; i < 20; i++) p84MountTick(0.016);
    const on = P84.mountOn, w = WEAPONS[G.cur]; w.ammo = 20; G.fireT = 0; const p0 = P.pitch; G.lastKickT = -9; shoot(); const kM = P.pitch - p0;
    wallMeshes.splice(wallMeshes.indexOf(b), 1); scene.remove(b); P84.mT = 0; for (let i = 0; i < 20; i++) p84MountTick(0.016); const p1 = P.pitch; G.lastKickT = -9; w.ammo = 20; shoot(); const kN = P.pitch - p1; G.adsOn = false; P.pitch = 0;
    return { on, off: !P84.mountOn, kMounted: +kM.toFixed(4), kFree: +kN.toFixed(4) }; });
  // 6 wet gun
  r.wet = await ev(() => { AMB.kind = 'rain'; P84.roof = false; P84.roofT = 9; for (let i = 0; i < 300; i++) p84WetTick(0.016); const d = P84.drops.length, k = P84.wet; AMB.kind = ''; return { wet: +k.toFixed(2), drops: d }; });
  await p.waitForTimeout(400); await shot('wetgun');
  // 14 body + 16 breath + 17 pain + 18 flash arm
  await p.waitForTimeout(800);
  r.body = await ev(() => ({ body: !!P84.body, vis: P84.body && P84.body.group.visible }));
  await ev(() => { P.pitch = -1.1; }); await p.waitForTimeout(900); await shot('legs');
  r.legs = await ev(() => ({ torso: P84.body ? P84.body.rig.torso.scale.x : null })); await ev(() => { P.pitch = 0; });
  r.breath = await ev(() => { P84.sprintT = 4.5; G.sprintEnd = -9; p84BreathTick(0.016); return +P84.breath.toFixed(2); });
  r.pain = await ev(() => { const h = G.health = 100; G.maxHp = 100; P84.hurtT = -9; G.spawnProt = 0; hurtPlayer(10, P.x + 3, P.z); const t = P84.hurtT; G.health = G.maxHp = 1e9; return { hurt: t > 0 }; });
  r.arm = await ev(() => { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); stunPlayerAt({ x: P.x + fx * 3, y: P.y + (P.eye || 1.7), z: P.z + fz * 3 }); return +P84.armT.toFixed(2); });
  await p.waitForTimeout(300); await shot('flasharm');
  // 7 + 8 smoke
  r.smoke = await ev(() => { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); smkCloud({ x: P.x + fx * 6, y: P.y, z: P.z + fz * 6 }, 'hotbox', true); const c = SMK.clouds[SMK.clouds.length - 1];
    for (let i = 0; i < 160; i++) smkTick(0.016); const w = WEAPONS[G.cur]; w.ammo = 20; G.fireT = 0; P.pitch = 0; camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); camera.updateMatrixWorld(); G.lastShotTime = -9; shoot();
    const holes = c.sprites.filter(q => q.hole > 0).length, blocks = smokeBlocks({ x: P.x, y: 1.6, z: P.z }, { x: P.x + fx * 12, y: 1.6, z: P.z + fz * 12 });
    return { cells: c.cells.length, sprites: c.sprites.length, holes, blocks }; });
  await p.waitForTimeout(600); await shot('smokehole');
  await ev(() => smkClear());
  // 11 glass
  r.glass = await ev(() => { if (!P77B.pane.length) return 'no panes'; const i = 0, pn = P77B.pane[i]; p77Break(i); const sh = P84B.shN;
    P.x = pn.x; P.z = pn.z; P.y = groundAt(pn.x, pn.z, pn.y - pn.h / 2 + 0.3); P.onGround = true; P84B.last = { x: P.x - 0.8, z: P.z }; P84B.crunchD = 0; const c0 = P84B.crunches || 0; p84bCrunchTick(0.016); return { shards: sh, crunch: (P84B.crunches || 0) > c0 }; });
  // 19 spot + 20 callout + 21 watching + 22 glint + 23 compare
  r.spot = await ev(() => { const e = enemies.find(x => !isFriend(x) && x.entry); if (!e) return 'none'; damageEnemy(e, 1, false, new THREE.Vector3(0, 0, -1)); return P84C.spot.has(e); });
  r.call = await ev(() => { const b = enemies.find(x => isFriend(x) && x.entry && !x.net), e = enemies.find(x => !isFriend(x) && x.entry); if (!b || !e) return 'none'; b.tgt = e; P84C.callT = -99; P84C.callSeen = new WeakMap(); p84cCallTick(); return { calls: P84C.calls || 0, area: P84C.lastCall || '' }; });
  await p.waitForTimeout(300); await shot('callout');
  r.watch = await ev(() => { window.P84_WATCH = 3; p84cWatchTick(); const o = document.getElementById('p84Watch'); const on = o && o.classList.contains('on'), t = o && o.textContent; delete window.P84_WATCH; return { on, t }; });
  r.cmp = await ev(() => { const b = M.br; M.br = { phase: 0 }; BRL.near = { k: 'gun', gun: 'kv47', tier: 2 }; let ok; try { p84cCmpTick(); const o = document.getElementById('p84Cmp'); ok = o && o.classList.contains('on') && o.querySelectorAll('.r').length; } finally { M.br = b; BRL.near = null; } return ok; });
  await p.waitForTimeout(200); await shot('compare');
  await ev(() => { const o = document.getElementById('p84Cmp'); if (o) o.classList.remove('on'); });
  // 26 lobby inspect + 27 voice lines
  r.inspect = await ev(() => RL_IDLE.includes('inspect'));
  r.voice = await ev(() => Object.keys(P84_VOICE).length);
  // 9 lamps + 10 dust on a night map
  await ev(() => startMatch('tdm', { map: 'docks_night' })); await p.waitForTimeout(2500); await ev(() => { G.holdT = 0.01; G.loadT = 0; }); await p.waitForTimeout(1200);
  r.lamps = await ev(() => { const H = MPL.hangs.find(h => !h.p84dead); if (!H) return 'no lamps'; const b = H.o.children[H.o.children.length - 1], v = new THREE.Vector3(); b.getWorldPosition(v);
    P.x = v.x + 3; P.z = v.z; P.y = groundAt(P.x, P.z, v.y - 1); const ey = P.y + (P.eye || 1.7);
    P.yaw = Math.atan2(-(v.x - P.x), -(v.z - P.z)); P.pitch = Math.atan2(v.y - ey, Math.hypot(v.x - P.x, v.z - P.z)); camera.position.set(P.x, ey, P.z); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    const n0 = P84B.lampsShot || 0; p84bShot(); const byShot = (P84B.lampsShot || 0) > n0; if (!byShot) p84bBreakLamp({ h: H, b });
    const L = GL.lamps[0]; if (L) p84bBreakLamp({ L }); return { byShot, dead: !!H.p84dead, glDead: L ? L.l.intensity : 'none', hangs: MPL.hangs.length }; });
  r.dust = await ev(() => { let ok = 1; try { p84bDust({ x: P.x, y: 0.2, z: P.z }); } catch (e) { ok = String(e); } return ok; });
  // 28 bullet cam
  await ev(() => { delete window.BC_OFF; S.p184Bc = true; const e = enemies.find(x => !isFriend(x)); const to = e ? e.group.position.clone().setY(1.4) : new THREE.Vector3(P.x - 40, 1.4, P.z); camera.updateMatrixWorld(); P84C.cand = { t: G.time, from: camera.position.clone(), to, d: 40, head: true }; endMatch(M.myTeam); });
  r.bc = await ev(() => ({ bc: !!P84C.bc, over: M.over }));
  await ev(() => { for (let i = 0; i < 12; i++) p84cBcStep(0.05); }); await p.waitForTimeout(500); await shot('bulletcam');
  await ev(() => { for (let i = 0; i < 80 && P84C.bc; i++) p84cBcStep(0.05); });
  r.bcEnd = await ev(() => ({ bc: !!P84C.bc, over: M.over, state: G.state }));
  // 25 seasons in the back room
  await ev(() => { try { leaveGame(); } catch (e) {} try { showScreen('menu'); } catch (e) {} });
  await p.waitForTimeout(1500);
  r.seasons = {};
  for (const s of ['halloween', 'spring', 'summer', 'autumn']) {
    await ev(k => { P84C.force = k; }, s); await p.waitForTimeout(1800);
    r.seasons[s] = await ev(() => ({ season: P84C.season, kids: P84C.sg ? P84C.sg.children.length : 0, vis: P84C.sg ? P84C.sg.visible : null, screen: curScreen }));
    await shot('room_' + s);
  }
  r.err = await ev(() => ({ a: P84.err || 0, b: P84B.err || 0, c: P84C.err || 0 }));
  return r;
};
