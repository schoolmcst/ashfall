// QA: every offline mode (and the HOT BOX / HARDCORE / party modes added later) is started, played for SIM game seconds
// with the player running and shooting at random, then ended and left. Checks: it starts (state playing/respawning),
// nothing goes NaN, no error box, bots exist where the mode has them, scores move, the results screen shows, leaving goes
// back to the menu, and the next match starts clean. Env: ONLY=tdm,ffa (modes), SIM=40 (seconds), MAPS=1 (also every map for tdm), MAP=<id> (all modes on that map).
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const SIM = +(process.env.SIM || 40);
  const all = await ev(() => Object.keys(MODES).filter(k => !MODES[k].online && !['zomb', 'range', 'camp'].includes(k)));
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const modes = only ? only : all;
  console.log('modes', modes.length, modes.join(' '));
  const r = { modes: {} };
  const play = (secs) => ev(secs => {
    G.noRender = true; let n = Math.round(secs * 30), deaths = 0, lastState = '', states = {};
    const ks = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC'];
    for (let i = 0; i < n; i++) {
      if (i % 45 === 0) { for (const k of ks) keys[k] = false; keys[ks[(Math.random() * 4) | 0]] = true; if (Math.random() < 0.3) keys.ShiftLeft = true; mouseDown = Math.random() < 0.6; mouseAds = Math.random() < 0.3; P.yaw += (Math.random() - 0.5) * 2; }
      if (i % 9 === 0 && keys.Space) keys.Space = false; else if (Math.random() < 0.01) keys.Space = true;
      if (G.state === 'paused') G.state = 'playing';   // no pointer lock in a headless page
      try { tick(1 / 30); } catch (e) { reportError(e); }
      states[G.state] = (states[G.state] || 0) + 1;
      if (lastState === 'playing' && G.state !== 'playing') deaths++; lastState = G.state;
      if (M && M.over) break;
    }
    for (const k of ks) keys[k] = false; mouseDown = mouseAds = false;
    return { states, deaths, over: !!(M && M.over) };
  }, secs);
  for (const k of modes) {
    await Q.step('mode ' + k);
    const t0 = Date.now();
    let res = {};
    try {
      await ev(([k, map]) => { G.noRender = true; startMatch(k, map ? { custom: true, map } : {}); }, [k, process.env.MAP || '']);
      await p.waitForTimeout(300);
      res.start = await ev(() => ({ state: G.state, map: curMap, scr: curScreen, bots: enemies.filter(e => e.entry).length, ents: M && M.entries.length, mode: M && M.mode }));
      await ev(() => { G.loadT = 0; G.holdT = Math.min(G.holdT, 0.05); });
      res.play = await play(SIM);
      res.mid = await ev(() => ({ state: G.state, kills: M.entries.reduce((a, e) => a + (e.kills || 0), 0), team: M.teamScore.slice(), my: M.me ? M.me.kills : null, t: +(M.t || 0).toFixed(1) }));
      res.bad = await Q.sane();
      if (!(await ev(() => M.over))) await ev(() => { endMatch(M.def.teams ? M.myTeam : (M.br && G.state !== 'playing' ? (M.entries.find(en => en !== M.me && en.alive !== false) || M.me) : M.me)); for (let i = 0; i < 900 && !M.over; i++) tick(1 / 30); });   // LAST TOKE wins play the victory dance first
      await p.waitForTimeout(200);
      res.end = await ev(() => ({ state: G.state, scr: curScreen, over: M.over }));
      await Q.toMenu();
      res.back = await ev(() => ({ state: G.state, scr: curScreen, M: !!M, enemies: enemies.length }));
    } catch (e) { res.ex = e.message.slice(0, 300); }
    res.errs = await Q.errs(); res.ms = Date.now() - t0;
    const started = res.start && ['playing', 'respawning', 'deathcam', 'spectate', 'over', 'intermission'].includes(res.start.state) || res.start && res.start.state === 'playing';
    Q.check(k + ' starts', !!started, res.start);
    Q.check(k + ' no errors', !res.errs.length && !res.ex, res.errs.concat(res.ex || []).slice(0, 3));
    Q.check(k + ' numbers sane', res.bad && !res.bad.length, res.bad);
    Q.check(k + ' kills happen', res.mid && (res.mid.kills > 0 || res.play.over || ['surv', 'ph', 'br', 'hh'].includes(k) || (+process.env.SIM || 40) < 30), res.mid);
    Q.check(k + ' results', res.end && res.end.over && (res.end.scr === 'results' || res.end.state === 'over'), res.end);
    Q.check(k + ' back to menu', res.back && res.back.scr === 'menu' && res.back.state === 'menu', res.back);
    r.modes[k] = { map: res.start && res.start.map, kills: res.mid && res.mid.kills, ms: res.ms, states: res.play && res.play.states };
  }
  // every rotation map once in TDM (bots walk + fight on each)
  if (process.env.MAPS) {
    const maps = await ev(() => MAP_ORDER.filter(m => !MAPS[m].hidden));
    for (const m of maps) {
      await Q.step('map ' + m); const res = {};
      try {
        await ev(m => { G.noRender = true; startMatch('tdm', { map: m }); }, m); await ev(() => { G.loadT = 0; G.holdT = 0.01; });
        res.map = await ev(() => curMap); res.play = await play(+(process.env.MSIM || 25));
        res.mid = await ev(() => ({ kills: M.entries.reduce((a, e) => a + (e.kills || 0), 0) })); res.bad = await Q.sane();
        await Q.toMenu();
      } catch (e) { res.ex = e.message; }
      res.errs = await Q.errs();
      Q.check('map ' + m + ' loads', res.map === m, res.map);
      Q.check('map ' + m + ' clean', !res.errs.length && !res.ex && res.bad && !res.bad.length, (res.errs || []).concat(res.bad || [], res.ex || []).slice(0, 3));
      Q.check('map ' + m + ' fights', res.mid && res.mid.kills > 0, res.mid);
    }
  }
  return Q.done(r);
};
