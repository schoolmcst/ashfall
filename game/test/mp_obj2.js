// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const out = {};
  for (const mode of ['okc', 'odom']) {
    for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) { await ev(p, ([n, mode]) => { const A_ = window.__A; A_.toMenu(); A_.NET.nick = n; A_.G.noRender = true; A_.LOBBY.mode = mode; A_.startMatch(mode); }, [n, mode]); await A.waitForTimeout(n === 'ALPHA' ? 7000 : 9000); }
    await ev(A, () => { window.__A.NET.warmEnd = 0; });
    for (const p of pages) await ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = 'playing'; G.holdT = 0; G.health = G.maxHp = 1e6; });
    await A.waitForTimeout(3000);
    const host = await ev(A, () => window.__A.NET.room && window.__A.NET.room.host);
    const H = host ? A : B, C = host ? B : A;
    const keep = () => Promise.all(pages.map(p => ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = 'playing'; G.health = 1e6; })));
    const st = p => ev(p, () => { const A_ = window.__A, M = A_.M; return { mode: M.mode, team: M.myTeam, ts: M.teamScore && M.teamScore.slice(), tags: M.kc && M.kc.tags.map(t => [t.id, t.team]), dom: M.dom && M.dom.pts.map(q => [q.n, q.own, +q.prog.toFixed(2)]), score: A_.G.score, state: A_.G.state }; });
    const R = out[mode] = {};
    if (mode === 'okc') {
      // the host drops two bags far away: the client sees them
      await ev(H, () => { const A_ = window.__A; A_.kcDrop(60, 0, 60, 0); A_.kcDrop(62, 0, 60, 1); });
      await A.waitForTimeout(2500); await keep(); R.seen = { host: await st(H), client: await st(C) };
      // a bag of the host's team... dropped on the client's feet: the client bags it (enemy) or saves it (same team)
      const cp = await ev(C, () => { const A_ = window.__A; A_.P.vx = A_.P.vz = 0; return { x: A_.P.x, z: A_.P.z, y: A_.P.y, team: A_.M.myTeam, score: A_.G.score }; });
      await ev(H, c => { window.__A.kcDrop(c.x, c.y, c.z, 1 - c.team); }, cp);
      for (let i = 0; i < 6; i++) { await A.waitForTimeout(700); await keep(); await ev(C, c => { const A_ = window.__A; A_.P.x = c.x; A_.P.z = c.z; }, cp); }
      R.dbg = await ev(C, () => ({ ob: window.__A.NET.ob, me: window.__A.NET.me, seen: window.__A.M.kc.seen })); R.hostEv = await ev(H, () => window.__A.M.kc.ev); R.picked = { host: await st(H), client: await st(C), clientGain: (await ev(C, () => window.__A.G.score)) - cp.score };
    } else {
      R.spots = await st(H);
      // the client stands in A and takes it (the host decides)
      const q = await ev(H, () => { const p = window.__A.M.dom.pts[0]; return { x: p.x, z: p.z, y: p.y }; });
      await ev(H, () => { const A_ = window.__A; for (const en of A_.M.entries) if (en.botLabel) { A_.NET.botT = 1e9; } A_.P.x = 200; });
      for (let i = 0; i < 16; i++) { await ev(C, q => { const A_ = window.__A; A_.P.x = q.x; A_.P.z = q.z; A_.P.y = q.y; }, q); await keep(); await A.waitForTimeout(700); }
      R.taken = { host: await st(H), client: await st(C) };
    }
  }
  await A.screenshot({ path: 'mp_obj2_A.png' });
  console.log(JSON.stringify(out, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
