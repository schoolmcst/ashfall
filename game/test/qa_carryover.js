// QA CARRY-OVER: nothing from one match may leak into the next. Each case puts the player in some special state, LEAVES the
// match right then (like pause > LEAVE), starts a plain TDM and plays 12 seconds. The new match must be clean: not ended by
// itself, camera FOV normal, no cinematic/killcam classes on <body>, not prone/sliding/mantling/downed/driving/reloading/
// scoped, the HUD visible, full health, no leftover overlays. Found the LAST TOKE victory dance bug (1.2.185).
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const CASES = [
    ['plain', 'tdm', () => {}],
    ['LAST TOKE victory dance', 'br', () => { endMatch(M.me); }],
    ['bullet cam', 'tdm', () => { if (typeof P84C !== 'undefined') { const e = enemies.find(x => !isFriend(x)); P84C.bc = { t: 0, T: 2, c: { e, d: 60, t: G.time, x0: P.x, y0: P.y + 1.6, z0: P.z, x1: P.x, y1: P.y + 1.4, z1: P.z - 60 }, done: () => endMatch(M.myTeam), hit: false }; document.body.classList.add('p84bc'); } }],
    ['killcam', 'tdm', () => { G.health = 1; hurtPlayer(50, enemies.find(x => !isFriend(x))); for (let i = 0; i < 20; i++) tick(1 / 30); }],
    ['spectate (S&D dead)', 'snd', () => { G.health = 1; hurtPlayer(50, enemies.find(x => !isFriend(x))); for (let i = 0; i < 200; i++) tick(1 / 30); }],
    ['downed in squads', 'br', () => { M.squad = 2; try { sqPlayerDown(); } catch (e) {} for (let i = 0; i < 10; i++) tick(1 / 30); }],
    ['driving', 'br', () => { const v = typeof VH !== 'undefined' && VH.list[0]; if (v) { P.x = v.g.position.x; P.z = v.g.position.z; vhEnter(v); } for (let i = 0; i < 20; i++) tick(1 / 30); }],
    ['prone + reloading + aimed', 'tdm', () => { P.prone = true; mouseAds = true; for (let i = 0; i < 20; i++) tick(1 / 30); const w = WEAPONS[G.cur]; w.ammo = 1; startReload(); }],
    ['sliding', 'tdm', () => { P.slideT = 0.7; P.slideV = 9; P.slideDx = 0; P.slideDz = -1; tick(1 / 30); }],
    ['mantling', 'tdm', () => { P.mantle = { t: 0, dur: 0.4, x0: P.x, y0: P.y, z0: P.z, x1: P.x, y1: P.y + 1, z1: P.z - 1 }; tick(1 / 30); }],
    ['countdown', 'tdm', () => { if (typeof P84 !== 'undefined') { window.CD_OFF = 0; } }],
    ['results screen', 'tdm', () => { endMatch(M.myTeam); for (let i = 0; i < 30; i++) tick(1 / 30); }],
    ['S&D between rounds', 'snd', () => { try { for (const e of enemies) if (!isFriend(e) && e.entry) { e.hp = 0; damageEnemy(e, 9999, true); } } catch (er) {} for (let i = 0; i < 60; i++) tick(1 / 30); }],
    ['zombies', 'zomb', () => { for (let i = 0; i < 60; i++) tick(1 / 30); }],
    ['HORDE', 'hh', () => { for (let i = 0; i < 60; i++) tick(1 / 30); }],
    ['firing range', 'range', () => { for (let i = 0; i < 30; i++) tick(1 / 30); }],
    ['prop hunt as a prop', 'ph', () => { for (let i = 0; i < 30; i++) tick(1 / 30); }],
    ['infected', 'inf', () => { for (let i = 0; i < 90; i++) tick(1 / 30); }],
    ['hardcore', 'hctdm', () => { for (let i = 0; i < 30; i++) tick(1 / 30); }],
    ['paused', 'tdm', () => { pauseGame(); }],
  ];
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  for (const [name, mode, setup] of CASES) {
    if (only && !only.some(o => name.includes(o))) continue;
    await Q.step('carry ' + name);
    let res;
    try {
      res = await ev(([mode, setupSrc]) => {
        G.noRender = true; try { if (M) leaveGame(); } catch (e) {} showScreen('menu');
        startMatch(mode, {}); G.loadT = 0; G.holdT = Math.min(G.holdT || 0, 0.05);
        for (let i = 0; i < 45; i++) { if (G.state === 'paused') G.state = 'playing'; tick(1 / 30); }
        G.health = Math.max(G.health, 1);
        try { eval('(' + setupSrc + ')')(); } catch (e) { reportError(new Error('setup: ' + e.message)); }
        const during = { state: G.state, body: document.body.className.slice(0, 120) };
        leaveGame(); showScreen('menu'); window.CD_OFF = 1;
        for (let i = 0; i < 30; i++) tick(1 / 30);   // a moment on the menu
        startMatch('tdm', { map: 'killhouse' }); G.loadT = 0; G.holdT = Math.min(G.holdT || 0, 0.05);
        const m0 = M; let endedAt = -1; const max0 = G.maxHp; G.health = G.maxHp = 1e6;   // the live bots must not kill us (a death cam would look like a leftover)
        for (let i = 0; i < 360; i++) { if (G.state === 'paused') G.state = 'playing'; G.health = 1e6; tick(1 / 30); if (M !== m0 || M.over) { endedAt = i; break; } }
        const hud = document.getElementById('hud');
        return { during, endedAt, state: G.state, fov: +camera.fov.toFixed(1), baseFov: +baseFov.toFixed(1), body: [...document.body.classList].filter(c => /cine|bc|kc|dead|spec|down|ph|z|hh|over|photo|fly/i.test(c)),
          prone: !!P.prone, slide: P.slideT > 0, mantle: !!P.mantle, downed: !!G.downed, driving: !!(typeof VH !== 'undefined' && VH.me), reloading: !!G.reloading, scoped: !!G.scoped,
          hud: hud ? getComputedStyle(hud).display !== 'none' && getComputedStyle(hud).visibility !== 'hidden' : null, hp: G.health, max: max0, mode: M.mode, zomb: typeof Z !== 'undefined' && !!Z.on, hh: !!M.hh, br: !!M.br };
      }, [mode, setup.toString()]);
    } catch (e) { res = { ex: e.message.slice(0, 300) }; }
    const errs = await Q.errs();
    const clean = res && !res.ex && res.endedAt < 0 && Math.abs(res.fov - res.baseFov) < 12 && !res.body.length && !res.prone && !res.mantle && !res.downed && !res.driving && !res.scoped && res.hud && !res.zomb && !res.hh && !res.br;
    Q.check('after ' + name + ': next match is clean', clean, res);
    Q.check('after ' + name + ': no errors', !errs.length, errs.slice(0, 3));
  }
  await Q.toMenu();
  return Q.done({});
};
