// 1.2.172 (part 3) items 39-50 of the owner's 50: menus (p174a), sound + look (p174b). SHOTS=dir pictures p174_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [];
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'p174_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); window.P74_NODL = true; });
  const wait = async () => { for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; } await p.waitForTimeout(800); };
  const startMatch = async (mode, cfg) => { await p.evaluate(([m, c]) => window.GS_EV('((m, c) => { try { leaveGame(); } catch (e) {} startMatch(m, c); })')(m, c), [mode, cfg]); await wait(); await p.waitForTimeout(3500); };
  const check = (name, ok, v) => { console.log(name, JSON.stringify(v)); if (!ok) bad.push(name); };
  const map = process.env.MAP || 'town';

  // 41 profiles
  const pf = await X(() => { const was = S.fov; S.fov = 99; p74ProfSave(2); S.fov = 70; p74ProfLoad(2); const got = S.fov; S.fov = was; saveSettings(); showScreen('settings'); renderSettings(); return { got, bar: !!document.getElementById('p74Prof') }; });
  check('settings profiles', pf.got === 99 && pf.bar, pf); await shot('settings');
  // 43 archive
  const ar = await X(() => { p74ArcOpen(); const q = document.getElementById('p74ArcQ'); q.value = 'zombies'; q.oninput(); return { n: document.querySelectorAll('#p74Arc .v').length, marks: document.querySelectorAll('#p74Arc mark').length }; });
  check('patch notes archive', ar.n > 3 && ar.marks > 3, ar); await shot('archive'); await X(() => document.getElementById('p74Arc').remove());
  // 40 pins
  const pn = await X(() => { S.pinModes = []; openPlaylist(); const cards = [...document.querySelectorAll('#plGrid [data-pl]')]; const last = cards[cards.length - 1].dataset.pl; cards[cards.length - 1].querySelector('.p74pin').click(); const first = document.querySelector('#plGrid [data-pl]').dataset.pl; const r = { last, first, pins: S.pinModes.slice() }; return r; });
  check('pin modes', pn.first === pn.last && pn.pins.includes(pn.last), pn); await shot('pins'); await X(() => { S.pinModes = []; saveSettings(); });
  // 44 glow
  const gl = await X(() => { localStorage.setItem('ashfall.seenver', 'old'); toMenu(); p74Glow(); const a = document.getElementById('mdNews').classList.contains('p74new'); localStorage.setItem('ashfall.seenver', NEWS[0].v); p74Glow(); const b = document.getElementById('mdNews').classList.contains('p74new'); localStorage.setItem('ashfall.seenver', 'old'); p74Glow(); return [a, b]; });
  check('what changed glow', gl[0] && !gl[1], gl);
  // 47 window (night)
  await X(() => { window.P74_HOUR = 22; P74B.winHour = -1; p74bWindow(); }); await p.waitForTimeout(1500); await shot('menu_night');
  check('back room window', await X(() => !!P74B.win), 1);
  await X(() => { window.P74_HOUR = 12; p74bWindow(); }); await p.waitForTimeout(1200); await shot('menu_day');

  // 39 continue
  await startMatch('tdm', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map });
  const ct = await X(() => { const o = p74Cont(); return o && o.m; }); check('continue saved', ct === 'tdm', ct);
  // 42 screenshot
  const sh = await X(() => { const n = P74.shots; P74.shotReq = true; renderFrame(); return { n: P74.shots - n, len: P74.last }; }); check('screenshot', sh.n === 1 && sh.len > 10000, sh);
  // 46 distant gunfire
  const dg = await X(() => { P74B.gunT = 0; P74B.lastGun = null; G.state = 'playing'; p74bGunTick(0.1); return P74B.lastGun; }); check('distant gunfire', dg && dg.d >= 120, dg);
  // 48 bodies sink
  const bs = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); e.spawnProt = 0; damageEnemy(e, 9999, false, new THREE.Vector3(0, 0, -1), false, 'player'); const d = dying[dying.length - 1]; if (!d) return null; const y0 = d.e.group.position.y; d.t = (d.rd ? 14 : 12) - 1.2; const n = P74B.sinks; for (let i = 0; i < 10; i++) updateDying(1 / 30); return { sunk: y0 - (d.e.group ? d.e.group.position.y : y0), n: P74B.sinks - n }; });
  check('bodies sink', bs && bs.sunk > 0.05 && bs.n === 1, bs);
  // 49 rain
  await X(() => { GA.forceWx = 'rain'; ambStart(); });
  const rn = await X(() => { G.state = 'playing'; for (let i = 0; i < 300; i++) p74bRainTick(1 / 30); return { kind: AMB.kind, drips: P74B.dripN | 0, pud: P74B.pud ? P74B.pud.length : 0, k: +P74B.pudK.toFixed(3) }; });
  check('rain drips + puddles', rn.kind === 'rain' && rn.k > 1, rn); await shot('rain');
  await X(() => { GA.forceWx = null; });
  // 50 breath on snow, haze on desert
  await startMatch('tdm', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map: 'whiteout' });
  const br = await X(() => { P74B.breaths = 0; P74B.breathT = 0; p74bAir(0.1); return P74B.breaths; }); check('breath on snow', br === 1, br);
  await X(() => { P74B.breathT = 0; p74bAir(0.1); }); await shot('breath');
  await startMatch('tdm', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map: 'dustwater' });
  const hz = await X(() => { P74B.haze = false; P.pitch = -0.15; updatePlayer(1 / 60); p74bAir(0.1); return P74B.haze; }); check('heat haze', hz === true, hz); await shot('haze');
  // 45 zombies music
  await startMatch('zomb', { map: 'blackwell' });
  const zm = await X(() => { initAudio(); G.state = 'playing'; Z.active = true; Z.breakT = 0; P74B.zRound = -1; for (let i = 0; i < 120; i++) p74bZTick(1 / 20); return { k: +P74B.zk.toFixed(2), beats: P74B.zn | 0 }; });
  check('zombies music', zm.k > 0.1 && zm.beats > 0, zm);

  await X(() => { try { leaveGame(); } catch (e) {} });
  console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'ALL OK');
  if (bad.length) process.exitCode = 1;
};
