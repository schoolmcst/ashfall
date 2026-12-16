// WATCH A FRIEND with two real players (WebRTC, local signalling): ALPHA plays online TDM; BRAVO opens ALPHA's friend card
// and presses WATCH (specWatch). BRAVO must join as an invisible spectator: never spawns, isn't a player in ALPHA's game,
// and the camera follows ALPHA. Then BRAVO leaves and ALPHA's match goes on. MODE=ohp to watch another mode.
const { mpPages, mpChecks } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close, ev } = await mpPages(2, 39561), [A, B] = pages, T = mpChecks(), mode = process.env.MODE || 'otdm';
  // ALPHA alone into a quick play match
  await ev(A, k => { const X = window.__A; X.LOBBY.playlist = [k]; X.LOBBY.mode = k; X.toLobby(); }, mode);
  await A.waitForTimeout(2500); await ev(A, () => window.__A.actions('lob-start')); await A.waitForTimeout(10000);
  await ev(A, () => { const X = window.__A; if (X.NET.priv) X.NET.priv.lt = 0.5; }); await A.waitForTimeout(3000);
  await ev(A, () => { const X = window.__A; X.G.holdT = Math.min(X.G.holdT, 0.3); if (X.curScreen === 'classpick') try { X.showScreen(null); } catch (e) {} for (const e of X.enemies) e.cd = 1e9; X.G.spawnProt = 1e9; });
  await A.waitForTimeout(5000);
  const a0 = await ev(A, () => { const X = window.__A, M = X.M; return { on: !!(M && M.online), st: X.G.state, entries: M.entries.length, card: window.GS_EV('socMyCard()') }; });
  T.check('ALPHA is in an online match', a0.on && a0.st === 'playing', a0.st);
  T.check('ALPHA\'s friend card says where to watch', Array.isArray(a0.card.sp) && a0.card.sp.length === 4, a0.card.sp);
  // BRAVO presses WATCH on that card
  await ev(B, card => { window.GS_EV('specWatch')(card); }, a0.card);
  await A.waitForTimeout(14000);
  for (let i = 0; i < 3; i++) { await ev(A, () => { const X = window.__A; X.G.spawnProt = 1e9; for (const e of X.enemies) e.cd = 1e9; }); await A.waitForTimeout(1000); }
  const b1 = await ev(B, () => { const X = window.__A, N = X.NET, M = X.M, cam = X.camera.position;
    const RE = N.rem ? [...N.rem.entries()].find(([id, r]) => !r.isBot) : null, R = RE && RE[1], g = R && R.bot && R.bot.group;
    return { spec: !!N.spec, st: X.G.state, on: !!(M && M.online), mode: M && M.mode, sees: R ? R.entry.name : null, peer: N.specPeer, follows: RE ? String(RE[0]) === String(N.specPeer) : false, camD: g ? +Math.hypot(cam.x - g.position.x, cam.z - g.position.z).toFixed(2) : null, center: (document.getElementById('center') || {}).textContent || '', me: M && M.me ? { alive: M.me.alive, k: M.me.kills } : null }; });
  const a1 = await ev(A, () => { const X = window.__A, N = X.NET, M = X.M; return { st: X.G.state, players: N.rem ? [...N.rem.values()].filter(r => !r.isBot).map(r => r.entry.name) : [], entries: M.entries.length, names: M.entries.map(e => e.name) }; });
  console.log(JSON.stringify({ b1, a1 }));
  T.check('BRAVO is watching (spectator mode)', b1.spec && b1.st === 'spectate', b1.st);
  T.check('BRAVO is in the same online mode', b1.on && b1.mode === (await ev(A, () => window.__A.M.mode)), b1.mode);
  T.check('BRAVO sees ALPHA', b1.sees === 'P1ALPHA', b1.sees);
  T.check('WATCH points at ALPHA', b1.follows, b1.peer);
  T.check('the camera follows ALPHA', b1.camD !== null && b1.camD < 6, b1.camD);
  T.check('ALPHA does not see BRAVO as a player', !a1.players.includes('P2BRAVO'), a1.players);
  T.check('BRAVO takes no spot in ALPHA\'s match', !a1.names.includes('P2BRAVO'), a1.entries);
  // BRAVO stays a spectator a while longer (never spawns), then leaves
  await A.waitForTimeout(6000);
  const b2 = await ev(B, () => ({ st: window.__A.G.state, spec: !!window.__A.NET.spec }));
  T.check('BRAVO never spawns', b2.st === 'spectate' && b2.spec, b2.st);
  await ev(B, () => { try { window.__A.leaveGame(); } catch (e) {} });
  await A.waitForTimeout(5000);
  const a2 = await ev(A, () => ({ st: window.__A.G.state, on: !!(window.__A.M && window.__A.M.online), entries: window.__A.M.entries.length }));
  T.check('ALPHA\'s match goes on after BRAVO leaves', a2.on && a2.st === 'playing', a2);
  // after watching, BRAVO joins for real: spawns as a player and ALPHA sees him
  await ev(B, k => { const X = window.__A; X.LOBBY.playlist = [k]; X.LOBBY.mode = k; X.toLobby(); }, mode); await A.waitForTimeout(2000);
  await ev(B, () => window.__A.actions('lob-start')); await A.waitForTimeout(12000);
  await ev(B, () => { const X = window.__A; X.G.holdT = Math.min(X.G.holdT, 0.3); if (X.curScreen === 'classpick') try { X.showScreen(null); } catch (e) {} }); await A.waitForTimeout(6000);
  const b3 = await ev(B, () => ({ spec: !!window.__A.NET.spec, st: window.__A.G.state, on: !!(window.__A.M && window.__A.M.online) }));
  const a3 = await ev(A, () => [...window.__A.NET.rem.values()].filter(r => !r.isBot).map(r => r.entry.name));
  T.check('after watching, BRAVO can join and play', b3.on && !b3.spec && b3.st !== 'spectate', b3);
  T.check('ALPHA now sees BRAVO as a player', a3.includes('P2BRAVO'), a3);
  await A.screenshot({ path: (process.env.SHOTS || '.') + '/mpwatch_A.png' });
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  const f = T.done(); await close(); process.exit(f ? 1 : 0);
})();
