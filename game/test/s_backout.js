// Back out of every screen and popup with a real Escape key (the controller's B goes through the same goBack). Also the gunsmith path:
// GUNSMITH -> WEAPON SELECT -> out of the loadout (never the old class panel). SHOTS=dir pictures backout_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [];
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, 'backout_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes,#prBoot')) o.remove(); });
  const check = (name, ok, v) => { console.log(name, JSON.stringify(v)); if (!ok) bad.push(name); };
  const st = () => X(() => ({ scr: curScreen, l3: (typeof L3 !== 'undefined' && L3.mode) || null, ov: document.querySelectorAll('.onb-ov,#p74Arc').length, state: G.state }));
  const esc = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(450); return st(); };
  const toMenu = async () => { await X(() => { for (const o of document.querySelectorAll('.onb-ov')) o.remove(); try { if (typeof L3 !== 'undefined' && L3.mode) { L3.mode = null; L3.drawer = null; } } catch (e) {} G.state = 'menu'; showScreen('menu'); }); await p.waitForTimeout(300); };
  const toLobbyMP = async () => { await toMenu(); await X(() => mdPick(1)); await p.waitForTimeout(600); };

  // the main menu entries: each opens and Escape comes back to the menu
  const tv = ['CAMPAIGN', 'MULTIPLAYER', 'ZOMBIES', 'LAST TOKE', 'HOTBOX HORDE', 'SETTINGS'];
  for (let i = 0; i < tv.length; i++) {
    await toMenu(); await X(i => mdPick(i), i); await p.waitForTimeout(700);
    const a = await st(); let b = await esc(); if (a.ov && b.scr !== 'menu') b = await esc();
    check('menu > ' + tv[i] + ' > back', a.scr !== 'menu' && b.scr === 'menu' && !b.ov, { open: a.scr, after: b.scr, ov: b.ov });
  }

  // screens reached from the multiplayer lobby: each must go back (to the lobby or the menu), never stay
  const screens = [
    ['settings', () => { returnScreen = curScreen; showScreen('settings'); }],
    ['howto', () => { returnScreen = curScreen; showScreen('howto'); }],
    ['credits', () => { returnScreen = curScreen; showScreen('credits'); }],
    ['custom', () => actions('custom')],
    ['career', () => actions('stats')],
    ['streaks', () => openStreaks('lobby')],
    ['modes', () => openModes()],
    ['playlist', () => openPlaylist()],
    ['leaderboard', () => openLeaderboard()],
    ['replay', () => openReplay()],
    ['locker', () => openLocker()],
    ['rewards', () => openRewards()],
    ['bpass', () => openBattlePass()],
    ['weekly', () => openWeekly()],
    ['growop', () => openGrow()],
    ['trophies', () => openTrophies()],
  ];
  for (const [id, fn] of screens) {
    await toLobbyMP();
    const from = (await st()).scr;
    let err = null; try { await X(fn); } catch (e) { err = String(e).slice(0, 120); }
    await p.waitForTimeout(700);
    const a = await st(); const b = await esc(); let c = b;
    if (b.scr === id) c = await esc();   // some screens close an inner panel first
    check('lobby > ' + id + ' > back', !err && a.scr === id && c.scr !== id && !c.ov, { from, open: a.scr, after: b.scr, after2: c.scr, err });
  }

  // popups: Escape closes them, and Escape still works afterwards even when a popup was closed some other way
  const pops = [['MY STUFF', () => p77Stuff()], ['COMPARE', () => p77Compare({ n: 'Bud', s: [1, 1, 1, 1, 60, 1] })], ['MUSIC PLAYER', () => p77Music()], ['PATCH ARCHIVE', () => p74ArcOpen()]];
  for (const [n, fn] of pops) {
    await toLobbyMP();
    let err = null; try { await X(fn); } catch (e) { err = String(e).slice(0, 120); }
    await p.waitForTimeout(500);
    const a = await st(); const b = await esc();
    check('popup ' + n + ' closes on Escape', !!err || (a.ov >= 1 && b.ov === 0 && b.scr === 'lobby'), { err, a, b });
  }
  // closed by its own button, then by a script: Escape must still reach the menus
  await toLobbyMP(); await X(() => p77Music()); await p.waitForTimeout(300);
  await X(() => document.querySelector('#p77Music [data-onb]').click()); await p.waitForTimeout(200);
  await X(() => { p77Stuff(); }); await p.waitForTimeout(200); await X(() => { for (const o of document.querySelectorAll('.onb-ov')) o.remove(); });
  await X(() => { returnScreen = 'lobby'; showScreen('settings'); }); await p.waitForTimeout(300);
  const ss = await esc();
  check('Escape still works after popups closed other ways', ss.scr === 'lobby', ss);

  // the gunsmith: GUNSMITH -> WEAPON SELECT -> out (lobby), not the old class panel
  await toLobbyMP();
  await X(() => openLoadout()); await p.waitForTimeout(800);
  const g0 = await st();
  await X(() => l3Act('eqgs:' + (loPrevW || l3Def()).id)); await p.waitForTimeout(800);
  const g1 = await st(); await shot('gunsmith');
  const g2 = await esc(); await shot('back_to_select');
  const g3 = await esc();
  const oldPanel = await X(() => !!document.querySelector('#loadout:not(.hide)'));
  check('gunsmith > weapon select > out', g0.l3 === 'ws' && g1.l3 === 'gs' && g2.scr === 'loadout' && g2.l3 === 'ws' && g3.scr === 'lobby' && !oldPanel, { g0, g1, g2, g3, oldPanel });
  // a drawer in the gunsmith closes first
  await X(() => openLoadout()); await p.waitForTimeout(600); await X(() => l3Act('eqgs:' + (loPrevW || l3Def()).id)); await p.waitForTimeout(500);
  const dr = await X(() => { const b = document.querySelector('#l3 .l3-box'); if (b) b.click(); return !!L3.drawer; }); await p.waitForTimeout(300);
  const d1 = await esc(); const d2 = await esc(); const d3 = await esc();
  check('gunsmith drawer > gunsmith > select > out', (!dr || d1.l3 === 'gs') && d2.l3 === 'ws' && d3.scr === 'lobby', { dr, d1, d2, d3 });
  // perks page -> weapon select -> out
  await X(() => openLoadout()); await p.waitForTimeout(600); await X(() => l3Act('cls')); await p.waitForTimeout(500);
  const k0 = await st(); const k1 = await esc(); const k2 = await esc();
  check('perks > weapon select > out', k0.l3 === 'pk' && k1.l3 === 'ws' && k2.scr === 'lobby', { k0, k1, k2 });
  // controller B in the gunsmith = goBack
  await X(() => openLoadout()); await p.waitForTimeout(600); await X(() => l3Act('eqgs:' + (loPrevW || l3Def()).id)); await p.waitForTimeout(400);
  await X(() => goBack()); const b1 = await st(); await X(() => goBack()); await p.waitForTimeout(300); const b2 = await st();
  check('pad B: gunsmith > select > out', b1.l3 === 'ws' && b2.scr === 'lobby', { b1, b2 });

  // other lobbies back to the menu
  for (const [i, n] of [[2, 'ZOMBIES'], [3, 'LAST TOKE'], [4, 'HOTBOX HORDE']]) {
    await toMenu(); await X(i => mdPick(i), i); await p.waitForTimeout(700);
    const a = await st(); const b = await esc();
    check(n + ' lobby > menu', a.scr === 'lobby' && b.scr === 'menu', { a, b });
  }

  // in a match: Escape pauses, Escape resumes; leaving goes to the lobby/menu; results back out
  await toMenu();
  await p.evaluate(() => window.GS_EV('(() => { startMatch("tdm", { custom: true, map: "trimhouse", perTeam: 2, score: 999, time: 5 }); })')());
  for (let i = 0; i < 120; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; }
  await p.waitForTimeout(800);
  const m1 = await esc(); const m2 = await esc();
  check('match: Escape pauses and resumes', m1.state === 'paused' && m1.scr === 'pause' && m2.state === 'playing', { m1, m2 });
  await X(() => { p77Stuff(); }); await X(() => { for (const o of document.querySelectorAll('.onb-ov')) o.remove(); });
  const m3 = await esc(); await esc();
  check('match: pause still works after a popup went away', m3.state === 'paused', m3);
  await X(() => { endMatch(); }); await p.waitForTimeout(3500);
  const r0 = await st(); let r1 = await esc(); if (r1.scr === 'results') r1 = await esc();   // the first Escape may close the LEVEL UP card
  check('results > back', r1.scr !== 'results', { r0, r1 });

  const err = await p.evaluate(() => { const e = document.querySelector('#errBox,.errbox'); return e && e.offsetParent ? e.textContent.slice(0, 300) : ''; });
  check('no error box', !err, err);
  if (bad.length) throw new Error('FAILED: ' + bad.join(', '));
  console.log('ALL OK');
};
