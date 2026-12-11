// 1.2.175 items 39-50: menus (p177a), sound + look (p177b). SHOTS=dir pictures p177_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [];
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'p177_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const wait = async () => { for (let i = 0; i < 200; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; } await p.waitForTimeout(800); };
  const startMatch = async (mode, cfg) => { await p.evaluate(([m, c]) => window.GS_EV('((m, c) => { try { leaveGame(); } catch (e) {} startMatch(m, c); })')(m, c), [mode, cfg]); await wait(); await p.waitForTimeout(1500); };
  const check = (name, ok, v) => { console.log(name, JSON.stringify(v)); if (!ok) bad.push(name); };
  const closeOv = () => p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov')) o.remove(); });

  // 39 controller presets + diagram
  const pad = await X(() => { showScreen('settings'); curTab = 'CONTROLLER'; buildTabs(); S.padPreset = 'bj'; applySetting('padPreset'); renderSettings();
    return { jump: pb('jump'), plate: pb('plate'), box: !!$('p77Pad'), svg: !!document.querySelector('#p77Pad svg'), txt: ($('p77Pad') || {}).textContent.slice(0, 40) }; });
  check('pad preset', pad.jump === 4 && pad.plate === 0 && pad.box && pad.svg, pad);
  await shot('pad');
  await X(() => { S.padPreset = 'def'; applySetting('padPreset'); });
  // 40 crosshair preview + 44 menu colour
  const ch = await X(() => { curTab = 'GAMEPLAY'; buildTabs(); renderSettings(); const c = $('p77ChCv'); return { cv: !!c, rows: ['hitPack', 'zStorm', 'casePile', 'flashlight'].every(k => SCHEMA.GAMEPLAY.some(r => r.k === k)) }; });
  check('crosshair preview + new rows', ch.cv && ch.rows, ch);
  await X(() => { const r = [...document.querySelectorAll('#setBody .setrow')].find(r => /CROSSHAIR/.test(r.textContent)); if (r) r.scrollIntoView({ block: 'center' }); });
  await shot('crosshair');
  const th = await X(() => { S.menuTheme = 'purple'; applySetting('menuTheme'); const css = [...document.querySelectorAll('style')].map(s => s.textContent).join(''); return { t: document.body.dataset.p77t, purple: /#c07dff/i.test(css) }; });
  check('menu colour', th.t === 'purple' && th.purple, th);
  await X(() => { showScreen('lobby'); try { renderLobby(); } catch (e) {} });
  await shot('theme_purple');
  await X(() => { S.menuTheme = 'green'; applySetting('menuTheme'); });
  // 41 MY STUFF
  const st = await X(() => { showScreen('lobby'); try { renderLobby(); } catch (e) {} const b = !!document.querySelector('#lobPlayer .p77sb'); const o = p77Stuff(); return { btn: b, ov: !!$('p77Stuff'), h: o.textContent.length }; });
  check('my stuff', st.ov && st.h > 100, st);
  await shot('mystuff'); await closeOv();
  // 42 compare
  const cmp = await X(() => { const o = p77Compare({ n: 'BudBuddy', c: 'ABCDEF', s: [420, 300, 40, 90, 54000, 88000], r: 1500, on: 1 }); return { ok: !!$('p77Cmp'), t: o.textContent.slice(0, 60) }; });
  check('compare', cmp.ok && /BUDBUDDY/.test(cmp.t), cmp);
  await shot('compare'); await closeOv();
  // 43 music player
  const mu = await X(() => { p77Music(); const n0 = radioSt().id; document.querySelector('[data-p77m="1"]').click(); const n1 = radioSt().id; return { ov: !!$('p77Music'), vis: !!$('p77Vis'), changed: n0 !== n1 }; });
  check('music player', mu.ov && mu.vis && mu.changed, mu);
  await p.waitForTimeout(600); await shot('music'); await closeOv(); await X(() => { P77.musOn = false; showScreen('menu'); });

  // 45 hit sound packs
  const hs = await X(() => { const r = {}; for (const k of ['pop', 'thock', 'chime', 'arcade', 'classic']) { S.hitPack = k; try { sfx.hit(false); sfx.hit(true); r[k] = 1; } catch (e) { r[k] = String(e); } } return r; });
  check('hit packs', Object.values(hs).every(v => v === 1), hs);

  // 47 glass + 48 casings (town has upstairs windows)
  await startMatch('tdm', { custom: true, map: 'town', perTeam: 1, score: 999, time: 10 });
  await X(() => { if (curMap !== 'town') loadMap('town'); });   // the custom match sometimes picks another map
  const gl = await X(() => {
    const B = P77B, n = B.pane.length, i = 0, pn = B.pane[i], b0 = boxes.indexOf(pn.box) >= 0;
    // stand in front of the pane and shoot it
    const nx = pn.ax ? 0 : 1, nz = pn.ax ? 1 : 0; P.x = pn.x + nx * 4; P.z = pn.z + nz * 4; P.y = Math.max(0, pn.y - 1.7); P.yaw = Math.atan2(nx, nz); P.pitch = 0;
    camera.position.set(P.x, pn.y, P.z); camera.rotation.set(0, P.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    p77ShotGlass(); const broke = pn.broken, b1 = boxes.indexOf(pn.box) >= 0;
    explode({ x: B.pane[1].x, y: B.pane[1].y, z: B.pane[1].z }, 'grenade', 3, 0);
    const broke2 = B.pane[1].broken; brkReset(); return { n, mesh: !!B.glass && B.glass.count === n, b0, broke, b1, broke2, back: !pn.broken && boxes.indexOf(pn.box) >= 0 }; });
  check('breakable glass', gl.n > 4 && gl.mesh && gl.b0 && gl.broke && !gl.b1 && gl.broke2 && gl.back, gl);
  await X(() => { const pn = P77B.pane[2]; const nx = pn.ax ? 0 : 1, nz = pn.ax ? 1 : 0; P.x = pn.x + nx * 5 + (pn.ax ? 1.5 : 0); P.z = pn.z + nz * 5 + (pn.ax ? 0 : 1.5); P.y = 0; P.yaw = Math.atan2(P.x - pn.x, P.z - pn.z); P.pitch = 0.32; G.spawnProt = 99; for (const e of enemies) e.group.position.set(80, 0, 80); tick(1 / 60); });
  await shot('glass_whole');
  await X(() => { p77Break(2); for (let i = 0; i < 20; i++) tick(1 / 60); });
  await shot('glass_broken');
  const cs = await X(() => { p77PileClear(); G.state = 'playing'; for (const c of casings) { c.on = true; c.life = 0.1; c.vy = 0; c.m.visible = true; c.m.position.set(P.x + Math.random(), 0.02, P.z - 1 - Math.random()); } p77PileTick(); return { n: P77B.pileN, cnt: P77B.pile && P77B.pile.count }; });
  check('casings pile up', cs.n >= 10 && cs.cnt === cs.n, cs);
  await X(() => { P.pitch = -0.6; tick(1 / 60); }); await shot('casings');

  // 49 flashlights on a night map
  await startMatch('tdm', { custom: true, map: 'town_night', perTeam: 3, score: 999, time: 10 });
  const fl = await X(() => { G.state = 'playing'; P77B.flashOn = true; tick(1 / 60); const a = P77B.spot && P77B.spot.intensity; const beams = P77B.beams.filter(b => b.visible).length;
    P77B.flashOn = false; tick(1 / 60); const b = P77B.spot.intensity; P77B.flashOn = true; tick(1 / 60); return { night: p77IsNight(), a, b, beams, inScene: !!P77B.spot.parent }; });
  check('flashlights', fl.night && fl.a > 1 && fl.b === 0 && fl.beams >= 4 && fl.inScene, fl);
  await X(() => { const e = enemies.find(x => x.entry); P.x = e.group.position.x + 6; P.z = e.group.position.z + 6; P.y = 0; P.yaw = Math.atan2(6, 6); P.pitch = -0.1; G.spawnProt = 99; for (const en of enemies) en.group.rotation.y = Math.atan2(P.x - en.group.position.x, P.z - en.group.position.z) + 0.6; tick(1 / 60); });
  await shot('flashlight');
  const fl2 = await X(() => { leaveGame(); loadMap('town'); return { inScene: !!(P77B.spot && P77B.spot.parent) }; });
  check('no flashlight by day', !fl2.inScene, fl2);

  // 46 storm round in zombies
  await startMatch('zomb', { map: 'blackwell' });
  const sr = await X(() => { window.P77_STORM = true; Z.round = 5; zombRound(); const on = P77B.stormR === 6 && GA.forceWx === 'rain'; window.P77_STORM = false; zombRound(); const off = P77B.stormR === 0; window.P77_STORM = null; return { on, off, map: curMap, indoor: !!(MAPS[curMap] || {}).indoor }; });
  check('storm rounds', sr.indoor ? !sr.on : sr.on && sr.off, sr);
  await X(() => { window.P77_STORM = true; zombRound(); window.P77_STORM = null; GA.flash = 0.9; for (let i = 0; i < 30; i++) tick(1 / 60); });
  await shot('storm');

  // 50 photo mode frames
  await startMatch('tdm', { custom: true, map: 'skatepark', perTeam: 1, score: 999, time: 10 });
  const ph = await X(() => { window.P74_NODL = true; G.state = 'paused'; photoStart(); const filts = PHOTO_FILT.length;
    photoKey({ code: 'KeyR', stopPropagation() {}, preventDefault() {} }); const f1 = P77B.frame; photoKey({ code: 'KeyR', stopPropagation() {}, preventDefault() {} });
    const ov = !!$('p77Frame') && $('p77Frame').style.display !== 'none'; photoSave(); const saved = !!P77B.lastShot; return { filts, f1, f2: P77B.frame, ov, saved, help: /R frame/.test(($('photoUi') || {}).textContent || '') }; });
  check('photo frames', ph.filts >= 12 && ph.f1 === 1 && ph.f2 === 2 && ph.ov && ph.saved && ph.help, ph);
  await shot('photo_polaroid');
  await X(() => { photoKey({ code: 'KeyR', stopPropagation() {}, preventDefault() {} }); photoKey({ code: 'KeyR', stopPropagation() {}, preventDefault() {} }); });
  await shot('photo_stamp');
  if (out) { const url = await X(() => P77B.lastShot.toDataURL('image/png')); require('fs').writeFileSync(path.join(out, 'p177_saved.png'), Buffer.from(url.split(',')[1], 'base64')); }
  const pe = await X(() => { photoEnd(); return { gone: !$('p77Frame') || $('p77Frame').style.display === 'none' }; });
  check('frame hides after photo mode', pe.gone, pe);

  const err = await p.evaluate(() => { const e = document.querySelector('#errBox,.errbox'); return e && e.offsetParent ? e.textContent.slice(0, 300) : ''; });
  check('no error box', !err, err);
  if (bad.length) throw new Error('FAILED: ' + bad.join(', '));
  console.log('ALL OK');
};
