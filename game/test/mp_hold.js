// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const st = p => ev(p, () => { const A_ = window.__A, N = A_.NET; return { hold: Math.round(A_.G.holdT || 0), team: A_.M && A_.M.myTeam, state: A_.G.state, screen: A_.curScreen, mode: A_.M && A_.M.mode, def: A_.M && A_.M.def && A_.M.def.name, pub: !!(N.priv && N.priv.pub), started: N.priv && N.priv.started, lt: N.priv && Math.round(N.priv.lt), host: !!(N.room && N.room.host), rem: [...N.rem.values()].filter(R => !R.isBot).map(R => R.entry.name), bots: A_.M.entries.filter(e => e.botLabel).length, map: A_.curMap }; });
  for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) await ev(p, n => { const A_ = window.__A; A_.NET.nick = n; A_.G.noRender = true; A_.LOBBY.playlist = ['ohp', 'octf']; A_.toLobby(); }, n);
  await A.screenshot({ path: 'qp_lobby.png' });
  await ev(A, () => window.__A.actions('playlist')); await A.waitForTimeout(400); await A.screenshot({ path: 'qp_playlist.png' }); await ev(A, () => window.__A.actions('pl-back'));
  await ev(A, () => window.__A.actions('lob-start')); await A.waitForTimeout(1500); await A.screenshot({ path: 'qp_search.png' });
  await A.waitForTimeout(12000);
  await ev(B, () => window.__A.actions('lob-start')); await A.waitForTimeout(12000);
  const s1 = [await st(A), await st(B)];
  await A.screenshot({ path: 'qp_prelobby_A.png' }); await B.screenshot({ path: 'qp_prelobby_B.png' });
  await ev(A, () => { if (window.__A.NET.priv) window.__A.NET.priv.lt = 2; }); await ev(B, () => { if (window.__A.NET.priv) window.__A.NET.priv.lt = 2; });
  await A.waitForTimeout(9000);
  const s2 = [await st(A), await st(B)];
  await B.screenshot({ path: 'hold_pick_B.png' });
  await A.waitForTimeout(25000); await B.screenshot({ path: 'hold_after_B.png' });
  const s3 = [await st(A), await st(B)];
  console.log(JSON.stringify({ s1, s2, s3 }, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
