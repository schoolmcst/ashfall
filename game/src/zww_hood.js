/* ================================================================== WONDER WEAPONS on LULLABY LANE
   THE LEAF BLOWER: No. 5's, with the bag still on. Hold it on a crowd and it blows them off the lawn: a hard gust that
   throws everything in front of you back, and a trail of leaves that keeps cutting whatever walks through it.
   It is the reward for finishing the story and a rare pull from the mystery crate. The weapons of the old zombies maps
   (THE BONG CANNON, THE PRESSURE GUN...) are in the crate too: one wonder weapon at a time. */
ZWW.lullaby = { id: 'blower', base: 'hellfire', name: 'THE LEAF BLOWER', desc: 'get off the lawn · leaves keep cutting whatever walks through them', mag: 12, reserve: 72, interval: 0.4, col: 0xff8a2a };
const ZWWB = [];
function zwwBlow(w) {
  const cp = Math.cos(P.pitch || 0), dir = new THREE.Vector3(-Math.sin(P.yaw) * cp, Math.sin(P.pitch || 0), -Math.cos(P.yaw) * cp), org = new THREE.Vector3(P.x, (P.y || 0) + (P.eye || 1.6) - 0.2, P.z), range = 12, cos = Math.cos(0.46);
  for (const e of enemies.slice()) {
    if (!e.zombie) continue; const g = e.group.position, dx = g.x - org.x, dy = g.y + 1 - org.y, dz = g.z - org.z, d = Math.hypot(dx, dy, dz);
    if (d > range || (dx * dir.x + dy * dir.y + dz * dir.z) / (d || 1) < cos || !gridClear(P.x, P.z, g.x, g.z, P.y || 0, g.y)) continue;
    const push = new THREE.Vector3(dx, 0, dz).normalize(), k = 1 - d / range * 0.4;
    damageEnemy(e, e.boss ? e.maxHp * 0.015 / Math.max(1, zombGunMul(true)) : zwwDmg(w, 0.75 * k), false, push, true, 'player');
    if (enemies.includes(e) && !e.boss) { const s = 1.6 * k; if (gridClear(g.x, g.z, g.x + push.x * s, g.z + push.z * s, g.y, g.y)) { g.x += push.x * s; g.z += push.z * s; } e.stunT = Math.max(e.stunT || 0, 0.7); e.atkT = 0; }
  }
  const cols = [0xc8641e, 0xe0a030, 0x9a3a16, 0x6a8a2a];
  for (let i = 0; i < 26; i++) { const s = 0.8 + Math.random() * 9, sp = s * 0.16; puff(org.x + dir.x * s + rnd(-sp, sp), org.y + dir.y * s + rnd(-sp, sp) * 0.6, org.z + dir.z * s + rnd(-sp, sp), { color: cols[i & 3], size: 0.07 + Math.random() * 0.06, grow: 0.02, life: 0.9, vx: dir.x * 9, vy: 0.5 + Math.random(), vz: dir.z * 9, op: 0.95 }); }
  for (const s of [4, 8]) ZWWB.push({ x: org.x + dir.x * s, y: P.y || 0, z: org.z + dir.z * s, t: 4, hit: 0, w }); while (ZWWB.length > 14) ZWWB.shift();
  try { burst(0.5, 1300, 0.32, 'bandpass'); tone(190, 0.42, 0.14, 'sawtooth', 240); } catch (e) {}
}
{ const old = zwwFire; zwwFire = function (w) { return w && w.ww === 'blower' ? zwwBlow(w) : old.apply(this, arguments); }; }
{ const old = zwwTick; zwwTick = function (dt) {
  old.apply(this, arguments);
  for (let i = ZWWB.length - 1; i >= 0; i--) { const b = ZWWB[i]; if ((b.t -= dt) <= 0) { ZWWB.splice(i, 1); continue; } const a = NOW * 6 + i; if (Math.random() < dt * 22) puff(b.x + Math.cos(a) * rnd(0.3, 1.5), b.y + rnd(0.1, 1.3), b.z + Math.sin(a) * rnd(0.3, 1.5), { color: [0xc8641e, 0xe0a030, 0x9a3a16][i % 3], size: 0.09, grow: 0.02, life: 0.7, vx: -Math.sin(a) * 3, vy: 0.4, vz: Math.cos(a) * 3, op: 0.9 }); if ((b.hit -= dt) <= 0) { b.hit = 0.45; for (const e of enemies.slice()) { if (!e.zombie || e.boss) continue; const g = e.group.position; if (Math.hypot(g.x - b.x, g.z - b.z) < 1.7 && Math.abs(g.y - b.y) < 2) damageEnemy(e, zwwDmg(b.w, 0.16), false, null, true, 'player'); } } }
}; }
{ const old = zwwClear; zwwClear = function () { old.apply(this, arguments); ZWWB.length = 0; }; }
// which one it is this game: the crate deals any of them, the story always gives the leaf blower
const zwwHas = () => !!(Z.wwOn && Z.guns && Z.guns.some(g => Z.wwOn.has(g)));
{ const _zf = zwwGive; zwwGive = function (map) {
  if (curMap !== 'lullaby') return _zf.apply(this, arguments);
  const crate = map !== undefined && map === curMap && !ZS.done, keys = Object.keys(ZWW); if (crate && zwwHas()) return false;
  const old = Z.guns && Z.guns.findIndex(g => Z.wwOn && Z.wwOn.has(g)); Z.wwKey = crate && Math.random() < 0.6 ? keys[(Math.random() * keys.length) | 0] : 'lullaby'; const b = ZWW[Z.wwKey].base;
  Z.wwOn = new Set(); if (old >= 0) { G.cur = old; Z.guns[old] = 'sidearm'; } return _zf.call(this, b ? Z.wwKey : map);
}; }
