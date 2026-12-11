// picture of a car alarm (MAP=dustwater SHOTS=dir)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', map = process.env.MAP || 'dustwater';
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  await ev(m => startMatch('tdm', { map: m }), map); await p.waitForTimeout(1500);
  await ev(() => { G.loadT = 0; G.holdT = 0; hideLoadScreen(); G.health = G.maxHp = 1e9; for (const e of enemies) { e.frozen = true; } }); await p.waitForTimeout(1000);
  const r = await ev(() => { const c = P86B.cars[0]; if (!c) return 'no car'; P.x = c.x + (c.along ? 0 : 5); P.z = c.z + (c.along ? 5 : 0); P.y = groundAt(P.x, P.z, 3); P.yaw = Math.atan2(-(c.x - P.x), -(c.z - P.z)); P.pitch = -0.1;
    p86bAlarm(c); c.ph = 0.1; c.alarm = 60; p86bAlarmTick(0.01); const l = c.lights[0]; return { c: { x: c.x, y: c.y, z: c.z, along: c.along }, n: c.lights.length, vis: l.visible, op: l.material.opacity, inScene: l.parent === scene, pos: l.position.toArray().map(v => +v.toFixed(2)) }; });
  console.log(JSON.stringify(r));
  await ev(() => { P86B.lightsOn = true; }); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, 'p186_caralarm.png') });
  const r2 = await ev(() => { const c = P86B.cars[0]; return { op: c.lights[0].material.opacity, ph: +c.ph.toFixed(2), vis: c.lights[0].visible }; }); console.log(JSON.stringify(r2));
};
