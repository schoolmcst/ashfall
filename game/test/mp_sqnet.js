// ONLINE LAST TOKE DUOS played by two real players (WebRTC, local signalling) on ONE squad, with pass/fail checks:
// both see each other as squadmates, a squadmate's bullets do nothing, a lethal hit downs instead of killing, the other
// player sees the down, holds USE next to them and the revive travels back (rv in presence), and a bleed-out kills.
// MODE=obr4 for squads of four.
const { mpPages, mpJoin, mpChecks } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close, ev } = await mpPages(2, 39563), T = mpChecks(), mode = process.env.MODE || 'obr2';
  const { H, C } = await mpJoin(pages, mode, { settle: 10000 });
  T.check('one host, one joiner', H && C, !!H + '/' + !!C);
  if (!H || !C) { console.log(errs.join('\n')); T.done(); await close(); process.exit(1); }
  // no bot fights while we look (the host runs every bot); nobody is shielded unless a step says so
  const calm = () => Promise.all(pages.map(p => ev(p, () => { const X = window.__A; X.G.spawnProt = 1e9; for (const e of X.enemies) { e.cd = 1e9; e.tgt = null; } })));
  const st = p => ev(p, () => { const X = window.__A, M = X.M, R = [...X.NET.rem.values()].find(r => !r.isBot), e = R && R.bot;
    return { mode: M && M.mode, squad: M && M.squad, team: M && M.myTeam, phase: M && M.br && M.br.phase, st: X.G.state, downed: !!X.G.downed, bleed: +(X.G.bleed || 0).toFixed(1), hp: Math.round(X.G.health), deaths: M && M.me.deaths, score: M && M.me.score,
      mate: e ? { team: e.team, downed: !!e.downed, x: e.group.position.x, y: e.group.position.y, z: e.group.position.z } : null, friend: e ? window.GS_EV('isFriend')(e) : null }; });
  await calm();
  let h = await st(H), c = await st(C);
  console.log(JSON.stringify({ h, c }));
  T.check('both in online LAST TOKE squads', h.mode === 'br' && c.mode === 'br' && h.squad > 1 && c.squad === h.squad, [h.mode, h.squad, c.mode, c.squad]);
  // two strangers get different squads; put the joiner in the host's squad (what a party does)
  if (c.team !== h.team) { await ev(C, t => { const M = window.__A.M; M.myTeam = M.me.team = t; }, h.team); await H.waitForTimeout(4000); await calm(); }
  h = await st(H); c = await st(C);
  T.check('the host sees the joiner in its squad', h.mate && h.mate.team === h.team && h.friend, h.mate);
  T.check('the joiner sees the host in its squad', c.mate && c.mate.team === c.team && c.friend, c.mate);
  // a squadmate's bullets do nothing (sender skips them and the receiver ignores them)
  await ev(C, () => { const X = window.__A; X.G.spawnProt = 0; X.G.health = 100; });
  await ev(H, () => { const X = window.__A, R = [...X.NET.rem.values()].find(r => !r.isBot); if (R && R.bot) { R.bot.spawnProt = 0; X.damageEnemy(R.bot, 400, false, null, false, 'player'); } });
  await H.waitForTimeout(4000);
  c = await st(C);
  T.check('a squadmate\'s hit does nothing', c.hp === 100 && !c.downed && c.st === 'playing', { hp: c.hp, downed: c.downed });
  // a lethal hit on the joiner (from the world) downs it instead of killing it, while the host still stands
  await ev(C, () => { const X = window.__A; X.G.spawnProt = 0; X.G.health = 100; X.hurtPlayer(999, X.P.x + 3, X.P.z + 3); });
  await H.waitForTimeout(500); c = await st(C);
  T.check('a lethal hit downs the joiner instead', c.downed && c.st === 'playing' && c.deaths === 0, { downed: c.downed, st: c.st, deaths: c.deaths });
  await ev(C, () => { window.__A.G.bleed = 30; });   // plenty of time for the revive below
  await H.waitForTimeout(3500); h = await st(H);
  T.check('the host sees the joiner go down', h.mate && h.mate.downed, h.mate);
  // the host walks up and just stands there: no revive without USE (1.2.205: the joiner's own machine used to count the
  // host's avatar as a helper bot and picked itself up)
  await ev(H, m => { const X = window.__A; Object.assign(X.P, { x: m.x + 0.8, y: m.y, z: m.z, vx: 0, vz: 0 }); }, h.mate);
  for (let i = 0; i < 6; i++) { await H.waitForTimeout(700); await ev(H, m => { Object.assign(window.__A.P, { x: m.x + 0.8, z: m.z }); }, h.mate); }
  c = await st(C);
  T.check('standing next to the downed joiner without USE does not revive', c.downed, { downed: c.downed, bleed: c.bleed });
  // now the host holds USE: the revive goes back over the network
  await ev(H, () => { window.GS_EV("keys[bind('use')] = true"); });
  const hold = [];
  for (let i = 0; i < 8; i++) { await H.waitForTimeout(700); const hs = await ev(H, m => { const X = window.__A; Object.assign(X.P, { x: m.x + 0.8, z: m.z }); const f = window.GS_EV; return { revT: +f('SQ.revT').toFixed(2), sent: f('SQ.rvSeq') | 0 }; }, h.mate); const cs = await ev(C, () => ({ downed: window.__A.G.downed, hp: Math.round(window.__A.G.health) })); hold.push(Object.assign(hs, { cDown: cs.downed, cHp: cs.hp })); }
  console.log('HOLD', JSON.stringify(hold));
  await ev(H, () => { window.GS_EV("keys[bind('use')] = false"); });
  await H.waitForTimeout(3000);
  c = await st(C); h = await st(H);
  const sentAt = hold.findIndex(x => x.sent > 0), upAt = hold.findIndex(x => !x.cDown);
  T.check('the host\'s hold sends the revive', sentAt >= 0, hold.map(x => x.revT));
  T.check('the joiner gets up only after the revive is sent', !c.downed && c.st === 'playing' && upAt >= sentAt && sentAt >= 0, { sentAt, upAt });
  await H.waitForTimeout(2500); h = await st(H);
  T.check('the host sees the joiner standing again', h.mate && !h.mate.downed, h.mate);
  // down again, no one comes: bleeding out kills
  await ev(H, () => { const X = window.__A; Object.assign(X.P, { x: X.P.x + 25 }); });
  await ev(C, () => { const X = window.__A; X.G.spawnProt = 0; X.G.health = 100; X.hurtPlayer(999, X.P.x + 3, X.P.z + 3); });
  await H.waitForTimeout(500);
  console.log('DOWN2', JSON.stringify(await ev(C, () => { const X = window.__A; return { downed: X.G.downed, hp: X.G.health, sp: X.G.spawnProt, st: X.G.state, stag: window.GS_EV('typeof BRX !== "undefined" && BRX.stag') }; })));
  await ev(C, () => { window.__A.G.bleed = 1; });
  await H.waitForTimeout(4000);
  c = await st(C);
  T.check('bleeding out kills the joiner', c.deaths >= 1 || (c.st !== 'playing' && !c.downed), { deaths: c.deaths, st: c.st, downed: c.downed });
  await H.waitForTimeout(3000); h = await st(H);
  T.check('the host sees the joiner gone', !h.mate || !h.mate.downed, h.mate);
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  const f = T.done(); await close(); process.exit(f ? 1 : 0);
})();
