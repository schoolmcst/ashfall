// film strips of the 1.2.221 animations. WHAT=guns GUNS=a,b (reload + shot), WHAT=act ACTS=plate,joint.., WHAT=body BODY=kneel,cart,bike,climb,crawl,down,float,heal,air,swim. SHOTS=dir TAG=x; sheets: python3 test/_animsheet.py <dir>
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x', what = process.env.WHAT || 'guns';
  const arg = { what, W: +(process.env.W || 480), guns: (process.env.GUNS || 'marc,kv47').split(','), acts: (process.env.ACTS || 'plate,nug,brownie,joint,streak,field,work,nail,hands,grab,build,ladder,swim,zip,float,crawl').split(','), body: (process.env.BODY || 'kneel,cart,bike,climb,crawl,down,float,heal,air,swim').split(','), T: process.env.T ? process.env.T.split(',').map(Number) : null };
  await p.evaluate(m => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); window.GS_EV('startMatch')('tdm', { map: m }); }, process.env.MAP || 'dustwater');
  await p.waitForFunction(() => window.GS_EV('G.state') === 'playing', null, { timeout: 90000, polling: 500 }); await p.waitForTimeout(1200);
  const r = await p.evaluate(a => window.GS_EV(`(${String(a => {
    G.noRender = true; G.holdT = 0; G.loadT = 0; G.health = G.maxHp = 1e9; const sh = [], err = [], Q = { info: [] }; for (const e of enemies) { e.group.visible = false; e.reactT = 999; e.think = 1e9; }
    renderer.setPixelRatio(1); renderer.setSize(a.W, a.W * 0.625, false); camera.aspect = 1.6; camera.updateProjectionMatrix();
    const snap = n => { renderer.info.reset(); const q = G.noRender; G.noRender = false; renderFrame(); G.noRender = q; sh.push([n, renderer.domElement.toDataURL('image/jpeg', 0.88)]); };
    const step = n => { for (let i = 0; i < n; i++) { P.recoilAcc = 0; G.ads = 0; G.adsOn = false; animateViewmodel(1 / 60, 0, false, false); a2Bits(1 / 60); } };
    if (a.what === 'guns') for (const id of a.guns) {
      equipClass({ p: id, s: 'sidearm', e: 'frag', k: 'none', factory: true }); if (WEAPONS[0].def.id !== id) equipClass({ p: 'marc', s: id, e: 'frag', k: 'none', factory: true });
      const i = WEAPONS.findIndex(w => w.def.id === id); G.cur = i; gunObjs.forEach((g, k) => g.visible = k === i); G.swapT = 0; P84.raise = 0; const w = WEAPONS[i]; A2.sw = null; w.reserve = 99;
      const u = gunObjs[i].userData; Q.info.push(id + ':' + ['ch', 'bcg', 'ham', 'bolt', 'pump', 'lever', 'cyl', 'brk'].filter(k => u[k]).join('+'));
      w.ammo = w.magSize; G.shotT = 9; step(20); snap(id + '_0hip'); G.shotT = 0; w.ammo--; const cyc = u.bolt || u.lever || u.pump || id === 'magnum' ? [0.04, 0.2, 0.32, 0.5, 0.7, 0.9] : [0.03]; let t = 0; G.kick = 0; for (const c of cyc) { while (t < c) { step(1); t += 1 / 60; } snap(id + '_1shot' + c.toFixed(2)); }
      w.ammo = 0; G.shotT = 9; startReload(); const D = G.reloadDur; const P0 = a.T || (P87.sh ? [0.03, 0.1, 0.16, 0.22, 0.27, 0.32, 0.6, 0.97] : [0.12, 0.25, 0.35, 0.45, 0.55, 0.66, 0.76, 0.81, 0.85, 0.89, 0.95]);
      for (const c of P0) { while (G.reloading && 1 - G.reloadT / D < c) { G.reloadT -= 1 / 60; if (P87.sh) p87ShellTick(); if (G.reloadT <= 0) { G.reloading = false; break; } step(1); } if (G.reloading) snap(id + '_2rl' + c.toFixed(2)); } G.reloading = false; P87.sh = null; w.ammo = w.magSize;
    }
    if (a.what === 'swap') { equipClass({ p: 'marc', s: 'sidearm', e: 'frag', k: 'none', factory: true }); P84.raise = 0; step(30); snap('swap_0'); switchWeapon(1); let n = 0; for (const f of [3, 7, 12, 17, 23, 30, 40]) { while (n < f) { G.swapT = Math.max(0, G.swapT - 1 / 60); step(1); n++; } snap('swap_' + (f + 10)); }
      G.swapT = 0; for (const eq of ['frag', 'molotov']) { equipClass({ p: 'marc', s: 'sidearm', e: eq, k: 'none', factory: true }); P84.raise = 0; G.swapT = 0; step(20); for (const t of [0.1, 0.24, 0.36, 0.6]) { G.grenades = 2; G.nadeHold = G.time - 1; window.UT_T = t; step(3); snap('nade' + eq + '_' + t.toFixed(2)); } window.UT_T = null; G.nadeHold = null; step(20); } }
    if (a.what === 'act') { a2Build(); equipClass({ p: 'marc', s: 'sidearm', e: 'frag', k: 'none', factory: true }); P84.raise = 0; for (const k of a.acts) for (const t of a.T || (A2_ACT[k].hold ? [0.2, 0.5, 0.8, 1] : [0.1, 0.25, 0.4, 0.55, 0.7, 0.85])) {
      window.A2_FORCE = { k, t, d: 1 }; NOW = 3 + t * 0.9; A2.sq = t * 5; if (k === 'ladder') P.y = t * 1.5; if (k === 'build') A2.hit = 0.3 * t; step(4); a2Tick(0.001); step(1); snap(k + '_' + t.toFixed(2)); if (k === 'ladder') P.y = 0; } window.A2_FORCE = null; }
    if (a.what === 'body') { const e = enemies.find(q => q.entry && q.rig.hq); e.group.visible = true; gunObjs[G.cur].visible = false; e.spawnProt = 0; const g = e.group, S = LAYOUT.spawns || {}; const X = P.x, Z = P.z, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), o = (() => { let b = null, bd = -1; for (let x = -26; x <= 26; x += 2) for (let z = -26; z <= 26; z += 2) { if (groundAt(x, z, 1, 0.3) > 0.1) continue; let d = 99; for (const q of boxes) { const dx = Math.max(q.minx - x, x - q.maxx, 0), dz = Math.max(q.minz - z, z - q.maxz, 0), h = Math.hypot(dx, dz); if (h < d) d = h; } if (d > bd) { bd = d; b = { x, z }; } } Q.info.push('air ' + bd.toFixed(1) + ' ' + b.x + ',' + b.z); return b; })(), Y = P.y; e.net = null;
      const base = () => { g.position.set(o.x, Y, o.z); g.rotation.set(0, 0.6, 0); e.abK = {}; e.abV = 0; e.abFd = false; e.abY = undefined; e.climb = null; e.downed = false; e.brFloat = null; e.veh = null; e.tgt = null; e.aim = 0; e.crouchK = 0; e.crouchy = false; window.AB_FORCE = null; e.rig.hips.position.z = 0; };
      const cam = (h, d, yaw) => { camera.position.set(g.position.x + Math.sin(yaw) * d, g.position.y + h + 0.5, g.position.z + Math.cos(yaw) * d); camera.lookAt(g.position.x, g.position.y + h, g.position.z); camera.fov = 50; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
      const mv = M.mode; for (const b of a.body) { base(); const v = b === 'cart' || b === 'bike' ? vhMake(0, b, o.x, o.z, 0.6) : null; if (v) { v.steer = 0.7; v.g.visible = true; v.g.rotation.set(0, 0.6, 0, 'YXZ'); }
        for (const t of [0, 1, 2]) { e.spawnProt = 0; if (e.p8b) e.p8b.scale.setScalar(0.001); NOW = 4 + t * 0.37;
          for (let i = 0; i < 40; i++) { const dt = 1 / 60;
            if (['kneel', 'heal', 'air', 'swim'].includes(b)) { window.AB_FORCE = b; animEnemy(e, dt, 0); }
            else if (v) { e.veh = v; e.abIn = 1; abDrive(e, v, dt); e.abIn = 0; }
            else if (b === 'climb') { e.climb = { t: [0.12, 0.4, 0.62][t], dur: 0.9, x0: o.x, z0: o.z, x1: o.x + Math.sin(0.6) * 0.8, z1: o.z + Math.cos(0.6) * 0.8, y0: Y, y1: Y + 1.5 }; const k = e.climb.t / 0.9, up = smooth(0, 0.65, k), fw = smooth(0.35, 1, k); g.position.set(o.x + Math.sin(0.6) * 0.8 * fw, Y + 1.5 * up, o.z + Math.cos(0.6) * 0.8 * fw); e.abIn = 1; abClimb(e, dt); e.abIn = 0; }
            else if (b === 'crawl' || b === 'down') { e.downed = true; e.abIn = 1; if (b === 'down') g.rotation.x = -1.25; abCrawl(e, dt / 3, b === 'crawl'); e.abIn = 0; }
            else if (b === 'float') { e.brFloat = { t: 0 }; g.position.y = Y + 14; e.abIn = 1; abFloat(e, dt); e.abIn = 0; } }
          e.group.updateMatrixWorld(true); cam(b === 'crawl' || b === 'down' ? 0.3 : 0.95, 3.1, [0.6 + 0.7, 0.6 + 1.57, 0.6 - 0.8][t]); snap(b + '_' + t); }
        if (v) v.g.parent && v.g.parent.remove(v.g); }
      base(); }
    return { sh, info: Q.info, err: [A2.err, AB.err] }; })})(${JSON.stringify(a)})`), arg);
  for (const [n, u] of r.sh) fs.writeFileSync(path.join(out, `an_${tag}_${n}.jpg`), Buffer.from(u.split(',')[1], 'base64')); return { n: r.sh.length, info: r.info, err: r.err };
};
