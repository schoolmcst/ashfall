// 1.2.176: controller B = tap to crouch, HOLD to go prone (a tap never goes prone); killcam card, killer pose, HUD hidden
module.exports = async p => {
  const bad = []; const check = (n, ok, v) => { console.log(n, JSON.stringify(v)); if (!ok) bad.push(n); };
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => {
    for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes,#prBoot')) o.remove();
    window.__pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    navigator.getGamepads = () => [{ id: 'fake', index: 0, connected: true, mapping: 'standard', buttons: window.__pad.buttons, axes: window.__pad.axes, timestamp: performance.now() }];
    window.__btn = (i, on) => { window.__pad.buttons[i] = { pressed: on, value: on ? 1 : 0 }; };
  });
  await X(() => { try { leaveGame(); } catch (e) {} startMatch('tdm', { map: 'stackyard', score: 999, time: 10, perTeam: 4, custom: true }); });
  for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await X(() => G.state === 'playing' && !(G.holdT > 0))) break; }
  await p.waitForTimeout(800);
  const keep = () => X(() => { G.noRender = true; G.health = G.maxHp = 1e6; G.spawnProt = 0; if (G.state === 'paused') G.state = 'playing'; for (const e of enemies) { e.group.position.y = -500; e.speed = 0; } });
  const B = 1;
  const st = () => X(() => ({ prone: !!P.prone, crouch: !!pad.crouch, held: !!pad.crouchHeld, on: !!pad.on, mode: S.padCrouch || 'toggle' }));
  const wait = async ms => { const t0 = Date.now(); while (Date.now() - t0 < ms) { await keep(); await p.waitForTimeout(100); } };
  await keep(); await X(() => { S.padCrouch = 'toggle'; P.prone = false; pad.crouch = false; });
  await wait(600);
  // tap: crouch, never prone (the old bug: the toggled crouch counted as holding B)
  await p.evaluate(b => window.__btn(b, true), B); await wait(180); await p.evaluate(b => window.__btn(b, false), B);
  await wait(1800); const t1 = await st();
  check('tap B = crouch, not prone', t1.crouch && !t1.prone, t1);
  await p.evaluate(b => window.__btn(b, true), B); await wait(180); await p.evaluate(b => window.__btn(b, false), B);
  await wait(700); const t2 = await st();
  check('tap B again = stand', !t2.crouch && !t2.prone, t2);
  // hold: prone
  await p.evaluate(b => window.__btn(b, true), B); await wait(1300); const h1 = await st(); await p.evaluate(b => window.__btn(b, false), B); await wait(700); const h2 = await st();
  check('hold B = prone', h1.prone && h2.prone, { h1, h2 });
  // tap while prone: up to a crouch (and holding on does not drop you back down)
  await p.evaluate(b => window.__btn(b, true), B); await wait(1200); const u1 = await st(); await p.evaluate(b => window.__btn(b, false), B); await wait(600); const u2 = await st();
  check('B while prone = up to crouch', !u1.prone && !u2.prone && u2.crouch, { u1, u2 });
  // ---- killcam
  await X(() => { G.noRender = false; G.health = G.maxHp = 100; for (const e of enemies) { e.group.position.y = 0; e.group.visible = true; } try { for (const g of grenadesInFlight.splice(0)) if (g.mesh && g.mesh.parent) g.mesh.parent.remove(g.mesh); } catch (er) {} });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__pad.buttons.forEach((b, i) => window.__btn(i, false)); });
  const kc = await X(() => { const sp = LAYOUT.spawn[0]; Object.assign(P, { x: sp.x, z: sp.z, y: sp.y || 0 }); P.prone = false; P.yaw = Math.atan2(sp.x, sp.z); G.spawnProt = 0; G.state = 'playing';
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); const e = enemies.find(x => x.entry && !isFriend(x)); e.spawnProt = 1.2;
    e.group.position.set(P.x + fx * 12, P.y, P.z + fz * 12); e.group.rotation.y = 2.5; G.killer = e; G.health = 1; hurtPlayer(50, e.group.position.x, e.group.position.z);
    return { state: G.state, kcT: G.dc && G.dc.kcT }; });
  check('killcam starts', kc.state === 'deathcam' && kc.kcT > 0, kc);
  await p.waitForTimeout(1500);
  const v = await X(() => { const dc = G.dc, e = dc && dc.killer; const card = document.querySelector('#killcam .kc-card').getBoundingClientRect(), sol = document.querySelector('#killcam .kc-sol');
    const sr = sol && sol.style.display !== 'none' ? sol.getBoundingClientRect() : null;
    const want = e && Math.atan2(dc.E.x - e.group.position.x, dc.E.z - e.group.position.z); let dy = e ? e.group.rotation.y - want : 9; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    return { st: G.state, cardTop: Math.round(card.top), cardH: Math.round(card.height), cardW: Math.round(card.width), solTop: sr && Math.round(sr.top), aim: e && e.aim, face: +Math.abs(dy).toFixed(3),
      bubble: !!(e && e.p8b && e.p8b.visible), vis: !!(e && e.group.visible), ey: e && +e.group.position.y.toFixed(2), cam: camera.position.toArray().map(x => +x.toFixed(1)), ep: e && e.group.position.toArray().map(x => +x.toFixed(1)), smoke: SMK.clouds.length, wx: typeof GA !== 'undefined' ? GA.wx || null : null, body: document.body.classList.contains('fx179kc'), hud: getComputedStyle(document.getElementById('hud')).visibility }; });
  check('killcam card is small, at the bottom', v.cardTop > 450 && v.cardH < 200 && v.cardW < 1000, v);
  check('killer picture fully on screen', v.solTop === null || v.solTop >= 0, v);
  check('killer aims at you, no bubble', v.aim === 1 && v.face < 0.05 && !v.bubble, v);
  check('HUD hidden in the killcam', v.body && v.hud === 'hidden', v);
  if (process.env.SHOTS) await p.screenshot({ path: require('path').join(process.env.SHOTS, 'fix179_killcam.png') });
  await X(() => { G.noRender = true; });
  for (let i = 0; i < 120 && await X(() => G.state === 'deathcam'); i++) await p.waitForTimeout(250);
  await p.waitForTimeout(300);
  const after = await X(() => ({ body: document.body.classList.contains('fx179kc'), hud: getComputedStyle(document.getElementById('hud')).visibility, st: G.state }));
  check('HUD back after the killcam', !after.body && after.hud !== 'hidden', after);
  console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'ALL OK');
  if (bad.length) process.exitCode = 1;
};
