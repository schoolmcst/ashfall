// ONLINE PROP HUNT played by two real players (WebRTC, local signalling), with pass/fail checks:
// roles split, the hunter's blindfold while the props hide, a prop's disguise reaches the hunter (look + one prop hitbox),
// a missed shot costs the hunter health, the hunter's hit kills the prop across the network, scores match, and the swap
// flips both players' roles (the new hunter gets the blindfold). mp_ph.js only logs the clocks; this one plays it.
const { mpPages, mpJoin, mpChecks } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close, ev } = await mpPages(2, 39562), T = mpChecks();
  const { H, C } = await mpJoin(pages, 'oph');
  T.check('one host, one joiner', H && C, !!H + '/' + !!C);
  if (!H || !C) { console.log(errs.join('\n')); T.done(); await close(); process.exit(1); }
  const calm = () => Promise.all(pages.map(p => ev(p, () => { const X = window.__A; X.G.spawnProt = 1e9; X.G.health = Math.max(X.G.health, 100); for (const e of X.enemies) e.cd = 1e9; })));
  const st = p => ev(p, () => { const X = window.__A, M = X.M, ph = M && M.ph, f = window.GS_EV; const bl = document.getElementById('phBlind');
    return { mode: M && M.mode, team: M && M.myTeam, role: ph ? f('phRoleOf(M.myTeam)') : null, hunt: ph && ph.hunt, t: ph ? +ph.t.toFixed(1) : null, swaps: ph && ph.swaps, kind: ph && ph.kind, blind: bl ? bl.style.display : 'none', st: X.G.state, hp: Math.round(X.G.health), deaths: M && M.me.deaths, score: M && M.teamScore.slice() }; });
  // back to the start of a round: the props hide (the host owns the clock)
  await ev(H, () => { const ph = window.__A.M.ph; ph.t = 119; }); await calm(); await H.waitForTimeout(3000); await calm();
  let h = await st(H), c = await st(C);
  console.log(JSON.stringify({ h, c }));
  T.check('both in online Prop Hunt', h.mode === 'ph' && c.mode === 'ph', [h.mode, c.mode]);
  if (h.team === c.team) {   // two players normally land on opposite teams; put the joiner on the other one if not
    await ev(C, t => { const M = window.__A.M; M.myTeam = M.me.team = 1 - t; }, h.team); await H.waitForTimeout(3000); c = await st(C);
  }
  T.check('one prop and one hunter', h.role !== c.role && [h.role, c.role].sort().join() === 'hunt,prop', [h.role, c.role]);
  T.check('the joiner follows the host\'s clock', Math.abs(h.t - c.t) < 3 && h.hunt === c.hunt, [h.t, c.t]);
  const Pp = h.role === 'prop' ? H : C, Hp = Pp === H ? C : H, pName = Pp === H ? 'host' : 'joiner';
  const hs = await st(Hp);
  T.check('the hunter is blindfolded while the props hide', hs.blind === 'flex', hs.blind);
  // the prop changes its disguise twice and turns; the hunter must see that prop with one prop-sized hitbox
  await ev(Pp, () => { const f = window.GS_EV; f('phKey("use")'); f('phKey("use")'); f('phKey("reload")'); });
  await H.waitForTimeout(3500);
  const want = await ev(Pp, () => window.__A.M.ph.kind);
  const seen = await ev(Hp, () => { const X = window.__A, R = [...X.NET.rem.values()].find(r => !r.isBot); const e = R && R.bot; return R ? { ph: R.ph, phK: e && e.phK, hits: e && e.rig.hits.length, propMesh: !!(e && e.phG) } : null; });
  T.check(`the hunter sees the ${pName}'s disguise`, seen && seen.ph === want && seen.phK === want && seen.propMesh, { want, seen });
  T.check('the disguised prop has one prop hitbox', seen && seen.hits === 1, seen && seen.hits);
  // the hide ends (host clock), the blindfold lifts
  await ev(H, () => { window.__A.M.ph.t = 95; }); await calm(); await H.waitForTimeout(3000);
  const hs2 = await st(Hp);
  T.check('the blindfold lifts when the hide ends', hs2.blind === 'none' && hs2.st === 'playing', hs2.blind);
  // a missed shot costs the hunter health
  const hp0 = (await st(Hp)).hp; await ev(Hp, () => { window.__A.G.lastHit = -99; window.GS_EV('phMissed()'); }); const hp1 = (await st(Hp)).hp;
  T.check('a missed shot costs the hunter 4 health', hp0 - hp1 === 4, [hp0, hp1]);
  // the hunter shoots the prop's hitbox hard: the prop dies on its own machine
  const d0 = (await st(Pp)).deaths;
  await ev(Pp, () => { const X = window.__A; X.G.spawnProt = 0; X.G.health = 100; });
  await ev(Hp, () => { const X = window.__A, R = [...X.NET.rem.values()].find(r => !r.isBot); if (R && R.bot) { R.bot.spawnProt = 0; X.damageEnemy(R.bot, 400, false, null, false, 'player'); } });
  await H.waitForTimeout(5000);
  const p1 = await st(Pp);
  T.check('the hunter\'s hit kills the prop across the network', p1.deaths > d0 || p1.st !== 'playing', { deaths: [d0, p1.deaths], st: p1.st });
  await H.waitForTimeout(3000); await calm();
  h = await st(H); c = await st(C);
  T.check('team scores match on both machines', Math.abs(h.score[0] - c.score[0]) <= 3 && Math.abs(h.score[1] - c.score[1]) <= 3, [h.score, c.score]);
  // the swap: roles flip on both, and the new hunter (the old prop) gets the blindfold
  const r0 = [h.role, c.role];
  await ev(H, () => { window.__A.M.ph.t = 0.3; }); await H.waitForTimeout(6000); await calm(); await H.waitForTimeout(2000);
  h = await st(H); c = await st(C);
  console.log(JSON.stringify({ h, c }));
  T.check('the swap flips both players\' roles', h.role !== r0[0] && c.role !== r0[1] && h.swaps === c.swaps && h.swaps >= 1, { before: r0, after: [h.role, c.role], swaps: [h.swaps, c.swaps] });
  const nh = h.role === 'hunt' ? h : c;
  T.check('the new hunter is blindfolded', nh.blind === 'flex', nh.blind);
  await Pp.screenshot({ path: (process.env.SHOTS || '.') + '/mpphnet_newhunter.png' });
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  const f = T.done(); await close(); process.exit(f ? 1 : 0);
})();
