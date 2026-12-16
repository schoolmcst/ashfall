// 1.2.213 MORE UTILITY (utilhq.js): quick taps play the pull, semtex/decoy/sensor/trophy/knife hand moves, cooking ticks, pins on the
// ground, bots wind up and pull the pin (and drop it live when shot), THROW BACK, online hold/throw. SHOTS=dir -> ut2_*.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '', r = {}, bad = [], map = process.env.MAP || 'carwash';
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const shot = async (n, clip) => { if (out) await p.screenshot({ path: path.join(out, 'ut2_' + n + '.png'), clip, timeout: 120000 }).catch(() => {}); };
  const ok = (k, c) => { if (!c) bad.push(k); };
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  await p.waitForFunction(() => window.UT_MAKE && window.UT_MAKE('frag'), null, { timeout: 30000 });
  await ev(m => startMatch('tdm', { map: m }), map); await p.waitForTimeout(1500);
  await ev(() => { G.loadT = 0; G.holdT = 0; }); await p.waitForTimeout(1200);
  await ev(() => { G.health = G.maxHp = 1e9; for (const e of enemies) { e.hp = 1e9; e.frozen = true; e.spawnProt = 0; e.group.position.x += 200; } G.state = 'playing'; try { hideLoadScreen(); } catch (e) {} G.holdT = 0; P.yaw = 1.2; P.pitch = 0; });
  // 2: a quick tap
  r.quick = await ev(() => { G.equip = 'frag'; G.grenades = 3; UT.heldT = 0; UT.pullT = 0; window.UT_T = null; nadeHold(true); G.nadeHold = G.time - 0.03; nadeHold(false);
    const o = { quick: UT.quick, pin: 0, swing: 0 }; for (let i = 0; i < 60; i++) { utHeldTick(1 / 60); if (UT.pinOut) o.pin = 1; if (UT.thr > 0) o.swing = 1; } o.end = !UT.held; return o; });
  ok('quick', r.quick.quick === 1 && r.quick.pin && r.quick.swing && r.quick.end);
  // 1: each item's own hand move (driven by UT_T)
  r.kinds = await ev(() => { const o = {};
    for (const k of ['semtex', 'decoy', 'sensor', 'trophy', 'knife']) { G.equip = k; G.grenades = 3; UT.heldT = 0; G.nadeHold = G.time - 0.3; window.UT_T = 0; utHeldTick(0.016); utHeldBuild();
      const q0 = UT.item.quaternion.clone(); let spun = 0;
      for (let t = 0; t <= 0.7; t += 0.02) { window.UT_T = t; utHeldTick(0.016); if (UT.item && UT.item.quaternion.angleTo(q0) > 1) spun = 1; }
      o[k] = { lh: UT.lhKind, armed: UT.armed, blink: !!UT.blink, head: UT.head ? +UT.head.rotation.y.toFixed(2) : null, spun }; }
    window.UT_T = null; G.nadeHold = null; for (let i = 0; i < 30; i++) utHeldTick(1 / 60); return o; });
  ok('semtex', r.kinds.semtex.lh === 'pin' && r.kinds.semtex.armed && r.kinds.semtex.blink); ok('decoy', r.kinds.decoy.lh === 'press' && r.kinds.decoy.armed);
  ok('sensor', r.kinds.sensor.armed); ok('trophy', r.kinds.trophy.lh === 'twist' && Math.abs(r.kinds.trophy.head - 3.14) < 0.05); ok('knife', r.kinds.knife.spun);
  // 6: cooking
  r.cook = await ev(() => { G.equip = 'frag'; G.grenades = 3; UT.ck = 0; UT.ckN = 0; const f = EQUIP.frag.fuse; let n = 0;
    for (let c = 0; c < f - 0.2; c += 0.05) { G.nadeHold = G.time - 0.3 - c; utCookTick(true); } n = UT.ck; G.nadeHold = null; utCookTick(false); return { ticks: n, fuse: f }; });
  ok('cook', r.cook.ticks >= Math.floor(r.cook.fuse - 1) + 2);
  // 5: the pin falls to the ground and stays
  r.pin = await ev(() => { G.equip = 'frag'; G.grenades = 3; UT.heldT = 0; UT.pullT = 0; G.nadeHold = G.time - 0.3; const s0 = UT.spoons.length;
    for (let i = 0; i < 60; i++) utHeldTick(1 / 60); const bit = UT.spoons[UT.spoons.length - 1]; for (let i = 0; i < 200; i++) utSpoonTick(1 / 60);
    G.nadeHold = null; for (let i = 0; i < 30; i++) utHeldTick(1 / 60); return { added: UT.spoons.length - s0, life: bit && bit.life, rest: bit && bit.rest }; });
  ok('pin', r.pin.added === 1 && r.pin.life === 20 && r.pin.rest);
  // 3: a bot winds up, pulls the pin, then throws
  const place = async () => ev(() => { const e = enemies.find(x => x.entry); const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    e.group.position.set(P.x + fx * 2.6, P.y, P.z + fz * 2.6); e.group.rotation.y = P.yaw + Math.PI / 2; e.hp = 1e9; e.frozen = true; e.nades = 3; e.nadeT = 0; window.__ute = e; return !!e; });
  await place();
  r.bot = await ev(() => { const e = window.__ute, n0 = grenadesInFlight.length; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    const thrown = botThrowNade(e, { x: e.group.position.x - fz * 12, z: e.group.position.z + fx * 12, y: P.y }); const o = { thrown, held: !!e.utW, inFlight0: grenadesInFlight.length - n0 };
    for (let i = 0; i < 25; i++) utBotTick(1 / 60); o.pinOut = e.utW && e.utW.pinOut; for (let i = 0; i < 30; i++) utBotTick(1 / 60); o.inFlight1 = grenadesInFlight.length - n0; const g = grenadesInFlight[grenadesInFlight.length - 1]; o.by = g && g.by === e;
    for (let i = 0; i < 20; i++) utBotTick(1 / 60); o.done = !e.utW; grenadesInFlight.forEach(g => g.fuse = 99); return o; });
  ok('bot', r.bot.thrown && r.bot.held && r.bot.inFlight0 === 0 && r.bot.pinOut && r.bot.inFlight1 === 1 && r.bot.by && r.bot.done);
  // pictures of the wind-up from the side
  if (out) for (const t of [0.2, 0.3, 0.5, 0.64]) {
    await ev(t => { const e = window.__ute; if (!e.utW) utBotStart(e, null, 'frag', 'net'); e.utW.t = t; e.utW.rel = false; if (t >= 0.3 && !e.utW.pinOut) { e.utW.pinOut = 1; e.utW.pin && e.rig.elL.attach(e.utW.pin); } UT.bw.length = 0; }, t);
    await p.waitForTimeout(1500); await shot('bot_' + t, { x: 480, y: 160, width: 960, height: 700 });
  }
  await ev(() => { const e = window.__ute; if (e.utW) utBotEnd(e, false); });
  // shot while holding a live one: it drops at their feet
  r.drop = await ev(() => { const e = window.__ute, n0 = grenadesInFlight.length; e.nades = 3; e.nadeT = 0; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    botThrowNade(e, { x: e.group.position.x - fz * 12, z: e.group.position.z + fx * 12, y: P.y }); for (let i = 0; i < 27; i++) utBotTick(1 / 60); e.hp = 0; utBotTick(1 / 60);
    const g = grenadesInFlight[grenadesInFlight.length - 1]; e.hp = 1e9; const o = { dropped: grenadesInFlight.length - n0, near: g ? +Math.hypot(g.m.position.x - e.group.position.x, g.m.position.z - e.group.position.z).toFixed(2) : null, fuse: g && +g.fuse.toFixed(1) }; return o; });
  ok('drop', r.drop.dropped === 1 && r.drop.near < 1);
  // 4: THROW BACK
  r.tb = await ev(() => { const e = window.__ute; for (const g of grenadesInFlight) scene.remove(g.m); grenadesInFlight.length = 0;
    const m = utMake('frag'); m.position.set(P.x + 0.8, groundAt(P.x, P.z, P.y + 0.5) + 0.09, P.z); scene.add(m); const g = { m, grav: 13, vx: 0, vy: 0, vz: 0, fuse: 2, spin: 0, kind: 'frag', by: e }; grenadesInFlight.push(g);
    const found = utTbFind() === g; let txt = ''; utTbTick(); txt = G.interactTxt || ''; utThrowBack(g); return { found, txt, mine: !g.by, fast: Math.hypot(g.vx, g.vy, g.vz) > 10, quick: UT.quick }; });
  ok('throwback', r.tb.found && /THROW IT BACK/.test(r.tb.txt) && r.tb.mine && r.tb.fast);
  if (out) { await p.waitForTimeout(400); await shot('throwback'); }
  await ev(() => { for (const g of grenadesInFlight) scene.remove(g.m); grenadesInFlight.length = 0; for (let i = 0; i < 60; i++) utHeldTick(1 / 60); });
  // online: a held grenade, then a throw from another player
  r.net = await ev(() => { const e = window.__ute, R = { bot: e }, a = [P.x + 3, 1.5, P.z, 0, 2, 4];
    utNetRead(R, [0, 4, 0].concat(a)); const o = { first: UT.vis.length };
    utNetRead(R, [1, 4, 0].concat(a)); o.hold = !!(e.utW && e.utW.mode === 'net'); for (let i = 0; i < 40; i++) utBotTick(1 / 60); o.waits = e.utW && e.utW.t === 0.45;
    utNetRead(R, [0, 5, 0].concat(a)); o.vis = UT.vis.length; o.rel = e.utW && e.utW.rel; const b0 = UT.visBoom || 0;
    for (let i = 0; i < 400; i++) { utVisTick(1 / 60); utBotTick(1 / 60); } o.boom = (UT.visBoom || 0) - b0; o.clear = !e.utW;
    o.pres = (() => { G.equip = 'frag'; G.grenades = 2; G.nadeHold = G.time - 0.5; const x = p75Pres(); G.nadeHold = null; return x && x.ut; })(); return o; });
  ok('net', r.net.first === 0 && r.net.hold && r.net.waits && r.net.vis === 1 && r.net.rel && r.net.boom === 1 && r.net.clear && r.net.pres && r.net.pres[0] === 1);
  r.bad = bad; console.log(JSON.stringify(r, null, 1)); console.log(bad.length ? 'FAIL ' + bad.join(',') : 'ALL OK');
};
