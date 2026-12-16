// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const out = {};
  for (const mode of ['oinf']) {
    for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) { await ev(p, ([n, mode]) => { const A_ = window.__A; A_.toMenu(); A_.NET.nick = n; A_.G.noRender = true; A_.LOBBY.mode = mode; A_.startMatch(mode); }, [n, mode]); await A.waitForTimeout(n === 'ALPHA' ? 7000 : 9000); }
    await ev(A, () => { window.__A.NET.warmEnd = 0; });
    const keep = () => Promise.all(pages.map(p => ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = 'playing'; G.holdT = 0; })));
    for (let i = 0; i < 10; i++) { await keep(); await A.waitForTimeout(1000); }
    const host = await ev(A, () => window.__A.NET.room && window.__A.NET.room.host);
    const H = host ? A : B, C = host ? B : A;
    const st = p => ev(p, () => { const A_ = window.__A, M = A_.M; return { mode: M.mode, team: M.myTeam, ts: M.teamScore.slice(), inf: M.inf && [M.inf.state, M.inf.first, Math.round(M.inf.left)], gf: M.gf && [M.gf.round, M.gf.state, M.gf.wins.join('-'), M.gf.lo.p], gun: A_.W[A_.G.cur] && A_.W[A_.G.cur].def.id, state: A_.G.state, rem: [...A_.NET.rem.values()].map(R => R.entry.name + ':' + R.entry.team), me: A_.NET.me, endT: Math.round(A_.NET.endT), sub: (document.getElementById('resSub') || {}).textContent, lim: M.cfg.score, M_inf: !!M.inf }; });
    const R = out[mode] = { first: { host: await st(H), client: await st(C) } };
    if (mode === 'oinf') {
      // the client dies to an infected: it turns, and the host sees it on the other team
      await ev(C, () => { const A_ = window.__A; A_.G.health = 0; A_.S.deathCam = false; A_.die(); });
      for (let i = 0; i < 6; i++) { await keep(); await A.waitForTimeout(1000); }
      R.turned = { host: await st(H), client: await st(C) };
    } else {
      // the host wipes the team the client is not on (bots only), twice
      for (let k = 0; k < 2; k++) {
        await ev(H, () => { const A_ = window.__A; for (const e of A_.enemies.filter(e => e.team !== A_.M.myTeam && e.entry && e.entry.botLabel)) { e.hp = 1; e.spawnProt = 0; A_.damageEnemy(e, 50, false, null, false, 'player'); } });
        for (let i = 0; i < 9; i++) { await keep(); await A.waitForTimeout(1000); }
        R['r' + k] = { host: await st(H), client: await st(C) };
      }
    }
  }
  await A.screenshot({ path: (process.env.SHOTS || '.') + '/mp_modesB.png' });
  console.log(JSON.stringify(out, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
