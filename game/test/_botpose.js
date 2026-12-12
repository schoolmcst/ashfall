// bots' bone angles over time in a live match (looks for twisting / drift / sinking). MAP=, SECS=, SHOTS=dir bp_*.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', secs = +(process.env.SECS || 20), map = process.env.MAP || 'spire';
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  await ev(m => startMatch('tdm', { map: m }), map);
  await p.waitForTimeout(1500);
  await ev(() => { G.loadT = 0; G.holdT = 0; });
  await p.waitForTimeout(1000);
  await ev(() => { G.health = G.maxHp = 1e9; G.state = 'playing'; try { hideLoadScreen(); } catch (e) {} G.holdT = 0; window.__BP = {}; });
  // make two bots hurt + retreating, one flashed, one diving: the reactions that add to bones
  await ev(() => { const b = enemies.filter(e => e.entry); if (b[0]) { b[0].retreat = true; b[0].hp = 20; b[0].maxHp = 100; b[0].tgt = 'P'; } if (b[1]) b[1].stunT = 3; if (b[2]) b[2].p87dive = 0.7; if (b[3]) { b[3].p72arm = 0.3; b[3].p72snap = 0.28; } });
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < secs * 1000) {
    await ev(() => { const R = window.__BP; for (const e of enemies) { if (!e.rig || !e.entry) continue; const r = e.rig, k = e.entry.name, o = R[k] || (R[k] = { tz: 0, tx: 0, ty: 0, hz: 0, hy: 0, dy: 0, dyMin: 0, nan: 0, rootY: 0, flip: 0, ly: null });
      const g = e.group.position, gr = groundAt(g.x, g.z, g.y + 0.4), vals = [r.torso.rotation.x, r.torso.rotation.y, r.torso.rotation.z, r.hips.rotation.z, r.head.rotation.y, g.y];
      if (vals.some(v => !isFinite(v))) o.nan++;
      o.tx = Math.max(o.tx, Math.abs(r.torso.rotation.x)); o.ty = Math.max(o.ty, Math.abs(r.torso.rotation.y)); o.tz = Math.max(o.tz, Math.abs(r.torso.rotation.z)); o.hz = Math.max(o.hz, Math.abs(r.hips.rotation.z)); o.hy = Math.max(o.hy, Math.abs(r.head.rotation.y));
      o.dy = Math.max(o.dy, g.y - gr); o.dyMin = Math.min(o.dyMin, g.y - gr);
      if (o.ly !== null) { let d = e.group.rotation.y - o.ly; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 1.2) o.flip++; } o.ly = e.group.rotation.y; } });
    n++; await p.waitForTimeout(250);
    if (n === 20 || n === 40) { await ev(() => { const b = enemies.filter(e => e.entry && e.hp > 0); const e = b[0]; if (!e) return; const g = e.group.position; P.x = g.x + Math.sin(e.group.rotation.y + 1) * 3; P.z = g.z + Math.cos(e.group.rotation.y + 1) * 3; P.y = groundAt(P.x, P.z, g.y + 1.5); P.yaw = Math.atan2(-(g.x - P.x), -(g.z - P.z)); P.pitch = -0.1; }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'bp_' + n + '.png') }).catch(() => {}); }
  }
  return ev(n => { const R = window.__BP, f = v => +v.toFixed(2); const rows = {}; for (const k in R) { const o = R[k]; rows[k] = [f(o.tx), f(o.ty), f(o.tz), f(o.hz), f(o.hy), f(o.dy), f(o.dyMin), o.nan, o.flip]; } return { samples: n, cols: 'torsoX torsoY torsoZ hipsZ headY aboveGround belowGround nan yawFlips', rows }; }, n);
};
