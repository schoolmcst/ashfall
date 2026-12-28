// MUNCHIES and the zombies story: the six tapes, the knocking freezer, the scarecrow, walking through the bus, props that must not break.
//   node game/test/run.js game/test/s_munchstory.js
module.exports = async page => {
  const ev = s => page.evaluate(s => window.GS_EV(s), s), wait = ms => page.waitForTimeout(ms), out = {}; let bad = 0; const ok = (k, v, info) => { out[k] = v ? 'OK' : 'FAIL'; if (info !== undefined) out[k] += ' ' + JSON.stringify(info); if (!v) bad++; };
  await ev(`document.querySelectorAll('.onb-ov').forEach(o => o.remove()); localStorage.removeItem('ashfall.ztapes.munchies'); MST.heard = null; G.noRender = true; ZV.enabled = false; startMatch('tdm', { map: 'munchies', bots: 0 }); 0`); await wait(1500);
  // step the game by hand: NOW moves too
  await ev(`window.__st = n => { for (let i = 0; i < n; i++) { NOW += 1 / 30; tick(1 / 30); } }; G.holdT = 0; G.state = 'playing'; hurtPlayer = () => {}; 0`); await ev(`__st(30); 0`);
  ok('sheets fit', !(await ev('MNS.full || 0'))); ok('six tapes', (await ev('MNS.tapes.length')) === 6);
  const put = (x, y, z) => `P.x=${x};P.z=${z};P.y=${y};P.vx=P.vz=0;if('vy' in P)P.vy=0;G.health=G.maxHp||100;`;
  // each tape: stand on the floor next to it, the prompt shows, USE plays it
  for (let i = 0; i < 6; i++) {
    const r = await ev(`(() => { const t = MNS.tapes.find(q => q.i === ${i}); let best = null; for (let a = 0; a < 24 && !best; a++) for (const d of [0.6, 0.8, 1.0, 1.2]) { const x = t.x + Math.cos(a / 24 * TAU) * d, z = t.z + Math.sin(a / 24 * TAU) * d, y = groundAt(x, z, t.y + 0.1); if (y === undefined || t.y - y > 1.4 || t.y - y < -0.2) continue; const p = { x, z }; const bx = boxes.some(b => x > b.minx - 0.3 && x < b.maxx + 0.3 && z > b.minz - 0.3 && z < b.maxz + 0.3 && b.top > y + 0.36 && b.bot < y + 1.7); if (!bx) { best = [x, y, z]; break; } } if (!best) return { no: 1, t: [t.x, t.y, t.z] };
      P.x = best[0]; P.z = best[2]; P.y = best[1]; ZS.playing = false; __st(3); const txt = G.interactTxt, h0 = mstLoad().size; keys[bind('use')] = true; __st(1); keys[bind('use')] = false; const r = { at: best.map(v => +v.toFixed(2)), y: +P.y.toFixed(2), txt, h: mstLoad().size - h0, play: ZS.playing }; ZS.playing = false; __st(2); return r; })()`);
    ok('tape ' + (i + 1), !r.no && /LISTEN/.test(r.txt || '') && r.h === 1 && r.play, r);
  }
  ok('tapes kept', (await ev(`JSON.parse(localStorage.getItem('ashfall.ztapes.munchies')).length`)) === 6);
  await ev(`ZS.playing = false; 0`);
  // the freezer knocks near by, not far away
  const k = await ev(`(() => { ${put(15.8, 0, -13.6)} MST.wait = 1; const a = MST.knocks; let up = 0; for (let i = 0; i < 240; i++) { P.x = 15.8; P.z = -13.6; __st(1); up = Math.max(up, MNS.freezer.g.position.y - MNS.freezer.y); } const b = MST.knocks; ${put(-20, 0, 20)} for (let i = 0; i < 400; i++) { P.x = -20; P.z = 20; __st(1); } return [b - a, MST.knocks - b, +up.toFixed(3)]; })()`); ok('freezer knocks near only', k[0] >= 3 && k[1] <= 4 && k[2] > 0.01, k);
  // the scarecrow turns only while you look away
  const c = await ev(`(() => { const c = MNS.crow, U = MN_U, set = (x, z, yaw) => { P.x = x; P.z = z; P.y = U; P.yaw = yaw; if ('pitch' in P) P.pitch = 0; }; set(7, -18.6, 0); c.yaw = Math.PI; c.g.rotation.y = Math.PI; const to = Math.atan2(-(c.x - 7), -(c.z + 18.6)); for (let i = 0; i < 20; i++) { set(7, -18.6, to); __st(1); camera.updateMatrixWorld(); } c.yaw = Math.PI; for (let i = 0; i < 10; i++) { set(7, -18.6, to); __st(1); camera.updateMatrixWorld(); } const seen = c.yaw; for (let i = 0; i < 10; i++) { set(7, -18.6, to + Math.PI); __st(1); camera.updateMatrixWorld(); } const want = Math.atan2(7 - c.x, -18.6 - c.z); return [seen, c.yaw, want, G.state, P.x, P.z]; })()`); ok('scarecrow', Math.abs(c[0] - Math.PI) < 0.01 && Math.abs(c[1] - c[2]) < 0.1, c);
  // walk through the bus: in at the front door, out at the back one; bots' grid knows it
  const w = await ev(`(() => { const L = LAYOUT.spawn[1], f = flowField(L.x, L.z, 0), n = nodeOf(-31.1, -9, 0.28), g = flowField(-31.1, -9, 0.28), m = nodeOf(L.x, L.z, 0); return { floor: groundAt(-31, -9, 0.4), level: +lvH[n].toFixed(2), out: f[n], back: g[m] }; })()`); ok('bus', w.floor > 0.25 && w.floor < 0.3 && w.level > 0.25 && w.out >= 0 && w.back >= 0, w);
  const go = await ev(`(() => { P.x = -29.2; P.z = -13.72; P.y = 0; P.yaw = Math.PI / 2; for (const k of Object.keys(keys)) keys[k] = false; let i = 0; keys[bind('fwd')] = true; for (; i < 90 && P.x > -30.95; i++) { P.yaw = Math.PI / 2; __st(1); } const a = [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2)]; for (i = 0; i < 150 && P.z < -6.6; i++) { P.yaw = Math.PI; __st(1); } const b = [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2)]; keys[bind('fwd')] = false; return [a, b]; })()`); ok('walk through the bus', go[0][1] > 0.25 && go[1][2] > -7, go);
  const b = await ev(`(() => { let keep = 0, brk = 0; for (const q of boxes) if (q.keep) { keep++; if (q.brk !== undefined) brk++; } return [keep, brk]; })()`); ok('story props are whole', b[0] > 30 && b[1] === 0, b);
  out.result = bad ? bad + ' FAILED' : 'ALL OK'; return out;
};
