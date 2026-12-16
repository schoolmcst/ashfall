// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const out = {};
  for (const mode of ['oru', 'opp']) {
    for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) { await ev(p, ([n, mode]) => { const A_ = window.__A; A_.toMenu(); A_.NET.nick = n; A_.G.noRender = true; A_.LOBBY.mode = mode; A_.startMatch(mode); }, [n, mode]); await A.waitForTimeout(n === 'ALPHA' ? 7000 : 9000); }
    await ev(A, () => { window.__A.NET.warmEnd = 0; });
    for (const p of pages) await ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = 'playing'; G.holdT = 0; G.health = G.maxHp = 1e6; });
    await A.waitForTimeout(3000);
    const host = await ev(A, () => window.__A.NET.room && window.__A.NET.room.host);
    const H = host ? A : B, C = host ? B : A;
    const keep = () => Promise.all(pages.map(p => ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = 'playing'; G.health = 1e6; })));
    const st = p => ev(p, () => { const A_ = window.__A, M = A_.M; return { mode: M.mode, map: A_.curMap, team: M.myTeam, me: A_.NET.me, ts: M.teamScore && M.teamScore.slice(), tags: M.ru && M.ru.tags.map(t => [t.id, t.team, t.n]), carry: M.ru && M.ru.carry, pp: M.pp && [M.pp.gun, M.pp.n, Math.round(M.pp.t)], gun: A_.W[A_.G.cur] && A_.W[A_.G.cur].id, score: A_.G.score, state: A_.G.state }; });
    const R = out[mode] = {};
    if (mode === 'oru') {
      R.start = { host: await st(H), client: await st(C) };
      // a pile of 3 from the other team dropped at the client's feet: the client carries 3
      const cp = await ev(C, () => { const A_ = window.__A; A_.P.vx = A_.P.vz = 0; return { x: A_.P.x, z: A_.P.z, y: A_.P.y, team: A_.M.myTeam, score: A_.G.score }; });
      await ev(H, c => { const A_ = window.__A; A_.M.ru.carry.dummy = 2; A_.ruDrop(c.x, c.y, c.z, 1 - c.team, 'dummy'); }, cp);
      for (let i = 0; i < 6; i++) { await A.waitForTimeout(700); await keep(); await ev(C, c => { const A_ = window.__A; A_.P.x = c.x; A_.P.z = c.z; }, cp); }
      R.picked = { host: await st(H), client: await st(C) };
      // the client walks into stash house A and banks them
      const b = await ev(H, () => { const q = window.__A.M.ru.banks[0]; return { x: q.x, z: q.z, y: q.y }; });
      for (let i = 0; i < 10; i++) { await ev(C, q => { const A_ = window.__A; A_.P.x = q.x; A_.P.z = q.z; A_.P.y = q.y; }, b); await keep(); await A.waitForTimeout(700); }
      R.banked = { host: await st(H), client: await st(C), clientGain: (await ev(C, () => window.__A.G.score)) - cp.score };
    } else {
      R.start = { host: await st(H), client: await st(C) };
      await ev(H, () => { window.__A.M.pp.t = 0.5; });
      for (let i = 0; i < 6; i++) { await keep(); await A.waitForTimeout(700); }
      R.passed = { host: await st(H), client: await st(C) };
      // the client respawns: it comes back with the shared gun
      await ev(C, () => { const A_ = window.__A; A_.G.health = 0; A_.S.deathCam = false; A_.die(); });
      for (let i = 0; i < 8; i++) { await keep(); await A.waitForTimeout(800); }
      R.respawn = { client: await st(C) };
    }
  }
  console.log(JSON.stringify(out, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
