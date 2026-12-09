// KILLCAM pictures: a bot kills you from D m (DIST, default 14) on MAP (town); SHOTS=dir -> kc_<n>.png at several moments
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', D = +(process.env.DIST || 14), map = process.env.MAP || 'town';
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes,#prBoot')) o.remove(); });
  await X(m => { try { leaveGame(); } catch (e) {} startMatch(process.env.MODE_ID || 'tdm', { map: m, mapSel: m, score: 999, time: 10, perTeam: 4, custom: true }); }, map);
  for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await X(() => G.state === 'playing' && !(G.holdT > 0))) break; }
  await p.waitForTimeout(1000);
  await X(() => { if (!window.KC_O) { window.KC_O = updateDeathCam; updateDeathCam = function (dt) { if (window.KC_GO) return window.KC_O(dt); if (!G.dc) return window.KC_O(dt); }; } });
  const info = await X(D => { const sp = LAYOUT.spawn[0]; Object.assign(P, { x: sp.x, z: sp.z, y: sp.y || 0 }); P.yaw = Math.atan2(sp.x, sp.z); P.pitch = 0; G.spawnProt = 0;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); const e = enemies.find(x => x.entry && !isFriend(x));
    for (const o of enemies) if (o !== e) o.group.position.set(o.group.position.x + 200, o.group.position.y, o.group.position.z);
    e.group.position.set(P.x + fx * D, P.y, P.z + fz * D); e.group.rotation.y = Math.atan2(-fx, -fz) + Math.PI; e.speed = 0; e.tgt = 'P';
    e.group.visible = true; G.potgTest = true; const sx = P.x, sz = P.z, rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    for (let i = 0; i < 170; i++) { const w = Math.sin(i / 170 * Math.PI * 1.5) * 2.2; P.x = sx + rx * w; P.z = sz + rz * w; G.health = 999; e.group.position.set(sx + fx * D, P.y, sz + fz * D); tick(1 / 60); }
    G.health = 100; G.killer = e; G.health = 1; hurtPlayer(50, e.group.position.x, e.group.position.z);
    return { state: G.state, killer: e.name, kc: G.dc && G.dc.kcT, gun: e.entry && e.entry.loadout && e.entry.loadout.p }; }, D);
  console.log(JSON.stringify(info));
  const times = (process.env.TIMES || '0.3,0.9,1.6,2.2,3.2,4.2').split(',').map(Number);
  // hold real time: step the death cam by hand so every picture is the moment asked for
  let t = 0;
  for (const ts of times) {
    const st = await X(([a, b]) => { window.KC_GO = 1; let n = 0; for (let x = a; x < b - 1e-6; x += 1 / 60) { if (G.state === 'deathcam') updateDeathCam(1 / 60); n++; } window.KC_GO = 0; return { s: G.state, kcT: G.dc && +(G.dc.kcT || 0).toFixed(2), cam: camera.position.toArray().map(v => +v.toFixed(2)) }; }, [t, ts]);
    t = ts; console.log(ts, JSON.stringify(st));
    await X(() => { renderer.info.reset(); renderFrame(); });
    await p.screenshot({ path: path.join(out, 'kc_' + String(ts).replace('.', '_') + '.png') });
  }
  console.log('NO ERRORS');
};
