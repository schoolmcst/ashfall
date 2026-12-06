// PLAY OF THE GAME close-up picture: the replay soldiers are moved 3-6 m in front of you (SHOTS=dir -> potg_close.png); prints one ghost's bone angles (no nulls = whole body drawn)
// PLAY OF THE GAME, finishers, inspect by class: SHOTS=dir node run.js s_batchD.js
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {};
  const keep = () => p.evaluate(() => { const A = window.__A; if (A.G.state === 'paused') A.G.state = 'playing'; });
  const sim = async ms => { const t0 = Date.now(); while (Date.now() - t0 < ms) { await keep(); await p.waitForTimeout(150); } };
  const snap = n => p.screenshot({ path: path.join(out, n + '.png'), timeout: 120000 });
  await p.evaluate(() => { const s = document.getElementById('hcSplash'); if (s) s.remove(); });
  await p.evaluate(() => { const A = window.__A; A.startMatch('tdm', { map: 'stackyard', score: 999, time: 0, perTeam: 4, custom: true }); A.G.holdT = 0.05; A.G.loadT = 0.05; A.G.noRender = true; A.G.potgTest = true; A.G.health = A.G.maxHp = 1e6; });
  await sim(2500);
  const arena = (d = 12) => p.evaluate(d => { const A = window.__A; A.G.state = 'playing'; const sp = A.LAYOUT.spawn[0]; Object.assign(A.P, { x: sp.x, z: sp.z, y: sp.y || 0 }); A.P.yaw = Math.atan2(sp.x, sp.z); A.P.pitch = -0.05; A.M.respawnQ.length = 0;
    const fx = -Math.sin(A.P.yaw), fz = -Math.cos(A.P.yaw); A.enemies.forEach((e, i) => { const f = d + (i % 2) * 2, s = (i - 3.5) * 1.8; e.group.position.set(A.P.x + fx * f + fz * s, A.P.y, A.P.z + fz * f - fx * s); e.speed = 0; e.spawnProt = 0; e.cd = 99; }); }, d);
  // ---- a triple kill while recording
  await arena();
  await sim(2500);
  r.kills = await p.evaluate(async () => { const A = window.__A, w = ms => new Promise(q => setTimeout(q, ms)); const reds = A.enemies.filter(e => e.team === 1).slice(0, 3);
    for (const e of reds) { A.P.yaw = Math.atan2(-(e.group.position.x - A.P.x), -(e.group.position.z - A.P.z)); A.netShot && 0; for (let i = 0; i < 3; i++) { A.POTG.shots = (A.POTG.shots || 0) + 1; await w(120); } e.hp = 1; A.damageEnemy(e, 50, e === reds[1], null, false, 'player'); await w(500); if (A.G.state === 'paused') A.G.state = 'playing'; }
    await w(2200); return { pend: !!A.POTG.pend, best: A.POTG.best && A.POTG.best.kills, buf: A.POTG.buf.length }; });
  r.potg = await p.evaluate(() => { const A = window.__A; A.G.noRender = false; A.endMatch(0);
    const Pl = A.POTG.play; if (!Pl) return null; Pl.dead = new Map();
    for (const f of Pl.frames) { const fx = -Math.sin(f.p[3]), fz = -Math.cos(f.p[3]); f.e.forEach((e, i) => { const d = 3.2 + (i % 3) * 1.2, s = ((i % 3) - 1) * 1.3; e[1] = f.p[0] + fx * d + fz * s; e[2] = f.p[1]; e[3] = f.p[2] + fz * d - fx * s; e[4] = f.p[3]; }); f.p[4] = -0.15; }
    return { frames: Pl.frames.length }; });
  await p.waitForTimeout(2500); await snap('potg_close');
  r.info = await p.evaluate(() => { const A = window.__A, Pl = A.POTG.play; if (!Pl) return null; for (const [, o] of Pl.ghosts) { const R = o.rig, q = {}; for (const k of ['root','hips','torso','head','armL','armR','legL']) { const b = R[k]; if (b) q[k] = { p: b.position.toArray().map(v => +(+v).toFixed(2)), r: [b.rotation.x, b.rotation.y, b.rotation.z].map(v => +(+v).toFixed(2)), s: b.scale.toArray().map(v => +(+v).toFixed(2)) }; } q.keys = Object.keys(o).join(','); return q; } });
  return r;
};
